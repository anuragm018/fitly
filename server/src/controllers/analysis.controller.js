// src/controllers/analysis.controller.js
import fs from 'fs/promises';
import { prisma } from '../config/db.js';
import { ApiError } from '../utils/apiError.js';
import { extractPdfText } from '../services/pdf.service.js';
import { analyzeResume } from '../services/ai.service.js';

const FREE_DAILY_LIMIT = 5;

const canAnalyze = (user) => {
  if (user.plan === 'PRO' || user.role === 'ADMIN') return true;
  const today = new Date();
  const last = user.lastAnalysisAt ? new Date(user.lastAnalysisAt) : null;
  if (!last || last.toDateString() !== today.toDateString()) return true;
  return user.analysesCount < FREE_DAILY_LIMIT;
};

export const createAnalysis = async (req, res, next) => {
  const file = req.file;
  try {
    if (!file) throw new ApiError(400, 'Resume PDF is required');
    const { jobTitle, companyName, jobDescription } = req.body;
    if (!jobTitle || !jobDescription) {
      throw new ApiError(400, 'jobTitle and jobDescription are required');
    }

    const dbUser = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!dbUser) throw new ApiError(401, 'User no longer exists');
    if (!canAnalyze(dbUser)) {
      throw new ApiError(429, `Free plan limit: ${FREE_DAILY_LIMIT} analyses/day. Upgrade to Pro.`);
    }

    const resumeText = await extractPdfText(file.path);
    const ai = await analyzeResume({ resumeText, jobDescription, jobTitle });

    const created = await prisma.analysis.create({
      data: {
        userId: req.user.id,
        jobTitle,
        companyName: companyName || null,
        jobDescription,
        resumeFileName: file.originalname,
        resumeText,
        matchScore: ai.matchScore,
        matchedSkills: ai.matchedSkills,
        missingSkills: ai.missingSkills,
        suggestions: ai.suggestions,
        aiModel: ai.aiModel,
      },
    });

    // Update daily counter
    const today = new Date();
    const last = dbUser.lastAnalysisAt ? new Date(dbUser.lastAnalysisAt) : null;
    const sameDay = last && last.toDateString() === today.toDateString();

    await prisma.user.update({
      where: { id: req.user.id },
      data: {
        analysesCount: sameDay ? { increment: 1 } : 1,
        lastAnalysisAt: today,
      },
    });

    res.status(201).json({ success: true, analysis: created });
  } catch (err) {
    next(err);
  } finally {
    if (file?.path) await fs.unlink(file.path).catch(() => {});
  }
};

export const listAnalyses = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 10);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      prisma.analysis.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true, jobTitle: true, companyName: true,
          matchScore: true, createdAt: true,
        },
      }),
      prisma.analysis.count({ where: { userId: req.user.id } }),
    ]);

    res.json({ success: true, page, limit, total, items });
  } catch (err) {
    next(err);
  }
};

export const getAnalysis = async (req, res, next) => {
  try {
    const analysis = await prisma.analysis.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!analysis) throw new ApiError(404, 'Analysis not found');
    res.json({ success: true, analysis });
  } catch (err) {
    next(err);
  }
};

export const deleteAnalysis = async (req, res, next) => {
  try {
    const deleted = await prisma.analysis.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (deleted.count === 0) throw new ApiError(404, 'Analysis not found');
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    next(err);
  }
};
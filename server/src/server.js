// src/server.js
import 'dotenv/config';
import { env } from './config/env.js';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes.js';
import analysisRoutes from './routes/analysis.routes.js';
import { prisma } from './config/db.js';
import { ApiError } from './utils/apiError.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

// Render (and most PaaS) sit behind a reverse proxy. Trust the first proxy
// hop so req.ip / req.protocol reflect the real client instead of the proxy.
app.set('trust proxy', 1);

const corsOptions = {
  credentials: true,
  origin(origin, callback) {
    // Allow non-browser requests (curl, health checks, server-to-server).
    if (!origin) return callback(null, true);
    // No allow-list configured (local dev without CLIENT_URL): allow all.
    if (env.clientUrls.length === 0) return callback(null, true);
    if (env.clientUrls.includes(origin)) return callback(null, true);
    return callback(new ApiError(403, `Origin ${origin} not allowed by CORS`));
  },
};

app.use(cors(corsOptions));
app.use(express.json());
app.use(cookieParser());

// Health check (used by Render and uptime monitors)
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Fitly API is running',
    status: 'OK',
    service: 'Fitly API',
    time: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/analyses', analysisRoutes);

// 404 + errors (must be last)
app.use(notFound);
app.use(errorHandler);

const server = app.listen(env.port, () => {
  console.log(`🚀 Fitly server running on port ${env.port} (${env.NODE_ENV})`);
});

// Graceful shutdown: Render sends SIGTERM on redeploy. Close the HTTP server
// and release DB connections so deploys don't hang or drop in-flight requests.
const shutdown = (signal) => {
  console.log(`${signal} received — shutting down gracefully...`);
  server.close(async () => {
    try {
      await prisma.$disconnect();
    } catch {
      // ignore disconnect errors during shutdown
    }
    process.exit(0);
  });

  // Force exit if connections don't drain in time.
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

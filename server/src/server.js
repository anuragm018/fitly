// src/server.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.routes.js';
import analysisRoutes from './routes/analysis.routes.js';

import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use('/api/analyses', analysisRoutes);

// Health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'Fitly API', time: new Date().toISOString() });
});

// Routes
app.use('/api/auth', authRoutes);

// 404 + errors (must be last)
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Fitly server running on http://localhost:${PORT}`);
});
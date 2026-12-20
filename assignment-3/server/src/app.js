import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRouter from './routes/auth.js';
import campaignsRouter from './routes/campaigns.js';
import registrationsRouter from './routes/registrations.js';
import { isMemoryDbActive } from './config/db.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      service: 'BloodLink MERN API',
      version: '3.0.0',
      database: isMemoryDbActive() ? 'mongodb-memory-server' : 'mongodb',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/campaigns', campaignsRouter);
  app.use('/api/registrations', registrationsRouter);

  // 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({
      success: false,
      message: 'API endpoint not found.',
    });
  });

  // Global error handler
  app.use((err, _req, res, _next) => {
    if (err.name === 'ValidationError') {
      const firstMsg = Object.values(err.errors)[0]?.message || 'Validation failed.';
      return res.status(422).json({ success: false, message: firstMsg });
    }
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'A duplicate record already exists.',
      });
    }
    const status = err.status || 500;
    return res.status(status).json({
      success: false,
      message: err.message || 'Internal server error.',
    });
  });

  return app;
}

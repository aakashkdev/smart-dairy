import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import authRoutes from './routes/authRoutes.js';
import farmerRoutes from './routes/farmerRoutes.js';
import rateChartRoutes from './routes/rateChartRoutes.js';
import collectionRoutes from './routes/collectionRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import dispatchRoutes from './routes/dispatchRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import portalRoutes from './routes/portalRoutes.js';
import backupRoutes from './routes/backupRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
        },
      },
    })
  );

  app.use(
    cors({
      origin: env.clientOrigin === '*' ? true : [env.clientOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'],
      credentials: true,
    })
  );
  app.use(express.json({ limit: '5mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, app: 'Smart Dairy API' });
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, app: 'Smart Dairy API' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/farmers', farmerRoutes);
  app.use('/api/rate-charts', rateChartRoutes);
  app.use('/api/collections', collectionRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/dispatches', dispatchRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/portal', portalRoutes);
  app.use('/api/backup', backupRoutes);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ message: 'API endpoint nahi mila.' });
  });

  // Serve built React frontend in single-service production (e.g. Render)
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  const indexHtml = path.join(frontendDist, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(frontendDist));
    app.get('*', (_req, res) => {
      res.sendFile(indexHtml);
    });
  } else {
    app.use((_req, res) => {
      res.status(404).json({ message: 'API endpoint nahi mila.' });
    });
  }

  app.use(errorHandler);
  return app;
}

import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_dairy',
  jwtSecret: process.env.JWT_SECRET || 'smart_dairy_fallback_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  anomalyThresholdPercent: Number(process.env.ANOMALY_THRESHOLD_PERCENT) || 15,
};

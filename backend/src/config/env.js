import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_dairy',
  jwtSecret: process.env.JWT_SECRET || 'smart_dairy_fallback_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  anomalyThresholdPercent: Number(process.env.ANOMALY_THRESHOLD_PERCENT) || 15,
  collectionRanges: {
    minLitres: Number(process.env.MIN_COLLECTION_LITRES) || 0.1,
    maxLitres: Number(process.env.MAX_COLLECTION_LITRES) || 500,
    minFat: Number(process.env.MIN_COLLECTION_FAT) || 1.0,
    maxFat: Number(process.env.MAX_COLLECTION_FAT) || 15.0,
    minSnf: Number(process.env.MIN_COLLECTION_SNF) || 5.0,
    maxSnf: Number(process.env.MAX_COLLECTION_SNF) || 12.0,
  },
};

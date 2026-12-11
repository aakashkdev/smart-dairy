import mongoose from 'mongoose';
import { env } from './env.js';

let supportsTransactions = false;

export async function connectDB(uri = env.mongodbUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  await mongoose.connect(uri);
  try {
    const hello = await mongoose.connection.db.admin().command({ hello: 1 });
    supportsTransactions = Boolean(hello.setName);
  } catch {
    supportsTransactions = false;
  }
  return mongoose.connection;
}

export function isReplicaSetSupported() {
  return supportsTransactions;
}

/**
 * Runs work inside a MongoDB transaction when connected to a replica set,
 * and executes directly on standalone MongoDB instances (local dev).
 */
export async function withTransaction(fn) {
  if (!supportsTransactions) {
    return fn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export function sessionOpts(session) {
  return session ? { session } : {};
}

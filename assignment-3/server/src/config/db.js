import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer = null;

/**
 * Connects to MongoDB using MONGO_URI, or boots an in-memory MongoDB instance
 * when USE_MEMORY_DB=true or NODE_ENV=test for zero-config demos and tests.
 */
export async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const useMemory =
    process.env.USE_MEMORY_DB === 'true' ||
    process.env.NODE_ENV === 'test' ||
    !process.env.MONGO_URI;

  let uri = process.env.MONGO_URI;

  if (useMemory) {
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri('bloodlink');
    if (process.env.NODE_ENV !== 'test') {
      console.log(`[DB] Started in-memory MongoDB at ${uri}`);
    }
  } else if (process.env.NODE_ENV !== 'test') {
    console.log('[DB] Connecting to configured MONGO_URI...');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Cleanly closes the Mongoose connection and stops any in-memory server.
 */
export async function disconnectDb() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function isMemoryDbActive() {
  return Boolean(memoryServer);
}

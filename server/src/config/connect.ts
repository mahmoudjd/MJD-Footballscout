import { MongoClient } from "mongodb";
import logger from "../logger/logger";

/** Connects to the database named in the URI ("test" if it names none). */
export async function connectDB(mongoURI: string) {
  try {
    logger.info("Connecting to MongoDB...");
    const client = await new MongoClient(mongoURI).connect();
    logger.info("✅ [server]: Connected successfully to MongoDB");
    return client.db();
  } catch (error) {
    logger.error(`❌[error]:Failed to connect to MongoDB:${error}`);
    throw error;
  }
}

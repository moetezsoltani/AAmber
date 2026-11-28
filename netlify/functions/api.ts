import serverless from 'serverless-http';
import { app } from '../../server.js';
import { initializeDatabase } from '../../db.js';

let isInitialized = false;
const serverlessHandler = serverless(app);

export const handler = async (event: any, context: any) => {
  if (!isInitialized) {
    try {
      await initializeDatabase();
      isInitialized = true;
    } catch (err) {
      console.error('Failed to initialize database during function startup:', err);
    }
  }
  return serverlessHandler(event, context);
};

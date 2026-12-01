import express from 'express';
import dotenv from 'dotenv';
import { connectDatabase } from './infrastructure/database/connection.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4011;

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Auth Service is running',
  });
});

const startServer = async (): Promise<void> => {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Auth Service running on port ${PORT}`);
  });
};

startServer();

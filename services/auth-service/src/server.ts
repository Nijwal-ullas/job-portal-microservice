import express from 'express';
import dotenv from 'dotenv';

import { connectDatabase } from './infrastructure/database/connection.js';
import { MongoUserRepository } from './infrastructure/repositories/MongoUserRepository.js';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher.js';
import { JwtTokenService } from './infrastructure/security/JwtTokenService.js';

import { RegisterUser } from './application/use-cases/RegisterUser.js';
import { LoginUser } from './application/use-cases/LoginUser.js';

import { AuthController } from './presentation/controllers/AuthController.js';
import { createAuthRoutes } from './presentation/routes/AuthRoutes.js';
import { createAuthenticateMiddleware } from './presentation/middlewares/authenticate.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 4013;

app.use(express.json());

const userRepository = new MongoUserRepository();
const passwordHasher = new BcryptPasswordHasher();
const tokenService = new JwtTokenService();

const authenticate = createAuthenticateMiddleware(tokenService);

const registerUser = new RegisterUser(userRepository, passwordHasher);

const loginUser = new LoginUser(userRepository, passwordHasher, tokenService);

const authController = new AuthController(registerUser, loginUser);

app.use('/auth', createAuthRoutes(authController, authenticate));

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

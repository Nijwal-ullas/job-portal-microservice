import type { RequestHandler } from 'express';

import type { AccessTokenVerifier } from '../application/interfaces/AccessTokenVerifier.js';

export const createAuthenticate = (tokenVerifier: AccessTokenVerifier): RequestHandler => {
  return (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
      });
      return;
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Access token is required',
      });
      return;
    }

    let user;

    try {
      user = tokenVerifier.verify(token);
    } catch {
      res.status(401).json({
        success: false,
        message: 'Invalid or expired access token',
      });
      return;
    }

    res.locals.user = user;
    next();
  };
};

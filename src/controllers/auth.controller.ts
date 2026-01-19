import type { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';
import type { RegisterInput, LoginInput, RefreshTokenInput } from '../utils/validation';

/**
 * Register a new user
 */
export const registerController = async (
  req: Request<{}, {}, RegisterInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip;

    const result = await authService.register(req.body, userAgent, ipAddress);

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Login user
 */
export const loginController = async (
  req: Request<{}, {}, LoginInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip;

    const result = await authService.login(req.body, userAgent, ipAddress);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Refresh access token
 */
export const refreshController = async (
  req: Request<{}, {}, RefreshTokenInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userAgent = req.headers['user-agent'];
    const ipAddress = req.ip;

    const result = await authService.refreshAccessToken(
      req.body.refreshToken,
      userAgent,
      ipAddress
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Logout user
 */
export const logoutController = async (
  req: Request<{}, {}, RefreshTokenInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await authService.logout(req.body.refreshToken);

    res.status(200).json({
      success: true,
      data: {
        message: 'Logged out successfully',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user
 */
export const getMeController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    res.status(200).json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    next(error);
  }
};

import type { Request, Response, NextFunction } from 'express';
import * as userService from '../services/user.service';
import type { UpdateUserInput } from '../utils/validation';

/**
 * Get all users (admin only)
 */
export const getUsersController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const users = await userService.getAllUsers();
    const sanitizedUsers = users.map(userService.sanitizeUser);

    res.status(200).json({
      success: true,
      data: {
        users: sanitizedUsers,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID (admin only)
 */
export const getUserController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await userService.findUserById(req.params.id);

    if (!user) {
      res.status(404).json({
        success: false,
        error: {
          message: 'User not found',
          code: 'USER_NOT_FOUND',
          status: 404,
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: {
        user: userService.sanitizeUser(user),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user (admin or self)
 */
export const updateUserController = async (
  req: Request<{ id: string }, {}, UpdateUserInput>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const updatedUser = await userService.updateUser(req.params.id, req.body);

    res.status(200).json({
      success: true,
      data: {
        user: userService.sanitizeUser(updatedUser),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user (admin only)
 */
export const deleteUserController = async (
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await userService.deleteUser(req.params.id);

    res.status(200).json({
      success: true,
      data: {
        message: 'User deleted successfully',
      },
    });
  } catch (error) {
    next(error);
  }
};

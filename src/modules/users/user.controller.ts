import type { Request, Response } from 'express';
import sendResponse from '../../utility/sendResponse';
import { userService } from './user.service';
import { USER_ROLE } from '../../types';

// create user
const createUser = async (req: Request, res: Response) => {
  try {
    // console.log(req.body);
    const { role } = req.body;

    if (role !== undefined && !Object.values(USER_ROLE).includes(role)) {
      return sendResponse(res, {
        statusCode: 400,
        success: false,
        message: 'Role must be contributor or maintainer',
      });
    }

    const result = await userService.createUserIntoDB(req.body);
    console.log(result);

    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: 'User registered successfully',
      data: result.rows[0],
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};

const signInUser = async (req: Request, res: Response) => {
  try {
    const result = await userService.signInUserIntoDB(req.body);
    const { accessToken, userResult } = result;
    sendResponse(res, {
      statusCode: 201,
      success: true,
      message: 'Login successful',
      data: { token: accessToken, user: userResult.rows[0] },
    });
  } catch (error: any) {
    sendResponse(res, {
      statusCode: 500,
      success: false,
      message: error.message,
      error: error,
    });
  }
};

export const userController = {
  createUser,
  signInUser,
};

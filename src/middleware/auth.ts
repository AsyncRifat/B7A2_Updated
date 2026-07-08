import type { NextFunction, Request, Response } from 'express';
import config from '../config';
import jwt, { type JwtPayload } from 'jsonwebtoken';
import { pool } from '../db';
import type { ROLE } from '../types';

const auth = (...roles: ROLE[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      // console.log(req.headers.authorization);

      // *1. Check if the token exists
      const token = req.headers.authorization;
      if (!token) {
        return res.status(401).json({
          success: false,
          message: 'Unauthorized access!!',
        });
      }
      // *2. Verify the token
      const decoded = jwt.verify(
        token as string,
        config.jwtSecret as string,
      ) as JwtPayload;
      // console.log('decoded user', decoded); //for checking

      // *3. Find the user into database
      const userData = await pool.query(`SELECT * FROM users WHERE email=$1`, [
        decoded.email,
      ]);
      // console.log(userData.rows[0]); //for checking
      const user = userData.rows[0];

      if (userData.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found!',
        });
      }

      if (roles.length && !roles.includes(user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Unauthorized!!,This role have no access!',
        });
      }

      req.currentUser = decoded;

      next();
    } catch (error) {
      next(error);
    }
  };
};
export default auth;

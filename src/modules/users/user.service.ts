import config from '../../config';
import { pool } from '../../db';
import type { IUser } from './user.interface';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const createUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;

  const hashPassword = await bcrypt.hash(password, 10);
  // console.log(name, hashPassword, email, role);

  const result = await pool.query(
    `INSERT INTO users(name,email,password,role) VALUES($1,$2,$3,COALESCE($4,'contributor')) RETURNING *`,
    [name, email, hashPassword, role],
  );
  // not return password
  delete result.rows[0].password;
  return result;
};

const signInUserIntoDB = async (payload: {
  email: string;
  password: string;
}) => {
  const { email, password } = payload;
  // console.log(email, password);

  // *1. check if the user exists - Done
  const userResult = await pool.query(`SELECT * FROM users WHERE email =$1`, [
    email,
  ]);
  // console.log(userResult.rows[0]);

  if (userResult.rows.length === 0) {
    throw new Error('Invalid Credentials');
  }

  // *2. compare the password - Done
  const user = userResult.rows[0];
  const matchPassword = await bcrypt.compare(password, user.password);
  // console.log(matchPassword); //true

  if (!matchPassword) {
    throw new Error('Invalid Credentials');
  }

  // *3. Generate access token - Done
  const jwtPayload = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
  const accessToken = jwt.sign(jwtPayload, config.jwtSecret as string, {
    expiresIn: '1d',
  });
  // console.log(accessToken);

  // not return password
  delete userResult.rows[0].password;
  return { accessToken, userResult };
};
export const userService = {
  createUserIntoDB,
  signInUserIntoDB,
};

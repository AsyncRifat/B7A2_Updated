import { Router } from 'express';
import { userController } from './user.controller';

const router = Router();
// create user
router.post('/signup', userController.createUser);
router.post('/login', userController.signInUser);

export const userRoute = router;

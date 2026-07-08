import express, {
  type Application,
  type Request,
  type Response,
} from 'express';
import { userRoute } from './modules/users/user.route';
import { issueRoute } from './modules/issues/issues.route';
const app: Application = express();

// middleware
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    message: 'DevPulse',
    author: 'Ibrahim Rifat',
  });
});

app.use('/api/auth', userRoute);
app.use('/api/issues', issueRoute);

export default app;

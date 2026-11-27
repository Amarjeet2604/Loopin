// import 'dotenv/config';
// import express from 'express';
// import cors from 'cors';
// import { clerkMiddleware } from '@clerk/express';
// import { serve } from 'inngest/express';

// import connectDB from './configs/db.js';
// import { inngest, functions } from './inngest/index.js';
// import userRouter from './routes/userRoutes.js';
// import postRouter from './routes/postRoutes.js';
// import storyRouter from './routes/storyRoutes.js';
// import messageRouter from './routes/messageRoutes.js';

// const app = express();

// await connectDB();

// app.use(express.json());
// app.use(
//   cors({
//     origin: process.env.FRONTEND_URL || 'http://localhost:5173',
//   })
// );
// app.use(clerkMiddleware());

// app.get('/', (req, res) => res.send('PingUp server is running'));

// // Inngest endpoint (background jobs + Clerk webhook events)
// app.use('/api/inngest', serve({ client: inngest, functions }));

// app.use('/api/user', userRouter);
// app.use('/api/post', postRouter);
// app.use('/api/story', storyRouter);
// app.use('/api/message', messageRouter);

// const PORT = process.env.PORT || 4000;
// app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));


import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { clerkMiddleware } from '@clerk/express';
import { serve } from 'inngest/express';

import connectDB from './configs/db.js';
import { inngest, functions } from './inngest/index.js';
import userRouter from './routes/userRoutes.js';
import postRouter from './routes/postRoutes.js';
import storyRouter from './routes/storyRoutes.js';
import messageRouter from './routes/messageRoutes.js';

const app = express();

await connectDB();

app.use(express.json());

// Allow FRONTEND_URL (comma separated, trailing slash ignored) and any localhost port in dev.
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''));
const localhostRegex = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

app.use(
  cors({
    origin: (origin, callback) => {
      const ok = !origin || allowedOrigins.includes(origin) || localhostRegex.test(origin);
      if (!ok) console.log('CORS blocked origin:', origin);
      callback(null, ok);
    },
  })
);

// simple request log so you can see what reaches the server
app.use((req, res, next) => {
  console.log(req.method, req.originalUrl);
  next();
});

app.use(clerkMiddleware());

app.get('/', (req, res) => res.send('PingUp server is running'));

// Inngest endpoint (background jobs + Clerk webhook events)
app.use('/api/inngest', serve({ client: inngest, functions }));

app.use('/api/user', userRouter);
app.use('/api/post', postRouter);
app.use('/api/story', storyRouter);
app.use('/api/message', messageRouter);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server is running on port ${PORT}`));
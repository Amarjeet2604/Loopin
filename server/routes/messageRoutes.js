import express from 'express';
import upload from '../configs/multer.js';
import { protect } from '../middlewares/auth.js';
import {
  getChatMessages,
  getUserRecentMessages,
  sendMessage,
  sseController,
} from '../controllers/messageController.js';

const messageRouter = express.Router();

// NOTE: '/recent' must be declared before '/:userId'
messageRouter.get('/recent', protect, getUserRecentMessages);
messageRouter.get('/:userId', sseController);
messageRouter.post('/send', protect, upload.single('image'), sendMessage);
messageRouter.post('/get', protect, getChatMessages);

export default messageRouter;

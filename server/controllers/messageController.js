import { getAuth } from '@clerk/express';
import Message from '../models/Message.js';
import { uploadImage } from '../configs/imageKit.js';

// userId -> open SSE response. Lives in memory, so it only works on a single server instance.
const connections = {};

// GET /api/message/:userId  -> Server-Sent Events stream
export const sseController = (req, res) => {
  const { userId } = req.params;
  console.log('New client connected:', userId);

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders?.();

  connections[userId] = res;
  res.write('data: {"message":"Connected to SSE stream"}\n\n');

  req.on('close', () => {
    delete connections[userId];
    console.log('Client disconnected:', userId);
  });
};

// POST /api/message/send  (multipart: image)
export const sendMessage = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { to_user_id, text } = req.body;
    const image = req.file;

    let media_url = '';
    const message_type = image ? 'image' : 'text';

    if (image) media_url = await uploadImage(image, 1280);

    const message = await Message.create({
      from_user_id: userId,
      to_user_id,
      text,
      message_type,
      media_url,
    });

    res.json({ success: true, message });

    // push to the receiver if they are online
    const messageWithUserData = await Message.findById(message._id).populate(
      'from_user_id'
    );
    if (connections[to_user_id]) {
      connections[to_user_id].write(
        `data: ${JSON.stringify(messageWithUserData)}\n\n`
      );
    }
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/message/get   { to_user_id }
export const getChatMessages = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { to_user_id } = req.body;

    const messages = await Message.find({
      $or: [
        { from_user_id: userId, to_user_id },
        { from_user_id: to_user_id, to_user_id: userId },
      ],
    }).sort({ createdAt: 1 });

    // mark messages sent to me as seen
    await Message.updateMany(
      { from_user_id: to_user_id, to_user_id: userId },
      { seen: true }
    );

    res.json({ success: true, messages });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// GET /api/message/recent
export const getUserRecentMessages = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const messages = await Message.find({ to_user_id: userId })
      .populate('from_user_id to_user_id')
      .sort({ createdAt: -1 });

    res.json({ success: true, messages });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

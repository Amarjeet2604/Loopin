import { getAuth } from '@clerk/express';
import Story from '../models/Story.js';
import User from '../models/User.js';
import { uploadMedia } from '../configs/imageKit.js';
import { inngest } from '../inngest/index.js';

// POST /api/story/create  (multipart: media)
export const addUserStory = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { content = '', media_type, background_color } = req.body;
    const media = req.file;

    let media_url = '';
    if (media_type === 'image' || media_type === 'video') {
      if (!media) {
        return res.json({ success: false, message: 'Media file is required' });
      }
      media_url = await uploadMedia(media);
    }

    const story = await Story.create({
      user: userId,
      content,
      media_url,
      media_type,
      background_color,
    });

    // schedule deletion after 24 hours
    await inngest.send({
      name: 'app/story.delete',
      data: { storyId: story._id },
    });

    res.json({ success: true });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// GET /api/story/get
export const getStories = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const user = await User.findById(userId);

    const userIds = [userId, ...user.connections, ...user.following];
    const stories = await Story.find({ user: { $in: userIds } })
      .populate('user')
      .sort({ createdAt: -1 });

    res.json({ success: true, stories });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

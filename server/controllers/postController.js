import { getAuth } from '@clerk/express';
import Post from '../models/Post.js';
import User from '../models/User.js';
import { uploadImage } from '../configs/imageKit.js';

// POST /api/post/add  (multipart: images[])
export const addPost = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { content = '', post_type } = req.body;
    const images = req.files || [];

    let image_urls = [];
    if (images.length) {
      image_urls = await Promise.all(images.map((img) => uploadImage(img, 1280)));
    }

    await Post.create({ user: userId, content, image_urls, post_type });

    res.json({ success: true, message: 'Post created successfully' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// GET /api/post/feed
export const getFeedPosts = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const user = await User.findById(userId);

    // posts from me, my connections and the people I follow
    const userIds = [userId, ...user.connections, ...user.following];
    const posts = await Post.find({ user: { $in: userIds } })
      .populate('user')
      .sort({ createdAt: -1 });

    res.json({ success: true, posts });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/post/like   { postId }
export const likePost = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { postId } = req.body;

    const post = await Post.findById(postId);
    if (!post) {
      return res.json({ success: false, message: 'Post not found' });
    }

    if (post.likes_count.includes(userId)) {
      post.likes_count = post.likes_count.filter((id) => id !== userId);
      await post.save();
      return res.json({ success: true, message: 'Post unliked' });
    }

    post.likes_count.push(userId);
    await post.save();
    res.json({ success: true, message: 'Post liked' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

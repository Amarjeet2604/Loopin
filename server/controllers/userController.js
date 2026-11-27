import { clerkClient, getAuth } from '@clerk/express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Connection from '../models/Connection.js';
import { uploadImage } from '../configs/imageKit.js';
import { inngest } from '../inngest/index.js';

// GET /api/user/data
// export const getUserData = async (req, res) => {
//   try {
//     const { userId } = getAuth(req);
//     const user = await User.findById(userId);
//     if (!user) {
//       return res.json({ success: false, message: 'User not found' });
//     }
//     res.json({ success: true, user });
//   } catch (error) {
//     console.log(error);
//     res.json({ success: false, message: error.message });
//   }
// };


export const getUserData = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    let user = await User.findById(userId);

    // If the Clerk -> Inngest sync hasn't created the user yet, create it now from Clerk.
    if (!user) {
      const cu = await clerkClient.users.getUser(userId);
      const email = cu.emailAddresses[0]?.emailAddress || '';
      let username = email.split('@')[0] || `user${Date.now()}`;
        // Dev safety: remove a stale record with the same email but an old/different id
      // (e.g. left over from an earlier Clerk app or an older version of this project).
      if (email) await User.deleteOne({ email, _id: { $ne: userId } });

      if (await User.findOne({ username })) {
        username += Math.floor(Math.random() * 10000);
      }
      user = await User.create({
        _id: userId,
        email,
        full_name: `${cu.firstName || ''} ${cu.lastName || ''}`.trim() || username,
        profile_picture: cu.imageUrl,
        username,
      });
    }

    res.json({ success: true, user });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/update  (multipart: profile, cover)
export const updateUserData = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    let { username, bio, location, full_name } = req.body;

    const tempUser = await User.findById(userId);

    if (!username) username = tempUser.username;

    if (tempUser.username !== username) {
      const taken = await User.findOne({ username });
      if (taken) {
        // keep the old username if the new one is already used
        username = tempUser.username;
      }
    }

    const updatedData = {
      username,
      bio: bio ?? tempUser.bio,
      location: location ?? tempUser.location,
      full_name: full_name || tempUser.full_name,
    };

    const profile = req.files?.profile?.[0];
    const cover = req.files?.cover?.[0];

    if (profile) updatedData.profile_picture = await uploadImage(profile, 512);
    if (cover) updatedData.cover_photo = await uploadImage(cover, 1280);

    const user = await User.findByIdAndUpdate(userId, updatedData, {
      new: true,
    });

    res.json({ success: true, user, message: 'Profile updated successfully' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/discover   { input }
export const discoverUsers = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { input = '' } = req.body;
    const regex = new RegExp(input.trim(), 'i');

    const allUsers = await User.find({
      $or: [
        { username: regex },
        { email: regex },
        { full_name: regex },
        { location: regex },
      ],
    });

    const users = allUsers.filter((user) => user._id !== userId);
    res.json({ success: true, users });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/follow   { id }
export const followUser = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { id } = req.body;

    if (id === userId) {
      return res.json({ success: false, message: 'You cannot follow yourself' });
    }

    const user = await User.findById(userId);
    if (user.following.includes(id)) {
      return res.json({
        success: false,
        message: 'You are already following this user',
      });
    }

    user.following.push(id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.followers.push(userId);
    await toUser.save();

    res.json({ success: true, message: 'Now you are following this user' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/unfollow   { id }
export const unfollowUser = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { id } = req.body;

    const user = await User.findById(userId);
    user.following = user.following.filter((u) => u !== id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.followers = toUser.followers.filter((u) => u !== userId);
    await toUser.save();

    res.json({
      success: true,
      message: 'You are no longer following this user',
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/connect   { id }
export const sendConnectionRequest = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { id } = req.body;

    if (id === userId) {
      return res.json({
        success: false,
        message: 'You cannot connect with yourself',
      });
    }

    // max 20 requests in the last 24 hours
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const recentRequests = await Connection.find({
      from_user_id: userId,
      createdAt: { $gt: last24Hours },
    });
    if (recentRequests.length >= 20) {
      return res.json({
        success: false,
        message: 'You have sent more than 20 connection requests in the last 24 hours',
      });
    }

    const existing = await Connection.findOne({
      $or: [
        { from_user_id: userId, to_user_id: id },
        { from_user_id: id, to_user_id: userId },
      ],
    });

    if (!existing) {
      const newConnection = await Connection.create({
        from_user_id: userId,
        to_user_id: id,
      });

      // email now + reminder after 24 hours
      await inngest.send({
        name: 'app/connection-request',
        data: { connectionId: newConnection._id },
      });

      return res.json({
        success: true,
        message: 'Connection request sent successfully',
      });
    }

    if (existing.status === 'accepted') {
      return res.json({
        success: false,
        message: 'You are already connected with this user',
      });
    }

    return res.json({ success: false, message: 'Connection request pending' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// GET /api/user/connections
export const getUserConnections = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const user = await User.findById(userId).populate(
      'connections followers following'
    );

    const pending = await Connection.find({
      to_user_id: userId,
      status: 'pending',
    }).populate('from_user_id');

    const pendingConnections = pending.map((c) => c.from_user_id);

    res.json({
      success: true,
      connections: user.connections,
      followers: user.followers,
      following: user.following,
      pendingConnections,
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/accept   { id }
export const acceptConnectionRequest = async (req, res) => {
  try {
    const { userId } = getAuth(req);
    const { id } = req.body;

    const connection = await Connection.findOne({
      from_user_id: id,
      to_user_id: userId,
    });
    if (!connection) {
      return res.json({ success: false, message: 'Connection not found' });
    }

    const user = await User.findById(userId);
    user.connections.push(id);
    await user.save();

    const toUser = await User.findById(id);
    toUser.connections.push(userId);
    await toUser.save();

    connection.status = 'accepted';
    await connection.save();

    res.json({ success: true, message: 'Connection accepted successfully' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

// POST /api/user/profiles   { profileId }
export const getUserProfiles = async (req, res) => {
  try {
    const { profileId } = req.body;
    const profile = await User.findById(profileId);
    if (!profile) {
      return res.json({ success: false, message: 'Profile not found' });
    }
    const posts = await Post.find({ user: profileId }).populate('user');
    res.json({ success: true, profile, posts });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
};

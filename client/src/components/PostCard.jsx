import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { useSelector } from 'react-redux';
import { BadgeCheck, Heart, MessageCircle, Share2 } from 'lucide-react';
import moment from 'moment';
import toast from 'react-hot-toast';
import api, { authHeader } from '../api/axios.js';
import { avatarFor } from '../assets/assets.js';

// Renders #hashtags in colour without using dangerouslySetInnerHTML (no XSS risk).
const renderContent = (text = '') =>
  text.split(/(#\w+)/g).map((part, i) =>
    part.startsWith('#') ? (
      <span key={i} className="text-indigo-600">
        {part}
      </span>
    ) : (
      <span key={i}>{part}</span>
    )
  );

const PostCard = ({ post }) => {
  const currentUser = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const navigate = useNavigate();
  const [likes, setLikes] = useState(post.likes_count);

  const handleLike = async () => {
    try {
      const { data } = await api.post(
        '/api/post/like',
        { postId: post._id },
        authHeader(await getToken())
      );
      if (data.success) {
        setLikes((prev) =>
          prev.includes(currentUser._id)
            ? prev.filter((id) => id !== currentUser._id)
            : [...prev, currentUser._id]
        );
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin}/profile/${post.user._id}`
      );
      toast.success('Profile link copied');
    } catch {
      toast.error('Could not copy link');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow p-4 space-y-4 w-full max-w-2xl">
      {/* user info */}
      <div
        onClick={() => navigate(`/profile/${post.user._id}`)}
        className="inline-flex items-center gap-3 cursor-pointer"
      >
        <img
          src={avatarFor(post.user)}
          alt=""
          className="w-10 h-10 rounded-full shadow object-cover"
        />
        <div>
          <div className="flex items-center space-x-1">
            <span>{post.user.full_name}</span>
            <BadgeCheck className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-gray-500 text-sm">
            @{post.user.username} • {moment(post.createdAt).fromNow()}
          </div>
        </div>
      </div>

      {post.content && (
        <div className="text-gray-800 text-sm whitespace-pre-line">
          {renderContent(post.content)}
        </div>
      )}

      {post.image_urls?.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {post.image_urls.map((img, index) => (
            <img
              key={index}
              src={img}
              alt=""
              className={`w-full h-48 object-cover rounded-lg ${
                post.image_urls.length === 1 ? 'col-span-2 h-auto max-h-96' : ''
              }`}
            />
          ))}
        </div>
      )}

      {/* actions */}
      <div className="flex items-center gap-4 text-gray-600 text-sm pt-2 border-t border-gray-300">
        <div className="flex items-center gap-1">
          <Heart
            onClick={handleLike}
            className={`w-4 h-4 cursor-pointer ${
              likes.includes(currentUser?._id) ? 'text-red-500 fill-red-500' : ''
            }`}
          />
          <span>{likes.length}</span>
        </div>
        <div className="flex items-center gap-1">
          <MessageCircle className="w-4 h-4" />
          <span>0</span>
        </div>
        <div onClick={handleShare} className="flex items-center gap-1 cursor-pointer">
          <Share2 className="w-4 h-4" />
        </div>
      </div>
    </div>
  );
};

export default PostCard;

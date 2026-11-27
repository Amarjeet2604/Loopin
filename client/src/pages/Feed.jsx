import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import toast from 'react-hot-toast';
import api, { authHeader } from '../api/axios.js';
import Loading from '../components/Loading.jsx';
import StoriesBar from '../components/StoriesBar.jsx';
import PostCard from '../components/PostCard.jsx';
import RecentMessages from '../components/RecentMessages.jsx';

const Feed = () => {
  const [feeds, setFeeds] = useState([]);
  const [loading, setLoading] = useState(true);
  const { getToken } = useAuth();

  useEffect(() => {
    const fetchFeeds = async () => {
      try {
        const { data } = await api.get('/api/post/feed', authHeader(await getToken()));
        if (data.success) setFeeds(data.posts);
        else toast.error(data.message);
      } catch (error) {
        toast.error(error.message);
      }
      setLoading(false);
    };
    fetchFeeds();
  }, [getToken]);

  if (loading) return <Loading />;

  return (
    <div className="h-full overflow-y-scroll no-scrollbar py-10 xl:pr-5 flex items-start justify-center xl:gap-8">
      {/* stories and posts */}
      <div>
        <StoriesBar />
        <div className="p-4 space-y-6">
          {feeds.length === 0 && (
            <p className="text-gray-500">
              Nothing here yet. Follow people on Discover or create your first post.
            </p>
          )}
          {feeds.map((post) => (
            <PostCard key={post._id} post={post} />
          ))}
        </div>
      </div>

      {/* right sidebar */}
      <div className="max-xl:hidden sticky top-0">
        <div className="max-w-xs bg-white text-xs p-4 rounded-md inline-flex flex-col gap-2 shadow">
          <h3 className="text-slate-800 font-semibold">Sponsored</h3>
          <p className="text-slate-600">Grow your audience and reach more people with PingUp.</p>
        </div>
        <RecentMessages />
      </div>
    </div>
  );
};

export default Feed;

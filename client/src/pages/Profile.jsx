import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useAuth } from '@clerk/clerk-react';
import moment from 'moment';
import toast from 'react-hot-toast';
import api, { authHeader } from '../api/axios.js';
import Loading from '../components/Loading.jsx';
import UserProfileInfo from '../components/UserProfileInfo.jsx';
import PostCard from '../components/PostCard.jsx';
import ProfileModal from '../components/ProfileModal.jsx';

const Profile = () => {
  const currentUser = useSelector((state) => state.user.value);
  const { getToken } = useAuth();
  const { profileId } = useParams();

  const [user, setUser] = useState(null);
  const [posts, setPosts] = useState([]);
  const [activeTab, setActiveTab] = useState('posts');
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => {
    const fetchUser = async (id) => {
      try {
        const { data } = await api.post('/api/user/profiles', { profileId: id }, authHeader(await getToken()));
        if (data.success) {
          setUser(data.profile);
          setPosts(data.posts);
        } else {
          toast.error(data.message);
        }
      } catch (error) {
        toast.error(error.message);
      }
    };

    if (profileId) fetchUser(profileId);
    else if (currentUser) fetchUser(currentUser._id);
  }, [profileId, currentUser, getToken]);

  if (!user) return <Loading />;

  const mediaPosts = posts.filter((post) => post.image_urls?.length > 0);

  return (
    <div className="relative h-full overflow-y-scroll bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        {/* profile card */}
        <div className="bg-white rounded-2xl shadow overflow-hidden">
          <div
            className="h-40 md:h-56 bg-gradient-to-r from-indigo-200 via-purple-200 to-pink-200 bg-cover bg-center"
            style={user.cover_photo ? { backgroundImage: `url(${user.cover_photo})` } : undefined}
          />
          <UserProfileInfo
            user={user}
            posts={posts}
            profileId={profileId}
            setShowEdit={setShowEdit}
          />
        </div>

        {/* tabs */}
        <div className="mt-6">
          <div className="bg-white rounded-xl shadow p-1 flex max-w-md mx-auto">
            {['posts', 'media'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                  activeTab === tab ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          {activeTab === 'posts' && (
            <div className="mt-6 flex flex-col items-center gap-6">
              {posts.length === 0 && <p className="text-gray-500">No posts yet.</p>}
              {posts.map((post) => (
                <PostCard key={post._id} post={post} />
              ))}
            </div>
          )}

          {activeTab === 'media' && (
            <div className="flex flex-wrap mt-6 max-w-6xl">
              {mediaPosts.length === 0 && <p className="text-gray-500">No media yet.</p>}
              {mediaPosts.map((post) =>
                post.image_urls.map((image, index) => (
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={image}
                    key={`${post._id}-${index}`}
                    className="relative group"
                  >
                    <img src={image} alt="" className="w-64 aspect-video object-cover" />
                    <p className="absolute right-0 bottom-0 text-xs p-1 px-3 backdrop-blur-xl text-white opacity-0 group-hover:opacity-100 transition duration-300">
                      Posted {moment(post.createdAt).fromNow()}
                    </p>
                  </a>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {showEdit && <ProfileModal setShowEdit={setShowEdit} />}
    </div>
  );
};

export default Profile;

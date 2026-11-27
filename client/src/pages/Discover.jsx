import { useEffect, useState } from 'react';
import { useAuth } from '@clerk/clerk-react';
import { Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { authHeader } from '../api/axios.js';
import Loading from '../components/Loading.jsx';
import UserCard from '../components/UserCard.jsx';

const Discover = () => {
  const { getToken } = useAuth();
  const [input, setInput] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  const search = async (query) => {
    try {
      setLoading(true);
      const { data } = await api.post(
        '/api/user/discover',
        { input: query },
        authHeader(await getToken())
      );
      if (data.success) setUsers(data.users);
      else toast.error(data.message);
    } catch (error) {
      toast.error(error.message);
    }
    setLoading(false);
  };

  // show everyone on first load
  useEffect(() => {
    search('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    if (e.key === 'Enter') search(input);
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="max-w-6xl mx-auto p-6">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">Discover People</h1>
          <p className="text-slate-600">Connect with amazing people and grow your network</p>
        </div>

        <div className="mb-8 shadow-md rounded-md border border-slate-200/60 bg-white/80">
          <div className="p-6">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search people by name, username, bio, or location..."
                className="pl-10 sm:pl-12 py-2 w-full border border-gray-300 rounded-md max-sm:text-sm"
                onChange={(e) => setInput(e.target.value)}
                value={input}
                onKeyUp={handleSearch}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <Loading height="60vh" />
        ) : (
          <div className="flex flex-wrap gap-6">
            {users.length === 0 && <p className="text-gray-500">No users found.</p>}
            {users.map((user) => (
              <UserCard user={user} key={user._id} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Discover;

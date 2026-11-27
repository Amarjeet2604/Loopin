import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import moment from 'moment';
import api, { authHeader } from '../api/axios.js';
import { avatarFor } from '../assets/assets.js';

const RecentMessages = () => {
  const [messages, setMessages] = useState([]);
  const { user } = useUser();
  const { getToken } = useAuth();

  useEffect(() => {
    const fetchRecentMessages = async () => {
      try {
        const { data } = await api.get('/api/message/recent', authHeader(await getToken()));
        if (!data.success) return;

        // keep only the latest message per sender
        const grouped = data.messages.reduce((acc, message) => {
          const senderId = message.from_user_id._id;
          if (!acc[senderId] || new Date(message.createdAt) > new Date(acc[senderId].createdAt)) {
            acc[senderId] = message;
          }
          return acc;
        }, {});

        setMessages(
          Object.values(grouped).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        );
      } catch (error) {
        console.log(error.message);
      }
    };

    if (user) {
      fetchRecentMessages();
      const interval = setInterval(fetchRecentMessages, 30000);
      return () => clearInterval(interval);
    }
  }, [user, getToken]);

  return (
    <div className="bg-white max-w-xs mt-4 p-4 min-h-20 rounded-md shadow text-xs text-slate-800">
      <h3 className="font-semibold text-slate-8 mb-4">Recent Messages</h3>
      <div className="flex flex-col max-h-56 overflow-y-scroll no-scrollbar">
        {messages.length === 0 && <p className="text-gray-400">No messages yet</p>}
        {messages.map((message) => (
          <Link
            to={`/messages/${message.from_user_id._id}`}
            key={message._id}
            className="flex items-start gap-2 py-2 hover:bg-slate-100"
          >
            <img
              src={avatarFor(message.from_user_id)}
              alt=""
              className="w-8 h-8 rounded-full object-cover"
            />
            <div className="w-full">
              <div className="flex justify-between">
                <p className="font-medium">{message.from_user_id.full_name}</p>
                <p className="text-[10px] text-slate-400">{moment(message.createdAt).fromNow()}</p>
              </div>
              <div className="flex justify-between">
                <p className="text-gray-500">
                  {message.text ? message.text : 'Media'}
                </p>
                {!message.seen && (
                  <p className="bg-indigo-500 text-white w-4 h-4 flex items-center justify-center rounded-full text-[10px]">
                    1
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default RecentMessages;

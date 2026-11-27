import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '@clerk/clerk-react';
import { ImageIcon, SendHorizonal } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { authHeader } from '../api/axios.js';
import { avatarFor } from '../assets/assets.js';
import { addMessage, fetchMessages, resetMessages } from '../features/messages/messagesSlice.js';

const ChatBox = () => {
  const { messages } = useSelector((state) => state.messages);
  const { userId } = useParams();
  const { getToken } = useAuth();
  const dispatch = useDispatch();

  const [text, setText] = useState('');
  const [image, setImage] = useState(null);
  const [user, setUser] = useState(null);
  const messagesEndRef = useRef(null);

  const connections = useSelector((state) => state.connections.connections);

  // load chat history when the conversation changes
  useEffect(() => {
    const load = async () => {
      dispatch(fetchMessages({ token: await getToken(), userId }));
    };
    load();
    return () => {
      dispatch(resetMessages());
    };
  }, [userId, getToken, dispatch]);

  // find the person we are chatting with
  useEffect(() => {
    if (connections.length > 0) {
      setUser(connections.find((c) => c._id === userId) || null);
    }
  }, [connections, userId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    try {
      if (!text.trim() && !image) return;

      const formData = new FormData();
      formData.append('to_user_id', userId);
      formData.append('text', text);
      if (image) formData.append('image', image);

      const { data } = await api.post('/api/message/send', formData, authHeader(await getToken()));
      if (data.success) {
        setText('');
        setImage(null);
        dispatch(addMessage(data.message));
      } else {
        throw new Error(data.message);
      }
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (!user) {
    return <p className="p-6 text-gray-500">Loading chat… (you can only chat with your connections)</p>;
  }

  return (
    <div className="flex flex-col h-screen">
      {/* header */}
      <div className="flex items-center gap-2 p-2 md:px-10 xl:pl-42 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-gray-300">
        <img src={avatarFor(user)} alt="" className="size-8 rounded-full object-cover" />
        <div>
          <p className="font-medium">{user.full_name}</p>
          <p className="text-sm text-gray-500 -mt-1.5">@{user.username}</p>
        </div>
      </div>

      {/* messages */}
      <div className="p-5 md:px-10 h-full overflow-y-scroll">
        <div className="space-y-4 max-w-4xl mx-auto">
          {messages.map((message, index) => {
            const mine = message.to_user_id === userId;
            return (
              <div key={message._id || index} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                <div
                  className={`p-2 text-sm max-w-sm bg-white text-slate-700 rounded-lg shadow ${
                    mine ? 'rounded-br-none' : 'rounded-bl-none'
                  }`}
                >
                  {message.message_type === 'image' && (
                    <img src={message.media_url} alt="" className="w-full max-w-sm rounded-lg mb-1" />
                  )}
                  {message.text && <p>{message.text}</p>}
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* input */}
      <div className="px-4 pb-4">
        <div className="flex items-center gap-3 pl-5 p-1.5 bg-white w-full max-w-xl mx-auto border border-gray-200 shadow rounded-full">
          <input
            type="text"
            className="flex-1 outline-none text-slate-700"
            placeholder="Type a message..."
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            onChange={(e) => setText(e.target.value)}
            value={text}
          />

          <label htmlFor="image">
            {image ? (
              <img src={URL.createObjectURL(image)} alt="" className="h-8 rounded" />
            ) : (
              <ImageIcon className="size-7 text-gray-400 cursor-pointer" />
            )}
            <input
              type="file"
              id="image"
              accept="image/*"
              hidden
              onChange={(e) => setImage(e.target.files[0])}
            />
          </label>

          <button
            onClick={sendMessage}
            className="bg-gradient-to-br from-indigo-500 to-purple-600 hover:from-indigo-700 hover:to-purple-800 active:scale-95 cursor-pointer text-white p-2 rounded-full"
          >
            <SendHorizonal size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatBox;

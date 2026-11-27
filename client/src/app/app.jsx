import { useEffect, useRef } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { useAuth, useUser } from '@clerk/clerk-react';
import { useDispatch } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';

import Login from './pages/Login.jsx';
import Layout from './pages/Layout.jsx';
import Feed from './pages/Feed.jsx';
import Messages from './pages/Messages.jsx';
import ChatBox from './pages/ChatBox.jsx';
import Connections from './pages/Connections.jsx';
import Discover from './pages/Discover.jsx';
import Profile from './pages/Profile.jsx';
import CreatePost from './pages/CreatePost.jsx';
import Notification from './components/Notification.jsx';

import { fetchUser } from './features/user/userSlice.js';
import { fetchConnections } from './features/connections/connectionsSlice.js';
import { addMessage } from './features/messages/messagesSlice.js';

const App = () => {
  const { user } = useUser();
  const { getToken } = useAuth();
  const { pathname } = useLocation();
  const pathnameRef = useRef(pathname);
  const dispatch = useDispatch();

  // load the logged-in user + connections
  useEffect(() => {
    const load = async () => {
      if (!user) return;
      try {
        console.log('Requesting Clerk token...');
        const token = await Promise.race([
          getToken(),
          new Promise((_, reject) =>
            setTimeout(
              () =>
                reject(
                  new Error(
                    'Clerk token timed out. Turn off Brave Shields / ad-blockers for localhost and refresh.'
                  )
                ),
              8000
            )
          ),
        ]);
        console.log('Clerk token received:', !!token);
        if (!token) throw new Error('Clerk returned no token');
        dispatch(fetchUser(token));
        dispatch(fetchConnections(token));
      } catch (error) {
        console.error('Load failed:', error);
        toast.error(`Load failed: ${error.message}`);
      }
    };
    load();
  }, [user, getToken, dispatch]);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  // realtime messages through Server-Sent Events
  useEffect(() => {
    if (!user) return;

    const baseURL = import.meta.env.VITE_BASEURL || 'http://localhost:4000';
    const eventSource = new EventSource(`${baseURL}/api/message/${user.id}`);

    eventSource.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (!message.from_user_id) return; // initial "connected" ping

      if (pathnameRef.current === `/messages/${message.from_user_id._id}`) {
        dispatch(addMessage(message));
      } else {
        toast.custom((t) => <Notification t={t} message={message} />, {
          position: 'bottom-right',
        });
      }
    };

    return () => eventSource.close();
  }, [user, dispatch]);

  return (
    <>
      <Toaster />
      <Routes>
        <Route path="/" element={user ? <Layout /> : <Login />}>
          <Route index element={<Feed />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:userId" element={<ChatBox />} />
          <Route path="connections" element={<Connections />} />
          <Route path="discover" element={<Discover />} />
          <Route path="profile" element={<Profile />} />
          <Route path="profile/:profileId" element={<Profile />} />
          <Route path="create-post" element={<CreatePost />} />
        </Route>
      </Routes>
    </>
  );
};

export default App;
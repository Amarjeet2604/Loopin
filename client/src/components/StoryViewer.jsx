import { useEffect, useState } from 'react';
import { BadgeCheck, X } from 'lucide-react';
import { avatarFor } from '../assets/assets.js';

const IMAGE_DURATION = 10000; // ms

const StoryViewer = ({ viewStory, setViewStory }) => {
  const [progress, setProgress] = useState(0);

  // progress bar for text/image stories, auto-close when it fills up
  useEffect(() => {
    if (viewStory.media_type === 'video') return;

    setProgress(0);
    const start = Date.now();
    const interval = setInterval(() => {
      const pct = ((Date.now() - start) / IMAGE_DURATION) * 100;
      if (pct >= 100) {
        clearInterval(interval);
        setViewStory(null);
      } else {
        setProgress(pct);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [viewStory, setViewStory]);

  const renderContent = () => {
    switch (viewStory.media_type) {
      case 'image':
        return <img src={viewStory.media_url} alt="" className="max-w-full max-h-screen object-contain" />;
      case 'video':
        return (
          <video
            src={viewStory.media_url}
            autoPlay
            controls
            onEnded={() => setViewStory(null)}
            className="max-h-screen"
          />
        );
      case 'text':
        return (
          <div className="w-full h-full flex items-center justify-center p-8 text-white text-2xl text-center">
            {viewStory.content}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div
      className="fixed inset-0 h-screen bg-black/90 z-110 flex items-center justify-center"
      style={{
        backgroundColor: viewStory.media_type === 'text' ? viewStory.background_color : '#000000',
      }}
    >
      {/* progress bar */}
      {viewStory.media_type !== 'video' && (
        <div className="absolute top-0 left-0 w-full h-1 bg-gray-700">
          <div className="h-full bg-white transition-all duration-100 linear" style={{ width: `${progress}%` }} />
        </div>
      )}

      {/* user info */}
      <div className="absolute top-4 left-4 flex items-center space-x-3 p-2 px-4 sm:p-4 sm:px-8 backdrop-blur-2xl rounded bg-black/50">
        <img
          src={avatarFor(viewStory.user)}
          alt=""
          className="size-7 sm:size-8 rounded-full object-cover border border-white"
        />
        <div className="text-white font-medium flex items-center gap-1.5">
          <span>{viewStory.user?.full_name}</span>
          <BadgeCheck size={18} />
        </div>
      </div>

      <button onClick={() => setViewStory(null)} className="absolute top-4 right-4 text-white text-3xl font-bold focus:outline-none cursor-pointer">
        <X className="w-8 h-8 hover:scale-110 transition" />
      </button>

      <div className="max-w-[90vw] max-h-[90vh] flex items-center justify-center">{renderContent()}</div>
    </div>
  );
};

export default StoryViewer;

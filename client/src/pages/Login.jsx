import { SignIn } from '@clerk/clerk-react';
import { Star } from 'lucide-react';
import { logo } from '../assets/assets.js';

const Login = () => (
  <div className="min-h-screen flex flex-col md:flex-row bg-gradient-to-br from-indigo-100 via-white to-purple-100">
    {/* left: branding */}
    <div className="flex-1 flex flex-col items-start justify-between p-6 md:p-10 lg:pl-40">
      <div className="flex items-center gap-2">
        <img src={logo} alt="PingUp" className="h-10 w-10" />
        <span className="text-2xl font-bold text-gray-800">PingUp</span>
      </div>

      <div className="my-12 md:my-0">
        <div className="flex items-center gap-3 mb-4">
          <div className="flex">
            {[...Array(5)].map((_, i) => (
              <Star key={i} className="size-4 md:size-5 text-transparent fill-amber-500" />
            ))}
          </div>
          <p className="text-sm text-gray-600">Loved by creators and friends</p>
        </div>
        <h1 className="text-3xl md:text-6xl md:pb-2 font-bold bg-gradient-to-r from-indigo-950 to-indigo-800 bg-clip-text text-transparent">
          More than just friends <br /> truly connect
        </h1>
        <p className="text-xl md:text-3xl text-indigo-900 max-w-72 md:max-w-md mt-2">
          Connect with global community on PingUp.
        </p>
      </div>
      <span className="md:h-10" />
    </div>

    {/* right: Clerk sign in */}
    <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
      <SignIn />
    </div>
  </div>
);

export default Login;

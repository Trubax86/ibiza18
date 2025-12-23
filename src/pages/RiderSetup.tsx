import { useNavigate } from 'react-router-dom';
import { Smartphone, LogOut } from 'lucide-react';
import { getAuth, signOut } from 'firebase/auth';
import { getApp } from 'firebase/app';
import { useLanguage } from '../i18n/LanguageContext';

export default function RiderSetup() {
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleLogout = async () => {
    try {
      const app = getApp();
      const auth = getAuth(app);
      await signOut(auth);
      localStorage.removeItem('user');
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black flex items-center justify-center p-4">
      {/* Superlux background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-80 h-80 bg-gray-400/10 rounded-full blur-3xl" />
      </div>
      
      <div className="relative bg-gradient-to-b from-gray-800/90 to-gray-900/90 backdrop-blur-sm rounded-3xl shadow-2xl max-w-lg w-full p-8 text-center border border-amber-500/20">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg">
              <Smartphone className="w-8 h-8 text-gray-900" />
            </div>
          </div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-amber-500 bg-clip-text text-transparent mb-2">{t.setup.helloRider}</h2>
        </div>

        {/* Avviso App Mobile */}
        <div className="bg-gray-700/50 rounded-2xl p-8 mb-6 border border-amber-500/20">
          <div className="w-20 h-20 bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg">
            <Smartphone className="w-10 h-10 text-gray-900" />
          </div>
          
          <h3 className="text-xl font-bold text-white mb-4">
            {t.setup.useMobileApp}
          </h3>
          
          <p className="text-gray-400 mb-6">
            {t.setup.riderMobileAppMessage}
          </p>

          <div className="flex flex-col gap-3">
            {/* App Store Buttons */}
            <div className="flex justify-center gap-4">
              <a 
                href="#" 
                className="flex items-center gap-2 bg-gradient-to-r from-gray-800 to-gray-900 text-white px-6 py-3 rounded-xl hover:from-gray-900 hover:to-black transition-all shadow-lg"
              >
                <span className="text-2xl">🍎</span>
                <div className="text-left">
                  <div className="text-xs">{t.setup.downloadOn}</div>
                  <div className="font-semibold">App Store</div>
                </div>
              </a>
              <a 
                href="#" 
                className="flex items-center gap-2 bg-gradient-to-r from-gray-800 to-gray-900 text-white px-6 py-3 rounded-xl hover:from-gray-900 hover:to-black transition-all shadow-lg"
              >
                <span className="text-2xl">🤖</span>
                <div className="text-left">
                  <div className="text-xs">{t.setup.availableOn}</div>
                  <div className="font-semibold">Google Play</div>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Info */}
        <div className="bg-gray-700/30 rounded-2xl p-4 mb-6 text-left border border-gray-600">
          <h4 className="font-semibold text-white mb-2">{t.setup.whyMobileApp}</h4>
          <ul className="text-sm text-gray-400 space-y-2">
            <li className="flex items-start gap-2">
              <span className="text-amber-400">✓</span>
              {t.setup.riderBenefit1}
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400">✓</span>
              {t.setup.riderBenefit2}
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400">✓</span>
              {t.setup.riderBenefit3}
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-400">✓</span>
              {t.setup.riderBenefit4}
            </li>
          </ul>
        </div>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center justify-center gap-2 w-full py-3 text-gray-400 hover:text-white transition-colors"
        >
          <LogOut className="w-5 h-5" />
          {t.setup.logoutAndAccessFromApp}
        </button>
      </div>
    </div>
  );
}

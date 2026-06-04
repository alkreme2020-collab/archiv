import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Player } from './components/Player';
import { Home } from './pages/Home';
import { Upload } from './pages/Upload';
import { Admin } from './pages/Admin';
import { useAppStore } from './store';
import { Download, Share } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Toaster, toast } from 'react-hot-toast';


function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}

function PWAPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // 1. Check if already installed / running in standalone mode
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches 
      || (navigator as any).standalone 
      || document.referrer.includes('android-app://');

    if (isStandalone) return;

    // 2. Check if dismissed before
    const isDismissed = localStorage.getItem('pwa_prompt_dismissed') === 'true';
    if (isDismissed) return;

    // 3. Detect iOS
    const userAgent = window.navigator.userAgent.toLowerCase();
    const ios = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(ios);

    // If iOS and not standalone, show prompt after a short delay
    if (ios) {
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 4000);
      return () => clearTimeout(timer);
    }

    // 4. Handle Standard PWA install prompt for Android/Desktop
    const handler = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setTimeout(() => {
        setShowPrompt(true);
      }, 3000);
    };

    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      toast.success('شكرًا لتثبيتك التطبيق!');
    }
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    localStorage.setItem('pwa_prompt_dismissed', 'true');
    setShowPrompt(false);
  };

  if (!showPrompt) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, y: 50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20, scale: 0.95 }}
        className="fixed bottom-28 left-4 right-4 sm:left-auto sm:right-6 sm:w-[26rem] z-[70] bg-white/95 backdrop-blur-md rounded-[2rem] shadow-[0_20px_50px_rgba(140,34,39,0.15)] border border-primary-100 p-5 font-sans"
      >
        {isIOS ? (
          // iOS Guidance
          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="bg-primary-50 border border-primary-100 text-primary-700 p-2.5 rounded-2xl shrink-0">
                <Download size={22} className="animate-bounce" />
              </div>
              <div className="text-right">
                <h4 className="font-extrabold text-slate-900 text-sm leading-snug">تنزيل التطبيق على الآيفون</h4>
                <p className="text-[11px] font-bold text-slate-500 mt-1 leading-relaxed">
                  تصفح أسرع، استماع مستمر في الخلفية، وسهولة في الوصول بدون إنترنت!
                </p>
              </div>
            </div>
            
            <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 text-xs text-slate-600 space-y-2 leading-relaxed text-right font-medium">
              <div className="flex items-center gap-2 justify-start" dir="rtl">
                <span className="w-5 h-5 flex items-center justify-center bg-primary-100 text-primary-800 font-bold rounded-full text-[10px]">١</span>
                <span>اضغط على زر المشاركة <Share size={14} className="inline mx-1 text-primary-700" /> في أسفل متصفح السفاري.</span>
              </div>
              <div className="flex items-center gap-2 justify-start" dir="rtl">
                <span className="w-5 h-5 flex items-center justify-center bg-primary-100 text-primary-800 font-bold rounded-full text-[10px]">٢</span>
                <span>اختر <b>"إضافة إلى الشاشة الرئيسية"</b> من القائمة.</span>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-1">
              <button 
                onClick={handleDismiss} 
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
              >
                تجاهل للأبد
              </button>
              <button 
                onClick={() => setShowPrompt(false)} 
                className="px-4 py-2 text-xs font-bold text-primary-800 bg-primary-50 border border-primary-200/50 hover:bg-primary-100 rounded-xl transition-all"
              >
                لاحقاً
              </button>
            </div>
          </div>
        ) : (
          // Android & Desktop Prompt
          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="bg-primary-50 border border-primary-100 text-primary-700 p-2.5 rounded-2xl shrink-0">
                <Download size={22} className="animate-bounce" />
              </div>
              <div className="text-right flex-1">
                <h4 className="font-extrabold text-slate-900 text-sm leading-none">تثبيت التطبيق على جهازك</h4>
                <p className="text-[11px] font-bold text-slate-500 mt-1.5 leading-tight">
                  حمّل التطبيق لتصفح سريع بدون إنترنت ومتابعة الاستماع بسهولة!
                </p>
              </div>
            </div>

            <div className="flex gap-2 justify-end pt-1">
              <button 
                onClick={handleDismiss} 
                className="px-4 py-2.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
              >
                تجاهل للأبد
              </button>
              <button 
                onClick={() => setShowPrompt(false)} 
                className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-xl transition-colors"
              >
                لاحقاً
              </button>
              <button 
                onClick={handleInstall} 
                className="px-5 py-2.5 text-xs bg-primary-800 text-white font-bold rounded-xl hover:bg-primary-900 transition-all shadow-md shadow-primary-900/10 active:scale-95"
              >
                تثبيت الآن
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}

function AppContent() {
  const location = useLocation();
  const initMetadata = useAppStore(state => state.initMetadata);

  useEffect(() => {
    const unsub = initMetadata();
    return () => unsub();
  }, [initMetadata]);

  return (
    <div className="min-h-screen bg-transparent flex flex-col font-sans" dir="rtl">
        <Toaster position="top-center" reverseOrder={false} />
        <Header />
        
        <main className="flex-1 pb-32">
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<PageTransition><Home /></PageTransition>} />
              <Route path="/upload" element={<PageTransition><Upload /></PageTransition>} />
              <Route path="/admin" element={<PageTransition><Admin /></PageTransition>} />
            </Routes>
          </AnimatePresence>
        </main>

        <Player />
        <PWAPrompt />
      </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
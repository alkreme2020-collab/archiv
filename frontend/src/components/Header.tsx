import { useEffect, useState, useRef, useDeferredValue } from 'react';
import { useAppStore } from '../store';
import { Search, Filter, X, ChevronDown, MapPin, Music } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

function TypingText({ text, speed = 100 }: { text: string; speed?: number }) {
  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let i = 0;
    setDisplayedText('');
    const timer = setInterval(() => {
      if (i < text.length) {
        const nextChar = text.charAt(i);
        i++;
        setDisplayedText((prev) => prev + nextChar);
      } else {
        clearInterval(timer);
      }
    }, speed);

    return () => clearInterval(timer);
  }, [text, speed]);

  return (
    <span className="inline-flex items-center">
      <span>{displayedText}</span>
      <motion.span 
        animate={{ opacity: [1, 0] }}
        transition={{ repeat: Infinity, duration: 0.8 }}
        className="w-[2.5px] h-[1.1em] bg-primary-700 mr-1.5" 
      />
    </span>
  );
}

export function Header() {
  const { 
    searchQuery, setSearchQuery, 
    selectedDirectorate, setSelectedDirectorate,
    selectedType, setSelectedType,
    directorates, audioTypes
  } = useAppStore();

  useDeferredValue(searchQuery);
  const location = useLocation();
  const isHome = location.pathname === '/';
  const searchRef = useRef<HTMLInputElement>(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === '/' || (e.key === 'ف' && !e.ctrlKey && !e.metaKey)) && 
          document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  const hasActiveFilters = selectedDirectorate || selectedType || searchQuery;

  return (
    <header className={`sticky top-0 z-50 transition-all duration-500 ${isScrolled ? 'py-1 sm:py-2' : 'py-3 sm:py-5'}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className={`glass-header rounded-[2.5rem] px-5 sm:px-8 transition-all duration-500 border border-white/50 ${isScrolled ? 'shadow-lg shadow-primary-900/[0.03] bg-white/95' : 'shadow-md shadow-primary-900/[0.01]'}`}>
          <div className="flex justify-between items-center h-16 sm:h-22 gap-2">
            <Link to="/" className="flex items-center gap-3 sm:gap-4 group min-w-0">
              <div className="w-11 h-11 sm:w-13 sm:h-13 border-2 border-primary-500/20 rounded-full flex items-center justify-center bg-white p-0.5 overflow-hidden shadow-md group-hover:scale-105 group-hover:border-primary-500/40 transition-all duration-300 shrink-0">
                <img src="/bg.jpg" className="w-full h-full object-cover rounded-full" alt="شعار منبر شبوة" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-2xl font-black text-slate-900 tracking-tight leading-none truncate sm:hidden">
                  منبر شبوة السلفي
                </h1>
                <h1 className="hidden sm:block text-2xl font-black text-slate-900 tracking-tight leading-none">
                  <TypingText text="منبر شبوة السلفي" />
                </h1>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  <p className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-wider">مباشر الآن</p>
                </div>
              </div>
            </Link>

            <nav className="flex items-center gap-4 shrink-0">
              {/* Polished Guest Profile */}
              <div className="hidden md:flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-accent-50 border border-accent-100 flex items-center justify-center text-accent-700 font-black text-sm">
                  ز
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-slate-800">زائر كريم</p>
                  <p className="text-[10px] text-slate-400 font-bold leading-none mt-0.5">مستمع</p>
                </div>
              </div>
            </nav>
          </div>

          {/* Search & Filters - Only Home */}
          {isHome && (
            <motion.div 
              initial={false}
              animate={{ height: isScrolled ? 0 : 'auto', opacity: isScrolled ? 0 : 1, marginBottom: isScrolled ? 0 : 24 }}
              className="overflow-hidden"
            >
              <div className="pb-6 space-y-4">
                <div className="relative group">
                  <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
                    <Search className="h-5 w-5 text-slate-400 group-focus-within:text-primary-600 transition-colors" />
                  </div>
                  <input
                    ref={searchRef}
                    type="text"
                    placeholder="ابحث بالعنوان أو اسم الشيخ..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="block w-full pr-12 pl-12 py-4 border border-slate-200/80 rounded-2xl bg-slate-50/40 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-primary-500 focus:ring-4 focus:ring-primary-500/5 transition-all text-sm font-medium shadow-inner"
                  />
                  <AnimatePresence>
                    {searchQuery && (
                      <motion.button
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        onClick={() => setSearchQuery('')}
                        className="absolute inset-y-0 left-4 flex items-center text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <X size={20} />
                      </motion.button>
                    )}
                  </AnimatePresence>
                </div>
                
                <div className="flex gap-4 overflow-x-auto pb-1 hide-scrollbar" style={{ direction: 'rtl' }}>
                  <div className="flex-shrink-0 flex items-center gap-2 px-1">
                    <Filter size={18} className="text-slate-400" />
                    <span className="text-xs font-bold text-slate-500 hidden sm:inline">تصفية حسب:</span>
                  </div>
                  
                  {/* Customized Premium Select - Directorate */}
                  <div className="relative flex-shrink-0">
                    <select
                      value={selectedDirectorate}
                      onChange={(e) => setSelectedDirectorate(e.target.value)}
                      className="appearance-none flex-shrink-0 pl-10 pr-10 py-2.5 text-xs sm:text-sm font-bold border border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/5 rounded-2xl bg-white/70 backdrop-blur-sm transition-all cursor-pointer hover:bg-slate-50 shadow-sm"
                    >
                      <option value="">كل المديريات</option>
                      {directorates.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <MapPin size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <ChevronDown size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>

                  {/* Customized Premium Select - Type */}
                  <div className="relative flex-shrink-0">
                    <select
                      value={selectedType}
                      onChange={(e) => setSelectedType(e.target.value)}
                      className="appearance-none flex-shrink-0 pl-10 pr-10 py-2.5 text-xs sm:text-sm font-bold border border-slate-200 focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/5 rounded-2xl bg-white/70 backdrop-blur-sm transition-all cursor-pointer hover:bg-slate-50 shadow-sm"
                    >
                      <option value="">كل الأنواع</option>
                      {audioTypes.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <Music size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <ChevronDown size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  </div>
                </div>

                <AnimatePresence>
                  {hasActiveFilters && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100"
                    >
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">الفلاتر النشطة:</span>
                      {searchQuery && (
                        <FilterChip label={`بحث: ${searchQuery}`} onClear={() => setSearchQuery('')} color="primary" />
                      )}
                      {selectedDirectorate && (
                        <FilterChip label={`المديرية: ${selectedDirectorate}`} onClear={() => setSelectedDirectorate('')} color="amber" />
                      )}
                      {selectedType && (
                        <FilterChip label={`النوع: ${selectedType}`} onClear={() => setSelectedType('')} color="sky" />
                      )}
                      <button
                        onClick={() => { setSearchQuery(''); setSelectedDirectorate(''); setSelectedType(''); }}
                        className="text-[11px] font-black text-red-500 hover:text-red-700 transition-colors mr-2"
                      >
                        إلغاء تفعيل الفلاتر
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </header>
  );
}

function FilterChip({ label, onClear, color }: { label: string; onClear: () => void; color: 'primary' | 'amber' | 'sky' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-700 border-primary-100',
    amber: 'bg-accent-50 text-accent-700 border-accent-100',
    sky: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <motion.span 
      layout
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={`inline-flex items-center gap-1.5 ${colors[color]} border px-3 py-1 rounded-full text-[11px] font-bold shadow-sm`}
    >
      {label}
      <button onClick={onClear} className="hover:scale-110 transition-transform">
        <X size={12} />
      </button>
    </motion.span>
  );
}


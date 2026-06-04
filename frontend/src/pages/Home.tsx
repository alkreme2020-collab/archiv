import { useEffect, useState, useCallback, useRef } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { Play, Pause, Download, Music, AlertCircle, User, MapPin, BookOpen, GraduationCap, Users, MessageSquare, Award, Calendar } from 'lucide-react';
import { db } from '../firebase';
import { useAppStore } from '../store';
import { downloadAudio } from '../utils/downloadAudio';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import '../App.css';


const PAGE_SIZE = 12;

// Simple and ultra-smooth Animated Counter component defined outside Home to prevent remounting
const AnimatedCounter = ({ value }: { value: number }) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (value === 0) {
      setCount(0);
      return;
    }
    
    let start = 0;
    const end = value;
    const duration = 800; // ms
    const increment = Math.ceil(end / (duration / 16)) || 1;
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        clearInterval(timer);
        setCount(end);
      } else {
        setCount(start);
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return <>{count}</>;
};

export const Home = () => {
  const [materials, setMaterials] = useState<any[]>([]);
  const [visibleItems, setVisibleItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [renderCount, setRenderCount] = useState(PAGE_SIZE);

  const { 
    searchQuery, selectedDirectorate, selectedType, 
    setSearchQuery, setSelectedDirectorate, setSelectedType,
    setCurrentTrack, currentTrack, activeDatasetId,
    isPlaying, setIsPlaying 
  } = useAppStore();

  const handleDownload = async (item: { title: string; path?: string; datasetId?: string; audioUrl?: string }) => {
    const toastId = toast.loading('جاري تحميل المادة الصوتية (0%)...');
    try {
      await downloadAudio({
        title: item.title,
        path: item.path,
        datasetId: item.datasetId,
        audioUrl: item.audioUrl,
        fallbackDatasetId: activeDatasetId,
        onProgress: (percent) => {
          toast.loading(`جاري تحميل المادة الصوتية (${percent}%)...`, { id: toastId });
        }
      });
      toast.success('تم تحميل المادة الصوتية بنجاح!', { id: toastId });
    } catch (e) {
      console.error('Download failed:', e);
      const msg = e instanceof Error ? e.message : '';
      const errorText = msg.includes('Dataset ID') 
        ? 'لم يُضبط مستودع التخزين. تواصل مع الإدارة.' 
        : `تعذر التحميل: ${msg || 'حاول لاحقاً'}`;
      toast.error(errorText, { id: toastId });
    }
  };

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = query(collection(db, 'materials'), where('status', '==', 'approved'));
      const snapshot = await getDocs(q);

      let items: any[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() });
      });

      items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));

      setMaterials(items);
    } catch (err) {
      console.error('Error:', err);
      setError('حدث خطأ أثناء تحميل البيانات.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  // Handle deep-linked tracks via URL query parameter (?track=id)
  useEffect(() => {
    if (materials.length > 0) {
      const params = new URLSearchParams(window.location.search);
      const trackId = params.get('track');
      if (trackId) {
        const found = materials.find(item => item.id === trackId);
        if (found && currentTrack?.id !== found.id) {
          setCurrentTrack(found);
          setIsPlaying(true);
          toast.success(`جاري تشغيل: ${found.title}`, { duration: 4000 });
        }
      }
    }
  }, [materials, currentTrack, setCurrentTrack, setIsPlaying]);

  // Apply client-side filters
  const filtered = materials.filter(item => {
    if (selectedDirectorate && item.directorate !== selectedDirectorate) return false;
    if (selectedType && item.type !== selectedType) return false;
    if (searchQuery && 
        !item.title.toLowerCase().includes(searchQuery.toLowerCase()) && 
        !item.sheikh.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  // Update visible items when filters change
  useEffect(() => {
    setVisibleItems(filtered.slice(0, renderCount));
  }, [filtered, renderCount]);

  // Infinite-style lazy rendering using IntersectionObserver
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelCallback = useCallback((node: HTMLDivElement | null) => {
    if (observerRef.current) observerRef.current.disconnect();
    
    observerRef.current = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setRenderCount(prev => Math.min(filtered.length, prev + PAGE_SIZE));
      }
    }, { root: null, rootMargin: '200px', threshold: 0.1 });

    if (node) observerRef.current.observe(node);
  }, [filtered.length]);

  // Calculate dynamic stats
  const totalLectures = materials.length;
  const activeSheikhs = new Set(materials.map(item => item.sheikh)).size;
  const activeDirs = new Set(materials.map(item => item.directorate)).size;



  // Custom colors for different audio types
  const getTypeColorBadge = (type: string) => {
    switch (type) {
      case 'خطبة جمعة':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100/50';
      case 'درس علمي':
        return 'bg-primary-50 text-primary-700 border-primary-100/50';
      case 'محاضرة':
        return 'bg-accent-50 text-accent-700 border-accent-100/50';
      case 'كلمة':
        return 'bg-indigo-50 text-indigo-700 border-indigo-100/50';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200/50';
    }
  };

  // Dedicated icons for categories
  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'خطبة جمعة':
        return <BookOpen size={12} className="shrink-0" />;
      case 'درس علمي':
        return <GraduationCap size={12} className="shrink-0" />;
      case 'محاضرة':
        return <Users size={12} className="shrink-0" />;
      case 'كلمة':
        return <MessageSquare size={12} className="shrink-0" />;
      case 'دورة علمية':
        return <Award size={12} className="shrink-0" />;
      default:
        return <Music size={12} className="shrink-0" />;
    }
  };

  if (loading) return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-8">
      {/* Skeleton Hero Banner */}
      <div className="bg-slate-900/10 rounded-[3rem] h-64 sm:h-72 animate-pulse border border-slate-100" />
      
      {/* Skeleton Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 animate-pulse h-56" />
          ))}
      </div>
    </div>
  );

  if (error) return <div className="text-center text-red-500 p-10 font-bold">{error}</div>;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-10">
      
      {/* Premium Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary-900 via-primary-950 to-slate-900 rounded-[3rem] p-8 sm:p-14 shadow-xl border border-white/10 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(180,48,55,0.18),transparent_65%)] pointer-events-none" />
        <div className="absolute inset-0 bg-[url('/bg.jpg')] opacity-[0.035] bg-center bg-cover pointer-events-none" />
        
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8 z-10">
          <div className="max-w-2xl text-right">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-500/10 border border-accent-500/30 text-accent-400 text-xs font-bold mb-4 font-sans">
              منصة إعلامية علمية دعوية
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight font-serif text-white">
              مَنْبَرُ شَبْوَةَ السَّلَفِيُّ
            </h2>
            <p className="text-slate-300 text-sm sm:text-base mt-4 leading-relaxed font-medium">
              نشر وتوثيق الدروس العلمية، المحاضرات الدعوية، وخطب الجمعة لمشايخ ودعاة أهل السنة والجماعة في محافظة شبوة، لإتاحة العلم الشرعي النافع بيسر وسهولة.
            </p>
          </div>
          
          {/* Statistics Grid */}
          <div className="grid grid-cols-3 gap-3 sm:gap-6 w-full lg:w-auto min-w-[280px] sm:min-w-[450px]">
            <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-4 sm:p-6 text-center backdrop-blur-md shadow-inner hover:bg-white/10 transition-colors duration-300">
              <p className="text-2xl sm:text-4xl font-extrabold text-accent-400 font-mono leading-none">
                <AnimatedCounter value={totalLectures} />
              </p>
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold mt-2">مادة مسجلة</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-4 sm:p-6 text-center backdrop-blur-md shadow-inner hover:bg-white/10 transition-colors duration-300">
              <p className="text-2xl sm:text-4xl font-extrabold text-accent-400 font-mono leading-none">
                <AnimatedCounter value={activeSheikhs} />
              </p>
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold mt-2">مشايخ ودعاة</p>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-4 sm:p-6 text-center backdrop-blur-md shadow-inner hover:bg-white/10 transition-colors duration-300">
              <p className="text-2xl sm:text-4xl font-extrabold text-accent-400 font-mono leading-none">
                <AnimatedCounter value={activeDirs} />
              </p>
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold mt-2">مديريات</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content Grid */}
      <motion.div 
        layout
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
      >
        <AnimatePresence>
          {visibleItems.map(item => {
            const isPlayingTrack = currentTrack?.id === item.id && isPlaying;
            const isSelected = currentTrack?.id === item.id;
            
            const handlePlayClick = () => {
              if (currentTrack?.id === item.id) {
                setIsPlaying(!isPlaying);
              } else {
                setCurrentTrack(item);
              }
            };

            return (
              <motion.article 
                layout
                key={item.id} 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={`bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:border-primary-200 hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between ${isSelected ? 'ring-2 ring-primary-500/80 shadow-lg shadow-primary-500/5' : ''}`}
              >
                <div>
                  <div className="flex justify-between items-start gap-4 mb-4">
                    <span className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[11px] font-bold tracking-wider ${getTypeColorBadge(item.type)}`}>
                      {getTypeIcon(item.type)}
                      <span>{item.type}</span>
                    </span>
                    {isPlayingTrack && (
                      <span className="flex items-center gap-1.5 bg-primary-50 px-2 py-0.5 rounded-full border border-primary-100">
                        <span className="flex items-end gap-[2px] h-3.5 w-4 mb-[1px]">
                          <span className="w-[2.5px] bg-primary-500 rounded-full animate-wave-1 h-1.5" />
                          <span className="w-[2.5px] bg-primary-500 rounded-full animate-wave-2 h-3.5" />
                          <span className="w-[2.5px] bg-primary-500 rounded-full animate-wave-3 h-2" />
                          <span className="w-[2.5px] bg-primary-500 rounded-full animate-wave-4 h-3" />
                        </span>
                        <span className="text-[10px] text-primary-600 font-black">نشط الآن</span>
                      </span>
                    )}
                  </div>

                  <h3 className="font-extrabold text-slate-900 text-lg leading-snug tracking-tight hover:text-primary-700 transition-colors cursor-pointer" onClick={handlePlayClick}>
                    {item.title}
                  </h3>
                  
                  {/* Premium Metadata display */}
                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-slate-600">
                      <User size={16} className="text-slate-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-slate-700">{item.sheikh}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <MapPin size={16} className="text-slate-400 shrink-0" />
                      <span className="text-xs sm:text-sm font-bold text-slate-600 truncate">
                        {item.directorate}
                        {item.village && ` • قرية ${item.village}`}
                        {item.mosque && ` • مسجد ${item.mosque}`}
                      </span>
                    </div>
                    {item.recordingDate && (
                      <div className="flex items-center gap-2 text-slate-400">
                        <Calendar size={16} className="text-slate-400/80 shrink-0" />
                        <span className="text-xs font-bold text-slate-500">{item.recordingDate}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Customized Premium Player Action Controls */}
                <div className="flex items-center justify-between gap-4 mt-8 pt-4 border-t border-slate-50">
                  <button 
                    onClick={handlePlayClick} 
                    className={`flex items-center gap-2 px-5 py-3 rounded-2xl font-bold text-xs sm:text-sm transition-all duration-300 shadow-md ${isPlayingTrack ? 'bg-accent-50 text-accent-700 shadow-accent-500/5 border border-accent-200 hover:bg-accent-100' : 'bg-primary-800 hover:bg-primary-900 text-white shadow-primary-700/10'}`}
                  >
                    {isPlayingTrack ? (
                      <>
                        <Pause size={16} fill="currentColor" />
                        <span>إيقاف مؤقت</span>
                      </>
                    ) : (
                      <>
                        <Play size={16} fill="currentColor" className="ml-0.5" />
                        <span>استماع</span>
                      </>
                    )}
                  </button>

                  <button 
                    type="button" 
                    onClick={() => handleDownload(item)} 
                    className="flex items-center justify-center p-3 rounded-2xl bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-primary-700 border border-slate-100 transition-all duration-200"
                    title="تحميل المادة الصوتية"
                  >
                    <Download size={18} />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>

      <div ref={sentinelCallback} className="h-1" />

      {filtered.length === 0 && !loading && (
        <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-20 flex flex-col items-center gap-4 text-slate-400"
        >
            <AlertCircle size={48} className="text-slate-300 animate-bounce" />
            <p className="text-xl font-bold text-slate-800">لا توجد مواد مطابقة للبحث</p>
            <p className="text-sm">جرب تغيير الكلمات المفتاحية أو مسح فلاتر التصفية</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedDirectorate('');
                setSelectedType('');
              }}
              className="mt-2 px-6 py-3 bg-primary-50 hover:bg-primary-100 text-primary-800 font-bold rounded-2xl border border-primary-200/50 shadow-md active:scale-95 transition-all text-sm flex items-center gap-2"
            >
              <span>إعادة تعيين الفلاتر</span>
            </button>
        </motion.div>
      )}
    </div>
  );
};
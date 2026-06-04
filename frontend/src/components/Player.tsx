import React, { useEffect, useRef, useState } from 'react';
import { useAppStore } from '../store';
import { downloadAudio } from '../utils/downloadAudio';
import { Play, Pause, SkipForward, SkipBack, Download, Share2, Volume2, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';


export function Player() {
  const { currentTrack, isPlaying, setIsPlaying, setCurrentTrack, activeDatasetId } = useAppStore();
  const audioRef = useRef<HTMLAudioElement>(null);
  
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Playback failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrack]);

  useEffect(() => {
    if ('mediaSession' in navigator && currentTrack) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.sheikh,
        artwork: [
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      });

      navigator.mediaSession.setActionHandler('play', () => setIsPlaying(true));
      navigator.mediaSession.setActionHandler('pause', () => setIsPlaying(false));
      navigator.mediaSession.setActionHandler('seekbackward', () => skip(-15));
      navigator.mediaSession.setActionHandler('seekforward', () => skip(15));
    }
  }, [currentTrack, setIsPlaying]);

  const handleTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
      setProgress((audioRef.current.currentTime / audioRef.current.duration) * 100 || 0);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = Number(e.target.value);
    if (audioRef.current) {
      const time = (value / 100) * audioRef.current.duration;
      audioRef.current.currentTime = time;
      setProgress(value);
    }
  };

  const skip = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime += seconds;
    }
  };

  const changeSpeed = () => {
    const rates = [1, 1.25, 1.5, 2];
    const nextIndex = (rates.indexOf(playbackRate) + 1) % rates.length;
    const newRate = rates[nextIndex];
    setPlaybackRate(newRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = newRate;
    }
  };

  const handleShare = async () => {
    if (!currentTrack) return;
    const shareUrl = window.location.origin + '?track=' + currentTrack.id;
    const shareData = {
      title: `استمع لـ ${currentTrack.title}`,
      text: `${currentTrack.title} - للشيخ: ${currentTrack.sheikh}`,
      url: shareUrl,
    };
    if (navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        console.error(err);
      }
    }
    
    // Fallback: Copy to clipboard
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('تم نسخ رابط المادة الصوتية بنجاح! يمكنك الآن مشاركتها.');
    } catch (err) {
      console.error('Clipboard copy failed:', err);
      toast.error('تعذر نسخ الرابط تلقائياً.');
    }
  };

  const handleDownload = async () => {
    if (!currentTrack) return;
    const toastId = toast.loading('جاري تحميل المادة الصوتية (0%)...');
    try {
      await downloadAudio({
        title: currentTrack.title,
        path: currentTrack.path,
        datasetId: currentTrack.datasetId,
        audioUrl: currentTrack.audioUrl,
        fallbackDatasetId: activeDatasetId,
        onProgress: (percent) => {
          toast.loading(`جاري تحميل المادة الصوتية (${percent}%)...`, { id: toastId });
        }
      });
      toast.success('تم تحميل المادة الصوتية بنجاح!', { id: toastId });
    } catch (e) {
      console.error('Download failed:', e);
      toast.error('تعذر التحميل. حاول مرة أخرى بعد قليل.', { id: toastId });
    }
  };

  const formatTime = (time: number) => {
    if (isNaN(time)) return "00:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  if (!currentTrack) return null;

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-0 left-0 right-0 z-[60] pb-safe"
      >
        <div className="max-w-5xl mx-auto px-4 mb-4">
          <div className="bg-slate-900/95 backdrop-blur-2xl border border-white/10 shadow-2xl rounded-[2.5rem] overflow-hidden text-white">
            <audio
              ref={audioRef}
              src={currentTrack.audioUrl}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              onEnded={() => setIsPlaying(false)}
            />
            
            {/* Progress Bar */}
            <div className="relative h-1 bg-white/10 group cursor-pointer">
              <input
                type="range"
                min="0"
                max="100"
                value={progress}
                onChange={handleSeek}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                style={{ direction: 'ltr' }}
              />
              <motion.div 
                className="h-full bg-primary-500 relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-lg scale-0 group-hover:scale-100 transition-transform" />
              </motion.div>
            </div>

            <div className="px-6 py-4">
              {/* Main Content Row */}
              <div className="flex items-center justify-between gap-4">
                
                {/* Track Info */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 bg-white/5 border border-white/10 ${isPlaying ? 'text-primary-400 border-primary-500/20' : 'text-slate-400'}`}>
                    {isPlaying ? (
                      <div className="flex items-end gap-[3px] h-5 mb-[1px]">
                        <span className="w-[3px] bg-primary-400 rounded-full animate-wave-1 h-2" />
                        <span className="w-[3px] bg-primary-400 rounded-full animate-wave-2 h-4" />
                        <span className="w-[3px] bg-primary-400 rounded-full animate-wave-3 h-2.5" />
                        <span className="w-[3px] bg-primary-400 rounded-full animate-wave-4 h-3.5" />
                      </div>
                    ) : (
                      <Volume2 size={22} />
                    )}
                  </div>
                  <div className="truncate">
                    <h4 className="text-sm font-black truncate leading-tight">{currentTrack.title}</h4>
                    <p className="text-[11px] text-slate-400 font-bold mt-0.5 truncate">{currentTrack.sheikh}</p>
                  </div>
                </div>

                {/* Center Controls (Desktop) */}
                <div className="hidden sm:flex flex-col items-center gap-1 flex-1">
                  <div className="flex items-center gap-8" style={{ direction: 'ltr' }}>
                    <button onClick={() => skip(-15)} className="text-slate-400 hover:text-white transition-colors">
                      <SkipBack size={20} />
                    </button>
                    <button 
                      onClick={() => setIsPlaying(!isPlaying)}
                      className="w-12 h-12 flex items-center justify-center bg-white text-slate-900 rounded-full hover:scale-110 active:scale-95 transition-all shadow-xl"
                    >
                      {isPlaying ? <Pause size={24} fill="currentColor" /> : <Play size={24} fill="currentColor" className="ml-1" />}
                    </button>
                    <button onClick={() => skip(15)} className="text-slate-400 hover:text-white transition-colors">
                      <SkipForward size={20} />
                    </button>
                  </div>
                  <div className="text-[10px] font-black text-slate-500 font-mono tracking-widest mt-1" style={{ direction: 'ltr' }}>
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </div>
                </div>

                {/* Right Controls */}
                <div className="flex items-center gap-1 sm:gap-3 flex-1 justify-end">
                  <button 
                    onClick={changeSpeed}
                    className="hidden sm:block w-10 py-1 text-[10px] font-black bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    {playbackRate}x
                  </button>
                  <button onClick={handleDownload} className="p-2 text-slate-400 hover:text-white transition-colors hidden sm:block">
                    <Download size={20} />
                  </button>
                  <button onClick={handleShare} className="p-2 text-slate-400 hover:text-white transition-colors">
                    <Share2 size={20} />
                  </button>
                  
                  {/* Mobile Play/Pause */}
                  <button 
                    onClick={() => setIsPlaying(!isPlaying)}
                    className="sm:hidden w-10 h-10 flex items-center justify-center bg-white text-slate-900 rounded-full active:scale-90 transition-transform"
                  >
                    {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-0.5" />}
                  </button>

                  <button 
                    onClick={() => setCurrentTrack(null)}
                    className="p-2 text-slate-400 hover:text-red-400 transition-colors ml-1"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>
              
              {/* Mobile Time & Controls Row */}
              <div className="flex sm:hidden items-center justify-between mt-4 pt-4 border-t border-white/5 gap-2 px-1">
                 <button 
                   onClick={changeSpeed}
                   className="w-10 py-1.5 text-[10px] font-black bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-slate-300"
                 >
                   {playbackRate}x
                 </button>
                 
                 <button onClick={() => skip(-15)} className="text-slate-400 p-1.5 hover:text-white transition-colors" title="رجوع 15 ثانية">
                   <SkipBack size={18} />
                 </button>
                 
                 <div className="text-[10px] font-black text-slate-500 font-mono flex-1 text-center" style={{ direction: 'ltr' }}>
                    {formatTime(currentTime)} / {formatTime(duration)}
                 </div>
                 
                 <button onClick={() => skip(15)} className="text-slate-400 p-1.5 hover:text-white transition-colors" title="تقدم 15 ثانية">
                   <SkipForward size={18} />
                 </button>

                 <button onClick={handleDownload} className="p-1.5 text-slate-400 hover:text-white transition-colors" title="تحميل المادة الصوتية">
                   <Download size={18} />
                 </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

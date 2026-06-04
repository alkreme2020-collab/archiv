import React, { useState, useRef } from 'react';
import { useAppStore } from '../store';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { UploadCloud, CheckCircle2, FileAudio, ArrowRight, Info } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

export function Upload() {
  const [directorate, setDirectorate] = useState('');
  const [village, setVillage] = useState('');
  const [mosque, setMosque] = useState('');
  const [recordingDate, setRecordingDate] = useState('');
  const [type, setType] = useState('');
  const [sheikh, setSheikh] = useState('');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  const { directorates, audioTypes, activeDatasetId } = useAppStore();

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      if (!selected.type.startsWith('audio/')) {
        toast.error('عذراً، يسمح فقط بملفات الصوت.');
        return;
      }
      if (selected.size > 50 * 1024 * 1024) {
        toast.error('عذراً، حجم الملف يجب أن لا يتجاوز 50 ميجابايت.');
        return;
      }
      setFile(selected);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!directorate || !type || !sheikh || !title || !file) {
      toast.error('يرجى تعبئة جميع الحقول وإرفاق الملف الصوتي.');
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (activeDatasetId) {
        formData.append('dataset_id', activeDatasetId);
      }

      const uploadRequest = new Promise<{url: string, path: string, dataset_id: string}>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const targetUrl = import.meta.env.DEV ? 'http://localhost:7860/api/upload' : '/api/upload';
        
        xhr.open('POST', targetUrl);
        
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentComplete = Math.round((event.loaded / event.total) * 100);
            setProgress(percentComplete);
          }
        };

        xhr.onload = () => {
          if (xhr.status === 200) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch (e) { reject(new Error("Format Error")); }
          } else if (xhr.status === 413) {
            reject(new Error("File too large"));
          } else {
            reject(new Error(`Error: ${xhr.status}`));
          }
        };

        xhr.onerror = () => reject(new Error("Network Error"));
        xhr.send(formData);
      });

      const hfResponse = await uploadRequest;

      await addDoc(collection(db, 'materials'), {
        title,
        sheikh,
        directorate,
        village,
        mosque,
        recordingDate,
        type,
        audioUrl: hfResponse.url,
        path: hfResponse.path,
        datasetId: hfResponse.dataset_id,
        status: 'pending',
        createdAt: serverTimestamp()
      });

      toast.success('تم رفع المادة بنجاح!');
      setSuccess(true);
      setTimeout(() => navigate('/'), 2500);
      
    } catch (err: any) {
      if (err.message === "File too large") {
        toast.error('الملف كبير جداً. الحد الأقصى 50 ميجابايت.');
      } else {
        toast.error('حدث خطأ أثناء الرفع. يرجى المحاولة مرة أخرى.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12 pb-32">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card rounded-[2.5rem] overflow-hidden"
      >
        <div className="bg-primary-600 p-6 sm:p-12 text-white text-center relative overflow-hidden">
          <div className="relative z-10">
            <motion.div 
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="mx-auto w-14 h-14 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-md rounded-2xl sm:rounded-3xl flex items-center justify-center mb-4 sm:mb-6"
            >
              <UploadCloud size={28} className="sm:hidden" />
              <UploadCloud size={40} className="hidden sm:block" />
            </motion.div>
            <h2 className="text-xl sm:text-3xl font-black mb-2 sm:mb-3">رفع مادة جديدة</h2>
            <p className="text-primary-100 text-[10px] sm:text-sm font-bold opacity-80 max-w-xs sm:max-w-md mx-auto leading-relaxed">شارك العلم النافع وساهم في إثراء الأرشيف. المواد تخضع للمراجعة قبل النشر.</p>
          </div>
          
          {/* Decorative Circles */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2"></div>
        </div>

        <div className="p-8 sm:p-12">
          {success ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="py-12 flex flex-col items-center justify-center text-center"
            >
              <div className="w-24 h-24 bg-green-50 text-green-500 rounded-full flex items-center justify-center mb-6 shadow-inner">
                <CheckCircle2 size={56} />
              </div>
              <h3 className="text-2xl font-black text-slate-900 mb-2">تم الرفع بنجاح!</h3>
              <p className="text-slate-500 font-medium">المادة الآن قيد المراجعة. سيتم تحويلك للرئيسية...</p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span>
                    المديرية
                  </label>
                  <div className="relative group">
                    <select
                      required
                      value={directorate}
                      onChange={(e) => setDirectorate(e.target.value)}
                      className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold appearance-none cursor-pointer shadow-sm group-hover:border-slate-300"
                      disabled={uploading}
                    >
                      <option value="">اختر المديرية</option>
                      {directorates.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-hover:text-primary-500 transition-colors">
                      <ArrowRight size={18} className="rotate-90" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span>
                    نوع المادة
                  </label>
                  <div className="relative group">
                    <select
                      required
                      value={type}
                      onChange={(e) => setType(e.target.value)}
                      className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold appearance-none cursor-pointer shadow-sm group-hover:border-slate-300"
                      disabled={uploading}
                    >
                      <option value="">اختر النوع</option>
                      {audioTypes.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-hover:text-primary-500 transition-colors">
                      <ArrowRight size={18} className="rotate-90" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">القرية / المنطقة (اختياري)</label>
                  <input
                    type="text"
                    value={village}
                    onChange={(e) => setVillage(e.target.value)}
                    className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold shadow-sm hover:border-slate-300"
                    disabled={uploading}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">اسم المسجد (اختياري)</label>
                  <input
                    type="text"
                    value={mosque}
                    onChange={(e) => setMosque(e.target.value)}
                    className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold shadow-sm hover:border-slate-300"
                    disabled={uploading}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1">تاريخ الصوتية (اختياري)</label>
                  <input
                    type="date"
                    value={recordingDate}
                    onChange={(e) => setRecordingDate(e.target.value)}
                    className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold shadow-sm hover:border-slate-300"
                    disabled={uploading}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span>
                  اسم الشيخ / الداعية
                </label>
                <input
                  required
                  type="text"
                  value={sheikh}
                  onChange={(e) => setSheikh(e.target.value)}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold shadow-sm hover:border-slate-300"
                  disabled={uploading}
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-black text-slate-500 uppercase tracking-widest px-1 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-500"></span>
                  عنوان المادة
                </label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-5 py-4 rounded-2xl border-2 border-slate-200 bg-white text-slate-900 placeholder:text-slate-300 focus:border-primary-500 focus:ring-4 focus:ring-primary-500/10 transition-all text-sm font-bold shadow-sm hover:border-slate-300"
                  disabled={uploading}
                />
              </div>

              <div className="space-y-4">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-1">الملف الصوتي</label>
                
                <div 
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  className={`relative group border-2 border-dashed rounded-[2rem] p-10 text-center cursor-pointer transition-all ${
                    file ? 'border-primary-500 bg-primary-50/30' : 'border-slate-200 hover:border-primary-400 hover:bg-slate-50'
                  } ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <input 
                    type="file" 
                    accept="audio/*" 
                    className="hidden" 
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    disabled={uploading}
                  />
                  
                  {file ? (
                    <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-primary-600 text-white rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-primary-500/20">
                        <FileAudio size={32} />
                      </div>
                      <p className="text-sm font-black text-slate-900">{file.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-1">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                    </motion.div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <div className="w-16 h-16 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-primary-50 group-hover:text-primary-500 transition-colors">
                        <UploadCloud size={32} />
                      </div>
                      <p className="text-sm font-black text-slate-700">اضغط لاختيار ملف أو اسحبه هنا</p>
                      <p className="text-[10px] text-slate-400 font-bold mt-2">جميع الصيغ الصوتية مدعومة (بحد أقصى 50MB)</p>
                    </div>
                  )}
                </div>
              </div>

              {uploading && (
                <div className="space-y-2">
                  <div className="flex justify-between text-[10px] font-black text-slate-400 uppercase">
                    <span>جاري المعالجة...</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="bg-slate-100 rounded-full h-3 overflow-hidden">
                    <motion.div 
                      className="h-full bg-primary-600 rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full bg-slate-900 text-white font-black py-4 sm:py-5 rounded-[1.5rem] sm:rounded-[2rem] shadow-xl hover:bg-slate-800 hover:-translate-y-1 transition-all disabled:opacity-70 disabled:translate-y-0 flex items-center justify-center gap-2 sm:gap-3 text-base sm:text-lg"
                >
                  {uploading ? (
                    <>
                      <div className="w-5 h-5 sm:w-6 sm:h-6 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
                      <span>جاري الرفع... {progress}%</span>
                    </>
                  ) : (
                    <>
                      <span>رفع واعتماد المادة</span>
                      <ArrowRight size={20} className="sm:hidden" />
                      <ArrowRight size={22} className="hidden sm:block" />
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-start gap-3 p-4 bg-amber-50 rounded-2xl text-amber-800 text-[10px] font-bold leading-relaxed">
                 <Info size={16} className="shrink-0" />
                 <p>تنبيه: نرجو التأكد من جودة المادة الصوتية وصحة بيانات الشيخ قبل الرفع لضمان سرعة الاعتماد في الأرشيف.</p>
              </div>

            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}

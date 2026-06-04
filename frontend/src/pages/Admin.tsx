import { useEffect, useState } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc, setDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { useAppStore } from '../store';
import type { AudioItem } from '../store';
import { Shield, Check, Trash2, Plus, X, LogOut, Settings, ListChecks, User, MapPin, Calendar, BookOpen, GraduationCap, Users, MessageSquare, Award, Music } from 'lucide-react';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from 'firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';

function MetadataManager() {
  const { directorates, audioTypes, activeDatasetId } = useAppStore();
  const [newDirectorate, setNewDirectorate] = useState('');
  const [newType, setNewType] = useState('');
  const [datasetId, setDatasetId] = useState(activeDatasetId);

  const handleUpdate = async (field: string, newList: any) => {
    try {
      await setDoc(doc(db, 'settings', 'metadata'), {
        [field]: newList
      }, { merge: true });
    } catch (err) { alert("حدث خطأ أثناء التحديث."); }
  };

  const handleDatasetIdUpdate = () => {
    handleUpdate('activeDatasetId', datasetId.trim());
    alert("تم تحديث مستودع الرفع النشط.");
  };

  return (
    <div className="space-y-12">
      {/* Dataset Settings */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-8 rounded-[2rem] border-primary-100 bg-primary-50/10">
        <h3 className="text-xl font-black mb-6 flex items-center gap-2 text-primary-900">
          <Shield className="text-primary-600" size={24} />
          إعدادات تخزين Hugging Face
        </h3>
        <p className="text-xs font-bold text-slate-500 mb-6 leading-relaxed">قم بتغيير معرف المستودع (Dataset ID) عند اقتراب امتلاء المساحة. المواد الجديدة ستُرفع للمستودع الجديد تلقائياً.</p>
        <div className="flex flex-col sm:flex-row gap-4">
          <input 
            type="text" 
            placeholder="مثال: username/dataset-name" 
            value={datasetId}
            onChange={(e) => setDatasetId(e.target.value)}
            className="flex-1 px-5 py-4 bg-white border-2 border-primary-100 rounded-2xl text-sm font-bold focus:outline-none focus:border-primary-500 shadow-sm"
          />
          <button onClick={handleDatasetIdUpdate} className="bg-primary-600 text-white px-8 py-4 rounded-2xl hover:bg-primary-700 shadow-lg shadow-primary-500/20 font-black transition-all active:scale-95">
            حفظ المستودع النشط
          </button>
        </div>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-8">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-8 rounded-[2rem]">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2">
            <Settings className="text-primary-600" size={20} />
            إدارة المديريات
          </h3>
          <div className="flex gap-3 mb-6">
            <input 
              type="text" 
              placeholder="اسم المديرية..." 
              value={newDirectorate}
              onChange={(e) => setNewDirectorate(e.target.value)}
              className="flex-1 px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400"
            />
            <button onClick={() => {
              const val = newDirectorate.trim();
              if (!val || directorates.includes(val)) return;
              handleUpdate('directorates', [...directorates, val]);
              setNewDirectorate('');
            }} className="bg-primary-600 text-white p-3 rounded-xl hover:bg-primary-700 shadow-lg shadow-primary-500/20 active:scale-90 transition-transform">
              <Plus size={24} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {directorates.map(d => (
              <motion.span layout key={d} className="inline-flex items-center gap-2 bg-white border border-slate-100 text-slate-700 px-4 py-2 rounded-xl text-xs font-black shadow-sm">
                {d}
                <button onClick={() => handleUpdate('directorates', directorates.filter(x => x !== d))} className="text-slate-300 hover:text-red-500">
                  <X size={14} />
                </button>
              </motion.span>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="glass-card p-8 rounded-[2rem]">
          <h3 className="text-xl font-black mb-6 flex items-center gap-2">
            <ListChecks className="text-sky-600" size={20} />
            إدارة التصنيفات
          </h3>
          <div className="flex gap-3 mb-6">
            <input 
              type="text" 
              placeholder="اسم التصنيف..." 
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="flex-1 px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-sky-400"
            />
            <button onClick={() => {
              const val = newType.trim();
              if (!val || audioTypes.includes(val)) return;
              handleUpdate('audioTypes', [...audioTypes, val]);
              setNewType('');
            }} className="bg-sky-600 text-white p-3 rounded-xl hover:bg-sky-700 shadow-lg shadow-sky-500/20 active:scale-90 transition-transform">
              <Plus size={24} />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {audioTypes.map(t => (
              <motion.span layout key={t} className="inline-flex items-center gap-2 bg-white border border-slate-100 text-slate-700 px-4 py-2 rounded-xl text-xs font-black shadow-sm">
                {t}
                <button onClick={() => handleUpdate('audioTypes', audioTypes.filter(x => x !== t))} className="text-slate-300 hover:text-red-500">
                  <X size={14} />
                </button>
              </motion.span>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}

function EditModal({ item, onClose, onSave }: { item: AudioItem; onClose: () => void; onSave: (updated: Partial<AudioItem>) => void }) {
  const { directorates, audioTypes } = useAppStore();
  const [title, setTitle] = useState(item.title);
  const [sheikh, setSheikh] = useState(item.sheikh);
  const [directorate, setDirectorate] = useState(item.directorate);
  const [village, setVillage] = useState(item.village || '');
  const [mosque, setMosque] = useState(item.mosque || '');
  const [recordingDate, setRecordingDate] = useState(item.recordingDate || '');
  const [type, setType] = useState(item.type);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="glass-card w-full max-w-xl rounded-[2.5rem] overflow-hidden shadow-2xl">
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
          <h3 className="text-xl font-black">تعديل بيانات المادة</h3>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-xl"><X size={20} /></button>
        </div>
        <div className="p-8 space-y-4 overflow-y-auto max-h-[70vh]">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">العنوان</label>
            <input value={title} onChange={e => setTitle(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400" />
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">الشيخ</label>
            <input value={sheikh} onChange={e => setSheikh(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">المديرية</label>
              <select value={directorate} onChange={e => setDirectorate(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400">
                {directorates.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">النوع</label>
              <select value={type} onChange={e => setType(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400">
                {audioTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">القرية</label>
            <input value={village} onChange={e => setVillage(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400" />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">المسجد</label>
            <input value={mosque} onChange={e => setMosque(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400" />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">تاريخ التسجيل</label>
            <input type="date" value={recordingDate} onChange={e => setRecordingDate(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:border-primary-400" />
          </div>

          <div className="pt-4 flex gap-3">
            <button onClick={() => onSave({ title, sheikh, directorate, type, village, mosque, recordingDate })} className="flex-1 bg-primary-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-primary-500/20 active:scale-95 transition-all">حفظ التغييرات</button>
            <button onClick={onClose} className="px-6 py-4 bg-slate-100 text-slate-500 rounded-2xl font-black">إلغاء</button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ManageMaterials() {
  const [materials, setMaterials] = useState<AudioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState<AudioItem | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'materials'), where('status', '==', 'approved'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: AudioItem[] = [];
      snapshot.forEach((d) => items.push({ id: d.id, ...d.data() } as AudioItem));
      items.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setMaterials(items);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleEdit = async (updated: Partial<AudioItem>) => {
    if (!editingItem) return;
    try {
      await updateDoc(doc(db, 'materials', editingItem.id), updated);
      setEditingItem(null);
    } catch (err) { alert("فشل التحديث"); }
  };

  const handleDelete = async (item: AudioItem) => {
    if (!window.confirm(`هل أنت متأكد من حذف المادة "${item.title}" نهائياً؟`)) return;
    try {
      const formData = new FormData();
      formData.append('path', item.path);
      if (item.datasetId) {
        formData.append('dataset_id', item.datasetId);
      }
      
      const targetUrl = import.meta.env.DEV ? 'http://localhost:7860/api/delete' : '/api/delete';
      await fetch(targetUrl, { method: 'POST', body: formData });
      await deleteDoc(doc(db, 'materials', item.id));
    } catch (err) { alert("فشل الحذف"); }
  };

  const filtered = materials.filter(m => 
    m.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    m.sheikh.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="text-center py-20 font-bold text-slate-400">جاري تحميل المواد...</div>;

  return (
    <div className="space-y-6">
      <div className="relative mb-8">
        <input 
          type="text" 
          placeholder="ابحث عن مادة لتعديلها أو حذفها..." 
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full px-6 py-4 glass-card rounded-2xl border-2 border-slate-100 focus:outline-none focus:border-primary-400 font-bold"
        />
      </div>

      <div className="grid gap-4 overflow-hidden">
        {filtered.map(item => (
          <motion.div layout key={item.id} className="glass-card p-4 sm:p-6 rounded-[1.5rem] flex flex-col sm:flex-row justify-between items-center gap-4">
            <div className="flex-1 min-w-0 text-center sm:text-right">
              <h4 className="text-md font-black text-slate-900 truncate">{item.title}</h4>
              <p className="text-xs font-bold text-slate-400 mt-1">{item.sheikh} • {item.directorate} • {item.type}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={() => setEditingItem(item)} className="p-3 bg-slate-50 text-slate-600 rounded-xl hover:bg-primary-50 hover:text-primary-600 transition-colors">
                <Settings size={20} />
              </button>
              <button onClick={() => handleDelete(item)} className="p-3 bg-slate-50 text-slate-400 hover:bg-red-50 hover:text-red-500 transition-colors">
                <Trash2 size={20} />
              </button>
            </div>
          </motion.div>
        ))}
        {filtered.length === 0 && <p className="text-center py-10 text-slate-400 font-bold">لا توجد مواد مطابقة للبحث</p>}
      </div>

      {editingItem && (
        <EditModal 
          item={editingItem} 
          onClose={() => setEditingItem(null)} 
          onSave={handleEdit} 
        />
      )}
    </div>
  );
}

export function Admin() {
  const [materials, setMaterials] = useState<AudioItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'pending' | 'manage' | 'categories'>('pending');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'materials'), where('status', '==', 'pending'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: AudioItem[] = [];
      snapshot.forEach((d) => items.push({ id: d.id, ...d.data() } as AudioItem));
      items.sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0));
      setMaterials(items);
    });
    return () => unsubscribe();
  }, [user]);

  const handleGoogleLogin = async () => {
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) { console.error(err); }
  };

  const handleApprove = async (id: string) => {
    try { await updateDoc(doc(db, 'materials', id), { status: 'approved' }); }
    catch (err) { console.error(err); }
  };

  const handleReject = async (item: AudioItem) => {
    if (!window.confirm('رفض وحذف المادة؟')) return;
    try {
      const formData = new FormData();
      formData.append('path', item.path);
      if (item.datasetId) {
        formData.append('dataset_id', item.datasetId);
      }
      const targetUrl = import.meta.env.DEV ? 'http://localhost:7860/api/delete' : '/api/delete';
      await fetch(targetUrl, { method: 'POST', body: formData });
      await deleteDoc(doc(db, 'materials', item.id));
    } catch (err) { console.error(err); }
  };

  if (loading) return <div className="flex justify-center items-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-24">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-[2.5rem] p-10 text-center">
          <div className="w-20 h-20 bg-slate-900 text-white rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl">
            <Shield size={40} />
          </div>
          <h2 className="text-3xl font-black text-slate-900 mb-4">بوابة الإدارة</h2>
          <p className="text-slate-500 font-bold mb-10">يرجى تسجيل الدخول للمتابعة</p>
          <button onClick={handleGoogleLogin} className="w-full flex items-center justify-center gap-3 py-4 bg-white border-2 border-slate-100 rounded-2xl font-black text-slate-700 hover:bg-slate-50 transition-all active:scale-95">
             <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" className="w-5 h-5" alt="Google" />
             تسجيل الدخول بجوجل
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-12 pb-32">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-6 mb-12">
        <div className="text-center sm:text-right">
          <h2 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-3">
            <Shield className="text-primary-600" size={32} />
            لوحة التحكم
          </h2>
          <p className="text-slate-500 font-bold mt-1">إدارة الأرشيف والمواد الصوتية</p>
        </div>
        <button onClick={() => signOut(auth)} className="flex items-center gap-2 px-6 py-3 bg-red-50 text-red-600 font-black rounded-2xl hover:bg-red-100 transition-colors">
          <LogOut size={18} />
          خروج
        </button>
      </div>

      <div className="flex flex-wrap gap-2 sm:gap-4 mb-10 p-1 bg-slate-100 rounded-2xl w-fit">
        <button onClick={() => setActiveTab('pending')} className={`px-4 sm:px-8 py-3 rounded-xl font-black text-xs sm:text-base transition-all ${activeTab === 'pending' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          المعلقة ({materials.length})
        </button>
        <button onClick={() => setActiveTab('manage')} className={`px-4 sm:px-8 py-3 rounded-xl font-black text-xs sm:text-base transition-all ${activeTab === 'manage' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          إدارة المواد
        </button>
        <button onClick={() => setActiveTab('categories')} className={`px-4 sm:px-8 py-3 rounded-xl font-black text-xs sm:text-base transition-all ${activeTab === 'categories' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
          الإعدادات
        </button>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'pending' ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {materials.map(item => {
              const getTypeColorBadge = (type: string) => {
                switch (type) {
                  case 'خطبة جمعة': return 'bg-emerald-50 text-emerald-700 border-emerald-100/50';
                  case 'درس علمي': return 'bg-primary-50 text-primary-700 border-primary-100/50';
                  case 'محاضرة': return 'bg-accent-50 text-accent-700 border-accent-100/50';
                  case 'كلمة': return 'bg-indigo-50 text-indigo-700 border-indigo-100/50';
                  default: return 'bg-slate-100 text-slate-600 border-slate-200/50';
                }
              };
              
              const getTypeIcon = (type: string) => {
                switch (type) {
                  case 'خطبة جمعة': return <BookOpen size={12} className="shrink-0" />;
                  case 'درس علمي': return <GraduationCap size={12} className="shrink-0" />;
                  case 'محاضرة': return <Users size={12} className="shrink-0" />;
                  case 'كلمة': return <MessageSquare size={12} className="shrink-0" />;
                  case 'دورة علمية': return <Award size={12} className="shrink-0" />;
                  default: return <Music size={12} className="shrink-0" />;
                }
              };

              return (
                <div key={item.id} className="glass-card p-6 rounded-[2rem] relative border-orange-100 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <span className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[11px] font-bold tracking-wider ${getTypeColorBadge(item.type)}`}>
                        {getTypeIcon(item.type)}
                        <span>{item.type}</span>
                      </span>
                      <div className="bg-orange-500 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">معلقة</div>
                    </div>
                    <h3 className="text-lg font-black text-slate-900 line-clamp-2 mt-4 mb-2">{item.title}</h3>
                    
                    {/* Metadata */}
                    <div className="space-y-2 mb-6">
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

                  <div>
                    <audio controls src={item.audioUrl} className="w-full mb-6 h-10 opacity-80" />
                    <div className="flex gap-3">
                      <button onClick={() => handleApprove(item.id)} className="flex-1 bg-green-500 text-white py-3 rounded-xl font-black flex items-center justify-center gap-2 hover:bg-green-600 transition-colors">
                        <Check size={18} /> قبول
                      </button>
                      <button onClick={() => handleReject(item)} className="px-4 bg-slate-100 text-slate-500 py-3 rounded-xl hover:bg-red-50 hover:text-red-500 transition-colors">
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </motion.div>
        ) : activeTab === 'manage' ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <ManageMaterials />
          </motion.div>
        ) : <MetadataManager />}
      </AnimatePresence>
    </div>
  );
}

import { create } from 'zustand';
import { db } from './firebase';
import { doc, onSnapshot } from 'firebase/firestore';

export interface AudioItem {
  id: string;
  title: string;
  sheikh: string;
  directorate: string;
  village?: string;
  mosque?: string;
  recordingDate?: string;
  type: string;
  audioUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  path: string; // The HF repo path for deletion
  datasetId?: string; // The specific HF repo ID
  createdAt: any;
}

interface AppState {
  // Player State
  currentTrack: AudioItem | null;
  isPlaying: boolean;
  setCurrentTrack: (track: AudioItem | null) => void;
  setIsPlaying: (isPlaying: boolean) => void;

  // Search State
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedDirectorate: string;
  setSelectedDirectorate: (directorate: string) => void;
  selectedType: string;
  setSelectedType: (type: string) => void;

  // Metadata State
  directorates: string[];
  audioTypes: string[];
  activeDatasetId: string;
  initMetadata: () => () => void;
}

const DEFAULT_DIRECTORATES = [
  "عتق", "بيحان", "عسيلان", "عين", "نصاب", "الصعيد", "حبان", 
  "الروضة", "ميفعة", "رضوم", "جردان", "عرماء", "دهر", 
  "الطلح", "مرخة العليا", "مرخة السفلى", "حطيب"
];

const DEFAULT_TYPES = [
  "خطبة جمعة", "درس علمي", "محاضرة", "كلمة", "دورة علمية"
];

export const useAppStore = create<AppState>((set) => ({
  currentTrack: null,
  isPlaying: false,
  setCurrentTrack: (track) => set({ currentTrack: track, isPlaying: !!track }),
  setIsPlaying: (isPlaying) => set({ isPlaying }),

  searchQuery: '',
  setSearchQuery: (searchQuery) => set({ searchQuery }),
  selectedDirectorate: '',
  setSelectedDirectorate: (selectedDirectorate) => set({ selectedDirectorate }),
  selectedType: '',
  setSelectedType: (selectedType) => set({ selectedType }),

  directorates: DEFAULT_DIRECTORATES,
  audioTypes: DEFAULT_TYPES,
  activeDatasetId: '',
  initMetadata: () => {
    const unsub = onSnapshot(doc(db, 'settings', 'metadata'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        set({ 
          directorates: data.directorates || DEFAULT_DIRECTORATES, 
          audioTypes: data.audioTypes || DEFAULT_TYPES,
          activeDatasetId: data.activeDatasetId || ''
        });
      }
    });
    return unsub; // return unsubscribe function
  }
}));

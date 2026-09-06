import { create } from 'zustand';
import { Train, LiveJourneyStatus } from '@railpulse/types';

const RECENT_KEY = 'railpulse_recent_searches_v2';
const FAV_KEY = 'railpulse_favourites_v2';

interface TrainState {
  searchQuery: string;
  selectedTrain: Train | null;
  liveStatus: LiveJourneyStatus | null;
  recentSearches: Train[];
  favouriteTrains: Train[];
  activeTab: 'overview' | 'analytics' | 'weather' | 'route' | 'landmarks';
  isShareModalOpen: boolean;

  setSearchQuery: (query: string) => void;
  setSelectedTrain: (train: Train | null) => void;
  setLiveStatus: (status: LiveJourneyStatus | null) => void;
  setActiveTab: (tab: 'overview' | 'analytics' | 'weather' | 'route' | 'landmarks') => void;
  setIsShareModalOpen: (isOpen: boolean) => void;

  addRecentSearch: (train: Train) => void;
  clearRecentSearches: () => void;
  toggleFavourite: (train: Train) => void;
  isFavourite: (trainId: string) => boolean;
  loadPersistedData: () => void;
}

function readList(key: string): Train[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export const useTrainStore = create<TrainState>((set, get) => ({
  searchQuery: '',
  selectedTrain: null,
  liveStatus: null,
  recentSearches: [],
  favouriteTrains: [],
  activeTab: 'overview',
  isShareModalOpen: false,

  setSearchQuery: (query) => set({ searchQuery: query }),
  setSelectedTrain: (train) => set({ selectedTrain: train, activeTab: 'overview' }),
  setLiveStatus: (status) => set({ liveStatus: status }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setIsShareModalOpen: (isOpen) => set({ isShareModalOpen: isOpen }),

  addRecentSearch: (train) => {
    const current = get().recentSearches.filter((t) => t.id !== train.id && t.number !== train.number);
    const updated = [train, ...current].slice(0, 10);
    set({ recentSearches: updated });
    localStorage.setItem(RECENT_KEY, JSON.stringify(updated));
  },

  clearRecentSearches: () => {
    set({ recentSearches: [] });
    localStorage.removeItem(RECENT_KEY);
  },

  toggleFavourite: (train) => {
    const isFav = get().favouriteTrains.some((t) => t.id === train.id || t.number === train.number);
    const updated = isFav
      ? get().favouriteTrains.filter((t) => t.id !== train.id && t.number !== train.number)
      : [...get().favouriteTrains, train];
    set({ favouriteTrains: updated });
    localStorage.setItem(FAV_KEY, JSON.stringify(updated));
  },

  isFavourite: (trainId) => {
    return get().favouriteTrains.some((t) => t.id === trainId || t.number === trainId);
  },

  loadPersistedData: () => {
    set({
      recentSearches: readList(RECENT_KEY),
      favouriteTrains: readList(FAV_KEY)
    });
  }
}));

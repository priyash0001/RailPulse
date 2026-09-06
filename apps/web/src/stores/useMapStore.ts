import { create } from 'zustand';

interface MapState {
  followTrain: boolean;
  mapCenter: [number, number];
  zoomLevel: number;
  activeLayer: 'standard' | 'satellite' | 'terrain';
  showStations: boolean;
  showLandmarks: boolean;
  
  setFollowTrain: (follow: boolean) => void;
  setMapCenter: (center: [number, number]) => void;
  setZoomLevel: (zoom: number) => void;
  setActiveLayer: (layer: 'standard' | 'satellite' | 'terrain') => void;
  toggleStations: () => void;
  toggleLandmarks: () => void;
  recenterOnTrain: (position: [number, number]) => void;
}

export const useMapStore = create<MapState>((set) => ({
  followTrain: true,
  mapCenter: [20.5937, 78.9629],
  zoomLevel: 9,
  activeLayer: 'standard',
  showStations: true,
  showLandmarks: true,

  setFollowTrain: (follow) => set({ followTrain: follow }),
  setMapCenter: (center) => set({ mapCenter: center }),
  setZoomLevel: (zoom) => set({ zoomLevel: zoom }),
  setActiveLayer: (layer) => set({ activeLayer: layer }),
  toggleStations: () => set((state) => ({ showStations: !state.showStations })),
  toggleLandmarks: () => set((state) => ({ showLandmarks: !state.showLandmarks })),
  recenterOnTrain: (position) => set({ mapCenter: position, zoomLevel: 10, followTrain: true })
}));

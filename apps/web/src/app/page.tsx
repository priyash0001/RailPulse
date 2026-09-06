'use client';

import React from 'react';
import { Navbar } from '@/components/ui/Navbar';
import { SearchHero } from '@/components/train/SearchHero';
import { LiveJourneyView } from '@/components/train/LiveJourneyView';
import { ShareModal } from '@/components/sharing/ShareModal';
import { useTrainStore } from '@/stores/useTrainStore';
import { Train } from '@railpulse/types';

export default function Home() {
  const { selectedTrain, setSelectedTrain } = useTrainStore();

  const handleSelectTrain = (train: Train) => {
    setSelectedTrain(train);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToSearch = () => {
    setSelectedTrain(null);
  };

  return (
    <main className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Sticky Top Header */}
      <Navbar />

      {/* Primary Content: Either Search Hero or Live Journey Tracking */}
      <div className="flex-1">
        {selectedTrain ? (
          <LiveJourneyView train={selectedTrain} onBack={handleBackToSearch} />
        ) : (
          <SearchHero onSelectTrain={handleSelectTrain} />
        )}
      </div>

      {/* Share Modal Dialog */}
      <ShareModal />

      {/* Minimal Footer */}
      <footer className="border-t border-slate-200 py-6 px-4 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>RailPulse &copy; 2026. Real-time Railway Journey Intelligence.</span>
          <div className="flex items-center gap-4 text-slate-500">
            <span>Clean Maps</span>
            <span>•</span>
            <span>Live Telemetry</span>
            <span>•</span>
            <span>Elevation Gradient</span>
            <span>•</span>
            <span>Weather</span>
          </div>
        </div>
      </footer>
    </main>
  );
}

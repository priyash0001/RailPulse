'use client';

import React from 'react';
import Link from 'next/link';
import { Train, Share2, Compass, Bookmark, ShieldCheck, Activity } from 'lucide-react';
import { useTrainStore } from '@/stores/useTrainStore';

export const Navbar: React.FC = () => {
  const { selectedTrain, setSelectedTrain, setIsShareModalOpen, isFavourite, toggleFavourite } = useTrainStore();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#E2E8F0] glass-panel px-4 lg:px-8 py-3 transition-all duration-200">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" onClick={() => setSelectedTrain(null)} className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rail-blue to-rail-blue-dark flex items-center justify-center text-white shadow-md shadow-rail-blue/20 group-hover:scale-105 transition-transform duration-200">
            <Train className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg tracking-tight text-slate-900">RailPulse</span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1 animate-pulse" />
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">Real-time Train Journey Companion</p>
          </div>
        </Link>

        {/* Selected Train Banner if active */}
        {selectedTrain && (
          <div className="hidden md:flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-full px-4 py-1.5 text-xs font-medium text-slate-700">
            <span className="font-bold text-rail-blue">{selectedTrain.number}</span>
            <span className="text-slate-400">|</span>
            <span className="truncate max-w-[200px]">{selectedTrain.name}</span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-500">{selectedTrain.originStationCode} → {selectedTrain.destinationStationCode}</span>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {selectedTrain && (
            <>
              <button
                onClick={() => toggleFavourite(selectedTrain)}
                title={isFavourite(selectedTrain.id) ? "Saved in favourites" : "Save to favourites"}
                className={`p-2 rounded-lg border transition-all ${
                  isFavourite(selectedTrain.id) 
                    ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100' 
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isFavourite(selectedTrain.id) ? 'fill-amber-500' : ''}`} />
              </button>

              <button
                onClick={() => setIsShareModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-rail-blue text-white hover:bg-rail-blue-dark shadow-sm transition-all"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Share Journey</span>
              </button>
            </>
          )}

          <Link
            href="/"
            onClick={() => setSelectedTrain(null)}
            className="p-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors min-h-11 min-w-11 flex items-center justify-center"
            title="Back to search"
          >
            <Compass className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </header>
  );
};

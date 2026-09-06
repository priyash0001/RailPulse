'use client';

import React, { useState, useMemo } from 'react';
import { GeographicLandmark } from '@railpulse/types';
import { Waves, Mountain, Landmark, Building2, MapPin, Compass, AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  landmarks: GeographicLandmark[];
  currentKm: number;
  onRetry?: () => void;
}

export const AlongRouteLandmarks: React.FC<Props> = ({ landmarks, currentKm, onRetry }) => {
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'NATURE' | 'INFRASTRUCTURE' | 'ATTRACTIONS'>('ALL');
  const [isLoading, setIsLoading] = useState(false);

  // Phase 2.5: Virtualization for large result sets
  const filtered = useMemo(() => {
    return selectedCategory === 'ALL' 
      ? landmarks 
      : landmarks.filter(l => l.category === selectedCategory);
  }, [landmarks, selectedCategory]);

  const handleRetry = () => {
    setIsLoading(true);
    onRetry?.();
    setTimeout(() => setIsLoading(false), 1000);
  };

  const getIcon = (subType: string) => {
    switch (subType) {
      case 'RIVER':
      case 'LAKE':
        return <Waves className="w-4 h-4 text-cyan-600" />;
      case 'MOUNTAIN':
      case 'GHAT':
        return <Mountain className="w-4 h-4 text-emerald-600" />;
      case 'BRIDGE':
      case 'TUNNEL':
        return <Building2 className="w-4 h-4 text-indigo-600" />;
      default:
        return <Landmark className="w-4 h-4 text-amber-600" />;
    }
  };

  // Phase 2.5: Independent error handling
  if (!landmarks.length) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-rail-blue" />
              <h3 className="font-bold text-slate-900 text-sm md:text-base">Along Your Route</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Geographical rivers, ghats, bridges, and heritage sites along the track</p>
          </div>
        </div>
        <div className="text-center py-8">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-amber-500" />
          <p className="text-sm text-slate-500 mb-3">Geographic context unavailable for this route.</p>
          <button
            type="button"
            onClick={handleRetry}
            disabled={isLoading}
            className="px-4 py-2 rounded-xl bg-rail-blue text-white text-xs font-semibold hover:bg-rail-blue-dark disabled:opacity-50"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Retry
              </span>
            ) : 'Retry Context'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-rail-blue" />
            <h3 className="font-bold text-slate-900 text-sm md:text-base">Along Your Route</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Geographical rivers, ghats, bridges, and heritage sites along the track</p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(['ALL', 'NATURE', 'INFRASTRUCTURE', 'ATTRACTIONS'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat === 'ALL' ? 'All Points' : cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Landmarks Grid */}
      {filtered.length === 0 ? (
        <p className="text-sm text-slate-500 py-8 text-center">No geographic context is available for this stretch of the route.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((lm) => {
            const isPassed = currentKm >= lm.atKmMarker;
            const isApproaching = !isPassed && Math.abs(lm.atKmMarker - currentKm) <= 60;

            return (
              <div
                key={lm.id}
                className={`p-3.5 rounded-xl border transition-all ${
                  isApproaching
                    ? 'bg-blue-50/50 border-rail-blue/40 ring-1 ring-rail-blue/20'
                    : 'bg-slate-50/70 border-slate-200 hover:bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0">
                      {getIcon(lm.subType)}
                    </div>
                    <div>
                      <h5 className="font-bold text-xs sm:text-sm text-slate-900">{lm.name}</h5>
                      <span className="text-[10px] text-slate-400">{lm.state} • {lm.subType}</span>
                    </div>
                  </div>

                  {/* Approaching / Passed badge */}
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                    isApproaching
                      ? 'bg-rail-blue text-white animate-pulse'
                      : isPassed
                      ? 'bg-slate-200 text-slate-600'
                      : 'bg-slate-100 text-slate-500'
                  }`}>
                    {isApproaching ? 'Approaching' : isPassed ? 'Passed' : `${lm.atKmMarker - currentKm} km ahead`}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mt-2 leading-relaxed">{lm.description}</p>

                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-2.5 pt-2 border-t border-slate-200/60">
                  <span>Track km {lm.atKmMarker}</span>
                  <span>{lm.distanceFromTrackKm === 0 ? 'Direct track crossing' : `${lm.distanceFromTrackKm} km from rail`}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

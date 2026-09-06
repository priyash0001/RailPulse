'use client';

import React from 'react';
import { LiveJourneyStatus } from '@railpulse/types';
import { Activity, ArrowDownRight, ArrowUpRight, Minus, RefreshCw } from 'lucide-react';

interface Props {
  liveStatus: LiveJourneyStatus;
}

export const JourneyProgressCard: React.FC<Props> = ({ liveStatus }) => {
  const { progressPercent, distance, delayMinutes, delayTrend, isStale, lastUpdatedAt } = liveStatus;
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progressPercent)));

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:border-slate-300 transition-all">
      {/* Header: Progress & Delay status */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Journey Completion</span>
          <div className="text-xl font-extrabold text-slate-900">
            {clampedProgress}% <span className="text-xs font-semibold text-slate-500">COMPLETE</span>
          </div>
        </div>

        {/* Delay Trend Badge */}
        <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase flex items-center gap-1.5 ${
          delayMinutes > 0 
            ? 'bg-amber-50 text-amber-700 border border-amber-200' 
            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
        }`}>
          {delayMinutes > 0 ? (
            <>
              {delayTrend === 'DECREASING' ? (
                <ArrowDownRight className="w-3.5 h-3.5 text-emerald-600" title="Delay decreasing" />
              ) : delayTrend === 'INCREASING' ? (
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-600" title="Delay increasing" />
              ) : (
                <Minus className="w-3.5 h-3.5 text-amber-600" />
              )}
              <span>{delayMinutes} MIN LATE</span>
            </>
          ) : (
            <span>ON TIME</span>
          )}
        </div>
      </div>

      {/* Modern Progress Bar */}
      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden mb-3.5 relative">
        <div 
          className="bg-gradient-to-r from-rail-blue to-rail-blue-dark h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>

      {/* Distance Stats Grid */}
      <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-slate-100">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Covered</span>
          <span className="text-sm font-bold text-slate-800">{distance.coveredKm} <span className="text-[10px] text-slate-500">km</span></span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Remaining</span>
          <span className="text-sm font-bold text-slate-800">{distance.remainingKm} <span className="text-[10px] text-slate-500">km</span></span>
        </div>
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Route</span>
          <span className="text-sm font-bold text-slate-800">{distance.totalKm} <span className="text-[10px] text-slate-500">km</span></span>
        </div>
      </div>

      {/* Live / Stale status footer */}
      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${isStale ? 'bg-amber-400' : 'bg-emerald-500 animate-pulse'}`} />
          <span className={isStale ? 'text-amber-600 font-medium' : 'text-emerald-700 font-medium'}>
            {isStale ? 'Data may be delayed' : 'Live Tracking Active'}
          </span>
        </div>
        <span>Updated {liveStatus.position.dataAgeSeconds}s ago</span>
      </div>
    </div>
  );
};

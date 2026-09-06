'use client';

import React from 'react';
import { StationEvent } from '@railpulse/types';
import { MapPin, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface Props {
  currentStation: StationEvent;
  delayMinutes: number;
}

export const CurrentStationCard: React.FC<Props> = ({ currentStation, delayMinutes }) => {
  const isDelayed = delayMinutes > 0;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:border-slate-300 transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <MapPin className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Current Station</span>
            <div className="flex items-center gap-1.5">
              <h3 className="text-base font-bold text-slate-900">{currentStation.name}</h3>
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                {currentStation.code}
              </span>
            </div>
          </div>
        </div>

        {/* Status Badge */}
        <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide flex items-center gap-1 ${
          currentStation.status === 'DEPARTED' 
            ? 'bg-slate-100 text-slate-700'
            : currentStation.status === 'ARRIVED'
            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
            : 'bg-amber-50 text-amber-700 border border-amber-200'
        }`}>
          {currentStation.status === 'DEPARTED' && <CheckCircle2 className="w-3.5 h-3.5 text-slate-500" />}
          {currentStation.status}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
        <div>
          <span className="text-slate-400 block mb-0.5">Arrival</span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold text-slate-800">{currentStation.actualArrival || currentStation.scheduledArrival || '--:--'}</span>
            {currentStation.scheduledArrival && currentStation.actualArrival && (
              <span className="text-[10px] text-slate-400 line-through">Sch {currentStation.scheduledArrival}</span>
            )}
          </div>
        </div>

        <div>
          <span className="text-slate-400 block mb-0.5">Departure</span>
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold text-slate-800">{currentStation.actualDeparture || currentStation.scheduledDeparture || '--:--'}</span>
            {currentStation.scheduledDeparture && currentStation.actualDeparture && (
              <span className="text-[10px] text-slate-400 line-through">Sch {currentStation.scheduledDeparture}</span>
            )}
          </div>
        </div>
      </div>

      {isDelayed && (
        <div className="mt-3 py-1.5 px-2.5 rounded-lg bg-amber-50/70 border border-amber-200/60 flex items-center justify-between text-xs">
          <span className="text-amber-800 font-medium flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Station Delay
          </span>
          <span className="font-bold text-amber-700">+{currentStation.delayMinutes} min</span>
        </div>
      )}
    </div>
  );
};

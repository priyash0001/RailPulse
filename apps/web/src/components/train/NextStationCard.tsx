'use client';

import React, { useEffect, useState } from 'react';
import { StationEvent } from '@railpulse/types';
import { Navigation2, Clock, AlertTriangle, Timer } from 'lucide-react';

interface Props {
  nextStation: StationEvent;
  currentKm: number;
}

function parseTimeToMs(timeStr?: string): number | null {
  if (!timeStr) return null;
  const [hStr, mStr] = timeStr.split(':');
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  const now = new Date();
  const target = new Date(now);
  target.setHours(h, m, 0, 0);
  // If target is in the past (e.g. midnight crossing), advance by 24h
  if (target.getTime() < now.getTime() - 60 * 1000) {
    target.setDate(target.getDate() + 1);
  }
  return target.getTime();
}

function formatCountdown(ms: number): { label: string; urgent: boolean } {
  if (ms <= 0) return { label: 'Arriving now', urgent: true };
  const totalSecs = Math.floor(ms / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  if (mins === 0) return { label: `${secs}s`, urgent: true };
  if (mins < 60) return { label: `${mins}m ${secs}s`, urgent: mins <= 5 };
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return { label: `${hours}h ${remMins}m`, urgent: false };
}

export const NextStationCard: React.FC<Props> = ({ nextStation, currentKm }) => {
  const eta = nextStation.estimatedArrival || nextStation.scheduledArrival;
  const etaMs = parseTimeToMs(eta);
  const [countdown, setCountdown] = useState<{ label: string; urgent: boolean } | null>(null);

  useEffect(() => {
    if (!etaMs) return;
    const tick = () => {
      const diff = etaMs - Date.now();
      setCountdown(formatCountdown(diff));
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [etaMs]);

  const distanceToStation = Math.max(0, Math.round((nextStation.distanceFromOriginKm - currentKm) * 10) / 10);
  const isUrgent = countdown?.urgent ?? false;

  return (
    <div className={`bg-white rounded-2xl border p-4 sm:p-5 shadow-sm hover:border-slate-300 transition-all ${
      isUrgent ? 'border-rail-blue/40 ring-2 ring-rail-blue/10' : 'border-slate-200'
    }`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
            isUrgent ? 'bg-rail-blue text-white' : 'bg-rail-blue-light text-rail-blue'
          }`}>
            <Navigation2 className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Next Stop</span>
            <div className="flex items-center gap-1.5">
              <h3 className="text-base font-bold text-slate-900">{nextStation.name}</h3>
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                {nextStation.code}
              </span>
            </div>
          </div>
        </div>

        {/* Countdown badge */}
        {countdown && (
          <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
            countdown.urgent
              ? 'bg-rail-blue text-white animate-pulse'
              : 'bg-slate-100 text-slate-700'
          }`}>
            <Timer className="w-3 h-3" />
            <span>{countdown.label}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
        <div>
          <span className="text-slate-400 block mb-0.5">ETA</span>
          <div className="flex items-center gap-1">
            <Clock className="w-3 h-3 text-rail-blue shrink-0" />
            <span className="font-bold text-rail-blue text-sm">
              {eta || '--:--'}
            </span>
          </div>
          {nextStation.scheduledArrival && nextStation.estimatedArrival && nextStation.estimatedArrival !== nextStation.scheduledArrival && (
            <span className="text-[10px] text-slate-400 line-through">Sch {nextStation.scheduledArrival}</span>
          )}
        </div>

        <div>
          <span className="text-slate-400 block mb-0.5">Platform</span>
          <span className="font-bold text-slate-800">{nextStation.platform || 'TBA'}</span>
        </div>

        <div>
          <span className="text-slate-400 block mb-0.5">Distance</span>
          <span className="font-bold text-slate-800">{distanceToStation} <span className="text-slate-400 font-normal">km</span></span>
        </div>
      </div>

      {nextStation.delayMinutes > 0 && (
        <div className="mt-3 py-1.5 px-2.5 rounded-lg bg-amber-50/70 border border-amber-200/60 flex items-center justify-between text-xs">
          <span className="text-amber-800 font-medium flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Expected delay at this station
          </span>
          <span className="font-bold text-amber-700">+{nextStation.delayMinutes} min</span>
        </div>
      )}
    </div>
  );
};

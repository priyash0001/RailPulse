'use client';

import React, { useMemo } from 'react';
import { JourneyAnalytics } from '@railpulse/types';
import { ResponsiveContainer, AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from 'recharts';
import { Mountain, Clock, Zap, Gauge, TrendingUp, CheckCircle, ArrowRight, MapPin, Route } from 'lucide-react';

interface Props {
  analytics: JourneyAnalytics;
}

export const AnalyticsView: React.FC<Props> = ({ analytics }) => {
  const {
    distanceCoveredKm,
    distanceRemainingKm,
    totalDistanceKm,
    currentDelayMinutes,
    maxDelayMinutes,
    averageSpeedKmph,
    topSpeedKmph,
    elapsedMinutes,
    remainingMinutes,
    elevationProfile,
    delayHistory
  } = analytics;

  const formatHoursMins = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${h}h ${m}m`;
  };

  // Phase 2.4: Calculate highest elevation point
  const highestPoint = useMemo(() => {
    if (!elevationProfile?.points?.length) return null;
    return elevationProfile.points.reduce((max, point) => 
      point.elevationM > max.elevationM ? point : max
    );
  }, [elevationProfile]);

  // Phase 2.4: Calculate journey completion percentage
  const completionPercent = useMemo(() => {
    if (totalDistanceKm === 0) return 0;
    return Math.min(100, Math.max(0, (distanceCoveredKm / totalDistanceKm) * 100));
  }, [distanceCoveredKm, totalDistanceKm]);

  return (
    <div className="space-y-6">
      {/* Phase 2.4: Route Summary Card */}
      <div className="bg-gradient-to-r from-rail-blue to-blue-600 rounded-2xl p-5 shadow-lg text-white">
        <div className="flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Route className="w-5 h-5" />
              <h3 className="font-bold text-sm md:text-base">Journey Summary</h3>
            </div>
            <p className="text-xs text-blue-100">Key statistics for this trip</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-extrabold">{completionPercent.toFixed(1)}%</div>
            <p className="text-xs text-blue-100">Completed</p>
          </div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 pt-4 border-t border-white/20">
          <div>
            <p className="text-xs text-blue-100">Total Distance</p>
            <p className="font-bold text-sm md:text-base">{totalDistanceKm} km</p>
          </div>
          <div>
            <p className="text-xs text-blue-100">Covered</p>
            <p className="font-bold text-sm md:text-base">{distanceCoveredKm} km</p>
          </div>
          <div>
            <p className="text-xs text-blue-100">Remaining</p>
            <p className="font-bold text-sm md:text-base">{distanceRemainingKm} km</p>
          </div>
          <div>
            <p className="text-xs text-blue-100">Current Delay</p>
            <p className={`font-bold text-sm md:text-base ${currentDelayMinutes > 0 ? 'text-amber-200' : 'text-emerald-200'}`}>
              {currentDelayMinutes > 0 ? `+${currentDelayMinutes}m` : 'On time'}
            </p>
          </div>
        </div>
      </div>

      {/* 4 Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Completion Card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Progress</span>
            <CheckCircle className="w-4 h-4 text-rail-blue" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{completionPercent.toFixed(1)}%</div>
          <p className="text-xs text-slate-500 mt-1">{distanceCoveredKm} of {totalDistanceKm} km</p>
        </div>

        {/* Speed Analytics */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Speed</span>
            <Gauge className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{averageSpeedKmph} <span className="text-xs font-medium text-slate-500">avg km/h</span></div>
          <p className="text-xs text-slate-500 mt-1">Top speed {topSpeedKmph} km/h</p>
        </div>

        {/* Delay Stats */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Delay</span>
            <TrendingUp className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{currentDelayMinutes > 0 ? `+${currentDelayMinutes}` : currentDelayMinutes} <span className="text-xs font-medium text-slate-500">min</span></div>
          <p className="text-xs text-slate-500 mt-1">Max recorded {maxDelayMinutes > 0 ? `+${maxDelayMinutes}` : maxDelayMinutes} min</p>
        </div>

        {/* Time Remaining */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider">Remaining</span>
            <Clock className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900">{formatHoursMins(remainingMinutes)}</div>
          <p className="text-xs text-slate-500 mt-1">{formatHoursMins(elapsedMinutes)} elapsed</p>
        </div>
      </div>

      {/* Phase 2.4: Enhanced Elevation Profile Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Mountain className="w-4 h-4 text-rail-blue" />
              <h3 className="font-bold text-slate-900 text-sm md:text-base">Route Elevation Profile</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Topographic elevation along the railway gradient</p>
          </div>
          {highestPoint && (
            <div className="flex items-center gap-1.5 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
              <Mountain className="w-3.5 h-3.5 text-amber-600" />
              <span className="text-xs font-semibold text-amber-700">Highest: {highestPoint.elevationM}m</span>
            </div>
          )}
        </div>

        {!elevationProfile?.points?.length ? (
          <div className="text-center py-8">
            <Mountain className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm text-slate-500">Elevation data unavailable for part of this route.</p>
          </div>
        ) : (
          <div className="w-full h-52">
            <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={elevationProfile.points} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="elevationGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1A6FDB" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#1A6FDB" stopOpacity={0.0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="distanceKm" tickFormatter={(km) => `${km}km`} tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} unit="m" />
              {/* Phase 2.4: Reference line for highest point */}
              {highestPoint && (
                <ReferenceLine 
                  y={highestPoint.elevationM} 
                  stroke="#F97316" 
                  strokeDasharray="3 3" 
                  label={{ value: `Highest: ${highestPoint.elevationM}m`, position: 'right', fill: '#F97316', fontSize: 10 }} 
                />
              )}
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white rounded-lg p-2.5 shadow-xl text-xs">
                        <p className="font-bold">{data.elevationM} meters elevation</p>
                        <p className="text-slate-300">{data.distanceKm} km from origin</p>
                        {data.stationName && <p className="text-rail-blue-light font-semibold mt-1 flex items-center gap-1"><MapPin className="w-3 h-3" />{data.stationName}</p>}
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area type="monotone" dataKey="elevationM" stroke="#1A6FDB" strokeWidth={2.5} fillOpacity={1} fill="url(#elevationGrad)" />
            </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Phase 2.4: Enhanced Delay Evolution Line Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              <h3 className="font-bold text-slate-900 text-sm md:text-base">Delay Evolution Across Stations</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Tracking schedule recovery and delay variance</p>
          </div>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
            currentDelayMinutes > 0 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}>
            Current: {currentDelayMinutes > 0 ? `+${currentDelayMinutes}` : currentDelayMinutes} min
          </span>
        </div>

        {!delayHistory?.length ? (
          <div className="text-center py-8">
            <TrendingUp className="w-8 h-8 mx-auto mb-2 text-slate-300" />
            <p className="text-sm text-slate-500">Delay history unavailable for this journey.</p>
          </div>
        ) : (
          <div className="w-full h-48">
            <ResponsiveContainer width="100%" height="100%">
            <LineChart data={delayHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
              <XAxis dataKey="stationCode" tick={{ fontSize: 11, fill: '#94A3B8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} unit=" min" />
              {/* Phase 2.4: Reference line for on-time */}
              <ReferenceLine y={0} stroke="#22C55E" strokeDasharray="3 3" label={{ value: 'On time', position: 'left', fill: '#22C55E', fontSize: 10 }} />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const data = payload[0].payload;
                    return (
                      <div className="bg-slate-900 text-white rounded-lg p-2.5 shadow-xl text-xs">
                        <p className="font-bold">{data.stationName} ({data.stationCode})</p>
                        <p className={data.delayMinutes > 0 ? 'text-amber-300' : 'text-emerald-300'}>Delay: {data.delayMinutes > 0 ? `+${data.delayMinutes}` : data.delayMinutes} minutes</p>
                        <p className="text-slate-400">{data.distanceKm} km from origin</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Line type="monotone" dataKey="delayMinutes" stroke={currentDelayMinutes > 0 ? '#F97316' : '#22C55E'} strokeWidth={2.5} dot={{ r: 4, fill: currentDelayMinutes > 0 ? '#F97316' : '#22C55E' }} activeDot={{ r: 6 }} />
            </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
};

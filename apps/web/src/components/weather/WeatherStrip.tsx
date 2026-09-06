'use client';

import React, { useState } from 'react';
import { RouteWeatherSummary } from '@railpulse/types';
import { Cloud, Sun, CloudRain, Wind, Droplets, CloudSun, RefreshCw, AlertCircle } from 'lucide-react';

interface Props {
  weather: RouteWeatherSummary;
  onRetry?: () => void;
}

export const WeatherStrip: React.FC<Props> = ({ weather, onRetry }) => {
  const { currentStation, nextStation, destinationStation } = weather;
  const [isLoading, setIsLoading] = useState(false);

  const handleRetry = () => {
    setIsLoading(true);
    onRetry?.();
    setTimeout(() => setIsLoading(false), 1000);
  };

  const renderIcon = (condition: string) => {
    const c = condition.toLowerCase();
    if (c.includes('rain')) return <CloudRain className="w-5 h-5 text-blue-500" />;
    if (c.includes('partly') || c.includes('cloud-sun')) return <CloudSun className="w-5 h-5 text-amber-500" />;
    if (c.includes('cloud')) return <Cloud className="w-5 h-5 text-slate-400" />;
    return <Sun className="w-5 h-5 text-amber-500" />;
  };

  const weatherColumns = [
    { label: 'Current Station', data: currentStation, badge: 'Current' },
    { label: 'Next Stop', data: nextStation, badge: 'Next' },
    { label: 'Destination', data: destinationStation, badge: 'Arrival' }
  ];

  // Phase 2.5: Independent error handling - show retry button if data is unavailable
  if (!currentStation && !nextStation && !destinationStation) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-rail-blue" />
              <h3 className="font-bold text-slate-900 text-sm md:text-base">Route Weather Snapshot</h3>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Live meteorological conditions along your travel path</p>
          </div>
        </div>
        <div className="text-center py-8">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-amber-500" />
          <p className="text-sm text-slate-500 mb-3">Weather temporarily unavailable.</p>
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
            ) : 'Retry Weather'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-rail-blue" />
            <h3 className="font-bold text-slate-900 text-sm md:text-base">Route Weather Snapshot</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Live meteorological conditions along your travel path</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-rail-blue border border-blue-100">
            {currentStation.observedAt ? new Date(currentStation.observedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Live'}
          </span>
          <button
            type="button"
            onClick={handleRetry}
            disabled={isLoading}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-50"
            title="Refresh weather data"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        {weatherColumns.map((col, idx) => (
          <div key={col.label} className={`${idx !== 0 ? 'pt-3 sm:pt-0 sm:pl-3' : ''}`}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{col.label}</span>
              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600">{col.badge}</span>
            </div>

            <div className="font-bold text-sm text-slate-800 truncate mb-2">{col.data.locationName}</div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold text-slate-900">{col.data.temperatureC}°</span>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                {renderIcon(col.data.condition)}
                <span>{col.data.condition}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-slate-500 pt-1.5 border-t border-slate-50">
              <span className="flex items-center gap-1">
                <Droplets className="w-3 h-3 text-blue-400" />
                {col.data.humidityPercent}% hum
              </span>
              <span className="flex items-center gap-1">
                <Wind className="w-3 h-3 text-slate-400" />
                {col.data.windKph} km/h
              </span>
              {col.data.rainProbabilityPercent > 0 && (
                <span className="text-blue-600 font-medium">{col.data.rainProbabilityPercent}% rain</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

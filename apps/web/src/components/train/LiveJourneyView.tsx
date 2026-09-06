'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Train, LiveJourneyStatus, RouteStation, JourneyAnalytics, RouteWeatherSummary, GeographicLandmark } from '@railpulse/types';
import { LiveJourneyMap } from '@/components/map/LiveJourneyMap';
import { CurrentStationCard } from '@/components/train/CurrentStationCard';
import { NextStationCard } from '@/components/train/NextStationCard';
import { JourneyProgressCard } from '@/components/train/JourneyProgressCard';
import { AnalyticsView } from '@/components/analytics/AnalyticsView';
import { WeatherStrip } from '@/components/weather/WeatherStrip';
import { AlongRouteLandmarks } from '@/components/companion/AlongRouteLandmarks';
import { SkeletonJourneyHeader, SkeletonJourneyGrid } from '@/components/ui/SkeletonCard';
import { api } from '@/services/api';
import { useTrainStore } from '@/stores/useTrainStore';
import { ArrowLeft, Share2, Star, RefreshCw, BarChart3, Cloud, Compass, ListOrdered, AlertCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface Props {
  train: Train;
  onBack: () => void;
}

export const LiveJourneyView: React.FC<Props> = ({ train, onBack }) => {
  const trainKey = train.number || train.id;
  const [liveStatus, setLiveStatus] = useState<LiveJourneyStatus | null>(null);
  const [routeStations, setRouteStations] = useState<RouteStation[]>([]);
  const [geoJson, setGeoJson] = useState<any>(null);
  const [analytics, setAnalytics] = useState<JourneyAnalytics | null>(null);
  const [weather, setWeather] = useState<RouteWeatherSummary | null>(null);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [landmarks, setLandmarks] = useState<GeographicLandmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const liveStatusRef = useRef<LiveJourneyStatus | null>(null);

  const { activeTab, setActiveTab, setIsShareModalOpen, isFavourite, toggleFavourite, setLiveStatus: setStoreLive } = useTrainStore();

  // Keep ref in sync with state
  useEffect(() => {
    liveStatusRef.current = liveStatus;
  }, [liveStatus]);

  const loadCore = async (isBackground = false) => {
    if (isBackground) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [live, routeRes] = await Promise.all([
        api.getLiveStatus(trainKey),
        api.getRoute(trainKey)
      ]);
      setLiveStatus(live);
      setStoreLive(live);
      setRouteStations(routeRes.stations || []);
      setGeoJson(routeRes.geoJson);
      
      // Phase 2.2: Stop polling if journey is completed
      if (live.status === 'COMPLETED' && pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to load live journey.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const loadSecondary = async () => {
    const journeyId = `jny_${trainKey}`;
    const [analyticsRes, weatherRes, landmarksRes] = await Promise.allSettled([
      api.getAnalytics(journeyId),
      api.getWeather(journeyId),
      api.getGeographicContext(journeyId)
    ]);

    if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value);
    if (weatherRes.status === 'fulfilled') {
      setWeather(weatherRes.value);
      setWeatherError(null);
    } else {
      setWeather(null);
      setWeatherError('Weather temporarily unavailable.');
    }
    if (landmarksRes.status === 'fulfilled') setLandmarks(landmarksRes.value.landmarks || []);
  };

  useEffect(() => {
    loadCore().then(loadSecondary);

    // Phase 2.2: Enhanced polling with 30-60s interval, visibility detection, and auto-stop on completion
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        // Stop polling if journey is completed (check ref for current state)
        if (liveStatusRef.current?.status === 'COMPLETED') {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          return;
        }
        loadCore(true).then(loadSecondary);
      }
    }, 30000); // 30s polling interval as per Phase 2.2

    pollingIntervalRef.current = interval;

    // Phase 2.2: Pause polling when tab is hidden
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        // Tab is hidden, polling will be skipped
      } else {
        // Tab is visible, resume polling
        if (liveStatusRef.current?.status !== 'COMPLETED') {
          loadCore(true).then(loadSecondary);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [trainKey]);

  // ── Skeleton loading state ──
  if (loading && !liveStatus) {
    return (
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6" aria-label="Loading journey data">
        <SkeletonJourneyHeader />
        <SkeletonJourneyGrid />
      </div>
    );
  }

  if (error && !liveStatus) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-3" />
        <h2 className="font-bold text-slate-900">Live status unavailable</h2>
        <p className="text-sm text-slate-500 mt-2">{error}</p>
        <div className="flex items-center justify-center gap-3 mt-6">
          <button type="button" onClick={onBack} className="px-4 py-2 rounded-xl border text-sm text-slate-700 hover:bg-slate-50">
            Back to search
          </button>
          <button type="button" onClick={() => loadCore()} className="px-4 py-2 rounded-xl bg-rail-blue text-white text-sm hover:bg-rail-blue-dark">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!liveStatus) return null;

  const tabs = [
    { id: 'overview' as const, label: 'Station Timeline', icon: ListOrdered },
    { id: 'analytics' as const, label: 'Analytics & Elevation', icon: BarChart3 },
    { id: 'weather' as const, label: 'Route Weather', icon: Cloud },
    { id: 'landmarks' as const, label: `Along Your Route (${landmarks.length})`, icon: Compass }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {liveStatus.isStale && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800 flex items-center gap-2" role="alert">
          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
          {liveStatus.staleMessage || 'Last known position shown. This is not a live update.'}
        </div>
      )}

      {/* Train Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 min-h-11 min-w-11 flex items-center justify-center transition-colors"
            title="Search another train"
            aria-label="Back to search"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black px-2 py-0.5 rounded bg-rail-blue text-white">{train.number}</span>
              {train.trainType && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{train.trainType}</span>
              )}
              <h1 className="text-lg md:text-2xl font-black text-slate-900 tracking-tight">{train.name}</h1>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              {train.originStationName} ({train.originStationCode}) → {train.destinationStationName} ({train.destinationStationCode})
              {train.totalDistanceKm ? <><span className="mx-2">•</span>{train.totalDistanceKm} km</> : null}
            </p>
            {/* Phase 2.2: Display delay badge with trend */}
            {liveStatus && liveStatus.delayMinutes !== 0 && (
              <div className="flex items-center gap-1.5 mt-2">
                <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                  liveStatus.delayMinutes > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                  {liveStatus.delayMinutes > 0 ? '+' : ''}{liveStatus.delayMinutes} MIN {liveStatus.delayMinutes > 0 ? 'LATE' : 'EARLY'}
                </span>
                {liveStatus.delayTrend === 'INCREASING' && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-red-600">
                    <TrendingUp className="w-3 h-3" />
                    DELAY GROWING
                  </span>
                )}
                {liveStatus.delayTrend === 'DECREASING' && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                    <TrendingDown className="w-3 h-3" />
                    IMPROVING
                  </span>
                )}
                {liveStatus.delayTrend === 'STABLE' && (
                  <span className="flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                    <Minus className="w-3 h-3" />
                    STABLE
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end md:self-center">
          <button
            type="button"
            onClick={() => loadCore(true).then(loadSecondary)}
            disabled={refreshing}
            className="p-2 rounded-xl border border-slate-200 min-h-11 min-w-11 flex items-center justify-center hover:bg-slate-50 transition-colors"
            title="Refresh live data"
            aria-label="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-rail-blue' : 'text-slate-500'}`} />
          </button>
          <button
            type="button"
            onClick={() => toggleFavourite(train)}
            className={`p-2 rounded-xl border min-h-11 min-w-11 flex items-center justify-center transition-all ${
              isFavourite(train.id) ? 'bg-amber-50 text-amber-600 border-amber-200' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            aria-label={isFavourite(train.id) ? 'Remove from favourites' : 'Add to favourites'}
          >
            <Star className={`w-4 h-4 ${isFavourite(train.id) ? 'fill-amber-500' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-rail-blue text-white min-h-11 hover:bg-rail-blue-dark transition-colors"
            aria-label="Share this journey"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Share Journey</span>
          </button>
        </div>
      </div>

      {/* Map + Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 h-[420px] lg:h-[580px]">
          <LiveJourneyMap routeStations={routeStations} liveStatus={liveStatus} landmarks={landmarks} geoJson={geoJson} />
        </div>
        <div className="lg:col-span-5 flex flex-col gap-4">
          <JourneyProgressCard liveStatus={liveStatus} />
          {liveStatus.currentStation && (
            <CurrentStationCard currentStation={liveStatus.currentStation} delayMinutes={liveStatus.delayMinutes} />
          )}
          {liveStatus.nextStation ? (
            <NextStationCard nextStation={liveStatus.nextStation} currentKm={liveStatus.distance.coveredKm} />
          ) : (
            <div className="bg-white rounded-2xl border p-4 text-sm text-slate-500">Next station unavailable.</div>
          )}
          {/* Phase 2.2: Display last updated timestamp */}
          {liveStatus.lastUpdatedAt && (
            <div className="text-xs text-slate-400 text-center">
              Last updated: {new Date(liveStatus.lastUpdatedAt).toLocaleTimeString()}
            </div>
          )}
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="border-b border-slate-200 flex items-center gap-2 overflow-x-auto pt-2" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-3 text-xs md:text-sm font-bold border-b-2 whitespace-nowrap transition-colors ${
              activeTab === tab.id ? 'border-rail-blue text-rail-blue' : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <tab.icon className="w-4 h-4" aria-hidden="true" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="pt-2" role="tabpanel">
        {activeTab === 'overview' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="font-bold text-slate-900 text-sm md:text-base mb-4">Complete Station Timeline</h3>
            {liveStatus.timeline.length === 0 ? (
              <p className="text-sm text-slate-500 text-center py-8">Timeline data is not available for this train.</p>
            ) : (
              <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {liveStatus.timeline.map((st) => {
                  const isCurrent = st.code === liveStatus.currentStation?.code;
                  const isPassed = st.status === 'DEPARTED';
                  const isNext = st.code === liveStatus.nextStation?.code;
                  return (
                    <div key={`${st.stationId}-${st.sequence}`} className="relative flex items-start justify-between gap-4">
                      <span className={`absolute -left-6 top-1 w-3.5 h-3.5 rounded-full border-2 bg-white ${
                        isCurrent ? 'border-amber-500 bg-amber-500' :
                        isNext ? 'border-rail-blue bg-rail-blue' :
                        isPassed ? 'border-emerald-500 bg-emerald-500' :
                        'border-slate-300'
                      }`} aria-hidden="true" />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-slate-900">{st.name}</span>
                          <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-slate-100">{st.code}</span>
                          {isCurrent && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">CURRENT</span>}
                          {isNext && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-700">NEXT</span>}
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">{st.distanceFromOriginKm} km from origin</p>
                      </div>
                      <div className="text-right text-xs shrink-0">
                        <div className="font-bold text-slate-800">
                          {st.actualArrival || st.estimatedArrival || st.scheduledArrival || st.scheduledDeparture || '--:--'}
                        </div>
                        {st.delayMinutes > 0
                          ? <span className="text-[11px] font-semibold text-amber-600">+{st.delayMinutes}m delay</span>
                          : <span className="text-[11px] font-medium text-emerald-600">On time</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          analytics
            ? <AnalyticsView analytics={analytics} />
            : (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500 shadow-sm">
                <BarChart3 className="w-8 h-8 mx-auto mb-3 text-slate-300" />
                <p className="font-medium">Analytics are loading or unavailable for this journey.</p>
                <button type="button" onClick={loadSecondary} className="mt-4 text-rail-blue font-semibold text-xs hover:underline">
                  Retry
                </button>
              </div>
            )
        )}

        {activeTab === 'weather' && (
          weather
            ? <WeatherStrip weather={weather} onRetry={loadSecondary} />
            : (
              <div className="bg-white rounded-2xl border p-6 text-sm text-slate-600 shadow-sm">
                <p>{weatherError || 'Weather temporarily unavailable.'}</p>
                <button type="button" className="block mt-3 text-rail-blue font-semibold" onClick={loadSecondary}>
                  Retry weather
                </button>
              </div>
            )
        )}

        {activeTab === 'landmarks' && (
          <AlongRouteLandmarks landmarks={landmarks} currentKm={liveStatus.distance.coveredKm} onRetry={loadSecondary} />
        )}
      </div>
    </div>
  );
};

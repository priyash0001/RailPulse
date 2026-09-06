'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Train,
  ArrowLeft,
  Shield,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Sparkles,
  MapPin,
  Clock,
  CheckCircle2,
  Share2
} from 'lucide-react';
import { api } from '@/services/api';
import {
  LiveJourneyStatus,
  ShareTokenData,
  RouteStation,
  RouteWeatherSummary
} from '@railpulse/types';
import { LiveJourneyMap } from '@/components/map/LiveJourneyMap';
import { CurrentStationCard } from '@/components/train/CurrentStationCard';
import { NextStationCard } from '@/components/train/NextStationCard';
import { JourneyProgressCard } from '@/components/train/JourneyProgressCard';
import { WeatherStrip } from '@/components/weather/WeatherStrip';
import { SkeletonCard, SkeletonMapCard } from '@/components/ui/SkeletonCard';
import { useToast } from '@/stores/useToast';

export default function SharedJourneyPage() {
  const params = useParams();
  const token = params?.token as string;
  const { success: toastSuccess, error: toastError } = useToast();

  const [shareData, setShareData] = useState<{ share: ShareTokenData; liveStatus: LiveJourneyStatus } | null>(null);
  const [routeStations, setRouteStations] = useState<RouteStation[]>([]);
  const [geoJson, setGeoJson] = useState<any>(null);
  const [weather, setWeather] = useState<RouteWeatherSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());
  const [secondsUntilRefresh, setSecondsUntilRefresh] = useState(45);

  const fetchJourney = useCallback(async (isInitial = false) => {
    if (!token) return;
    if (isInitial) setLoading(true);
    else setRefreshing(true);

    try {
      const data = await api.getSharedJourney(token);
      setShareData(data);
      setLastRefreshedAt(new Date());
      setSecondsUntilRefresh(45);

      // Fetch route stations & geometry if not yet loaded
      if (data.share.trainNumber) {
        api.getRoute(data.share.trainNumber)
          .then((r) => {
            setRouteStations(r.stations || []);
            setGeoJson(r.geoJson || null);
          })
          .catch(() => {
            // Non-blocking fallback to timeline stations
            if (data.liveStatus?.timeline) {
              const fallbackStations: RouteStation[] = data.liveStatus.timeline.map((st) => ({
                stationId: st.stationId,
                code: st.code,
                name: st.name,
                latitude: data.liveStatus.position.latitude,
                longitude: data.liveStatus.position.longitude,
                stopSequence: st.sequence,
                distanceFromOriginKm: st.distanceFromOriginKm,
                scheduledArrival: st.scheduledArrival,
                scheduledDeparture: st.scheduledDeparture,
                dayNumber: 1,
                platform: st.platform
              }));
              setRouteStations(fallbackStations);
            }
          });

        // Fetch weather snapshot
        if (data.liveStatus?.journeyId) {
          api.getWeather(data.liveStatus.journeyId)
            .then((w) => setWeather(w))
            .catch(() => {
              // Weather is secondary, don't fail page
            });
        }
      }
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Share link is invalid or has expired.');
    } finally {
      if (isInitial) setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  // Initial load
  useEffect(() => {
    fetchJourney(true);
  }, [fetchJourney]);

  // 45-second auto refresh interval
  useEffect(() => {
    if (!token || error) return;

    const tickInterval = setInterval(() => {
      setSecondsUntilRefresh((prev) => {
        if (prev <= 1) {
          fetchJourney(false);
          return 45;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(tickInterval);
  }, [token, error, fetchJourney]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toastSuccess('Shared journey link copied to clipboard!');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <header className="border-b border-slate-200 bg-white/80 backdrop-blur-md px-4 py-3 sticky top-0 z-30">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-rail-blue text-white flex items-center justify-center">
                <Train className="w-4 h-4" />
              </div>
              <span className="font-bold text-base text-slate-900">RailPulse</span>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm animate-pulse space-y-4">
            <div className="h-6 w-32 bg-slate-200 rounded-md" />
            <div className="h-8 w-64 bg-slate-200 rounded-md" />
            <div className="h-4 w-48 bg-slate-100 rounded-md" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7">
              <SkeletonMapCard />
            </div>
            <div className="lg:col-span-5 space-y-4">
              <SkeletonCard rows={3} />
              <SkeletonCard rows={3} />
              <SkeletonCard rows={3} />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (error || !shareData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[#F8FAFC]">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm max-w-md w-full text-center">
          <div className="w-14 h-14 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7 text-amber-600" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Journey Link Expired or Invalid</h2>
          <p className="text-xs text-slate-500 mt-2 mb-6 leading-relaxed">
            {error || 'This shared journey tracking link is either expired (after 24 hours) or the train has concluded its schedule.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-3 justify-center">
            <button
              type="button"
              onClick={() => fetchJourney(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry</span>
            </button>
            <Link
              href="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-rail-blue text-white text-xs font-semibold hover:bg-rail-blue-dark transition-colors shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Search on RailPulse</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const { share, liveStatus } = shareData;
  const isDelayed = liveStatus.delayMinutes > 0;

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-16">
      {/* Top Navbar */}
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md px-4 py-3 sticky top-0 z-30 shadow-xs">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-xl bg-rail-blue text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Train className="w-4 h-4" />
            </div>
            <div>
              <span className="font-extrabold text-base text-slate-900 tracking-tight">RailPulse</span>
              <span className="hidden sm:inline-block ml-2 text-[11px] font-semibold text-slate-400">Live Journey</span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            {/* Auto-refresh timer badge */}
            <button
              type="button"
              onClick={() => fetchJourney(false)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-600 font-medium transition-colors shadow-2xs"
              title="Click to refresh telemetry"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${refreshing ? 'animate-spin text-rail-blue' : ''}`} />
              <span className="hidden sm:inline">{refreshing ? 'Refreshing...' : `Auto-refresh in ${secondsUntilRefresh}s`}</span>
            </button>

            {/* Share link button */}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs text-slate-700 font-semibold transition-colors"
              title="Copy share link"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Share</span>
            </button>

            {/* App CTA */}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rail-blue text-white text-xs font-bold hover:bg-rail-blue-dark transition-colors shadow-2xs"
            >
              <span>Track Trains</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-6xl mx-auto px-4 pt-6 space-y-6">
        {/* Train Header Banner */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-7 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-rail-blue text-white tracking-wide">
                  {share.trainNumber}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  LIVE TELEMETRY
                </span>
                {liveStatus.position.speedKmph !== undefined && liveStatus.position.speedKmph > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-rail-blue border border-blue-100">
                    {liveStatus.position.speedKmph} km/h
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                {share.trainName}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 flex items-center gap-2">
                <span className="font-semibold text-slate-700">{share.origin}</span>
                <span className="text-slate-300">→</span>
                <span className="font-semibold text-slate-700">{share.destination}</span>
              </p>
            </div>

            <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
              <span className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wide border ${
                isDelayed
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {isDelayed ? `+${liveStatus.delayMinutes} MIN DELAY` : 'RUNNING ON TIME'}
              </span>
              <span className="text-[11px] text-slate-400">
                Updated {lastRefreshedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 mb-2">
              <span className="text-rail-blue">{Math.round(liveStatus.progressPercent)}% COMPLETED</span>
              <span className="text-slate-500">{liveStatus.distance.remainingKm} km remaining of {liveStatus.distance.totalKm} km</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-rail-blue h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.min(100, Math.max(0, liveStatus.progressPercent))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Live Map & Quick Telemetry Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-[420px] lg:h-[540px]">
            <LiveJourneyMap
              routeStations={routeStations}
              liveStatus={liveStatus}
              geoJson={geoJson}
            />
          </div>

          <div className="lg:col-span-5 flex flex-col gap-4">
            <JourneyProgressCard liveStatus={liveStatus} />
            {liveStatus.currentStation && (
              <CurrentStationCard
                currentStation={liveStatus.currentStation}
                delayMinutes={liveStatus.delayMinutes}
              />
            )}
            {liveStatus.nextStation && (
              <NextStationCard
                nextStation={liveStatus.nextStation}
                currentKm={liveStatus.distance.coveredKm}
              />
            )}
          </div>
        </div>

        {/* Route Weather Snapshot */}
        {weather && (
          <div>
            <WeatherStrip weather={weather} onRetry={() => fetchJourney(false)} />
          </div>
        )}

        {/* Full Station Timeline */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-black text-slate-900 text-base md:text-lg">Full Station Route Timeline</h3>
              <p className="text-xs text-slate-400 mt-0.5">Live station-by-station arrival and departure schedules</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600">
              {liveStatus.timeline.length} Stops
            </span>
          </div>

          {liveStatus.timeline.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">Timeline data is not available for this train.</p>
          ) : (
            <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {liveStatus.timeline.map((st) => {
                const isCurrent = st.code === liveStatus.currentStation?.code;
                const isPassed = st.status === 'DEPARTED';
                const isNext = st.code === liveStatus.nextStation?.code;

                return (
                  <div
                    key={`${st.stationId}-${st.sequence}`}
                    className={`relative flex items-start justify-between gap-4 p-2.5 rounded-xl transition-colors ${
                      isCurrent ? 'bg-amber-50/70 border border-amber-200/80' : isNext ? 'bg-blue-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`absolute -left-6 top-3 w-3.5 h-3.5 rounded-full border-2 bg-white ${
                        isCurrent
                          ? 'border-amber-500 bg-amber-500 ring-4 ring-amber-100'
                          : isNext
                          ? 'border-rail-blue bg-rail-blue ring-4 ring-blue-100'
                          : isPassed
                          ? 'border-emerald-500 bg-emerald-500'
                          : 'border-slate-300'
                      }`}
                      aria-hidden="true"
                    />

                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{st.name}</span>
                        <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                          {st.code}
                        </span>
                        {isCurrent && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-white tracking-wide">
                            CURRENT STOP
                          </span>
                        )}
                        {isNext && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rail-blue text-white tracking-wide">
                            NEXT STOP
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                        <span>{st.distanceFromOriginKm} km</span>
                        {st.platform && <span>Platform {st.platform}</span>}
                      </div>
                    </div>

                    <div className="text-right text-xs shrink-0">
                      <div className="font-extrabold text-slate-800">
                        {st.actualArrival || st.estimatedArrival || st.scheduledArrival || st.scheduledDeparture || '--:--'}
                      </div>
                      {st.delayMinutes > 0 ? (
                        <span className="text-[11px] font-bold text-amber-600">+{st.delayMinutes}m delay</span>
                      ) : (
                        <span className="text-[11px] font-medium text-emerald-600">On time</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RailPulse CTA Banner */}
        <div className="bg-gradient-to-r from-slate-900 via-rail-blue-dark to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-floating flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2 text-rail-blue-light text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Real-Time Rail Intelligence</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight">
              Track Any Indian Railway Train on RailPulse
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-lg">
              Explore interactive satellite maps, elevation gradient charts, weather forecasts, and historical delay analytics.
            </p>
          </div>

          <Link
            href="/"
            className="shrink-0 px-6 py-3 rounded-2xl bg-white text-slate-900 hover:bg-slate-100 font-extrabold text-xs sm:text-sm transition-all shadow-md hover:scale-105 active:scale-95"
          >
            Open RailPulse App →
          </Link>
        </div>

        {/* Security & Verification Footer */}
        <div className="bg-white/60 rounded-2xl p-4 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Public live telemetry verified. Generated by RailPulse Platform.</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Expires in 24h &bull; &copy; 2026 RailPulse
          </span>
        </div>
      </main>
    </div>
  );
}

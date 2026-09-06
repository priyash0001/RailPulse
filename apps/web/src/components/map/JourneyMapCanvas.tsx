'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Polyline, Marker, Popup, useMap, ZoomControl } from 'react-leaflet';
import L from 'leaflet';
import { RouteStation, LiveJourneyStatus, GeographicLandmark } from '@railpulse/types';
import { useMapStore } from '@/stores/useMapStore';
import { env } from '@/config/env';
import { Layers, Navigation2, Zap, Maximize2, Minimize2, Satellite } from 'lucide-react';

interface MapProps {
  routeStations: RouteStation[];
  liveStatus: LiveJourneyStatus;
  landmarks?: GeographicLandmark[];
  routeLine?: [number, number][];
}

type LayerType = 'standard' | 'satellite';

interface TileConfig {
  url: string;
  attribution: string;
}

function getTileConfig(layer: LayerType, mapTilerKey?: string): TileConfig {
  // Phase 2.3: Use OpenStreetMap as primary provider (free, no API key required)
  if (layer === 'satellite') {
    // Fallback satellite view using Esri (free)
    return {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri &mdash; Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP &copy; OpenStreetMap contributors'
    };
  }
  // standard - Use OpenStreetMap directly (free)
  return {
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors'
  };
}

function CameraController({ center, follow }: { center: [number, number]; follow: boolean }) {
  const map = useMap();
  useEffect(() => {
    if (follow && center) {
      // Phase 2.3: 500-1200ms ease for smooth camera tracking
      map.panTo(center, { animate: true, duration: 0.8 });
    }
  }, [center, follow, map]);
  return null;
}

function RecenterButton({ center, map, onClick }: { center: [number, number]; map: ReturnType<typeof useMap> | null; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={() => {
        map?.flyTo(center, 10, { animate: true, duration: 1.2 });
        onClick();
      }}
      className="p-2.5 rounded-xl shadow-md border border-slate-200 bg-white text-slate-700 hover:bg-rail-blue-light min-h-11 min-w-11 flex items-center justify-center"
      title="Recenter on train"
      aria-label="Recenter map on train position"
    >
      <Navigation2 className="w-4 h-4 text-rail-blue" />
    </button>
  );
}

export default function JourneyMapCanvas({ routeStations, liveStatus, landmarks = [], routeLine = [] }: MapProps) {
  const { followTrain, setFollowTrain, showStations, toggleStations, showLandmarks } = useMapStore();
  const [activeLayer, setActiveLayer] = useState<LayerType>('standard');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mapRef, setMapRef] = useState<ReturnType<typeof useMap> | null>(null);
  const [showRecenter, setShowRecenter] = useState(false);
  const [progressiveLoadStep, setProgressiveLoadStep] = useState(0);

  const trainPosition: [number, number] = [
    liveStatus.position?.latitude || routeStations[0]?.latitude || 22.5,
    liveStatus.position?.longitude || routeStations[0]?.longitude || 79
  ];

  const heading = liveStatus.position?.headingDegrees || 0;

  // Phase 2.3: Progressive loading
  useEffect(() => {
    const steps = [
      () => setProgressiveLoadStep(1), // Base map loaded
      () => setProgressiveLoadStep(2), // Route loaded
      () => setProgressiveLoadStep(3), // Stations loaded
      () => setProgressiveLoadStep(4), // Train loaded
      () => setProgressiveLoadStep(5)  // Context loaded
    ];

    let currentStep = 0;
    const loadNext = () => {
      if (currentStep < steps.length) {
        steps[currentStep]();
        currentStep++;
        setTimeout(loadNext, 200); // 200ms between each step
      }
    };

    loadNext();
  }, []);

  // Phase 2.3: Detect manual pan to disable follow mode
  useEffect(() => {
    if (!mapRef) return;

    const handleMoveStart = () => {
      if (followTrain) {
        setShowRecenter(true);
      }
    };

    const handleMoveEnd = () => {
      if (followTrain) {
        setFollowTrain(false);
      }
    };

    mapRef.on('movestart', handleMoveStart);
    mapRef.on('moveend', handleMoveEnd);

    return () => {
      mapRef.off('movestart', handleMoveStart);
      mapRef.off('moveend', handleMoveEnd);
    };
  }, [mapRef, followTrain, setFollowTrain]);

  const handleRecenter = () => {
    if (mapRef) {
      mapRef.flyTo(trainPosition, 10, { animate: true, duration: 1.2 });
      setFollowTrain(true);
      setShowRecenter(false);
    }
  };

  const { completedPath, remainingPath } = useMemo(() => {
    const line = routeLine.length > 1
      ? routeLine
      : routeStations.filter((s) => s.latitude && s.longitude).map((s) => [s.latitude, s.longitude] as [number, number]);

    if (!line.length) {
      return { completedPath: [] as [number, number][], remainingPath: [] as [number, number][] };
    }

    let split = line.length;
    let best = Number.POSITIVE_INFINITY;
    line.forEach((point, index) => {
      const d = Math.hypot(point[0] - trainPosition[0], point[1] - trainPosition[1]);
      if (d < best) {
        best = d;
        split = index;
      }
    });

    const completed = [...line.slice(0, split + 1), trainPosition];
    const remaining = [trainPosition, ...line.slice(split + 1)];
    return { completedPath: completed, remainingPath: remaining };
  }, [routeLine, routeStations, trainPosition]);

  const trainIcon = useMemo(() => L.divIcon({
    className: 'custom-train-marker',
    html: `
      <div class="relative flex items-center justify-center" style="transform: rotate(${heading}deg)">
        <div class="w-9 h-9 rounded-full bg-[#1A6FDB] text-white flex items-center justify-center shadow-lg border-2 border-white ${liveStatus.isStale ? '' : 'train-pulse-dot'}">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 5v14M5 12l7-7 7 7"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18]
  }), [liveStatus.isStale, heading]);

  const stationIcon = useCallback((isNext: boolean, isCurrent: boolean) => L.divIcon({
    className: 'custom-station-marker',
    html: `<div class="w-3.5 h-3.5 rounded-full border-2 ${
      isCurrent ? 'bg-amber-500 border-white ring-2 ring-amber-400' :
      isNext ? 'bg-[#1A6FDB] border-white ring-2 ring-[#1A6FDB]' :
      'bg-slate-700 border-white'
    } shadow-md"></div>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7]
  }), []);

  const tile = getTileConfig(activeLayer, env.mapTilerApiKey || undefined);

  const toggleFullscreen = () => setIsFullscreen((f) => !f);

  return (
    <div className={`relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-50 ${
      isFullscreen ? 'map-fullscreen-overlay' : 'h-full min-h-[480px]'
    }`} role="region" aria-label="Live train journey map showing route and current position">
      {/* Phase 2.3: Progressive loading indicator */}
      {progressiveLoadStep < 5 && (
        <div className="absolute top-4 left-4 z-30 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 text-xs font-medium text-slate-600 shadow-md">
          Loading map features... {progressiveLoadStep}/5
        </div>
      )}
      
      <MapContainer
        center={trainPosition}
        zoom={8}
        scrollWheelZoom={true}
        className="w-full h-full z-10"
        zoomControl={false}
        ref={(map: ReturnType<typeof useMap>) => { if (map) setMapRef(map); }}
        aria-label="Interactive map showing train route and live position"
      >
        <TileLayer attribution={tile.attribution} url={tile.url} />
        <ZoomControl position="bottomright" />
        {/* Phase 2.3: Smooth camera tracking with configurable ease */}
        <CameraController center={trainPosition} follow={followTrain} />

        {completedPath.length > 1 && (
          <Polyline positions={completedPath} pathOptions={{ color: '#1A6FDB', weight: 5, opacity: 0.95 }} />
        )}
        {remainingPath.length > 1 && (
          <Polyline positions={remainingPath} pathOptions={{ color: '#94A3B8', weight: 3.5, dashArray: '6, 8', opacity: 0.75 }} />
        )}

        <Marker position={trainPosition} icon={trainIcon}>
          <Popup closeButton={false} className="clean-popup">
            <div className="p-2 text-left min-w-[180px]">
              <span className="font-bold text-xs text-slate-900">{liveStatus.trainNumber} {liveStatus.trainName}</span>
              <div className="flex flex-col gap-0.5 mt-1.5 text-[11px] text-slate-500">
                <span>Speed: <strong className="text-slate-800">{liveStatus.position.speedKmph || 0} km/h</strong></span>
                <span>Delay: <strong className={liveStatus.delayMinutes > 0 ? 'text-amber-600' : 'text-emerald-600'}>
                  {liveStatus.delayMinutes > 0 ? `+${liveStatus.delayMinutes} min` : 'On time'}
                </strong></span>
                {liveStatus.isStale && (
                  <span className="text-amber-500 font-medium">⚠ Last known position</span>
                )}
              </div>
            </div>
          </Popup>
        </Marker>

        {showStations && routeStations.map((station, index) => {
          if (
            !Number.isFinite(station.latitude) ||
            !Number.isFinite(station.longitude) ||
            station.latitude < -90 || station.latitude > 90 ||
            station.longitude < -180 || station.longitude > 180
          ) return null;
          const isCurrent = station.code === liveStatus.currentStation?.code;
          const isNext = station.code === liveStatus.nextStation?.code;
          return (
            <Marker key={`${station.stationId}-${station.stopSequence}-${index}`} position={[station.latitude, station.longitude]} icon={stationIcon(isNext, isCurrent)}>
              <Popup closeButton={false}>
                <div className="p-1.5 text-left min-w-[140px]">
                  <span className={`font-bold text-xs ${isCurrent ? 'text-amber-700' : isNext ? 'text-rail-blue' : 'text-slate-900'}`}>
                    {station.name}
                  </span>
                  <p className="text-[10px] text-slate-500 mt-0.5">{station.code} · {station.distanceFromOriginKm} km</p>
                  {(isCurrent || isNext) && (
                    <p className="text-[10px] font-semibold mt-1">
                      {isCurrent ? '📍 Current station' : '🔜 Next stop'}
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {showLandmarks && landmarks.map((lm) => (
          <Marker
            key={lm.id}
            position={[lm.latitude, lm.longitude]}
            icon={L.divIcon({
              className: 'custom-landmark-marker',
              html: '<div class="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-bold border border-white shadow">★</div>',
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            })}
          >
            <Popup closeButton={false}>
              <div className="p-1.5 max-w-[180px] text-left">
                <span className="text-[10px] font-bold uppercase text-emerald-600">{lm.subType}</span>
                <h5 className="font-semibold text-xs mt-0.5">{lm.name}</h5>
                {lm.description && (
                  <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{lm.description}</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* ── Map Control Panel ── */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-2">
        {/* Phase 2.3: Recenter button (shows when user manually pans away) */}
        {showRecenter && (
          <RecenterButton center={trainPosition} map={mapRef} onClick={handleRecenter} />
        )}

        {/* Fullscreen toggle */}
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-2.5 rounded-xl shadow-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 min-h-11 min-w-11 flex items-center justify-center"
          title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen map'}
          aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>

        {/* Follow Train toggle */}
        <button
          type="button"
          onClick={() => setFollowTrain(!followTrain)}
          className={`p-2.5 rounded-xl shadow-lg border min-h-11 flex items-center gap-1.5 text-xs font-semibold ${
            followTrain ? 'bg-rail-blue text-white border-rail-blue' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title={followTrain ? 'Following train (click to disable)' : 'Follow train'}
        >
          <Navigation2 className="w-4 h-4" />
          <span className="hidden sm:inline">{followTrain ? 'Following' : 'Follow'}</span>
        </button>

        {/* Layer toggle: standard / satellite */}
        <button
          type="button"
          onClick={() => setActiveLayer((l) => l === 'standard' ? 'satellite' : 'standard')}
          className={`p-2.5 rounded-xl shadow-md border min-h-11 min-w-11 flex items-center justify-center gap-1 text-xs font-semibold ${
            activeLayer === 'satellite' ? 'bg-slate-800 text-white border-slate-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
          title={activeLayer === 'satellite' ? 'Switch to map view' : 'Switch to satellite view'}
        >
          {activeLayer === 'satellite' ? <Layers className="w-4 h-4" /> : <Satellite className="w-4 h-4" />}
          <span className="hidden sm:inline">{activeLayer === 'satellite' ? 'Map' : 'Sat'}</span>
        </button>

        {/* Stations toggle */}
        <button
          type="button"
          onClick={toggleStations}
          className={`p-2.5 rounded-xl shadow-md border min-h-11 min-w-11 ${showStations ? 'bg-white text-slate-900' : 'bg-slate-100 text-slate-400'}`}
          title={showStations ? 'Hide stations' : 'Show stations'}
        >
          <Layers className="w-4 h-4" />
        </button>
      </div>

      {/* ── Bottom HUD ── */}
      <div className="absolute bottom-10 left-3 right-3 z-20 glass-panel rounded-xl px-3 py-2 flex items-center justify-between text-[11px] text-slate-600 font-medium">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-1.5 rounded-full bg-rail-blue" />
            <span>Covered ({liveStatus.distance.coveredKm} km)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-1 border-t-2 border-dashed border-slate-400" />
            <span>Remaining ({liveStatus.distance.remainingKm} km)</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-slate-500">
            <Zap className="w-3 h-3 text-amber-500 fill-amber-500" />
            <span>{liveStatus.position.speedKmph || 0} km/h</span>
          </div>
          {liveStatus.isStale && (
            <span className="text-amber-500 font-semibold">⚠ Stale</span>
          )}
        </div>
      </div>
    </div>
  );
}

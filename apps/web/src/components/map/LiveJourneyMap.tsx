'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import { RouteStation, LiveJourneyStatus, GeographicLandmark } from '@railpulse/types';

const JourneyMapCanvas = dynamic(() => import('./JourneyMapCanvas'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[420px] bg-slate-100 flex items-center justify-center text-slate-400 text-sm">
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-rail-blue border-t-transparent rounded-full animate-spin" />
        <span>Loading route map...</span>
      </div>
    </div>
  )
});

interface MapProps {
  routeStations: RouteStation[];
  liveStatus: LiveJourneyStatus;
  landmarks?: GeographicLandmark[];
  geoJson?: any;
}

function lineFromGeoJson(geoJson: any): [number, number][] {
  const geometry = geoJson?.features?.[0]?.geometry || geoJson?.geometry;
  const coords: number[][] = geometry?.coordinates || [];
  return coords
    .filter((c) => Array.isArray(c) && c.length >= 2)
    .map((c) => [c[1], c[0]] as [number, number]);
}

export const LiveJourneyMap: React.FC<MapProps> = ({ routeStations, liveStatus, landmarks = [], geoJson }) => {
  return (
    <JourneyMapCanvas
      routeStations={routeStations}
      liveStatus={liveStatus}
      landmarks={landmarks}
      routeLine={lineFromGeoJson(geoJson)}
    />
  );
};

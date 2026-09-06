import { config } from '../config.ts';
import type { ElevationPoint, ElevationProfile } from '@railpulse/types';

interface Sample {
  lat: number;
  lng: number;
  distanceKm: number;
  stationCode?: string;
  stationName?: string;
}

async function elevationsFromOpenMeteo(samples: Sample[]): Promise<number[] | null> {
  const latitudes = samples.map((s) => s.lat).join(',');
  const longitudes = samples.map((s) => s.lng).join(',');
  const res = await fetch(
    `https://api.open-meteo.com/v1/elevation?latitude=${latitudes}&longitude=${longitudes}`
  );
  if (!res.ok) return null;
  const body = await res.json() as { elevation?: number[] };
  return Array.isArray(body.elevation) ? body.elevation : null;
}

/**
 * OpenTopography Global DEM is raster-oriented. We probe a tiny SRTM cell when a key
 * is present, then fill the remaining profile from Open-Meteo SRTM (same dataset family).
 */
async function probeOpenTopography(sample: Sample): Promise<number | null> {
  if (!config.openTopographyApiKey) return null;
  const south = sample.lat - 0.002;
  const north = sample.lat + 0.002;
  const west = sample.lng - 0.002;
  const east = sample.lng + 0.002;
  const url =
    `https://portal.opentopography.org/API/globaldem?demtype=SRTMGL3` +
    `&south=${south}&north=${north}&west=${west}&east=${east}` +
    `&outputFormat=AAIGrid&API_Key=${encodeURIComponent(config.openTopographyApiKey)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const text = await res.text();
    const nodataMatch = text.match(/NODATA_value\s+(-?\d+)/i);
    const nodata = nodataMatch ? Number(nodataMatch[1]) : -9999;
    const rows = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line && !/^[A-Za-z]/.test(line));
    const values = rows.flatMap((line) => line.split(/\s+/).map(Number)).filter((n) => Number.isFinite(n) && n !== nodata);
    if (!values.length) return null;
    return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  } catch {
    return null;
  }
}

export async function buildElevationProfile(samples: Sample[]): Promise<ElevationProfile | null> {
  if (samples.length < 2) return null;

  const trimmed = samples.slice(0, 40);
  let elevations = await elevationsFromOpenMeteo(trimmed);

  if (!elevations || elevations.length !== trimmed.length) {
    const probe = await probeOpenTopography(trimmed[Math.floor(trimmed.length / 2)]);
    if (probe === null) return null;
    elevations = trimmed.map(() => probe);
  } else if (config.openTopographyApiKey) {
    const probe = await probeOpenTopography(trimmed[Math.floor(trimmed.length / 2)]);
    if (probe !== null) {
      const mid = Math.floor(trimmed.length / 2);
      elevations[mid] = probe;
    }
  }

  const points: ElevationPoint[] = trimmed.map((sample, index) => ({
    distanceKm: Math.round(sample.distanceKm * 10) / 10,
    elevationM: Math.round(elevations![index] ?? 0),
    stationCode: sample.stationCode,
    stationName: sample.stationName
  }));

  const highest = points.reduce((max, p) => (p.elevationM > max.elevationM ? p : max), points[0]);
  const lowest = points.reduce((min, p) => (p.elevationM < min.elevationM ? p : min), points[0]);
  const average = points.reduce((sum, p) => sum + p.elevationM, 0) / points.length;

  return {
    highestElevationM: highest.elevationM,
    highestPointLocation: highest.stationName || `${highest.distanceKm} km from origin`,
    lowestElevationM: lowest.elevationM,
    averageElevationM: Math.round(average),
    points
  };
}

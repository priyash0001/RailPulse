import { config } from '../config.ts';
import { ApiError } from '../errors.ts';

const RAILRADAR_API_BASE = 'https://api.railradar.in/v1';

function authHeaders(): Record<string, string> {
  const key = config.railwayApiKey;
  if (!key) {
    throw new ApiError(503, 'PROVIDER_UNAVAILABLE', 'RailwayAPI.com key is not configured.');
  }
  return {
    Accept: 'application/json',
    Authorization: `Bearer ${key}`
  };
}

async function railwayApi<T>(path: string): Promise<T> {
  const key = config.railwayApiKey;
  const url = new URL(`${RAILRADAR_API_BASE}${path}`);
  
  const res = await fetch(url, {
    headers: authHeaders()
  });

  const body = await res.json().catch(() => ({})) as any;

  if (!res.ok) {
    throw new ApiError(
      res.status || 502,
      'UPSTREAM_ERROR',
      body.error?.message || body.message || `RailRadar request failed (${res.status}).`
    );
  }

  if (body.success === false) {
    throw new ApiError(
      502,
      'UPSTREAM_ERROR',
      body.error?.message || body.message || 'RailRadar returned an error response.'
    );
  }

  return (body.data ?? body) as T;
}

export interface RailwaySearchHit {
  train_number: string;
  train_name: string;
  from_station?: {
    code: string;
    name: string;
  };
  to_station?: {
    code: string;
    name: string;
  };
  train_type?: string;
}

export interface RailwayStationHit {
  code: string;
  name: string;
  city?: string;
  lat?: number;
  lng?: number;
}

export async function searchTrains(query: string, limit = 10): Promise<RailwaySearchHit[]> {
  const data = await railwayApi<Array<RailwaySearchHit & {
    number?: string;
    name?: string;
    source?: string;
    sourceName?: string;
    destination?: string;
    dest?: string;
    destName?: string;
    type?: string;
  }>>(
    `/lookup/search/trains?q=${encodeURIComponent(query)}&limit=${limit}`
  );
  return (data || []).map((train) => ({
    train_number: train.train_number || train.number || '',
    train_name: train.train_name || train.name || '',
    from_station: train.from_station || (train.source ? { code: train.source, name: train.sourceName || train.source } : undefined),
    to_station: train.to_station || (train.destination || train.dest ? { code: train.destination || train.dest || '', name: train.destName || train.destination || train.dest || '' } : undefined),
    train_type: train.train_type || train.type
  }));
}

export async function searchStations(query: string, limit = 5): Promise<RailwayStationHit[]> {
  try {
    const data = await railwayApi<RailwayStationHit[]>(
      `/lookup/search/stations?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return data || [];
  } catch {
    return [];
  }
}

export async function getTrainSchedule(number: string): Promise<any> {
  return railwayApi(`/trains/${encodeURIComponent(number)}`);
}

export async function getLiveTrain(number: string): Promise<any> {
  return railwayApi(`/trains/${encodeURIComponent(number)}/live`);
}

export async function getTrainRouteGeometry(number: string): Promise<any> {
  return railwayApi(`/trains/${encodeURIComponent(number)}/route?format=geojson&stops=true`);
}

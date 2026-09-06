import {
  Train,
  LiveJourneyStatus,
  RouteStation,
  JourneyAnalytics,
  RouteWeatherSummary,
  GeographicLandmark,
  ShareTokenData,
  ApiResponse
} from '@railpulse/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, options);
  let json: ApiResponse<T> | null = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `API error ${res.status}: ${res.statusText}`);
  }
  if (!json) {
    throw new Error('Empty response from RailPulse API.');
  }
  return json.data;
}

export const api = {
  async searchTrains(query: string): Promise<Train[]> {
    const data = await fetchJson<{ results: Train[] }>(`/api/v1/trains/search?q=${encodeURIComponent(query)}`);
    return data.results || [];
  },

  async getTrain(trainId: string): Promise<Train> {
    return fetchJson<Train>(`/api/v1/trains/${encodeURIComponent(trainId)}`);
  },

  async getLiveStatus(trainId: string): Promise<LiveJourneyStatus> {
    return fetchJson<LiveJourneyStatus>(`/api/v1/trains/${encodeURIComponent(trainId)}/live`);
  },

  async getRoute(trainId: string): Promise<{ trainId: string; stations: RouteStation[]; geoJson: any }> {
    return fetchJson<{ trainId: string; stations: RouteStation[]; geoJson: any }>(
      `/api/v1/trains/${encodeURIComponent(trainId)}/route`
    );
  },

  async getAnalytics(journeyId: string): Promise<JourneyAnalytics> {
    return fetchJson<JourneyAnalytics>(`/api/v1/journeys/${encodeURIComponent(journeyId)}/analytics`);
  },

  async getWeather(journeyId: string): Promise<RouteWeatherSummary> {
    return fetchJson<RouteWeatherSummary>(`/api/v1/journeys/${encodeURIComponent(journeyId)}/weather`);
  },

  async getGeographicContext(journeyId: string, category: string = 'ALL'): Promise<{ total: number; landmarks: GeographicLandmark[] }> {
    return fetchJson<{ total: number; landmarks: GeographicLandmark[] }>(
      `/api/v1/journeys/${encodeURIComponent(journeyId)}/context?category=${encodeURIComponent(category)}`
    );
  },

  async createShare(payload: {
    journeyId?: string;
    trainId: string;
    trainNumber: string;
    trainName: string;
    origin: string;
    destination: string;
  }): Promise<{ token: string; expiresAt: string; shareUrl: string }> {
    return fetchJson<{ token: string; expiresAt: string; shareUrl: string }>('/api/v1/shares', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  },

  async getSharedJourney(token: string): Promise<{ share: ShareTokenData; liveStatus: LiveJourneyStatus }> {
    return fetchJson<{ share: ShareTokenData; liveStatus: LiveJourneyStatus }>(`/api/v1/shares/${encodeURIComponent(token)}`);
  },

  async searchStations(query: string, limit = 10): Promise<{ code: string; name: string; city?: string; lat?: number; lng?: number }[]> {
    if (!query.trim()) return [];
    const data = await fetchJson<{ results: { code: string; name: string; city?: string; lat?: number; lng?: number }[] }>(
      `/api/v1/stations/search?q=${encodeURIComponent(query)}&limit=${limit}`
    );
    return data.results || [];
  }
};

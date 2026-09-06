export type StationStatus = 
  | 'UPCOMING'
  | 'APPROACHING'
  | 'ARRIVED'
  | 'DEPARTED'
  | 'SKIPPED'
  | 'UNKNOWN';

export type JourneyRunningStatus =
  | 'ON_TIME'
  | 'DELAYED'
  | 'EARLY'
  | 'COMPLETED'
  | 'UNKNOWN';

export interface Station {
  id: string;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
  state?: string;
  elevationMeters?: number;
}

export interface Train {
  id: string;
  number: string;
  name: string;
  originStationId: string;
  destinationStationId: string;
  originStationName: string;
  destinationStationName: string;
  originStationCode: string;
  destinationStationCode: string;
  routeVersion: string;
  active: boolean;
  trainType?: string; // Rajdhani, Vande Bharat, Superfast, Mail/Express
  totalDistanceKm: number;
  scheduledDurationMinutes: number;
}

export interface RouteStation {
  stationId: string;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  stopSequence: number;
  distanceFromOriginKm: number;
  scheduledArrival?: string;
  scheduledDeparture?: string;
  dayNumber: number;
  platform?: string;
}

export interface LivePosition {
  latitude: number;
  longitude: number;
  timestamp: string;
  speedKmph?: number;
  headingDegrees?: number;
  confidence?: number;
  source: string;
  dataAgeSeconds: number;
}

export interface StationEvent {
  stationId: string;
  code: string;
  name: string;
  sequence: number;
  scheduledArrival?: string;
  scheduledDeparture?: string;
  actualArrival?: string;
  actualDeparture?: string;
  estimatedArrival?: string;
  estimatedDeparture?: string;
  delayMinutes: number;
  status: StationStatus;
  platform?: string;
  distanceFromOriginKm: number;
  elevationMeters?: number;
}

export interface LiveJourneyStatus {
  journeyId: string;
  trainId: string;
  trainNumber: string;
  trainName: string;
  serviceDate: string;
  status: JourneyRunningStatus;
  delayMinutes: number;
  delayTrend: 'INCREASING' | 'DECREASING' | 'STABLE';
  maxDelayMinutes: number;
  currentStation: StationEvent;
  nextStation: StationEvent;
  position: LivePosition;
  distance: {
    coveredKm: number;
    remainingKm: number;
    totalKm: number;
  };
  progressPercent: number;
  lastUpdatedAt: string;
  isStale: boolean;
  staleMessage?: string;
  timeline: StationEvent[];
}

export interface WeatherSnapshot {
  locationId: string;
  locationName: string;
  observedAt: string;
  temperatureC: number;
  humidityPercent: number;
  windKph: number;
  rainProbabilityPercent: number;
  condition: string;
  icon: string;
  feelsLikeC?: number;
}

export interface RouteWeatherSummary {
  currentStation: WeatherSnapshot;
  nextStation: WeatherSnapshot;
  destinationStation: WeatherSnapshot;
}

export interface GeographicLandmark {
  id: string;
  name: string;
  category: 'NATURE' | 'INFRASTRUCTURE' | 'ATTRACTIONS' | 'CITIES';
  subType: 'RIVER' | 'LAKE' | 'MOUNTAIN' | 'GHAT' | 'BRIDGE' | 'TUNNEL' | 'MONUMENT' | 'CITY' | 'DISTRICT';
  latitude: number;
  longitude: number;
  distanceFromTrackKm: number;
  atKmMarker: number;
  description: string;
  state: string;
}

export interface ElevationPoint {
  distanceKm: number;
  elevationM: number;
  stationCode?: string;
  stationName?: string;
}

export interface ElevationProfile {
  highestElevationM: number;
  highestPointLocation: string;
  lowestElevationM: number;
  averageElevationM: number;
  points: ElevationPoint[];
}

export interface JourneyAnalytics {
  journeyId: string;
  trainNumber: string;
  completionPercent: number;
  distanceCoveredKm: number;
  distanceRemainingKm: number;
  totalDistanceKm: number;
  currentDelayMinutes: number;
  maxDelayMinutes: number;
  averageSpeedKmph: number;
  topSpeedKmph: number;
  totalJourneyMinutes: number;
  elapsedMinutes: number;
  remainingMinutes: number;
  elevationProfile: ElevationProfile;
  delayHistory: {
    stationCode: string;
    stationName: string;
    delayMinutes: number;
    distanceKm: number;
  }[];
}

export interface ShareTokenData {
  token: string;
  journeyId: string;
  trainNumber: string;
  trainName: string;
  origin: string;
  destination: string;
  expiresAt: string;
  createdAt: string;
}

export interface ApiResponse<T> {
  data: T;
  meta: {
    requestId: string;
    timestamp: string;
    cached?: boolean;
    dataAge?: number;
  };
  error: {
    code: string;
    message: string;
  } | null;
}

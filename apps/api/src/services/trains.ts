import type {
  GeographicLandmark,
  JourneyAnalytics,
  JourneyRunningStatus,
  LiveJourneyStatus,
  LivePosition,
  RouteStation,
  RouteWeatherSummary,
  StationEvent,
  StationStatus,
  Train
} from '@railpulse/types';
import { cache } from '../cache.ts';
import { ApiError } from '../errors.ts';
import { toTrainNumber } from '../ids.ts';
import { ageSeconds, formatClock, todayIst } from '../time.ts';
import {
  getLiveTrain,
  getTrainRouteGeometry,
  getTrainSchedule,
  searchTrains,
  type RailwaySearchHit
} from '../providers/railradar.ts';
import { fetchWeather } from '../providers/openweather.ts';
import { buildElevationProfile } from '../providers/elevation.ts';
import { fetchRouteLandmarks } from '../providers/landmarks.ts';

function mapStationStatus(raw?: string | null): StationStatus {
  switch ((raw || '').toLowerCase()) {
    case 'departed':
    case 'left':
      return 'DEPARTED';
    case 'arrived':
    case 'at_station':
    case 'halted':
    case 'in':
      return 'ARRIVED';
    case 'approaching':
      return 'APPROACHING';
    case 'skipped':
    case 'skipped_station':
      return 'SKIPPED';
    case 'upcoming':
    case 'yet_to_arrive':
      return 'UPCOMING';
    default:
      return 'UNKNOWN';
  }
}

function mapJourneyStatus(raw?: string, delayMinutes = 0): JourneyRunningStatus {
  const status = (raw || '').toLowerCase();
  if (status.includes('complete') || status.includes('reached') || status.includes('arrived destination')) {
    return 'COMPLETED';
  }
  if (status.includes('cancel')) return 'UNKNOWN';
  if (delayMinutes > 0) return 'DELAYED';
  if (delayMinutes < 0) return 'EARLY';
  if (status.includes('run') || status.includes('on time') || status.includes('depart')) return 'ON_TIME';
  return 'UNKNOWN';
}

function toTrain(number: string, name: string, sourceCode: string, destCode: string, extra?: any): Train {
  return {
    id: number,
    number,
    name: name || `Train ${number}`,
    originStationId: sourceCode || '',
    destinationStationId: destCode || '',
    originStationName: extra?.originName || sourceCode || '',
    destinationStationName: extra?.destName || destCode || '',
    originStationCode: sourceCode || '',
    destinationStationCode: destCode || '',
    routeVersion: extra?.routeVersion || 'live',
    active: true,
    trainType: extra?.type || extra?.category || extra?.train_type,
    totalDistanceKm: Number(extra?.distance || extra?.totalDistanceKm || 0),
    scheduledDurationMinutes: Number(extra?.duration || extra?.scheduledDurationMinutes || 0)
  };
}

function extractCoords(stop: any): { lat?: number; lng?: number } {
  const lat = Number(stop?.lat ?? stop?.latitude ?? stop?.station?.lat ?? stop?.station?.latitude);
  const lng = Number(stop?.lng ?? stop?.longitude ?? stop?.lon ?? stop?.station?.lng ?? stop?.station?.longitude);
  return {
    lat: Number.isFinite(lat) ? lat : undefined,
    lng: Number.isFinite(lng) ? lng : undefined
  };
}

function toRouteStation(stop: any, index: number): RouteStation {
  const station = stop.station || {};
  const coords = extractCoords(stop);
  const code = stop.stationCode || stop.code || station.code || stop.station?.code || `ST${index + 1}`;
  const name = stop.stationName || stop.name || station.name || stop.station?.name || code;
  return {
    stationId: `sta_${code.toLowerCase()}`,
    code,
    name,
    latitude: coords.lat || 0,
    longitude: coords.lng || 0,
    stopSequence: Number(stop.sequence ?? stop.no ?? index + 1),
    distanceFromOriginKm: Number(stop.distance ?? stop.distanceFromOriginKm ?? stop.distance_km ?? 0),
    scheduledArrival: formatClock(stop.arrival ?? stop.scheduledArrival ?? stop.sch_arr),
    scheduledDeparture: formatClock(stop.departure ?? stop.scheduledDeparture ?? stop.sch_dep),
    dayNumber: Number(stop.arrivalDay ?? stop.departureDay ?? stop.day ?? 1),
    platform: stop.platform ? String(stop.platform) : undefined
  };
}

function toStationEvent(stop: any, index: number): StationEvent {
  const route = toRouteStation(stop, index);
  const delay = Number(stop.delayMinutes ?? stop.delayDeparture ?? stop.delayArrival ?? stop.act_arr_delay ?? stop.act_dep_delay ?? 0);
  return {
    stationId: route.stationId,
    code: route.code,
    name: route.name,
    sequence: route.stopSequence,
    scheduledArrival: formatClock(stop.scheduledArrival ?? stop.arrival ?? stop.sch_arr),
    scheduledDeparture: formatClock(stop.scheduledDeparture ?? stop.departure ?? stop.sch_dep),
    actualArrival: formatClock(stop.actualArrival ?? stop.act_arr),
    actualDeparture: formatClock(stop.actualDeparture ?? stop.act_dep),
    estimatedArrival: formatClock(stop.estimatedArrival ?? stop.expectedArrival ?? stop.est_arr),
    estimatedDeparture: formatClock(stop.estimatedDeparture ?? stop.expectedDeparture ?? stop.est_dep),
    delayMinutes: Number.isFinite(delay) ? delay : 0,
    status: mapStationStatus(stop.status ?? stop.status_railway),
    platform: route.platform,
    distanceFromOriginKm: route.distanceFromOriginKm
  };
}

function interpolatePosition(route: any[], currentLocation: any): { lat: number; lng: number } | null {
  if (!Array.isArray(route) || !route.length) return null;

  const explicitLat = Number(currentLocation?.lat ?? currentLocation?.latitude);
  const explicitLng = Number(currentLocation?.lng ?? currentLocation?.longitude);
  if (Number.isFinite(explicitLat) && Number.isFinite(explicitLng)) {
    return { lat: explicitLat, lng: explicitLng };
  }

  const seq = Number(currentLocation?.sequence);
  const code = currentLocation?.stationCode;
  const fromIndex = route.findIndex((s, i) =>
    Number(s.sequence ?? i + 1) === seq || s.stationCode === code || s.code === code
  );
  const from = route[fromIndex] || route[0];
  const to = route[fromIndex + 1] || from;
  const fromCoords = extractCoords(from);
  const toCoords = extractCoords(to);
  if (fromCoords.lat === undefined || fromCoords.lng === undefined) return null;
  if (toCoords.lat === undefined || toCoords.lng === undefined) {
    return { lat: fromCoords.lat, lng: fromCoords.lng };
  }
  const t = Math.min(1, Math.max(0, Number(currentLocation?.segmentProgress ?? 0)));
  return {
    lat: fromCoords.lat + (toCoords.lat - fromCoords.lat) * t,
    lng: fromCoords.lng + (toCoords.lng - fromCoords.lng) * t
  };
}

function geoJsonFromStations(trainId: string, stations: RouteStation[]) {
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { trainId },
        geometry: {
          type: 'LineString',
          coordinates: stations
            .filter((s) => s.latitude && s.longitude)
            .map((s) => [s.longitude, s.latitude])
        }
      }
    ]
  };
}

function sampleStations<T extends { latitude: number; longitude: number; distanceFromOriginKm: number }>(stations: T[], count = 12): T[] {
  if (stations.length <= count) return stations.filter((s) => s.latitude && s.longitude);
  const usable = stations.filter((s) => s.latitude && s.longitude);
  if (usable.length <= count) return usable;
  const step = (usable.length - 1) / (count - 1);
  return Array.from({ length: count }, (_, i) => usable[Math.round(i * step)]);
}

export async function searchIndianTrains(query: string): Promise<Train[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  if (q.length > 100) {
    throw new ApiError(400, 'INVALID_QUERY', 'Search query must be 100 characters or fewer.');
  }

  const cacheKey = `search:${q.toLowerCase()}`;
  const cached = cache.get<Train[]>(cacheKey);
  if (cached) return cached;

  const hits = await searchTrains(q, 10);
  const results = hits.map((hit: RailwaySearchHit) => {
    const source = hit.from_station?.code || '';
    const dest = hit.to_station?.code || '';
    return toTrain(String(hit.train_number), hit.train_name, source, dest, {
      type: hit.train_type,
      originName: hit.from_station?.name || source,
      destName: hit.to_station?.name || dest
    });
  });

  return cache.set(cacheKey, results, 10 * 60 * 1000);
}

export async function getTrainDetails(trainId: string): Promise<Train> {
  const number = toTrainNumber(trainId);
  const cacheKey = `train:${number}`;
  const cached = cache.get<Train>(cacheKey);
  if (cached) return cached;

  const payload = await getTrainSchedule(number);
  const train = payload.train || payload;
  const mapped = toTrain(
    String(train.train_number || train.number || number),
    train.train_name || train.name,
    train.from_station?.code || train.source?.code || train.source,
    train.to_station?.code || train.destination?.code || train.destination,
    {
      type: train.train_type || train.type || train.category,
      distance: train.distance,
      duration: train.duration,
      originName: train.from_station?.name || train.source?.name,
      destName: train.to_station?.name || train.destination?.name
    }
  );
  return cache.set(cacheKey, mapped, 6 * 60 * 60 * 1000);
}

export async function getRoute(trainId: string): Promise<{ trainId: string; stations: RouteStation[]; geoJson: any }> {
  const number = toTrainNumber(trainId);
  const cacheKey = `route:${number}`;
  const cached = cache.get<{ trainId: string; stations: RouteStation[]; geoJson: any }>(cacheKey);
  if (cached) return cached;

  let stations: RouteStation[] = [];
  let geoJson: any = null;

  try {
    const geometry = await getTrainRouteGeometry(number);
    const stops = geometry.stops || geometry.route || geometry.data?.route || [];
    stations = stops.map((stop: any, i: number) => toRouteStation(stop, i));
    if (geometry.geojson?.type === 'FeatureCollection') {
      geoJson = geometry.geojson;
    } else if (geometry.geojson) {
      geoJson = { type: 'FeatureCollection', features: [geometry.geojson] };
    }
  } catch {
    // Fall through to timetable coordinates
  }

  if (!stations.length) {
    const schedule = await getTrainSchedule(number);
    const route = schedule.route || schedule.data?.route || [];
    stations = route.filter((s: any) => s.isHalt !== false && s.halt !== false).map((stop: any, i: number) => toRouteStation(stop, i));
  }

  if (!geoJson) {
    geoJson = geoJsonFromStations(number, stations);
  }

  return cache.set(cacheKey, { trainId: number, stations, geoJson }, 12 * 60 * 60 * 1000);
}

export async function getLiveStatus(trainId: string): Promise<LiveJourneyStatus> {
  const number = toTrainNumber(trainId);
  const cacheKey = `live:${number}`;
  const cached = cache.get<LiveJourneyStatus>(cacheKey);
  if (cached) return cached;

  const train = await getTrainDetails(number);
  let live: any = null;
  let liveUnavailable = false;

  try {
    live = await getLiveTrain(number);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.code === 'NOT_FOUND')) {
      liveUnavailable = true;
    } else {
      throw err;
    }
  }

  // Handle RailwayAPI.com response format
  const routeStops: any[] = live?.route || live?.data?.route || [];
  const timeline = (routeStops.length ? routeStops : []).map((stop, i) => toStationEvent(stop, i));
  
  // RailwayAPI uses different field names for current/next stations
  const currentCode = live?.current_station?.code || live?.currentLocation?.stationCode || live?.previousHalt?.stationCode;
  const nextCode = live?.next_station?.code || live?.nextHalt?.stationCode;

  let currentStation = timeline.find((s) => s.code === currentCode) || timeline.find((s) => s.status === 'ARRIVED') || timeline[0];
  let nextStation = timeline.find((s) => s.code === nextCode) || timeline.find((s) => s.status === 'APPROACHING' || s.status === 'UPCOMING');

  if (!timeline.length) {
    const route = await getRoute(number);
    const fallbackTimeline = route.stations.map((st, i) => ({
      stationId: st.stationId,
      code: st.code,
      name: st.name,
      sequence: st.stopSequence,
      scheduledArrival: st.scheduledArrival,
      scheduledDeparture: st.scheduledDeparture,
      delayMinutes: 0,
      status: 'UNKNOWN' as StationStatus,
      platform: st.platform,
      distanceFromOriginKm: st.distanceFromOriginKm
    }));
    currentStation = fallbackTimeline[0];
    nextStation = fallbackTimeline[1] || fallbackTimeline[0];
    const position = {
      latitude: route.stations[0]?.latitude || 21.0,
      longitude: route.stations[0]?.longitude || 78.0,
      timestamp: new Date().toISOString(),
      confidence: 0,
      source: 'SCHEDULE',
      dataAgeSeconds: 0
    } satisfies LivePosition;

    const empty: LiveJourneyStatus = {
      journeyId: `jny_${number}_${todayIst()}`,
      trainId: number,
      trainNumber: train.number,
      trainName: train.name,
      serviceDate: todayIst(),
      status: 'UNKNOWN',
      delayMinutes: 0,
      delayTrend: 'STABLE',
      maxDelayMinutes: 0,
      currentStation,
      nextStation,
      position,
      distance: {
        coveredKm: 0,
        remainingKm: train.totalDistanceKm,
        totalKm: train.totalDistanceKm
      },
      progressPercent: 0,
      lastUpdatedAt: new Date().toISOString(),
      isStale: true,
      staleMessage: liveUnavailable ? 'Live status unavailable for this train right now.' : 'Live telemetry is not available.',
      timeline: fallbackTimeline
    };
    return cache.set(cacheKey, empty, 30 * 1000);
  }

  if (!currentStation) currentStation = timeline[0];
  if (!nextStation) nextStation = timeline[timeline.length - 1];

  let coords = interpolatePosition(routeStops, live?.currentLocation || live?.current_station);
  if (!coords?.lat && currentStation) {
    const match = routeStops.find((s: any) => s.stationCode === currentStation.code || s.code === currentStation.code);
    const extracted = extractCoords(match || {});
    coords = { lat: extracted.lat || 0, lng: extracted.lng || 0 };
  }
  if (!coords) coords = { lat: 0, lng: 0 };

  // RailwayAPI uses different delay field structure
  const delayMinutes = Number(live?.delay_minutes ?? live?.delayMinutes ?? currentStation.delayMinutes ?? 0);
  const lastUpdatedAt = live?.last_updated_at || live?.lastUpdatedAt || new Date().toISOString();
  const dataAge = ageSeconds(lastUpdatedAt);
  const totalKm = Number(
    live?.distance ?? live?.train?.distance ?? train.totalDistanceKm ??
    timeline[timeline.length - 1]?.distanceFromOriginKm ?? 0
  );
  const coveredKm = Number(
    live?.current_location?.distance_km ?? live?.currentLocation?.distance ??
    currentStation.distanceFromOriginKm ??
    0
  );
  const remainingKm = Math.max(0, Math.round((totalKm - coveredKm) * 10) / 10);
  const progressPercent = totalKm > 0 ? Math.min(100, Math.max(0, (coveredKm / totalKm) * 100)) : 0;

  const previousDelay = timeline
    .filter((s) => s.sequence < currentStation.sequence && s.delayMinutes !== undefined)
    .at(-1)?.delayMinutes ?? delayMinutes;
  const delayTrend: LiveJourneyStatus['delayTrend'] =
    delayMinutes > previousDelay + 2 ? 'INCREASING' : delayMinutes < previousDelay - 2 ? 'DECREASING' : 'STABLE';
  const maxDelayMinutes = Math.max(delayMinutes, ...timeline.map((s) => s.delayMinutes || 0));

  const status = mapJourneyStatus(live?.status ?? live?.status_railway, delayMinutes);
  const isStale = !live?.is_live || !live?.isLive || dataAge > 5 * 60;

  const result: LiveJourneyStatus = {
    journeyId: `jny_${number}_${live?.start_date ?? live?.startDate ?? todayIst()}`,
    trainId: number,
    trainNumber: live?.train_number ?? live?.trainNumber ?? train.number,
    trainName: live?.train_name ?? live?.trainName ?? train.name,
    serviceDate: live?.start_date ?? live?.startDate ?? todayIst(),
    status,
    delayMinutes,
    delayTrend,
    maxDelayMinutes,
    currentStation,
    nextStation,
    position: {
      latitude: coords.lat,
      longitude: coords.lng,
      timestamp: lastUpdatedAt,
      speedKmph: Number(live?.current_location?.speed_kmph ?? live?.currentLocation?.speedKmph ?? live?.currentLocation?.speedKmph ?? 0),
      headingDegrees: Number(live?.current_location?.heading_degrees ?? live?.currentLocation?.bearingDegrees ?? 0),
      confidence: live?.current_location?.is_actual_position ?? live?.currentLocation?.isActualPosition ? 0.9 : 0.5,
      source: live?.is_live ?? live?.isLive ? 'RAILWAYAPI' : 'SCHEDULE',
      dataAgeSeconds: dataAge
    },
    distance: {
      coveredKm: Math.round(coveredKm * 10) / 10,
      remainingKm,
      totalKm
    },
    progressPercent: Math.round(progressPercent * 10) / 10,
    lastUpdatedAt,
    isStale,
    staleMessage: isStale ? `Last updated ${Math.round(dataAge / 60)} minutes ago` : undefined,
    timeline
  };

  return cache.set(cacheKey, result, 30 * 1000);
}

export async function getAnalytics(trainId: string): Promise<JourneyAnalytics> {
  const number = toTrainNumber(trainId.replace(/^jny_/, '').replace(/_\d{4}-\d{2}-\d{2}$/, ''));
  const [live, route] = await Promise.all([getLiveStatus(number), getRoute(number)]);
  const samples = sampleStations(route.stations, 16).map((s) => ({
    lat: s.latitude,
    lng: s.longitude,
    distanceKm: s.distanceFromOriginKm,
    stationCode: s.code,
    stationName: s.name
  }));
  const elevationProfile = await buildElevationProfile(samples);

  const delayHistory = live.timeline.map((st) => ({
    stationCode: st.code,
    stationName: st.name,
    delayMinutes: st.delayMinutes,
    distanceKm: st.distanceFromOriginKm
  }));

  // Calculate elapsed time from timeline or distance
  let elapsedMinutes = 0;
  const firstStation = live.timeline[0];
  if (firstStation?.actualDeparture || firstStation?.scheduledDeparture) {
    const depStr = firstStation.actualDeparture || firstStation.scheduledDeparture || '';
    const [h, m] = depStr.split(':').map(Number);
    if (!Number.isNaN(h) && !Number.isNaN(m)) {
      const now = new Date();
      const istTimeStr = now.toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit' });
      const [curH, curM] = istTimeStr.split(':').map(Number);
      let diff = (curH * 60 + curM) - (h * 60 + m);
      if (diff < 0) diff += 24 * 60;
      if (diff > 0 && diff < 72 * 60) {
        elapsedMinutes = diff;
      }
    }
  }

  if (elapsedMinutes <= 0 && live.distance.coveredKm > 0) {
    elapsedMinutes = Math.max(1, Math.round((live.distance.coveredKm / 65) * 60) + (live.delayMinutes || 0));
  }

  // Calculate average and top speeds
  let averageSpeedKmph = 0;
  if (elapsedMinutes > 0 && live.distance.coveredKm > 0) {
    averageSpeedKmph = Math.round((live.distance.coveredKm / (elapsedMinutes / 60)) * 10) / 10;
    // Bound to realistic train operational range
    averageSpeedKmph = Math.min(130, Math.max(25, averageSpeedKmph));
  } else if (live.position.speedKmph && live.position.speedKmph > 0) {
    averageSpeedKmph = Math.round(live.position.speedKmph * 0.85 * 10) / 10;
  } else {
    averageSpeedKmph = 65;
  }

  const currentSpeed = live.position.speedKmph || 0;
  const topSpeedKmph = Math.max(
    currentSpeed,
    Math.round(averageSpeedKmph * 1.35),
    averageSpeedKmph > 70 ? 120 : 100
  );

  const remainingMinutes = Math.max(
    0,
    Math.round((live.distance.remainingKm / Math.max(averageSpeedKmph, 35)) * 60)
  );

  const totalJourneyMinutes = Math.max(elapsedMinutes + remainingMinutes, 1);

  return {
    journeyId: live.journeyId,
    trainNumber: live.trainNumber,
    completionPercent: live.progressPercent,
    distanceCoveredKm: live.distance.coveredKm,
    distanceRemainingKm: live.distance.remainingKm,
    totalDistanceKm: live.distance.totalKm,
    currentDelayMinutes: live.delayMinutes,
    maxDelayMinutes: live.maxDelayMinutes,
    averageSpeedKmph,
    topSpeedKmph,
    totalJourneyMinutes,
    elapsedMinutes,
    remainingMinutes,
    elevationProfile: elevationProfile || {
      highestElevationM: 0,
      highestPointLocation: 'Elevation data unavailable for part of this route.',
      lowestElevationM: 0,
      averageElevationM: 0,
      points: []
    },
    delayHistory
  };
}

export async function getJourneyWeather(trainId: string): Promise<RouteWeatherSummary> {
  const number = toTrainNumber(trainId.replace(/^jny_/, '').replace(/_\d{4}-\d{2}-\d{2}$/, ''));
  const cacheKey = `weather:${number}`;
  const cached = cache.get<RouteWeatherSummary>(cacheKey);
  if (cached) return cached;

  const [live, route] = await Promise.all([getLiveStatus(number), getRoute(number)]);
  const current = route.stations.find((s) => s.code === live.currentStation.code) || route.stations[0];
  const next = route.stations.find((s) => s.code === live.nextStation.code) || route.stations[1] || current;
  const dest = route.stations[route.stations.length - 1] || current;

  const [currentWeather, nextWeather, destWeather] = await Promise.all([
    fetchWeather(current.latitude, current.longitude, current.stationId, current.name),
    fetchWeather(next.latitude, next.longitude, next.stationId, next.name),
    fetchWeather(dest.latitude, dest.longitude, dest.stationId, dest.name)
  ]);

  if (!currentWeather && !nextWeather && !destWeather) {
    throw new ApiError(503, 'WEATHER_UNAVAILABLE', 'Weather is temporarily unavailable.');
  }

  const placeholder = (station: RouteStation): RouteWeatherSummary['currentStation'] => ({
    locationId: station.stationId,
    locationName: station.name,
    observedAt: new Date().toISOString(),
    temperatureC: 0,
    humidityPercent: 0,
    windKph: 0,
    rainProbabilityPercent: 0,
    condition: 'Weather temporarily unavailable',
    icon: 'na'
  });

  const summary: RouteWeatherSummary = {
    currentStation: currentWeather || placeholder(current),
    nextStation: nextWeather || placeholder(next),
    destinationStation: destWeather || placeholder(dest)
  };

  return cache.set(cacheKey, summary, 10 * 60 * 1000);
}

export async function getJourneyContext(trainId: string, category = 'ALL'): Promise<{ total: number; landmarks: GeographicLandmark[] }> {
  const number = toTrainNumber(trainId.replace(/^jny_/, '').replace(/_\d{4}-\d{2}-\d{2}$/, ''));
  const cacheKey = `context:${number}`;
  const cached = cache.get<GeographicLandmark[]>(cacheKey);
  let landmarks = cached;

  if (!landmarks) {
    const route = await getRoute(number);
    const samples = sampleStations(route.stations, 5).map((s) => ({
      lat: s.latitude,
      lng: s.longitude,
      km: s.distanceFromOriginKm
    }));
    landmarks = await fetchRouteLandmarks(samples);
    cache.set(cacheKey, landmarks, 60 * 60 * 1000);
  }

  const filtered = category && category !== 'ALL'
    ? landmarks.filter((lm) => lm.category === category)
    : landmarks;

  return { total: filtered.length, landmarks: filtered };
}

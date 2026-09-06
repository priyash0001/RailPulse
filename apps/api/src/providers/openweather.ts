import { config } from '../config.ts';
import type { WeatherSnapshot } from '@railpulse/types';

interface OwmWeather {
  name?: string;
  weather?: { main?: string; description?: string; icon?: string }[];
  main?: { temp?: number; feels_like?: number; humidity?: number };
  wind?: { speed?: number };
  clouds?: { all?: number };
  rain?: { '1h'?: number };
  dt?: number;
}

function conditionLabel(owm?: OwmWeather): string {
  const desc = owm?.weather?.[0]?.description;
  if (!desc) return 'Unavailable';
  return desc.replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function fetchWeather(lat: number, lng: number, locationId: string, locationName: string): Promise<WeatherSnapshot | null> {
  if (!config.openWeatherApiKey || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}&units=metric&appid=${encodeURIComponent(config.openWeatherApiKey)}`;
  const res = await fetch(url);
  if (!res.ok) return null;
  const data = await res.json() as OwmWeather;

  const windMs = data.wind?.speed ?? 0;
  const rainMm = data.rain?.['1h'] ?? 0;

  return {
    locationId,
    locationName: locationName || data.name || 'Unknown',
    observedAt: data.dt ? new Date(data.dt * 1000).toISOString() : new Date().toISOString(),
    temperatureC: Math.round(data.main?.temp ?? 0),
    feelsLikeC: Math.round(data.main?.feels_like ?? data.main?.temp ?? 0),
    humidityPercent: Math.round(data.main?.humidity ?? 0),
    windKph: Math.round(windMs * 3.6),
    rainProbabilityPercent: rainMm > 0 ? Math.min(100, Math.round(40 + rainMm * 20)) : Math.round(data.clouds?.all ? data.clouds.all * 0.35 : 0),
    condition: conditionLabel(data),
    icon: data.weather?.[0]?.icon || '01d'
  };
}

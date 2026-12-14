function resolveApiUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_API_URL || '').trim().replace(/\/$/, '');
  const isDevHost =
    !configured ||
    configured.includes('localhost') ||
    configured.includes('127.0.0.1');

  // Production is same-origin: Express is routed at /api/* on the Vercel domain.
  if (process.env.NODE_ENV === 'production') {
    return isDevHost ? '' : configured;
  }

  return configured || 'http://localhost:4000';
}

export const env = {
  apiUrl: resolveApiUrl(),
  openTopographyApiKey: process.env.NEXT_PUBLIC_OPENTOPOGRAPHY_API_KEY || process.env.OPENTOPOGRAPHY_API_KEY || '',
  openWeatherApiKey: process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY || '',
  railRadarApiKey: process.env.NEXT_PUBLIC_RAILRADAR_API_KEY || process.env.RAILRADAR_API_KEY || '',
  mapTilerApiKey: process.env.NEXT_PUBLIC_MAPTILER_API_KEY || process.env.MAPTILER_API_KEY || '',
};

export const env = {
  apiUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000',
  openTopographyApiKey: process.env.NEXT_PUBLIC_OPENTOPOGRAPHY_API_KEY || process.env.OPENTOPOGRAPHY_API_KEY || '',
  openWeatherApiKey: process.env.NEXT_PUBLIC_OPENWEATHER_API_KEY || process.env.OPENWEATHER_API_KEY || '',
  railRadarApiKey: process.env.NEXT_PUBLIC_RAILRADAR_API_KEY || process.env.RAILRADAR_API_KEY || '',
  mapTilerApiKey: process.env.NEXT_PUBLIC_MAPTILER_API_KEY || process.env.MAPTILER_API_KEY || '',
};

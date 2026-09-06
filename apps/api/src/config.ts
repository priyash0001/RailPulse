import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 4000,
  openTopographyApiKey: process.env.OPENTOPOGRAPHY_API_KEY || '',
  openWeatherApiKey: process.env.OPENWEATHER_API_KEY || '',
  railwayApiKey: process.env.RAILWAY_API_KEY || process.env.RAILRADAR_API_KEY || '',
  mapTilerApiKey: process.env.MAPTILER_API_KEY || '',
};

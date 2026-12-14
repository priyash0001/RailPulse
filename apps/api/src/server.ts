import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import crypto from 'crypto';
import type { ApiResponse, ShareTokenData } from '@railpulse/types';
import { config } from './config.ts';
import { ApiError } from './errors.ts';
import { toTrainNumber } from './ids.ts';
import {
  getAnalytics,
  getJourneyContext,
  getJourneyWeather,
  getLiveStatus,
  getRoute,
  getTrainDetails,
  searchIndianTrains
} from './services/trains.ts';
import { searchStations } from './providers/railradar.ts';

const app = express();
app.set('trust proxy', 1);
const shareTokensStore = new Map<string, ShareTokenData>();

app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '1mb' }));

const searchLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, error: { code: 'RATE_LIMITED', message: 'Too many search requests. Please slow down.' } }
});

const liveLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, error: { code: 'RATE_LIMITED', message: 'Too many live status requests.' } }
});

const shareLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { data: null, error: { code: 'RATE_LIMITED', message: 'Too many share requests.' } }
});

function wrapResponse<T>(data: T, reqId?: string, extraMeta?: Record<string, unknown>): ApiResponse<T> {
  return {
    data,
    meta: {
      requestId: reqId || `req_${crypto.randomBytes(6).toString('hex')}`,
      timestamp: new Date().toISOString(),
      ...extraMeta
    },
    error: null
  };
}

function journeyTrainId(journeyId: string): string {
  return toTrainNumber(String(journeyId || '').replace(/^jny_/, '').replace(/_\d{4}-\d{2}-\d{2}$/, ''));
}

app.get('/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'RailPulse API',
    version: '1.2.0',
    providers: {
      railwayapi: Boolean(config.railwayApiKey),
      openweather: Boolean(config.openWeatherApiKey),
      opentopography: Boolean(config.openTopographyApiKey),
      maptiler: Boolean(config.mapTilerApiKey)
    }
  });
});

app.get('/api/v1/trains/search', searchLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = String(req.query.q || '').trim();
    const results = await searchIndianTrains(query);
    res.json(wrapResponse({ results }));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/stations/search', searchLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = String(req.query.q || '').trim();
    if (!query) {
      return res.json(wrapResponse({ results: [] }));
    }
    const limit = Math.min(parseInt(String(req.query.limit || '10'), 10) || 10, 20);
    const results = await searchStations(query, limit);
    res.json(wrapResponse({ results }));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/trains/:trainId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const train = await getTrainDetails(req.params.trainId);
    res.json(wrapResponse(train));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/trains/:trainId/live', liveLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const liveStatus = await getLiveStatus(req.params.trainId);
    res.json(wrapResponse(liveStatus, undefined, { dataAge: liveStatus.position.dataAgeSeconds }));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/trains/:trainId/route', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const route = await getRoute(req.params.trainId);
    res.json(wrapResponse(route));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/journeys/:journeyId/analytics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const analytics = await getAnalytics(journeyTrainId(req.params.journeyId));
    res.json(wrapResponse(analytics));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/journeys/:journeyId/weather', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const weather = await getJourneyWeather(journeyTrainId(req.params.journeyId));
    res.json(wrapResponse(weather));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/weather', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const stationId = String(req.query.stationId || '');
    const weather = await getJourneyWeather(stationId);
    res.json(wrapResponse(weather.currentStation));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/journeys/:journeyId/context', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const category = String(req.query.category || 'ALL');
    const context = await getJourneyContext(journeyTrainId(req.params.journeyId), category);
    res.json(wrapResponse(context));
  } catch (err) {
    next(err);
  }
});

app.post('/api/v1/shares', shareLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { journeyId, trainId, trainNumber, trainName, origin, destination } = req.body || {};
    const number = toTrainNumber(String(trainNumber || trainId || journeyId || ''));
    if (!number) {
      throw new ApiError(400, 'INVALID_REQUEST', 'A train number is required to create a share link.');
    }

    const live = await getLiveStatus(number).catch(() => null);
    const train = await getTrainDetails(number);
    const token = crypto.randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const shareData: ShareTokenData = {
      token,
      journeyId: live?.journeyId || String(journeyId || `jny_${number}`),
      trainNumber: live?.trainNumber || train.number,
      trainName: live?.trainName || trainName || train.name,
      origin: origin || train.originStationName,
      destination: destination || train.destinationStationName,
      expiresAt,
      createdAt: new Date().toISOString()
    };

    shareTokensStore.set(token, shareData);
    res.json(wrapResponse({
      token,
      expiresAt,
      shareUrl: `/share/${token}`
    }));
  } catch (err) {
    next(err);
  }
});

app.get('/api/v1/shares/:token', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const share = shareTokensStore.get(req.params.token);
    if (!share) {
      throw new ApiError(404, 'SHARE_NOT_FOUND', 'This share link is invalid or has expired.');
    }
    if (new Date(share.expiresAt).getTime() < Date.now()) {
      shareTokensStore.delete(req.params.token);
      throw new ApiError(410, 'SHARE_EXPIRED', 'This share link has expired.');
    }
    const liveStatus = await getLiveStatus(share.trainNumber);
    res.json(wrapResponse({ share, liveStatus }));
  } catch (err) {
    next(err);
  }
});

app.use((_req: Request, res: Response) => {
  res.status(404).json({
    data: null,
    meta: {
      requestId: `req_${crypto.randomBytes(6).toString('hex')}`,
      timestamp: new Date().toISOString()
    },
    error: {
      code: 'NOT_FOUND',
      message: 'API route not found.'
    }
  });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const apiError = err instanceof ApiError
    ? err
    : new ApiError(502, 'UPSTREAM_ERROR', err instanceof Error ? err.message : 'Unexpected server error.');

  res.status(apiError.status).json({
    data: null,
    meta: {
      requestId: `req_${crypto.randomBytes(6).toString('hex')}`,
      timestamp: new Date().toISOString()
    },
    error: {
      code: apiError.code,
      message: apiError.message
    }
  });
});

if (!process.env.VERCEL) {
  const server = app.listen(config.port, () => {
    console.log(`RailPulse API listening on http://localhost:${config.port}`);
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`\n❌ [RailPulse API Error] Port ${config.port} is already in use.`);
      console.error(`Run this command in PowerShell to free port ${config.port}:`);
      console.error(`  Stop-Process -Id (Get-NetTCPConnection -LocalPort ${config.port}).OwningProcess -Force\n`);
      process.exit(1);
    }
    console.error('❌ Server startup error:', err);
  });
}

export default app;

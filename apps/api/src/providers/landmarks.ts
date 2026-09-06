import type { GeographicLandmark } from '@railpulse/types';

interface Sample {
  lat: number;
  lng: number;
  km: number;
}

const TYPE_MAP: Record<string, { category: GeographicLandmark['category']; subType: GeographicLandmark['subType'] }> = {
  river: { category: 'NATURE', subType: 'RIVER' },
  stream: { category: 'NATURE', subType: 'RIVER' },
  water: { category: 'NATURE', subType: 'LAKE' },
  peak: { category: 'NATURE', subType: 'MOUNTAIN' },
  ridge: { category: 'NATURE', subType: 'MOUNTAIN' },
  tunnel: { category: 'INFRASTRUCTURE', subType: 'TUNNEL' },
  bridge: { category: 'INFRASTRUCTURE', subType: 'BRIDGE' },
  attraction: { category: 'ATTRACTIONS', subType: 'MONUMENT' },
  monument: { category: 'ATTRACTIONS', subType: 'MONUMENT' },
  castle: { category: 'ATTRACTIONS', subType: 'MONUMENT' },
  temple: { category: 'ATTRACTIONS', subType: 'MONUMENT' },
  city: { category: 'CITIES', subType: 'CITY' }
};

export async function fetchRouteLandmarks(samples: Sample[]): Promise<GeographicLandmark[]> {
  if (!samples.length) return [];

  const clauses = samples.slice(0, 5).flatMap((p) => [
    `node["natural"="peak"](around:8000,${p.lat},${p.lng});`,
    `way["waterway"="river"](around:4000,${p.lat},${p.lng});`,
    `way["bridge"="yes"]["railway"](around:2500,${p.lat},${p.lng});`,
    `node["tourism"~"attraction|museum"](around:6000,${p.lat},${p.lng});`
  ]).join('\n');

  const query = `[out:json][timeout:12];(${clauses});out center 20;`;

  try {
    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`
    });
    if (!res.ok) return [];
    const body = await res.json() as {
      elements?: Array<{
        id: number;
        type: string;
        lat?: number;
        lon?: number;
        center?: { lat: number; lon: number };
        tags?: Record<string, string>;
      }>;
    };

    const landmarks: GeographicLandmark[] = [];
    const seen = new Set<string>();

    for (const el of body.elements || []) {
      const name = el.tags?.name;
      if (!name || seen.has(name)) continue;
      const lat = el.lat ?? el.center?.lat;
      const lng = el.lon ?? el.center?.lon;
      if (lat === undefined || lng === undefined) continue;

      const nearest = samples.reduce((best, s) => {
        const d = Math.hypot(s.lat - lat, s.lng - lng);
        return d < best.d ? { d, s } : best;
      }, { d: Number.POSITIVE_INFINITY, s: samples[0] });

      const key = el.tags?.waterway || el.tags?.natural || el.tags?.tourism || (el.tags?.bridge ? 'bridge' : '') || (el.tags?.tunnel ? 'tunnel' : '');
      const mapped = TYPE_MAP[key] || { category: 'ATTRACTIONS' as const, subType: 'MONUMENT' as const };

      seen.add(name);
      landmarks.push({
        id: `lm_${el.type}_${el.id}`,
        name,
        category: mapped.category,
        subType: mapped.subType,
        latitude: lat,
        longitude: lng,
        distanceFromTrackKm: Math.round(nearest.d * 111 * 10) / 10,
        atKmMarker: Math.round(nearest.s.km),
        description: el.tags?.description || `${name} near the railway corridor.`,
        state: el.tags?.state || el.tags?.['addr:state'] || ''
      });

      if (landmarks.length >= 12) break;
    }

    return landmarks;
  } catch {
    return [];
  }
}

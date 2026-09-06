import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'RailPulse — Live Train Tracking',
    short_name: 'RailPulse',
    description: 'Real-time Indian Railways live tracking, delay analytics, route weather, and journey intelligence.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F8FAFC',
    theme_color: '#1A6FDB',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ],
    categories: ['travel', 'navigation', 'utilities'],
    shortcuts: [
      {
        name: 'Track a Train',
        short_name: 'Track',
        description: 'Search and track any Indian Railway train',
        url: '/?action=search',
        icons: [{ src: '/icon-192.png', sizes: '192x192' }]
      }
    ]
  };
}

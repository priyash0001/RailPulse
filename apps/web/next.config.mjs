/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@railpulse/types'],

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
              "font-src 'self' https://fonts.gstatic.com",
              "img-src 'self' data: blob: https://*.maptiler.com https://*.openstreetmap.org https://*.cartocdn.com https://tile.openstreetmap.org https://*.arcgisonline.com https://openweathermap.org",
              "connect-src 'self' http://localhost:4000 https://api.maptiler.com https://*.basemaps.cartocdn.com https://api.openweathermap.org https://overpass-api.de https://api.open-meteo.com https://portal.opentopography.org",
              "worker-src blob:",
              "frame-src 'none'",
            ].join('; ')
          }
        ]
      }
    ];
  }
};

export default nextConfig;

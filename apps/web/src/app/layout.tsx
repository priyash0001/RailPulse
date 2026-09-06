import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastContainer } from "@/components/ui/Toast";

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#1A6FDB',
};

export const metadata: Metadata = {
  title: {
    default: "RailPulse — Live Train Tracking & Journey Companion",
    template: "%s | RailPulse"
  },
  description: "Real-time visual train tracking, interactive route maps, delay analytics, weather, and geographical landmarks for Indian Railways.",
  keywords: ["indian railways", "live train tracking", "train status", "delay analytics", "IRCTC", "NTES"],
  authors: [{ name: "RailPulse" }],
  creator: "RailPulse",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://railpulse.app'),
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: '/',
    siteName: 'RailPulse',
    title: 'RailPulse — Live Train Tracking & Journey Companion',
    description: 'Track any Indian Railways train in real-time. Live position, delay analytics, route weather, and geographic journey intelligence.',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'RailPulse — Live Train Tracking'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RailPulse — Live Train Tracking',
    description: 'Track any Indian Railways train in real-time with live maps and delay analytics.',
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }
    ]
  },
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'RailPulse',
  },
  formatDetection: {
    telephone: false
  }
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-rail-blue selection:text-white">
        {children}
        <ToastContainer />
      </body>
    </html>
  );
}

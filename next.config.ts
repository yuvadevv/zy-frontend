import type { NextConfig } from "next";

if (process.env.BLINTZY_ENV === "staging") {
  const apiUrl = process.env.NEXT_PUBLIC_WORKER_URL || "";
  if (!apiUrl.startsWith("https://")) {
    throw new Error("Staging build aborted: NEXT_PUBLIC_WORKER_URL must be a valid https:// URL.");
  }
  if (apiUrl.includes("localhost") || apiUrl.includes("127.0.0.1") || apiUrl.includes("app.blintzy.com")) {
    throw new Error("Staging build aborted: localhost, 127.0.0.1, and production URLs are not allowed in staging.");
  }
}

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_PORT ? `.next-${process.env.NEXT_PORT}` : '.next',
  /* config options here */
  async headers() {
    // Pictures rarely change: let phones keep them for a day and refresh quietly in the background
    const cache = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }];
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/images/:path*', headers: cache },
      { source: '/icons/:path*', headers: cache },
    ];
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;

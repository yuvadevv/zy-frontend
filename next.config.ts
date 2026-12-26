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

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_PORT ? `.next-${process.env.NEXT_PORT}` : '.next',
  /* config options here */
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;

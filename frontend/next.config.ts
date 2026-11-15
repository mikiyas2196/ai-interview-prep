import type { NextConfig } from "next";

const rawBackendUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "");

// Check if a remote production backend is explicitly configured
const isRemoteUrl = (url?: string) =>
  !!url && !url.includes("127.0.0.1") && !url.includes("localhost");

// If running in development and local backend is intended, use 127.0.0.1:8000
const isDev = process.env.NODE_ENV !== "production";
const isVercel = !!process.env.VERCEL;

// On Vercel without an external backend, do NOT rewrite to 127.0.0.1 (avoids Vercel's DNS_HOSTNAME_RESOLVED_PRIVATE 404)
const destinationUrl = isRemoteUrl(rawBackendUrl)
  ? rawBackendUrl
  : isDev && !isVercel
  ? "http://127.0.0.1:8000"
  : null;

const nextConfig: NextConfig = {
  async rewrites() {
    if (destinationUrl) {
      return [
        {
          source: "/api/:path*",
          destination: `${destinationUrl}/api/:path*`,
        },
      ];
    }
    return [];
  },
};

export default nextConfig;

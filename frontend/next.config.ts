import type { NextConfig } from "next";

const rawBackendUrl =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/api\/?$/, "") ||
  "http://127.0.0.1:8000";

// Normalize localhost to 127.0.0.1 to prevent Windows IPv6 (::1) proxy connection drops
const BACKEND_URL = rawBackendUrl.replace("://localhost:", "://127.0.0.1:");

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_URL}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;

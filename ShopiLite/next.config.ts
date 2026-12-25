import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return ["/admin/:path*", "/orden/:path*", "/checkout", "/api/:path*"].map(
      (source) => ({
        source,
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      }),
    );
  },
  async rewrites() {
    return {
      fallback: [
        { source: "/uploads/:name", destination: "/api/upload/:name" },
      ],
    };
  },
};
export default config;

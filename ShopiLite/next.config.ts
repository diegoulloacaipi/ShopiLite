import type { NextConfig } from "next";
const config: NextConfig = {
  poweredByHeader: false,
  async rewrites() {
    return {
      fallback: [
        { source: "/uploads/:name", destination: "/api/upload/:name" },
      ],
    };
  },
};
export default config;

import { withNextVideo } from "next-video/process";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://157.173.204.144:5001/api/:path*",
      },
    ];
  },
};

export default withNextVideo(nextConfig);
import type { NextConfig } from "next";

const isVercel = process.env.VERCEL === "1";

const nextConfig: NextConfig = {
  distDir: isVercel ? ".next" : ".gd-next",
};

export default nextConfig;

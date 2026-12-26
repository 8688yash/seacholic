import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  outputFileTracingIncludes: {"/**": ["./src/data/printrove-catalogue.json", "./src/data/merchfactory-catalogue.json"]},
  experimental: { cpus: 1, workerThreads: false },
  images: { remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }] }
};
export default nextConfig;

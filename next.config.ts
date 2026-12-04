import type { NextConfig } from "next";

/** @type {import('next').NextConfig} */
const nextConfig: NextConfig = {
  output: "standalone",
  pageExtensions: ["ts", "tsx"],
};

export default nextConfig;

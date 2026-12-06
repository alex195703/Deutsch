import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Помилки типів зупиняють збірку: прапорець ignoreBuildErrors
  // прибрано (дефект L8) — компілятор чистий, маскувати немає чого.
  reactStrictMode: false,
};

export default nextConfig;

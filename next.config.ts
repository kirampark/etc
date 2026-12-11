import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 편집 함수에 ffmpeg 바이너리와 자막 글꼴을 같이 싣기
  serverExternalPackages: ["ffmpeg-static"],
  outputFileTracingIncludes: {
    "/api/process": ["./node_modules/ffmpeg-static/ffmpeg", "./fonts/**/*"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

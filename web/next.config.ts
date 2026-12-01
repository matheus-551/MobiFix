import type { NextConfig } from "next";
import { getApiOrigin } from "./src/shared/lib/api/serverConfig";

getApiOrigin();

const nextConfig: NextConfig = {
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

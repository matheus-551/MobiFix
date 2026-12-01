import type { NextConfig } from "next";
import { getApiOrigin } from "./src/shared/lib/api/serverConfig";
import { getFirebaseConfig } from "./src/shared/lib/firebase/config";

getApiOrigin();

if (process.env.VERCEL) getFirebaseConfig();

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

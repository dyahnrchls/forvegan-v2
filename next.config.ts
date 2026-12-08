import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(),
  // The CSV is read at runtime when Supabase is unavailable, so ship it with the pages.
  outputFileTracingIncludes: { "/*": ["./data/ingredients.csv"] },
};

export default nextConfig;

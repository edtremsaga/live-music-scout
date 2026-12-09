import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  outputFileTracingIncludes: {
    "/": ["./public/scout.html"],
    "/api/reports*": ["./data/sources.json", "./data/preferences.json", "./data/seen-events.json"]
  },
  webpack(settings, { dev }) {
    // The scout uses Node-compatible .js imports for TypeScript source files.
    settings.resolve.extensionAlias = {
      ...settings.resolve.extensionAlias,
      ".js": [".js", ".ts", ".tsx"]
    };
    if (dev) settings.watchOptions = { ...settings.watchOptions, poll: 1000 };
    return settings;
  }
};

export default config;

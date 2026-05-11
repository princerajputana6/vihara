/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@atithira/database", "@atithira/shared-types", "@atithira/shared-utils"],
  experimental: { optimizePackageImports: ["lucide-react"] },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  webpack: (config) => {
    // Our @atithira/* packages use NodeNext-style imports with explicit .js
    // extensions (e.g. `from "./connect.js"`). The actual source files are
    // .ts. Webpack's resolver needs this mapping or it can't follow them.
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js", ".jsx"],
      ".mjs": [".mts", ".mjs"],
    };
    return config;
  },
};
export default nextConfig;

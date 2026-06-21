/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@ridon/shared"],
  experimental: {
    optimizePackageImports: ["framer-motion"],
  },
};

export default nextConfig;

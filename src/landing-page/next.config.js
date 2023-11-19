/** @type {import('next').NextConfig} */
const withTM = require('next-transpile-modules')(['ui']);
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone',
  images: {
    unoptimized: true,
  },
};

module.exports = withTM(nextConfig);

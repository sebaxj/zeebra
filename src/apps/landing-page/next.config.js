/** @type {import('next').NextConfig} */
const withTM = require('next-transpile-modules')(['ui']);
const path = require('path');
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  outputStandalone: true,
  experimental: {
    outputFileTracingRoot: path.join(__dirname, '../../'),
  },
};

module.exports = withTM(nextConfig);

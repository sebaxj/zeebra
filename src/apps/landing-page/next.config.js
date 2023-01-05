/** @type {import('next').NextConfig} */
const withTM = require('next-transpile-modules')(['ui']);
const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  output: 'standalone',
};

module.exports = withTM(nextConfig);

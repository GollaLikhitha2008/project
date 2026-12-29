/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: '/project',
  assetPrefix: '/project/',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
};

export default nextConfig;

import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  typedRoutes: true,
  output: 'standalone',
  images: {
    // Las imágenes de producto son URLs arbitrarias ingresadas por el usuario.
    unoptimized: true,
  },
};

export default nextConfig;

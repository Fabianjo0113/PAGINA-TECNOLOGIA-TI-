
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    domains: ['placehold.co', 'soportemutualser.firebaseapp.com', 'firebasestorage.googleapis.com', 'i.ibb.co', 'picsum.photos'],
  },
};

export default nextConfig;

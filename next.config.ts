import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // 진료과목 실물 사진 (Unsplash 무료 사진) — src/data/treatment-photos.ts
    remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com', pathname: '/**' }],
  },
};

export default nextConfig;

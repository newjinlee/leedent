import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
    // 진료과목 실물 사진 (위키미디어 공용, 자유 이용 허락 사진) — src/data/treatment-photos.ts
    remotePatterns: [{ protocol: 'https', hostname: 'upload.wikimedia.org', pathname: '/wikipedia/commons/**' }],
  },
};

export default nextConfig;

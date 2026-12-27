import type { MetadataRoute } from 'next';
import { treatments } from '@/data/clinic';
import { SITE_URL } from '@/data/site';

/** 검색에 노출할 페이지 목록. 새 페이지를 만들면 여기에도 추가해요 (진료과목은 자동) */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    '/',
    '/about/doctor',
    '/about/gallery',
    '/treatments',
    ...treatments.map((t) => `/treatments/${t.slug}`),
    '/guide',
    '/location',
    '/privacy',
  ];
  return paths.map((path) => ({ url: new URL(path, SITE_URL).href }));
}

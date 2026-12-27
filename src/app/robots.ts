import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/data/site';

/** 관리자 페이지는 주소가 드러나지 않게 여기 적지 않고, 페이지의 noindex 로 검색에서 빼요 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: new URL('/sitemap.xml', SITE_URL).href,
  };
}

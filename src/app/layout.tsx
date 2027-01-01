import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { pretendard } from './fonts';
import { clinic } from '@/data/clinic';
import { SITE_URL } from '@/data/site';
import { DEFAULT_THEME } from '@/data/themes';
import SkipLink from '@/components/layout/SkipLink';
import { ClosuresProvider } from '@/components/common/ClosuresProvider';
import { fetchClosures } from '@/lib/closures';
import { AREA, SEARCH_KEYWORDS } from '@/data/seo';
import { SiteContentProvider, type ClientContent } from '@/components/common/SiteContentProvider';
import { getSiteContent } from '@/lib/site-content-server';
import type { TreatmentSlug } from '@/data/clinic';
import GridLines from '@/components/layout/GridLines';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FloatingCTA from '@/components/layout/FloatingCTA';
import BackToTop from '@/components/layout/BackToTop';
import NoticePopup from '@/components/layout/NoticePopup';
import HideOnAdmin from '@/components/layout/HideOnAdmin';
import ThemePreview from '@/components/layout/ThemePreview';
import Analytics from '@/components/layout/Analytics';

// 공유 미리보기 이미지. 카카오톡·페이스북은 주소가 같으면 예전 그림을 계속 보여줘서, og.jpg 를 바꾸면 v 값도 같이 올려요
const OG_IMAGE = '/images/og.jpg?v=20261224';

/** 공유 미리보기·설명 문구는 원장님이 /admin 에서 고칠 수 있어요 */
export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  return {
    // 공유 미리보기 이미지 주소를 절대경로로 만들 때 써요 (도메인을 연결하면 NEXT_PUBLIC_SITE_URL 만 바꾸면 돼요)
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${clinic.name} | 남양주 진접 치과 · 치과보철과 전문의`,
      template: `%s | ${clinic.name}`,
    },
    // 지역 검색어(진접·남양주·장현리)가 설명에 자연스럽게 들어가게
    description: `${AREA.line}(장현천로 28) 치과보철과 전문의 치과. ${clinic.openedYear}년 진접에 개원했습니다. ${content.slogan}`,
    keywords: SEARCH_KEYWORDS,
    applicationName: clinic.name,
    openGraph: {
      type: 'website',
      locale: 'ko_KR',
      siteName: clinic.name,
      // 카카오톡·문자 공유 미리보기
      title: content.share.title,
      description: content.share.description,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: '이종석치과의원 로비 사인월' }],
    },
    twitter: {
      card: 'summary_large_image',
      title: content.share.title,
      description: content.share.description,
      images: [OG_IMAGE],
    },
    // 네이버 서치어드바이저 소유확인. 1년마다 갱신할 때도 필요하니 지우지 마세요
    verification: { other: { 'naver-site-verification': 'bc55877fdab0ef0d6de2c62536b580474eb4d5f6' } },
    formatDetection: { telephone: true, address: false, email: false },
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // 원장님이 /admin 에서 등록한 임시 휴진 (1분 캐시)
  const [closures, content] = await Promise.all([fetchClosures(), getSiteContent()]);
  // 브라우저 쪽 컴포넌트에는 진료시간·짧은 설명만 내려보내요
  const clientContent: ClientContent = {
    hours: content.hours,
    schedule: content.schedule,
    monthNotice: content.monthNotice,
    descriptions: Object.fromEntries(
      Object.entries(content.treatments).map(([slug, t]) => [slug, t.description]),
    ) as Record<TreatmentSlug, string>,
  };
  return (
    <html
      lang="ko"
      data-theme={DEFAULT_THEME}
      className={pretendard.variable}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <SiteContentProvider value={clientContent}>
        <ClosuresProvider closures={closures}>
        <SkipLink />
        <GridLines />
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer />
        <HideOnAdmin>
          <FloatingCTA />
          <BackToTop />
          <NoticePopup />
        </HideOnAdmin>
        {/* ?preview=1 일 때만 보이는 테마 선택기. 원장님이 테마를 고르면 이 줄을 지워요. */}
        <Suspense fallback={null}>
          <ThemePreview />
        </Suspense>
        <Analytics />
        </ClosuresProvider>
        </SiteContentProvider>
      </body>
    </html>
  );
}

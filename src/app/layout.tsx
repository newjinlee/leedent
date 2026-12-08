import type { Metadata, Viewport } from 'next';
import { Suspense } from 'react';
import './globals.css';
import { pretendard } from './fonts';
import { clinic } from '@/data/clinic';
import { DEFAULT_THEME } from '@/data/themes';
import SkipLink from '@/components/layout/SkipLink';
import { ClosuresProvider } from '@/components/common/ClosuresProvider';
import { fetchClosures } from '@/lib/closures';
import GridLines from '@/components/layout/GridLines';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import FloatingCTA from '@/components/layout/FloatingCTA';
import NoticePopup from '@/components/layout/NoticePopup';
import ThemePreview from '@/components/layout/ThemePreview';
import Analytics from '@/components/layout/Analytics';

export const metadata: Metadata = {
  title: {
    default: `${clinic.name} | 남양주 진접 치과보철과 전문의`,
    template: `%s | ${clinic.name}`,
  },
  description: `${clinic.openedYear}년 진접에 개원한 치과보철과 전문의 치과입니다. ${clinic.slogan}`,
  keywords: ['진접 치과', '장현 치과', '남양주 치과', '보철과 전문의', '임플란트', '틀니', clinic.name],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    siteName: clinic.name,
    title: clinic.headline,
    description: clinic.slogan,
  },
  formatDetection: { telephone: true, address: false, email: false },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#f3f4f6',
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // 원장님이 /admin 에서 등록한 임시 휴진 (1분 캐시)
  const closures = await fetchClosures();
  return (
    <html
      lang="ko"
      data-theme={DEFAULT_THEME}
      className={pretendard.variable}
      suppressHydrationWarning
    >
      <body className="flex min-h-dvh flex-col pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
        <ClosuresProvider closures={closures}>
        <SkipLink />
        <GridLines />
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <Footer />
        <FloatingCTA />
        <NoticePopup />
        {/* ?preview=1 일 때만 보이는 테마 선택기. 원장님이 테마를 고르면 이 줄을 지워요. */}
        <Suspense fallback={null}>
          <ThemePreview />
        </Suspense>
        <Analytics />
        </ClosuresProvider>
      </body>
    </html>
  );
}

import localFont from 'next/font/local';

/**
 * 사이트 전체: Pretendard 하나만 써요 (자체 호스팅, 가변 폰트).
 * 로비 사인월의 굵은 고딕과 맞추려고 명조체는 뺐어요.
 * 굵기: 300(섹션 번호·연도) / 400(본문) / 500 / 600(라벨·버튼) / 700·800(제목)
 */
export const pretendard = localFont({
  src: './fonts/PretendardVariable.woff2',
  weight: '45 920',
  variable: '--font-pretendard',
  display: 'swap',
});

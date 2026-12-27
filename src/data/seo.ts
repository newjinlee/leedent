import { clinic, treatments } from './clinic';

/**
 * 검색·AI 답변용 지역 정보와 검색어.
 * 원장님이 원하는 검색어: 진접 치과 · 남양주 치과 · 장현리 치과 · 장현 치과
 * 검색엔진은 meta keywords 를 거의 보지 않아서, 실제로는 제목·설명·본문·구조화 데이터에 지역 이름이
 * 자연스럽게 들어가 있는 게 중요해요 (같은 말을 억지로 반복하면 오히려 불리해요).
 */
export const AREA = {
  city: '남양주시',
  town: '진접읍',
  village: '장현리',
  /** 본문에 쓰는 한 줄: 남양주시 진접읍 장현리 */
  line: '남양주시 진접읍 장현리',
} as const;

export const SEARCH_KEYWORDS = [
  '진접 치과',
  '남양주 치과',
  '장현리 치과',
  '장현 치과',
  '진접읍 치과',
  '남양주 진접 치과',
  '치과보철과 전문의',
  ...treatments.map((t) => `진접 ${t.label.split(' · ')[0]}`),
  clinic.name,
];

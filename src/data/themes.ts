/**
 * 원장님께 보여드릴 테마 후보: 지금 기본(실버) + 12종 (마지막 2종은 참고 사이트에서 뽑은 색). origin 은 대표색 3개 (바탕 · 메인 · 버튼).
 * 실제 색 값은 src/app/globals.css 의 [data-theme] 에 있어요.
 * 원장님이 고르시면 DEFAULT_THEME 를 바꾸고, ThemePreview 는 layout 에서 빼면 돼요.
 */

export const themes = [
  { id: 'silver', label: '실버', origin: '밝은 회색 · 검정 · 은색', swatch: 'linear-gradient(135deg,#f3f4f6 0 38%,#1d2024 38% 72%,#c9ced4 72%)' },
  { id: 'bone', label: '블랙 & 화이트', origin: '미색 · 검정 · 베이지', swatch: 'linear-gradient(135deg,#f3f1ec 0 38%,#25272b 38% 72%,#25272b 72%)' },
  { id: 'oxblood', label: '와인', origin: '아이보리 · 와인 · 베이지', swatch: 'linear-gradient(135deg,#f6f1e9 0 38%,#3a2024 38% 72%,#7a2d33 72%)' },
  { id: 'terracotta', label: '벽돌색', origin: '베이지 · 갈색 · 벽돌색', swatch: 'linear-gradient(135deg,#f2ebe1 0 38%,#3b2f26 38% 72%,#a24c2d 72%)' },
  { id: 'editorial', label: '검정 & 빨강', origin: '미색 · 검정 · 주홍', swatch: 'linear-gradient(135deg,#f1efe9 0 38%,#141414 38% 72%,#c23b22 72%)' },
  { id: 'mauve', label: '연분홍', origin: '연분홍 · 진한 자주 · 회보라', swatch: 'linear-gradient(135deg,#f6f1f0 0 38%,#3a2f39 38% 72%,#7d4e60 72%)' },
  { id: 'concrete', label: '회색 & 올리브', origin: '회색 · 진회색 · 올리브', swatch: 'linear-gradient(135deg,#e8e7e2 0 38%,#2b2d2a 38% 72%,#56653a 72%)' },
  { id: 'porcelain', label: '청록', origin: '연한 회청색 · 진청록 · 청록', swatch: 'linear-gradient(135deg,#eef3f3 0 38%,#17313a 38% 72%,#1d6b72 72%)' },
  { id: 'gallery', label: '쑥색 & 파랑', origin: '연한 쑥색 · 진녹색 · 파랑', swatch: 'linear-gradient(135deg,#eaede5 0 38%,#23302a 38% 72%,#2e48c7 72%)' },
  { id: 'champagne', label: '베이지 & 갈색', origin: '베이지 · 진갈색 · 모카', swatch: 'linear-gradient(135deg,#f1ece5 0 38%,#3d3630 38% 72%,#6b5646 72%)' },
  { id: 'petrol', label: '진녹색 & 주황', origin: '연회색 · 진녹색 · 주황', swatch: 'linear-gradient(135deg,#eef1ef 0 38%,#0f3a3e 38% 72%,#c24e26 72%)' },
  { id: 'slate', label: '슬레이트 블루 (연세치과 참고)', origin: '연회색 · 네이비 · 슬레이트', swatch: 'linear-gradient(135deg,#f2f2f2 0 38%,#052275 38% 72%,#5c7792 72%)' },
  { id: 'sand', label: '샌드 골드 (확정)', origin: '웜 아이보리 · 네이비 · 샌드', swatch: 'linear-gradient(135deg,#f7f1eb 0 38%,#0c3768 38% 72%,#d7aa86 72%)' },
] as const;

export type ThemeId = (typeof themes)[number]['id'];

export const DEFAULT_THEME: ThemeId = 'sand'; // 원장님 확정 (2026-12-17)

export const THEME_STORAGE_KEY = 'leedent-preview-theme-v2';

/**
 * 원장님께 보여드릴 실버 테마 후보 (로비 사인월 기준).
 * 실제 색 값은 src/app/globals.css 의 [data-theme] 에 있어요.
 * 원장님이 고르시면 DEFAULT_THEME 를 바꾸고, ThemePreview 는 layout 에서 빼면 돼요.
 */

export const themes = [
  { id: 'silver', label: '프로스트 실버', origin: '로비 사인월 (기본)', swatch: 'linear-gradient(135deg,#f7f8f9,#c9ced4 45%,#1d2024 46%)' },
  { id: 'platinum', label: '플래티넘', origin: '살짝 따뜻한 회색 · 대기실 우드톤', swatch: 'linear-gradient(135deg,#f8f7f4,#d3cec6 45%,#252320 46%)' },
  { id: 'steel', label: '스틸', origin: '실버 + 유닛체어 블루', swatch: 'linear-gradient(135deg,#f6f8fa,#c5cdd6 45%,#24364d 46%)' },
] as const;

export type ThemeId = (typeof themes)[number]['id'];

export const DEFAULT_THEME: ThemeId = 'silver';

export const THEME_STORAGE_KEY = 'leedent-preview-theme-v2';

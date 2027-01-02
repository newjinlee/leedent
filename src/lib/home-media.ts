import { isEquipmentCaption, type SiteContent } from './site-content';

/**
 * 둘러보기 사진 → 첫 화면 '맨 위 슬라이드'.
 * 원장님이 관리자 사진 탭에서 고르기 전(null)에는 자동으로 장비가 아닌 사진 앞에서 5장.
 * (진료 장비 사진은 src/data/equipment.ts 에 고정)
 */
type Pic = { id: string; caption: string };

export const AUTO_SLIDES = 5;

export function slideIds(content: Pick<SiteContent, 'heroSlides'>, photos: readonly Pic[]): string[] {
  if (content.heroSlides) {
    const have = new Set(photos.map((p) => p.id));
    return content.heroSlides.filter((id) => have.has(id));
  }
  return photos
    .filter((p) => !isEquipmentCaption(p.caption))
    .slice(0, AUTO_SLIDES)
    .map((p) => p.id);
}

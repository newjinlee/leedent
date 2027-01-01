import { equipmentDefaultBody, isEquipmentCaption, LIMITS, type SiteContent } from './site-content';

/**
 * 둘러보기 사진 → 첫 화면 '맨 위 슬라이드'와 '진료 장비'로 나누기.
 * 원장님이 관리자 사진 탭에서 고르기 전(null)에는 자동으로:
 * - 슬라이드: 장비가 아닌 사진 앞에서 5장 (최대치)
 * - 장비: 이름표에 CT·스캐너·엔진·미백기가 들어간 사진
 * 관리자 화면과 사이트가 같은 규칙을 써요.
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

export function equipmentList(content: Pick<SiteContent, 'equipment'>, photos: readonly Pic[]) {
  const byId = new Map(photos.map((p) => [p.id, p]));
  const items = content.equipment
    ? content.equipment.filter((e) => byId.has(e.photoId))
    : photos.filter((p) => isEquipmentCaption(p.caption)).map((p) => ({ photoId: p.id, body: '' }));
  return items.slice(0, LIMITS.equipment).map((e) => {
    const p = byId.get(e.photoId)!;
    return { photoId: e.photoId, name: p.caption, body: e.body || equipmentDefaultBody(p.caption) };
  });
}

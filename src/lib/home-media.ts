import { equipmentDefaultBody, isEquipmentCaption, LIMITS, type SiteContent } from './site-content';

/**
 * 둘러보기 사진 → 첫 화면 '맨 위 슬라이드'와 '진료 장비'로 나누기.
 * 원장님이 관리자 사진 탭에서 고르기 전(null)에는 자동으로:
 * - 슬라이드: 장비가 아닌 사진 앞에서 5장 (최대치)
 * - 장비: 이름표에 CT·자극기·레이저 등이 들어간 사진 (site-content.ts isEquipmentCaption)
 * 관리자 화면과 사이트가 같은 규칙을 써요.
 */
type Pic = { id: string; caption: string };

export const AUTO_SLIDES = 5;

export function slideIds(content: Pick<SiteContent, 'heroSlides' | 'equipment'>, photos: readonly Pic[]): string[] {
  if (content.heroSlides) {
    const have = new Set(photos.map((p) => p.id));
    return content.heroSlides.filter((id) => have.has(id));
  }
  // 장비의 두 번째 사진도 자동 슬라이드에서는 빼요
  const extra = new Set((content.equipment ?? []).flatMap((e) => e.more));
  return photos
    .filter((p) => !isEquipmentCaption(p.caption) && !extra.has(p.id))
    .slice(0, AUTO_SLIDES)
    .map((p) => p.id);
}

export function equipmentList(content: Pick<SiteContent, 'equipment'>, photos: readonly Pic[]) {
  const byId = new Map(photos.map((p) => [p.id, p]));
  const items = content.equipment
    ? content.equipment.filter((e) => byId.has(e.photoId))
    : photos.filter((p) => isEquipmentCaption(p.caption)).map((p) => ({ photoId: p.id, more: [] as string[], body: '' }));
  return items.slice(0, LIMITS.equipment).map((e) => {
    const p = byId.get(e.photoId)!;
    /** 대표 사진 + 같은 장비 사진 더 (지워진 사진은 빼요) */
    const photoIds = [e.photoId, ...e.more.filter((m) => byId.has(m))];
    return { photoId: e.photoId, photoIds, more: photoIds.slice(1), name: p.caption, body: e.body || equipmentDefaultBody(p.caption) };
  });
}

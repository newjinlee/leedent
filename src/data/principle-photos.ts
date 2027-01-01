/**
 * 첫 화면 '03 진료 원칙' 카드 배경 사진 — Unsplash 무료 사진 (카드 순서대로)
 * 사람 얼굴이 나오는 사진은 쓰지 않아요 (원장님으로 오해할 수 있어서).
 * 카드 아래에 작가 · 출처를 작게 적어요.
 */
export type PrinciplePhoto = {
  src: string;
  /** 사진에서 보여 줄 위치 (CSS object-position) */
  position: string;
  author: string;
  sourceUrl: string;
};

const unsplash = (id: string, photo: string, author: string, position: string): PrinciplePhoto => ({
  src: `https://images.unsplash.com/${photo}`,
  position,
  author,
  sourceUrl: `https://unsplash.com/photos/${id}`,
});

export const principlePhotos: PrinciplePhoto[] = [
  // 01 처음부터 끝까지 원장이 직접 — 창가의 치과 의자 한 대
  unsplash('44jaETSVX2I', 'photo-1728342057953-94bfad8f0e7e', 'Katarzyna Zygnerska', '40% 35%'),
  // 02 필요한 치료만 설명합니다 — 진료실 모니터의 파노라마 엑스레이
  unsplash('DwlC4fija6o', 'photo-1755526739866-c73f65b82f8e', 'Fr0ggy5', '50% 40%'),
  // 03 같은 자리에서 오래 — 흰 벽에 드는 햇빛
  unsplash('mjPs0heWsek', 'photo-1522123472015-2d9f7ee5608d', 'H&CO', '50% 30%'),
];

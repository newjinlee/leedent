import type { TreatmentSlug } from './clinic';

/**
 * 진료과목 실물 사진 — Unsplash 무료 사진 (2020년대에 찍은 사진)
 *
 * 고른 기준
 * - 주소가 바뀌지 않는 곳: Unsplash 사진 문서(unsplash.com/photos/<id>)와 이미지 주소(images.unsplash.com)
 * - Unsplash 라이선스: 상업적 이용 포함 무료. 출처 표기는 의무는 아니지만, 사진 아래에 작가와 출처를 적어요.
 * - 의료광고 기준(의료법 제56조): 환자 입속·치료 전후·수술 장면 사진은 쓰지 않고,
 *   보철물·모형·기구·엑스레이만 보여 줘요.
 *
 * 원장님 병원에서 직접 찍은 사진이 생기면 이 사진 대신 그걸 쓰는 게 가장 좋아요.
 */
export type TreatmentPhoto = {
  src: string;
  width: number;
  height: number;
  alt: string;
  /** 사진 아래 작은 글씨 설명 */
  caption: string;
  author: string;
  license: string;
  licenseUrl: string;
  sourceName: string;
  /** 사진 원본 문서 (출처) */
  sourceUrl: string;
};

const unsplash = (
  id: string,
  photo: string,
  author: string,
  width: number,
  height: number,
): Pick<TreatmentPhoto, 'src' | 'width' | 'height' | 'author' | 'license' | 'licenseUrl' | 'sourceName' | 'sourceUrl'> => ({
  src: `https://images.unsplash.com/${photo}`,
  width,
  height,
  author,
  license: 'Unsplash 라이선스',
  licenseUrl: 'https://unsplash.com/license',
  sourceName: 'Unsplash',
  sourceUrl: `https://unsplash.com/photos/${id}`,
});

export const treatmentPhotos: Record<TreatmentSlug, TreatmentPhoto> = {
  prosthodontics: {
    ...unsplash('q1KLbswF70Y', 'photo-1609918438269-9a4c5f8fe3a4', 'Bogdan condr', 5472, 3648),
    alt: '치아 모형의 빈자리에 맞춰 올린 도자기 크라운',
    caption: '치아 모형 위에 맞춰 올린 크라운',
  },
  implant: {
    ...unsplash('IFL9Hj6os0U', 'photo-1777444270707-850bfe730c10', 'TDG Philippines', 3648, 2736),
    alt: '잇몸뼈 속 인공 치근 위에 치아를 올린 임플란트 모형과 양옆 자연 치아',
    caption: '임플란트 모형 — 잇몸뼈 속 인공 치근과 그 위의 치아',
  },
  denture: {
    ...unsplash('4nUZl0FZM3U', 'photo-1612283104841-d1918e7666c7', 'Diana Polekhina', 4609, 2774),
    alt: '손에 든 분홍색 잇몸 부분이 있는 부분 틀니',
    caption: '부분 틀니',
  },
  general: {
    ...unsplash('R8MoN4FV5q0', 'photo-1643660527090-bea721ad71f8', 'Ozkan Guner', 5184, 3456),
    alt: '치과 기본 검사 기구: 거울, 탐침, 핀셋',
    caption: '기본 검사 기구 — 치과용 거울 · 탐침 · 핀셋',
  },
  gum: {
    ...unsplash('LO4HKJVyQjM', 'photo-1643660527217-b5e025ac642e', 'Ozkan Guner', 5184, 3456),
    alt: '끝이 가늘게 휜 스케일링·잇몸 치료 기구들',
    caption: '스케일링 · 잇몸 치료 기구',
  },
  extraction: {
    ...unsplash('KeVKEs1_RDU', 'photo-1522849696084-818b29dfe210', 'Umanoide', 4160, 3120),
    alt: '위아래 치아와 턱뼈가 한 장에 보이는 파노라마 엑스레이',
    caption: '파노라마 엑스레이 — 뽑기 전에 뿌리 모양과 위치를 확인합니다',
  },
};

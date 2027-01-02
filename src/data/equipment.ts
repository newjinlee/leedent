import type { StaticImageData } from 'next/image';
import brightCt1 from '../../public/images/equipment/bright-ct-1.jpg';
import brightCt2 from '../../public/images/equipment/bright-ct-2.jpg';
import k2Mobile1 from '../../public/images/equipment/k2-mobile-1.jpg';
import k2Mobile2 from '../../public/images/equipment/k2-mobile-2.jpg';
import onj1 from '../../public/images/equipment/onj-p702a-1.jpg';
import onj2 from '../../public/images/equipment/onj-p702a-2.jpg';

/**
 * 첫 화면 04 '진료 장비' (사진은 레포에 고정, 원장님은 관리자 '콘텐츠 수정 → 진료 장비'에서 설명만 고쳐요).
 * 사진이 없는 장비는 사이트에 안 보여요 → 사진을 public/images/equipment 에 넣고 photos 에 추가하면 나타나요.
 * 설명은 첫 문장 보철과 전문의가 보는 쓰임 + 둘째 문장 환자분이 알기 쉬운 설명. 200자까지.
 * 저주파 자극기·레이저 사진은 제품 사진(원장님 제공, 2027-01)
 * 모델명 출처: 미국 FDA GUDID(bright CT ICT-R02-1T), FDA 510(k) K200693(K2 MOBILE), 원장님 확인(P-702A)
 */
export type EquipmentSlug = 'cbct' | 'stimulator' | 'laser';

export type Equipment = {
  slug: EquipmentSlug;
  /** 카드 제목 */
  name: string;
  /** 제조사 · 모델 (제목 아래 작게) */
  model: string;
  /** 첫 장이 대표. 흰 배경 제품 사진은 fit: 'contain' (잘리지 않게) */
  photos: { src: StaticImageData; alt: string; fit?: 'cover' | 'contain' }[];
  /** 기본 설명 (원장님이 고치기 전) */
  body: string;
};

export const equipment: Equipment[] = [
  {
    slug: 'cbct',
    name: '콘빔 CT',
    model: '덴티움 bright CT (ICT-R02-1T)',
    photos: [
      { src: brightCt1, alt: '덴티움 bright CT 콘빔 CT 장비' },
      { src: brightCt2, alt: '콘빔 CT 촬영 자리 (턱 받침)' },
    ],
    body: '파노라마·CBCT 촬영으로 치근단 병소와 매복 사랑니의 신경 근접도까지 진단합니다. 잇몸뼈의 높이와 폭, 신경 위치를 3차원으로 확인해 임플란트와 발치 계획을 미리 세웁니다.',
  },
  {
    slug: 'stimulator',
    name: '저주파 자극기',
    model: 'ONJ P-702A',
    photos: [
      { src: onj1, alt: 'ONJ P-702A 저주파 자극기 본체', fit: 'contain' },
      { src: onj2, alt: 'ONJ P-702A 저주파 자극기와 전극 선', fit: 'contain' },
    ],
    body: '저작근의 과긴장과 통증을 줄여 보철 교합 조정 전후 하악 위치를 안정시킵니다. 약한 저주파 자극으로 뭉친 턱 근육을 풀어, 턱이 아프거나 입을 벌리기 불편한 증상을 덜어 줍니다.',
  },
  {
    slug: 'laser',
    name: '반도체 레이저',
    model: '휴레이저 K2 Mobile',
    photos: [
      { src: k2Mobile1, alt: '휴레이저 K2 Mobile 무선 반도체 레이저와 충전 거치대', fit: 'contain' },
      { src: k2Mobile2, alt: '휴레이저 K2 Mobile 레이저 손잡이', fit: 'contain' },
    ],
    body: '레이저 치은절제로 크라운 변연을 노출해 정밀 인상을 돕고, 출혈을 줄여 시야를 확보합니다. 잇몸을 자르면서 바로 지혈해, 씌우기 전 잇몸 다듬기와 임플란트 잇몸 수술을 깔끔하게 마칩니다.',
  },
];

/** 사이트에 보일 장비 (사진이 있는 것만) */
export const shownEquipment = equipment.filter((e) => e.photos.length > 0);

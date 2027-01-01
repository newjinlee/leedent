import type { TreatmentSlug } from './clinic';

/**
 * 진료과목 실물 사진 — 위키미디어 공용(Wikimedia Commons)의 자유 이용 사진
 *
 * 고른 기준
 * - 주소가 바뀌지 않는 곳: 위키미디어 공용 파일 문서(commons.wikimedia.org/wiki/File:…)
 * - 누구나 쓸 수 있는 허락(CC BY / CC BY-SA)이 붙은 사진만, 지은이·허락 조건을 사진 아래에 적어요.
 * - 의료광고 기준(의료법 제56조): 환자 입속·치료 전후·수술 장면 사진은 쓰지 않고,
 *   보철물·모형·기구만 보여 줘요. 사진은 자르거나 고치지 않고 그대로 보여 줘요.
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
  license: 'CC BY 4.0' | 'CC BY-SA 3.0' | 'CC BY-SA 4.0';
  licenseUrl: string;
  /** 위키미디어 공용 파일 문서 (출처) */
  sourceUrl: string;
};

const CC = {
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/deed.ko',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/deed.ko',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/deed.ko',
} as const;

const commons = (hash: string, file: string) => `https://upload.wikimedia.org/wikipedia/commons/${hash}/${file}`;
const page = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;

export const treatmentPhotos: Record<TreatmentSlug, TreatmentPhoto> = {
  prosthodontics: {
    src: commons('9/9b', 'Korony_protetyczne.jpg'),
    width: 1397,
    height: 857,
    alt: '치아 모형 위에 올린 앞니 크라운 두 개',
    caption: '치아 모형 위의 크라운 (전부 도자기 크라운 · 금속 도재 크라운)',
    author: 'CIROCKI',
    license: 'CC BY-SA 3.0',
    licenseUrl: CC['CC BY-SA 3.0'],
    sourceUrl: page('Korony_protetyczne.jpg'),
  },
  implant: {
    src: commons('d/d8', 'Dental_implants.jpg'),
    width: 2867,
    height: 2158,
    alt: '투명한 턱뼈 모형 속에 심은 임플란트와 그 위에 연결한 치아',
    caption: '턱뼈 모형에 심은 임플란트 (독일 박물관 전시품)',
    author: 'Tiia Monto',
    license: 'CC BY 4.0',
    licenseUrl: CC['CC BY 4.0'],
    sourceUrl: page('Dental_implants.jpg'),
  },
  denture: {
    src: commons('1/13', 'Oberkiefer_Totalprothese_in_Wachs_aufgestellt_zur_Einprobe_20090714_002.JPG'),
    width: 4272,
    height: 2848,
    alt: '석고 모형 위에 만든 위턱 전체 틀니, 앞에서 본 모습',
    caption: '위턱 전체 틀니 — 맞춰 보기 단계의 모형',
    author: 'Politikaner',
    license: 'CC BY-SA 3.0',
    licenseUrl: CC['CC BY-SA 3.0'],
    sourceUrl: page('Oberkiefer_Totalprothese_in_Wachs_aufgestellt_zur_Einprobe_20090714_002.JPG'),
  },
  general: {
    src: commons('e/e5', 'Odontologia_Clinica.jpg'),
    width: 2048,
    height: 1536,
    alt: '치과 기본 검사 기구: 거울, 탐침, 핀셋',
    caption: '기본 검사 기구 — 치과용 거울 · 탐침 · 핀셋',
    author: 'Geisson Soares',
    license: 'CC BY-SA 3.0',
    licenseUrl: CC['CC BY-SA 3.0'],
    sourceUrl: page('Odontologia_Clinica.jpg'),
  },
  gum: {
    src: commons('a/aa', 'Curettes.jpg'),
    width: 3129,
    height: 1580,
    alt: '잇몸 치료에 쓰는 끝이 가는 기구(큐렛) 여러 개',
    caption: '잇몸 치료 기구 — 잇몸 속 치석을 긁어내는 큐렛',
    author: 'Milenafoto',
    license: 'CC BY-SA 3.0',
    licenseUrl: CC['CC BY-SA 3.0'],
    sourceUrl: page('Curettes.jpg'),
  },
  extraction: {
    src: commons('3/38', 'Dental_extraction_forceps.jpg'),
    width: 1246,
    height: 1030,
    alt: '소독포 위에 나란히 놓인 발치용 겸자',
    caption: '발치 기구 — 위턱 치아용 겸자',
    author: 'Revolver00870',
    license: 'CC BY-SA 4.0',
    licenseUrl: CC['CC BY-SA 4.0'],
    sourceUrl: page('Dental_extraction_forceps.jpg'),
  },
};

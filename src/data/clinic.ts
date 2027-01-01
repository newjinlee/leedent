/**
 * 병원 기본 정보. 전화번호·진료시간·주소가 바뀌면 이 파일만 고치면 돼요.
 * 출처와 확인 상태는 research/clinic-info.md 참고.
 */

export type DayHours =
  | { day: string; closed: true; note?: string }
  | { day: string; closed?: false; open: string; close: string; lunch?: string };

export const clinic = {
  name: '이종석치과의원',
  shortName: '이종석치과',
  nameEn: "Dr. Lee's Dental Clinic",
  slogan: '가족에게 권하지 않을 치료는 환자분들에게 권하지 않습니다.',
  headline: '치과보철과 전문의 이종석치과',
  openedYear: 2002,
  doctor: {
    name: '이종석',
    title: '대표원장',
    specialty: '치과보철과 전문의',
    /**
     * 약력: 원장님 인터뷰(2027-01-01)로 확인. 외래교수는 지금도 임용 중.
     * 학회 '인정의'는 법적 근거가 없는 명칭이라 의료광고에 쓰지 않아요 (의료법 제56조 제2항 제9호).
     */
    reviewed: true,
    highlights: ['치과보철과 전문의', '2002년 개원부터 직접 진료', '연세대학교 치과대학 치의학박사', '연세대학교 치과대학 외래교수'],
    career: [
      { group: '자격', items: ['치과보철과 전문의'] },
      {
        group: '학력 · 수련',
        items: ['경희대학교 치과대학 졸업 (1996)', '연세대학교 치과대학 치의학박사', '고려대학교 의료원 치과보철과 인턴 · 레지던트'],
      },
      {
        group: '현직',
        items: [
          '연세대학교 치과대학 외래교수',
          '고려대학교 의과대학 치과학교실 외래교수',
          '고려대학교 임상치의학연구소 외래교수',
        ],
      },
      {
        group: '학회',
        items: ['대한치과보철학회 정회원', '아시아임플란트학회 정회원', '대한구강악안면임플란트학회 평생회원'],
      },
    ],
  },
  phone: '031-572-0842',
  phoneHref: 'tel:0315720842',
  address: {
    road: '경기 남양주시 진접읍 장현천로 28 우경메디플라자 6층 602호',
    short: '남양주 진접읍 장현천로 28, 6층',
    jibun: '경기 남양주시 진접읍 장현리 350-1 우경메디플라자 602호',
    lat: 37.71917870124609,
    lng: 127.18385426866499,
  },
  hours: [
    { day: '월', open: '09:30', close: '18:00', lunch: '13:00 - 14:00' },
    { day: '화', open: '09:30', close: '18:00', lunch: '13:00 - 14:00' },
    { day: '수', open: '09:30', close: '18:00', lunch: '13:00 - 14:00' },
    { day: '목', closed: true, note: '정기 휴진' },
    { day: '금', open: '09:30', close: '18:00', lunch: '13:00 - 14:00' },
    { day: '토', open: '09:30', close: '13:00' },
    { day: '일·공휴일', closed: true },
  ] satisfies DayHours[],
  hoursSummary: {
    weekday: '평일 09:30 - 18:00',
    saturday: '토요일 09:30 - 13:00',
    lunch: '점심 13:00 - 14:00',
    closed: '목요일 · 일요일 · 공휴일 휴진',
  },
  reservationNote: '예약 환자를 먼저 진료합니다. 예약 없이 내원하셔도 진료받으실 수 있으나 대기 시간이 생길 수 있습니다.',
  /** 진료 원칙: 슬로건을 풀어 쓴 약속 (원장님 검수 필요) */
  principles: [
    {
      // 2027-01-01: '원장이 직접'은 첫 화면 01 제목과 겹쳐서, 보철과 전문의만의 내용으로 바꿈
      title: '모양보다 맞물림을 먼저 봅니다',
      body: '씌우는 치아 하나도 위아래 맞물림과 씹는 힘의 배분, 턱관절 움직임까지 함께 살펴 맞춥니다.',
    },
    {
      title: '필요한 치료만 설명합니다',
      body: '검사 결과를 보여 드리고, 지금 하지 않아도 되는 치료는 그렇다고 말씀드립니다.',
    },
    {
      title: '같은 자리에서 오래',
      body: '2002년 개원 이후 한 원장이 진료해 왔습니다. 10년, 20년 넘게 찾아 주시는 분들이 계십니다.',
    },
  ],
  parking: [
    '건물 지하 1층 기계식 주차장 3시간 무료',
    '수입차·대형차는 농협 하나로마트 뒤편 장현교회 별관(공감과 공간) 주차장 이용',
    '기계식 주차장에 들어가는 차종은 전화로 문의해 주세요',
  ],
  /** 건물·진료실 이용 (원장님 인터뷰 2027-01-01) */
  access: ['건물 내 엘리베이터 이용 가능', '휠체어로 진료실까지 이동 가능'],
  transit: {
    bus: '1, 23, 3-1번 버스 → 진접농협 정류장 하차',
    subway: '4호선 오남역에서 약 1.7km',
  },
  // 예약은 전화로만 받아요 (네이버 예약 미운영)
  links: {
    naverPlace: 'https://naver.me/xdMN8J6P',
    naverCafe: 'https://cafe.naver.com/leedent2875',
    kakaoMapTo:
      'https://map.kakao.com/link/to/이종석치과의원,37.71917870124609,127.18385426866499',
    kakaoMap:
      'https://map.kakao.com/link/map/이종석치과의원,37.71917870124609,127.18385426866499',
  },
  /** 원내 사진 (직접 촬영, research/assets/photos) */
  spaces: [
    { src: '/images/space/room-wide.jpg', alt: '원형 무늬 유리 칸막이로 나뉜 진료실과 유닛체어들', caption: '진료실', w: 1536, h: 1024 },
    { src: '/images/space/unit-chair.jpg', alt: '우드 블라인드 앞에 놓인 흰색 유닛체어와 진료 장비', caption: '유닛체어', w: 1536, h: 1024 },
    { src: '/images/space/reception.jpg', alt: '보철과 전문의 이종석치과 사인월이 보이는 접수대', caption: '접수 · 안내', w: 1536, h: 1024 },
    { src: '/images/space/waiting.jpg', alt: '검정 가죽 소파가 둘러 놓인 넓은 대기실', caption: '대기실', w: 1536, h: 1024 },
    { src: '/images/space/cbct.jpg', alt: '덴티움 bright CT 콘빔CT 촬영 장비', caption: '콘빔CT · 덴티움 bright CT', w: 1600, h: 1067 },
    { src: '/images/space/surgery.jpg', alt: '수술용 조명과 모니터가 있는 수술실', caption: '수술실', w: 1536, h: 1024 },
    { src: '/images/space/xray.jpg', alt: '진료실 벽 모니터에 띄운 파노라마 엑스레이', caption: '엑스레이 판독', w: 1536, h: 1024 },
    { src: '/images/space/hallway.jpg', alt: '반투명 유리 벽이 이어진 밝은 복도', caption: '복도', w: 1536, h: 1024 },
    { src: '/images/space/powder-room.jpg', alt: '검정 세면볼이 놓인 파우더룸', caption: '파우더룸', w: 1536, h: 1024 },
  ],
  business: {
    representative: '이종석',
    registrationNumber: '132-90-79727',
  },
} as const;

export type NavItem = {
  label: string;
  href: string;
  children?: { label: string; href: string; description?: string }[];
};

export const treatments = [
  { slug: 'prosthodontics', label: '보철', description: '크라운 · 인레이 · 올세라믹' },
  { slug: 'implant', label: '임플란트', description: '콘빔CT 정밀 진단' },
  { slug: 'denture', label: '틀니', description: '전체 · 부분 틀니' },
  { slug: 'general', label: '일반 진료', description: '충치 · 신경치료' },
  { slug: 'gum', label: '잇몸 치료', description: '스케일링 · 잇몸 관리' },
  { slug: 'extraction', label: '사랑니 · 발치', description: '매복 사랑니 · 일반 발치' },
] as const;

export type TreatmentSlug = (typeof treatments)[number]['slug'];

export const navigation: NavItem[] = [
  {
    label: '병원 소개',
    href: '/about/doctor',
    children: [
      { label: '원장 소개', href: '/about/doctor', description: '치과보철과 전문의' },
      { label: '둘러보기 · 장비', href: '/about/gallery', description: '진료실과 콘빔CT' },
    ],
  },
  {
    label: '진료과목',
    href: '/treatments',
    children: treatments.map((t) => ({
      label: t.label,
      href: `/treatments/${t.slug}`,
      description: t.description,
    })),
  },
  { label: '진료 안내', href: '/guide' },
  { label: '오시는 길', href: '/location' },
];

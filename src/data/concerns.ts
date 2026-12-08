import type { TreatmentSlug } from './clinic';

/**
 * 메인 '고민별로 찾기' 탭 내용.
 * 의료광고 기준: 효과 보장·최상급 표현 없이 '확인하는 것'과 '상담하는 방식'만 적어요.
 * reviewed: 원장님 검수 전 (false)
 */
export type Concern = {
  id: string;
  /** 탭 버튼 문구 (질문형) */
  question: string;
  /** 패널 제목 */
  title: string;
  body: string;
  /** 진료실에서 먼저 확인하는 것 */
  checks: string[];
  related: { slug: TreatmentSlug; label: string }[];
  note?: { text: string; href: string; linkLabel: string };
};

export const concernsReviewed = false;

export const concerns: Concern[] = [
  {
    id: 'loose-denture',
    question: '틀니가 자꾸 빠지거나 아프다면?',
    title: '틀니가 맞지 않는 이유부터 확인합니다',
    body: '틀니는 오래 쓰면 잇몸뼈가 줄거나 틀니가 닳아서 맞지 않게 됩니다. 조정이나 수리로 충분한지, 새로 맞추는 게 나은지 직접 보고 설명드립니다.',
    checks: ['잇몸과 잇몸뼈의 변화', '틀니가 닳거나 깨진 곳', '씹을 때 아픈 위치'],
    related: [
      { slug: 'denture', label: '틀니' },
      { slug: 'implant', label: '임플란트' },
    ],
    note: { text: '만 65세 이상은 틀니 건강보험이 적용될 수 있습니다.', href: '/guide#insurance-heading', linkLabel: '건강보험 기준 보기' },
  },
  {
    id: 'missing-teeth',
    question: '치아가 여러 개 빠졌다면?',
    title: '임플란트, 브릿지, 부분틀니를 함께 비교합니다',
    body: '빠진 치아의 수와 위치, 남은 치아와 잇몸뼈 상태에 따라 맞는 방법이 다릅니다. 각각의 장단점과 기간을 비교해서 설명드리고, 고르시는 건 환자분입니다.',
    checks: ['빠진 치아의 수와 위치', '양옆 치아의 상태', '잇몸뼈의 높이와 폭 (콘빔CT)'],
    related: [
      { slug: 'implant', label: '임플란트' },
      { slug: 'prosthodontics', label: '보철 (브릿지)' },
      { slug: 'denture', label: '부분틀니' },
    ],
  },
  {
    id: 'old-crown',
    question: '씌운 치아가 오래되었다면?',
    title: '다시 씌워야 하는지, 그대로 써도 되는지 확인합니다',
    body: '오래된 크라운은 틈이 생기거나 안쪽에 충치가 생길 수 있습니다. 시리거나 냄새가 나거나 흔들린다면 한 번 보시는 게 좋습니다. 문제가 없으면 그대로 두셔도 된다고 말씀드립니다.',
    checks: ['크라운 가장자리의 틈', '안쪽 충치와 신경 상태', '맞물리는 치아와의 높이'],
    related: [
      { slug: 'prosthodontics', label: '보철' },
      { slug: 'general', label: '일반 진료' },
    ],
  },
  {
    id: 'implant-worry',
    question: '임플란트가 걱정된다면?',
    title: '나이와 건강 상태를 먼저 듣고 결정합니다',
    body: '당뇨나 고혈압이 있으시거나 드시는 약이 있다면 상담 때 꼭 알려 주세요. 잇몸뼈 상태를 콘빔CT로 확인한 뒤, 지금 하셔도 되는지와 준비가 필요한지를 설명드립니다.',
    checks: ['전신 질환과 복용 중인 약', '잇몸뼈의 양 (뼈이식 필요 여부)', '치료 기간과 내원 횟수'],
    related: [{ slug: 'implant', label: '임플란트' }],
    note: { text: '만 65세 이상은 임플란트 건강보험이 평생 2개까지 적용될 수 있습니다.', href: '/guide#insurance-heading', linkLabel: '건강보험 기준 보기' },
  },
];

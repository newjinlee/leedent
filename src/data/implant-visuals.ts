/**
 * 임플란트 페이지 도식에 쓰는 일정 (원장님 인터뷰 2027-01-01).
 * 발치 후 바로 식립하는 경우의 보통 일정이에요. 사람마다 달라질 수 있어 화면에도 그렇게 적어요.
 */
export const implantVisits = [
  { when: '첫 내원', title: '발치 · 식립', detail: 'CT 진단 후 임플란트 식립' },
  { when: '다음 날', title: '경과 확인 · 소독', detail: '원장이 직접 연락드려 확인' },
  { when: '7일 뒤', title: '실밥 제거', detail: '식립 부위 회복 확인' },
  { when: '약 3개월', title: '최종 보철', detail: '골유착 후 보철물 연결' },
] as const;

export const implantVisitsNote = '발치 후 바로 식립하는 경우의 보통 일정입니다. 잇몸뼈 상태에 따라 기간과 내원 횟수가 달라질 수 있습니다.';

/** 식립 후 정기 검진 시점 */
export const implantCheckups = ['식립', '1개월', '3개월', '6개월', '1년', '이후 매년'] as const;
export const implantWarranty = { years: 10, condition: '정기 검진을 받으신 경우' } as const;

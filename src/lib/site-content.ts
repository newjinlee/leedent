import { equipment as equipmentData, type EquipmentSlug } from '@/data/equipment';
import { concerns as concernData } from '@/data/concerns';
import { clinic, treatments, type DayHours, type TreatmentSlug } from '@/data/clinic';
import { treatmentContents } from '@/data/treatments-content';
import { BANNED_CREDENTIAL, LEGACY, OLD_PRINCIPLE_1, V1, upgrade } from './content-upgrades';

/**
 * 원장님이 /admin '문구 수정'에서 고칠 수 있는 내용.
 * 저장소: Firestore 'content/site' 문서의 json 필드 (문자열 하나에 전체를 담아요).
 *
 * 기본값은 지금 코드에 있는 문구(clinic.ts, treatments-content.ts)예요.
 * 저장된 값은 칸마다 형식·글자 수를 검사해서, 비었거나 이상한 칸은 기본값으로 보여줘요.
 * → 데이터가 깨져도 사이트가 무너지지 않아요.
 */

/* ───────── 타입 ───────── */

/** 하루 진료시간. 배열 순서는 Date.getDay() 와 같아요: 0=일 … 6=토 */
export type HoursDay = {
  closed: boolean;
  open: string;
  close: string;
  /** 점심시간 없으면 '' */
  lunchStart: string;
  lunchEnd: string;
  /** 휴진일에 보여줄 말 (예: 정기 휴진) */
  note: string;
};

export type Pair = { title: string; body: string };

export type TreatmentText = {
  /** 목록·메뉴에 보이는 짧은 설명 */
  description: string;
  headline: string;
  intro: string[];
  forWho: string[];
  steps: Pair[];
  notes: string[];
  faq: Pair[];
  /** 보증·점검 일정 (비어 있으면 페이지에 안 보여요) */
  care: Pair[];
  /** 종류 한눈에 보기 (보철: 크라운·인레이·브릿지…, 비어 있으면 안 보여요) */
  kinds: Pair[];
};

/** 첫 화면 숫자 띠: 큰 글씨(value) + 설명(label) */
export type Fact = { value: string; label: string };

/**
 * 휴진 규칙 (원장님이 /admin '휴진 관리'에서 바꿔요)
 * - holidayWeekOpen: 월~금에 공휴일이 있는 주에는 정기 휴진 요일(목)에도 진료할지
 * - overrides: 날짜별로 직접 바꾼 것. 'open' = 원래 쉬는 날인데 진료, 'closed' = 원래 진료일인데 휴진 (팝업 없이)
 */
export type ScheduleRules = {
  holidayWeekOpen: boolean;
  overrides: Record<string, 'open' | 'closed'>;
};

/**
 * 이번 달 진료 안내 팝업 (원장님이 /admin '진료시간 · 휴진' 탭에서 켜요)
 * - off: 안 띄움 / month: 정한 달(month)에만 / always: 매달 그 달 안내를 계속
 * - message: 팝업 맨 위에 보일 원장님 한마디 (비워도 돼요)
 */
export type MonthNotice = {
  mode: 'off' | 'month' | 'always';
  /** mode 가 month 일 때 'YYYY-MM' */
  month: string;
  message: string;
};


export type ProsthodontistText = {
  definition: string;
  path: Pair[];
  focus: string[];
  /** 원장 한 줄 (수련 병원 등) */
  doctorLine: string;
};

export type ConcernText = {
  question: string;
  title: string;
  body: string;
  /** 진료실에서 먼저 확인하는 것 3개 */
  checks: string[];
  /** 건강보험 한 줄 (없으면 빈 칸) */
  note: string;
};

export type SiteContent = {
  hours: HoursDay[];
  schedule: ScheduleRules;
  monthNotice: MonthNotice;
  /**
   * 첫 화면 맨 위 슬라이드에 넣을 사진 (둘러보기 사진 id, 아트월 다음부터 순서대로).
   * null 이면 자동: 장비가 아닌 사진 앞에서 5장
   */
  heroSlides: string[] | null;
  /** 첫 화면 04 '진료 장비' 설명 (장비·사진은 src/data/equipment.ts 에 고정, 글만 원장님이 고쳐요) */
  equipmentText: Record<EquipmentSlug, string>;
  /** '치과보철과 전문의란?' (첫 화면 01 · 보철 진료 · 원장 소개). 수련 과정은 1~6단계 */
  prosthodontist: ProsthodontistText;
  /** 첫 화면 02 '고민별로 찾기' 4개 (관련 진료 링크는 src/data/concerns.ts 에 고정) */
  concerns: ConcernText[];
  hero: { title: string; lead: string };
  slogan: string;
  share: { title: string; description: string };
  doctor: {
    greeting: string;
    highlights: string[];
    career: { group: string; items: string[] }[];
  };
  principles: Pair[];
  /** 첫 화면 원장 소개 아래 숫자 띠 */
  facts: Fact[];
  /** 진료 안내 '치료 후 관리' */
  aftercare: Pair[];
  treatments: Record<TreatmentSlug, TreatmentText>;
};

/* ───────── 글자 수 제한 (관리자 화면과 검사에서 같이 써요) ───────── */

export const LIMITS = {
  heroTitleLine: 22,
  heroTitleLines: 2,
  heroLead: 80,
  slogan: 60,
  shareTitle: 40,
  shareDescription: 80,
  greeting: 400,
  highlight: 30,
  highlights: 6,
  careerGroup: 15,
  careerGroups: 6,
  careerItem: 40,
  careerItems: 8,
  principleTitle: 20,
  principleBody: 90,
  description: 24,
  headline: 60,
  intro: 200,
  intros: 4,
  forWho: 60,
  forWhos: 8,
  stepTitle: 24,
  stepBody: 160,
  steps: 6,
  note: 120,
  notes: 8,
  faqQ: 60,
  faqA: 300,
  faqs: 8,
  careTitle: 24,
  careBody: 160,
  cares: 4,
  kindTitle: 20,
  kindBody: 140,
  kinds: 6,
  factValue: 12,
  factLabel: 24,
  facts: 4,
  aftercareTitle: 20,
  aftercareBody: 160,
  aftercares: 6,
  dayNote: 12,
  monthNoticeMessage: 120,
  heroSlides: 5,
  equipmentBody: 200,
  prosDefinition: 120,
  prosPathTitle: 20,
  prosPathBody: 40,
  prosPaths: 6,
  prosFocus: 16,
  prosFocuses: 6,
  prosDoctorLine: 80,
  concernQuestion: 24,
  concernTitle: 36,
  concernBody: 200,
  concernCheck: 30,
  concernChecks: 3,
  concernNote: 60,
  overrides: 400,
} as const;

export const DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'] as const;
/** 화면에 보여주는 순서: 월 → 토 → 일 */
export const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/* ───────── 기본값: 지금 코드의 문구 ───────── */

const ROW_LABEL = ['일·공휴일', '월', '화', '수', '목', '금', '토'];

function defaultHours(): HoursDay[] {
  const rows: readonly DayHours[] = clinic.hours;
  return ROW_LABEL.map((label) => {
    const r = rows.find((h) => h.day === label)!;
    if (r.closed) return { closed: true, open: '09:30', close: '18:00', lunchStart: '', lunchEnd: '', note: r.note ?? '' };
    const [ls = '', le = ''] = r.lunch ? r.lunch.split(' - ') : [];
    return { closed: false, open: r.open, close: r.close, lunchStart: ls, lunchEnd: le, note: '' };
  });
}

export const DEFAULT_SCHEDULE: ScheduleRules = { holidayWeekOpen: true, overrides: {} };

export const DEFAULT_CONTENT: SiteContent = {
  hours: defaultHours(),
  schedule: DEFAULT_SCHEDULE,
  monthNotice: { mode: 'off', month: '', message: '' },
  heroSlides: null,
  equipmentText: Object.fromEntries(equipmentData.map((e) => [e.slug, e.body])) as Record<EquipmentSlug, string>,
  prosthodontist: {
    definition: '치아를 잃었거나 크게 상했을 때 씹는 기능과 모양을 되살리는 치료, 즉 보철을 전문으로 수련한 치과의사입니다.',
    path: [
      { title: '치과대학 졸업', body: '치과의사 국가시험 합격, 면허 취득' },
      { title: '인턴 1년', body: '수련치과병원에서 치과 진료 전반 수련' },
      { title: '레지던트 3년', body: '치과보철과에서 보철 진료 전문 수련' },
      { title: '전문의 시험', body: '합격하면 보건복지부 인정 치과보철과 전문의' },
    ],
    focus: ['씹는 힘의 배분', '위아래 맞물림(교합)', '턱관절 움직임', '발음', '치아 모양과 색'],
    doctorLine: '고려대학교 의료원에서 치과보철과 인턴 · 레지던트 과정을 마친 치과보철과 전문의입니다.',
  },
  concerns: concernData.map((c) => ({ question: c.question, title: c.title, body: c.body, checks: c.checks, note: c.note?.text ?? '' })),
  hero: {
    title: '가족에게 권하지 않을 치료는\n환자분들에게 권하지 않습니다',
    lead: `${clinic.doctor.specialty} ${clinic.doctor.name} 원장이 상담부터 치료 마무리까지 직접 진료합니다.`,
  },
  slogan: clinic.slogan,
  share: {
    title: `치과보철과 전문의 ${clinic.name}`,
    description: '경기도 남양주시 진접읍 장현천로 28 우경메디플라자 6층 602호',
  },
  doctor: {
    greeting: `${clinic.openedYear}년 진접에 문을 연 이후, 원장이 바뀐 적 없이 지금까지 직접 진료하고 있습니다. 상담부터 치료 마무리까지 직접 살피고, 꼭 필요한 치료만 말씀드립니다.`,
    highlights: [...clinic.doctor.highlights],
    career: clinic.doctor.career.map((c) => ({ group: c.group, items: [...c.items] })),
  },
  principles: clinic.principles.map((p) => ({ title: p.title, body: p.body })),
  facts: [
    { value: `${clinic.openedYear}년 개원`, label: '개원부터 지금까지 한 원장 진료' },
    { value: '1997년부터', label: '원장 임플란트 수술 경력' },
    { value: '연 300여 개', label: '임플란트 식립 (2026년 기준)' },
    { value: '10년 보증', label: '임플란트 (정기 검진 시)' },
  ],
  aftercare: [
    { title: '정기 검진', body: '구강 상태에 따라 1~3개월 간격으로 검진하며, 검진 시기에 맞춰 문자로 안내드립니다. 검진 때 스케일링도 함께 진행합니다.' },
    { title: '임플란트 검진', body: '식립 후 1개월 · 3개월 · 6개월, 이후 1년마다 검진합니다. 정기 검진을 받으시면 10년간 보증해 드립니다.' },
    { title: '수술 후 연락', body: '발치·임플란트 수술 다음 날 직접 연락드려 경과를 확인합니다. 진료시간 외에는 수술 당일 안내해 드린 연락처로 연락해 주세요.' },
    { title: '응급 상황', body: '응급 처치가 필요한 경우 고려대학교 의료원으로 의뢰합니다.' },
    { title: '서류 · 결제', body: '실손보험 청구 서류는 진료 당일 바로 발급해 드리며, 카드 무이자 할부도 가능합니다.' },
  ],
  treatments: Object.fromEntries(
    treatments.map((t) => {
      const c = treatmentContents[t.slug];
      return [
        t.slug,
        {
          description: t.description,
          headline: c.headline,
          intro: [...c.intro],
          forWho: [...c.forWho],
          steps: c.steps.map((s) => ({ title: s.title, body: s.body })),
          notes: [...c.notes],
          faq: c.faq.map((f) => ({ title: f.q, body: f.a })),
          care: (c.care ?? []).map((x) => ({ title: x.title, body: x.body })),
          kinds: (c.kinds ?? []).map((x) => ({ title: x.title, body: x.body })),
        },
      ];
    }),
  ) as Record<TreatmentSlug, TreatmentText>,
};

/* ───────── 검사: 저장된 값 → 안전한 값 ───────── */

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

/** 앞뒤 공백 정리 + 길이 검사. 통과 못 하면 null */
function str(v: unknown, max: number, { allowEmpty = false } = {}): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(/\r/g, '').trim();
  if (!allowEmpty && !s) return null;
  return s.length <= max ? s : null;
}

function strList(v: unknown, maxLen: number, maxItems: number, { allowEmpty = false } = {}): string[] | null {
  if (!Array.isArray(v)) return null;
  const list = v.map((x) => str(x, maxLen)).filter((x): x is string => x !== null).slice(0, maxItems);
  if (!allowEmpty && list.length === 0) return null;
  return list;
}

function pairList(v: unknown, tMax: number, bMax: number, maxItems: number, { allowEmpty = false } = {}): Pair[] | null {
  if (!Array.isArray(v)) return null;
  const list = v
    .map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      const title = str(o.title, tMax);
      const body = str(o.body, bMax);
      return title && body ? { title, body } : null;
    })
    .filter((x): x is Pair => x !== null)
    .slice(0, maxItems);
  if (!allowEmpty && list.length === 0) return null;
  return list;
}

/** 하루 진료시간이 말이 되는지 (여는 시간 < 닫는 시간, 점심은 그 사이) */
export function validDay(d: HoursDay): boolean {
  if (d.closed) return true;
  if (!TIME.test(d.open) || !TIME.test(d.close) || toMin(d.open) >= toMin(d.close)) return false;
  if (!d.lunchStart && !d.lunchEnd) return true;
  return (
    TIME.test(d.lunchStart) &&
    TIME.test(d.lunchEnd) &&
    toMin(d.open) < toMin(d.lunchStart) &&
    toMin(d.lunchStart) < toMin(d.lunchEnd) &&
    toMin(d.lunchEnd) < toMin(d.close)
  );
}

function hoursOf(v: unknown): HoursDay[] {
  const fallback = DEFAULT_CONTENT.hours;
  if (!Array.isArray(v) || v.length !== 7) return fallback;
  return v.map((x, i) => {
    const o = (x ?? {}) as Record<string, unknown>;
    const day: HoursDay = {
      closed: o.closed === true,
      open: typeof o.open === 'string' ? o.open : '',
      close: typeof o.close === 'string' ? o.close : '',
      lunchStart: typeof o.lunchStart === 'string' ? o.lunchStart : '',
      lunchEnd: typeof o.lunchEnd === 'string' ? o.lunchEnd : '',
      note: str(o.note, LIMITS.dayNote, { allowEmpty: true }) ?? '',
    };
    return validDay(day) ? day : fallback[i];
  });
}

export function scheduleOf(v: unknown): ScheduleRules {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const raw = (o.overrides && typeof o.overrides === 'object' ? o.overrides : {}) as Record<string, unknown>;
  const overrides = Object.fromEntries(
    Object.entries(raw)
      .filter(([k, val]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && (val === 'open' || val === 'closed'))
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, LIMITS.overrides),
  ) as ScheduleRules['overrides'];
  return { holidayWeekOpen: o.holidayWeekOpen !== false, overrides };
}

function heroTitleOf(v: unknown): string | null {
  const s = str(v, LIMITS.heroTitleLine * LIMITS.heroTitleLines + 1);
  if (!s) return null;
  const lines = s.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length > LIMITS.heroTitleLines || lines.some((l) => l.length > LIMITS.heroTitleLine)) return null;
  return lines.join('\n');
}

function factsOf(v: unknown): Fact[] | null {
  if (!Array.isArray(v)) return null;
  const list = v
    .map((x) => {
      const o = (x ?? {}) as Record<string, unknown>;
      const value = str(o.value, LIMITS.factValue);
      const label = str(o.label, LIMITS.factLabel);
      return value && label ? { value, label } : null;
    })
    .filter((x): x is Fact => x !== null)
    .slice(0, LIMITS.facts);
  return list.length ? list : null;
}

/** 저장된 JSON(무엇이든) → 화면에 써도 안전한 SiteContent */
function monthNoticeOf(v: unknown): MonthNotice {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const mode = o.mode === 'month' || o.mode === 'always' ? o.mode : 'off';
  const month = typeof o.month === 'string' && /^\d{4}-\d{2}$/.test(o.month) ? o.month : '';
  const message = str(o.message, LIMITS.monthNoticeMessage, { allowEmpty: true }) ?? '';
  // '이번 달만'인데 달이 없으면 안 띄워요
  return { mode: mode === 'month' && !month ? 'off' : mode, month, message };
}

const PHOTO_ID = /^[\w/.-]{1,120}$/;

function heroSlidesOf(v: unknown): string[] | null {
  if (!Array.isArray(v)) return null;
  return [...new Set(v.filter((x): x is string => typeof x === 'string' && PHOTO_ID.test(x)))].slice(0, LIMITS.heroSlides);
}

/** 전문의란 카드: 비었으면 기본 문구 */
function prosthodontistOf(v: unknown): ProsthodontistText {
  const d = DEFAULT_CONTENT.prosthodontist;
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const path = pairList(o.path, LIMITS.prosPathTitle, LIMITS.prosPathBody, LIMITS.prosPaths);
  return {
    definition: str(o.definition, LIMITS.prosDefinition) ?? d.definition,
    path: path && path.length ? path : d.path,
    focus: strList(o.focus, LIMITS.prosFocus, LIMITS.prosFocuses) ?? d.focus,
    doctorLine: str(o.doctorLine, LIMITS.prosDoctorLine) ?? d.doctorLine,
  };
}

/** 고민별로 찾기: 4개 고정, 칸마다 비었으면 기본 문구 (건강보험 한 줄은 비워도 돼요) */
function concernsOf(v: unknown): ConcernText[] {
  const list = Array.isArray(v) ? v : [];
  return DEFAULT_CONTENT.concerns.map((d, i) => {
    const o = (list[i] && typeof list[i] === 'object' ? list[i] : {}) as Record<string, unknown>;
    const checks = strList(o.checks, LIMITS.concernCheck, LIMITS.concernChecks);
    return {
      question: str(o.question, LIMITS.concernQuestion) ?? d.question,
      title: str(o.title, LIMITS.concernTitle) ?? d.title,
      body: str(o.body, LIMITS.concernBody) ?? d.body,
      checks: checks && checks.length === LIMITS.concernChecks ? checks : d.checks,
      note: typeof o.note === 'string' ? (str(o.note, LIMITS.concernNote, { allowEmpty: true }) ?? d.note) : d.note,
    };
  });
}

/** 장비 설명: 아는 장비만, 200자. 비었거나 없으면 기본 설명 */
function equipmentTextOf(v: unknown): Record<EquipmentSlug, string> {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return Object.fromEntries(
    equipmentData.map((e) => [e.slug, str(o[e.slug], LIMITS.equipmentBody) ?? e.body]),
  ) as Record<EquipmentSlug, string>;
}

/** 장비로 볼 사진인지 (둘러보기 사진 중 장비 사진은 자동 슬라이드에서 빼요) */
export const isEquipmentCaption = (caption: string) => /CT|씨티|자극기|저주파|레이저|laser|스캐너|엔진|미백기/i.test(caption);

export function sanitizeContent(raw: unknown): SiteContent {
  const d = DEFAULT_CONTENT;
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

  const careerRaw = Array.isArray(o.doctor?.career) ? o.doctor.career : null;
  const career = careerRaw
    ?.map((g: Record<string, unknown>) => {
      const group = str(g?.group, LIMITS.careerGroup);
      const items = strList(g?.items, LIMITS.careerItem, LIMITS.careerItems);
      const allowed = items?.filter((x) => !BANNED_CREDENTIAL.test(x));
      return group && allowed?.length ? { group, items: allowed } : null;
    })
    .filter(Boolean)
    .slice(0, LIMITS.careerGroups) as SiteContent['doctor']['career'] | undefined;

  const principles = pairList(o.principles, LIMITS.principleTitle, LIMITS.principleBody, 3);

  const treatmentText = Object.fromEntries(
    treatments.map(({ slug }) => {
      const t = (o.treatments?.[slug] ?? {}) as Record<string, unknown>;
      const def = d.treatments[slug];
      // 손대지 않은 예전 기본 문구는 새 기본 문구로 (content-upgrades.ts)
      const v0 = slug === 'implant' ? (LEGACY.implant as Record<string, unknown>) : {};
      const v1 = ((V1.treatments as Record<string, Record<string, unknown>>)[slug] ?? {}) as Record<string, unknown>;
      const up = <T,>(v: T, key: string, next: T): T =>
        upgrade(v, [v0[key], v1[key]].filter((x) => x !== undefined), next, { many: true });
      return [
        slug,
        {
          description: str(t.description, LIMITS.description) ?? def.description,
          headline: up(str(t.headline, LIMITS.headline) ?? def.headline, 'headline', def.headline),
          intro: up(strList(t.intro, LIMITS.intro, LIMITS.intros) ?? def.intro, 'intro', def.intro),
          forWho: up(strList(t.forWho, LIMITS.forWho, LIMITS.forWhos) ?? def.forWho, 'forWho', def.forWho),
          steps: up(pairList(t.steps, LIMITS.stepTitle, LIMITS.stepBody, LIMITS.steps) ?? def.steps, 'steps', def.steps),
          notes: up(strList(t.notes, LIMITS.note, LIMITS.notes, { allowEmpty: true }) ?? def.notes, 'notes', def.notes),
          faq: up(pairList(t.faq, LIMITS.faqQ, LIMITS.faqA, LIMITS.faqs, { allowEmpty: true }) ?? def.faq, 'faq', def.faq),
          care: up(pairList(t.care, LIMITS.careTitle, LIMITS.careBody, LIMITS.cares, { allowEmpty: true }) ?? def.care, 'care', def.care),
          kinds: pairList(t.kinds, LIMITS.kindTitle, LIMITS.kindBody, LIMITS.kinds, { allowEmpty: true }) ?? def.kinds,
        },
      ];
    }),
  ) as Record<TreatmentSlug, TreatmentText>;

  return {
    hours: hoursOf(o.hours),
    schedule: scheduleOf(o.schedule),
    monthNotice: monthNoticeOf(o.monthNotice),
    heroSlides: heroSlidesOf(o.heroSlides),
    equipmentText: equipmentTextOf(o.equipmentText),
    prosthodontist: prosthodontistOf(o.prosthodontist),
    concerns: concernsOf(o.concerns),
    hero: {
      title: heroTitleOf(o.hero?.title) ?? d.hero.title,
      lead: str(o.hero?.lead, LIMITS.heroLead) ?? d.hero.lead,
    },
    slogan: str(o.slogan, LIMITS.slogan) ?? d.slogan,
    share: {
      title: str(o.share?.title, LIMITS.shareTitle) ?? d.share.title,
      description: str(o.share?.description, LIMITS.shareDescription) ?? d.share.description,
    },
    doctor: {
      greeting: upgrade(str(o.doctor?.greeting, LIMITS.greeting) ?? d.doctor.greeting, [LEGACY.greeting, V1.greeting], d.doctor.greeting, { many: true }),
      highlights: upgrade(
        strList(o.doctor?.highlights, LIMITS.highlight, LIMITS.highlights) ?? d.doctor.highlights,
        LEGACY.highlights,
        d.doctor.highlights,
      ).filter((x) => !BANNED_CREDENTIAL.test(x)),
      career: career && career.length ? career : d.doctor.career,
    },
    // 진료 원칙은 화면 배치(지그재그 3칸) 때문에 꼭 3개
    principles: upgrade(principles && principles.length === 3 ? principles : d.principles, [LEGACY.principles, V1.principles], d.principles, { many: true }).map(
      (p, i) => (i === 0 && p.title === OLD_PRINCIPLE_1.title && p.body === OLD_PRINCIPLE_1.body ? d.principles[0] : p),
    ),
    facts: upgrade(factsOf(o.facts) ?? d.facts, V1.facts, d.facts),
    aftercare: upgrade(
      pairList(o.aftercare, LIMITS.aftercareTitle, LIMITS.aftercareBody, LIMITS.aftercares, { allowEmpty: true }) ?? d.aftercare,
      V1.aftercare,
      d.aftercare,
    ),
    treatments: treatmentText,
  };
}

/* ───────── 진료시간 → 화면 문구 ───────── */

/** 진료 상태 계산·시간표용 행 (월 → 토 → 일·공휴일) */
export function toDayHours(hours: HoursDay[]): DayHours[] {
  return DAY_ORDER.map((i) => {
    const h = hours[i];
    const day = ROW_LABEL[i];
    if (h.closed) return { day, closed: true as const, ...(h.note ? { note: h.note } : {}) };
    return {
      day,
      open: h.open,
      close: h.close,
      ...(h.lunchStart && h.lunchEnd ? { lunch: `${h.lunchStart} - ${h.lunchEnd}` } : {}),
    };
  });
}

const range = (h: HoursDay) => `${h.open} - ${h.close}`;

/**
 * 진료시간 요약 문구. 헤더·푸터·메뉴·히어로·안내 페이지가 모두 이걸 써서 한 곳만 고치면 전부 바뀌어요.
 * 공휴일은 휴진, 공휴일이 있는 주에는 평일 정기 휴진 요일(목요일)에도 진료해요 (src/data/holidays.ts, 끌 수 있어요).
 */
export function summarizeHours(hours: HoursDay[], schedule: ScheduleRules = DEFAULT_SCHEDULE) {
  // 평일(월~금) 중 진료하는 날을 시간대별로 묶기
  const groups = new Map<string, number[]>();
  for (const i of [1, 2, 3, 4, 5]) {
    if (hours[i].closed) continue;
    const key = range(hours[i]);
    groups.set(key, [...(groups.get(key) ?? []), i]);
  }
  const weekday =
    groups.size === 0
      ? ''
      : groups.size === 1
        ? `평일 ${[...groups.keys()][0]}`
        : [...groups].map(([r, days]) => `${days.map((i) => DAY_NAMES[i]).join('·')} ${r}`).join(' / ');

  const sat = hours[6];
  const sun = hours[0];
  const saturday = sat.closed ? '' : `토요일 ${range(sat)}`;
  const saturdayShort = sat.closed ? '' : `토 ${range(sat)}`;
  const sunday = sun.closed ? '' : `일요일 ${range(sun)}`;

  const lunchDay = [1, 2, 3, 4, 5, 6].map((i) => hours[i]).find((h) => !h.closed && h.lunchStart);
  const lunch = lunchDay ? `점심 ${lunchDay.lunchStart} - ${lunchDay.lunchEnd}` : '';

  const closedIdx = [1, 2, 3, 4, 5, 6, 0].filter((i) => hours[i].closed);
  const closedNames = closedIdx.map((i) => DAY_NAMES[i]);
  /** 일요일 말고 쉬는 요일 (헤더 칩, '목요일은 정기 휴진' 문구) */
  const regularClosed = closedIdx.filter((i) => i !== 0).map((i) => DAY_NAMES[i]);
  /** 평일(월~금) 정기 휴진 요일 → 공휴일 있는 주에는 진료 */
  const weekdayClosed = closedIdx.filter((i) => i >= 1 && i <= 5).map((i) => DAY_NAMES[i]);
  const holidayWeek = weekdayClosed.length && schedule.holidayWeekOpen ? `공휴일이 있는 주에는 ${weekdayClosed.join('·')}요일에도 진료합니다` : '';

  return {
    weekday,
    saturday,
    saturdayShort,
    sunday,
    lunch,
    /** 목요일 · 일요일 · 공휴일 휴진 */
    closed: `${[...closedNames.map((n) => `${n}요일`), '공휴일'].join(' · ')} 휴진`,
    /** 목 · 일 · 공휴일 휴진 */
    closedShort: `${[...closedNames, '공휴일'].join(' · ')} 휴진`,
    /** 목 · 일 휴진 (공휴일 빼고, 좁은 곳용) */
    closedDaysShort: closedNames.length ? `${closedNames.join(' · ')} 휴진` : '',
    /** 헤더 칩: 목요일 휴진 */
    chip: regularClosed.length ? `${regularClosed.join('·')}요일 휴진` : '',
    /** 오시는 길 안내 제목 */
    closedTitle: regularClosed.length
      ? `${regularClosed.join('·')}요일은 정기 휴진입니다`
      : '일요일과 공휴일은 휴진입니다',
    /** 공휴일이 있는 주에는 목요일에도 진료합니다 (평일 정기 휴진이 없으면 빈 문자열) */
    holidayWeek,
    /** 안내 페이지 한 문장 */
    sentence: guideSentence(regularClosed, sat, holidayWeek),
  };
}

function guideSentence(regularClosed: string[], sat: HoursDay, holidayWeek: string) {
  const closed = regularClosed.length ? `${regularClosed.join('·')}요일은 정기 휴진` : '';
  const saturday = sat.closed ? '' : `토요일은 ${speak(sat.close)}에 진료를 마칩니다`;
  const extra = holidayWeek ? ` 다만 ${holidayWeek}.` : '';
  if (closed && saturday) return `${closed}이고, ${saturday}.${extra}`;
  if (closed) return `${closed}입니다.${extra}`;
  if (saturday) return `${saturday}.${extra}`;
  return `일요일과 공휴일은 휴진합니다.${extra}`;
}

/** "13:00" → "오후 1시" */
function speak(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return `${h < 12 ? '오전' : '오후'} ${h % 12 === 0 ? 12 : h % 12}시${m ? ` ${m}분` : ''}`;
}

/* ───────── 의료광고 표현 경고 (저장은 막지 않고 알려만 줘요) ───────── */

const RISKY: [RegExp, string][] = [
  [/최고|최상|최초|유일|1위|일등|넘버원|국내\s*최/, '최상급·비교 표현'],
  [/완벽|100\s*%|확실|보장|반드시\s*(성공|좋아)/, '효과 보장 표현'],
  [/무통|통증\s*(이|은)?\s*없|안\s*아프|부작용\s*(이|은)?\s*없/, '통증·부작용이 없다는 표현'],
  [/할인|이벤트|무료\s*(시술|진료|검진)|공짜|특가/, '할인·이벤트 표현'],
  [/후기|치료\s*전후|전후\s*사진/, '치료 후기·전후 비교'],
];

export function adWarnings(text: string): string[] {
  return RISKY.filter(([re]) => re.test(text)).map(([, label]) => label);
}

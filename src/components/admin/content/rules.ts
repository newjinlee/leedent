import { treatments, type TreatmentSlug } from '@/data/clinic';
import { DEFAULT_CONTENT, LIMITS, type Pair, type SiteContent } from '@/lib/site-content';

/* ───────── 콘텐츠 수정: 화면(페이지) 목록 · 정리 · 검사 ───────── */

export type PageId = 'home' | 'doctor' | 'prosthodontist' | 'concerns' | 'principles' | 'equipment' | 'aftercare' | 'share' | `t:${TreatmentSlug}`;

export type PageMeta = {
  id: PageId;
  label: string;
  /** 목록에 보이는 한 줄 설명 */
  hint: string;
  /** '실제 페이지 열기' 주소 */
  href: string;
  group: '홈페이지' | '진료과목' | '기타';
};

export const PAGES: PageMeta[] = [
  { id: 'home', label: '첫 화면', hint: '큰 제목 · 소개 · 슬로건 · 주요 이력 · 숫자', href: '/', group: '홈페이지' },
  { id: 'doctor', label: '원장 소개', hint: '인사말 · 약력', href: '/about/doctor', group: '홈페이지' },
  { id: 'prosthodontist', label: '치과보철과 전문의란?', hint: '설명 · 수련 과정 · 함께 살피는 것 (첫 화면 01 · 보철 · 원장 소개)', href: '/treatments/prosthodontics#prosthodontist', group: '홈페이지' },
  { id: 'concerns', label: '고민별로 찾기', hint: '첫 화면 02의 질문 4가지와 설명', href: '/#concern-title', group: '홈페이지' },
  { id: 'principles', label: '진료 원칙', hint: '첫 화면의 원칙 3가지', href: '/#principles-title', group: '홈페이지' },
  { id: 'equipment', label: '진료 장비', hint: '첫 화면 04 장비 설명 (사진은 고정)', href: '/#equipment-title', group: '홈페이지' },
  { id: 'aftercare', label: '치료 후 관리', hint: '진료 안내의 정기검진 · 수술 뒤 연락 · 서류', href: '/guide#aftercare-heading', group: '홈페이지' },
  ...treatments.map(
    (t): PageMeta => ({ id: `t:${t.slug}`, label: t.label, hint: '설명 · 치료 과정 · 보증 · 자주 묻는 질문', href: `/treatments/${t.slug}`, group: '진료과목' }),
  ),
  { id: 'share', label: '카카오톡 공유 미리보기', hint: '주소를 보냈을 때 보이는 제목·설명', href: '/', group: '기타' },
];

export const pageMeta = (id: PageId) => PAGES.find((p) => p.id === id)!;

/** 화면마다 다루는 부분 (바뀐 곳 표시 · 처음 문구로 되돌리기에 써요) */
export function pick(id: PageId, c: SiteContent): unknown {
  if (id === 'home') return { hero: c.hero, slogan: c.slogan, highlights: c.doctor.highlights, facts: c.facts };
  if (id === 'doctor') return { slogan: c.slogan, greeting: c.doctor.greeting, career: c.doctor.career };
  if (id === 'prosthodontist') return c.prosthodontist;
  if (id === 'concerns') return c.concerns;
  if (id === 'principles') return c.principles;
  if (id === 'equipment') return c.equipmentText;
  if (id === 'aftercare') return c.aftercare;
  if (id === 'share') return c.share;
  return c.treatments[id.slice(2) as TreatmentSlug];
}

/** 그 화면만 처음 문구(코드 기본값)로 */
export function resetPage(id: PageId, d: SiteContent) {
  const def = structuredClone(DEFAULT_CONTENT);
  if (id === 'home') {
    d.hero = def.hero;
    d.slogan = def.slogan;
    d.doctor.highlights = def.doctor.highlights;
    d.facts = def.facts;
  } else if (id === 'doctor') {
    d.slogan = def.slogan;
    d.doctor.greeting = def.doctor.greeting;
    d.doctor.career = def.doctor.career;
  } else if (id === 'prosthodontist') d.prosthodontist = def.prosthodontist;
  else if (id === 'concerns') d.concerns = def.concerns;
  else if (id === 'principles') d.principles = def.principles;
  else if (id === 'equipment') d.equipmentText = def.equipmentText;
  else if (id === 'aftercare') d.aftercare = def.aftercare;
  else if (id === 'share') d.share = def.share;
  else {
    const slug = id.slice(2) as TreatmentSlug;
    d.treatments[slug] = def.treatments[slug];
  }
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** 빈 줄·빈 항목을 빼고 앞뒤 공백 정리 (검사를 통과한 상태에서만 저장해요) */
export function clean(d: SiteContent): SiteContent {
  const lines = (a: string[]) => a.map((s) => s.trim()).filter(Boolean);
  const pairs = (a: Pair[]) =>
    a.map((p) => ({ title: p.title.trim(), body: p.body.trim() })).filter((p) => p.title || p.body);
  return {
    hours: d.hours.map((h) =>
      h.closed
        ? { ...h, note: h.note.trim() }
        : { ...h, note: '', ...(h.lunchStart && h.lunchEnd ? {} : { lunchStart: '', lunchEnd: '' }) },
    ),
    schedule: d.schedule,
    monthNotice: d.monthNotice,
    heroSlides: d.heroSlides,
    equipmentText: Object.fromEntries(Object.entries(d.equipmentText).map(([k, v]) => [k, v.trim()])) as SiteContent['equipmentText'],
    prosthodontist: {
      definition: d.prosthodontist.definition.trim(),
      path: d.prosthodontist.path.map((p) => ({ title: p.title.trim(), body: p.body.trim() })),
      focus: lines(d.prosthodontist.focus),
      doctorLine: d.prosthodontist.doctorLine.trim(),
    },
    concerns: d.concerns.map((c) => ({
      question: c.question.trim(),
      title: c.title.trim(),
      body: c.body.trim(),
      checks: c.checks.map((x) => x.trim()),
      note: c.note.trim(),
    })),
    hero: {
      title: d.hero.title
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n'),
      lead: d.hero.lead.trim(),
    },
    slogan: d.slogan.trim(),
    share: { title: d.share.title.trim(), description: d.share.description.trim() },
    doctor: {
      greeting: d.doctor.greeting.trim(),
      highlights: lines(d.doctor.highlights),
      career: d.doctor.career
        .map((g) => ({ group: g.group.trim(), items: lines(g.items) }))
        .filter((g) => g.group || g.items.length),
    },
    principles: pairs(d.principles),
    facts: d.facts
      .map((f) => ({ value: f.value.trim(), label: f.label.trim() }))
      .filter((f) => f.value || f.label),
    aftercare: pairs(d.aftercare),
    treatments: Object.fromEntries(
      Object.entries(d.treatments).map(([slug, t]) => [
        slug,
        {
          description: t.description.trim(),
          headline: t.headline.trim(),
          intro: lines(t.intro),
          forWho: lines(t.forWho),
          steps: pairs(t.steps),
          notes: lines(t.notes),
          faq: pairs(t.faq),
          care: pairs(t.care),
          kinds: pairs(t.kinds),
        },
      ]),
    ) as SiteContent['treatments'],
  };
}

export function heroTitleError(v: string) {
  const lines = v.split('\n').map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return '비어 있습니다.';
  if (lines.length > LIMITS.heroTitleLines) return '두 줄까지만 쓸 수 있습니다.';
  const long = lines.findIndex((l) => l.length > LIMITS.heroTitleLine);
  return long >= 0 ? `${long + 1}번째 줄이 ${LIMITS.heroTitleLine}자를 넘습니다.` : '';
}

/** 화면별로 저장을 막는 문제 (사람이 읽을 이름으로) */
export function problemsFor(id: PageId, d: SiteContent): string[] {
  const out: string[] = [];
  const need = (ok: boolean, name: string) => !ok && out.push(name);
  const text = (v: string, max: number, name: string) => need(v.trim().length > 0 && v.trim().length <= max, name);
  const lines = (a: string[], max: number, maxItems: number, name: string, allowEmpty = false) => {
    const l = a.map((s) => s.trim()).filter(Boolean);
    need((allowEmpty || l.length > 0) && l.length <= maxItems && l.every((s) => s.length <= max), name);
  };
  const pairs = (a: Pair[], tMax: number, bMax: number, maxItems: number, name: string, allowEmpty = false) => {
    const p = a.filter((x) => x.title.trim() || x.body.trim());
    need(
      (allowEmpty || p.length > 0) &&
        p.length <= maxItems &&
        p.every((x) => x.title.trim() && x.body.trim() && x.title.trim().length <= tMax && x.body.trim().length <= bMax),
      name,
    );
  };

  if (id === 'home') {
    need(!heroTitleError(d.hero.title), '큰 제목');
    text(d.hero.lead, LIMITS.heroLead, '한 줄 소개');
    text(d.slogan, LIMITS.slogan, '슬로건');
    lines(d.doctor.highlights, LIMITS.highlight, LIMITS.highlights, '주요 이력');
    const facts = d.facts.filter((f) => f.value.trim() || f.label.trim());
    need(
      facts.length > 0 &&
        facts.length <= LIMITS.facts &&
        facts.every(
          (f) =>
            f.value.trim() && f.label.trim() && f.value.trim().length <= LIMITS.factValue && f.label.trim().length <= LIMITS.factLabel,
        ),
      '숫자로 보는 이종석치과',
    );
  } else if (id === 'doctor') {
    text(d.slogan, LIMITS.slogan, '슬로건');
    text(d.doctor.greeting, LIMITS.greeting, '인사말');
    const groups = d.doctor.career.filter((g) => g.group.trim() || g.items.some((s) => s.trim()));
    need(groups.length > 0 && groups.length <= LIMITS.careerGroups, '약력');
    groups.forEach((g, i) => {
      text(g.group, LIMITS.careerGroup, `약력 ${i + 1}번째 묶음 이름`);
      lines(g.items, LIMITS.careerItem, LIMITS.careerItems, `약력 '${g.group || i + 1}' 내용`);
    });
  } else if (id === 'principles') {
    pairs(d.principles, LIMITS.principleTitle, LIMITS.principleBody, 3, '진료 원칙');
    need(d.principles.filter((p) => p.title.trim() && p.body.trim()).length === 3, '진료 원칙 3가지');
  } else if (id === 'prosthodontist') {
    const x = d.prosthodontist;
    text(x.definition, LIMITS.prosDefinition, '전문의란 설명');
    need(
      x.path.length === 4 && x.path.every((p) => p.title.trim() && p.body.trim() && p.title.trim().length <= LIMITS.prosPathTitle && p.body.trim().length <= LIMITS.prosPathBody),
      '수련 과정 4단계',
    );
    lines(x.focus, LIMITS.prosFocus, LIMITS.prosFocuses, '함께 살피는 것');
    text(x.doctorLine, LIMITS.prosDoctorLine, '원장 한 줄');
  } else if (id === 'concerns') {
    d.concerns.forEach((c, i) => {
      const n = `고민 ${i + 1}`;
      text(c.question, LIMITS.concernQuestion, `${n} 질문`);
      text(c.title, LIMITS.concernTitle, `${n} 제목`);
      text(c.body, LIMITS.concernBody, `${n} 설명`);
      need(c.checks.length === LIMITS.concernChecks && c.checks.every((x) => x.trim() && x.trim().length <= LIMITS.concernCheck), `${n} 먼저 확인하는 것 3가지`);
      need(c.note.trim().length <= LIMITS.concernNote, `${n} 건강보험 한 줄`);
    });
  } else if (id === 'equipment') {
    Object.values(d.equipmentText).forEach((v) => text(v, LIMITS.equipmentBody, '진료 장비 설명'));
  } else if (id === 'aftercare') {
    pairs(d.aftercare, LIMITS.aftercareTitle, LIMITS.aftercareBody, LIMITS.aftercares, '치료 후 관리', true);
  } else if (id === 'share') {
    text(d.share.title, LIMITS.shareTitle, '공유 제목');
    text(d.share.description, LIMITS.shareDescription, '공유 설명');
  } else {
    const slug = id.slice(2) as TreatmentSlug;
    const x = d.treatments[slug];
    text(x.description, LIMITS.description, '짧은 설명');
    text(x.headline, LIMITS.headline, '첫 문장');
    lines(x.intro, LIMITS.intro, LIMITS.intros, '소개');
    lines(x.forWho, LIMITS.forWho, LIMITS.forWhos, '이런 분께');
    pairs(x.steps, LIMITS.stepTitle, LIMITS.stepBody, LIMITS.steps, '치료 과정');
    lines(x.notes, LIMITS.note, LIMITS.notes, '알아두세요', true);
    pairs(x.faq, LIMITS.faqQ, LIMITS.faqA, LIMITS.faqs, '자주 묻는 질문', true);
    pairs(x.care, LIMITS.careTitle, LIMITS.careBody, LIMITS.cares, '보증 · 점검', true);
    pairs(x.kinds, LIMITS.kindTitle, LIMITS.kindBody, LIMITS.kinds, '종류 한눈에 보기', true);
  }
  return [...new Set(out)];
}

/** 모든 화면의 문제: [화면 이름, 문제] */
export function allProblems(d: SiteContent) {
  return PAGES.flatMap((p) => problemsFor(p.id, d).map((name) => ({ page: p, name })));
}

import { clinic, treatments } from '@/data/clinic';
import { AREA } from '@/data/seo';
import { SITE_URL } from '@/data/site';
import { fetchClosures, upcomingClosures } from '@/lib/closures';
import { formatRange, kstDate } from '@/lib/dates';
import { summarizeHours } from '@/lib/site-content';
import { getSiteContent } from '@/lib/site-content-server';

/**
 * /llms.txt — AI 검색(ChatGPT·Perplexity·Claude 등)이 먼저 읽을 병원 요약 (llmstxt.org 형식, 마크다운).
 * 원장님이 /admin 에서 바꾼 진료시간·휴진·문구로 1분마다 다시 만들어요.
 */
export const revalidate = 60;

export async function GET() {
  const [content, closures] = await Promise.all([getSiteContent(), fetchClosures()]);
  const h = summarizeHours(content.hours, content.schedule);
  const url = (path: string) => new URL(path, SITE_URL).href;
  const soon = upcomingClosures(kstDate(), closures).slice(0, 6);
  const { doctor } = clinic;
  const implant = content.treatments.implant;

  const lines = [
    `# ${clinic.name} (남양주 진접 치과)`,
    '',
    `> ${AREA.line}에 있는 ${doctor.specialty} 치과입니다. ${clinic.openedYear}년 진접에 개원한 뒤로 원장이 바뀐 적 없이 ${doctor.name} 원장이 상담부터 치료 마무리까지 직접 진료합니다. "${content.slogan}"`,
    '',
    '## 기본 정보',
    `- 주소: ${clinic.address.road} (지번 ${clinic.address.jibun})`,
    `- 전화: ${clinic.phone} (예약은 전화로 받습니다. ${clinic.reservationNote})`,
    `- 진료시간: ${[h.weekday, h.saturday, h.lunch].filter(Boolean).join(' / ')}`,
    `- 휴진: ${h.closed}${h.holidayWeek ? ` (${h.holidayWeek})` : ''}`,
    ...(soon.length ? [`- 임시 휴진: ${soon.map((c) => `${formatRange(c.start, c.end)} ${c.reason}`).join(', ')}`] : []),
    `- 교통: ${clinic.transit.bus} / ${clinic.transit.subway}`,
    `- 주차: ${clinic.parking.join(' / ')}`,
    `- 편의: ${clinic.access.join(' / ')}`,
    `- 지역: ${AREA.line} (진접읍 장현리, 진접농협 근처)`,
    '',
    '## 원장',
    `- ${doctor.name} ${doctor.title}, ${doctor.specialty}`,
    ...content.doctor.highlights.filter((x) => x !== doctor.specialty).map((x) => `- ${x}`),
    `- 약력: ${url('/about/doctor')}`,
    '',
    '## 숫자로 보는 이종석치과',
    ...content.facts.map((f) => `- ${f.label}: ${f.value}`),
    '',
    '## 보철과 치과보철과 전문의',
    ...content.treatments.prosthodontics.intro.map((x) => `- ${x}`),
    ...content.treatments.prosthodontics.kinds.map((k) => `- ${k.title}: ${k.body}`),
    '- 치과보철과 전문의: 치과대학 졸업 후 인턴 1년, 치과보철과 레지던트 3년 수련을 마치고 전문의 시험에 합격한 치과의사. 이종석 원장은 고려대학교 의료원에서 치과보철과 수련을 마쳤습니다.',
    `- 자세히: ${url('/treatments/prosthodontics')}`,
    '',
    '## 임플란트',
    ...implant.intro.map((x) => `- ${x}`),
    ...implant.notes.map((x) => `- ${x}`),
    ...implant.care.map((c) => `- ${c.title}: ${c.body}`),
    `- 자세히: ${url('/treatments/implant')}`,
    '',
    ...(content.aftercare.length ? ['## 치료 후 관리', ...content.aftercare.map((a) => `- ${a.title}: ${a.body}`), ''] : []),
    '## 진료과목',
    ...treatments.map((t) => `- [${t.label}](${url(`/treatments/${t.slug}`)}): ${content.treatments[t.slug].description}. ${content.treatments[t.slug].headline}`),
    '',
    '## 페이지',
    `- [진료 안내 (진료시간·예약·치료 후 관리·건강보험)](${url('/guide')})`,
    `- [오시는 길 (지도·주차·버스·엘리베이터·휠체어)](${url('/location')})`,
    `- [둘러보기 · 장비](${url('/about/gallery')})`,
    `- [네이버 플레이스](${clinic.links.naverPlace})`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}

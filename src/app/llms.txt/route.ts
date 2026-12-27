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

  const lines = [
    `# ${clinic.name} (남양주 진접 치과)`,
    '',
    `> ${AREA.line}에 있는 ${doctor.specialty} 치과입니다. ${clinic.openedYear}년 진접에 개원했고, ${doctor.name} 원장이 상담부터 치료 마무리까지 직접 진료합니다. "${content.slogan}"`,
    '',
    '## 기본 정보',
    `- 주소: ${clinic.address.road} (지번 ${clinic.address.jibun})`,
    `- 전화: ${clinic.phone} (예약은 전화로만 받습니다)`,
    `- 진료시간: ${[h.weekday, h.saturday, h.lunch].filter(Boolean).join(' / ')}`,
    `- 휴진: ${h.closed}${h.holidayWeek ? ` (${h.holidayWeek})` : ''}`,
    ...(soon.length ? [`- 임시 휴진: ${soon.map((c) => `${formatRange(c.start, c.end)} ${c.reason}`).join(', ')}`] : []),
    `- 교통: ${clinic.transit.bus} / ${clinic.transit.subway}`,
    `- 주차: ${clinic.parking[0]}`,
    `- 지역: ${AREA.line} (진접읍 장현리, 진접농협 근처)`,
    '',
    '## 원장',
    `- ${doctor.name} ${doctor.title}, ${doctor.specialty}`,
    ...content.doctor.highlights.filter((x) => x !== doctor.specialty).map((x) => `- ${x}`),
    `- 약력: ${url('/about/doctor')}`,
    '',
    '## 진료과목',
    ...treatments.map((t) => `- [${t.label}](${url(`/treatments/${t.slug}`)}): ${content.treatments[t.slug].description}. ${content.treatments[t.slug].headline}`),
    '',
    '## 페이지',
    `- [진료 안내 (진료시간·예약·건강보험)](${url('/guide')})`,
    `- [오시는 길 (지도·주차·버스)](${url('/location')})`,
    `- [둘러보기 · 장비](${url('/about/gallery')})`,
    `- [네이버 플레이스](${clinic.links.naverPlace})`,
    '',
  ];

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate' },
  });
}

import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import Button from '@/components/common/Button';
import Container from '@/components/common/Container';
import CopyAddress from '@/components/common/CopyAddress';
import HoursTable from '@/components/common/HoursTable';
import Icon from '@/components/common/Icon';
import SectionHeader from '@/components/common/SectionHeader';
import FactsBand from '@/components/home/FactsBand';
import HeroSlides from '@/components/home/HeroSlides';
import { slideIds } from '@/lib/home-media';
import { shownEquipment } from '@/data/equipment';
import { ProsthodontistSummary } from '@/components/treatments/ProsthodontistNote';
import TodayStatus from '@/components/common/TodayStatus';
import UpcomingClosures from '@/components/common/UpcomingClosures';
import TreatmentIcon from '@/components/common/TreatmentIcon';
import ClinicJsonLd from '@/components/home/ClinicJsonLd';
import { fetchClosures } from '@/lib/closures';
import ConcernTabs from '@/components/home/ConcernTabs';
import KakaoMap from '@/components/location/KakaoMap';
import { clinic, treatments } from '@/data/clinic';
import { principlePhotos } from '@/data/principle-photos';
import { treatmentPhotos } from '@/data/treatment-photos';
import lobbySign from '../../public/images/lobby-sign.jpg';
import doctorFullPhoto from '../../public/images/doctor-full.jpg';
import { summarizeHours, type SiteContent } from '@/lib/site-content';
import { getSiteContent } from '@/lib/site-content-server';
import { getShowPhotos, type ShowPhoto } from '@/lib/photos';
import PhotoImage from '@/components/common/PhotoImage';

export const metadata: Metadata = { alternates: { canonical: '/' } };

/**
 * 메인: 누구인가 → 내 고민은 → 어떻게 진료하나 → 무엇을 하나 → 어떤 곳인가 → 언제·어디로 → 전화
 * 색은 로비 사인월(서리 유리 + 검정 글자 + 은빛 사과) 기준 실버 테마.
 */
export default async function HomePage() {
  // 원장님이 /admin '문구 수정'에서 고친 문구 (없으면 코드 기본값)
  const [content, { photos }, closures] = await Promise.all([getSiteContent(), getShowPhotos(), fetchClosures()]);
  return (
    <>
      <ClinicJsonLd content={content} closures={closures} />
      <Hero content={content} photos={photos} />
      <Doctor content={content} />
      {/* 순서: 누가(원장) → 내 문제(고민) → 해결 방법(진료과목) → 근거(시설·장비) → 약속(진료 원칙) → 방문 */}
      <Concerns content={content} />
      <Treatments content={content} />
      <Equipment content={content} />
      <Principles content={content} />
      <Visit content={content} />
      <ClosingCta />
    </>
  );
}

/* ───────── 히어로: 화면을 채우는 로비 사인월 + 정보 띠 ───────── */
function Hero({ content, photos }: { content: SiteContent; photos: ShowPhoto[] }) {
  const hours = summarizeHours(content.hours, content.schedule);
  const titleLines = content.hero.title.split('\n');
  const byId = new Map(photos.map((p) => [p.id, p]));
  const slides = slideIds(content, photos).flatMap((id) => byId.get(id) ?? []);
  return (
    <section aria-labelledby="hero-title" className="px-3 py-3 md:px-4 md:py-4">
      <div className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface md:rounded-[2.25rem]">
        {/* 사진: 모바일·태블릿은 위쪽, PC는 오른쪽 60%를 채우고 왼쪽으로 흐려져요.
            첫 장은 아트월, 그다음은 원장님이 사진 탭에서 고른 시설 사진 (천천히 넘어가요) */}
        <div className="relative aspect-[4/3] md:aspect-[16/9] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[60%]">
          <HeroSlides
            maskClassName="lg:[mask-image:linear-gradient(to_right,transparent_0%,transparent_8%,black_34%)]"
            labels={['로비 사인월', ...slides.map((p) => p.caption || '원내 사진')]}
            slides={[
              <Image
                key="lobby"
                src={lobbySign}
                alt="로비 사인월. 서리 유리 벽에 '보철과 전문의 이종석치과' 검정 글자와 은빛 사과 장식이 붙어 있습니다."
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 1024px) 60vw, 100vw"
                className="object-cover object-[50%_62%] md:max-lg:object-[50%_80%] lg:object-[100%_50%]"
              />,
              ...slides.map((p) => <PhotoImage key={p.key} photo={p} sizes="(min-width: 1024px) 60vw, 100vw" />),
            ]}
          />
        </div>

        <Container className="relative lg:flex lg:min-h-[min(78vh,640px)] lg:items-center">
          {/* 모바일·태블릿: 사진 아래쪽에 서리 유리 패널로 겹쳐 올려요 / PC: 사진 왼쪽 여백에 그대로 */}
          <div className="relative max-lg:glass-panel max-lg:-mt-14 max-lg:mb-6 max-lg:rounded-[1.5rem] max-lg:px-5 max-lg:py-7 sm:max-lg:-mt-16 sm:max-lg:px-9 sm:max-lg:py-10 lg:max-w-[32rem] lg:py-20">
            <p className="text-eyebrow tracking-[0.04em] text-brand-deep">
              {/* 좁은 화면에서는 '·' 자리에서만 줄이 바뀌게 */}
              <span className="whitespace-nowrap">남양주 진접 장현리</span> ·{' '}
              <span className="whitespace-nowrap">
                {clinic.doctor.specialty} · since {clinic.openedYear}
              </span>
            </p>
            <span aria-hidden="true" className="mt-4 block h-px w-16 bg-metal" />
            <h1 id="hero-title" className="mt-5 text-hero lg:text-[clamp(2.25rem,1rem+2vw,2.875rem)]">
              {titleLines.map((line, i) => (
                <span key={i}>
                  {i > 0 && (
                    <>
                      <br className="hidden sm:block" />{' '}
                    </>
                  )}
                  {line}
                </span>
              ))}
            </h1>
            <p className="mt-5 text-body text-ink-muted">
              {content.hero.lead}
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button href={clinic.phoneHref} className="tabular">
                <Icon name="phone" size={20} />
                전화 예약 {clinic.phone}
              </Button>
              <Button href="#concern-title" variant="secondary">
                고민별로 찾기
                <Icon name="arrow-right" size={20} />
              </Button>
            </div>
          </div>
        </Container>

        {/* 정보 띠: 모바일은 하단 고정 바와 겹치는 전화·길찾기를 빼고 상태·시간만 */}
        <div className="relative border-t border-line bg-surface text-ink">
          <ul className="mx-auto grid max-w-[1200px] divide-line px-5 sm:grid-cols-2 sm:divide-x md:px-8 lg:grid-cols-4 lg:px-10">
            <li className="hidden items-center gap-3 py-5 lg:flex lg:pr-6">
              <Icon name="phone" size={22} className="shrink-0 text-ink-muted" />
              <span>
                <span className="block text-caption text-ink-muted">예약 · 상담</span>
                <a href={clinic.phoneHref} className="tabular text-info underline-offset-4 hover:underline">
                  {clinic.phone}
                </a>
              </span>
            </li>
            <li className="flex items-center py-4 sm:pr-6 lg:px-6 lg:py-5">
              {/* 다른 칸처럼 '아이콘 자리 + 두 줄' (상자 없이, 색 점이 아이콘 자리 22px 가운데) */}
              <TodayStatus tone="bare" className="min-h-0 items-center! gap-3 [&>span:first-child]:mx-[7px] [&>span:first-child]:mt-0" />
            </li>
            <li className="flex items-center gap-3 border-t border-line py-4 sm:border-t-0 sm:pl-6 lg:px-6 lg:py-5">
              <Icon name="clock" size={22} className="shrink-0 text-ink-muted" />
              <span className="tabular text-[0.9375rem] leading-snug">
                {hours.weekday}
                <span className="block">
                  {hours.saturdayShort && `${hours.saturdayShort} · `}
                  <strong className="font-semibold text-closed">{hours.closedDaysShort}</strong>
                </span>
              </span>
            </li>
            <li className="hidden lg:flex lg:pl-6">
              <a
                href={clinic.links.kakaoMapTo}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-between gap-3 py-5 font-semibold underline-offset-4 hover:underline"
              >
                <span className="flex items-center gap-3">
                  <Icon name="map" size={22} className="text-ink-muted" />
                  길찾기 (카카오맵)
                </span>
                <Icon name="arrow-right" size={20} />
                <span className="sr-only">(새 창)</span>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ───────── 01 원장 소개 ───────── */
function Doctor({ content }: { content: SiteContent }) {
  const { doctor } = clinic;
  return (
    <section aria-labelledby="doctor-title" className="section-y border-t border-line bg-surface">
      <Container className="grid gap-10 md:grid-cols-12 md:gap-12 lg:gap-16">
        <div className="md:col-span-5 lg:col-span-5">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[26rem] overflow-hidden rounded-3xl border border-line bg-metal md:max-w-none">
            <Image
              src={doctorFullPhoto}
              alt={`진료복 차림으로 팔짱을 끼고 선 ${doctor.name} 원장`}
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 40vw, 26rem"
              className="object-cover"
            />
          </div>
        </div>
        <div className="md:col-span-7 md:self-center">
          <SectionHeader
            index="01"
            label="원장 소개"
            id="doctor-title"
            title={'이종석치과의원 대표원장\n치과보철과 전문의 이종석'}
          />
          <ul className="mt-8 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {content.doctor.highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-[1.0625rem]">
                <span aria-hidden="true" className="mt-2.5 h-px w-4 shrink-0 bg-ink" />
                {h}
              </li>
            ))}
          </ul>
          <Button href="/about/doctor" variant="secondary" size="md" className="mt-8">
            약력 전체 보기
            <Icon name="arrow-right" size={18} />
          </Button>
        </div>
      </Container>
      {/* 보철과 전문의라서 다른 점: 페이지 폭 전체로 (수련 과정 + 보철 진료에서 함께 살피는 것) */}
      <Container className="mt-8">
        <ProsthodontistSummary text={content.prosthodontist} />
      </Container>
      <Container className="mt-4 md:mt-5">
        <FactsBand facts={content.facts} />
      </Container>
    </section>
  );
}

/* ───────── 02 고민별로 찾기 ───────── */
function Concerns({ content }: { content: SiteContent }) {
  return (
    <section aria-labelledby="concern-title" className="section-y scroll-mt-20 border-t border-line">
      <Container>
        <SectionHeader
          index="02"
          label="고민별로 찾기"
          id="concern-title"
          title="어떤 점이 불편하세요?"
        />
        <div className="mt-12">
          <ConcernTabs texts={content.concerns} />
        </div>
      </Container>
    </section>
  );
}

/* ───────── 05 진료 원칙: 흰 바탕 위 카드 + 흐르는 외곽선 글자 ───────── */
function Principles({ content }: { content: SiteContent }) {
  const band = 'PROSTHODONTICS · SINCE 2002 · 보철과 전문의 · ';
  return (
    <section aria-labelledby="principles-title" className="section-y relative overflow-hidden border-t border-line bg-paper">
      {/* 큰 외곽선 글자 (장식, 60초에 한 바퀴, 움직임 줄이기 설정이면 멈춤) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[58%] -translate-y-1/2 overflow-hidden select-none">
        <div className="animate-marquee flex w-max text-[5.5rem] leading-none font-extrabold tracking-[-0.02em] whitespace-nowrap text-brand opacity-[0.07] md:text-[8rem] lg:text-[10.5rem]">
          <span className="pr-8">{band.repeat(2)}</span>
          <span className="pr-8">{band.repeat(2)}</span>
        </div>
      </div>

      <Container className="relative">
        <SectionHeader
          index="05"
          label="진료 원칙"
          id="principles-title"
          title="이렇게 진료합니다"
        />
        <ol className="mt-12 grid gap-4 md:grid-cols-3 md:gap-5 lg:mt-16">
          {content.principles.map((p, i) => {
            const photo = principlePhotos[i];
            return (
              <li
                key={p.title}
                className={`group relative isolate flex flex-col overflow-hidden rounded-[1.5rem] border border-line bg-surface transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-ink/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${
                  ['', 'md:mt-8', 'md:mt-16'][i] ?? ''
                }`}
              >
                {/* 카드 위쪽 사진 → 아래로 갈수록 흰색으로 (글자는 흰 바탕 위) */}
                {photo && (
                  <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-44 lg:h-48">
                    <Image src={photo.src} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" style={{ objectPosition: photo.position }} />
                    <div className="absolute inset-0 bg-gradient-to-b from-white/15 via-white/55 via-55% to-white" />
                  </div>
                )}
                {/* 사진 출처: 카드 오른쪽 위 모서리에 흰 글씨로 작게 */}
                {photo && (
                  <p className="absolute top-1.5 right-3 z-10 text-[0.625rem] leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.55)]">
                    사진: {photo.author} ·{' '}
                    <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
                      Unsplash
                    </a>
                  </p>
                )}
                <div className={`px-7 pb-7 md:px-8 md:pb-8 lg:px-10 ${photo ? 'pt-24 md:pt-24 lg:pt-28' : 'pt-7'}`}>
                  <span aria-hidden="true" className="tabular block text-[2.75rem] leading-none font-light tracking-[-0.04em] text-metal-3">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="mt-5 text-h3 font-bold">
                    <span className="sr-only">원칙 {i + 1}. </span>
                    {p.title}
                  </h3>
                  <p className="mt-3 text-body text-ink-muted">{p.body}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </Container>
    </section>
  );
}

/* ───────── 03 진료과목 ───────── */
function Treatments({ content }: { content: SiteContent }) {
  return (
    <section aria-labelledby="treatments-title" className="section-y border-t border-line">
      <Container>
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeader
            index="03"
            label="진료과목"
            id="treatments-title"
            title="보철을 중심으로, 필요한 진료를 한곳에서"
          />
          <Button href="/treatments" variant="ghost" className="shrink-0 self-start md:self-auto">
            진료과목 전체
            <Icon name="arrow-right" size={18} />
          </Button>
        </div>
        <ul className="mt-12 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
          {treatments.map((t) => {
            const photo = treatmentPhotos[t.slug];
            return (
              <li key={t.slug}>
                <Link
                  href={`/treatments/${t.slug}`}
                  className="group relative isolate flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-surface p-5 transition-colors duration-200 hover:border-ink md:min-h-48 md:p-7"
                >
                  {/* 진료과목 상세 페이지와 같은 사진: 오른쪽은 선명하게, 왼쪽으로 갈수록 흰색 (출처는 상세 페이지에 표기) */}
                  <span aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 w-[55%] md:w-[70%]">
                    <Image src={photo.src} alt="" fill sizes="(min-width: 1024px) 24vw, 35vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
                  </span>
                  <span aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-surface from-40% via-surface/80 via-65% to-transparent md:from-30% md:via-55%" />
                  <TreatmentIcon slug={t.slug} size={44} className="text-brand" />
                  <span className="mt-5 block">
                    <span className="flex items-center justify-between gap-2 text-h3 font-bold">
                      {t.label}
                      <Icon
                        name="arrow-right"
                        size={22}
                        className="shrink-0 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.55)] transition-transform duration-200 group-hover:translate-x-1"
                      />
                    </span>
                    <span className="mt-1 block text-[0.9375rem] text-ink-muted">{content.treatments[t.slug].description}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ───────── 04 진료 장비: 원장님이 실제로 쓰는 장비 (사진은 src/data/equipment.ts 에 고정, 설명만 원장님이 고쳐요) ───────── */
function Equipment({ content }: { content: SiteContent }) {
  const items = shownEquipment;
  if (!items.length) return null;
  const single = items.length === 1;
  return (
    <section aria-labelledby="equipment-title" className="section-y border-t border-line bg-surface">
      <Container>
        <SectionHeader index="04" label="진료 장비" id="equipment-title" title="진료에 쓰는 장비" />
        <ul className={`mt-12 grid gap-4 ${single ? '' : 'sm:grid-cols-2 lg:grid-cols-3'}`}>
          {items.map((e) => {
            return (
              <li
                key={e.slug}
                className={`overflow-hidden rounded-2xl border border-line bg-surface ${single ? 'md:grid md:grid-cols-[1.25fr_1fr]' : ''}`}
              >
                {/* 대표 사진 크게 + 두 번째 사진은 오른쪽 아래 작은 창 */}
                <div className="relative aspect-[4/3] bg-white">
                  {e.photos.map((ph, k) => (
                    <div
                      key={ph.src.src}
                      className={
                        k === 0
                          ? 'absolute inset-0'
                          : 'absolute right-3 bottom-3 aspect-[4/3] w-[32%] overflow-hidden rounded-xl border border-line bg-white shadow-[0_6px_18px_rgba(0,0,0,0.14)]'
                      }
                    >
                      <Image
                        src={ph.src}
                        alt={ph.alt}
                        fill
                        placeholder="blur"
                        sizes={
                          k === 0
                            ? single
                              ? '(min-width: 768px) 55vw, 100vw'
                              : '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw'
                            : '(min-width: 1024px) 12vw, 33vw'
                        }
                        className={ph.fit === 'contain' ? `object-contain ${k === 0 ? 'p-6' : 'p-1.5'}` : 'object-cover'}
                      />
                    </div>
                  ))}
                </div>
                <div className={`p-6 ${single ? 'md:flex md:flex-col md:justify-center md:p-10' : ''}`}>
                  <h3 className="text-h3 font-bold">{e.name}</h3>
                  <p className="mt-1 text-caption text-ink-muted">{e.model}</p>
                  <p className="mt-3 text-body text-ink-muted">{content.equipmentText[e.slug]}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

/* ───────── 06 진료시간 · 오시는 길 ───────── */
function Visit({ content }: { content: SiteContent }) {
  const hours = summarizeHours(content.hours, content.schedule);
  // 제목은 방문을 돕는 말로 (휴진 요일은 시간표·헤더에 이미 보여요). 진료시간·휴진 규칙에서 만들어요
  const sat = content.hours[6];
  const satLine = sat.closed ? '' : sat.close <= '13:00' ? '토요일 오전 진료' : '토요일 진료';
  // 공휴일이 있는 주에 정기 휴진 요일(목)에도 진료하면 '공휴일 대체 진료'
  const holidaySwap = content.schedule.holidayWeekOpen && [1, 2, 3, 4, 5].some((i) => content.hours[i].closed) ? '공휴일 대체 진료' : '';
  const visitTitle = [satLine, holidaySwap].filter(Boolean).join(' · ') || hours.closedTitle;
  return (
    <section aria-labelledby="visit-title" className="section-y border-t border-line">
      <Container>
        <SectionHeader
          index="06"
          label="진료시간 · 오시는 길"
          id="visit-title"
          title={visitTitle}
        />
        <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="rounded-2xl border border-line bg-surface p-5 md:p-8 lg:col-span-7">
            <h3 className="text-h3 font-bold">진료시간</h3>
            <div className="mt-4">
              <HoursTable />
            </div>
            <p className="mt-4 text-caption text-ink-muted">
              공휴일은 휴진합니다.{hours.holidayWeek && ` ${hours.holidayWeek}.`} 명절·임시 휴진은 아래와 공지로 알려 드립니다.
            </p>
            <UpcomingClosures className="mt-4" />
          </div>

          <div className="flex flex-col rounded-2xl border border-line bg-surface p-5 md:p-8 lg:col-span-5">
            <h3 className="text-h3 font-bold">오시는 길</h3>
            <p className="mt-4 text-[1.125rem] leading-relaxed font-semibold">{clinic.address.road}</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <CopyAddress text={clinic.address.road} />
              <Button href={clinic.links.kakaoMapTo} variant="secondary" size="md" external>
                카카오맵 길찾기
              </Button>
              <Button href={clinic.links.naverPlace} variant="secondary" size="md" external>
                네이버 지도
              </Button>
            </div>
            <dl className="mt-6 space-y-4 border-t border-line pt-6 text-[1rem]">
              <div className="flex gap-3">
                <dt className="shrink-0">
                  <Icon name="parking" size={22} className="text-ink-muted" />
                  <span className="sr-only">주차</span>
                </dt>
                <dd>{clinic.parking[0]}</dd>
              </div>
              <div className="flex gap-3">
                <dt className="shrink-0">
                  <Icon name="bus" size={22} className="text-ink-muted" />
                  <span className="sr-only">버스</span>
                </dt>
                <dd>{clinic.transit.bus}</dd>
              </div>
            </dl>
            <KakaoMap compact className="mt-6 lg:flex-1" />
            <Link href="/location" className="mt-auto inline-flex min-h-12 items-center gap-2 pt-6 font-semibold underline-offset-4 hover:underline">
              주차 · 교통 자세히 보기
              <Icon name="arrow-right" size={18} />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

/* ───────── 마무리 CTA ───────── */
function ClosingCta() {
  return (
    <section aria-labelledby="closing-title" className="border-t border-line bg-paper">
      <Container className="py-16 md:py-20">
        {/* 진료과목·원장 소개 페이지의 전화 예약 카드와 같은 모양: 왼쪽 글 + 오늘 상태, 오른쪽 전화 버튼 */}
        <div className="flex flex-col gap-7 rounded-[1.75rem] border border-line bg-surface p-6 md:flex-row md:items-center md:justify-between md:gap-10 md:p-10 lg:px-12">
          <div>
            <h2 id="closing-title" className="text-h2">
              치료가 필요한지부터 함께 확인합니다
            </h2>
            <p className="mt-3 text-body text-ink-muted">전화로 예약 상담과 방문 일정을 확인할 수 있습니다. 방문 시 예약자 우선으로 진료됩니다.</p>
            <TodayStatus tone="bare" className="mt-4" />
          </div>
          <Button href={clinic.phoneHref} className="tabular w-full shrink-0 text-[1.125rem] md:w-auto md:min-w-[17rem]">
            <Icon name="phone" size={22} />
            {clinic.phone} 전화 예약
          </Button>
        </div>
      </Container>
    </section>
  );
}

import Link from 'next/link';
import Container from '@/components/common/Container';
import Logo from './Logo';
import { clinic, navigation, treatments } from '@/data/clinic';

export default function Footer() {
  const year = new Date().getFullYear();
  const linkCls = 'inline-flex min-h-11 items-center underline-offset-4 hover:underline';

  return (
    <footer className="bg-brand text-paper">
      <span aria-hidden="true" className="block h-px bg-metal opacity-60" />
      <Container className="py-12 md:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-5 max-w-[22rem] text-[1.0625rem] leading-relaxed font-medium text-paper/90">{clinic.slogan}</p>
            <p className="mt-2 text-caption text-paper/70">{clinic.openedYear}년부터 진접에서 진료하고 있습니다.</p>
          </div>

          <div>
            <h2 className="text-eyebrow text-paper/75">진료시간</h2>
            {/* 모바일: 한 줄 요약 / 태블릿 이상: 목록 */}
            <p className="tabular mt-3 text-[1rem] leading-relaxed md:hidden">
              평일 09:30 - 18:00 · 토 09:30 - 13:00
              <br />
              <strong className="font-semibold">목 · 일 · 공휴일 휴진</strong>
            </p>
            <ul className="mt-3 hidden space-y-1.5 text-[1rem] md:block">
              <li className="tabular">{clinic.hoursSummary.weekday}</li>
              <li className="tabular">{clinic.hoursSummary.saturday}</li>
              <li className="tabular">{clinic.hoursSummary.lunch}</li>
              <li className="font-semibold">{clinic.hoursSummary.closed}</li>
            </ul>
          </div>

          <div>
            <h2 className="text-eyebrow text-paper/75">연락처 · 위치</h2>
            <ul className="mt-3 space-y-1.5 text-[1rem]">
              <li>
                <a href={clinic.phoneHref} className="tabular inline-flex min-h-11 items-center text-[1.25rem] font-bold underline-offset-4 hover:underline">
                  {clinic.phone}
                </a>
              </li>
              <li className="text-paper/90">{clinic.address.road}</li>
              <li className="flex flex-wrap gap-x-4 pt-1">
                <a href={clinic.links.naverPlace} target="_blank" rel="noopener noreferrer" className={`${linkCls} underline`}>
                  네이버 플레이스<span className="sr-only">(새 창)</span>
                </a>
                <a href={clinic.links.naverCafe} target="_blank" rel="noopener noreferrer" className={`${linkCls} underline`}>
                  네이버 카페<span className="sr-only">(새 창)</span>
                </a>
              </li>
            </ul>
          </div>

          <nav aria-label="사이트맵">
            <h2 className="text-eyebrow text-paper/75">바로가기</h2>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 text-[1rem]">
              {navigation
                .filter((n) => n.href !== '/treatments')
                .flatMap((n) => n.children ?? [n])
                .map((item) => (
                  <li key={item.href + item.label}>
                    <Link href={item.href} className={linkCls}>
                      {item.label}
                    </Link>
                  </li>
                ))}
              {treatments.map((t) => (
                <li key={t.slug}>
                  <Link href={`/treatments/${t.slug}`} className={linkCls}>
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-12 border-t border-paper/15 pt-6 text-caption text-paper/70">
          <p>
            {clinic.name} · 대표자 {clinic.business.representative} · 사업자등록번호 {clinic.business.registrationNumber}
          </p>
          <p className="mt-1">{clinic.address.road}</p>
          <p className="mt-1">© {year} {clinic.name}</p>
        </div>
      </Container>
    </footer>
  );
}

import Link from 'next/link';
import type React from 'react';
import Icon from '@/components/common/Icon';
import { clinic } from '@/data/clinic';
import CtaStatusNote from './CtaStatusNote';

/** 예약은 전화로만 받아요. 진료시간 확인과 길찾기를 함께 둬요. */
const actions = [
  { key: 'phone', label: '전화 예약', icon: 'phone', href: clinic.phoneHref, external: false, primary: true },
  { key: 'hours', label: '진료시간', icon: 'clock', href: '/guide', external: false, primary: false },
  { key: 'map', label: '길찾기', icon: 'map', href: clinic.links.kakaoMapTo, external: true, primary: false },
] as const;

/**
 * 태블릿·모바일(~1023px): 화면 하단 고정 바 (엄지로 누르기 쉬운 높이 + 아이폰 홈 인디케이터 여백)
 * 진료 시간이 아닐 때는 바 위에 '내일 오전 9시 30분부터 진료' 같은 한 줄을 보여줘요.
 * 일반 PC(1024~1535px): 헤더에 전화·예약이 있어서 따로 띄우지 않아요 (콘텐츠 가림 방지)
 * 넓은 PC(1536px~): 여백이 충분해서 오른쪽 아래 세로 버튼 묶음 표시
 */
export default function FloatingCTA() {
  return (
    <>
      <nav
        aria-label="빠른 연락"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface shadow-[0_-8px_24px_rgba(20,24,28,0.07)] lg:hidden"
      >
        <CtaStatusNote />
        <ul className="mx-auto grid max-w-[44rem] grid-cols-[1.5fr_1fr_1fr] gap-2 px-3 py-2 md:px-0">
          {actions.map((a) => (
            <li key={a.key}>
              <ActionLink
                action={a}
                className={`flex h-14 items-center justify-center gap-1.5 rounded-xl text-button ${
                  a.primary ? 'bg-brand text-on-brand' : 'border border-line bg-paper text-ink'
                }`}
              >
                <Icon name={a.icon} size={20} />
                {a.label}
              </ActionLink>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="빠른 연락" className="fixed right-6 bottom-6 z-30 hidden 2xl:block">
        <ul className="flex flex-col gap-2">
          {actions.map((a) => (
            <li key={a.key}>
              <ActionLink
                action={a}
                className={`flex size-[4.5rem] flex-col items-center justify-center gap-1 rounded-2xl text-[0.8125rem] font-semibold shadow-[0_6px_20px_rgba(0,0,0,0.12)] transition-transform hover:-translate-y-0.5 ${
                  a.primary ? 'bg-brand text-on-brand' : 'border border-line bg-surface text-ink'
                }`}
              >
                <Icon name={a.icon} size={22} />
                {a.label}
              </ActionLink>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

type Action = (typeof actions)[number];

function ActionLink({ action, className, children }: { action: Action; className: string; children: React.ReactNode }) {
  if (action.href.startsWith('/')) {
    return (
      <Link href={action.href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={action.href}
      className={className}
      {...(action.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
      {action.external && <span className="sr-only">(새 창)</span>}
    </a>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import Logo from './Logo';
import MobileMenu from './MobileMenu';
import { clinic, navigation, type NavItem } from '@/data/clinic';
import { useSiteContent } from '@/components/common/SiteContentProvider';
import { useHideOnScroll } from '@/lib/use-hide-on-scroll';

function isActive(pathname: string, item: NavItem) {
  if (item.children) return item.children.some((c) => pathname.startsWith(c.href)) || pathname.startsWith(item.href);
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/** PC(1024px~): 드롭다운 GNB / 태블릿·모바일: 전화 버튼 + 전체 메뉴 */
export default function Header() {
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuId = useId();
  const [scrolled, setScrolled] = useState(false);
  /** 모바일·태블릿: 아래로 읽는 동안 헤더를 위로 숨겨 본문을 넓게 (PC는 그대로 고정) */
  const hideOnScroll = useHideOnScroll();
  const tucked = hideOnScroll && !mobileOpen;
  const { summary, descriptions } = useSiteContent();
  /** 진료과목 메뉴 설명은 원장님이 고친 문구로 */
  const describe = (href: string, fallback?: string) => {
    const slug = href.startsWith('/treatments/') ? (href.slice(12) as keyof typeof descriptions) : null;
    return (slug && descriptions[slug]) || fallback;
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const raf = window.requestAnimationFrame(onScroll);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    const onClick = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [openMenu]);

  return (
    <header
      data-scrolled={scrolled}
      className={`glass-bar sticky top-0 z-40 border-b border-line/70 transition-[box-shadow,translate] duration-300 focus-within:translate-y-0 motion-reduce:transition-none data-[scrolled=true]:shadow-[0_6px_24px_rgba(20,24,28,0.06)] ${
        tucked ? 'max-lg:-translate-y-full' : ''
      }`}
    >
      <Container
        className={`flex h-16 items-center justify-between gap-4 transition-[height] duration-200 ${scrolled ? 'lg:h-16' : 'lg:h-20'}`}
      >
        <Logo onClick={() => setOpenMenu(null)} />

        {/* PC GNB */}
        <nav ref={navRef} aria-label="주 메뉴" className="hidden h-full lg:block">
          <ul className="flex h-full items-center gap-1">
            {navigation.map((item) => {
              const active = isActive(pathname, item);
              if (!item.children) {
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`relative inline-flex min-h-12 items-center rounded-lg px-4 text-nav transition-colors hover:bg-brand-soft ${
                        active ? 'font-semibold text-brand-deep' : 'text-ink'
                      }`}
                    >
                      {item.label}
                      {active && <span aria-hidden="true" className="absolute inset-x-4 bottom-1 h-0.5 rounded bg-metal" />}
                    </Link>
                  </li>
                );
              }
              const open = openMenu === item.label;
              const panelId = `${menuId}-${item.label}`;
              return (
                <li
                  key={item.label}
                  className="relative"
                  onMouseEnter={() => setOpenMenu(item.label)}
                  onMouseLeave={() => setOpenMenu(null)}
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={panelId}
                    onClick={() => setOpenMenu(open ? null : item.label)}
                    className={`relative inline-flex min-h-12 items-center gap-1 rounded-lg px-4 text-nav transition-colors hover:bg-brand-soft ${
                      active ? 'font-semibold text-brand-deep' : ''
                    }`}
                  >
                    {item.label}
                    <Icon
                      name="chevron-down"
                      size={18}
                      className={`transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                    {active && <span aria-hidden="true" className="absolute inset-x-4 bottom-1 h-0.5 rounded bg-metal" />}
                  </button>
                  <div
                    id={panelId}
                    hidden={!open}
                    className="absolute top-full left-1/2 z-50 w-[19rem] -translate-x-1/2 pt-2"
                  >
                    <ul className="rounded-2xl border border-line bg-surface p-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_40px_-18px_rgba(20,24,28,0.3)]">
                      {item.children.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <li key={child.href}>
                            <Link
                              href={child.href}
                              aria-current={childActive ? 'page' : undefined}
                              onClick={() => setOpenMenu(null)}
                              className={`flex min-h-12 flex-col justify-center rounded-xl px-4 py-2.5 transition-colors hover:bg-brand-soft ${
                                childActive ? 'bg-brand-soft' : ''
                              }`}
                            >
                              <span className="text-[1rem] font-semibold">{child.label}</span>
                              {describe(child.href, child.description) && (
                                <span className="text-caption text-ink-muted">{describe(child.href, child.description)}</span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* PC 오른쪽: 전화 예약 (예약은 전화로만 받아요) */}
        <div className="hidden items-center gap-4 lg:flex">
          {summary.chip && (
            <span className="rounded-full border border-line bg-surface/60 px-3 py-1.5 text-caption font-semibold text-brand-deep">
              {summary.chip}
            </span>
          )}
          <a
            href={clinic.phoneHref}
            className="tabular inline-flex min-h-12 items-center gap-2 btn-fill rounded-xl px-5 text-button transition-colors"
          >
            <Icon name="phone" size={20} />
            {clinic.phone}
            <span className="sr-only">로 전화 예약</span>
          </a>
        </div>

        {/* 태블릿·모바일: 전화 + 메뉴 */}
        <div className="flex items-center gap-1 lg:hidden">
          <a
            href={clinic.phoneHref}
            className="tabular hidden min-h-12 items-center gap-2 rounded-lg px-3 text-[1.0625rem] font-bold md:inline-flex"
          >
            <Icon name="phone" size={22} className="text-ink" />
            {clinic.phone}
          </a>
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            aria-label={mobileOpen ? '전체 메뉴 닫기' : '전체 메뉴 열기'}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex size-12 items-center justify-center rounded-xl hover:bg-brand-soft"
          >
            <Icon name={mobileOpen ? 'close' : 'menu'} size={28} />
          </button>
        </div>
      </Container>

      <MobileMenu id="mobile-menu" open={mobileOpen} onClose={closeMobile} onNavigate={() => setMobileOpen(false)} pathname={pathname} toggleRef={menuButtonRef} />
    </header>
  );
}

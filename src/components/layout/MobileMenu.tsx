'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type React from 'react';
import Icon from '@/components/common/Icon';
import { clinic, navigation } from '@/data/clinic';
import { useSiteContent } from '@/components/common/SiteContentProvider';

type Props = {
  id: string;
  open: boolean;
  onClose: () => void;
  onNavigate: () => void;
  pathname: string;
  toggleRef: React.RefObject<HTMLButtonElement | null>;
};

/**
 * 태블릿·모바일 전체 메뉴.
 * 중장년 환자분도 쉽게 쓰도록 하위 메뉴를 접지 않고 모두 펼쳐 보여줘요. (아코디언 X)
 * - 헤더의 열기/닫기 버튼(aria-expanded)이 조작하는 펼침 메뉴예요.
 * - 열리면 첫 링크로 포커스 이동, Tab 은 [닫기 버튼 + 메뉴] 안에서만 순환, Esc 로 닫기, 배경 스크롤 잠금
 */
export default function MobileMenu({ id, open, onClose, onNavigate, pathname, toggleRef }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const { summary } = useSiteContent();

  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    panel?.querySelector<HTMLElement>('a, button')?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const items = [
        ...(toggleRef.current ? [toggleRef.current] : []),
        ...panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
      ];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, toggleRef]);

  if (!open) return null;

  // 헤더가 유리(backdrop-filter)라서 그 안의 fixed 요소는 헤더 높이에 갇혀요 → body 로 꺼내 그려요
  return createPortal(
    <div
      id={id}
      ref={panelRef}
      className="fixed inset-x-0 top-16 bottom-0 z-40 overflow-y-auto overscroll-contain bg-paper/90 backdrop-blur-2xl backdrop-saturate-150 lg:hidden"
    >
      <nav aria-label="전체 메뉴" className="mx-auto max-w-[44rem] px-5 pt-4 pb-10 md:px-8">
        <ul className="divide-y divide-line">
          <li>
            <Link
              href="/"
              onClick={onNavigate}
              aria-current={pathname === '/' ? 'page' : undefined}
              className="flex min-h-14 items-center text-h3"
            >
              홈
            </Link>
          </li>
          {navigation.map((item) =>
            item.children ? (
              <li key={item.label} className="py-3">
                <p className="pb-1 text-eyebrow text-brand-deep">{item.label}</p>
                <ul className={`grid gap-x-4 ${item.children.length > 2 ? 'grid-cols-2' : 'md:grid-cols-2'}`}>
                  {item.children.map((child) => {
                    const active = pathname === child.href;
                    return (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={onNavigate}
                          aria-current={active ? 'page' : undefined}
                          className={`flex min-h-14 items-center justify-between gap-3 rounded-lg text-[1.125rem] font-semibold ${
                            active ? 'text-brand-deep' : ''
                          }`}
                        >
                          <span>
                            {child.label}
                            {child.description && item.children!.length <= 2 && (
                              <span className="block text-caption font-normal text-ink-muted">{child.description}</span>
                            )}
                          </span>
                          <Icon name="arrow-right" size={20} className="shrink-0 text-ink-muted" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ) : (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={pathname === item.href ? 'page' : undefined}
                  className={`flex min-h-14 items-center justify-between text-h3 ${
                    pathname === item.href ? 'text-brand-deep' : ''
                  }`}
                >
                  {item.label}
                  <Icon name="arrow-right" size={20} className="text-ink-muted" />
                </Link>
              </li>
            ),
          )}
        </ul>

        <div className="glass-panel mt-6 rounded-2xl p-5">
          <p className="flex items-center gap-2 text-eyebrow text-brand-deep">
            <Icon name="clock" size={18} />
            진료시간
          </p>
          <ul className="mt-2 space-y-1 text-[1.0625rem]">
            {[summary.weekday, summary.saturday, summary.sunday, summary.lunch].filter(Boolean).map((line) => (
              <li key={line} className="tabular">
                {line}
              </li>
            ))}
            <li className="font-semibold">{summary.closed}</li>
          </ul>
          <a
            href={clinic.phoneHref}
            className="tabular mt-4 flex min-h-14 items-center justify-center gap-2 rounded-xl bg-brand text-info text-on-brand hover:bg-brand-hover"
          >
            <Icon name="phone" size={22} />
            {clinic.phone} 전화하기
          </a>
        </div>
      </nav>
    </div>,
    document.body,
  );
}

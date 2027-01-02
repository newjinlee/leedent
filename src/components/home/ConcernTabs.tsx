'use client';

import Link from 'next/link';
import { useId, useRef, useState, type KeyboardEvent } from 'react';
import Icon from '@/components/common/Icon';
import { concerns } from '@/data/concerns';

/**
 * 고민별로 찾기: 왼쪽 질문 탭 / 오른쪽 설명 패널.
 * WAI-ARIA 탭 패턴 (화살표·Home·End 이동, 선택 탭만 Tab 순서에 포함).
 * 모바일은 질문 탭이 가로로 넘어가는 칩 목록이 돼요.
 */
export default function ConcernTabs() {
  const [active, setActive] = useState(0);
  const base = useId().replace(/:/g, '');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const focusTab = (i: number) => {
    const next = (i + concerns.length) % concerns.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const map: Record<string, () => void> = {
      ArrowDown: () => focusTab(i + 1),
      ArrowRight: () => focusTab(i + 1),
      ArrowUp: () => focusTab(i - 1),
      ArrowLeft: () => focusTab(i - 1),
      Home: () => focusTab(0),
      End: () => focusTab(concerns.length - 1),
    };
    if (map[e.key]) {
      e.preventDefault();
      map[e.key]();
    }
  };

  const c = concerns[active];

  return (
    <div className="grid gap-6 lg:grid-cols-12 lg:gap-10">
      <div
        role="tablist"
        aria-label="고민 고르기"
        aria-orientation="vertical"
        className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 lg:col-span-5 lg:mx-0 lg:flex-col lg:gap-2 lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {concerns.map((item, i) => {
          const selected = i === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${base}-tab-${i}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${base}-panel`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={`group flex min-h-12 shrink-0 snap-start items-center gap-4 rounded-full border px-5 text-left text-[1rem] font-semibold whitespace-nowrap transition-colors duration-200 lg:min-h-20 lg:rounded-xl lg:border-0 lg:px-4 lg:text-[1.1875rem] lg:whitespace-normal ${
                selected
                  ? 'border-brand bg-brand text-on-brand lg:bg-surface lg:text-ink lg:shadow-[0_6px_20px_rgba(20,24,28,0.07)] lg:ring-1 lg:ring-line'
                  : 'border-line bg-surface text-ink-muted hover:text-ink lg:bg-transparent'
              }`}
            >
              <span aria-hidden="true" className={`tabular hidden w-8 text-[0.9375rem] font-medium lg:block ${selected ? 'text-ink' : 'text-ink-muted'}`}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="flex-1">{item.question}</span>
              <Icon
                name="arrow-right"
                size={20}
                className={`hidden shrink-0 transition-transform duration-200 lg:block ${selected ? 'translate-x-0 text-ink' : '-translate-x-1 opacity-0 group-hover:opacity-60'}`}
              />
            </button>
          );
        })}
      </div>

      <div
        id={`${base}-panel`}
        role="tabpanel"
        aria-labelledby={`${base}-tab-${active}`}
        tabIndex={0}
        className="relative overflow-hidden rounded-[1.75rem] border border-line bg-surface p-6 md:p-10 lg:col-span-7"
      >
        <span aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-metal opacity-50 blur-2xl" />
        <div className="relative">
          {/* 고른 질문은 왼쪽에 이미 보여서, 패널은 답(제목)부터 */}
          <h3 className="text-h2">{c.title}</h3>
          <p className="mt-4 text-body text-ink-muted">{c.body}</p>

          <h4 className="mt-8 text-[1rem] font-bold">진료실에서 먼저 확인하는 것</h4>
          <ol className="mt-3 grid gap-2 sm:grid-cols-3">
            {c.checks.map((ch, i) => (
              <li key={ch} className="rounded-xl border border-line bg-paper px-4 py-3 text-[0.9375rem] leading-snug">
                <span aria-hidden="true" className="tabular mb-1 block text-[0.8125rem] font-semibold text-brand-deep">
                  {String(i + 1).padStart(2, '0')}
                </span>
                {ch}
              </li>
            ))}
          </ol>

          {c.note && (
            <p className="mt-6 text-[0.9375rem] text-ink-muted">
              {c.note.text}{' '}
              <Link href={c.note.href} className="font-semibold text-ink underline underline-offset-4">
                {c.note.linkLabel}
              </Link>
            </p>
          )}

          {/* 다음 행동: 첫 진료는 남색 글자 링크로 크게, 나머지는 작은 칩 */}
          {(() => {
            const [first, ...rest] = c.related;
            return (
              <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                {first && (
                  <Link
                    href={`/treatments/${first.slug}`}
                    className="group inline-flex min-h-11 items-center gap-2 text-[1.125rem] font-bold text-brand underline-offset-4 hover:underline"
                  >
                    {first.label} 자세히 보기
                    <Icon name="arrow-right" size={20} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
                {rest.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mr-1 text-caption text-ink-muted">함께 보기</span>
                    {rest.map((r) => (
                      <Link
                        key={r.slug + r.label}
                        href={`/treatments/${r.slug}`}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[0.9375rem] font-semibold hover:border-ink"
                      >
                        {r.label}
                        <Icon name="arrow-right" size={16} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

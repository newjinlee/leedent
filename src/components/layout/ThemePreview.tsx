'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import Icon from '@/components/common/Icon';
import { DEFAULT_THEME, THEME_STORAGE_KEY, themes, type ThemeId } from '@/data/themes';

function readStoredTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (themes.some((t) => t.id === saved)) return saved as ThemeId;
  } catch {
    /* noop */
  }
  return DEFAULT_THEME;
}

/**
 * 원장님 미리보기용 테마 선택기. 주소 뒤에 ?preview=1 을 붙였을 때만 보여요.
 * 일반 방문자에게는 아무것도 렌더링하지 않고, 테마도 기본값(프로스트 실버) 그대로예요.
 */
const noopSubscribe = () => () => {};

export default function ThemePreview() {
  const enabled = useSearchParams().get('preview') === '1';
  // 서버 HTML 에는 선택기를 넣지 않고, 브라우저에서 화면을 넘겨받은 뒤에만 그려요.
  // (저장된 테마는 브라우저에만 있어서, 처음부터 그리면 서버·브라우저 화면이 달라 hydration 오류가 나요)
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!enabled || !hydrated) return null;
  return <ThemePicker />;
}

function ThemePicker() {
  const [theme, setTheme] = useState<ThemeId>(readStoredTheme);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      /* noop */
    }
  }, [theme]);

  return (
    <div className="fixed bottom-24 left-3 z-50 lg:bottom-6 lg:left-6">
      <fieldset
          id={panelId}
          hidden={!open}
          className="mb-2 max-h-[calc(100svh-10rem)] w-[16.5rem] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface p-4 shadow-[0_12px_32px_rgba(0,0,0,0.15)]"
        >
          <legend className="sr-only">테마 색상 선택</legend>
          <p className="text-[1rem] font-bold">테마 미리보기</p>
          <p className="mt-0.5 text-caption text-ink-muted">원장님 확인용 · 방문자에게는 안 보여요</p>
          <div className="mt-3 space-y-1">
            {themes.map((t) => (
              <label
                key={t.id}
                className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 has-[:checked]:bg-brand-soft has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-brand-deep"
              >
                <input
                  type="radio"
                  name="theme"
                  value={t.id}
                  checked={theme === t.id}
                  onChange={() => setTheme(t.id)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className="size-7 shrink-0 rounded-full border border-black/10"
                  style={{ background: t.swatch }}
                />
                <span className="flex flex-col leading-tight">
                  <span className="text-[1rem] font-semibold">{t.label}</span>
                  <span className="text-caption text-ink-muted">{t.origin}</span>
                </span>
                {theme === t.id && <span className="ml-auto text-caption font-semibold text-brand-deep">선택됨</span>}
              </label>
            ))}
          </div>
        </fieldset>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-12 items-center gap-2 rounded-full bg-ink px-4 text-button text-paper shadow-[0_6px_20px_rgba(0,0,0,0.2)] ring-2 ring-paper"
      >
        <Icon name="palette" size={20} />
        {open ? '닫기' : '테마 바꿔보기'}
      </button>
    </div>
  );
}

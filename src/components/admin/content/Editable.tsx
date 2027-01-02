'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { adWarnings, type Pair } from '@/lib/site-content';

/**
 * 사이트에 보이는 글자 그대로 고치는 칸.
 * 바깥 글꼴·크기·색을 그대로 물려받는 자동 높이 textarea 라서, 쓴 모양이 실제 화면과 같아요.
 * 누르면 연한 바탕이 깔리고, 아래에 글자 수 · 주의 표현이 작게 보여요.
 */
export function Editable({
  value,
  onChange,
  label,
  max,
  multiline = false,
  error,
  allowEmpty = false,
  placeholder,
  inputRef,
  onEnter,
  onBackspaceEmpty,
  className = '',
  hint,
}: {
  value: string;
  onChange: (v: string) => void;
  /** 스크린리더·안내용 이름 (예: '큰 제목') */
  label: string;
  max?: number;
  /** 줄바꿈 허용 (아니면 Enter 는 onEnter 로) */
  multiline?: boolean;
  /** 직접 정한 오류 문구 (없으면 비었는지·글자 수로 판단) */
  error?: string;
  allowEmpty?: boolean;
  placeholder?: string;
  inputRef?: (el: HTMLTextAreaElement | null) => void;
  onEnter?: () => void;
  onBackspaceEmpty?: () => void;
  className?: string;
  /** 칸을 눌렀을 때만 보이는 안내 (예: 두 줄까지, 한 줄에 22자) */
  hint?: ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const [focused, setFocused] = useState(false);

  // 내용·폭이 바뀌면 높이를 다시 맞춰요
  const fit = () => {
    const el = ref.current;
    if (!el) return;
    el.style.height = '0px';
    el.style.height = `${el.scrollHeight}px`;
  };
  useLayoutEffect(fit, [value]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const len = value.trim().length;
  const err = error || (!allowEmpty && len === 0 ? '비어 있어요' : max && len > max ? `${max}자를 넘어요` : '');
  const warn = adWarnings(value);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !multiline && !e.nativeEvent.isComposing) {
      e.preventDefault();
      onEnter?.();
    }
    if (e.key === 'Backspace' && value === '' && onBackspaceEmpty) {
      e.preventDefault();
      onBackspaceEmpty();
    }
  };

  return (
    <span className={`relative block ${className}`}>
      <textarea
        ref={(el) => {
          ref.current = el;
          inputRef?.(el);
        }}
        rows={1}
        value={value}
        aria-label={label}
        aria-invalid={!!err}
        placeholder={placeholder ?? `${label} 쓰기`}
        onChange={(e) => onChange(multiline ? e.target.value : e.target.value.replace(/\n/g, ' '))}
        onKeyDown={onKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`-mx-1.5 block w-[calc(100%+0.75rem)] resize-none overflow-hidden rounded-md border-0 bg-transparent px-1.5 py-0 [font:inherit] [letter-spacing:inherit] text-inherit outline-none placeholder:text-current/40 hover:bg-current/[0.06] focus:bg-current/[0.08] focus:ring-2 focus:ring-current/25 ${
          err ? 'ring-2 ring-[#d4503c]' : ''
        }`}
      />
      {(focused || err || warn.length > 0) && (
        <span className="mt-1 flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-[0.8125rem] leading-snug font-normal tracking-normal not-italic">
          <span className="min-w-0">
            {hint && focused && <span className="block opacity-70">{hint}</span>}
            {err && <span className="block font-semibold text-[#d4503c]">{err}</span>}
            {warn.length > 0 && <span className="block opacity-80">의료광고 주의: {warn.join(', ')}이 들어 있어요. 한 번 더 확인해 주세요.</span>}
          </span>
          {max && (
            <span className={`tabular shrink-0 ${len > max ? 'font-bold text-[#d4503c]' : 'opacity-60'}`}>
              {len}/{max}
            </span>
          )}
        </span>
      )}
    </span>
  );
}

/** 작은 동작 버튼 (지우기, 위/아래로) */
export function MiniButton({ children, label, onClick, disabled }: { children: ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-lg border border-current/20 bg-transparent px-2 text-[0.8125rem] font-semibold tracking-normal opacity-70 hover:opacity-100 disabled:opacity-25"
    >
      {children}
    </button>
  );
}

export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 inline-flex min-h-11 items-center rounded-xl border border-dashed border-current/40 px-4 text-[0.9375rem] font-semibold tracking-normal opacity-80 hover:opacity-100"
    >
      {children}
    </button>
  );
}

/** 포커스를 옮길 칸 번호를 기억했다가, 그려진 뒤에 옮겨요 */
function useFocusAfterRender() {
  const refs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const pending = useRef<number | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const i = pending.current;
    if (i === null) return;
    pending.current = null;
    const el = refs.current[i];
    if (el) {
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    }
  }, [tick]);
  const focus = (i: number) => {
    pending.current = i;
    setTick((t) => t + 1);
  };
  return { refs, focus };
}

/**
 * 한 줄씩 쓰는 목록 (주요 이력, 이런 분께, 알아두세요 …).
 * Enter → 아래에 새 줄, 빈 줄에서 지우기(←) → 줄 삭제. 블로그 글 쓰듯이.
 */
export function EditableList({
  value,
  onChange,
  label,
  max,
  maxItems,
  allowEmpty = false,
  multiline = false,
  render,
  addLabel = '+ 한 줄 추가',
  emptyText,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  label: string;
  max: number;
  maxItems: number;
  allowEmpty?: boolean;
  /** 문단처럼 긴 글 (Enter 대신 '추가' 버튼으로 새 문단) */
  multiline?: boolean;
  /** 한 줄을 사이트 모양으로 감싸기 */
  render: (field: ReactNode, i: number, tools: ReactNode) => ReactNode;
  addLabel?: string;
  emptyText?: string;
}) {
  const { refs, focus } = useFocusAfterRender();
  const insert = (at: number) => {
    if (value.length >= maxItems) return;
    onChange([...value.slice(0, at), '', ...value.slice(at)]);
    focus(at);
  };
  const remove = (i: number) => {
    onChange(value.filter((_, j) => j !== i));
    focus(Math.max(0, i - 1));
  };
  const filled = value.filter((s) => s.trim()).length;

  return (
    <>
      {value.length === 0 && emptyText && <p className="text-[0.9375rem] opacity-60">{emptyText}</p>}
      {value.map((v, i) =>
        render(
          <Editable
            value={v}
            label={`${label} ${i + 1}`}
            max={max}
            multiline={multiline}
            inputRef={(el) => {
              refs.current[i] = el;
            }}
            onChange={(t) => onChange(value.map((x, j) => (j === i ? t : x)))}
            onEnter={() => insert(i + 1)}
            onBackspaceEmpty={value.length > 1 || allowEmpty ? () => remove(i) : undefined}
            // 빈 줄은 저장할 때 빠져서, 줄 하나하나는 비어 있어도 괜찮아요 (목록 전체가 비면 아래에서 알려요)
            allowEmpty
          />,
          i,
          <MiniButton label={`${label} ${i + 1} 지우기`} onClick={() => remove(i)} disabled={!allowEmpty && value.length <= 1}>
            지우기
          </MiniButton>,
        ),
      )}
      {value.length < maxItems ? (
        <AddButton onClick={() => insert(value.length)}>{addLabel}</AddButton>
      ) : (
        <p className="mt-2 text-[0.8125rem] opacity-60">{maxItems}줄까지 쓸 수 있어요.</p>
      )}
      {!allowEmpty && filled === 0 && <p className="mt-1 text-[0.8125rem] font-semibold text-[#d4503c]">한 줄 이상 써 주세요.</p>}
    </>
  );
}

/** 제목 + 설명 묶음 목록 (진료 원칙, 치료 과정, 자주 묻는 질문) */
export function EditablePairs({
  value,
  onChange,
  itemName,
  titleMax,
  bodyMax,
  maxItems,
  fixed = false,
  render,
}: {
  value: Pair[];
  onChange: (v: Pair[]) => void;
  itemName: string;
  titleMax: number;
  bodyMax: number;
  maxItems: number;
  /** 개수 고정 (진료 원칙 3개) */
  fixed?: boolean;
  render: (title: ReactNode, body: ReactNode, i: number, tools: ReactNode) => ReactNode;
}) {
  const bodyRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const { refs: titleRefs, focus } = useFocusAfterRender();
  const update = (i: number, patch: Partial<Pair>) => onChange(value.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  const move = (i: number, by: number) => {
    const next = [...value];
    [next[i], next[i + by]] = [next[i + by], next[i]];
    onChange(next);
  };
  return (
    <>
      {value.map((p, i) =>
        render(
          <Editable
            value={p.title}
            label={`${itemName} ${i + 1} 제목`}
            max={titleMax}
            inputRef={(el) => {
              titleRefs.current[i] = el;
            }}
            onChange={(t) => update(i, { title: t })}
            onEnter={() => bodyRefs.current[i]?.focus()}
          />,
          <Editable
            value={p.body}
            label={`${itemName} ${i + 1} 설명`}
            max={bodyMax}
            multiline
            inputRef={(el) => {
              bodyRefs.current[i] = el;
            }}
            onChange={(t) => update(i, { body: t })}
          />,
          i,
          fixed ? null : (
            <span className="flex gap-1">
              <MiniButton label={`${itemName} ${i + 1} 위로`} disabled={i === 0} onClick={() => move(i, -1)}>
                ↑
              </MiniButton>
              <MiniButton label={`${itemName} ${i + 1} 아래로`} disabled={i === value.length - 1} onClick={() => move(i, 1)}>
                ↓
              </MiniButton>
              <MiniButton label={`${itemName} ${i + 1} 지우기`} onClick={() => onChange(value.filter((_, j) => j !== i))}>
                지우기
              </MiniButton>
            </span>
          ),
        ),
      )}
      {!fixed &&
        (value.length < maxItems ? (
          <AddButton
            onClick={() => {
              onChange([...value, { title: '', body: '' }]);
              focus(value.length);
            }}
          >
            + {itemName} 추가
          </AddButton>
        ) : (
          <p className="mt-2 text-[0.8125rem] opacity-60">{maxItems}개까지 쓸 수 있어요.</p>
        ))}
    </>
  );
}

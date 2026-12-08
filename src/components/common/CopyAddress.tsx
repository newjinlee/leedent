'use client';

import { useState } from 'react';
import Icon from './Icon';

/** 주소 복사 버튼. 결과는 aria-live 로 읽어 줘요. */
export default function CopyAddress({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* 복사를 막은 브라우저: 아무것도 하지 않아요 */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-button hover:border-ink"
    >
      <Icon name={copied ? 'check' : 'copy'} size={18} />
      <span aria-live="polite">{copied ? '복사했습니다' : '주소 복사'}</span>
    </button>
  );
}

import type { ReactNode } from 'react';

type Props = {
  /** 섹션 번호 (예: '01'). 장식이라 화면 낭독기에서는 숨겨요 */
  index?: string;
  label: string;
  title: ReactNode;
  description?: ReactNode;
  id: string;
  tone?: 'light' | 'dark';
  className?: string;
};

/** 메인 섹션 머리: 은빛 번호 + 작은 이름 + 제목 + 설명 */
export default function SectionHeader({ index, label, title, description, id, tone = 'light', className = '' }: Props) {
  const muted = tone === 'light' ? 'text-ink-muted' : 'text-paper/80';
  const labelColor = tone === 'light' ? 'text-brand-deep' : 'text-paper/80';
  return (
    <div className={className}>
      <div className="flex items-end gap-4">
        {index && (
          <span aria-hidden="true" className={`tabular text-index select-none ${tone === 'light' ? 'text-metal-dark' : 'text-metal'}`}>
            {index}
          </span>
        )}
        <p className={`pb-1.5 text-eyebrow tracking-[0.04em] ${labelColor}`}>{label}</p>
      </div>
      <span aria-hidden="true" className="mt-4 block h-px w-16 bg-metal" />
      <h2 id={id} className="mt-5 text-h2 whitespace-pre-line">
        {title}
      </h2>
      {description && <p className={`mt-4 max-w-[36rem] text-body lg:max-w-none ${muted}`}>{description}</p>}
    </div>
  );
}

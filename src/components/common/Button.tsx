import Link from 'next/link';
import type { ReactNode } from 'react';
import Icon from './Icon';

type Variant = 'primary' | 'secondary' | 'inverse' | 'ghost';
type Size = 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-xl text-button whitespace-nowrap transition-[color,background-color,border-color,box-shadow] duration-200';

const variants: Record<Variant, string> = {
  // 페이지당 가장 중요한 행동 (전화 예약). 색은 테마가 정해요 (기본 강조색 채움 / 프로스트 화이트는 유리 + 테두리)
  primary: 'btn-fill',
  // 흰 바탕 + 선: 두 번째 행동
  secondary: 'border border-line bg-surface text-ink hover:border-ink',
  // 어두운 배경(그래파이트) 위 주요 버튼
  inverse: 'bg-surface text-ink hover:bg-brand-soft',
  // 글자 링크형
  ghost: 'text-ink underline-offset-4 hover:underline',
};

const sizes: Record<Size, string> = {
  md: 'min-h-12 px-5',
  lg: 'min-h-14 px-6',
};

type Props = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
  /** 새 창 (외부 지도 등) */
  external?: boolean;
};

/** 링크 버튼 공통. 내부 주소는 next/link, 전화·외부 주소는 a 태그 */
export default function Button({ href, children, variant = 'primary', size = 'lg', className = '', external = false }: Props) {
  const cls = `${base} ${variants[variant]} ${variant === 'ghost' ? 'min-h-12' : sizes[size]} ${className}`;
  if (href.startsWith('/') && !external) {
    return (
      <Link href={href} className={cls}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
      {external && (
        <>
          <Icon name="external" size={16} className="opacity-60" />
          <span className="sr-only">(새 창)</span>
        </>
      )}
    </a>
  );
}

import type { ElementType, ReactNode } from 'react';

type Props = {
  as?: ElementType;
  className?: string;
  children: ReactNode;
};

/** 모바일 20px · 태블릿 32px · PC 40px 여백, 최대 너비 1200px */
export default function Container({ as: Tag = 'div', className = '', children }: Props) {
  return (
    <Tag className={`mx-auto w-full max-w-[1200px] px-5 md:px-8 lg:px-10 ${className}`}>{children}</Tag>
  );
}

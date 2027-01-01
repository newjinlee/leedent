import type { ReactNode } from 'react';
import Container from './Container';

type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
  /** 제목 오른쪽(모바일은 아래)에 놓을 것 — 예: 진료과목 실물 사진 */
  aside?: ReactNode;
};

/** 하위 페이지 상단 제목 영역: 프로스트 바탕 + 은빛 선 */
export default function PageHeader({ eyebrow, title, description, aside }: Props) {
  const heading = (
    <div>
      {eyebrow && <p className="text-eyebrow tracking-[0.04em] text-brand-deep">{eyebrow}</p>}
      <span aria-hidden="true" className="mt-3 block h-px w-16 bg-metal" />
      <h1 className="mt-4 text-hero">{title}</h1>
      {description && <p className="mt-4 max-w-[40rem] text-body text-ink-muted">{description}</p>}
    </div>
  );
  return (
    <section className="border-b border-line bg-paper">
      {aside ? (
        <Container className="grid items-center gap-8 py-12 md:py-16 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-16 lg:py-20">
          {heading}
          <div>{aside}</div>
        </Container>
      ) : (
        <Container className="py-12 md:py-16 lg:py-20">{heading}</Container>
      )}
    </section>
  );
}

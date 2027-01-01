import Container from './Container';

type Props = {
  eyebrow?: string;
  title: string;
  description?: string;
};

/** 하위 페이지 상단 제목 영역: 프로스트 바탕 + 은빛 선 */
export default function PageHeader({ eyebrow, title, description }: Props) {
  return (
    <section className="border-b border-line bg-paper">
      <Container className="py-12 md:py-16 lg:py-20">
        {eyebrow && <p className="text-eyebrow tracking-[0.04em] text-brand-deep">{eyebrow}</p>}
        <span aria-hidden="true" className="mt-3 block h-px w-16 bg-metal" />
        <h1 className="mt-4 text-hero">{title}</h1>
        {description && <p className="mt-4 max-w-[40rem] text-body text-ink-muted">{description}</p>}
      </Container>
    </section>
  );
}

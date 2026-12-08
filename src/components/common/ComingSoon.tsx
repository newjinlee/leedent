import Container from './Container';

/** 아직 내용을 채우지 않은 페이지 자리표시 */
export default function ComingSoon({ items }: { items: string[] }) {
  return (
    <Container className="py-12 md:py-16">
      <div className="rounded-2xl border border-dashed border-line bg-surface p-6 md:p-8">
        <p className="text-h3">준비 중인 페이지예요</p>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-body text-ink-muted">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </Container>
  );
}

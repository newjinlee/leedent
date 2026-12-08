import Link from 'next/link';
import Container from '@/components/common/Container';

export default function NotFound() {
  return (
    <Container className="py-20 text-center md:py-28">
      <p className="text-eyebrow text-brand-deep">404</p>
      <h1 className="mt-2 text-h2">페이지를 찾을 수 없습니다</h1>
      <p className="mt-3 text-body text-ink-muted">주소가 바뀌었거나 없는 페이지입니다.</p>
      <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-xl bg-brand px-6 text-button text-on-brand">
        홈으로 가기
      </Link>
    </Container>
  );
}

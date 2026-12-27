import type { Metadata } from 'next';
import Link from 'next/link';
import PageHeader from '@/components/common/PageHeader';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import TreatmentIcon from '@/components/common/TreatmentIcon';
import { treatments } from '@/data/clinic';
import { getSiteContent } from '@/lib/site-content-server';

export const metadata: Metadata = {
  title: '진료과목',
  alternates: { canonical: '/treatments' },
};

export default async function TreatmentsPage() {
  const content = await getSiteContent();
  return (
    <>
      <PageHeader eyebrow="진료 안내" title="진료과목" description="치과보철과 전문의가 진단부터 마무리까지 직접 진료합니다." />
      <Container className="section-y">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {treatments.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/treatments/${t.slug}`}
                className="group flex min-h-28 items-center gap-5 rounded-2xl border border-line bg-surface p-5 transition-colors duration-200 hover:border-ink md:p-6"
              >
                <TreatmentIcon slug={t.slug} size={48} className="shrink-0 text-ink-muted group-hover:text-ink" />
                <span className="flex-1">
                  <span className="block text-h3">{t.label}</span>
                  <span className="mt-1 block text-caption text-ink-muted">{content.treatments[t.slug].description}</span>
                </span>
                <Icon name="arrow-right" className="shrink-0 text-ink-muted transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}

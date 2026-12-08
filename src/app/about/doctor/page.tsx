import type { Metadata } from 'next';
import Button from '@/components/common/Button';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import ImagePlaceholder from '@/components/common/ImagePlaceholder';
import PageHeader from '@/components/common/PageHeader';
import { clinic } from '@/data/clinic';

export const metadata: Metadata = {
  title: '원장 소개',
  description: `${clinic.doctor.specialty} ${clinic.doctor.name} 원장. ${clinic.slogan}`,
};

export default function DoctorPage() {
  const { doctor } = clinic;
  return (
    <>
      <PageHeader eyebrow="병원 소개" title="원장 소개" description={`${doctor.specialty} ${doctor.name} 원장이 직접 진료합니다.`} />

      <section aria-labelledby="greeting" className="section-y bg-surface">
        <Container className="grid gap-10 md:grid-cols-12 md:gap-12 lg:gap-16">
          <div className="md:col-span-5">
            {/* TODO: 일요일 촬영본으로 교체 (public/images/doctor.jpg) */}
            <ImagePlaceholder label="원장님 프로필 (4:5)" ratio="aspect-[4/5]" className="mx-auto max-w-[26rem] md:sticky md:top-28 md:max-w-none" />
          </div>
          <div className="md:col-span-7">
            <p className="text-eyebrow tracking-[0.04em] text-brand-deep">
              {doctor.title} · {doctor.specialty}
            </p>
            <h2 id="greeting" className="mt-3 text-h2">
              {doctor.name} 원장
            </h2>
            <blockquote className="mt-8 border-l-2 border-ink pl-5 text-[1.1875rem] leading-relaxed font-medium md:text-[1.3125rem]">
              “{clinic.slogan}”
            </blockquote>
            {/* TODO: 원장님 인사말 한 문단 (직접 받은 문장으로) */}
            <p className="mt-6 max-w-[34em] text-body text-ink-muted">
              {clinic.openedYear}년 진접에 처음 문을 열었습니다. 상담부터 치료 마무리까지 직접 진료하고, 필요한 치료만 말씀드립니다.
            </p>

            <div className="mt-12 grid gap-8 sm:grid-cols-2">
              {doctor.career.map((c) => (
                <section key={c.group} aria-labelledby={`career-${c.group}`}>
                  <h3 id={`career-${c.group}`} className="border-b border-ink pb-2 text-[1rem] font-bold">
                    {c.group}
                  </h3>
                  <ul className="mt-3 space-y-2 text-[1.0625rem]">
                    {c.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="doctor-cta" className="bg-brand text-paper">
        <Container className="flex flex-col items-start gap-6 py-14 md:py-16">
          <h2 id="doctor-cta" className="text-h2">
            원장이 직접 상담을 진행합니다
          </h2>
          <Button href={clinic.phoneHref} variant="inverse" className="tabular">
            <Icon name="phone" size={20} />
            {clinic.phone} 전화 예약
          </Button>
        </Container>
      </section>
    </>
  );
}

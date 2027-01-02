import type { Metadata } from 'next';
import Button from '@/components/common/Button';
import ProsthodontistNote from '@/components/treatments/ProsthodontistNote';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import Image from 'next/image';
import PageHeader from '@/components/common/PageHeader';
import { clinic } from '@/data/clinic';
import { getSiteContent } from '@/lib/site-content-server';
import doctorPhoto from '../../../../public/images/doctor.jpg';

export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  return {
    title: '원장 소개',
    description: `${clinic.doctor.specialty} ${clinic.doctor.name} 원장. ${content.slogan}`,
    alternates: { canonical: '/about/doctor' },
  };
}

export default async function DoctorPage() {
  const { doctor } = clinic;
  // 인사말·약력은 원장님이 /admin '문구 수정'에서 고칠 수 있어요
  const content = await getSiteContent();
  return (
    <>
      <PageHeader eyebrow="병원 소개" title="원장 소개" description={`${doctor.specialty} ${doctor.name} 원장이 직접 진료합니다.`} />

      <section aria-labelledby="greeting" className="section-y bg-surface">
        <Container className="grid gap-10 md:grid-cols-12 md:gap-12 lg:gap-16">
          <div className="md:col-span-5">
            <div className="relative mx-auto aspect-[4/5] w-full max-w-[26rem] overflow-hidden rounded-3xl border border-line bg-metal md:max-w-none md:sticky md:top-28">
              <Image
                src={doctorPhoto}
                alt={`진료복을 입고 미소 짓는 ${doctor.name} 원장`}
                fill
                priority
                placeholder="blur"
                sizes="(min-width: 768px) 40vw, 26rem"
                className="object-cover"
              />
            </div>
          </div>
          <div className="md:col-span-7">
            <p className="text-eyebrow tracking-[0.04em] text-brand-deep">
              {doctor.title} · {doctor.specialty}
            </p>
            <h2 id="greeting" className="mt-3 text-h2">
              {doctor.name} 원장
            </h2>
            <blockquote className="mt-8 border-l-2 border-ink pl-5 text-[1.1875rem] leading-relaxed font-medium md:text-[1.3125rem]">
              “{content.slogan}”
            </blockquote>
            <p className="mt-6 max-w-[34em] text-body whitespace-pre-line text-ink-muted">{content.doctor.greeting}</p>

            <div className="mt-12 grid gap-8 sm:grid-cols-2">
              {content.doctor.career.map((c) => (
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

      <section aria-labelledby="prosthodontist">
        <Container className="py-12 md:py-16">
          <ProsthodontistNote text={content.prosthodontist} />
        </Container>
      </section>

      {/* 전화 예약 — 본문 안의 카드로 (꽉 찬 남색 띠는 푸터와 붙어 푸터가 두 개처럼 보여요) */}
      <section aria-labelledby="doctor-cta">
        <Container className="py-12 md:py-14">
          <div className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-6 md:flex-row md:items-center md:justify-between md:p-10">
            <h2 id="doctor-cta" className="text-h2">
              원장이 직접 상담을 진행합니다
            </h2>
            <Button href={clinic.phoneHref} className="tabular shrink-0">
              <Icon name="phone" size={20} />
              {clinic.phone} 전화 예약
            </Button>
          </div>
        </Container>
      </section>
    </>
  );
}

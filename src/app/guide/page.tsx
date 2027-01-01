import type { Metadata } from 'next';
import { summarizeHours } from '@/lib/site-content';
import { getSiteContent } from '@/lib/site-content-server';
import PageHeader from '@/components/common/PageHeader';
import Container from '@/components/common/Container';
import Icon from '@/components/common/Icon';
import HoursTable from '@/components/common/HoursTable';
import TodayStatus from '@/components/common/TodayStatus';
import UpcomingClosures from '@/components/common/UpcomingClosures';
import { clinic } from '@/data/clinic';
import { insuranceItems, insuranceUpdatedAt } from '@/data/insurance';

export const metadata: Metadata = {
  title: '진료 안내',
  description: `남양주 진접 ${clinic.name} 진료시간, 전화 예약 방법, 치료 후 정기검진·점검 일정, 임플란트·틀니 건강보험 적용 안내`,
  alternates: { canonical: '/guide' },
};

export default async function GuidePage() {
  const site = await getSiteContent();
  const hours = summarizeHours(site.hours, site.schedule);
  return (
    <>
      <PageHeader eyebrow="진료 안내" title="진료 안내" description={clinic.reservationNote} />

      {/* 진료시간 */}
      <section aria-labelledby="hours-heading">
        <Container className="grid gap-8 py-12 md:py-16 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
          <div>
            <h2 id="hours-heading" className="text-h2">
              진료시간
            </h2>
            <p className="mt-3 text-body text-ink-muted">
              {hours.sentence}
            </p>
            <a
              href={clinic.phoneHref}
              className="tabular mt-6 inline-flex min-h-14 items-center gap-2 rounded-xl bg-brand px-6 text-button text-on-brand transition-colors hover:bg-brand-hover"
            >
              <Icon name="phone" size={20} />
              {clinic.phone} 전화 예약
            </a>
          </div>

          <div>
            <TodayStatus className="mb-4" />
            <HoursTable />
            <UpcomingClosures className="mt-4" />
          </div>
        </Container>
      </section>

      {/* 치료 후 관리 (원장님이 /admin 콘텐츠 수정에서 고쳐요, 비우면 숨겨요) */}
      {site.aftercare.length > 0 && (
        <section aria-labelledby="aftercare-heading" className="border-t border-line">
          <Container className="py-12 md:py-16">
            <h2 id="aftercare-heading" className="text-h2">
              치료 후 관리
            </h2>
            <p className="mt-3 max-w-[40rem] text-body text-ink-muted">
              치료가 끝난 뒤에도 {clinic.doctor.name} 원장이 직접 점검합니다.
            </p>
            <dl className="mt-8 divide-y divide-line border-y border-line">
              {site.aftercare.map((a) => {
                // 수술 후 연락·응급 상황: 환자가 놓치면 안 되는 안내라 남색 선·글자로 강조 (배경은 채우지 않아요)
                const urgent = /연락|응급/.test(a.title);
                return (
                <div key={a.title} className={`grid gap-1 py-5 md:grid-cols-[11rem_1fr] md:gap-6 ${urgent ? '-ml-[18px] border-l-2 border-l-brand pl-4' : ''}`}>
                  <dt className={`text-h3 ${urgent ? 'text-brand' : ''}`}>{a.title}</dt>
                  <dd className="max-w-[40em] text-body text-ink-muted">{a.body}</dd>
                </div>
                );
              })}
            </dl>
          </Container>
        </section>
      )}

      {/* 건강보험 */}
      <section aria-labelledby="insurance-heading" className="border-t border-line bg-surface">
        <Container className="py-12 md:py-16">
          <h2 id="insurance-heading" className="text-h2">
            임플란트·틀니 건강보험 안내
          </h2>
          <p className="mt-3 max-w-[40rem] text-body text-ink-muted">
            만 65세 이상이시면 임플란트와 틀니에 건강보험이 적용될 수 있습니다. 적용 여부와 비용은 진료 후 원장이 직접
            안내해 드립니다.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:gap-6">
            {insuranceItems.map((item) => (
              <article key={item.id} className="rounded-2xl border border-line bg-paper p-6 md:p-7">
                <h3 className="text-h3">{item.title}</h3>
                <p className="mt-1 text-body">{item.summary}</p>
                <dl className="mt-5 divide-y divide-line border-y border-line">
                  {item.rows.map((r) => (
                    <div key={r.label} className="grid grid-cols-[5.5rem_1fr] gap-3 py-3">
                      <dt className="text-eyebrow text-brand-deep">{r.label}</dt>
                      <dd className="text-[1rem]">{r.value}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="mt-4 space-y-2 text-[0.9375rem] leading-relaxed text-ink-muted">
                  {item.notes.map((n) => (
                    <li key={n} className="flex gap-2">
                      <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />
                      {n}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <p className="mt-6 text-caption text-ink-muted">
            {insuranceUpdatedAt} 기준 국민건강보험공단 안내와 건강보험정책심의위원회 의결 내용을 바탕으로 정리했습니다.
            제도는 바뀔 수 있으니 자세한 내용은 전화로 문의해 주세요.
          </p>
        </Container>
      </section>
    </>
  );
}

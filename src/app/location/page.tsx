import type { Metadata } from 'next';
import Button from '@/components/common/Button';
import Container from '@/components/common/Container';
import CopyAddress from '@/components/common/CopyAddress';
import HoursTable from '@/components/common/HoursTable';
import Icon from '@/components/common/Icon';
import UpcomingClosures from '@/components/common/UpcomingClosures';
import PageHeader from '@/components/common/PageHeader';
import KakaoMap from '@/components/location/KakaoMap';
import { clinic } from '@/data/clinic';

export const metadata: Metadata = {
  title: '오시는 길 · 남양주 진접 장현리',
  description: `${clinic.address.road} (지번 진접읍 장현리 350-1). 진접농협 정류장·오남역에서 오시는 길과 주차 안내.`,
  alternates: { canonical: '/location' },
};

export default function LocationPage() {
  return (
    <>
      <PageHeader eyebrow="오시는 길" title="오시는 길" description="남양주시 진접읍 장현리, 우경메디플라자 6층 602호입니다." />

      <section aria-label="지도" className="bg-surface pt-10 md:pt-14">
        <Container>
          <KakaoMap />
        </Container>
      </section>

      <section aria-labelledby="address" className="section-y bg-surface">
        <Container className="grid gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <h2 id="address" className="text-h3 font-bold">
              주소
            </h2>
            <p className="mt-3 text-[1.25rem] leading-relaxed font-semibold md:text-[1.375rem]">{clinic.address.road}</p>
            <p className="mt-1 text-caption text-ink-muted">지번 {clinic.address.jibun}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              <CopyAddress text={clinic.address.road} />
              <Button href={clinic.links.kakaoMapTo} variant="primary" size="md" external>
                <Icon name="map" size={18} />
                카카오맵 길찾기
              </Button>
              <Button href={clinic.links.naverPlace} variant="secondary" size="md" external>
                네이버 지도
              </Button>
            </div>

            <div className="mt-12 grid gap-8 md:grid-cols-2">
              <section aria-labelledby="transit">
                <h2 id="transit" className="flex items-center gap-2 border-b border-ink pb-2 text-[1.0625rem] font-bold">
                  <Icon name="bus" size={20} />
                  대중교통
                </h2>
                <ul className="mt-3 space-y-2 text-[1.0625rem]">
                  <li>{clinic.transit.bus}</li>
                  <li>{clinic.transit.subway}</li>
                </ul>
              </section>
              <section aria-labelledby="parking">
                <h2 id="parking" className="flex items-center gap-2 border-b border-ink pb-2 text-[1.0625rem] font-bold">
                  <Icon name="parking" size={20} />
                  주차
                </h2>
                <ul className="mt-3 space-y-2 text-[1.0625rem]">
                  {clinic.parking.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="access">
                <h2 id="access" className="flex items-center gap-2 border-b border-ink pb-2 text-[1.0625rem] font-bold">
                  <Icon name="accessible" size={20} />
                  편의 · 접근
                </h2>
                <ul className="mt-3 space-y-2 text-[1.0625rem]">
                  {clinic.access.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </section>
              <section aria-labelledby="car">
                <h2 id="car" className="flex items-center gap-2 border-b border-ink pb-2 text-[1.0625rem] font-bold">
                  <Icon name="car" size={20} />
                  자가용
                </h2>
                <p className="mt-3 text-[1.0625rem]">
                  47번 국도 포천 방면 → 장현리 입구 삼거리에서 좌회전 → 장현초교 앞 사거리에서 우회전 → 우경메디플라자 건물
                </p>
              </section>
            </div>
          </div>

          <aside aria-labelledby="loc-hours" className="lg:col-span-5">
            <div className="rounded-2xl border border-line bg-paper p-5 md:p-8">
              <h2 id="loc-hours" className="text-h3 font-bold">
                진료시간
              </h2>
              <div className="mt-4">
                <HoursTable compact />
              </div>
              <UpcomingClosures className="mt-4" />
              <Button href={clinic.phoneHref} className="tabular mt-6 w-full">
                <Icon name="phone" size={20} />
                전화 예약 {clinic.phone}
              </Button>
            </div>
          </aside>
        </Container>
      </section>
    </>
  );
}

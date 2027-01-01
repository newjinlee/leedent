import { clinic, treatments } from '@/data/clinic';
import { AREA } from '@/data/seo';
import { SITE_URL } from '@/data/site';
import { upcomingClosures, type Closure } from '@/lib/closures';
import { kstDate } from '@/lib/dates';
import type { SiteContent } from '@/lib/site-content';

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

/**
 * 검색엔진·AI 답변용 정보 (schema.org WebSite + Dentist, 첫 화면에만).
 * 진료시간·임시 휴진은 원장님이 /admin 에서 바꾼 값으로 그때그때 만들어요.
 * (공휴일·공휴일 있는 주의 목요일 진료처럼 규칙으로 정한 건 schema 로 표현할 수 없어서 description 에 적어요)
 */
export default function ClinicJsonLd({ content, closures }: { content: SiteContent; closures: readonly Closure[] }) {
  const { doctor } = clinic;
  const hours = content.hours
    .map((h, i) => ({ h, day: DAY[i] }))
    .filter(({ h }) => !h.closed)
    .flatMap(({ h, day }) =>
      // 점심시간이 있으면 오전·오후 두 구간으로
      (h.lunchStart && h.lunchEnd
        ? [
            [h.open, h.lunchStart],
            [h.lunchEnd, h.close],
          ]
        : [[h.open, h.close]]
      ).map(([opens, closes]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: day, opens, closes })),
    );
  const closed = upcomingClosures(kstDate(), closures)
    .slice(0, 10)
    .map((c) => ({ '@type': 'OpeningHoursSpecification', validFrom: c.start, validThrough: c.end, opens: '00:00', closes: '00:00' }));

  // 구글 검색 결과 맨 위 '사이트 이름'(leedent.co.kr 대신 이종석치과의원)은 WebSite 의 name 으로 정해져요
  const website = {
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: clinic.name,
    alternateName: ['이종석치과', '이종석 치과'],
    url: new URL('/', SITE_URL).href,
    inLanguage: 'ko-KR',
  };

  const dentist = {
    '@type': 'Dentist',
    '@id': `${SITE_URL}/#clinic`,
    name: clinic.name,
    alternateName: ['이종석치과', '이종석 치과'],
    description: `${AREA.line}에 있는 ${doctor.specialty} 치과입니다. ${clinic.openedYear}년 진접에 개원한 뒤로 원장이 바뀐 적 없이 ${doctor.name} 원장이 상담부터 임플란트 수술, 보철, 사후 점검까지 직접 진료합니다. 공휴일은 휴진합니다. ${clinic.reservationNote}`,
    url: SITE_URL,
    image: new URL('/images/og.jpg', SITE_URL).href,
    telephone: clinic.phone.replace(/^0/, '+82-'),
    foundingDate: String(clinic.openedYear),
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'KR',
      addressRegion: '경기도',
      addressLocality: AREA.city,
      streetAddress: clinic.address.road.replace('경기 남양주시 ', ''),
    },
    geo: { '@type': 'GeoCoordinates', latitude: clinic.address.lat, longitude: clinic.address.lng },
    hasMap: clinic.links.naverPlace,
    areaServed: [
      { '@type': 'Place', name: `${AREA.city} ${AREA.town} ${AREA.village}` },
      { '@type': 'Place', name: `${AREA.city} ${AREA.town}` },
      { '@type': 'City', name: AREA.city },
    ],
    openingHoursSpecification: hours,
    ...(closed.length ? { specialOpeningHoursSpecification: closed } : {}),
    knowsAbout: ['치과보철', ...treatments.map((t) => t.label)],
    isAcceptingNewPatients: true,
    amenityFeature: [
      ...clinic.access.map((name) => ({ '@type': 'LocationFeatureSpecification', name, value: true })),
      { '@type': 'LocationFeatureSpecification', name: clinic.parking[0], value: true },
    ],
    employee: {
      '@type': 'Person',
      name: doctor.name,
      jobTitle: `${doctor.title} · ${doctor.specialty}`,
      url: new URL('/about/doctor', SITE_URL).href,
      alumniOf: { '@type': 'CollegeOrUniversity', name: '경희대학교 치과대학' },
      hasCredential: [
        {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: '전문의',
          name: doctor.specialty,
          recognizedBy: { '@type': 'GovernmentOrganization', name: '보건복지부' },
        },
        {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: 'degree',
          name: '치의학박사',
          recognizedBy: { '@type': 'CollegeOrUniversity', name: '연세대학교 치과대학' },
        },
      ],
    },
    // 네이버 카페는 더 이상 공식 안내 채널이 아니라 넣지 않아요
    sameAs: [clinic.links.naverPlace],
  };
  const data = { '@context': 'https://schema.org', '@graph': [website, dentist] };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

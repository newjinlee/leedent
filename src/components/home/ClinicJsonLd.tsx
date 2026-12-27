import { clinic } from '@/data/clinic';
import { SITE_URL } from '@/data/site';

/** 검색엔진용 병원 정보(schema.org). 진료시간은 /admin 에서 바뀔 수 있어 넣지 않았어요 */
export default function ClinicJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Dentist',
    name: clinic.name,
    url: SITE_URL,
    telephone: clinic.phone.replace(/^0/, '+82-'),
    address: {
      '@type': 'PostalAddress',
      addressCountry: 'KR',
      addressRegion: '경기도',
      addressLocality: '남양주시',
      streetAddress: clinic.address.road.replace('경기 남양주시 ', ''),
    },
    geo: { '@type': 'GeoCoordinates', latitude: clinic.address.lat, longitude: clinic.address.lng },
    sameAs: [clinic.links.naverPlace, clinic.links.naverCafe],
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}

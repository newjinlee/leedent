import type { Metadata } from 'next';
import Container from '@/components/common/Container';
import AdminApp from '@/components/admin/AdminApp';

export const metadata: Metadata = {
  title: '휴진 관리',
  robots: { index: false, follow: false },
};

/** 원장님 전용: 임시 휴진(휴가·명절·학회) 등록. 메뉴에는 없고 주소로만 들어와요. */
export default function AdminPage() {
  return (
    <section className="section-y bg-paper">
      <Container>
        <div className="mx-auto max-w-[44rem]">
          <AdminApp />
        </div>
      </Container>
    </section>
  );
}

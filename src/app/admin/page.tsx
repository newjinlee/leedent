import type { Metadata } from 'next';
import Container from '@/components/common/Container';
import AdminApp from '@/components/admin/AdminApp';

export const metadata: Metadata = {
  title: '병원 관리',
  robots: { index: false, follow: false },
};

/** 원장님 전용: 임시 휴진 등록 + 홈페이지 문구 수정. 메뉴에는 없고 주소로만 들어와요. */
export default function AdminPage() {
  return (
    <section className="section-y bg-paper">
      <Container>
        <div className="mx-auto max-w-[44rem] lg:max-w-[76rem]">
          <AdminApp />
        </div>
      </Container>
    </section>
  );
}

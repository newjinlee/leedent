import type { Metadata } from "next";
import type { ReactNode } from "react";
import Container from "@/components/common/Container";
import PageHeader from "@/components/common/PageHeader";
import { clinic } from "@/data/clinic";

/**
 * 개인정보처리방침 (개인정보 보호법 제30조).
 * 회원가입·예약 기능은 없고, 방문 통계(구글 애널리틱스) 쿠키만 써요.
 * 수집 방식이 바뀌면(예약 폼, 상담 신청 등) 이 페이지부터 고치고 시행일을 바꿔 주세요.
 */
const EFFECTIVE = "2026년 12월 27일";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description: `${clinic.name} 홈페이지 개인정보처리방침. 방문 통계 쿠키(구글 애널리틱스) 사용과 거부 방법 안내.`,
  alternates: { canonical: "/privacy" },
};

function Article({
  n,
  title,
  children,
}: {
  n: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`p${n}`}
      className="border-t border-line py-8 first:border-t-0 first:pt-0"
    >
      <h2 id={`p${n}`} className="text-h3">
        제{n}조 {title}
      </h2>
      <div className="mt-4 space-y-3 text-body text-ink-muted [&_strong]:font-semibold [&_strong]:text-ink">
        {children}
      </div>
    </section>
  );
}

const cell =
  "border border-line px-2.5 py-2 md:px-3 md:py-2.5 text-left align-top";

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        title="개인정보처리방침"
        description={`${clinic.name}(이하 '병원')은 「개인정보 보호법」 제30조에 따라 홈페이지에서 처리하는 개인정보와 그 기준을 다음과 같이 알려드립니다.`}
      />
      <Container className="py-12 md:py-16">
        <div className="max-w-[52rem]">
          <div className="mb-10 rounded-2xl bg-brand-soft px-5 py-4 text-body">
            <p className="font-semibold">한눈에 보기</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-muted">
              <li>
                홈페이지에는 회원가입, 온라인 예약, 상담 신청이 없어
                이름·연락처를 받지 않습니다.
              </li>
              <li>
                방문 통계를 위해 구글 애널리틱스 쿠키를 사용하며, 브라우저에서
                언제든 거부할 수 있습니다.
              </li>
              <li>
                진료 기록은 홈페이지와 관계없이 병원 안에서 의료법에 따라 따로
                관리합니다.
              </li>
            </ul>
          </div>

          <Article n={1} title="처리하는 개인정보와 목적, 보유 기간">
            <p>
              병원은 홈페이지에서 아래 정보만 자동으로 수집합니다. 개인을 알아볼
              수 있는 이름·전화번호 등은 수집하지 않습니다.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[0.875rem] md:text-[0.9375rem]">
                <thead className="bg-paper text-ink">
                  <tr>
                    <th className={cell}>목적</th>
                    <th className={cell}>항목</th>
                    <th className={cell}>보유 기간</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cell}>
                      방문 통계 분석 (많이 보는 페이지, 유입 경로 파악으로
                      홈페이지 개선)
                    </td>
                    <td className={cell}>
                      쿠키 식별자, 방문 페이지와 시간, 접속
                      기기·브라우저·운영체제, 도시 단위의 대략적인 지역, 들어온
                      경로(검색어 제외), 전화·길찾기 버튼 클릭 여부
                    </td>
                    <td className={cell}>수집일로부터 2개월 후 자동 삭제</td>
                  </tr>
                  <tr>
                    <td className={cell}>
                      홈페이지 운영과 보안 (오류·부정 접속 대응)
                    </td>
                    <td className={cell}>
                      접속 IP 주소, 접속 일시, 요청 주소 등 서버 접속 기록
                    </td>
                    <td className={cell}>
                      호스팅 업체 기준에 따라 짧은 기간 보관 후 삭제
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              병원 직원이 관리자 화면에 로그인할 때 쓰는 계정(이메일)은 홈페이지
              관리 목적으로만 쓰며, 일반 방문자의 정보는 아닙니다.
            </p>
          </Article>

          <Article n={2} title="제3자 제공">
            <p>
              병원은 수집한 정보를 제3자에게 제공하지 않습니다. 법령에 특별한
              규정이 있는 경우는 예외입니다.
            </p>
          </Article>

          <Article n={3} title="처리 위탁과 국외 이전">
            <p>
              홈페이지 운영을 위해 아래 업체의 서비스를 사용하며, 이 과정에서
              정보가 국외 서버에서 처리됩니다.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[0.875rem] md:text-[0.9375rem]">
                <thead className="bg-paper text-ink">
                  <tr>
                    <th className={cell}>받는 곳 (국가)</th>
                    <th className={cell}>업무</th>
                    <th className={cell}>항목 · 시기 · 방법</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={cell}>Google LLC (미국)</td>
                    <td className={cell}>
                      방문 통계(구글 애널리틱스), 홈페이지 문구·사진
                      저장(Firebase)
                    </td>
                    <td className={cell}>
                      제1조의 방문 통계 항목 · 페이지를 열 때 · 인터넷으로 전송
                    </td>
                  </tr>
                  <tr>
                    <td className={cell}>Netlify, Inc. (미국)</td>
                    <td className={cell}>홈페이지 호스팅</td>
                    <td className={cell}>
                      서버 접속 기록 · 페이지를 열 때 · 인터넷으로 전송
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              국외 이전을 원하지 않으시면 제6조의 방법으로 쿠키를 거부하실 수
              있습니다. 거부해도 홈페이지의 모든 정보를 똑같이 보실 수 있습니다.
              오시는 길의 지도는 카카오 지도를 불러와 보여주며, 이때는 카카오의
              개인정보처리방침이 적용됩니다.
            </p>
          </Article>

          <Article n={4} title="파기 절차와 방법">
            <p>
              보유 기간이 지난 정보는 각 서비스에서 자동으로 삭제됩니다. 병원이
              따로 내려받아 보관하는 개인정보는 없습니다.
            </p>
          </Article>

          <Article n={5} title="정보주체의 권리와 행사 방법">
            <p>
              방문자는 언제든 개인정보 열람, 정정, 삭제, 처리 정지를 요구할 수
              있습니다. 다만 방문 통계는 개인을 알아볼 수 없는 형태로 모여 있어,
              특정 방문자의 기록을 찾기 어려울 수 있습니다. 쿠키를 지우거나
              거부하면 이후 기록은 남지 않습니다.
            </p>
            <p>요청은 제8조의 연락처로 해 주시면 지체 없이 처리하겠습니다.</p>
          </Article>

          <Article n={6} title="쿠키의 설치 · 운영과 거부">
            <p>
              쿠키는 홈페이지가 브라우저에 저장하는 작은 파일입니다. 병원은 구글
              애널리틱스 쿠키로 방문 통계를 냅니다. 쿠키를 저장하지 않도록
              설정할 수 있으며, 그래도 홈페이지 이용에는 문제가 없습니다.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>
                <strong>크롬</strong>: 설정 → 개인 정보 보호 및 보안 → 서드 파티
                쿠키 / 사이트 데이터
              </li>
              <li>
                <strong>엣지</strong>: 설정 → 쿠키 및 사이트 권한 → 쿠키 및
                사이트 데이터 관리 및 삭제
              </li>
              <li>
                <strong>삼성 인터넷</strong>: 설정 → 개인정보 보호 → 쿠키 허용
                끄기
              </li>
              <li>
                <strong>사파리(아이폰)</strong>: 설정 → Safari → 고급 → 모든
                쿠키 차단
              </li>
              <li>
                구글 애널리틱스만 막으려면{" "}
                <a
                  href="https://tools.google.com/dlpage/gaoptout?hl=ko"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-ink underline underline-offset-4"
                >
                  구글 애널리틱스 차단 부가기능
                  <span className="sr-only">(새 창)</span>
                </a>
                을 설치하시면 됩니다.
              </li>
            </ul>
          </Article>

          <Article n={7} title="안전성 확보 조치">
            <p>
              관리자 화면은 허가된 직원 계정으로만 로그인할 수 있게 하고, 모든
              통신은 암호화(HTTPS)합니다. 통계 데이터는 광고 목적의 구글 신호
              데이터와 광고 개인 최적화를 쓰지 않도록 설정했습니다.
            </p>
          </Article>

          <Article n={8} title="개인정보 보호책임자">
            <ul className="space-y-1">
              <li>
                책임자: <strong>{clinic.doctor.name}</strong> (
                {clinic.doctor.title})
              </li>
              <li>
                연락처:{" "}
                <a
                  href={clinic.phoneHref}
                  className="tabular text-ink underline underline-offset-4"
                >
                  {clinic.phone}
                </a>
              </li>
              <li>주소: {clinic.address.road}</li>
            </ul>
          </Article>

          <Article n={9} title="권익 침해 구제 방법">
            <p>
              개인정보 침해에 대한 신고나 상담이 필요하시면 아래 기관에 문의하실
              수 있습니다.
            </p>
            <ul className="list-disc space-y-1 pl-5">
              <li>개인정보침해신고센터: 국번 없이 118 (privacy.kisa.or.kr)</li>
              <li>개인정보분쟁조정위원회: 1833-6972 (www.kopico.go.kr)</li>
              <li>대검찰청: 국번 없이 1301 (www.spo.go.kr)</li>
              <li>경찰청: 국번 없이 182 (ecrm.police.go.kr)</li>
            </ul>
          </Article>

          <Article n={10} title="개인정보처리방침의 변경">
            <p>
              이 방침은 <strong>{EFFECTIVE}</strong>부터 적용됩니다. 내용이
              바뀌면 시행 7일 전에 홈페이지로 알려드립니다.
            </p>
          </Article>
        </div>
      </Container>
    </>
  );
}

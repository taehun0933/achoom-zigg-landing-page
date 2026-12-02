import type { Metadata } from "next";
import LegalLayout from "@/components/landing/LegalLayout";
import { BUSINESS } from "@/components/landing/business";

export const metadata: Metadata = { title: "개인정보처리방침 | ZIGG" };

export default function PrivacyPage() {
  return (
    <LegalLayout title="개인정보처리방침" updated="2026년 12월 2일" current="/privacy">
      <p>
        {BUSINESS.companyName}(이하 &quot;회사&quot;)는 「개인정보 보호법」에 따라
        이용자의 개인정보를 보호하고 관련 고충을 신속하게 처리하기 위해 다음과
        같이 개인정보처리방침을 수립·공개합니다.
      </p>

      <h2>1. 수집하는 개인정보 항목 및 목적</h2>
      <div className="legal-scroll">
        <table className="legal-table">
          <thead>
            <tr>
              <th>구분</th>
              <th>항목</th>
              <th>목적</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>회원가입(필수)</td>
              <td>소셜 로그인 식별자, 이메일, 이름, 활동명(닉네임), 국가</td>
              <td>회원 식별, 서비스 제공, 고객 문의 응대</td>
            </tr>
            <tr>
              <td>프로필(선택)</td>
              <td>프로필 이미지, 소개</td>
              <td>프로필 표시</td>
            </tr>
            <tr>
              <td>오디션 지원</td>
              <td>이름, 지원 영상 및 지원서 기재 정보</td>
              <td>오디션 심사 및 결과 안내</td>
            </tr>
            <tr>
              <td>유료 상품 구매</td>
              <td>구매 내역, 스토어 결제 식별자</td>
              <td>결제 확인, 티켓 지급, 환불 처리</td>
            </tr>
            <tr>
              <td>자동 수집</td>
              <td>기기 정보, 푸시 알림 토큰, 접속 기록</td>
              <td>알림 발송, 서비스 안정성 확보, 부정 이용 방지</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>
        회사는 결제 카드번호 등 결제수단 정보를 직접 수집·저장하지 않으며, 결제는
        Apple App Store 및 Google Play에서 처리됩니다.
      </p>

      <h2>2. 보유 및 이용 기간</h2>
      <p>
        회원 탈퇴 시 지체 없이 파기합니다. 다만 관계 법령에 따라 보존이 필요한
        정보는 아래 기간 동안 보관합니다.
      </p>
      <ul>
        <li>계약 또는 청약철회 등에 관한 기록: 5년 (전자상거래법)</li>
        <li>대금결제 및 재화 등의 공급에 관한 기록: 5년 (전자상거래법)</li>
        <li>소비자의 불만 또는 분쟁처리에 관한 기록: 3년 (전자상거래법)</li>
        <li>접속 기록: 3개월 (통신비밀보호법)</li>
      </ul>

      <h2>3. 개인정보의 제3자 제공</h2>
      <p>
        회사는 이용자의 동의 없이 개인정보를 제3자에게 제공하지 않습니다. 다만
        이용자가 오디션에 지원하는 경우, 지원서와 영상은 해당 오디션 주최 측에
        심사 목적으로 제공됩니다.
      </p>

      <h2>4. 개인정보 처리 위탁</h2>
      <div className="legal-scroll">
        <table className="legal-table">
          <thead>
            <tr>
              <th>수탁자</th>
              <th>위탁 업무</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Amazon Web Services</td>
              <td>서버·데이터 보관, 이메일 발송</td>
            </tr>
            <tr>
              <td>Google (Firebase)</td>
              <td>푸시 알림 발송</td>
            </tr>
            <tr>
              <td>Apple, Google</td>
              <td>인앱결제 처리</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>5. 개인정보의 파기</h2>
      <p>
        보유 기간이 지나거나 처리 목적이 달성된 개인정보는 지체 없이 복구할 수
        없는 방법으로 파기합니다.
      </p>

      <h2>6. 이용자의 권리</h2>
      <p>
        이용자는 언제든지 자신의 개인정보를 조회·수정·삭제하거나 처리 정지를
        요청할 수 있으며, 앱 내 계정 삭제 기능으로 탈퇴할 수 있습니다. 요청은
        아래 개인정보 보호책임자에게 이메일로 하실 수 있습니다.
      </p>

      <h2>7. 개인정보의 안전성 확보 조치</h2>
      <ul>
        <li>전송 구간 암호화(HTTPS/TLS) 및 접근 권한 최소화</li>
        <li>개인정보 처리 시스템 접근 기록 보관 및 점검</li>
      </ul>

      <h2>8. 개인정보 보호책임자</h2>
      <ul>
        <li>책임자: {BUSINESS.privacyOfficer}</li>
        <li>
          이메일: <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
        </li>
      </ul>
      <p>
        개인정보 침해에 대한 신고·상담은 개인정보침해신고센터(privacy.kisa.or.kr,
        국번 없이 118)에 문의할 수 있습니다.
      </p>

      <h2>9. 고지 의무</h2>
      <p>
        본 방침은 2026년 12월 2일부터 적용되며, 내용이 변경되는 경우 시행 7일
        전부터 공지합니다.
      </p>
    </LegalLayout>
  );
}

import type { Metadata } from "next";
import LegalLayout from "@/components/landing/LegalLayout";
import { BUSINESS } from "@/components/landing/business";

export const metadata: Metadata = { title: "환불 정책 | ZIGG" };

export default function RefundPage() {
  return (
    <LegalLayout title="환불 정책" updated="2026년 12월 2일" current="/refund">
      <p>
        {BUSINESS.companyName}(이하 &quot;회사&quot;)는 「전자상거래 등에서의
        소비자보호에 관한 법률」 및 「콘텐츠산업 진흥법」에 따라 아래와 같이
        청약철회 및 환불 기준을 운영합니다.
      </p>

      <h2>1. 청약철회(구매 취소)</h2>
      <ol>
        <li>
          유료 상품(티켓 등)은 <b>구매일로부터 7일 이내</b>, 해당 상품을{" "}
          <b>전혀 사용하지 않은 경우</b> 청약철회 및 전액 환불이 가능합니다.
        </li>
        <li>
          여러 장이 묶인 상품을 일부만 사용한 경우, 사용하지 않은 수량에 대한
          환불은 고객센터로 문의해 주시면 개별 확인 후 안내드립니다.
        </li>
        <li>
          상품이 표시·광고 내용과 다르거나 계약 내용과 다르게 제공된 경우, 제공
          받은 날로부터 3개월 이내, 그 사실을 안 날 또는 알 수 있었던 날로부터
          30일 이내에 청약철회가 가능합니다.
        </li>
      </ol>

      <h2>2. 청약철회가 제한되는 경우</h2>
      <ul>
        <li>
          티켓을 오디션 지원, 부스팅 등에 이미 사용한 경우 (디지털 콘텐츠의
          제공이 개시된 경우)
        </li>
        <li>구매일로부터 7일이 지난 경우</li>
        <li>이벤트·보상 등으로 무상 지급된 티켓</li>
      </ul>
      <p>
        회사는 청약철회가 제한되는 상품에 대해 구매 화면 등에 그 사실을 표시하여
        소비자의 청약철회 권리가 침해되지 않도록 합니다.
      </p>

      <h2>3. 환불 신청 방법</h2>
      <p>
        ZIGG 앱의 유료 상품은 Apple App Store 또는 Google Play 인앱결제로
        판매되며, 결제·환불은 각 스토어의 정책과 절차를 따릅니다.
      </p>
      <h3>iOS (App Store)</h3>
      <ul>
        <li>
          Apple 문제 신고 페이지(
          <a href="https://reportaproblem.apple.com" target="_blank" rel="noopener noreferrer">
            reportaproblem.apple.com
          </a>
          )에서 해당 구매 건의 환불을 요청할 수 있습니다.
        </li>
      </ul>
      <h3>Android (Google Play)</h3>
      <ul>
        <li>
          구매 후 48시간 이내에는 Google Play 주문 내역(
          <a href="https://play.google.com/store/account/orderhistory" target="_blank" rel="noopener noreferrer">
            play.google.com
          </a>
          )에서 직접 환불을 요청할 수 있습니다.
        </li>
        <li>48시간이 지난 경우 아래 고객센터로 문의해 주세요.</li>
      </ul>
      <h3>고객센터 문의</h3>
      <p>
        이메일 <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>로 계정
        닉네임, 주문번호(영수증), 환불 사유를 보내주시면 확인 후 안내드립니다.
      </p>

      <h2>4. 환불 처리</h2>
      <ol>
        <li>
          회사는 환불 요청을 받은 날로부터 3영업일 이내에 처리하며, 환불이
          승인되면 해당 티켓은 계정에서 회수됩니다.
        </li>
        <li>
          환불 금액은 결제한 수단으로 돌려드리며, 실제 입금 시점은 스토어·카드사
          사정에 따라 달라질 수 있습니다.
        </li>
        <li>
          회원 탈퇴 시 보유 중인 티켓은 소멸되므로, 탈퇴 전 미사용 티켓의 환불을
          먼저 요청해 주세요.
        </li>
      </ol>

      <h2>5. 서비스 중단 시 보상</h2>
      <p>
        회사 사정으로 서비스를 종료하는 경우, 종료일 30일 전까지 앱 공지로
        알리며 사용하지 않은 유료 티켓은 구매 금액 기준으로 환불합니다.
      </p>
    </LegalLayout>
  );
}

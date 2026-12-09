import type { Metadata } from "next";
import LegalLayout from "@/components/landing/LegalLayout";
import { PRODUCTS } from "@/components/landing/business";

export const metadata: Metadata = { title: "요금 안내 | ZIGG" };

export default function PricingPage() {
  return (
    <LegalLayout title="요금 안내" current="/pricing">
      <p>
        ZIGG(지그)는 공연예술인을 위한 연습·피드백·오디션 플랫폼입니다. 팀
        스페이스, 영상 피드백, 커뮤니티, 챌린지 참여 등 기본 기능은 무료로
        이용할 수 있으며, 아래 유료 상품은 앱 또는 웹사이트의{" "}
        <a href="/tickets">티켓 구매</a> 페이지에서 구매할 수 있습니다.
      </p>

      {PRODUCTS.map((g) => (
        <section className="price-group" key={g.group}>
          <h2>{g.group}</h2>
          <p>{g.about}</p>
          <div className="price-grid">
            {g.items.map((p) => (
              <div className="price-card" key={p.name}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="price-ticket" src={g.image} alt="" loading="lazy" />
                <b>{p.name}</b>
                <span>{p.desc}</span>
                <strong>{p.price}원</strong>
              </div>
            ))}
          </div>
        </section>
      ))}

      <div className="legal-note">
        <ul>
          <li>표시 가격은 부가가치세(VAT)가 포함된 금액입니다.</li>
          <li>
            구매한 티켓은 결제 즉시 계정에 지급되며, 앱의 [마이페이지 &gt;
            티켓함] 또는 웹의 <a href="/my">내 페이지</a>에서 잔액과 사용
            내역을 확인할 수 있습니다.
          </li>
          <li>
            환불 기준은 <a href="/refund">환불 정책</a>을 확인해 주세요.
          </li>
        </ul>
      </div>
    </LegalLayout>
  );
}

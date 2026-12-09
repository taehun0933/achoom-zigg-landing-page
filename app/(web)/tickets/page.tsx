"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PRODUCTS, type Product } from "@/components/landing/business";
import { LINKS } from "@/components/landing/data";
import { fetchRemainTickets, fetchTestPurchaseMode, testPurchase, type RemainTickets } from "@/lib/web/api";
import { safeNext, useAuth } from "@/lib/web/auth";
import {
  completePayment,
  isWebPaymentReady,
  purchaseTicket,
} from "@/lib/web/payment";

const TICKET_GUIDE = [
  {
    key: "SILVER",
    title: "실버 티켓",
    color: "silver",
    lines: [
      "GODITION 오디션 지원 시 트레이너 피드백 신청에 사용해요.",
      "일반 피드백 1회 = 실버 티켓 1장, 고급 피드백은 오디션별 안내된 장수만큼 차감돼요.",
      "피드백은 오디션 마감 후 트레이너가 작성하고, 공개되면 내 페이지에서 확인할 수 있어요.",
    ],
  },
  {
    key: "BRONZE",
    title: "브론즈 티켓",
    color: "bronze",
    lines: [
      "내 일반·챌린지 릴스의 노출을 높이는 부스팅에 사용해요 (앱 전용 기능).",
      "브론즈 티켓 1장으로 1,000포인트 부스팅을 시작할 수 있어요.",
      "순위와 보상은 보장되지 않아요.",
    ],
  },
];

const toPrice = (p: string) => Number(p.replace(/[^\d]/g, ""));

function TicketsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const { ready, token, me } = useAuth();
  const [remain, setRemain] = useState<RemainTickets | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const redirectHandled = useRef(false);
  // 서버에 지정된 테스트 계정이면 실제 결제 없이 티켓 지급 (업데이트 확인·PG 심사용)
  const [testMode, setTestMode] = useState(false);
  useEffect(() => {
    if (!token) {
      setTestMode(false);
      return;
    }
    fetchTestPurchaseMode()
      .then((r) => setTestMode(Boolean(r?.testAccount)))
      .catch(() => setTestMode(false));
  }, [token]);

  const reload = () => {
    if (!token) return;
    fetchRemainTickets().then(setRemain).catch(() => setRemain(null));
  };
  useEffect(reload, [token]);

  // 모바일 결제는 결제창이 페이지를 이동시킨 뒤 ?paymentId= 로 돌아온다
  useEffect(() => {
    const paymentId = params.get("paymentId");
    const sku = params.get("sku");
    const code = params.get("code");
    if (!ready || !token || !paymentId || !sku || redirectHandled.current) return;
    redirectHandled.current = true;
    if (code) {
      setMsg({ text: params.get("message") || "결제가 완료되지 않았어요.", err: true });
      return;
    }
    completePayment(paymentId, sku)
      .then(() => {
        setMsg({ text: "결제가 완료되어 티켓이 지급됐어요." });
        reload();
      })
      .catch((e) => setMsg({ text: e instanceof Error ? e.message : "결제 확인에 실패했어요.", err: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, token, params]);

  const buy = async (p: Product) => {
    setMsg(null);
    if (!token || !me) {
      router.push(`/login?next=${encodeURIComponent("/tickets")}`);
      return;
    }
    setBusySku(p.sku);
    try {
      if (testMode) {
        await testPurchase(p.sku);
        setMsg({ text: `[테스트 결제] ${p.name}이 지급됐어요. 실제 결제는 되지 않았어요.` });
        reload();
        return;
      }
      const paid = await purchaseTicket({ sku: p.sku, name: p.name, price: toPrice(p.price) }, me.id);
      if (paid) {
        setMsg({ text: `${p.name} 구매가 완료됐어요.` });
        reload();
      }
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "결제에 실패했어요.", err: true });
    } finally {
      setBusySku(null);
    }
  };

  return (
    <>
      <div className="w-head">
        <div className="section-label">TICKET</div>
        <h1 className="w-title">티켓 안내 · 구매</h1>
        <p className="w-sub">티켓으로 오디션 피드백을 신청하고, 내 릴스를 부스팅할 수 있어요.</p>
      </div>

      <div className="w-card w-balance">
        {!ready ? (
          <span className="w-dim">불러오는 중…</span>
        ) : token ? (
          <>
            <div><span>보유 실버 티켓</span><b>{remain ? `${remain.silverTicketAmount}장` : "—"}</b></div>
            <div><span>보유 브론즈 티켓</span><b>{remain ? `${remain.bronzeTicketAmount}장` : "—"}</b></div>
            <a className="w-link" href="/my">사용 내역 보기</a>
          </>
        ) : (
          <>
            <span className="w-dim">로그인하면 보유 티켓을 확인할 수 있어요.</span>
            <a className="w-btn primary sm" href={`/login?next=${encodeURIComponent("/tickets")}`}>로그인</a>
          </>
        )}
      </div>

      {testMode && (
        <div className="w-card w-test-mode">
          <h2 className="w-sec">테스트 계정으로 로그인했어요</h2>
          <p className="w-dim">이 계정은 구매하기를 누르면 실제 결제 없이 티켓이 바로 지급돼요.</p>
        </div>
      )}

      {!isWebPaymentReady() && !testMode && (
        <div className="w-card">
          <h2 className="w-sec">티켓 구매는 ZIGG 앱에서 지원 중이에요</h2>
          <p className="w-dim">웹 결제는 준비 중이에요. 앱에서 구매한 티켓은 같은 계정으로 웹에서도 바로 쓸 수 있어요.</p>
          <div className="w-app-buy">
            <a href={LINKS.appStore} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/appStore.webp" alt="App Store에서 다운로드" />
            </a>
            <a href={LINKS.googlePlay} target="_blank" rel="noopener noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/googlePlay.webp" alt="Google Play에서 받기" />
            </a>
          </div>
        </div>
      )}

      <p className={"w-msg" + (msg?.err ? " err" : "")}>{msg?.text ?? " "}</p>
      {next && (
        <div className="w-back">
          <a className="w-link" href={safeNext(next)}>← 작성 중이던 지원서로 돌아가기</a>
        </div>
      )}

      {TICKET_GUIDE.map((g) => {
        const group = PRODUCTS.find((x) => x.group === g.title);
        return (
          <section className="w-card w-ticket-sec" key={g.key}>
            <h2 className="w-sec"><span className={"w-ticket-dot " + g.color} />{g.title}</h2>
            <ul className="w-guide">
              {g.lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
            <div className="w-products">
              {group?.items.map((p) => (
                <div className="w-product" key={p.sku}>
                  {group.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="price-ticket" src={group.image} alt="" loading="lazy" />
                  )}
                  <b>{p.name}</b>
                  <span>{p.desc}</span>
                  <strong>{p.price}원</strong>
                  {isWebPaymentReady() || testMode ? (
                    <button className="w-btn primary block" disabled={busySku !== null} onClick={() => buy(p)}>
                      {busySku === p.sku ? "결제 진행 중…" : testMode ? "구매하기 (테스트)" : "구매하기"}
                    </button>
                  ) : (
                    <button className="w-btn block" disabled>앱에서 구매할 수 있어요</button>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <div className="legal-note w-note">
        <ul>
          <li>표시 가격은 부가가치세(VAT)가 포함된 금액이에요.</li>
          <li>구매한 티켓은 결제 즉시 계정에 지급되고, 앱과 웹에서 같이 사용할 수 있어요.</li>
          <li>환불 기준은 <a href="/refund">환불 정책</a>을, 요금은 <a href="/pricing">요금 안내</a>를 확인해 주세요.</li>
        </ul>
      </div>
    </>
  );
}

export default function TicketsPage() {
  return (
    <Suspense fallback={null}>
      <TicketsInner />
    </Suspense>
  );
}

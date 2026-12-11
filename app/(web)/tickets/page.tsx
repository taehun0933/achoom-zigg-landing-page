"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PRODUCTS, type Product } from "@/components/landing/business";
import TicketStack from "@/components/landing/TicketStack";
import { LINKS } from "@/components/landing/data";
import { fetchRemainTickets, fetchTestPurchaseMode, testPurchase, type RemainTickets } from "@/lib/web/api";
import { safeNext, useAuth } from "@/lib/web/auth";
import {
  availablePayMethods,
  completePayment,
  formatUsd,
  isWebPaymentReady,
  purchaseTicket,
  renderPaypalButton,
  type CompleteResult,
  type PayMethod,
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

const doneText = (r: CompleteResult) =>
  r.alreadyProcessed
    ? `이미 지급된 결제예요. (${r.name})`
    : r.test
      ? `[테스트 결제] ${r.name}이 지급됐어요. 테스트 결제는 자동으로 취소돼요.`
      : `${r.name} 구매가 완료됐어요.`;

function TicketsInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const { ready, token, me } = useAuth();
  const [remain, setRemain] = useState<RemainTickets | null>(null);
  const [busySku, setBusySku] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const redirectHandled = useRef(false);
  const [testMode, setTestMode] = useState(false);
  const methods = availablePayMethods(testMode);
  const [methodId, setMethodId] = useState<PayMethod["id"] | null>(null);
  // 결제수단은 유저가 직접 골라야 한다 (기본 선택 없음)
  const method = methods.find((m) => m.id === methodId) ?? null;
  const needMethod = isWebPaymentReady(testMode) && methods.length > 0;
  // 페이팔은 결제창 대신 버튼을 그려야 해서 상품별 결제 패널을 띄운다
  const [paypalFor, setPaypalFor] = useState<Product | null>(null);
  const [paypalState, setPaypalState] = useState<"loading" | "ready" | "error">("loading");
  // 서버에 지정된 테스트 계정이면 실제 결제 없이 티켓 지급 (업데이트 확인·PG 심사용)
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
      .then((r) => {
        setMsg({ text: doneText(r) });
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
      // PG 결제가 준비되면 테스트 계정도 실제 결제창(테스트 채널)으로 — PG 심사 때 결제창 호출이 보여야 한다
      if (testMode && !isWebPaymentReady(testMode)) {
        await testPurchase(p.sku);
        setMsg({ text: `[테스트 결제] ${p.name}이 지급됐어요. 실제 결제는 되지 않았어요.` });
        reload();
        return;
      }
      if (!method) {
        setMsg({ text: "결제 수단을 먼저 선택해 주세요.", err: true });
        return;
      }
      if (method.ui === "paypal") {
        setPaypalState("loading");
        setPaypalFor(p);
        return;
      }
      const r = await purchaseTicket({ sku: p.sku, name: p.name, price: toPrice(p.price) }, me.id, method, {
        fullName: me.name || me.nickname,
      });
      if (r) {
        setMsg({ text: doneText(r) });
        reload();
      }
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : "결제에 실패했어요.", err: true });
    } finally {
      setBusySku(null);
    }
  };

  useEffect(() => {
    if (!paypalFor || !me || !method || method.ui !== "paypal") return;
    let alive = true;
    renderPaypalButton(
      { sku: paypalFor.sku, name: paypalFor.name, price: toPrice(paypalFor.price) },
      me.id,
      method,
      (r) => {
        setPaypalFor(null);
        setMsg({ text: doneText(r) });
        reload();
      },
      (m) => alive && setMsg({ text: m, err: true })
    )
      .then(() => alive && setPaypalState("ready"))
      .catch((e) => {
        if (!alive) return;
        setPaypalState("error");
        setMsg({ text: e instanceof Error ? e.message : "PayPal 버튼을 불러오지 못했어요.", err: true });
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paypalFor]);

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
          <p className="w-dim">
            {isWebPaymentReady(testMode)
              ? "이 계정은 테스트 결제(자동 취소)로 결제해도 티켓이 지급돼요."
              : "이 계정은 구매하기를 누르면 실제 결제 없이 티켓이 바로 지급돼요."}
          </p>
        </div>
      )}

      {!isWebPaymentReady(testMode) && !testMode && (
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

      {methods.length > 0 && (
        <div className="w-card w-pay-methods">
          <h2 className="w-sec">결제 수단</h2>
          <div className="w-pay-chips" role="radiogroup" aria-label="결제 수단">
            {methods.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={method?.id === m.id}
                className={"w-pay-chip" + (method?.id === m.id ? " on" : "")}
                onClick={() => setMethodId(m.id)}
              >
                <PayMethodIcon id={m.id} />
                <span>{m.label}</span>
              </button>
            ))}
          </div>
          <p className="w-pay-hint">
            {method ? `${method.label}로 결제해요.` : "결제 수단을 선택하면 구매할 수 있어요."}
          </p>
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
                  <TicketStack src={group.image} qty={p.qty} />
                  <b>{p.name}</b>
                  <span>{p.desc}</span>
                  <strong>{method?.ui === "paypal" ? formatUsd(p.sku) : `${p.price}원`}</strong>
                  {isWebPaymentReady(testMode) || testMode ? (
                    <button
                      className="w-btn primary block"
                      disabled={busySku !== null || (needMethod && !method)}
                      onClick={() => buy(p)}
                    >
                      {busySku === p.sku
                        ? "결제 진행 중…"
                        : needMethod && !method
                          ? "결제 수단을 선택해 주세요"
                          : testMode
                            ? "구매하기 (테스트)"
                            : "구매하기"}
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
          <li>표시 가격은 부가가치세(VAT)가 포함된 금액이에요. PayPal 결제는 미국 달러(USD)로 결제돼요.</li>
          <li>구매한 티켓은 결제 즉시 계정에 지급되고, 앱과 웹에서 같이 사용할 수 있어요.</li>
          <li>환불 기준은 <a href="/refund">환불 정책</a>을, 요금은 <a href="/pricing">요금 안내</a>를 확인해 주세요.</li>
        </ul>
      </div>

      {paypalFor && (
        <div className="w-pay-modal" role="dialog" aria-modal="true" aria-label="PayPal 결제">
          <div className="w-card w-pay-modal-box">
            <h2 className="w-sec">PayPal 결제</h2>
            <p className="w-dim">{paypalFor.name} · {formatUsd(paypalFor.sku)}</p>
            {/* 포트원 SDK 가 이 요소 안에 페이팔 버튼을 그린다. 높이 고정 + 안쪽 스크롤 */}
            <div className="w-pay-modal-body">
              {paypalState === "loading" && <span className="w-dim">PayPal 버튼을 불러오는 중…</span>}
              <div className="portone-ui-container" />
            </div>
            <button className="w-btn ghost block" type="button" onClick={() => setPaypalFor(null)}>
              닫기
            </button>
          </div>
        </div>
      )}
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

/** 결제수단 칩 아이콘 (브랜드 색 배지, 24px 고정) */
function PayMethodIcon({ id }: { id: PayMethod["id"] }) {
  switch (id) {
    case "KAKAOPAY":
      return (
        <svg className="w-pay-ico" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#FFEB00" />
          <path d="M12 6.2c-3.6 0-6.5 2.3-6.5 5.1 0 1.8 1.2 3.4 3 4.3l-.6 2.3c-.1.3.2.5.5.3l2.7-1.8c.3 0 .6.1.9.1 3.6 0 6.5-2.3 6.5-5.2S15.6 6.2 12 6.2z" fill="#191919" />
        </svg>
      );
    case "TOSSPAY":
      return (
        <svg className="w-pay-ico" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#0064FF" />
          <path d="M7 8h10v2.4h-3.6V17h-2.8v-6.6H7z" fill="#fff" />
        </svg>
      );
    case "NAVERPAY":
      return (
        <svg className="w-pay-ico" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#03C75A" />
          <path d="M7.5 7h3.1l2.9 4.4V7h3v10h-3.1l-2.9-4.4V17h-3z" fill="#fff" />
        </svg>
      );
    case "CARD":
      return (
        <svg className="w-pay-ico" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#8A38F5" />
          <rect x="5" y="7.5" width="14" height="9.5" rx="1.6" fill="none" stroke="#fff" strokeWidth="1.6" />
          <path d="M5 10.6h14" stroke="#fff" strokeWidth="1.8" />
          <path d="M7.5 14.3h3" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case "PAYPAL":
      return (
        <svg className="w-pay-ico" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="6" fill="#fff" />
          <path d="M9.2 18.5H6.9l2-12.5h5c2.6 0 3.8 1.5 3.4 3.6-.4 2.5-2.2 3.7-4.6 3.7h-1.9z" fill="#003087" />
          <path d="M11 18.5l.7-4.2h1.5c2.6 0 4.4-1.3 4.9-3.8.1-.4.1-.8 0-1.1.9.6 1.3 1.7 1 3.1-.4 2.3-2.1 3.5-4.3 3.5h-1.4l-.5 2.5z" fill="#009CDE" />
        </svg>
      );
    default:
      return null;
  }
}


/* ============================================================
   웹 티켓 결제 — 포트원(PortOne) V2
   결제수단(PG 채널)마다 채널키 env 가 있어야 그 결제수단이 화면에 나온다. 하나도 없으면 "준비 중".
   필요 env (Vercel > Settings > Environment Variables, 값은 포트원 콘솔 > 결제 연동 > 연동 정보):
     NEXT_PUBLIC_PORTONE_STORE_ID              상점 아이디 (store-...)
     NEXT_PUBLIC_PORTONE_CHANNEL_KAKAOPAY      카카오페이 채널키 (channel-key-...)
     NEXT_PUBLIC_PORTONE_CHANNEL_TOSSPAY       토스페이
     NEXT_PUBLIC_PORTONE_CHANNEL_NAVERPAY      Npay 결제형
     NEXT_PUBLIC_PORTONE_CHANNEL_CARD          신용카드 — 이지페이(KICC) 채널 권장.
                                               (KG이니시스 V2 는 구매자 이메일·휴대폰 필수라 입력칸 없이는 결제창이 안 뜸)
     NEXT_PUBLIC_PORTONE_CHANNEL_PAYPAL        페이팔 (USD 결제)
     NEXT_PUBLIC_PORTONE_MODE                  "test" 면 결제수단을 서버 지정 테스트 계정(godition 등)에게만 보여준다.
                                               테스트 채널 키를 쓰는 동안(PG 심사 중)엔 반드시 test. 실연동 채널로 바꾸면 live.
   (구) NEXT_PUBLIC_PORTONE_CHANNEL_KEY 는 카카오페이로 취급.
   결제 후 티켓 지급은 서버(/api/v1/payments/web/complete)가 포트원 결제 조회로 상태·금액을 검증한 뒤에만 한다.
   테스트 채널 결제는 지정 테스트 계정만 "[테스트 결제]"로 지급(매출 제외, 결제는 자동 취소).
   ============================================================ */
import { api } from "./api";

const env = (v: string | undefined) => (v ?? "").trim();
const STORE_ID = env(process.env.NEXT_PUBLIC_PORTONE_STORE_ID);
const SDK_URL = "https://cdn.portone.io/v2/browser-sdk.js";
const WEB_PAYMENT_COMPLETE_PATH = "/api/v1/payments/web/complete";

export type PayMethodId = "KAKAOPAY" | "TOSSPAY" | "NAVERPAY" | "CARD" | "PAYPAL";

export interface PayMethod {
  id: PayMethodId;
  label: string;
  channelKey: string;
  /** PAYPAL 은 결제창이 아니라 페이팔 버튼을 화면에 그려서 결제한다 (loadPaymentUI) */
  ui: "window" | "paypal";
}

// 표시 순서 = 배열 순서
const ALL_METHODS: PayMethod[] = [
  { id: "KAKAOPAY", label: "카카오페이", ui: "window",
    channelKey: env(process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KAKAOPAY) || env(process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY) },
  { id: "TOSSPAY", label: "토스페이", ui: "window", channelKey: env(process.env.NEXT_PUBLIC_PORTONE_CHANNEL_TOSSPAY) },
  { id: "NAVERPAY", label: "네이버페이", ui: "window", channelKey: env(process.env.NEXT_PUBLIC_PORTONE_CHANNEL_NAVERPAY) },
  { id: "CARD", label: "신용·체크카드", ui: "window", channelKey: env(process.env.NEXT_PUBLIC_PORTONE_CHANNEL_CARD) },
  { id: "PAYPAL", label: "PayPal (USD)", ui: "paypal", channelKey: env(process.env.NEXT_PUBLIC_PORTONE_CHANNEL_PAYPAL) },
];

/** 테스트 채널 운영 중 — 일반 유저에겐 결제를 숨긴다 (테스트 결제는 자동 취소라 티켓 지급 안 됨) */
export const PAYMENT_TEST_ONLY = env(process.env.NEXT_PUBLIC_PORTONE_MODE).toLowerCase() !== "live";

/** isTestAccount = 서버의 web-test-user-ids 계정 여부 (/api/v1/payments/web/test/mode) */
export const availablePayMethods = (isTestAccount = false): PayMethod[] =>
  STORE_ID && (!PAYMENT_TEST_ONLY || isTestAccount) ? ALL_METHODS.filter((m) => m.channelKey) : [];

export const isWebPaymentReady = (isTestAccount = false) => availablePayMethods(isTestAccount).length > 0;

/** 페이팔(USD) 가격, 센트 — 백엔드 WebTicketCatalog.priceUsdCents 와 같아야 한다 */
export const USD_CENTS: Record<string, number> = {
  SILVER_1: 399, SILVER_4: 1299, SILVER_7: 1999,
  BRONZE_1: 99, BRONZE_4: 299, BRONZE_7: 499,
};
export const formatUsd = (sku: string) =>
  USD_CENTS[sku] != null ? `$${(USD_CENTS[sku] / 100).toFixed(2)}` : "";

export class PaymentNotReadyError extends Error {
  constructor() {
    super("웹 결제는 준비 중이에요. 지금은 ZIGG 앱에서 구매할 수 있어요.");
  }
}

type PortOneResult = { code?: string; message?: string; paymentId?: string } | undefined;
interface PortOneSdk {
  requestPayment: (req: Record<string, unknown>) => Promise<PortOneResult>;
  loadPaymentUI: (
    req: Record<string, unknown>,
    cb: { onPaymentSuccess: (r: PortOneResult) => void; onPaymentFail: (e: { message?: string }) => void }
  ) => Promise<void>;
}

function loadSdk(): Promise<PortOneSdk> {
  const w = window as Window & { PortOne?: PortOneSdk };
  if (w.PortOne) return Promise.resolve(w.PortOne);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.async = true;
    s.onload = () => (w.PortOne ? resolve(w.PortOne) : reject(new Error("결제창을 불러오지 못했어요.")));
    s.onerror = () => reject(new Error("결제창을 불러오지 못했어요."));
    document.head.appendChild(s);
  });
}

export interface WebTicketProduct {
  sku: string; // 서버 상품 식별자 (예: SILVER_1)
  name: string;
  price: number; // 원 (VAT 포함)
}

export interface CompleteResult {
  name: string;
  amount: number;
  alreadyProcessed: boolean;
  /** 포트원 테스트 채널 결제 (실결제 아님, 자동 취소) */
  test: boolean;
}

const newPaymentId = (userId: number, sku: string) => `web-${userId}-${sku}-${Date.now()}`;

const isUserCancel = (code?: string, message?: string) =>
  code === "FAILURE_TYPE_PG" && /취소|cancel/i.test(message ?? "");

/** 결제창 결제(카카오페이·토스페이·네이버페이·카드) → 성공 시 서버 검증·지급. 사용자가 닫으면 null */
export async function purchaseTicket(
  product: WebTicketProduct,
  userId: number,
  method: PayMethod,
  buyer?: { fullName?: string | null }
): Promise<CompleteResult | null> {
  if (!STORE_ID || !method.channelKey) throw new PaymentNotReadyError();
  const sdk = await loadSdk();
  const paymentId = newPaymentId(userId, product.sku);
  const easyPay = method.id === "KAKAOPAY" || method.id === "TOSSPAY" || method.id === "NAVERPAY";
  const res = await sdk.requestPayment({
    storeId: STORE_ID,
    channelKey: method.channelKey,
    paymentId,
    orderName: product.name,
    totalAmount: product.price,
    currency: "CURRENCY_KRW",
    payMethod: easyPay ? "EASY_PAY" : "CARD",
    customer: {
      customerId: String(userId),
      ...(buyer?.fullName ? { fullName: buyer.fullName } : {}),
    },
    // 모바일은 결제창이 페이지를 이동시킨 뒤 이 주소로 돌아온다 → /tickets 에서 completePayment
    redirectUrl: `${window.location.origin}/tickets?paymentId=${encodeURIComponent(paymentId)}&sku=${product.sku}`,
  });
  if (!res) return null;
  if (res.code) {
    if (isUserCancel(res.code, res.message)) return null;
    throw new Error(res.message || "결제에 실패했어요.");
  }
  return completePayment(paymentId, product.sku);
}

/**
 * 페이팔 버튼 렌더링 (USD). `.portone-ui-container` 요소가 화면에 있어야 한다.
 * 버튼을 눌러 결제가 끝나면 서버 검증 후 onDone, 실패하면 onError.
 */
export async function renderPaypalButton(
  product: WebTicketProduct,
  userId: number,
  method: PayMethod,
  onDone: (r: CompleteResult) => void,
  onError: (msg: string) => void
): Promise<void> {
  const cents = USD_CENTS[product.sku];
  if (!STORE_ID || !method.channelKey || cents == null) throw new PaymentNotReadyError();
  const sdk = await loadSdk();
  const paymentId = newPaymentId(userId, product.sku);
  await sdk.loadPaymentUI(
    {
      uiType: "PAYPAL_SPB",
      storeId: STORE_ID,
      channelKey: method.channelKey,
      paymentId,
      orderName: product.name,
      totalAmount: cents, // USD 는 센트 단위
      currency: "CURRENCY_USD",
      customer: { customerId: String(userId) },
    },
    {
      onPaymentSuccess: () => {
        completePayment(paymentId, product.sku)
          .then(onDone)
          .catch((e) => onError(e instanceof Error ? e.message : "결제 확인에 실패했어요."));
      },
      onPaymentFail: (e) => {
        if (!isUserCancel("FAILURE_TYPE_PG", e?.message)) onError(e?.message || "결제에 실패했어요.");
      },
    }
  );
}

/** 서버에 결제 검증·티켓 지급 요청 (모바일 리다이렉트 복귀 때도 호출) */
export const completePayment = (paymentId: string, sku: string) =>
  api<CompleteResult>(WEB_PAYMENT_COMPLETE_PATH, { method: "POST", body: { paymentId, sku } });

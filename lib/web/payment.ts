/* ============================================================
   웹 티켓 결제 — 포트원(PortOne) V2 결제창
   PG 계약 전이라 env 가 비어 있으면 결제창을 띄우지 않고 "준비 중" 안내만 한다.
   필요 env: NEXT_PUBLIC_PORTONE_STORE_ID, NEXT_PUBLIC_PORTONE_CHANNEL_KEY
   ⚠️ 결제 후 티켓 지급은 서버가 포트원 결제 조회로 금액을 검증한 뒤에만 해야 한다
      (백엔드 웹 결제 검증 API 는 PG 계약 후 추가 예정 — WEB_PAYMENT_COMPLETE_PATH)
   ============================================================ */
import { api } from "./api";

const STORE_ID = process.env.NEXT_PUBLIC_PORTONE_STORE_ID ?? "";
const CHANNEL_KEY = process.env.NEXT_PUBLIC_PORTONE_CHANNEL_KEY ?? "";
const SDK_URL = "https://cdn.portone.io/v2/browser-sdk.js";
const WEB_PAYMENT_COMPLETE_PATH = "/api/v1/payments/web/complete";

export const isWebPaymentReady = () => Boolean(STORE_ID && CHANNEL_KEY);

export class PaymentNotReadyError extends Error {
  constructor() {
    super("웹 결제는 준비 중이에요. 지금은 ZIGG 앱에서 구매할 수 있어요.");
  }
}

interface PortOneSdk {
  requestPayment: (req: Record<string, unknown>) => Promise<
    { code?: string; message?: string; paymentId?: string } | undefined
  >;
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

/** 결제창 → (성공 시) 서버 검증·지급 요청. 사용자가 닫으면 false */
export async function purchaseTicket(
  product: WebTicketProduct,
  userId: number
): Promise<boolean> {
  if (!isWebPaymentReady()) throw new PaymentNotReadyError();
  const sdk = await loadSdk();
  const paymentId = `web-${userId}-${product.sku}-${Date.now()}`;
  const res = await sdk.requestPayment({
    storeId: STORE_ID,
    channelKey: CHANNEL_KEY,
    paymentId,
    orderName: product.name,
    totalAmount: product.price,
    currency: "CURRENCY_KRW",
    payMethod: "CARD",
    customer: { customerId: String(userId) },
    redirectUrl: `${window.location.origin}/tickets?paymentId=${encodeURIComponent(paymentId)}&sku=${product.sku}`,
  });
  if (!res) return false;
  if (res.code) {
    if (res.code === "FAILURE_TYPE_PG" && /취소|cancel/i.test(res.message ?? "")) return false;
    throw new Error(res.message || "결제에 실패했어요.");
  }
  await completePayment(paymentId, product.sku);
  return true;
}

/** 서버에 결제 검증·티켓 지급 요청 (모바일 리다이렉트 복귀 때도 호출) */
export const completePayment = (paymentId: string, sku: string) =>
  api(WEB_PAYMENT_COMPLETE_PATH, { method: "POST", body: { paymentId, sku } });

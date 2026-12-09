/**
 * 사업자 정보 · 판매 상품 — 전자결제(PG) 심사 요건.
 * 전자상거래법상 사이트 하단에 상호·대표자·사업자번호·통신판매업 신고번호·주소·연락처를 표시해야 한다.
 * 값은 사업자등록증·공정위 사업자정보공개 기준.
 */
export const BUSINESS = {
  companyName: "고디션(Go디션)", // 사업자등록증상 상호
  ceo: "백상헌",
  bizNumber: "263-14-02061", // 사업자등록번호
  mailOrderNumber: "제2025-다산-0760호", // 통신판매업 신고번호 (2025-09-12 신고, 남양주시)
  address: "(12285) 경기도 남양주시 다산중앙로146번길 7, 2208동 18층 1804호 (다산동, 다산롯데캐슬)",
  phone: "010-5170-9978",
  email: "godition@naver.com",
  privacyOfficer: "백상헌", // 보통 대표자
};

export type Product = {
  sku: string; // 웹 결제 상품 식별자
  name: string;
  desc: string;
  qty: string;
  price: string; // 원화 판매가 (부가세 포함)
};

/** 판매 상품 (앱 인앱결제 · 웹 /tickets 결제 공통) */
export const PRODUCTS: { group: string; about: string; image: string; items: Product[] }[] = [
  {
    group: "실버 티켓",
    image: "/images/tickets/silver.webp", // 앱(client-reactNative) 티켓 이미지와 동일
    about:
      "GODITION 오디션 지원 시 피드백 신청에 사용하는 티켓입니다. 피드백 신청 1회에 티켓 1장이 차감됩니다.",
    items: [
      { sku: "SILVER_1", name: "실버 티켓 1장", qty: "1장", desc: "오디션 피드백 1회", price: "6,600" },
      { sku: "SILVER_4", name: "실버 티켓 4장", qty: "4장", desc: "오디션 피드백 4회", price: "22,000" },
      { sku: "SILVER_7", name: "실버 티켓 7장", qty: "7장", desc: "오디션 피드백 7회", price: "33,000" },
    ],
  },
  {
    group: "브론즈 티켓",
    image: "/images/tickets/bronze.webp",
    about:
      "내 일반·챌린지 릴스의 노출을 높이는 부스팅에 사용하는 티켓입니다. 브론즈 티켓 1장으로 1,000포인트 부스팅을 시작할 수 있습니다. 순위와 보상은 보장되지 않습니다.",
    items: [
      { sku: "BRONZE_1", name: "브론즈 티켓 1장", qty: "1장", desc: "릴스 부스팅 1회", price: "1,100" },
      { sku: "BRONZE_4", name: "브론즈 티켓 4장", qty: "4장", desc: "릴스 부스팅 4회", price: "3,300" },
      { sku: "BRONZE_7", name: "브론즈 티켓 7장", qty: "7장", desc: "릴스 부스팅 7회", price: "5,500" },
    ],
  },
];

export const POLICY_LINKS = [
  { href: "/pricing", label: "요금 안내" },
  { href: "/terms", label: "이용약관" },
  { href: "/privacy", label: "개인정보처리방침", strong: true },
  { href: "/refund", label: "환불 정책" },
];

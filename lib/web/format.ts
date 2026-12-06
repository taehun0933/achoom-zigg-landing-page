/** "YYYY-MM-DD" → "YYYY.MM.DD" */
export const fmtDate = (d?: string | null) => (d ? d.slice(0, 10).replaceAll("-", ".") : "");

/** 마감일까지 남은 날 (KST 날짜 기준). 0 = 오늘 마감 */
export function daysLeft(endDate: string): number {
  const today = new Date(
    new Date().toLocaleString("en-US", { timeZone: "Asia/Seoul" })
  );
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = endDate.slice(0, 10).split("-").map(Number);
  const end = new Date(y, m - 1, d);
  return Math.round((end.getTime() - today.getTime()) / 86400000);
}

export function ddayLabel(endDate: string, alwaysOn?: boolean): string {
  if (alwaysOn) return "상시 모집";
  const n = daysLeft(endDate);
  if (n < 0) return "마감";
  if (n === 0) return "D-DAY";
  return `D-${n}`;
}

/** 서버 LocalDateTime 은 UTC 벽시계 → "Z" 붙여 파싱해 KST 로 표시 */
export function fmtDateTime(utc?: string | null): string {
  if (!utc) return "";
  const s = /Z|[+-]\d\d:?\d\d$/.test(utc) ? utc : utc + "Z";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

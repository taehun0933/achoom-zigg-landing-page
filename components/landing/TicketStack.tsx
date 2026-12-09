/** 티켓 이미지를 장수에 따라 겹쳐 보여준다 — 1장 1겹 · 4장 2겹 · 7장 3겹 (앱과 같은 티켓 이미지) */
export default function TicketStack({ src, qty }: { src: string; qty: string }) {
  const n = parseInt(qty, 10) || 1;
  const layers = n >= 7 ? 3 : n >= 4 ? 2 : 1;
  return (
    <div className={`ticket-stack layers-${layers}`} aria-hidden="true">
      {Array.from({ length: layers }, (_, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} className={`ticket-layer l${layers - 1 - i}`} src={src} alt="" loading="lazy" />
      ))}
    </div>
  );
}

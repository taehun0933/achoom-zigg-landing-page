/**
 * 티켓 이미지를 장수만큼 겹쳐 보여준다 (1장 1겹 · 4장 4겹 · 7장 7겹, 앱과 같은 티켓 이미지).
 * 겹이 많아도 같은 범위(오른쪽 위로 최대 18%·-30%, 10도) 안에 나눠 쌓아 카드 높이가 같다.
 */
export default function TicketStack({ src, qty }: { src: string; qty: string }) {
  const layers = Math.min(Math.max(parseInt(qty, 10) || 1, 1), 10);
  const steps = Math.max(layers - 1, 1);
  return (
    <div className="ticket-stack" aria-hidden="true">
      {Array.from({ length: layers }, (_, i) => {
        const depth = layers - 1 - i; // 0 = 맨 앞 장 (마지막에 그려 위에 온다)
        const t = layers === 1 ? 0 : depth / steps;
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            className="ticket-layer"
            src={src}
            alt=""
            loading="lazy"
            style={{
              transform: `translate(${18 * t}%, ${-30 * t}%) rotate(${10 * t}deg)`,
              filter: `drop-shadow(0 6px 10px rgba(0, 0, 0, 0.45)) brightness(${1 - 0.38 * t})`,
            }}
          />
        );
      })}
    </div>
  );
}

/** Three of a page's products fanned beside its title, wide windows only (nothing narrower downloads them). Decorative. */
export function BoxFan({ srcs }: { srcs: (string | null | undefined)[] }) {
  const art = [...new Set(srcs.filter((s): s is string => Boolean(s)))].slice(0, 3);
  if (art.length < 3) return null;
  return (
    <div className="box-fan" aria-hidden="true">
      {art.map((s) => (
        <span key={s}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={s.replace("_in_1000x1000", "_400w")} alt="" width={152} height={152} loading="lazy" decoding="async" />
        </span>
      ))}
    </div>
  );
}

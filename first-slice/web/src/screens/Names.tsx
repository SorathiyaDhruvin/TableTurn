// Hindi and English side by side. A name the client has not supplied yet stays
// empty (decision DL-06). The screen shows the name that exists, never a blank label.
export function Names({ hi, en }: { hi: string | null; en: string | null }) {
  if (!hi && !en) return <span className="names">—</span>;
  return (
    <span className="names">
      {hi && <span className="name-main hi">{hi}</span>}
      {en && <span className={hi ? "name-sub" : "name-main"}>{en}</span>}
    </span>
  );
}

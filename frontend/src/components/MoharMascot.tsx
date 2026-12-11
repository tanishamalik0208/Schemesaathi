export function Mohar({ small = false }: { small?: boolean }) {
  return (
    <div className={small ? 'mohar small' : 'mohar'} role="img" aria-label="Mohar mascot">
      <span className="mohar-ear left" />
      <span className="mohar-ear right" />
      <span className="mohar-face">
        <span className="mohar-eye left" />
        <span className="mohar-eye right" />
        <span className="mohar-smile" />
      </span>
      <span className="mohar-crown">स</span>
    </div>
  );
}

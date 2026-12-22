export function PointsBadge({ points }: { points: number | null | undefined }) {
  if (points == null) return null;
  const [cls, label] = points === 10 ? ['bg-ouro text-noite', 'Placar exato'] : points === 5 ? ['bg-verde/20 text-verde', 'Acertou o resultado'] : ['bg-relva text-nevoa', 'Errou'];
  return <span className={`selo ${cls}`}>{label} · {points} pts</span>;
}

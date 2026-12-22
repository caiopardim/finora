export function Avatar({ name, url, size = 40 }: { name: string; url: string | null; size?: number }) {
  const style = { width: size, height: size };
  // eslint-disable-next-line @next/next/no-img-element
  if (url) return <img src={url} alt="" style={style} className="shrink-0 rounded-full object-cover" />;
  const parts = name.trim().split(/\s+/);
  const initials = (parts[0][0] + (parts.length > 1 ? parts.at(-1)![0] : '')).toUpperCase();
  return (
    <span aria-hidden style={{ ...style, fontSize: size * 0.38 }}
      className="inline-flex shrink-0 items-center justify-center rounded-full border border-linha bg-relva font-bold text-nevoa">{initials}</span>
  );
}

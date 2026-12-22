'use client';
export function CsvButton({ rows, name, children }: { rows: (string | number)[][]; name: string; children: React.ReactNode }) {
  const cell = (v: string | number) => {
    const s = String(v);
    // Aspas duplas e apóstrofo inicial: impede que um nome vire fórmula no Excel.
    return `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
  };
  return <button type="button" className="btn-borda text-sm" onClick={() => {
    const url = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }}>{children}</button>;
}

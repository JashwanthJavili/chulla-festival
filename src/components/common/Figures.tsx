interface FiguresProps {
  items: { label: string; value: number; tone?: 'success' | 'maroon' }[];
}

/** A row of headline numbers in one card. */
export const Figures = ({ items }: FiguresProps) => (
  <dl className="card flex divide-x divide-line py-4 text-center sm:py-5">
    {items.map(({ label, value, tone }) => (
      <div key={label} className="flex flex-1 flex-col-reverse px-1.5">
        <dt className="text-sm leading-snug text-muted sm:text-base">{label}</dt>
        <dd className={`text-[1.75rem] leading-tight font-bold tabular-nums sm:text-4xl ${tone === 'success' ? 'text-success' : tone === 'maroon' ? 'text-maroon' : ''}`}>{value}</dd>
      </div>
    ))}
  </dl>
);

/** A thin gold rule with a diamond at its centre, used under headings. */
export const Ornament = ({ className = '' }: { className?: string }) => (
  <div aria-hidden className={`mx-auto flex w-44 items-center gap-2 text-gold ${className}`}>
    <span className="h-px flex-1 bg-current" />
    <span className="size-2 rotate-45 bg-current" />
    <span className="h-px flex-1 bg-current" />
  </div>
);

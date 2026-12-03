export function ConceptRenderBadge({
  visible,
  label = 'Concept Render · Nhóm 06',
}: {
  visible?: boolean;
  label?: string;
}) {
  if (!visible) return null;

  return (
    <span className="pointer-events-none absolute bottom-0 right-0 z-10 inline-flex items-center justify-center min-h-[50px] px-4 bg-[var(--panel-dark)] text-[var(--panel-dark-ink)] text-[0.75rem] font-semibold leading-none">
      {label}
    </span>
  );
}

export function IndexNav({ onNavigate }: { onNavigate?: (destination: string) => void }) {
  return (
    <nav aria-label="Almanac index">
      <p className="eyebrow mb-6 text-ink-soft">In this edition</p>
      <ol className="space-y-1 text-sm">
        {[
          { href: "#entries", label: "The daily page", folio: "01" },
          { href: "#composer", label: "Your notebook", folio: "02" },
          { href: "#community", label: "The community", folio: "03" },
          { href: "#activity", label: "In the margins", folio: "04" },
        ].map((section, index) => (
          <li key={section.href}>
            <a
              href={section.href}
              onClick={() => onNavigate?.(section.href)}
              className={`flex min-h-11 items-center justify-between gap-3 border-b pr-4 ${index === 0 ? "font-semibold text-olive" : "text-ink-soft"}`}
            >
              <span>{section.label}</span>
              <span className="folio text-xs">{section.folio}</span>
            </a>
          </li>
        ))}
      </ol>
      <div className="mt-10 border-t pt-5 text-xs leading-relaxed text-ink-soft">
        <p className="eyebrow mb-2">A note to the reader</p>
        <p>Good things take a little attention. Make yourself at home.</p>
        <p className="mt-4 folio">03 entries in this sample edition.</p>
      </div>
    </nav>
  );
}

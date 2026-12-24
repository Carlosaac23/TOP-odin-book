import type { SampleEntry } from "@/lib/sample-data";
import { initials } from "@/lib/formatting";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function EntryCard({ entry, number }: { entry: SampleEntry; number: number }) {
  return (
    <article className="border-t py-8" aria-labelledby={`entry-${entry.id}`}>
      <div className="mb-5 flex items-center gap-3">
        <Avatar aria-hidden="true">
          <AvatarFallback>{initials(entry.author)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{entry.author}</p>
          <p className="text-xs text-ink-soft">
            @{entry.username} <span aria-hidden="true">·</span> {entry.time}
          </p>
        </div>
        <span className="folio text-xs text-ink-soft">{String(number).padStart(2, "0")}</span>
      </div>
      <p className="eyebrow mb-3 text-olive">{entry.subject}</p>
      <h3
        id={`entry-${entry.id}`}
        className="mb-5 max-w-[24ch] text-[clamp(1.5rem,3vw,2.25rem)] leading-tight font-medium tracking-[-0.04em]"
      >
        {entry.title}
      </h3>
      <div className="reading-copy space-y-4">
        {entry.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
      <p className="folio mt-6 text-xs text-ink-soft">
        {entry.minutes} min read <span aria-hidden="true">/</span> Sample entry
      </p>
    </article>
  );
}

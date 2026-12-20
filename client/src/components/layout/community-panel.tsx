import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/formatting";
import { sampleActivity, sampleMembers } from "@/lib/sample-data";

export function CommunityPanel() {
  return (
    <aside
      className="book-community border-t pt-8 xl:border-t-0 xl:pt-0"
      aria-label="Community — sample data"
    >
      <section id="community" tabIndex={-1}>
        <div className="flex flex-wrap justify-between gap-2 border-b pb-4">
          <h2 className="eyebrow">People to know</h2>
          <span className="text-xs text-ink-soft">Sample data</span>
        </div>
        <ul className="divide-y">
          {sampleMembers.map((member) => (
            <li key={member.username} className="flex gap-3 py-5">
              <Avatar aria-hidden="true">
                <AvatarFallback>{initials(member.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">{member.name}</h3>
                <p className="mt-0.5 text-xs text-ink-soft">@{member.username}</p>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">{member.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section id="activity" tabIndex={-1} className="mt-8">
        <h2 className="eyebrow border-b pb-4">
          In the margins <span className="sr-only">— sample activity</span>
        </h2>
        <ol className="mt-5 space-y-6">
          {sampleActivity.map((activity) => (
            <li key={activity.name} className="text-xs leading-relaxed text-ink-soft">
              <p>
                <span className="font-semibold text-ink">{activity.name}</span> {activity.text}.
              </p>
              <span className="folio mt-1 block">{activity.time} · sample activity</span>
            </li>
          ))}
        </ol>
      </section>
      <blockquote className="mt-10 border-y py-6 text-lg font-medium leading-snug tracking-tight">
        “Pay attention.
        <br />
        Be astonished.
        <br />
        Tell about it.”
        <cite className="eyebrow mt-4 block font-normal not-italic text-ink-soft">Mary Oliver</cite>
      </blockquote>
    </aside>
  );
}

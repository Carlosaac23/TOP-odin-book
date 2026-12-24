import { EmptyState } from '@/components/feedback/empty-state';
import { sampleEntries } from '@/lib/sample-data';

import { EntryCard } from './entry-card';

export function EntryList() {
  return (
    <section id='entries' tabIndex={-1} aria-labelledby='entries-title'>
      <div className='flex flex-wrap items-center justify-between gap-3 py-5'>
        <h2 id='entries-title' className='eyebrow'>
          From the community
        </h2>
        <span className='folio text-xs text-ink-soft'>03 sample entries</span>
      </div>
      <p className='mb-6 text-xs leading-relaxed text-ink-soft'>
        A sample edition. Entries, follows, and comments are not connected to the API yet.
      </p>
      {sampleEntries.length ? (
        sampleEntries.map((entry, index) => (
          <EntryCard key={entry.id} entry={entry} number={index + 1} />
        ))
      ) : (
        <EmptyState />
      )}
    </section>
  );
}

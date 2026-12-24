import type { CurrentUser } from '@/lib/api';

import { EntryList } from '@/components/entries/entry-list';
import { CommunityPanel } from '@/components/layout/community-panel';
import { IndexNav } from '@/components/layout/index-nav';
import { Masthead } from '@/components/layout/masthead';
import { PageFrame } from '@/components/layout/page-frame';
import { EntryComposer } from '@/features/entries/entry-composer';

export default function HomePage({ user }: { user: CurrentUser }) {
  return (
    <PageFrame>
      <Masthead user={user} />
      <div className='book-grid gap-y-10 pt-8 md:pt-10'>
        <div className='book-index pr-5'>
          <IndexNav />
        </div>
        <main id='main-content' tabIndex={-1} className='book-entries entry-content'>
          <div className='mb-8'>
            <p className='eyebrow mb-3 text-olive'>A few good words, every day.</p>
            <h1 className='text-4xl font-medium tracking-[-0.05em] md:text-5xl'>The daily page.</h1>
            <p className='mt-3 text-sm leading-relaxed text-ink-soft'>
              Take your time. There’s something worth reading here.
            </p>
          </div>
          <EntryComposer />
          <EntryList />
          <p className='border-y py-6 text-center text-xs text-ink-soft'>
            You’ve reached the end of this sample edition.
          </p>
        </main>
        <CommunityPanel />
      </div>
    </PageFrame>
  );
}

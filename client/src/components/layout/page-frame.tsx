import type { ReactNode } from 'react';

export function PageFrame({ children }: { children: ReactNode }) {
  return (
    <div className='book-frame'>
      <a className='skip-link' href='#main-content'>
        Skip to content
      </a>
      {children}
      <footer className='mt-12 flex flex-wrap items-center justify-between gap-4 border-t py-6 text-xs text-ink-soft'>
        <p>
          Odin Book <span aria-hidden='true'>/</span> A community almanac.
        </p>
        <p>A little more considered. A little more connected.</p>
      </footer>
    </div>
  );
}

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { getApiErrorMessage } from '@/lib/api';

export function QueryError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <div role='alert' className='space-y-3 rounded-lg border p-5'>
      <p className='text-sm text-destructive'>{getApiErrorMessage(error)}</p>
      <Button variant='outline' onClick={retry}>
        Try again
      </Button>
    </div>
  );
}
export function LoadingContent() {
  return (
    <div role='status' className='space-y-5 py-6'>
      <span className='sr-only'>Loading…</span>
      {[0, 1, 2].map(i => (
        <div key={i} className='space-y-3'>
          <Skeleton className='h-10 w-40' />
          <Skeleton className='h-16 w-full' />
        </div>
      ))}
    </div>
  );
}
export function EmptyContent({ children }: { children: React.ReactNode }) {
  return (
    <p className='rounded-lg bg-muted p-6 text-sm leading-relaxed text-muted-foreground'>
      {children}
    </p>
  );
}

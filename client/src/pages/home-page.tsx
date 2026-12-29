import type { CurrentUser } from '@/lib/api';

import { BodyForm } from '@/features/posts/body-form';
import { refreshPosts } from '@/features/posts/post-cache';
import { PostList } from '@/features/posts/post-list';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { createPost } from '@/lib/api';

export default function HomePage({ user }: { user: CurrentUser }) {
  const create = useApiMutation(createPost, refreshPosts, 'Post published.');
  return (
    <>
      <div className='mb-8'>
        <h1 className='text-2xl font-semibold tracking-tight'>Home</h1>
        <p className='mt-2 text-sm text-muted-foreground'>
          A few words from you and the people you follow.
        </p>
      </div>
      <section aria-label='New post' className='mb-3 rounded-xl border p-4 sm:p-5'>
        <BodyForm
          label={`What’s new, ${user.displayName}?`}
          action='Publish'
          pending={create.isPending}
          onSave={create.submit}
        />
      </section>
      <PostList currentUserId={user.id} />
    </>
  );
}

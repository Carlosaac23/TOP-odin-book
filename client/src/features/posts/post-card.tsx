import { Heart, MessageCircle } from 'lucide-react';
import { useId, useState } from 'react';

import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { PersonLink } from '@/features/people/person-link';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { deletePost, likePost, unlikePost, updatePost, type Post } from '@/lib/api';
import { formatFullDate, formatRelativeTime } from '@/lib/formatting';
import { queryClient } from '@/lib/query-client';
import { commentsQueryKey, postListsQueryKey } from '@/lib/query-keys';

import { BodyForm } from './body-form';
import { Comments } from './comments';
import { patchPost, refreshPosts } from './post-cache';

export function PostCard({ post, currentUserId }: { post: Post; currentUserId: number }) {
  const [editing, setEditing] = useState(false);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const commentsId = useId();
  const edit = useApiMutation(
    (body: string) => updatePost(post.id, body),
    async saved => {
      await queryClient.cancelQueries({ queryKey: postListsQueryKey });
      patchPost(post.id, old => ({ ...old, body: saved.body }));
      setEditing(false);
      await refreshPosts();
    },
    'Post updated.'
  );
  const remove = useApiMutation(
    () => deletePost(post.id),
    async () => {
      await queryClient.cancelQueries({ queryKey: postListsQueryKey });
      patchPost(post.id, () => null);
      queryClient.removeQueries({ queryKey: commentsQueryKey(post.id) });
      setConfirm(false);
      await refreshPosts();
    },
    'Post deleted.'
  );
  const like = useApiMutation(
    (wasLiked: boolean) => (wasLiked ? unlikePost(post.id) : likePost(post.id)),
    async (_data, wasLiked) => {
      await queryClient.cancelQueries({ queryKey: postListsQueryKey });
      patchPost(post.id, old => ({
        ...old,
        likedByMe: !wasLiked,
        likes: Math.max(0, old.likes + (wasLiked ? -1 : 1)),
      }));
      await refreshPosts();
    }
  );
  return (
    <article className='border-b py-6'>
      <div className='mb-4 flex items-start justify-between gap-3'>
        <PersonLink user={post.author} />
        <time
          className='pt-1 text-xs text-muted-foreground'
          dateTime={post.createdAt}
          title={formatFullDate(post.createdAt)}
        >
          {formatRelativeTime(post.createdAt)}
        </time>
      </div>
      {editing ? (
        <BodyForm
          label='Edit post'
          action='Save changes'
          initialBody={post.body}
          pending={edit.isPending}
          onSave={edit.submit}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <p className='leading-relaxed whitespace-pre-wrap'>{post.body}</p>
      )}
      <div className='mt-4 flex flex-wrap items-center gap-1'>
        <Button
          variant='ghost'
          aria-label={`${post.likedByMe ? 'Unlike' : 'Like'} post by ${post.author.displayName}`}
          aria-pressed={post.likedByMe}
          disabled={like.isPending}
          onClick={() => void like.submit(post.likedByMe)}
        >
          <Heart
            aria-hidden='true'
            className={post.likedByMe ? 'fill-current text-destructive' : ''}
          />
          {post.likes}
        </Button>
        <Button
          variant='ghost'
          aria-expanded={open}
          aria-controls={commentsId}
          onClick={() => setOpen(value => !value)}
        >
          <MessageCircle aria-hidden='true' />
          {post.comments}
          <span className='sr-only'> comments</span>
        </Button>
        {post.author.id === currentUserId && (
          <div className='ml-auto flex items-center gap-1'>
            <Button
              variant='ghost'
              disabled={editing || remove.isPending}
              onClick={() => setEditing(true)}
            >
              Edit
            </Button>
            <AlertDialog
              open={confirm}
              onOpenChange={value => {
                if (!remove.isPending) setConfirm(value);
              }}
            >
              <AlertDialogTrigger render={<Button variant='ghost' disabled={editing} />}>
                Delete
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this post?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This also removes its comments and likes. This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={remove.isPending}>Keep post</AlertDialogCancel>
                  <AlertDialogAction
                    variant='destructive'
                    disabled={remove.isPending}
                    onClick={() => void remove.submit(undefined)}
                  >
                    {remove.isPending ? 'Deleting…' : 'Delete post'}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </div>
      <div id={commentsId}>{open && <Comments postId={post.id} />}</div>
    </article>
  );
}

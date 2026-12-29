import { db } from '../prisma/db.js';

export function postSummary() {
  return db.orm.public.Post.select('id', 'body', 'createdAt')
    .include('author', author => author.select('id', 'username', 'displayName', 'avatarUrl'))
    .include('comments', comments => comments.count())
    .include('likes', likes => likes.count());
}

async function likedPostIds(userId: number, postIds: number[]): Promise<Set<number>> {
  if (postIds.length === 0) {
    return new Set();
  }

  const likes = await db.orm.public.Like.select('postId')
    .where({ userId })
    .where(like => like.postId.in(postIds))
    .all();

  return new Set(likes.map(like => like.postId));
}

export async function addLikedByMe<T extends { id: number }>(
  userId: number,
  posts: T[]
): Promise<(T & { likedByMe: boolean })[]> {
  const likedIds = await likedPostIds(
    userId,
    posts.map(post => post.id)
  );

  return posts.map(post => ({ ...post, likedByMe: likedIds.has(post.id) }));
}

export async function addLikedByMeToPost<T extends { id: number }>(
  userId: number,
  post: T
): Promise<T & { likedByMe: boolean }> {
  const likedIds = await likedPostIds(userId, [post.id]);

  return { ...post, likedByMe: likedIds.has(post.id) };
}

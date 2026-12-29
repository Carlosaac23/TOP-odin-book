import { apiUrl } from './api-url.ts';

export type FollowStatus = 'PENDING' | 'ACCEPTED';

export interface UserSummary {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface CurrentUser extends UserSummary {
  bio: string | null;
  createdAt: string;
}

export interface UserProfile extends CurrentUser {
  followStatus: FollowStatus | null;
}

export interface Post {
  id: number;
  body: string;
  createdAt: string;
  author: UserSummary;
  comments: number;
  likes: number;
  likedByMe: boolean;
}

export interface Comment {
  id: number;
  postId: number;
  authorId: number;
  body: string;
  createdAt: string;
  author: UserSummary;
}

export interface FollowRequest {
  id: number;
  requesterId: number;
  status: 'PENDING';
  createdAt: string;
  respondedAt: string | null;
  requester: UserSummary;
}

export interface FollowMutationResult {
  id: number;
  requesterId: number;
  recipientId: number;
  status: FollowStatus;
  createdAt: string;
  respondedAt: string | null;
}

export interface PaginationParams {
  limit: number;
  offset: number;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code ?? null;
  }
}

export function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

export function getApiErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
}

interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
}

interface SuccessEnvelope<T> {
  success: true;
  message?: string;
  data?: T;
}

interface ParsedError {
  message: string;
  code?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseErrorPayload(payload: unknown): ParsedError | null {
  if (!isRecord(payload) || payload.success !== false || typeof payload.message !== 'string') {
    return null;
  }

  const error = isRecord(payload.error) ? payload.error : null;
  const code =
    error && typeof error.code === 'string' && error.code.length > 0 ? error.code : undefined;

  return { message: payload.message || 'Request failed.', code };
}

function isSuccessEnvelope(payload: unknown): payload is SuccessEnvelope<unknown> {
  return isRecord(payload) && payload.success === true;
}

function isAbortError(error: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' &&
      error instanceof DOMException &&
      error.name === 'AbortError') ||
    (error instanceof Error && error.name === 'AbortError')
  );
}

function withQuery(path: string, params: PaginationParams): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    search.set(key, String(value));
  }

  return `${path}?${search.toString()}`;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body: requestBody, headers: inputHeaders, ...init } = options;
  const headers = new Headers(inputHeaders);
  let serializedBody: string | undefined;

  headers.set('Accept', 'application/json');

  if (requestBody !== undefined) {
    headers.set('Content-Type', 'application/json');
    serializedBody = JSON.stringify(requestBody);
  }

  let response: Response;

  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers,
      body: serializedBody,
      credentials: 'include',
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }

    throw new ApiError(0, 'Check your connection and try again.', 'NETWORK_ERROR');
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: unknown = null;

  if (text.length > 0) {
    try {
      payload = JSON.parse(text) as unknown;
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const parsedError = parseErrorPayload(payload);

    if (parsedError) {
      throw new ApiError(response.status, parsedError.message, parsedError.code);
    }

    throw new ApiError(response.status, `Request failed (${response.status}).`);
  }

  if (!isSuccessEnvelope(payload)) {
    throw new ApiError(response.status, 'The server returned an unexpected response.');
  }

  return payload.data as T;
}

export async function fetchCurrentUser(signal?: AbortSignal): Promise<CurrentUser | null> {
  try {
    return await apiRequest<CurrentUser>('/api/auth/me', { signal });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export async function logout(): Promise<void> {
  try {
    await apiRequest<void>('/api/auth/logout', { method: 'POST' });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return;
    }

    throw error;
  }
}

export function fetchFeed(pagination: PaginationParams, signal?: AbortSignal): Promise<Post[]> {
  return apiRequest<Post[]>(withQuery('/api/posts', pagination), { signal });
}

export function createPost(body: string): Promise<Post> {
  return apiRequest<Post>('/api/posts', { method: 'POST', body: { body } });
}

export function updatePost(id: number, body: string): Promise<Post> {
  return apiRequest<Post>(`/api/posts/${id}`, { method: 'PUT', body: { body } });
}

export function deletePost(id: number): Promise<void> {
  return apiRequest<void>(`/api/posts/${id}`, { method: 'DELETE' });
}

export function fetchComments(
  postId: number,
  pagination: PaginationParams,
  signal?: AbortSignal
): Promise<Comment[]> {
  return apiRequest<Comment[]>(withQuery(`/api/posts/${postId}/comments`, pagination), { signal });
}

export function createComment(postId: number, body: string): Promise<Comment> {
  return apiRequest<Comment>(`/api/posts/${postId}/comments`, {
    method: 'POST',
    body: { body },
  });
}

export function likePost(id: number): Promise<void> {
  return apiRequest<void>(`/api/posts/${id}/like`, { method: 'POST' });
}

export function unlikePost(id: number): Promise<void> {
  return apiRequest<void>(`/api/posts/${id}/like`, { method: 'DELETE' });
}

export function fetchUsers(
  pagination: PaginationParams,
  signal?: AbortSignal
): Promise<UserProfile[]> {
  return apiRequest<UserProfile[]>(withQuery('/api/users', pagination), { signal });
}

export function fetchUser(id: number, signal?: AbortSignal): Promise<UserProfile> {
  return apiRequest<UserProfile>(`/api/users/${id}`, { signal });
}

export function fetchUserPosts(
  userId: number,
  pagination: PaginationParams,
  signal?: AbortSignal
): Promise<Post[]> {
  return apiRequest<Post[]>(withQuery(`/api/users/${userId}/posts`, pagination), { signal });
}

export function updateCurrentUser(input: {
  displayName: string;
  bio: string;
}): Promise<CurrentUser> {
  return apiRequest<CurrentUser>('/api/users/me', { method: 'PUT', body: input });
}

export function followUser(userId: number): Promise<FollowMutationResult> {
  return apiRequest<FollowMutationResult>(`/api/follow/${userId}`, { method: 'POST' });
}

export function fetchFollowRequests(signal?: AbortSignal): Promise<FollowRequest[]> {
  return apiRequest<FollowRequest[]>('/api/follow', { signal });
}

export function acceptFollowRequest(id: number): Promise<FollowMutationResult> {
  return apiRequest<FollowMutationResult>(`/api/follow/${id}/accept`, { method: 'POST' });
}

export function rejectFollowRequest(id: number): Promise<void> {
  return apiRequest<void>(`/api/follow/${id}/reject`, { method: 'POST' });
}

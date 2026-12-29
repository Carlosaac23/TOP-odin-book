#!/usr/bin/env -S node
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

import type { Contract as End } from '../../snapshots/0469315c1f8fb23abfb3cbfaf70a5c53c44990447dee350bf6f774c765b481c4/contract';
import type { Contract as Start } from '../../snapshots/60a3804e151177dcee79981f9cd541d8f03b056b97a04153f9adea38133bb3a5/contract';

import endContract from '../../snapshots/0469315c1f8fb23abfb3cbfaf70a5c53c44990447dee350bf6f774c765b481c4/contract.json' with { type: 'json' };
import startContract from '../../snapshots/60a3804e151177dcee79981f9cd541d8f03b056b97a04153f9adea38133bb3a5/contract.json' with { type: 'json' };

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropIndex({
        schema: 'public',
        table: 'follows',
        index: 'follows_requesterId_recipientId_key',
      }),
      this.dropIndex({ schema: 'public', table: 'users', index: 'users_githubId_key' }),
      this.dropIndex({ schema: 'public', table: 'users', index: 'users_username_key' }),
      this.alterColumnType({
        schema: 'public',
        table: 'comments',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`("createdAt" AT TIME ZONE 'UTC')`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'follows',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`("createdAt" AT TIME ZONE 'UTC')`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'follows',
        column: 'respondedAt',
        type: 'timestamptz(3)',
        using: sql`("respondedAt" AT TIME ZONE 'UTC')`,
      }),
      this.dropDefault({ schema: 'public', table: 'follows', column: 'status' }),
      this.alterColumnType({
        schema: 'public',
        table: 'follows',
        column: 'status',
        type: 'text',
        using: sql`("status"::text)`,
      }),
      this.dropNativeEnumType({ schema: 'public', typeName: 'FollowStatus' }),
      this.alterColumnType({
        schema: 'public',
        table: 'likes',
        column: 'createdAd',
        type: 'timestamptz(3)',
        using: sql`("createdAd" AT TIME ZONE 'UTC')`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'posts',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`("createdAt" AT TIME ZONE 'UTC')`,
      }),
      this.alterColumnType({
        schema: 'public',
        table: 'users',
        column: 'createdAt',
        type: 'timestamptz(3)',
        using: sql`("createdAt" AT TIME ZONE 'UTC')`,
      }),
      this.setDefault({
        schema: 'public',
        table: 'follows',
        column: col('status', 'text', {
          default: lit('PENDING'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'follows',
        constraint: 'follows_status_check_f0e5c74c',
        expression: sql`"status" IN ('PENDING', 'ACCEPTED')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'follows',
        constraint: 'follows_requesterId_recipientId_key',
        columns: ['requesterId', 'recipientId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_githubId_key',
        columns: ['githubId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'users',
        constraint: 'users_username_key',
        columns: ['username'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'comments',
        index: 'comments_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'comments',
        index: 'comments_postId_idx_a7a72715',
        columns: ['postId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'follows',
        index: 'follows_recipientId_idx_c9527cf8',
        columns: ['recipientId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'follows',
        index: 'follows_requesterId_idx_a5f4af92',
        columns: ['requesterId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'likes',
        index: 'likes_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'posts',
        index: 'posts_authorId_idx_e47547ed',
        columns: ['authorId'],
      }),
      this.renameIndex({
        schema: 'public',
        table: 'comments',
        from: 'comments_postId_createdAt_idx',
        to: 'comments_postId_createdAt_idx_b244c517',
      }),
      this.renameIndex({
        schema: 'public',
        table: 'follows',
        from: 'follows_recipientId_status_idx',
        to: 'follows_recipientId_status_idx_06c03403',
      }),
      this.renameIndex({
        schema: 'public',
        table: 'follows',
        from: 'follows_requesterId_status_idx',
        to: 'follows_requesterId_status_idx_d3ddea37',
      }),
      this.renameIndex({
        schema: 'public',
        table: 'likes',
        from: 'likes_postId_idx',
        to: 'likes_postId_idx_a7a72715',
      }),
      this.renameIndex({
        schema: 'public',
        table: 'posts',
        from: 'posts_authorId_createdAt_idx',
        to: 'posts_authorId_createdAt_idx_854b4c86',
      }),
      this.renameIndex({
        schema: 'public',
        table: 'posts',
        from: 'posts_createdAt_idx',
        to: 'posts_createdAt_idx_9575dbd7',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3891e40a3d863824e44994bfda7f377f30da505267d8de182c5d72ddfe9d9458/contract';
import startContract from '../../snapshots/3891e40a3d863824e44994bfda7f377f30da505267d8de182c5d72ddfe9d9458/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/ce6fe101b5f5d205ef77689e067a1ce9da0314a0d2a92cb693a35f640e56053b/contract';
import endContract from '../../snapshots/ce6fe101b5f5d205ef77689e067a1ce9da0314a0d2a92cb693a35f640e56053b/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Notification',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('link', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('message', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('metadata', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('readAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('unread'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('type', 'text', {
            notNull: true,
            default: lit('system'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Notification_status_check_30a0008b',
            sql`"status" IN ('unread', 'read')`,
          ),
          checkExpression(
            'Notification_type_check_4e0d3682',
            sql`"type" IN ('workspace_invite', 'workspace_accepted', 'paper_added', 'system')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'Paper',
        columns: [
          col('abstract', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('authors', 'text[]', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('contentFts', 'tsvector', {
            codecRef: { codecId: 'sql/raw@1', typeParams: { sql: 'tsvector' } },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('doi', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('embedding', 'vector(1024)', {
            codecRef: { codecId: 'sql/raw@1', typeParams: { sql: 'vector(1024)' } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('pdfUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('publicationYear', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('venue', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'Paper_authors_elem_not_null_2033f92a',
            sql`array_position("authors", NULL) IS NULL`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'StagedCitation',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('paperId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('paperUrl', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('quotedText', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('workspaceId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'UserBookmark',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('paperId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['userId', 'paperId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'WorkspaceInvite',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('expiresAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('invitedById', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('invitedEmail', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('isUsed', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
          col('role', 'text', {
            notNull: true,
            default: lit('viewer'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('pending'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('token', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('workspaceId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'WorkspaceInvite_role_check_38d2119c',
            sql`"role" IN ('viewer', 'researcher', 'owner')`,
          ),
          checkExpression(
            'WorkspaceInvite_status_check_dd593ee5',
            sql`"status" IN ('pending', 'accepted', 'declined', 'expired')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'WorkspacePaper',
        columns: [
          col('addedBy', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('notes', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('paperId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('workspaceId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['workspaceId', 'paperId'])],
      }),
      this.addColumn({
        schema: 'public',
        table: 'Workspace',
        column: col('description', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Workspace',
        column: col('researchDomain', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Workspace',
        column: col('visibility', 'text', {
          notNull: true,
          default: lit('private'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addUnique({
        schema: 'public',
        table: 'Paper',
        constraint: 'Paper_doi_key',
        columns: ['doi'],
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Workspace',
        constraint: 'Workspace_visibility_check_60aa87b1',
        expression: sql`"visibility" IN ('private', 'shared')`,
      }),
      this.addUnique({
        schema: 'public',
        table: 'WorkspaceInvite',
        constraint: 'WorkspaceInvite_token_key',
        columns: ['token'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Notification',
        index: 'Notification_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StagedCitation',
        index: 'StagedCitation_paperId_idx_7a142489',
        columns: ['paperId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StagedCitation',
        index: 'StagedCitation_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'StagedCitation',
        index: 'StagedCitation_workspaceId_idx_ba65f874',
        columns: ['workspaceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBookmark',
        index: 'UserBookmark_paperId_idx_7a142489',
        columns: ['paperId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'UserBookmark',
        index: 'UserBookmark_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkspaceInvite',
        index: 'WorkspaceInvite_invitedById_idx_61689f37',
        columns: ['invitedById'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkspaceInvite',
        index: 'WorkspaceInvite_workspaceId_idx_ba65f874',
        columns: ['workspaceId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkspacePaper',
        index: 'WorkspacePaper_addedBy_idx_2b119622',
        columns: ['addedBy'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkspacePaper',
        index: 'WorkspacePaper_paperId_idx_7a142489',
        columns: ['paperId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'WorkspacePaper',
        index: 'WorkspacePaper_workspaceId_idx_ba65f874',
        columns: ['workspaceId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Notification',
        foreignKey: {
          name: 'Notification_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StagedCitation',
        foreignKey: {
          name: 'StagedCitation_workspaceId_fkey',
          columns: ['workspaceId'],
          references: { schema: 'public', table: 'Workspace', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StagedCitation',
        foreignKey: {
          name: 'StagedCitation_paperId_fkey',
          columns: ['paperId'],
          references: { schema: 'public', table: 'Paper', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'StagedCitation',
        foreignKey: {
          name: 'StagedCitation_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserBookmark',
        foreignKey: {
          name: 'UserBookmark_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'UserBookmark',
        foreignKey: {
          name: 'UserBookmark_paperId_fkey',
          columns: ['paperId'],
          references: { schema: 'public', table: 'Paper', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkspaceInvite',
        foreignKey: {
          name: 'WorkspaceInvite_workspaceId_fkey',
          columns: ['workspaceId'],
          references: { schema: 'public', table: 'Workspace', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkspaceInvite',
        foreignKey: {
          name: 'WorkspaceInvite_invitedById_fkey',
          columns: ['invitedById'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkspacePaper',
        foreignKey: {
          name: 'WorkspacePaper_workspaceId_fkey',
          columns: ['workspaceId'],
          references: { schema: 'public', table: 'Workspace', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkspacePaper',
        foreignKey: {
          name: 'WorkspacePaper_paperId_fkey',
          columns: ['paperId'],
          references: { schema: 'public', table: 'Paper', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'WorkspacePaper',
        foreignKey: {
          name: 'WorkspacePaper_addedBy_fkey',
          columns: ['addedBy'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1587f4ed3c252563f7f60d3a7d58a8363e16680b5bbd9fae97a960827b3c08d2/contract';
import endContract from '../../snapshots/1587f4ed3c252563f7f60d3a7d58a8363e16680b5bbd9fae97a960827b3c08d2/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/ce6fe101b5f5d205ef77689e067a1ce9da0314a0d2a92cb693a35f640e56053b/contract';
import startContract from '../../snapshots/ce6fe101b5f5d205ef77689e067a1ce9da0314a0d2a92cb693a35f640e56053b/contract.json' with { type: 'json' };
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
        table: 'PaperRelevance',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('keyPoints', 'text[]', {
            notNull: true,
            default: lit([]),
            codecRef: { codecId: 'pg/text@1', many: true },
          }),
          col('paperId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('probedSource', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('queryHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('queryText', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('summary', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('usedLlm', 'bool', {
            notNull: true,
            default: lit(false),
            codecRef: { codecId: 'pg/bool@1' },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'PaperRelevance_keyPoints_elem_not_null_fc96e168',
            sql`array_position("keyPoints", NULL) IS NULL`,
          ),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PaperRelevance',
        constraint: 'PaperRelevance_paperId_queryHash_key',
        columns: ['paperId', 'queryHash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PaperRelevance',
        index: 'PaperRelevance_paperId_idx_7a142489',
        columns: ['paperId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PaperRelevance',
        foreignKey: {
          name: 'PaperRelevance_paperId_fkey',
          columns: ['paperId'],
          references: { schema: 'public', table: 'Paper', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

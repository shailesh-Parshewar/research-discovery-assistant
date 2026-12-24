#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/3891e40a3d863824e44994bfda7f377f30da505267d8de182c5d72ddfe9d9458/contract';
import endContract from '../../snapshots/3891e40a3d863824e44994bfda7f377f30da505267d8de182c5d72ddfe9d9458/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/97cf9503ce1cf9fdafd9180e5cd60c32a9df54ee2c4d65e5345ef97f5c2547d7/contract';
import startContract from '../../snapshots/97cf9503ce1cf9fdafd9180e5cd60c32a9df54ee2c4d65e5345ef97f5c2547d7/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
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
        table: 'SearchHistory',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('filtersJson', 'json', { codecRef: { codecId: 'pg/json@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('queryText', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('resultCount', 'int4', {
            notNull: true,
            default: lit(0),
            codecRef: { codecId: 'pg/int4@1' },
          }),
          col('userId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'SearchHistory',
        index: 'SearchHistory_userId_idx_a489d58a',
        columns: ['userId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SearchHistory',
        foreignKey: {
          name: 'SearchHistory_userId_fkey',
          columns: ['userId'],
          references: { schema: 'public', table: 'User', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

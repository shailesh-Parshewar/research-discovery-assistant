#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1587f4ed3c252563f7f60d3a7d58a8363e16680b5bbd9fae97a960827b3c08d2/contract';
import startContract from '../../snapshots/1587f4ed3c252563f7f60d3a7d58a8363e16680b5bbd9fae97a960827b3c08d2/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/41b09a8b5554d7248ffb460f8a9debc2afaf169c52abd77460b8fcc2fcbbc3a0/contract';
import endContract from '../../snapshots/41b09a8b5554d7248ffb460f8a9debc2afaf169c52abd77460b8fcc2fcbbc3a0/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('database', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('paperId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('queryHash', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('queryText', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('searchHistoryId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.addUnique({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        constraint: 'PaperDatabaseQuery_paperId_database_queryHash_key',
        columns: ['paperId', 'database', 'queryHash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        index: 'PaperDatabaseQuery_paperId_idx_7a142489',
        columns: ['paperId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        index: 'PaperDatabaseQuery_queryHash_idx_a0d439a8',
        columns: ['queryHash'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        index: 'PaperDatabaseQuery_searchHistoryId_idx_5367c3c6',
        columns: ['searchHistoryId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        foreignKey: {
          name: 'PaperDatabaseQuery_paperId_fkey',
          columns: ['paperId'],
          references: { schema: 'public', table: 'Paper', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PaperDatabaseQuery',
        foreignKey: {
          name: 'PaperDatabaseQuery_searchHistoryId_fkey',
          columns: ['searchHistoryId'],
          references: { schema: 'public', table: 'SearchHistory', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

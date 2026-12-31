#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/41b09a8b5554d7248ffb460f8a9debc2afaf169c52abd77460b8fcc2fcbbc3a0/contract';
import startContract from '../../snapshots/41b09a8b5554d7248ffb460f8a9debc2afaf169c52abd77460b8fcc2fcbbc3a0/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/bdbf51ebcf250ba462f019d2af093e3873fac480333ee2ec58d93a7c91c4e78e/contract';
import endContract from '../../snapshots/bdbf51ebcf250ba462f019d2af093e3873fac480333ee2ec58d93a7c91c4e78e/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'SearchHistory',
        column: col('workspaceId', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.createIndex({
        schema: 'public',
        table: 'SearchHistory',
        index: 'SearchHistory_workspaceId_idx_ba65f874',
        columns: ['workspaceId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'SearchHistory',
        foreignKey: {
          name: 'SearchHistory_workspaceId_fkey',
          columns: ['workspaceId'],
          references: { schema: 'public', table: 'Workspace', columns: ['id'] },
          onDelete: 'setNull',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);

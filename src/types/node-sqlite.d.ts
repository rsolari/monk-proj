declare module "node:sqlite" {
  type SqlValue = string | number | bigint | null;

  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): StatementSync;
  }

  export class StatementSync {
    all(...params: SqlValue[]): unknown[];
    get(...params: SqlValue[]): unknown | undefined;
    run(...params: SqlValue[]): {
      changes: number;
      lastInsertRowid: number | bigint;
    };
  }
}

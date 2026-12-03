import path from "path";
import { mkdirSync } from "fs";
import type { Pool, PoolConfig } from "pg";
import type { Client, InValue } from "@libsql/client";
import { createClient as createWebClient } from "@libsql/client/web";

const SCHEMA_VERSION = 4;

export type DbParam = InValue | Buffer;

export interface DbClient {
  all<T = Record<string, unknown>>(sql: string, params?: DbParam[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: DbParam[]): Promise<T | undefined>;
  run(sql: string, params?: DbParam[]): Promise<{ changes: number }>;
}

export class DatabaseConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DatabaseConfigError";
  }
}

declare global {
  // eslint-disable-next-line no-var
  var __learnity_pg_pool: Pool | undefined;
  // eslint-disable-next-line no-var
  var __learnity_libsql: Client | undefined;
  // eslint-disable-next-line no-var
  var __learnity_schema_version: number | undefined;
  // eslint-disable-next-line no-var
  var __learnity_schema_promise: Promise<void> | undefined;
}

function getPostgresUrl(): string {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.SUPABASE_DB_URL,
  ];
  for (const val of candidates) {
    const trimmed = val?.trim() || "";
    if (/^postgres(ql)?:\/\//i.test(trimmed)) {
      return trimmed;
    }
  }
  return "";
}

function getLibsqlConfig(): { url: string; authToken?: string } | null {
  const url = (
    process.env.TURSO_DATABASE_URL ||
    process.env.LIBSQL_URL ||
    ""
  ).trim();
  if (!url) return null;
  const authToken = (process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || "").trim();
  return { url, authToken: authToken || undefined };
}

export function isRemoteDatabase(): boolean {
  return Boolean(process.env.VERCEL === "1" || getPostgresUrl() || getLibsqlConfig());
}

/**
 * Converts positional `?` SQL placeholders into PostgreSQL `$1, $2, ...`,
 * skipping `?` inside single-quoted string literals.
 */
export function toPgPlaceholders(sql: string): string {
  let out = "";
  let idx = 1;
  let inSingleQuote = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      out += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        out += sql[i + 1];
        i++;
      } else {
        inSingleQuote = !inSingleQuote;
      }
    } else if (ch === "?" && !inSingleQuote) {
      out += `$${idx++}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function getCreateTablesSql(dialect: "postgres" | "sqlite"): string[] {
  const blobType = dialect === "postgres" ? "BYTEA" : "BLOB";
  return [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Teacher','Student')),
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      section TEXT DEFAULT 'BSIT',
      level TEXT DEFAULT 'College',
      subject TEXT NOT NULL,
      class_code TEXT UNIQUE NOT NULL,
      letter_badge TEXT NOT NULL,
      banner_url TEXT DEFAULT '',
      banner_color TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      enrolled_at TEXT NOT NULL,
      UNIQUE(course_id, student_id)
    )`,
    `CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      course_id TEXT REFERENCES courses(id) ON DELETE CASCADE,
      uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      original_name TEXT NOT NULL,
      stored_path TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      title TEXT NOT NULL,
      file_data ${blobType},
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      class_code TEXT NOT NULL,
      author_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      content TEXT NOT NULL,
      posted_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS announcement_files (
      id TEXT PRIMARY KEY,
      announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      file_url TEXT NOT NULL,
      file_size INTEGER DEFAULT 0,
      file_type TEXT DEFAULT ''
    )`,
    `CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      class_code TEXT NOT NULL,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      content TEXT NOT NULL,
      is_edited INTEGER DEFAULT 0,
      edited_at TEXT,
      created_at TEXT NOT NULL,
      posted_date TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id, created_at)`,
    `CREATE TABLE IF NOT EXISTS assignments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      class_code TEXT NOT NULL,
      teacher_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      points INTEGER DEFAULT 100,
      due_date TEXT,
      due_time TEXT,
      due_at TEXT,
      posted_date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('link','file')),
      url TEXT NOT NULL,
      submitted_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS assignment_grades (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      score INTEGER,
      feedback TEXT DEFAULT '',
      graded_at TEXT NOT NULL,
      UNIQUE(assignment_id, student_id)
    )`,
  ];
}

async function initPgSchema(pool: Pool) {
  const client = await pool.connect();
  try {
    // Transaction-scoped advisory lock works safely across direct connections and PgBouncer/Supabase transaction poolers
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock(84729101)");
    for (const stmt of getCreateTablesSql("postgres")) {
      await client.query(stmt);
    }
    await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT ''");
    await client.query("ALTER TABLE courses ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT ''");
    await client.query("ALTER TABLE courses ADD COLUMN IF NOT EXISTS banner_color TEXT DEFAULT ''");
    await client.query("ALTER TABLE assignments ADD COLUMN IF NOT EXISTS due_at TEXT");
    await client.query("ALTER TABLE materials ADD COLUMN IF NOT EXISTS file_data BYTEA");
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function getPgPool(connectionString: string): Promise<Pool> {
  if (!globalThis.__learnity_pg_pool) {
    const { Pool: PgPool } = await import("pg");
    const isLocal = /localhost|127\.0\.0\.1/i.test(connectionString);
    let sanitizedUrl = connectionString;
    let sslOption: PoolConfig["ssl"] = isLocal
      ? false
      : { rejectUnauthorized: false };

    try {
      const parsed = new URL(connectionString);
      const sslMode = parsed.searchParams.get("sslmode")?.toLowerCase();
      if (isLocal || sslMode === "disable") {
        sslOption = false;
      } else if (sslMode === "verify-full") {
        sslOption = undefined;
      } else if (sslMode) {
        // Strip sslmode=require/prefer/verify-ca so pg-connection-string does not override rejectUnauthorized: false
        parsed.searchParams.delete("sslmode");
        sanitizedUrl = parsed.toString();
      }
    } catch {
      if (connectionString.includes("sslmode=disable")) {
        sslOption = false;
      }
    }

    const config: PoolConfig = {
      connectionString: sanitizedUrl,
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
      ...(sslOption !== undefined ? { ssl: sslOption } : {}),
    };
    const pool = new PgPool(config);
    pool.on("error", (err) => {
      console.error("PostgreSQL pool idle error:", err);
    });
    globalThis.__learnity_pg_pool = pool;
  }

  if (globalThis.__learnity_schema_version !== SCHEMA_VERSION) {
    if (!globalThis.__learnity_schema_promise) {
      globalThis.__learnity_schema_promise = initPgSchema(globalThis.__learnity_pg_pool)
        .then(() => {
          globalThis.__learnity_schema_version = SCHEMA_VERSION;
          globalThis.__learnity_schema_promise = undefined;
        })
        .catch((err) => {
          globalThis.__learnity_schema_promise = undefined;
          throw err;
        });
    }
    await globalThis.__learnity_schema_promise;
  }

  return globalThis.__learnity_pg_pool;
}

function wrapPgPool(pool: Pool): DbClient {
  const normalizeArgs = (params: DbParam[]) =>
    params.map((p) => (p instanceof Uint8Array && !Buffer.isBuffer(p) ? Buffer.from(p) : p));

  return {
    async all<T = Record<string, unknown>>(sql: string, params: DbParam[] = []): Promise<T[]> {
      const res = await pool.query(toPgPlaceholders(sql), normalizeArgs(params));
      return res.rows as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params: DbParam[] = []): Promise<T | undefined> {
      const res = await pool.query(toPgPlaceholders(sql), normalizeArgs(params));
      return res.rows[0] as T | undefined;
    },
    async run(sql: string, params: DbParam[] = []): Promise<{ changes: number }> {
      const res = await pool.query(toPgPlaceholders(sql), normalizeArgs(params));
      return { changes: res.rowCount ?? 0 };
    },
  };
}

async function ensureSqliteColumn(client: Client, table: string, column: string, definition: string) {
  const res = await client.execute(`PRAGMA table_info(${table})`);
  const cols = res.rows.map((r) => String(r.name));
  if (!cols.includes(column)) {
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function initSqliteSchema(client: Client) {
  for (const stmt of getCreateTablesSql("sqlite")) {
    await client.execute(stmt);
  }
  await ensureSqliteColumn(client, "users", "avatar_url", "TEXT DEFAULT ''");
  await ensureSqliteColumn(client, "courses", "banner_url", "TEXT DEFAULT ''");
  await ensureSqliteColumn(client, "courses", "banner_color", "TEXT DEFAULT ''");
  await ensureSqliteColumn(client, "assignments", "due_at", "TEXT");
  await ensureSqliteColumn(client, "materials", "file_data", "BLOB");
}

async function getRawLibsqlClient(): Promise<Client> {
  if (!globalThis.__learnity_libsql) {
    const libsqlCfg = getLibsqlConfig();
    if (libsqlCfg) {
      globalThis.__learnity_libsql = createWebClient({
        url: libsqlCfg.url,
        authToken: libsqlCfg.authToken,
      });
    } else {
      const dataDir = path.join(process.cwd(), "data");
      mkdirSync(dataDir, { recursive: true });
      const dbPath = path.join(dataDir, "learnity.db");
      const { createClient: createLocalClient } = await import("@libsql/client");
      globalThis.__learnity_libsql = createLocalClient({
        url: `file:${dbPath}`,
      });
      await globalThis.__learnity_libsql.execute("PRAGMA journal_mode = WAL");
    }
    await globalThis.__learnity_libsql.execute("PRAGMA foreign_keys = ON");
  }

  if (globalThis.__learnity_schema_version !== SCHEMA_VERSION) {
    if (!globalThis.__learnity_schema_promise) {
      globalThis.__learnity_schema_promise = initSqliteSchema(globalThis.__learnity_libsql)
        .then(() => {
          globalThis.__learnity_schema_version = SCHEMA_VERSION;
          globalThis.__learnity_schema_promise = undefined;
        })
        .catch((err) => {
          globalThis.__learnity_schema_promise = undefined;
          throw err;
        });
    }
    await globalThis.__learnity_schema_promise;
  }

  return globalThis.__learnity_libsql;
}

function wrapLibsqlClient(client: Client): DbClient {
  const normalizeArgs = (params: DbParam[]): InValue[] =>
    params.map((p) => (Buffer.isBuffer(p) ? new Uint8Array(p) : (p as InValue)));

  return {
    async all<T = Record<string, unknown>>(sql: string, params: DbParam[] = []): Promise<T[]> {
      const res = await client.execute({ sql, args: normalizeArgs(params) });
      return res.rows as unknown as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params: DbParam[] = []): Promise<T | undefined> {
      const res = await client.execute({ sql, args: normalizeArgs(params) });
      return res.rows[0] as unknown as T | undefined;
    },
    async run(sql: string, params: DbParam[] = []): Promise<{ changes: number }> {
      const res = await client.execute({ sql, args: normalizeArgs(params) });
      return { changes: res.rowsAffected ?? 0 };
    },
  };
}

export async function getDb(): Promise<DbClient> {
  const pgUrl = getPostgresUrl();
  if (pgUrl) {
    const pool = await getPgPool(pgUrl);
    return wrapPgPool(pool);
  }

  const libsqlCfg = getLibsqlConfig();
  if (libsqlCfg) {
    const client = await getRawLibsqlClient();
    return wrapLibsqlClient(client);
  }

  if (process.env.VERCEL === "1") {
    throw new DatabaseConfigError(
      "Database environment variable missing on Vercel. Add DATABASE_URL (PostgreSQL via Neon or Supabase) in Vercel Project Settings -> Environment Variables."
    );
  }

  const client = await getRawLibsqlClient();
  return wrapLibsqlClient(client);
}

export default getDb;

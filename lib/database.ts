import path from "path";
import { mkdirSync } from "fs";
import type { Client, InValue } from "@libsql/client";
import { createClient as createWebClient } from "@libsql/client/web";

const SCHEMA_VERSION = 3;

export interface DbClient {
  all<T = Record<string, unknown>>(sql: string, params?: InValue[]): Promise<T[]>;
  get<T = Record<string, unknown>>(sql: string, params?: InValue[]): Promise<T | undefined>;
  run(sql: string, params?: InValue[]): Promise<{ changes: number }>;
}

declare global {
  // eslint-disable-next-line no-var
  var __learnity_libsql: Client | undefined;
  // eslint-disable-next-line no-var
  var __learnity_schema_version: number | undefined;
  // eslint-disable-next-line no-var
  var __learnity_schema_promise: Promise<void> | undefined;
}

const CREATE_TABLES_SQL: string[] = [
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
    file_data BLOB,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    class_code TEXT NOT NULL,
    author_id TEXT NOT NULL REFERENCES users(id),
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
    sender_id TEXT NOT NULL REFERENCES users(id),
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
    teacher_id TEXT NOT NULL REFERENCES users(id),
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
    student_id TEXT NOT NULL REFERENCES users(id),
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

async function ensureColumn(client: Client, table: string, column: string, definition: string) {
  const res = await client.execute(`PRAGMA table_info(${table})`);
  const cols = res.rows.map((r) => String(r.name));
  if (!cols.includes(column)) {
    await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

async function initSchema(client: Client) {
  for (const stmt of CREATE_TABLES_SQL) {
    await client.execute(stmt);
  }
  await ensureColumn(client, "users", "avatar_url", "TEXT DEFAULT ''");
  await ensureColumn(client, "courses", "banner_url", "TEXT DEFAULT ''");
  await ensureColumn(client, "courses", "banner_color", "TEXT DEFAULT ''");
  await ensureColumn(client, "assignments", "due_at", "TEXT");
  await ensureColumn(client, "materials", "file_data", "BLOB");
}

async function getRawClient(): Promise<Client> {
  if (!globalThis.__learnity_libsql) {
    const remoteUrl = (process.env.TURSO_DATABASE_URL || process.env.LIBSQL_URL || "").trim();
    const authToken = (process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN || "").trim();

    if (remoteUrl) {
      globalThis.__learnity_libsql = createWebClient({
        url: remoteUrl,
        authToken: authToken || undefined,
      });
    } else {
      if (process.env.VERCEL === "1") {
        throw new Error(
          "Turso database is not configured for Vercel. Please set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel Environment Variables."
        );
      }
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
      globalThis.__learnity_schema_promise = initSchema(globalThis.__learnity_libsql)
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

function wrapClient(client: Client): DbClient {
  return {
    async all<T = Record<string, unknown>>(sql: string, params: InValue[] = []): Promise<T[]> {
      const res = await client.execute({ sql, args: params });
      return res.rows as unknown as T[];
    },
    async get<T = Record<string, unknown>>(sql: string, params: InValue[] = []): Promise<T | undefined> {
      const res = await client.execute({ sql, args: params });
      return res.rows[0] as unknown as T | undefined;
    },
    async run(sql: string, params: InValue[] = []): Promise<{ changes: number }> {
      const res = await client.execute({ sql, args: params });
      return { changes: res.rowsAffected ?? 0 };
    },
  };
}

export async function getDb(): Promise<DbClient> {
  const client = await getRawClient();
  return wrapClient(client);
}

export default getDb;

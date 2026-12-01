import Database from 'better-sqlite3';
import path from 'path';
import { mkdirSync } from 'fs';

const DATA_DIR = path.join(process.cwd(), 'data');
mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'learnity.db');

const SCHEMA_VERSION = 2;

declare global {
  // eslint-disable-next-line no-var
  var __learnity_sqlite: Database.Database | undefined;
  // eslint-disable-next-line no-var
  var __learnity_schema_version: number | undefined;
}

function ensureColumn(db: Database.Database, table: string, column: string, definition: string) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  if (!cols.some((c) => c.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Teacher','Student')),
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS courses (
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
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      enrolled_at TEXT NOT NULL,
      UNIQUE(course_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS materials (
      id TEXT PRIMARY KEY,
      course_id TEXT REFERENCES courses(id) ON DELETE CASCADE,
      uploaded_by TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      original_name TEXT NOT NULL,
      stored_path TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      class_code TEXT NOT NULL,
      author_id TEXT NOT NULL REFERENCES users(id),
      author_name TEXT NOT NULL,
      author_role TEXT NOT NULL,
      content TEXT NOT NULL,
      posted_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcement_files (
      id TEXT PRIMARY KEY,
      announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
      file_name TEXT NOT NULL,
      file_url TEXT NOT NULL,
      file_size INTEGER DEFAULT 0,
      file_type TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS messages (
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
    );
    CREATE INDEX IF NOT EXISTS idx_messages_thread ON messages(thread_id, created_at);

    CREATE TABLE IF NOT EXISTS assignments (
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
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('link','file')),
      url TEXT NOT NULL,
      submitted_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assignment_grades (
      id TEXT PRIMARY KEY,
      assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      score INTEGER,
      feedback TEXT DEFAULT '',
      graded_at TEXT NOT NULL,
      UNIQUE(assignment_id, student_id)
    );
  `);

  // Safe migrations for existing learnity.db files
  ensureColumn(db, 'users', 'avatar_url', "TEXT DEFAULT ''");
  ensureColumn(db, 'courses', 'banner_url', "TEXT DEFAULT ''");
  ensureColumn(db, 'courses', 'banner_color', "TEXT DEFAULT ''");
  ensureColumn(db, 'assignments', 'due_at', 'TEXT');
}

export function getDb(): Database.Database {
  if (!globalThis.__learnity_sqlite) {
    globalThis.__learnity_sqlite = new Database(DB_PATH);
    globalThis.__learnity_sqlite.pragma('journal_mode = WAL');
    globalThis.__learnity_sqlite.pragma('foreign_keys = ON');
  }
  if (globalThis.__learnity_schema_version !== SCHEMA_VERSION) {
    initSchema(globalThis.__learnity_sqlite);
    globalThis.__learnity_schema_version = SCHEMA_VERSION;
  }
  return globalThis.__learnity_sqlite;
}

export default getDb;

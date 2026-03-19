import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";

const DB_PATH = path.join(process.cwd(), "youtube.db");

// Singleton pattern for the SQLite connection
let _db: ReturnType<typeof drizzle> | null = null;
let _sqlite: Database.Database | null = null;

export function getDb() {
  if (!_db) {
    _sqlite = new Database(DB_PATH);
    // Enable WAL mode for better concurrent read performance
    _sqlite.pragma("journal_mode = WAL");
    _sqlite.pragma("foreign_keys = ON");
    _db = drizzle(_sqlite, { schema });
    runMigrations(_sqlite);
  }
  return _db;
}

function runMigrations(sqlite: Database.Database) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS channels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      handle TEXT,
      thumbnail_url TEXT,
      uploads_playlist_id TEXT,
      subscriber_count INTEGER,
      total_views INTEGER,
      video_count INTEGER,
      created_at INTEGER,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      channel_id TEXT NOT NULL REFERENCES channels(id),
      title TEXT NOT NULL,
      published_at INTEGER NOT NULL,
      duration_seconds INTEGER,
      tags TEXT,
      thumbnail_url TEXT,
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS video_snapshots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL REFERENCES videos(id),
      snapshot_date TEXT NOT NULL,
      views INTEGER,
      likes INTEGER,
      comments INTEGER,
      UNIQUE(video_id, snapshot_date)
    );

    CREATE TABLE IF NOT EXISTS video_daily_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      video_id TEXT NOT NULL REFERENCES videos(id),
      channel_id TEXT NOT NULL,
      date TEXT NOT NULL,
      views INTEGER DEFAULT 0,
      watch_time_minutes REAL DEFAULT 0,
      avg_view_duration_seconds REAL,
      avg_view_percentage REAL,
      UNIQUE(video_id, date)
    );

    CREATE TABLE IF NOT EXISTS channel_daily_analytics (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      channel_id TEXT NOT NULL REFERENCES channels(id),
      date TEXT NOT NULL,
      views INTEGER DEFAULT 0,
      watch_time_minutes REAL DEFAULT 0,
      avg_view_duration_seconds REAL,
      avg_view_percentage REAL,
      impressions INTEGER,
      impressions_ctr REAL,
      subscribers_gained INTEGER DEFAULT 0,
      subscribers_lost INTEGER DEFAULT 0,
      UNIQUE(channel_id, date)
    );

    CREATE TABLE IF NOT EXISTS oauth_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      google_account_id TEXT NOT NULL UNIQUE,
      access_token TEXT,
      refresh_token TEXT,
      expires_at INTEGER,
      scopes TEXT,
      updated_at INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_videos_channel ON videos(channel_id);
    CREATE INDEX IF NOT EXISTS idx_video_daily_channel ON video_daily_analytics(channel_id);
    CREATE INDEX IF NOT EXISTS idx_video_daily_date ON video_daily_analytics(date);
    CREATE INDEX IF NOT EXISTS idx_channel_daily_date ON channel_daily_analytics(date);
  `);
}

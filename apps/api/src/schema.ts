import type { Db } from './db.ts'

/**
 * Each entry runs once, in order. Never change one that was deployed: add another.
 * The first is the schema the self-hosted server had after all its migrations, without the tables
 * of its catalog sync (the catalog ships with the app) and with photos as rows instead of files.
 */
const MIGRATIONS: string[] = [
  `
CREATE TABLE users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL UNIQUE,
  password_hash TEXT    NOT NULL,
  token_version INTEGER NOT NULL DEFAULT 1,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
, is_admin INTEGER NOT NULL DEFAULT 0, consent_at DATETIME);
CREATE TABLE user_settings (
  user_id        INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  weight_unit    TEXT    NOT NULL DEFAULT 'lbs',
  calorie_target INTEGER NOT NULL DEFAULT 2000,
  protein_target INTEGER NOT NULL DEFAULT 150,
  carb_target    INTEGER NOT NULL DEFAULT 250,
  fat_target     INTEGER NOT NULL DEFAULT 65,
  timezone       TEXT    NOT NULL DEFAULT 'UTC',
  display_name   TEXT    NOT NULL DEFAULT '',
  hide_weight    INTEGER NOT NULL DEFAULT 0,
  hide_food      INTEGER NOT NULL DEFAULT 0,
  onboarded_at   DATETIME
);
CREATE TABLE exercises (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  name              TEXT NOT NULL,
  muscle_group      TEXT NOT NULL DEFAULT '',
  secondary_muscles TEXT NOT NULL DEFAULT '[]', -- JSON array
  category          TEXT NOT NULL DEFAULT 'strength',
  equipment         TEXT NOT NULL DEFAULT '',
  description       TEXT NOT NULL DEFAULT '',
  image_url         TEXT NOT NULL DEFAULT '',
  video_url         TEXT NOT NULL DEFAULT ''
, slug TEXT, upstream_missing_at DATETIME, owner_user_id INTEGER, custom_uuid TEXT, archived_at DATETIME, merged_into_id INTEGER, created_at DATETIME, photo_id TEXT, instructions TEXT NOT NULL DEFAULT '[]', tracking_type TEXT NOT NULL DEFAULT 'weight_reps');
CREATE TABLE workouts (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL,
  notes      TEXT    NOT NULL DEFAULT '',
  duration   INTEGER NOT NULL DEFAULT 0,
  started_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
, program_id INTEGER, program_day_id INTEGER REFERENCES program_days(id) ON DELETE SET NULL, program_day_dropped INTEGER NOT NULL DEFAULT 0, tz_offset_minutes INTEGER, import_key TEXT, client_id TEXT);
CREATE INDEX idx_workouts_user ON workouts(user_id, started_at DESC);
CREATE TABLE workout_exercises (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_id  INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  order_index INTEGER NOT NULL DEFAULT 0,
  notes       TEXT    NOT NULL DEFAULT ''
, rest_seconds INTEGER NOT NULL DEFAULT 90, superset_group INTEGER);
CREATE TABLE sets (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  workout_exercise_id INTEGER NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
  set_number          INTEGER NOT NULL DEFAULT 1,
  reps                INTEGER NOT NULL DEFAULT 0,
  weight              REAL    NOT NULL DEFAULT 0,
  duration            INTEGER NOT NULL DEFAULT 0,
  distance            REAL    NOT NULL DEFAULT 0,
  rpe                 REAL    NOT NULL DEFAULT 0,
  is_warmup           INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE weight_logs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weight     REAL    NOT NULL,
  notes      TEXT    NOT NULL DEFAULT '',
  logged_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
, logged_on TEXT NOT NULL DEFAULT '', client_id TEXT);
CREATE INDEX idx_weight_logs_user ON weight_logs(user_id, logged_at DESC);
CREATE TABLE food_logs (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT    NOT NULL,
  meal         TEXT    NOT NULL DEFAULT 'snacks',
  calories     REAL    NOT NULL DEFAULT 0,
  protein      REAL    NOT NULL DEFAULT 0,
  carbs        REAL    NOT NULL DEFAULT 0,
  fat          REAL    NOT NULL DEFAULT 0,
  servings     REAL    NOT NULL DEFAULT 1,
  serving_size TEXT    NOT NULL DEFAULT '',
  barcode      TEXT    NOT NULL DEFAULT '',
  logged_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
, fiber REAL NOT NULL DEFAULT 0, image_url TEXT NOT NULL DEFAULT '', logged_on TEXT NOT NULL DEFAULT '', brand TEXT NOT NULL DEFAULT '', serving_quantity REAL NOT NULL DEFAULT 0, serving_unit TEXT NOT NULL DEFAULT '', client_id TEXT);
CREATE INDEX idx_food_logs_user ON food_logs(user_id, logged_at DESC);
CREATE TABLE saved_foods (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT    NOT NULL,
  brand        TEXT    NOT NULL DEFAULT '',
  calories     REAL    NOT NULL DEFAULT 0,
  protein      REAL    NOT NULL DEFAULT 0,
  carbs        REAL    NOT NULL DEFAULT 0,
  fat          REAL    NOT NULL DEFAULT 0,
  fiber        REAL    NOT NULL DEFAULT 0,
  serving_size TEXT    NOT NULL DEFAULT '',
  barcode      TEXT    NOT NULL DEFAULT '',
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
, serving_quantity REAL NOT NULL DEFAULT 0, serving_unit TEXT NOT NULL DEFAULT '');
CREATE INDEX idx_saved_foods_user ON saved_foods(user_id);
CREATE TABLE active_sessions (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  data       TEXT    NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE programs (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       TEXT    NOT NULL,
  notes      TEXT    NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_programs_user ON programs(user_id);
CREATE TABLE program_exercises (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  program_id  INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  order_index INTEGER NOT NULL DEFAULT 0,
  notes       TEXT    NOT NULL DEFAULT ''
, rest_seconds INTEGER NOT NULL DEFAULT 90, superset_group INTEGER, program_day_id INTEGER REFERENCES program_days(id) ON DELETE CASCADE);
CREATE TABLE program_sets (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  program_exercise_id INTEGER NOT NULL REFERENCES program_exercises(id) ON DELETE CASCADE,
  set_number          INTEGER NOT NULL DEFAULT 1,
  target_reps         INTEGER NOT NULL DEFAULT 0,
  target_weight       REAL    NOT NULL DEFAULT 0
, suggested_weight REAL, suggested_reps INTEGER, suggested_is_pr INTEGER NOT NULL DEFAULT 0, target_duration INTEGER NOT NULL DEFAULT 0, target_distance REAL NOT NULL DEFAULT 0);
CREATE TABLE program_days (
		  id          INTEGER PRIMARY KEY AUTOINCREMENT,
		  program_id  INTEGER NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
		  order_index INTEGER NOT NULL DEFAULT 0,
		  is_rest_day INTEGER NOT NULL DEFAULT 0,
		  name        TEXT    NOT NULL DEFAULT ''
		);
CREATE INDEX idx_program_days_program ON program_days(program_id, order_index);
CREATE INDEX idx_program_exercises_day ON program_exercises(program_day_id);
CREATE INDEX idx_workouts_program ON workouts(program_id);
CREATE INDEX idx_workouts_program_day ON workouts(program_day_id);
CREATE INDEX idx_food_logs_user_day ON food_logs(user_id, logged_on);
CREATE INDEX idx_weight_logs_user_day ON weight_logs(user_id, logged_on);
CREATE UNIQUE INDEX idx_exercises_slug ON exercises(slug);
CREATE UNIQUE INDEX idx_saved_foods_unique ON saved_foods(user_id, name, brand);
CREATE UNIQUE INDEX idx_users_email_nocase ON users(email COLLATE NOCASE);
CREATE TABLE exercise_translations (
		  id          INTEGER PRIMARY KEY AUTOINCREMENT,
		  exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
		  locale      TEXT    NOT NULL,
		  name        TEXT    NOT NULL DEFAULT '',
		  description TEXT    NOT NULL DEFAULT '',
		  origin      TEXT    NOT NULL DEFAULT 'human' CHECK (origin IN ('human', 'machine')), instructions TEXT NOT NULL DEFAULT '[]',
		  UNIQUE (exercise_id, locale)
		);
CREATE TABLE refresh_tokens (
		  jti        TEXT    PRIMARY KEY,
		  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		  expires_at INTEGER NOT NULL,
		  created_at INTEGER NOT NULL,
		  used_at    INTEGER,
		  revoked_at INTEGER
		);
CREATE INDEX idx_refresh_tokens_expires ON refresh_tokens(expires_at);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE UNIQUE INDEX idx_exercises_name ON exercises(name) WHERE owner_user_id IS NULL;
CREATE UNIQUE INDEX idx_exercises_owner_name
		ON exercises(owner_user_id, name COLLATE NOCASE) WHERE owner_user_id IS NOT NULL AND archived_at IS NULL;
CREATE UNIQUE INDEX idx_exercises_custom_uuid ON exercises(custom_uuid);
CREATE INDEX idx_exercises_owner ON exercises(owner_user_id);
CREATE TABLE exercise_tracking_overrides (
		  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		  exercise_id   INTEGER NOT NULL REFERENCES exercises(id),
		  tracking_type TEXT    NOT NULL,
		  PRIMARY KEY (user_id, exercise_id)
		);
CREATE UNIQUE INDEX idx_workouts_import_key ON workouts(user_id, import_key) WHERE import_key IS NOT NULL;
CREATE UNIQUE INDEX idx_workouts_client_id ON workouts(user_id, client_id) WHERE client_id IS NOT NULL;
CREATE TABLE deleted_workout_client_ids (
		user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		client_id  TEXT NOT NULL,
		deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (user_id, client_id)
	);
CREATE UNIQUE INDEX idx_food_logs_client_id ON food_logs(user_id, client_id) WHERE client_id IS NOT NULL;
CREATE UNIQUE INDEX idx_weight_logs_client_id ON weight_logs(user_id, client_id) WHERE client_id IS NOT NULL;
CREATE TABLE deleted_log_client_ids (
		user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
		client_id  TEXT NOT NULL,
		deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
		PRIMARY KEY (user_id, client_id)
	);
CREATE INDEX idx_workout_exercises_workout ON workout_exercises(workout_id);
CREATE INDEX idx_workout_exercises_exercise ON workout_exercises(exercise_id);
CREATE INDEX idx_sets_workout_exercise ON sets(workout_exercise_id);
CREATE INDEX idx_program_exercises_program ON program_exercises(program_id);
CREATE INDEX idx_program_sets_exercise ON program_sets(program_exercise_id);
-- A custom exercise's photo, by exercises.photo_id.
CREATE TABLE exercise_photos (
  id         TEXT    PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       TEXT    NOT NULL,
  data       BLOB    NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`,
  `
-- Google's id of the person, who may sign in with it. An account made that way has no password: password_hash is ''.
ALTER TABLE users ADD COLUMN google_sub TEXT;
CREATE UNIQUE INDEX idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;
`,
  `
-- Google is the only way to sign in, and there is nothing only an admin can do.
ALTER TABLE users DROP COLUMN password_hash;
ALTER TABLE users DROP COLUMN consent_at;
ALTER TABLE users DROP COLUMN is_admin;
`,
]

export function migrate(db: Db) {
  db.script('CREATE TABLE IF NOT EXISTS schema_version (version INTEGER NOT NULL)')
  const done = db.get<{ version: number }>('SELECT version FROM schema_version')?.version ?? 0
  if (done >= MIGRATIONS.length) return
  db.tx(() => {
    for (const sql of MIGRATIONS.slice(done)) db.script(sql)
    db.run('DELETE FROM schema_version')
    db.run('INSERT INTO schema_version (version) VALUES (?)', MIGRATIONS.length)
  })
}

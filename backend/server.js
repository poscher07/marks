const cors = require('cors');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const express = require('express');
const { MongoClient } = require('mongodb');
const { Pool } = require('pg');
const { promisify } = require('node:util');

const scrypt = promisify(crypto.scrypt);
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const DATABASE_CONNECT_TIMEOUT_MS = 5000;

function normalizeTeacherId(value) {
  return value.trim().toLowerCase();
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isStudentList(value) {
  return Array.isArray(value) && value.every((student) =>
    isRecord(student)
    && typeof student.name === 'string'
    && typeof student.rollNumber === 'string'
    && student.rollNumber.trim().length > 0
    && Array.isArray(student.tests)
    && student.tests.every((test) =>
      isRecord(test)
      && typeof test.testNumber === 'string'
      && Array.isArray(test.subjects)
      && test.subjects.every((subject) =>
        isRecord(subject)
        && typeof subject.name === 'string'
        && Number.isFinite(subject.conductedMarks)
        && Number.isFinite(subject.obtainedMarks),
      ),
    ),
  );
}

function mergeStudents(existingStudents, incomingStudents) {
  const merged = clone(existingStudents);

  for (const incoming of incomingStudents) {
    const studentIndex = merged.findIndex((student) => student.rollNumber === incoming.rollNumber);
    if (studentIndex === -1) {
      merged.push(clone(incoming));
      continue;
    }

    const current = merged[studentIndex];
    const tests = clone(current.tests);
    for (const incomingTest of incoming.tests) {
      const testIndex = tests.findIndex((test) => test.testNumber === incomingTest.testNumber);
      if (testIndex === -1) {
        tests.push(clone(incomingTest));
      } else {
        tests[testIndex] = clone(incomingTest);
      }
    }
    merged[studentIndex] = { ...current, ...clone(incoming), tests };
  }

  return merged;
}

class JsonFileDatabase {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = { teachers: {} };
    this.writeQueue = Promise.resolve();
  }

  async initialize() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });

    try {
      const stored = JSON.parse(await fs.readFile(this.filePath, 'utf8'));
      if (!isRecord(stored) || !isRecord(stored.teachers)) {
        throw new Error('Database file must contain an object with a teachers map.');
      }
      this.data = { teachers: stored.teachers };
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw new Error(`Could not read GradeScope database at ${this.filePath}.`, { cause: error });
      }
      await this.writeData(this.data);
    }
  }

  async getTeacher(teacherKey) {
    const teacher = this.data.teachers[teacherKey];
    return teacher ? clone(teacher) : null;
  }

  async createTeacher(teacherKey, teacher) {
    return this.mutate(async (data) => {
      if (data.teachers[teacherKey]) return false;
      data.teachers[teacherKey] = clone(teacher);
      return true;
    });
  }

  async updateStudents(teacherKey, students) {
    return this.mutate(async (data) => {
      const teacher = data.teachers[teacherKey];
      if (!teacher) return false;
      teacher.students = clone(students);
      return true;
    });
  }

  async mutate(operation) {
    const result = this.writeQueue.then(async () => {
      const next = clone(this.data);
      const value = await operation(next);
      if (value) {
        await this.writeData(next);
        this.data = next;
      }
      return value;
    });
    this.writeQueue = result.then(() => undefined, () => undefined);
    return result;
  }

  async writeData(data) {
    const temporaryPath = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
    await fs.rename(temporaryPath, this.filePath);
  }

  async close() {}
}

class PostgresDatabase {
  constructor(connectionString) {
    this.pool = new Pool({
      connectionString,
      connectionTimeoutMillis: DATABASE_CONNECT_TIMEOUT_MS,
    });
  }

  async initialize() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS gradescope_teachers (
        teacher_key TEXT PRIMARY KEY,
        teacher_id TEXT NOT NULL,
        password_salt TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        teacher_name TEXT NOT NULL,
        students JSONB NOT NULL DEFAULT '[]'::jsonb
      )
    `);
  }

  async getTeacher(teacherKey) {
    const result = await this.pool.query(
      'SELECT teacher_id, password_salt, password_hash, teacher_name, students FROM gradescope_teachers WHERE teacher_key = $1',
      [teacherKey],
    );
    const row = result.rows[0];
    return row ? {
      teacherId: row.teacher_id,
      passwordSalt: row.password_salt,
      passwordHash: row.password_hash,
      teacherName: row.teacher_name,
      students: row.students,
    } : null;
  }

  async createTeacher(teacherKey, teacher) {
    try {
      await this.pool.query(
        `INSERT INTO gradescope_teachers
          (teacher_key, teacher_id, password_salt, password_hash, teacher_name, students)
         VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
        [
          teacherKey,
          teacher.teacherId,
          teacher.passwordSalt,
          teacher.passwordHash,
          teacher.teacherName,
          JSON.stringify(teacher.students),
        ],
      );
      return true;
    } catch (error) {
      if (error.code === '23505') return false;
      throw error;
    }
  }

  async updateStudents(teacherKey, students) {
    const result = await this.pool.query(
      'UPDATE gradescope_teachers SET students = $2::jsonb WHERE teacher_key = $1',
      [teacherKey, JSON.stringify(students)],
    );
    return result.rowCount > 0;
  }

  async close() {
    await this.pool.end();
  }
}

class MongoDatabase {
  constructor(connectionString) {
    this.connectionString = connectionString;
    this.client = new MongoClient(connectionString, {
      connectTimeoutMS: DATABASE_CONNECT_TIMEOUT_MS,
      serverSelectionTimeoutMS: DATABASE_CONNECT_TIMEOUT_MS,
    });
  }

  async initialize() {
    await this.client.connect();
    const databaseName = process.env.MONGODB_DATABASE
      || decodeURIComponent(new URL(this.connectionString).pathname.slice(1))
      || 'gradescope';
    this.collection = this.client.db(databaseName).collection('teachers');
  }

  async getTeacher(teacherKey) {
    const teacher = await this.collection.findOne({ _id: teacherKey });
    return teacher ? {
      teacherId: teacher.teacherId,
      passwordSalt: teacher.passwordSalt,
      passwordHash: teacher.passwordHash,
      teacherName: teacher.teacherName,
      students: teacher.students,
    } : null;
  }

  async createTeacher(teacherKey, teacher) {
    try {
      await this.collection.insertOne({ _id: teacherKey, ...clone(teacher) });
      return true;
    } catch (error) {
      if (error.code === 11000) return false;
      throw error;
    }
  }

  async updateStudents(teacherKey, students) {
    const result = await this.collection.updateOne(
      { _id: teacherKey },
      { $set: { students: clone(students) } },
    );
    return result.matchedCount > 0;
  }

  async close() {
    await this.client.close();
  }
}

class DatabaseUnavailableError extends Error {
  constructor(cause) {
    super('The GradeScope database is unavailable.', { cause });
    this.name = 'DatabaseUnavailableError';
    this.status = 503;
  }
}

class UnavailableDatabase {
  constructor(cause) {
    this.cause = cause;
  }

  async getTeacher() {
    throw new DatabaseUnavailableError(this.cause);
  }

  async createTeacher() {
    throw new DatabaseUnavailableError(this.cause);
  }

  async updateStudents() {
    throw new DatabaseUnavailableError(this.cause);
  }

  async close() {}
}

function describeInitializationError(error) {
  const name = error instanceof Error ? error.name : 'UnknownError';
  const code = isRecord(error) && typeof error.code === 'string' ? error.code : null;
  return code ? `${name} (${code})` : name;
}

async function initializeJsonFallback(filePath) {
  if (process.env.RENDER) {
    console.warn('Using local JSON storage on Render; its filesystem is ephemeral. Configure DATABASE_URL for durable storage.');
  }

  const database = new JsonFileDatabase(filePath);
  try {
    await database.initialize();
    return database;
  } catch (error) {
    console.error(
      `Could not initialize local JSON storage (${describeInitializationError(error)}); data routes will return 503.`,
    );
    return new UnavailableDatabase(error);
  }
}

async function initializeDatabase() {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const filePath = process.env.GRADESCOPE_DATA_FILE
    || path.join(__dirname, 'data', 'gradescope-db.json');

  if (!databaseUrl) return initializeJsonFallback(filePath);

  let database;
  try {
    if (/^postgres(?:ql)?:\/\//i.test(databaseUrl)) {
      database = new PostgresDatabase(databaseUrl);
    } else if (/^mongodb(?:\+srv)?:\/\//i.test(databaseUrl)) {
      database = new MongoDatabase(databaseUrl);
    } else {
      throw new Error('DATABASE_URL must use a postgres://, postgresql://, mongodb://, or mongodb+srv:// URL.');
    }

    await database.initialize();
    return database;
  } catch (error) {
    console.error(
      `Could not initialize the configured database (${describeInitializationError(error)}); attempting local JSON fallback.`,
    );
    if (database) {
      try {
        await database.close();
      } catch (closeError) {
        console.error(
          `Could not close the failed database client (${describeInitializationError(closeError)}).`,
        );
      }
    }
    return initializeJsonFallback(filePath);
  }
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = await scrypt(password, salt, 64);
  return { passwordSalt: salt, passwordHash: hash.toString('hex') };
}

async function passwordMatches(password, teacher) {
  const actual = await scrypt(password, teacher.passwordSalt, 64);
  const expected = Buffer.from(teacher.passwordHash, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function createSessionToken(teacherKey, secret) {
  const payload = Buffer.from(JSON.stringify({
    sub: teacherKey,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readSessionToken(token, secret) {
  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;

  const expected = crypto.createHmac('sha256', secret).update(payload).digest();
  let supplied;
  try {
    supplied = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;

  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.sub !== 'string' || typeof data.exp !== 'number' || data.exp <= Date.now() / 1000) {
      return null;
    }
    return data.sub;
  } catch {
    return null;
  }
}

function createApp(database, secret = crypto.randomBytes(32).toString('hex')) {
  const app = express();
  app.use(
    cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    }),
  );
  app.get('/', (request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  app.get('/health', (request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  app.use(express.json({ limit: '25mb' }));

  app.post('/api/auth/register', async (request, response) => {
    const { teacherId, password, teacherName } = request.body ?? {};
    if (
      typeof teacherId !== 'string'
      || !teacherId.trim()
      || teacherId.trim().length > 120
      || typeof password !== 'string'
      || password.length === 0
      || password.length > 1024
      || typeof teacherName !== 'string'
      || !teacherName.trim()
      || teacherName.trim().length > 200
    ) {
      return response.status(400).json({ error: 'Teacher ID, password, and teacher name are required.' });
    }

    const normalizedId = normalizeTeacherId(teacherId);
    const passwordData = await hashPassword(password);
    const created = await database.createTeacher(normalizedId, {
      teacherId: teacherId.trim(),
      ...passwordData,
      teacherName: teacherName.trim(),
      students: [],
    });
    if (!created) return response.status(409).json({ error: 'Teacher ID already taken' });
    return response.json({ ok: true });
  });

  app.post('/api/auth/login', async (request, response) => {
    const { teacherId, password } = request.body ?? {};
    if (typeof teacherId !== 'string' || !teacherId.trim() || typeof password !== 'string') {
      return response.status(400).json({ error: 'Teacher ID and password are required.' });
    }

    const normalizedId = normalizeTeacherId(teacherId);
    const teacher = await database.getTeacher(normalizedId);
    if (!teacher) return response.status(404).json({ error: 'Teacher ID not found' });
    if (!(await passwordMatches(password, teacher))) {
      return response.status(401).json({ error: 'Incorrect password' });
    }

    return response.json({
      ok: true,
      profile: { teacherId: teacher.teacherId, teacherName: teacher.teacherName },
      students: teacher.students,
      token: createSessionToken(normalizedId, secret),
    });
  });

  const requireTeacherSession = (request, response, next) => {
    const authorization = request.get('authorization') ?? '';
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    const sessionTeacherKey = match ? readSessionToken(match[1], secret) : null;
    if (!sessionTeacherKey) return response.status(401).json({ error: 'Authentication required' });

    const requestedTeacherKey = normalizeTeacherId(request.params.teacherId);
    if (sessionTeacherKey !== requestedTeacherKey) {
      return response.status(403).json({ error: 'This session cannot access that teacher account.' });
    }
    request.teacherKey = sessionTeacherKey;
    return next();
  };

  app.get('/api/students/:teacherId', requireTeacherSession, async (request, response) => {
    const teacher = await database.getTeacher(request.teacherKey);
    if (!teacher) return response.status(404).json({ error: 'Teacher ID not found' });
    return response.json({ ok: true, students: teacher.students });
  });

  const syncQueues = new Map();
  app.post('/api/students/:teacherId/sync', requireTeacherSession, async (request, response) => {
    const { students } = request.body ?? {};
    if (!isStudentList(students)) {
      return response.status(400).json({ error: 'Students must be a valid array of student records.' });
    }

    const teacherKey = request.teacherKey;
    const previous = syncQueues.get(teacherKey) ?? Promise.resolve();
    const operation = previous.catch(() => undefined).then(async () => {
      const teacher = await database.getTeacher(teacherKey);
      if (!teacher) return null;
      const mergedStudents = mergeStudents(teacher.students, students);
      const updated = await database.updateStudents(teacherKey, mergedStudents);
      return updated ? mergedStudents : null;
    });
    syncQueues.set(teacherKey, operation);

    try {
      const mergedStudents = await operation;
      if (!mergedStudents) return response.status(404).json({ error: 'Teacher ID not found' });
      return response.json({ ok: true, students: mergedStudents });
    } finally {
      if (syncQueues.get(teacherKey) === operation) syncQueues.delete(teacherKey);
    }
  });

  app.use((error, request, response, next) => {
    if (response.headersSent) return next(error);
    const status = Number.isInteger(error.status) && error.status >= 400 ? error.status : 500;
    if (status >= 500) console.error('GradeScope API request failed:', error);
    return response.status(status).json({
      error: error instanceof DatabaseUnavailableError
        ? error.message
        : status >= 500 ? 'Internal server error' : error.message,
    });
  });

  return app;
}

async function startServer() {
  const secret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
  if (!process.env.SESSION_SECRET) {
    console.warn('SESSION_SECRET is unset; cloud sessions will expire when the process restarts.');
  }

  const database = await initializeDatabase();
  const app = createApp(database, secret);
  const PORT = Number(process.env.PORT) || 3000;
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`GradeScope API listening on port ${PORT}`);
  });

  const shutdown = () => {
    server.close(async (error) => {
      if (error) {
        console.error('Could not close the GradeScope API cleanly:', error);
        process.exitCode = 1;
      }
      await database.close();
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
  return server;
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Could not start the GradeScope API:', error);
    process.exitCode = 1;
  });
}

module.exports = {
  createApp,
  initializeDatabase,
  JsonFileDatabase,
  mergeStudents,
};

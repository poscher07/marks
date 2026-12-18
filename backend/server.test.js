const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test } = require('node:test');
const { JsonFileDatabase, createApp, initializeDatabase } = require('./server');

test('registers teachers securely and merges authenticated student syncs', async (context) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'gradescope-api-'));
  const databasePath = path.join(directory, 'gradescope-db.json');
  const database = new JsonFileDatabase(databasePath);
  await database.initialize();

  const server = createApp(database, 'test-session-secret').listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    await fs.rm(directory, { recursive: true, force: true });
  });

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  for (const route of ['/', '/health']) {
    const health = await fetch(`${baseUrl}${route}`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });
  }

  const post = (route, body, token) => fetch(`${baseUrl}${route}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });

  const registration = await post('/api/auth/register', {
    teacherId: '  Teacher.One ',
    password: 'a secret password',
    teacherName: 'Teacher One',
  });
  assert.equal(registration.status, 200);
  assert.deepEqual(await registration.json(), { ok: true });

  const duplicate = await post('/api/auth/register', {
    teacherId: 'teacher.one',
    password: 'another password',
    teacherName: 'Duplicate',
  });
  assert.equal(duplicate.status, 409);

  const missing = await post('/api/auth/login', { teacherId: 'missing', password: 'x' });
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: 'Teacher ID not found' });

  const incorrect = await post('/api/auth/login', {
    teacherId: 'TEACHER.ONE',
    password: 'wrong password',
  });
  assert.equal(incorrect.status, 401);

  const login = await post('/api/auth/login', {
    teacherId: 'teacher.one',
    password: 'a secret password',
  });
  assert.equal(login.status, 200);
  const session = await login.json();
  assert.equal(session.profile.teacherId, 'Teacher.One');
  assert.equal(typeof session.token, 'string');
  assert.deepEqual(session.students, []);

  const unauthorized = await fetch(`${baseUrl}/api/students/teacher.one`);
  assert.equal(unauthorized.status, 401);

  const firstStudent = {
    name: 'Student One',
    rollNumber: '1',
    tests: [{ testNumber: '1', subjects: [{ name: 'Math', conductedMarks: 100, obtainedMarks: 70 }] }],
  };
  const firstSync = await post(
    '/api/students/teacher.one/sync',
    { students: [firstStudent] },
    session.token,
  );
  assert.equal(firstSync.status, 200);

  const secondStudent = {
    name: 'Student Two',
    rollNumber: '2',
    tests: [],
  };
  const updatedFirstStudent = {
    ...firstStudent,
    tests: [
      ...firstStudent.tests,
      { testNumber: '2', subjects: [{ name: 'Science', conductedMarks: 50, obtainedMarks: 45 }] },
    ],
  };
  const secondSync = await post(
    '/api/students/teacher.one/sync',
    { students: [updatedFirstStudent, secondStudent] },
    session.token,
  );
  assert.equal(secondSync.status, 200);
  const synced = await secondSync.json();
  assert.deepEqual(synced.students.map((student) => student.rollNumber), ['1', '2']);
  assert.equal(synced.students[0].tests.length, 2);

  const refreshed = await fetch(`${baseUrl}/api/students/TEACHER.ONE`, {
    headers: { Authorization: `Bearer ${session.token}` },
  });
  assert.equal(refreshed.status, 200);
  assert.deepEqual((await refreshed.json()).students, synced.students);

  const stored = JSON.parse(await fs.readFile(databasePath, 'utf8'));
  assert.deepEqual(Object.keys(stored.teachers), ['teacher.one']);
  assert.equal(stored.teachers['teacher.one'].password, undefined);
  assert.equal(typeof stored.teachers['teacher.one'].passwordHash, 'string');
});

test('uses JSON storage and serves health endpoints when the configured database is unavailable', async (context) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'gradescope-api-fallback-'));
  const databasePath = path.join(directory, 'gradescope-db.json');
  const previousDatabaseUrl = process.env.DATABASE_URL;
  const previousDataFile = process.env.GRADESCOPE_DATA_FILE;
  let database;
  let server;

  process.env.DATABASE_URL = 'postgresql://127.0.0.1:1/gradescope';
  process.env.GRADESCOPE_DATA_FILE = databasePath;
  context.after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
    if (database) await database.close();
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousDataFile === undefined) delete process.env.GRADESCOPE_DATA_FILE;
    else process.env.GRADESCOPE_DATA_FILE = previousDataFile;
    await fs.rm(directory, { recursive: true, force: true });
  });

  database = await initializeDatabase();
  assert.ok(database instanceof JsonFileDatabase);
  server = createApp(database).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const health = await fetch(`${baseUrl}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });
});

test('keeps health available and returns 503 when neither configured nor JSON storage initializes', async (context) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'gradescope-api-unavailable-'));
  const previousDatabaseUrl = process.env.DATABASE_URL;
  const previousDataFile = process.env.GRADESCOPE_DATA_FILE;
  let database;
  let server;

  delete process.env.DATABASE_URL;
  process.env.GRADESCOPE_DATA_FILE = directory;
  context.after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
      });
    }
    if (database) await database.close();
    if (previousDatabaseUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = previousDatabaseUrl;
    if (previousDataFile === undefined) delete process.env.GRADESCOPE_DATA_FILE;
    else process.env.GRADESCOPE_DATA_FILE = previousDataFile;
    await fs.rm(directory, { recursive: true, force: true });
  });

  database = await initializeDatabase();
  server = createApp(database).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const health = await fetch(`${baseUrl}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const login = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teacherId: 'teacher', password: 'password' }),
  });
  assert.equal(login.status, 503);
  assert.deepEqual(await login.json(), { error: 'The GradeScope database is unavailable.' });
});

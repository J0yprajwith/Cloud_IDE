// Run from main-server with: npm test (no database or Docker needed)
process.env.JWT_SECRET = 'test-secret';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const jwt = require('jsonwebtoken');
const Workspace = require('../src/models/Workspace');
const User = require('../src/models/User');

const mount = path.join(__dirname, '..', '..', 'mount');
const MINE = 'test-mine';
const OTHER = 'test-other';
const logs = [];
let server, base;

before(async () => {
  for (const method of ['log', 'info', 'debug', 'warn', 'error']) {
    console[method] = (...args) => logs.push(args.map(String).join(' '));
  }
  Workspace.findOne = async ({ id, user }) => (id === MINE && user === 'me' ? { id, user } : null);
  User.findOne = async () => null;
  for (const id of [MINE, OTHER]) {
    await fs.mkdir(path.join(mount, `runtime-${id}`), { recursive: true });
    await fs.writeFile(path.join(mount, `runtime-${id}`, 'a.txt'), `file of ${id}`);
  }
  server = require('../src/app').listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}/api`;
});

after(async () => {
  server.close();
  for (const id of [MINE, OTHER]) await fs.rm(path.join(mount, `runtime-${id}`), { recursive: true, force: true });
});

const get = (url, user = 'me') =>
  fetch(base + url, { headers: { authorization: `Bearer ${jwt.sign({ id: user }, process.env.JWT_SECRET)}` } });

test('owner can read and list their files', async () => {
  const file = await get(`/workspace/${MINE}/file?name=/a.txt`);
  assert.deepEqual(await file.json(), { content: `file of ${MINE}` });
  assert.equal((await get(`/workspace/${MINE}/files`)).status, 201);
});

test("other people's workspaces are not reachable", async () => {
  for (const route of ['file?name=a.txt', 'files', 'anything']) {
    assert.equal((await get(`/workspace/${OTHER}/${route}`)).status, 404, route);
  }
});

test('a path cannot climb into another workspace', async () => {
  const res = await get(`/workspace/${MINE}/file?name=../runtime-${OTHER}/a.txt`);
  assert.equal(res.status, 403);
});

test('requests without a token are refused', async () => {
  assert.equal((await fetch(`${base}/workspace/${MINE}/files`)).status, 401);
});

test('login does not log the password', async () => {
  const res = await fetch(`${base}/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'a@b.c', password: 'hunter2-secret' }),
  });
  assert.equal(res.status, 401);
  assert.ok(!logs.join('\n').includes('hunter2-secret'));
});

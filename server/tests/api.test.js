const { test, before } = require('node:test');
const assert = require('node:assert/strict');

// The server must already be running (npm run dev in another terminal)
const BASE = process.env.API_URL || 'http://localhost:5000/api';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'test@example.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'test1234';

const stamp = Date.now(); // makes emails unique on every run
let adminToken;
let student1;
let student2;

// Small helper to call the API and return { status, data }
async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    // some responses have no JSON body
  }
  return { status: res.status, data };
}

async function signupStudent(label) {
  const res = await call('POST', '/auth/signup', {
    body: { name: label, email: `${label.toLowerCase()}${stamp}@example.com`, password: 'test1234' },
  });
  assert.equal(res.status, 201, 'signup should return 201');
  return res.data; // { token, user }
}

async function createEvent(seatLimit) {
  const res = await call('POST', '/events', {
    token: adminToken,
    body: {
      title: `Test event ${stamp}`,
      venue: 'Test Hall',
      date: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      seatLimit,
    },
  });
  assert.equal(res.status, 201, 'admin should be able to create an event');
  return (res.data.event || res.data.data)._id;
}

// Finds a student's ticket code for one event through the "my tickets" route
async function getTicketCode(token, eventId) {
  const res = await call('GET', '/registrations/me', { token });
  const list = res.data.registrations || res.data.data || res.data.tickets || [];
  const mine = list.find((r) => (r.event?._id || r.event) === eventId);
  return mine?.ticketCode;
}

before(async () => {
  const login = await call('POST', '/auth/login', {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  assert.equal(login.status, 200, 'admin login failed - check ADMIN_EMAIL and ADMIN_PASSWORD');
  adminToken = login.data.token;
  student1 = await signupStudent('StudentOne');
  student2 = await signupStudent('StudentTwo');
});

test('signup ignores a role sent by the client', async () => {
  const res = await call('POST', '/auth/signup', {
    body: { name: 'Sneaky', email: `sneaky${stamp}@example.com`, password: 'test1234', role: 'admin' },
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.user.role, 'student');
});

test('protected routes reject requests without a token', async () => {
  const res = await call('GET', '/events');
  assert.equal(res.status, 401);
});

test('a student cannot create an event', async () => {
  const res = await call('POST', '/events', {
    token: student1.token,
    body: { title: 'Not allowed', venue: 'Hall', date: new Date(Date.now() + 86400000).toISOString(), seatLimit: 5 },
  });
  assert.equal(res.status, 403);
});

test('registering twice for the same event is rejected', async () => {
  const eventId = await createEvent(5);
  const first = await call('POST', `/events/${eventId}/register`, { token: student1.token });
  assert.equal(first.status, 201);
  const second = await call('POST', `/events/${eventId}/register`, { token: student1.token });
  assert.equal(second.status, 409);
});

test('a full event rejects new registrations', async () => {
  const eventId = await createEvent(1);
  const first = await call('POST', `/events/${eventId}/register`, { token: student1.token });
  assert.equal(first.status, 201);
  const second = await call('POST', `/events/${eventId}/register`, { token: student2.token });
  assert.equal(second.status, 400);
});

test('a ticket can be checked in only once', async () => {
  const eventId = await createEvent(5);
  await call('POST', `/events/${eventId}/register`, { token: student2.token });
  const ticketCode = await getTicketCode(student2.token, eventId);
  assert.ok(ticketCode, 'ticket code should exist');

  const first = await call('POST', '/checkin', { token: adminToken, body: { ticketCode } });
  assert.equal(first.status, 200);
  const second = await call('POST', '/checkin', { token: adminToken, body: { ticketCode } });
  assert.equal(second.status, 409);
});
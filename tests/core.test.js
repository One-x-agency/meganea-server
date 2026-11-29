import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret-for-unit-tests';

const { default: generateToken } = await import('../src/utils/generateToken.js');
const { default: asyncHandler } = await import('../src/utils/asyncHandler.js');
const { errorHandler, notFound } = await import('../src/middleware/errorMiddleware.js');
const { authorize } = await import('../src/middleware/authMiddleware.js');
const { default: User } = await import('../src/models/userModel.js');

function mockRes(statusCode = 200) {
  return {
    statusCode,
    body: undefined,
    status(code) { this.statusCode = code; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('generateToken', () => {
  it('signs the user id with a 30-day expiry', () => {
    const decoded = jwt.verify(generateToken('u123'), process.env.JWT_SECRET);
    assert.equal(decoded.id, 'u123');
    assert.equal(decoded.exp - decoded.iat, 30 * 24 * 60 * 60);
  });
});

describe('asyncHandler', () => {
  it('forwards a rejected promise to next()', async () => {
    const err = new Error('boom');
    let got;
    await asyncHandler(async () => { throw err; })({}, {}, (e) => { got = e; });
    assert.equal(got, err);
  });
});

describe('errorHandler', () => {
  it('turns a 200 into a 500 by default', () => {
    const res = mockRes();
    errorHandler(new Error('oops'), {}, res, () => {});
    assert.equal(res.statusCode, 500);
    assert.equal(res.body.message, 'oops');
  });
  it('maps a bad ObjectId cast to 404', () => {
    const res = mockRes();
    errorHandler(Object.assign(new Error('x'), { name: 'CastError', kind: 'ObjectId' }), {}, res, () => {});
    assert.equal(res.statusCode, 404);
    assert.equal(res.body.message, 'Resource not found');
  });
  it('maps a duplicate key to 400 with the field and value', () => {
    const res = mockRes();
    errorHandler(Object.assign(new Error('dup'), { code: 11000, keyValue: { email: 'a@b.co' } }), {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, /email 'a@b\.co' already exists/);
  });
  it('joins validation messages', () => {
    const res = mockRes();
    const err = Object.assign(new Error('v'), { name: 'ValidationError', errors: { a: { message: 'A bad' }, b: { message: 'B bad' } } });
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.message, 'A bad, B bad');
  });
  it('hides the stack in production', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const res = mockRes(400);
    errorHandler(new Error('x'), {}, res, () => {});
    process.env.NODE_ENV = prev;
    assert.equal(res.body.stack, null);
  });
});

describe('notFound', () => {
  it('sets 404 and passes an error naming the URL', () => {
    const res = mockRes();
    let got;
    notFound({ originalUrl: '/nope' }, res, (e) => { got = e; });
    assert.equal(res.statusCode, 404);
    assert.equal(got.message, 'Not Found - /nope');
  });
});

describe('authorize', () => {
  it('lets allowed roles through and blocks others with 403', () => {
    let called = false;
    authorize('admin')({ user: { role: 'admin' } }, mockRes(), () => { called = true; });
    assert.equal(called, true);
    const res = mockRes();
    assert.throws(() => authorize('admin')({ user: { role: 'labor' } }, res, () => {}), /not authorized/);
    assert.equal(res.statusCode, 403);
  });
});

describe('User model validation', () => {
  it('accepts a complete user and normalises the email', () => {
    const u = new User({ username: ' asha ', email: ' Asha@Mega.AE ', contactNumber: '123', password: 'x', role: 'salesman' });
    assert.equal(u.validateSync(), undefined);
    assert.equal(u.email, 'asha@mega.ae');
    assert.equal(u.username, 'asha');
    assert.equal(u.isActive, true);
  });
  it('rejects missing fields and unknown roles or locations', () => {
    const err = new User({ role: 'ceo', location: 'Paris' }).validateSync();
    for (const f of ['username', 'email', 'contactNumber', 'password', 'role', 'location']) {
      assert.ok(err.errors[f], `expected error on ${f}`);
    }
  });
});

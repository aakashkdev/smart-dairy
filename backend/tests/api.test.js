import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Farmer } from '../src/models/Farmer.js';
import { RateChart } from '../src/models/RateChart.js';
import { Collection } from '../src/models/Collection.js';
import { Ledger } from '../src/models/Ledger.js';
import { Dispatch } from '../src/models/Dispatch.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { getCycleInfo } from '../src/utils/cycleUtils.js';

const TEST_DB_URI = 'mongodb://127.0.0.1:27017/smart_dairy_test';
let app;
let adminToken;

test.before(async () => {
  await connectDB(TEST_DB_URI);
  await Promise.all([
    User.deleteMany({}),
    Farmer.deleteMany({}),
    RateChart.deleteMany({}),
    Collection.deleteMany({}),
    Ledger.deleteMany({}),
    Dispatch.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  const adminHash = await bcrypt.hash('admin123', 10);
  await User.create({
    username: 'ADMIN',
    role: 'admin',
    name: 'Test Owner',
    passwordHash: adminHash,
    isActive: true,
  });

  app = createApp();
  const loginRes = await request(app)
    .post('/api/auth/admin/login')
    .send({ username: 'ADMIN', password: 'admin123' });
  assert.equal(loginRes.status, 200);
  adminToken = loginRes.body.token;
});

test.after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('10-day payment cycle bounds handle 1-10, 11-20, 21-month end including leap years', () => {
  assert.deepEqual(
    { start: getCycleInfo('2026-12-05').startDate, end: getCycleInfo('2026-12-05').endDate },
    { start: '2026-12-01', end: '2026-12-10' }
  );
  assert.deepEqual(
    { start: getCycleInfo('2026-12-15').startDate, end: getCycleInfo('2026-12-15').endDate },
    { start: '2026-12-11', end: '2026-12-20' }
  );
  assert.deepEqual(
    { start: getCycleInfo('2026-12-25').startDate, end: getCycleInfo('2026-12-25').endDate },
    { start: '2026-12-21', end: '2026-12-31' }
  );
  assert.equal(getCycleInfo('2024-02-25').endDate, '2024-02-29');
  assert.equal(getCycleInfo('2025-02-25').endDate, '2025-02-28');
});

test('Protected routes reject unauthenticated access', async () => {
  const res = await request(app).get('/api/farmers');
  assert.equal(res.status, 401);
});

test('Farmer creation, duplicate code prevention, and opening balance ledger entry', async () => {
  const res1 = await request(app)
    .post('/api/farmers')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F101',
      name: 'Ramesh',
      mobile: '9876543210',
      village: 'Rampur',
      openingBalance: 1000,
      openingBalanceDate: '2026-12-01',
      temporaryPin: '1234',
    });
  assert.equal(res1.status, 201);
  assert.equal(res1.body.farmer.currentBalance, 1000);

  const dup = await request(app)
    .post('/api/farmers')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F101',
      name: 'Duplicate',
      mobile: '9876543211',
      village: 'Rampur',
    });
  assert.equal(dup.status, 409);
});

test('Rate chart exact lookup, no guessing on missing slab, and historical rate preservation', async () => {
  const rc1 = await request(app)
    .post('/api/rate-charts')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Chart v1',
      effectiveFrom: '2026-12-01',
      slabs: [
        { fat: 4.2, snf: 8.5, rate: 50 },
        { fat: 6.0, snf: 9.0, rate: 65 },
      ],
    });
  assert.equal(rc1.status, 201);

  const missingLookup = await request(app)
    .get('/api/rate-charts/lookup?date=2026-12-05&fat=4.3&snf=8.5')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(missingLookup.status, 422);

  // Save collection on 2026-12-05 at ₹50/L
  const colRes = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F101',
      date: '2026-12-05',
      session: 'Morning',
      litres: 10,
      fat: 4.2,
      snf: 8.5,
      idempotencyKey: 'key-col-1',
    });
  assert.equal(colRes.status, 201);
  assert.equal(colRes.body.collection.rate, 50);
  assert.equal(colRes.body.collection.amount, 500);

  // Double-click idempotency returns same collection without adding duplicate
  const doubleClick = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F101',
      date: '2026-12-05',
      session: 'Morning',
      litres: 10,
      fat: 4.2,
      snf: 8.5,
      idempotencyKey: 'key-col-1',
    });
  assert.equal(doubleClick.status, 200);
  assert.equal(doubleClick.body.duplicateRequest, true);

  // Same farmer+date+session without confirmDuplicate triggers 409 warning
  const sameSession = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F101',
      date: '2026-12-05',
      session: 'Morning',
      litres: 5,
      fat: 4.2,
      snf: 8.5,
    });
  assert.equal(sameSession.status, 409);
  assert.equal(sameSession.body.code, 'DUPLICATE_SESSION_CONFIRM_REQUIRED');

  // Add newer rate chart effective 2026-12-08
  const rc2 = await request(app)
    .post('/api/rate-charts')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Chart v2',
      effectiveFrom: '2026-12-08',
      slabs: [{ fat: 4.2, snf: 8.5, rate: 55 }],
    });
  assert.equal(rc2.status, 201);

  // Old collection must still have rate 50
  const oldCol = await Collection.findById(colRes.body.collection._id).lean();
  assert.equal(oldCol.rate, 50);
  assert.equal(oldCol.amount, 500);

  // Cancel collection requires reason and creates reversal in ledger
  const cancelRes = await request(app)
    .post(`/api/collections/${colRes.body.collection._id}/cancel`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ reason: 'Wrong fat reading entered' });
  assert.equal(cancelRes.status, 200);

  const ledgerAfterCancel = await request(app)
    .get('/api/payments/ledger/F101')
    .set('Authorization', `Bearer ${adminToken}`);
  // Opening balance 1000 + 500 milk - 500 reversal = 1000
  assert.equal(ledgerAfterCancel.body.currentBalance, 1000);
});

test('Confirmed payment rules (Rs 5k / 10k / 15k advance & auto-adjustment)', async () => {
  await request(app)
    .post('/api/farmers')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F102',
      name: 'Suresh',
      mobile: '9876543212',
      village: 'Sitapur',
      openingBalance: 0,
      temporaryPin: '5678',
    });

  // Add rate ₹100/L for clean ₹10,000 test math
  await request(app)
    .post('/api/rate-charts')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Test 100 Chart',
      effectiveFrom: '2026-12-09',
      slabs: [{ fat: 5.0, snf: 8.5, rate: 100 }],
    });

  // Collect 100 L -> ₹10,000 payable
  const c1 = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F102',
      date: '2026-12-09',
      session: 'Morning',
      litres: 100,
      fat: 5.0,
      snf: 8.5,
    });
  assert.equal(c1.status, 201);
  assert.equal(c1.body.collection.amount, 10000);

  // Pay ₹5,000 -> ₹5,000 remains due
  const p1 = await request(app)
    .post('/api/payments')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ farmerCode: 'F102', date: '2026-12-09', amount: 5000, paymentMode: 'Cash' });
  assert.equal(p1.status, 201);
  assert.equal(p1.body.currentBalance, 5000);

  // Pay ₹5,000 -> ₹0 clear
  const p2 = await request(app)
    .post('/api/payments')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ farmerCode: 'F102', date: '2026-12-09', amount: 5000, paymentMode: 'UPI' });
  assert.equal(p2.status, 201);
  assert.equal(p2.body.currentBalance, 0);

  // Pay ₹5,000 extra (equivalent to ₹15,000 total paid on ₹10,000 payable) -> -₹5,000 advance
  const p3 = await request(app)
    .post('/api/payments')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ farmerCode: 'F102', date: '2026-12-10', amount: 5000, paymentMode: 'Bank' });
  assert.equal(p3.status, 201);
  assert.equal(p3.body.currentBalance, -5000);

  // Next cycle milk worth ₹7,000 -> automatically adjusted against ₹5,000 advance => ₹2,000 payable!
  const c2 = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F102',
      date: '2026-12-11',
      session: 'Morning',
      litres: 70,
      fat: 5.0,
      snf: 8.5,
    });
  assert.equal(c2.status, 201);

  const summaryRes = await request(app)
    .get('/api/payments/farmer-summary?farmerCode=F102&cycleKey=2026-12-C2')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(summaryRes.status, 200);
  assert.equal(summaryRes.body.summary.previousBalance, -5000);
  assert.equal(summaryRes.body.summary.grossPayable, 7000);
  assert.equal(summaryRes.body.summary.netCycleBalance, 2000);
});

test('Farmer login, forced PIN change, strict isolation, and wrong PIN lockout', async () => {
  // Missing PIN rejected
  const noPin = await request(app).post('/api/auth/farmer/login').send({ farmerCode: 'F101' });
  assert.equal(noPin.status, 400);

  // Login F101 with temporary PIN 1234 -> mustChangePin: true
  const loginRes = await request(app)
    .post('/api/auth/farmer/login')
    .send({ farmerCode: 'F101', pin: '1234' });
  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.body.user.mustChangePin, true);
  const f101Token = loginRes.body.token;

  // Blocked from portal until PIN is changed
  const blockedPortal = await request(app)
    .get('/api/portal/dashboard')
    .set('Authorization', `Bearer ${f101Token}`);
  assert.equal(blockedPortal.status, 403);
  assert.equal(blockedPortal.body.code, 'PIN_CHANGE_REQUIRED');

  // Change PIN
  const changePin = await request(app)
    .post('/api/auth/change-pin')
    .set('Authorization', `Bearer ${f101Token}`)
    .send({ currentPin: '1234', newPin: '4321' });
  assert.equal(changePin.status, 200);

  // Now portal works and ONLY returns F101 data
  const portalRes = await request(app)
    .get('/api/portal/dashboard')
    .set('Authorization', `Bearer ${f101Token}`);
  assert.equal(portalRes.status, 200);
  assert.equal(portalRes.body.farmer.farmerCode, 'F101');

  // Farmer cannot access admin routes (even trying to query F102)
  const adminAttempt = await request(app)
    .get('/api/payments/ledger/F102')
    .set('Authorization', `Bearer ${f101Token}`);
  assert.equal(adminAttempt.status, 403);

  // 5 failed attempts lock F102 account
  for (let i = 0; i < 5; i += 1) {
    const bad = await request(app)
      .post('/api/auth/farmer/login')
      .send({ farmerCode: 'F102', pin: '0000' });
    assert.equal(bad.status, 401);
  }
  const locked = await request(app)
    .post('/api/auth/farmer/login')
    .send({ farmerCode: 'F102', pin: '5678' });
  assert.equal(locked.status, 423);
  assert.equal(locked.body.code, 'ACCOUNT_LOCKED');
});

test('Sudha Dairy dispatch flags quantity mismatch vs collected milk', async () => {
  // On 2026-12-11 Morning, 70 L was collected
  const disp = await request(app)
    .post('/api/dispatches')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      date: '2026-12-11',
      session: 'Morning',
      dispatchedLitres: 68.5,
      vehicleNumber: 'BR01SD9999',
    });
  assert.equal(disp.status, 201);
  assert.equal(disp.body.dispatch.collectedLitresSnapshot, 70);
  assert.equal(disp.body.dispatch.differenceLitres, -1.5);
  assert.equal(disp.body.dispatch.status, 'flagged');
});

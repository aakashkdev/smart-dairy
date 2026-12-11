import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import * as XLSX from 'xlsx';

import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import { Farmer } from '../src/models/Farmer.js';
import { RateChart } from '../src/models/RateChart.js';
import { Collection } from '../src/models/Collection.js';
import { Ledger } from '../src/models/Ledger.js';
import { Dispatch } from '../src/models/Dispatch.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { OtpChallenge } from '../src/models/OtpChallenge.js';
import { Counter } from '../src/models/Counter.js';
import { getCycleInfo } from '../src/utils/cycleUtils.js';
import { extractSlabsFromRows, parseRateChartFile } from '../src/utils/rateImportParser.js';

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
    OtpChallenge.deleteMany({}),
    Counter.deleteMany({}),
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

test('Admin self-registration is not allowed', async () => {
  const res = await request(app).post('/api/auth/admin/register').send({
    username: 'HACKER',
    password: 'password123',
  });
  assert.equal(res.status, 404);
});

test('Farmer registration verifies stored mobile, rejects mismatch/missing mobile, enforces OTP expiry & attempt limits, links once, and isolates data', async () => {
  // 1. Create farmer F201 WITHOUT mobile (admin-assisted case)
  const createF201 = await request(app)
    .post('/api/farmers')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F201',
      name: 'Anita Devi',
      mobile: '',
      village: 'Rampur',
    });
  assert.equal(createF201.status, 201);
  assert.equal(createF201.body.farmer.accountStatus, 'no_mobile');

  // Self-registration fails when no mobile is in farmer record
  const noMobileRes = await request(app)
    .post('/api/auth/farmer/register/request-otp')
    .send({ farmerCode: 'F201', mobile: '9988776655' });
  assert.equal(noMobileRes.status, 400);
  assert.equal(noMobileRes.body.code, 'ADMIN_ASSISTANCE_REQUIRED');

  // 2. Admin updates mobile after verification
  const updateMobile = await request(app)
    .put(`/api/farmers/${createF201.body.farmer._id}`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      mobile: '9988776655',
      identityVerified: true,
    });
  assert.equal(updateMobile.status, 200);
  assert.equal(updateMobile.body.farmer.accountStatus, 'unlinked');

  // 3. Mobile mismatch is rejected and never sends OTP
  const mismatch = await request(app)
    .post('/api/auth/farmer/register/request-otp')
    .send({ farmerCode: 'F201', mobile: '9999999999' });
  assert.equal(mismatch.status, 403);
  assert.equal(mismatch.body.code, 'MOBILE_MISMATCH');
  assert.equal(mismatch.body.demoOtp, undefined);

  // 4. Matching mobile sends OTP
  const reqOtp = await request(app)
    .post('/api/auth/farmer/register/request-otp')
    .send({ farmerCode: 'F201', mobile: '9988776655' });
  assert.equal(reqOtp.status, 200);
  assert.ok(reqOtp.body.challengeId);
  assert.ok(reqOtp.body.demoOtp);

  // 5. Expired OTP is rejected
  await OtpChallenge.updateOne(
    { _id: reqOtp.body.challengeId },
    { $set: { expiresAt: new Date(Date.now() - 60000) } }
  );
  const expiredVerify = await request(app)
    .post('/api/auth/farmer/register/verify-otp')
    .send({ challengeId: reqOtp.body.challengeId, otp: reqOtp.body.demoOtp });
  assert.equal(expiredVerify.status, 400);
  assert.equal(expiredVerify.body.code, 'OTP_EXPIRED');

  // Restore expiry and test wrong OTP attempt limit (5 attempts)
  await OtpChallenge.updateOne(
    { _id: reqOtp.body.challengeId },
    { $set: { expiresAt: new Date(Date.now() + 300000), attempts: 0 } }
  );
  for (let i = 0; i < 4; i += 1) {
    const badOtp = await request(app)
      .post('/api/auth/farmer/register/verify-otp')
      .send({ challengeId: reqOtp.body.challengeId, otp: '000000' });
    assert.equal(badOtp.status, 401);
  }
  const lockedOtp = await request(app)
    .post('/api/auth/farmer/register/verify-otp')
    .send({ challengeId: reqOtp.body.challengeId, otp: '000000' });
  assert.equal(lockedOtp.status, 429);
  assert.equal(lockedOtp.body.code, 'OTP_ATTEMPTS_EXCEEDED');

  // Reset attempts to verify with valid OTP
  await OtpChallenge.updateOne(
    { _id: reqOtp.body.challengeId },
    { $set: { attempts: 0 } }
  );
  const validVerify = await request(app)
    .post('/api/auth/farmer/register/verify-otp')
    .send({ challengeId: reqOtp.body.challengeId, otp: reqOtp.body.demoOtp });
  assert.equal(validVerify.status, 200);
  assert.ok(validVerify.body.verificationToken);

  // 6. Complete registration -> creates linked User and returns auth token
  const completeRes = await request(app)
    .post('/api/auth/farmer/register/complete')
    .send({ verificationToken: validVerify.body.verificationToken, pin: '7890' });
  assert.equal(completeRes.status, 201);
  assert.ok(completeRes.body.token);
  assert.equal(completeRes.body.user.farmerCode, 'F201');

  // 7. Linked farmer accesses own dashboard & is isolated from other farmers
  const dashRes = await request(app)
    .get('/api/portal/dashboard')
    .set('Authorization', `Bearer ${completeRes.body.token}`);
  assert.equal(dashRes.status, 200);
  assert.equal(dashRes.body.farmer.farmerCode, 'F201');

  // Duplicate linking attempt is rejected
  const dupLink = await request(app)
    .post('/api/auth/farmer/register/request-otp')
    .send({ farmerCode: 'F201', mobile: '9988776655' });
  assert.equal(dupLink.status, 409);
  assert.equal(dupLink.body.code, 'ACCOUNT_ALREADY_LINKED');

  // 8. Forgot PIN with OTP verification
  const forgotReq = await request(app)
    .post('/api/auth/farmer/forgot-pin/request-otp')
    .send({ farmerCode: 'F201', mobile: '9988776655' });
  assert.equal(forgotReq.status, 200);

  const forgotVerify = await request(app)
    .post('/api/auth/farmer/forgot-pin/verify-otp')
    .send({ challengeId: forgotReq.body.challengeId, otp: forgotReq.body.demoOtp });
  assert.equal(forgotVerify.status, 200);

  const forgotReset = await request(app)
    .post('/api/auth/farmer/forgot-pin/reset')
    .send({ resetToken: forgotVerify.body.resetToken, newPin: '6543' });
  assert.equal(forgotReset.status, 200);

  const loginNewPin = await request(app)
    .post('/api/auth/farmer/login')
    .send({ farmerCode: 'F201', pin: '6543' });
  assert.equal(loginNewPin.status, 200);

  // 9. Hindi Voice Assistant endpoint returns real DB data scoped to logged-in farmer only
  const f201Token = loginNewPin.body.token;
  const unauthVoice = await request(app)
    .post('/api/portal/voice-query')
    .send({ question: 'आज का दूध कितना है?' });
  assert.equal(unauthVoice.status, 401);

  const voiceDues = await request(app)
    .post('/api/portal/voice-query')
    .set('Authorization', `Bearer ${f201Token}`)
    .send({ question: 'बाकी पैसा कितना है?' });
  assert.equal(voiceDues.status, 200);
  assert.equal(voiceDues.body.intent, 'remaining_dues');
  assert.ok(voiceDues.body.answerText.includes('साफ'));

  const voiceToday = await request(app)
    .post('/api/portal/voice-query')
    .set('Authorization', `Bearer ${f201Token}`)
    .send({ question: 'आज का दूध कितना है?' });
  assert.equal(voiceToday.status, 200);
  assert.equal(voiceToday.body.intent, 'today_milk');
  assert.ok(voiceToday.body.answerText.includes('0 लीटर'));
});

test('Milk Quality Anomaly Alert: no alert under 10 entries, excludes cancelled, alerts on >15% drop, saves on confirm, suppresses repeat prompt same day, and Admin Insights security', async () => {
  // Create farmer F301
  const f301Res = await request(app)
    .post('/api/farmers')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F301',
      name: 'Kisan Test',
      mobile: '9111222333',
      village: 'Lohra',
    });
  assert.equal(f301Res.status, 201);
  const f301Id = f301Res.body.farmer._id;

  // Configure rate chart effective 2026-12-01 with slabs for Fat 5.0 and Fat 3.5
  const rcRes = await request(app)
    .post('/api/rate-charts')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Anomaly Test Chart',
      effectiveFrom: '2026-12-10',
      slabs: [
        { fat: 5.0, snf: 8.5, rate: 60 },
        { fat: 3.5, snf: 8.5, rate: 45 },
      ],
    });
  assert.equal(rcRes.status, 201);
  const rcId = rcRes.body.rateChart._id;

  // Insert 5 CANCELLED entries with Fat 9.0 (must be ignored in 30-day average)
  for (let i = 1; i <= 5; i += 1) {
    await Collection.create({
      date: `2026-12-0${i}`,
      session: 'Morning',
      farmer: f301Id,
      farmerCode: 'F301',
      litres: 5,
      fat: 9.0,
      snf: 8.5,
      rate: 60,
      amount: 300,
      rateChartId: rcId,
      cycleKey: '2026-12-C1',
      status: 'cancelled',
      cancelReason: 'Test cancelled',
      slipNumber: `CAN-${i}`,
    });
  }

  // Insert 9 ACTIVE entries with Fat 5.0 (< 10 active entries -> NO alert even on Fat 3.5)
  for (let i = 1; i <= 9; i += 1) {
    await Collection.create({
      date: `2026-12-0${i}`,
      session: 'Evening',
      farmer: f301Id,
      farmerCode: 'F301',
      litres: 5,
      fat: 5.0,
      snf: 8.5,
      rate: 60,
      amount: 300,
      rateChartId: rcId,
      cycleKey: '2026-12-C1',
      status: 'active',
      slipNumber: `ACT-${i}`,
    });
  }

  // 10th entry with Fat 3.5 (history has only 9 active entries -> NO alert yet)
  const entry10 = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F301',
      date: '2026-12-10',
      session: 'Morning',
      litres: 5,
      fat: 3.5,
      snf: 8.5,
    });
  assert.equal(entry10.status, 201);
  assert.equal(entry10.body.collection.anomalyAlert.hasAlert, false);

  // Now there are 10 active entries (avg Fat ~4.85). Adding Fat 3.5 on 2026-12-12 (>15% drop) MUST trigger 409 warning!
  const alertRes = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F301',
      date: '2026-12-12',
      session: 'Morning',
      litres: 6,
      fat: 3.5,
      snf: 8.5,
    });
  assert.equal(alertRes.status, 409);
  assert.equal(alertRes.body.code, 'QUALITY_ANOMALY_CONFIRM_REQUIRED');
  assert.ok(!alertRes.body.message.toLowerCase().includes('milawat'));

  // Operator confirms ("Theek hai, save karo") -> saves with anomalyAlert recorded
  const savedAnomaly = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F301',
      date: '2026-12-12',
      session: 'Morning',
      litres: 6,
      fat: 3.5,
      snf: 8.5,
      confirmAnomaly: true,
    });
  assert.equal(savedAnomaly.status, 201);
  assert.equal(savedAnomaly.body.collection.anomalyAlert.hasAlert, true);

  // Evening entry on same day for same farmer -> suppresses repeat prompt (201 directly)
  const repeatSameDay = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F301',
      date: '2026-12-12',
      session: 'Evening',
      litres: 4,
      fat: 3.5,
      snf: 8.5,
    });
  assert.equal(repeatSameDay.status, 201);
  assert.equal(repeatSameDay.body.collection.anomalyAlert.hasAlert, true);

  // Admin Dashboard Insights returns all 5 sections with integer paise
  const dashInsights = await request(app)
    .get('/api/reports/dashboard?date=2026-12-12')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(dashInsights.status, 200);
  assert.ok(dashInsights.body.insights);
  assert.equal(dashInsights.body.insights.anomalyAlerts.count, 2);
  assert.equal(dashInsights.body.insights.milkVs7DayAvg.hasEnoughData, true);
  assert.ok(Array.isArray(dashInsights.body.insights.absentFarmers.farmers));
  assert.ok(Number.isInteger(dashInsights.body.insights.topDueFarmers.totalPendingPaise));

  // Farmer role cannot access Admin Dashboard Insights
  const f101Login = await request(app)
    .post('/api/auth/farmer/login')
    .send({ farmerCode: 'F101', pin: '4321' });
  const farmerBlocked = await request(app)
    .get('/api/reports/dashboard?date=2026-12-12')
    .set('Authorization', `Bearer ${f101Login.body.token}`);
  assert.equal(farmerBlocked.status, 403);
});

test('Automatic Rate Chart Import (Excel, PDF, Image, invalid data), scheduled effective date, historical protection, and authorization', async () => {
  // 1. Excel (.xlsx) upload & preview (Row Table format)
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([
    ['Fat', 'SNF', 'Rate'],
    [4.2, 8.5, 58.5],
    [5.0, 8.5, 65.0],
    [6.0, 9.0, 72.0],
  ]);
  XLSX.utils.book_append_sheet(wb, ws, 'Rates');
  const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  const excelPreview = await request(app)
    .post('/api/rate-charts/import/preview')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', xlsxBuf, 'sudha-rates.xlsx');
  assert.equal(excelPreview.status, 200);
  assert.equal(excelPreview.body.slabs.length, 3);
  assert.equal(excelPreview.body.errors.length, 0);
  assert.equal(excelPreview.body.extractionMethod, 'xlsx-parser');

  // 2. PDF upload & preview (valid minimal PDF with text stream)
  const pdfText = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj
4 0 obj << /Length 95 >> stream
BT /F1 12 Tf 20 150 Td (Fat SNF Rate) Tj 0 -20 Td (4.2 8.5 59.0) Tj 0 -20 Td (5.0 8.5 66.0) Tj ET
endstream endobj
5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000241 00000 n 
0000000386 00000 n 
trailer << /Size 6 /Root 1 0 R >>
startxref
454
%%EOF`;
  const pdfPreview = await request(app)
    .post('/api/rate-charts/import/preview')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', Buffer.from(pdfText, 'utf8'), 'sudha-chart.pdf');
  assert.equal(pdfPreview.status, 200);
  assert.equal(pdfPreview.body.extractionMethod, 'pdf-text-extract');
  assert.equal(pdfPreview.body.slabs.length, 2);

  // 3. Image (.png) OCR upload & preview (1x1 transparent PNG triggers tesseract-ocr cleanly and returns uncertain: true)
  const minimalPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const imgPreview = await request(app)
    .post('/api/rate-charts/import/preview')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', minimalPng, 'printed-chart.png');
  assert.equal(imgPreview.status, 200);
  assert.equal(imgPreview.body.extractionMethod, 'tesseract-ocr');
  assert.equal(imgPreview.body.uncertain, true);

  // 4. Invalid/incomplete CSV data & unsupported extension handling
  const badCsv = Buffer.from('Fat,SNF,Rate\n0.2,8.5,50\n4.2,8.5,-10\n4.5,8.5,52', 'utf8');
  const badPreview = await request(app)
    .post('/api/rate-charts/import/preview')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', badCsv, 'bad.csv');
  assert.equal(badPreview.status, 200);
  assert.equal(badPreview.body.slabs.length, 1);
  assert.equal(badPreview.body.errors.length, 2);
  assert.equal(badPreview.body.uncertain, true);

  const badExt = await request(app)
    .post('/api/rate-charts/import/preview')
    .set('Authorization', `Bearer ${adminToken}`)
    .attach('file', Buffer.from('hello'), 'notes.txt');
  assert.equal(badExt.status, 400);

  // Also test 2D Matrix extraction helper directly
  const matrixExtract = extractSlabsFromRows([
    ['Fat \\ SNF', '8.5', '9.0'],
    ['4.0', '42', '46'],
    ['6.0', '55', '60'],
  ]);
  assert.equal(matrixExtract.layout, 'matrix');
  assert.equal(matrixExtract.slabs.length, 4);

  // 5. Snapshot an existing farmer's collection & ledger before approving future rate chart
  const beforeF102 = await request(app)
    .get('/api/payments/ledger/F102')
    .set('Authorization', `Bearer ${adminToken}`);
  const balanceBeforeImport = beforeF102.body.currentBalance;

  // Approve & schedule new chart for future date 2026-12-25
  const approveRes = await request(app)
    .post('/api/rate-charts/import/approve')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Sudha Jan/Late Dec Scheduled',
      effectiveFrom: '2026-12-25',
      effectiveTime: '06:00',
      source: 'xlsx',
      sourceFileName: 'sudha-rates.xlsx',
      slabs: excelPreview.body.slabs,
    });
  assert.equal(approveRes.status, 201);
  assert.equal(approveRes.body.rateChart.status, 'approved');
  assert.ok(approveRes.body.rateChart.approvedAt);

  // 6. Verify rate activates ONLY on 2026-12-25 (2026-12-15 still uses Anomaly Test Chart rate 60 for Fat 5.0/8.5)
  const lookupBefore = await request(app)
    .get('/api/rate-charts/lookup?date=2026-12-15&fat=5.0&snf=8.5')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(lookupBefore.status, 200);
  assert.equal(lookupBefore.body.rate, 60);

  const lookupOnEffective = await request(app)
    .get('/api/rate-charts/lookup?date=2026-12-25&fat=5.0&snf=8.5')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(lookupOnEffective.status, 200);
  assert.equal(lookupOnEffective.body.rate, 65);

  // 7 & 8. Existing farmer ledger & old milk collection rates remain completely unchanged
  const afterF102 = await request(app)
    .get('/api/payments/ledger/F102')
    .set('Authorization', `Bearer ${adminToken}`);
  assert.equal(afterF102.body.currentBalance, balanceBeforeImport);

  // 9. Unauthorized users (farmer) cannot preview or approve rate charts
  const f101Login = await request(app)
    .post('/api/auth/farmer/login')
    .send({ farmerCode: 'F101', pin: '4321' });
  const farmerPreview = await request(app)
    .post('/api/rate-charts/import/preview')
    .set('Authorization', `Bearer ${f101Login.body.token}`)
    .attach('file', xlsxBuf, 'sudha-rates.xlsx');
  assert.equal(farmerPreview.status, 403);

  const farmerApprove = await request(app)
    .post('/api/rate-charts/import/approve')
    .set('Authorization', `Bearer ${f101Login.body.token}`)
    .send({ name: 'Hack', effectiveFrom: '2026-12-01', slabs: [{ fat: 4.0, snf: 8.5, rate: 99 }] });
  assert.equal(farmerApprove.status, 403);
});

test('Milk Collection: sequential SD-YYYYMMDD-0001 receipt, integer paise, config range validation, and unauthorized role rejection', async () => {
  // 1. Sequential receipt number & integer paise
  const c1 = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F101',
      date: '2026-12-26',
      session: 'Morning',
      litres: 5.5,
      fat: 5.0,
      snf: 8.5,
      machineAmount: 357.5,
    });
  assert.equal(c1.status, 201);
  assert.match(c1.body.collection.slipNumber, /^SD-20261226-0001$/);
  assert.equal(c1.body.collection.ratePaise, 6500);
  assert.equal(c1.body.collection.amountPaise, 35750);
  assert.equal(c1.body.collection.amount, 357.5);
  assert.equal(c1.body.collection.rateChartVersion, 'Sudha Jan/Late Dec Scheduled');

  const c2 = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      farmerCode: 'F102',
      date: '2026-12-26',
      session: 'Morning',
      litres: 2,
      fat: 5.0,
      snf: 8.5,
    });
  assert.equal(c2.status, 201);
  assert.match(c2.body.collection.slipNumber, /^SD-20261226-0002$/);

  // 2. Invalid litres, Fat, SNF rejected by config ranges
  const badLitres = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ farmerCode: 'F101', date: '2026-12-26', session: 'Evening', litres: 600, fat: 5.0, snf: 8.5 });
  assert.equal(badLitres.status, 400);

  const badFat = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ farmerCode: 'F101', date: '2026-12-26', session: 'Evening', litres: 5, fat: 16.5, snf: 8.5 });
  assert.equal(badFat.status, 400);

  const badSnf = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ farmerCode: 'F101', date: '2026-12-26', session: 'Evening', litres: 5, fat: 5.0, snf: 3.0 });
  assert.equal(badSnf.status, 400);

  // 3. Unauthorized farmer user cannot create or cancel milk collection
  const f101Login = await request(app)
    .post('/api/auth/farmer/login')
    .send({ farmerCode: 'F101', pin: '4321' });
  const unauthCreate = await request(app)
    .post('/api/collections')
    .set('Authorization', `Bearer ${f101Login.body.token}`)
    .send({ farmerCode: 'F101', date: '2026-12-26', session: 'Evening', litres: 5, fat: 5.0, snf: 8.5 });
  assert.equal(unauthCreate.status, 403);

  const unauthCancel = await request(app)
    .post(`/api/collections/${c1.body.collection._id}/cancel`)
    .set('Authorization', `Bearer ${f101Login.body.token}`)
    .send({ reason: 'Unauthorized attempt' });
  assert.equal(unauthCancel.status, 403);
});

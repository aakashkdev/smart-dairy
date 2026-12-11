import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/User.js';
import { Farmer } from '../models/Farmer.js';
import { RateChart } from '../models/RateChart.js';
import { Collection } from '../models/Collection.js';
import { Ledger } from '../models/Ledger.js';
import { Dispatch } from '../models/Dispatch.js';
import { AuditLog } from '../models/AuditLog.js';
import { OtpChallenge } from '../models/OtpChallenge.js';
import { getTodayDateStr, getCycleInfo } from '../utils/cycleUtils.js';
import { round1, round2, lookupRateFromChart, calculateMilkAmount } from '../utils/rateUtils.js';

function dateMinusDays(baseDateStr, days) {
  const dt = new Date(`${baseDateStr}T00:00:00`);
  dt.setDate(dt.getDate() - days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

export function buildDefaultRateSlabs() {
  const slabs = [];
  // Calibrated so Fat 4.2, SNF 8.5 => ₹50.00/L; higher Fat/SNF pays higher
  for (let f = 30; f <= 80; f += 1) {
    for (let s = 75; s <= 95; s += 1) {
      const fat = round1(f / 10);
      const snf = round1(s / 10);
      const rate = round2(50 + (fat - 4.2) * 7.5 + (snf - 8.5) * 3.5);
      slabs.push({ fat, snf, rate: Math.max(25, rate) });
    }
  }
  return slabs;
}

export async function runSeed({ forceReset = true } = {}) {
  await connectDB();

  if (forceReset) {
    await Promise.all([
      User.deleteMany({}),
      Farmer.deleteMany({}),
      RateChart.deleteMany({}),
      Collection.deleteMany({}),
      Ledger.deleteMany({}),
      Dispatch.deleteMany({}),
      AuditLog.deleteMany({}),
      OtpChallenge.deleteMany({}),
    ]);
  }

  const today = getTodayDateStr();
  const adminHash = await bcrypt.hash('admin123', 10);
  const pinHash = await bcrypt.hash('1234', 10);

  const admin = await User.create({
    username: 'ADMIN',
    role: 'admin',
    name: 'Dairy Owner (Admin)',
    passwordHash: adminHash,
    mustChangePin: false,
    isActive: true,
  });

  const rateChart = await RateChart.create({
    name: 'Standard Mixed Milk Rate Chart (2026)',
    effectiveFrom: '2026-01-01',
    slabs: buildDefaultRateSlabs(),
    notes: 'Unified Fat + SNF chart. Higher Fat (buffalo) naturally earns higher rate.',
    createdBy: admin._id,
  });

  const farmerSpecs = [
    {
      farmerCode: 'F012',
      name: 'Ramesh Kumar',
      mobile: '9876543210',
      village: 'Rampur',
      openingBalance: 0,
      mustChangePin: false,
      joinedOn: dateMinusDays(today, 90),
    },
    {
      farmerCode: 'F001',
      name: 'Suresh Patel',
      mobile: '9876500001',
      village: 'Rampur',
      openingBalance: 1200,
      openingBalanceRemark: 'Previous register balance due',
      mustChangePin: false,
      joinedOn: dateMinusDays(today, 120),
    },
    {
      farmerCode: 'F002',
      name: 'Mohan Singh',
      mobile: '9876500002',
      village: 'Sitapur',
      openingBalance: -500,
      openingBalanceRemark: 'Previous advance given',
      mustChangePin: true, // Demonstrates forced PIN change on first login
      joinedOn: dateMinusDays(today, 60),
    },
    {
      farmerCode: 'F003',
      name: 'Geeta Devi',
      mobile: '9876500003',
      village: 'Rampur',
      openingBalance: 0,
      mustChangePin: false,
      joinedOn: dateMinusDays(today, 45),
    },
    {
      farmerCode: 'F004',
      name: 'Mahesh Yadav',
      mobile: '9876500004',
      village: 'Kishanpur',
      openingBalance: 0,
      mustChangePin: false,
      joinedOn: dateMinusDays(today, 30),
    },
    {
      farmerCode: 'F005',
      name: 'Anita Kumari',
      mobile: '9876500005',
      village: 'Rampur',
      openingBalance: 450,
      openingBalanceRemark: 'Opening milk due',
      skipLogin: true, // Ready to test Farmer Self-Registration + OTP linking
      joinedOn: dateMinusDays(today, 20),
    },
    {
      farmerCode: 'F006',
      name: 'Bhola Prasad',
      mobile: '',
      village: 'Sitapur',
      openingBalance: 0,
      skipLogin: true, // Ready to test Admin-assisted mobile registration
      joinedOn: dateMinusDays(today, 10),
    },
  ];

  const farmersByCode = new Map();
  for (const spec of farmerSpecs) {
    const farmer = await Farmer.create({
      farmerCode: spec.farmerCode,
      name: spec.name,
      mobile: spec.mobile,
      mobileVerifiedByAdmin: Boolean(spec.mobile),
      village: spec.village,
      isActive: true,
      openingBalance: spec.openingBalance,
      openingBalanceDate: spec.openingBalance !== 0 ? dateMinusDays(today, 15) : '',
      openingBalanceRemark: spec.openingBalanceRemark || '',
      joinedOn: spec.joinedOn,
    });
    farmersByCode.set(spec.farmerCode, farmer);

    if (!spec.skipLogin) {
      await User.create({
        username: farmer.farmerCode,
        role: 'farmer',
        name: farmer.name,
        farmerId: farmer._id,
        farmerCode: farmer.farmerCode,
        passwordHash: pinHash,
        mustChangePin: spec.mustChangePin,
        isActive: true,
      });
    }

    if (spec.openingBalance !== 0) {
      const openDate = dateMinusDays(today, 15);
      await Ledger.create({
        farmer: farmer._id,
        farmerCode: farmer.farmerCode,
        date: openDate,
        type: 'opening_balance',
        amount: spec.openingBalance,
        remarks: spec.openingBalanceRemark,
        cycleKey: getCycleInfo(openDate).cycleKey,
        referenceModel: 'Farmer',
        referenceId: farmer._id,
        createdBy: admin._id,
      });
    }
  }

  // Create 5 days of realistic Morning & Evening milk entries up to today
  const sampleDays = [4, 3, 2, 1, 0];
  const entriesTemplate = [
    { code: 'F012', session: 'Morning', litres: 7.0, fat: 4.2, snf: 8.5 },
    { code: 'F012', session: 'Evening', litres: 5.5, fat: 4.0, snf: 8.4 },
    { code: 'F001', session: 'Morning', litres: 9.5, fat: 6.4, snf: 8.9 },
    { code: 'F001', session: 'Evening', litres: 8.0, fat: 6.2, snf: 8.8 },
    { code: 'F002', session: 'Morning', litres: 6.0, fat: 4.5, snf: 8.5 },
    { code: 'F003', session: 'Morning', litres: 5.0, fat: 5.8, snf: 8.7 },
    { code: 'F004', session: 'Evening', litres: 6.5, fat: 4.1, snf: 8.3 },
  ];

  let slipSeq = 1001;
  for (const daysAgo of sampleDays) {
    const dStr = dateMinusDays(today, daysAgo);
    const cycle = getCycleInfo(dStr);

    let morningCollected = 0;
    let eveningCollected = 0;

    for (const tpl of entriesTemplate) {
      // On today, only seed Morning entries for F001/F012/F002 so user can also test adding Evening entries!
      if (daysAgo === 0 && tpl.session === 'Evening') continue;

      const farmer = farmersByCode.get(tpl.code);
      const rate = lookupRateFromChart(rateChart, tpl.fat, tpl.snf);
      const amount = calculateMilkAmount(tpl.litres, rate);

      const col = await Collection.create({
        date: dStr,
        entryTime: new Date(`${dStr}T${tpl.session === 'Morning' ? '07:30:00' : '18:30:00'}`),
        session: tpl.session,
        farmer: farmer._id,
        farmerCode: farmer.farmerCode,
        litres: tpl.litres,
        fat: tpl.fat,
        snf: tpl.snf,
        rate,
        amount,
        rateChartId: rateChart._id,
        cycleKey: cycle.cycleKey,
        status: 'active',
        slipNumber: `SD-${dStr.replace(/-/g, '')}-${slipSeq++}`,
        createdBy: admin._id,
      });

      await Ledger.create({
        farmer: farmer._id,
        farmerCode: farmer.farmerCode,
        date: dStr,
        entryTime: col.entryTime,
        type: 'milk_credit',
        amount,
        remarks: `${tpl.session} Milk: ${tpl.litres} Ltr @ ₹${rate}/L (Fat ${tpl.fat}%, SNF ${tpl.snf}%)`,
        cycleKey: cycle.cycleKey,
        referenceModel: 'Collection',
        referenceId: col._id,
        createdBy: admin._id,
      });

      if (tpl.session === 'Morning') morningCollected += tpl.litres;
      else eveningCollected += tpl.litres;
    }

    if (morningCollected > 0) {
      await Dispatch.create({
        date: dStr,
        session: 'Morning',
        dispatchTime: new Date(`${dStr}T09:15:00`),
        dispatchedLitres: round2(morningCollected),
        receivedLitres: daysAgo === 0 ? null : round2(morningCollected),
        collectedLitresSnapshot: round2(morningCollected),
        differenceLitres: 0,
        status: 'matched',
        vehicleNumber: 'BR01SD4521',
        tankerDetails: 'Sudha Milk Van - Morning',
        receiptNumber: `SDH-${dStr.replace(/-/g, '')}-M`,
        createdBy: admin._id,
      });
    }

    if (eveningCollected > 0) {
      // Make 1 day flagged for demonstration
      const flagged = daysAgo === 2;
      const dispatched = flagged ? round2(eveningCollected - 0.5) : round2(eveningCollected);
      await Dispatch.create({
        date: dStr,
        session: 'Evening',
        dispatchTime: new Date(`${dStr}T20:00:00`),
        dispatchedLitres: dispatched,
        receivedLitres: dispatched,
        collectedLitresSnapshot: round2(eveningCollected),
        differenceLitres: round2(dispatched - eveningCollected),
        status: flagged ? 'flagged' : 'matched',
        mismatchNote: flagged ? 'Pending verification: 0.5 Ltr sample/spillage check' : '',
        vehicleNumber: 'BR01SD4521',
        tankerDetails: 'Sudha Milk Van - Evening',
        receiptNumber: `SDH-${dStr.replace(/-/g, '')}-E`,
        createdBy: admin._id,
      });
    }
  }

  // Record a partial payment for Ramesh Kumar (F012)
  const ramesh = farmersByCode.get('F012');
  const payDate = dateMinusDays(today, 1);
  await Ledger.create({
    farmer: ramesh._id,
    farmerCode: ramesh.farmerCode,
    date: payDate,
    entryTime: new Date(`${payDate}T14:00:00`),
    type: 'payment',
    amount: -1000,
    paymentMode: 'UPI',
    remarks: 'Partial Payment via UPI',
    cycleKey: getCycleInfo(payDate).cycleKey,
    createdBy: admin._id,
  });

  await AuditLog.create({
    actorId: admin._id,
    actorRole: 'admin',
    actorName: admin.name,
    action: 'SYSTEM_SEEDED',
    entityType: 'System',
    details: { farmers: farmerSpecs.length, rateSlabs: rateChart.slabs.length },
  });

  console.log('Smart Dairy seed completed!');
  console.log('Admin Login -> Username: ADMIN | Password: admin123');
  console.log('Farmer Logins -> F012 (PIN: 1234), F001 (PIN: 1234), F002 (Temp PIN: 1234 - forces change)');
}

// Run when executed directly from CLI
const isDirectRun = process.argv[1] && process.argv[1].includes('seedData.js');
if (isDirectRun) {
  runSeed({ forceReset: true })
    .then(() => mongoose.disconnect())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

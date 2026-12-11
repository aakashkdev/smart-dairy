import { AppError } from '../middleware/errorHandler.js';

function formatIndianE164(mobile10) {
  const digits = String(mobile10 || '').replace(/\D/g, '').slice(-10);
  return `+91${digits}`;
}

/**
 * Sends a 6-digit OTP via a configured SMS provider (Fast2SMS, Twilio, or custom webhook).
 * Returns { delivered: true, provider } when an external provider is configured,
 * or { delivered: false, provider: 'demo' } when running without an SMS gateway.
 */
export async function sendOtpSms({ mobile, otp, farmerCode }) {
  const digits = String(mobile || '').replace(/\D/g, '').slice(-10);
  const message = `Smart Dairy: Your OTP for ${farmerCode} is ${otp}. Valid for 5 minutes. Do not share with anyone.`;

  // 1. Fast2SMS (India)
  if (process.env.FAST2SMS_API_KEY) {
    const route = process.env.FAST2SMS_ROUTE || 'q';
    const body =
      route === 'otp'
        ? { route: 'otp', variables_values: otp, numbers: digits }
        : { route: 'q', message, numbers: digits };

    const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
      method: 'POST',
      headers: {
        authorization: process.env.FAST2SMS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.return === false) {
      throw new AppError(
        `SMS bhejne mein error aaya (Fast2SMS): ${data.message || res.statusText}`,
        502,
        'SMS_DELIVERY_FAILED'
      );
    }
    return { delivered: true, provider: 'fast2sms' };
  }

  // 2. Twilio (Global / Trial)
  if (
    process.env.TWILIO_ACCOUNT_SID &&
    process.env.TWILIO_AUTH_TOKEN &&
    process.env.TWILIO_PHONE_NUMBER
  ) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const auth = Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64');
    const params = new URLSearchParams({
      To: formatIndianE164(digits),
      From: process.env.TWILIO_PHONE_NUMBER,
      Body: message,
    });

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new AppError(
        `SMS bhejne mein error aaya (Twilio): ${data.message || res.statusText}`,
        502,
        'SMS_DELIVERY_FAILED'
      );
    }
    return { delivered: true, provider: 'twilio' };
  }

  // 3. Generic SMS Webhook
  if (process.env.SMS_GATEWAY_URL) {
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.SMS_GATEWAY_AUTH) {
      headers.Authorization = process.env.SMS_GATEWAY_AUTH;
    }
    const res = await fetch(process.env.SMS_GATEWAY_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mobile: digits, e164: formatIndianE164(digits), otp, message, farmerCode }),
    });
    if (!res.ok) {
      throw new AppError('SMS gateway se OTP send nahi ho paaya.', 502, 'SMS_DELIVERY_FAILED');
    }
    return { delivered: true, provider: 'webhook' };
  }

  // No SMS gateway configured -> demo fallback
  return { delivered: false, provider: 'demo' };
}

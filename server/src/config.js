import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '..', '.env') });

const num = (v, d) => (v === undefined || v === '' ? d : Number(v));
const bool = (v, d) => (v === undefined || v === '' ? d : String(v).toLowerCase() === 'true');

export const config = {
  port: num(process.env.PORT, 5050),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  uploadsDir: path.join(__dirname, '..', 'uploads'),

  db: {
    host: process.env.DB_HOST || 'localhost',
    port: num(process.env.DB_PORT, 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'campusconnect_db',
  },

  jwt: {
    secret: process.env.JWT_SECRET || 'campus_connect_dev_secret_change_me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },

  // Student verification (1.4.2 "Student Verification"). An account whose
  // e-mail matches one of these domains is auto-verified on registration;
  // everyone else is queued for manual approval by an administrator.
  verification: {
    autoDomains: (process.env.AUTO_VERIFY_DOMAINS || 'unilus.ac.zm,student.unilus.ac.zm')
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter(Boolean),
    requireVerifiedToPost: bool(process.env.REQUIRE_VERIFIED_TO_POST, true),
  },

  // Listing expiry & auto-archive (1.4.1)
  listings: {
    defaultTtlDays: num(process.env.LISTING_TTL_DAYS, 60),
    maintenanceIntervalMinutes: num(process.env.MAINTENANCE_INTERVAL_MINUTES, 30),
  },

  mail: {
    enabled: bool(process.env.MAIL_ENABLED, false),
    host: process.env.SMTP_HOST || '',
    port: num(process.env.SMTP_PORT, 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'Campus Connect <no-reply@campusconnect.local>',
  },

  // DPO Group (Direct Pay Online) Payment Gateway
  dpo: {
    companyToken: process.env.DPO_COMPANY_TOKEN || '9F14DC37-7D38-4F2C-821B-412F586CE004',
    serviceTypeId: process.env.DPO_SERVICE_TYPE_ID || '3854',
    apiUrl: process.env.DPO_API_URL || 'https://secure.3gdirectpay.com/API/v6/',
    payUrl: process.env.DPO_PAY_URL || 'https://secure.3gdirectpay.com/payv2.php',
    defaultCurrency: (process.env.DPO_DEFAULT_CURRENCY || 'ZMW').toUpperCase(),
    callbackUrl: process.env.DPO_CALLBACK_URL || `${process.env.SERVER_URL || 'http://localhost:5050'}/api/payments/callback`,
    redirectUrl: process.env.DPO_REDIRECT_URL || `${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/payment/complete`,
    backUrl: process.env.DPO_BACK_URL || `${process.env.CLIENT_ORIGIN || 'http://localhost:5173'}/payment/cancelled`,
    mockGateway: bool(process.env.DPO_MOCK_GATEWAY, true),
  },
};

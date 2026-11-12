import crypto from 'node:crypto';
import { XMLParser } from 'fast-xml-parser';
import { config } from '../config.js';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  trimValues: true,
  parseTagValue: false, // keep strings intact for references and codes
});

/**
 * Dynamic Service Type ID mapping based on marketplace categories.
 * DPO requires a numeric or alphanumeric ServiceType representing the product/service category.
 */
export const DPO_SERVICE_TYPE_MAP = {
  // Marketplace categories
  'Textbooks': '3854',
  'Books': '3854',
  'Electronics': '5525',
  'Phones & Laptops': '5525',
  'Computers & Tablets': '5525',
  'Audio & Headphones': '5525',
  'Furniture': '4210',
  'Dorm Essentials': '4210',
  'Fashion & Clothing': '4820',
  'Clothing & Shoes': '4820',
  'Stationery': '3854',
  'Sports & Fitness': '6100',
  'Bicycles & Transport': '6100',
  'Services': '6120',
  'Accommodation': '4588',
  'Tutoring': '6120',
  'Other': '3854',
  'Default': '3854',
};

/**
 * Dynamically resolves Service Type ID from category or provided override.
 */
export function resolveServiceTypeId(category = null, customServiceTypeId = null) {
  if (customServiceTypeId !== null && customServiceTypeId !== undefined && String(customServiceTypeId).trim()) {
    return String(customServiceTypeId).trim();
  }
  if (category && DPO_SERVICE_TYPE_MAP[category]) {
    return DPO_SERVICE_TYPE_MAP[category];
  }
  return String(config.dpo.serviceTypeId || '3854');
}

/**
 * Generates a unique alphanumeric Transaction Reference for each order.
 * Format: CCPAY + Timestamp(base36) + Random(hex) -> e.g. CCPAY1M9X2L89B7
 */
export function generateTransactionReference(prefix = 'CCPAY') {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `${prefix}${timestamp}${random}`;
}

/**
 * Validates and formats currency as a 3-letter ISO code (e.g. ZMW, USD, KES).
 */
export function formatCurrencyCode(currency) {
  const cleaned = String(currency || config.dpo.defaultCurrency || 'ZMW')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z]/g, '')
    .slice(0, 3);
  return cleaned.length === 3 ? cleaned : 'ZMW';
}

/**
 * Formats amount representing the total value in the required currency.
 */
export function formatAmount(amount) {
  const num = Number(amount);
  if (Number.isNaN(num) || num <= 0) {
    throw new Error('Invalid payment amount. Amount must be greater than zero.');
  }
  return num.toFixed(2);
}

/**
 * Escapes XML special characters.
 */
function escapeXml(unsafe) {
  if (unsafe === null || unsafe === undefined) return '';
  return String(unsafe)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Safely parses XML returned by DPO Group.
 */
export function parseDpoXml(xmlStr) {
  if (!xmlStr || typeof xmlStr !== 'string') return {};
  try {
    const parsed = xmlParser.parse(xmlStr);
    const root = parsed.API3G || parsed;
    // Flatten nested objects if present
    const flattened = {};
    for (const [key, val] of Object.entries(root)) {
      if (typeof val === 'object' && val !== null) {
        Object.assign(flattened, val);
      } else {
        flattened[key] = val;
      }
    }
    return { ...root, ...flattened };
  } catch (err) {
    // Fallback regex leaf extractor
    const data = {};
    const regex = /<([a-zA-Z0-9_]+)(?:\s+[^>]*)?>(?:<!\[CDATA\[([\s\S]*?)\]\]>|([^<]*))<\/\1>/g;
    let match;
    while ((match = regex.exec(xmlStr)) !== null) {
      const k = match[1];
      const v = (match[2] !== undefined ? match[2] : match[3] || '').trim();
      data[k] = v;
    }
    return data;
  }
}

/**
 * Constructs DPO Group createToken XML payload with all required placeholder fields:
 * - Company Token
 * - Service Type ID
 * - Transaction Reference
 * - Amount
 * - Currency Code
 */
export function buildCreateTokenXml({
  companyToken,
  serviceTypeId,
  transactionReference,
  amount,
  currencyCode,
  redirectUrl,
  backUrl,
  customerFirstName = 'Student',
  customerLastName = 'Buyer',
  customerEmail = 'student@campusconnect.local',
  customerPhone = '0970000000',
  serviceDescription = 'Campus Connect Marketplace Order',
  serviceDate = null,
}) {
  const token = companyToken || config.dpo.companyToken;
  const sType = resolveServiceTypeId(null, serviceTypeId);
  const formattedAmount = formatAmount(amount);
  const formattedCurrency = formatCurrencyCode(currencyCode);
  const dateStr = serviceDate || new Date().toISOString().slice(0, 10).replace(/-/g, '/');
  const redUrl = redirectUrl || config.dpo.redirectUrl;
  const bckUrl = backUrl || config.dpo.backUrl;

  return `<?xml version="1.0" encoding="utf-8"?>
<API3G>
  <CompanyToken>${escapeXml(token)}</CompanyToken>
  <Request>createToken</Request>
  <Transaction>
    <PaymentAmount>${formattedAmount}</PaymentAmount>
    <PaymentCurrency>${formattedCurrency}</PaymentCurrency>
    <CompanyRef>${escapeXml(transactionReference)}</CompanyRef>
    <RedirectURL>${escapeXml(redUrl)}</RedirectURL>
    <BackURL>${escapeXml(bckUrl)}</BackURL>
    <CompanyRefUnique>1</CompanyRefUnique>
    <PTL>5</PTL>
    <customerFirstName>${escapeXml(customerFirstName)}</customerFirstName>
    <customerLastName>${escapeXml(customerLastName)}</customerLastName>
    <customerEmail>${escapeXml(customerEmail)}</customerEmail>
    <customerPhone>${escapeXml(customerPhone)}</customerPhone>
  </Transaction>
  <Services>
    <Service>
      <ServiceType>${escapeXml(sType)}</ServiceType>
      <ServiceDescription>${escapeXml(serviceDescription)}</ServiceDescription>
      <ServiceDate>${escapeXml(dateStr)}</ServiceDate>
    </Service>
  </Services>
</API3G>`;
}

/**
 * Constructs DPO Group verifyToken XML payload.
 */
export function buildVerifyTokenXml({
  companyToken,
  transactionToken,
  verifyTransaction = 1,
}) {
  const token = companyToken || config.dpo.companyToken;
  return `<?xml version="1.0" encoding="utf-8"?>
<API3G>
  <CompanyToken>${escapeXml(token)}</CompanyToken>
  <Request>verifyToken</Request>
  <TransactionToken>${escapeXml(transactionToken)}</TransactionToken>
  <VerifyTransaction>${verifyTransaction}</VerifyTransaction>
</API3G>`;
}

/**
 * Initiates payment with DPO Group gateway.
 * Dynamically passes the required fields: Company Token, Service Type ID,
 * Transaction Reference, Amount, Currency Code.
 */
export async function createPaymentToken(payload) {
  const {
    companyToken = config.dpo.companyToken,
    serviceTypeId,
    transactionReference,
    amount,
    currencyCode,
    redirectUrl,
    backUrl,
    customerFirstName,
    customerLastName,
    customerEmail,
    customerPhone,
    serviceDescription,
    serviceDate,
  } = payload;

  const xmlPayload = buildCreateTokenXml({
    companyToken,
    serviceTypeId,
    transactionReference,
    amount,
    currencyCode,
    redirectUrl,
    backUrl,
    customerFirstName,
    customerLastName,
    customerEmail,
    customerPhone,
    serviceDescription,
    serviceDate,
  });

  // If mock gateway is active, simulate DPO token response
  if (config.dpo.mockGateway) {
    const mockTransToken = `MOCK-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
    const mockTransRef = `DPO-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const clientOrigin = config.clientOrigin || 'http://localhost:5173';
    const mockPaymentUrl = `${clientOrigin}/payment/simulate/${transactionReference}?transToken=${mockTransToken}`;

    return {
      success: true,
      transToken: mockTransToken,
      transRef: mockTransRef,
      paymentUrl: mockPaymentUrl,
      resultCode: '000',
      resultExplanation: 'Mock Token Created Successfully',
      xmlPayload,
      isMock: true,
    };
  }

  // Live / Sandbox DPO endpoint call
  const response = await fetch(config.dpo.apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Accept': 'application/xml, text/xml',
    },
    body: xmlPayload,
  });

  const responseText = await response.text();
  const parsed = parseDpoXml(responseText);

  const resultCode = parsed.Result || parsed.result;
  const resultExplanation = parsed.ResultExplanation || parsed.resultExplanation || 'DPO Response';
  const transToken = parsed.TransToken || parsed.transToken;
  const transRef = parsed.TransRef || parsed.transRef;

  if (resultCode === '000' && transToken) {
    const paymentUrl = `${config.dpo.payUrl}?ID=${transToken}`;
    return {
      success: true,
      transToken,
      transRef,
      paymentUrl,
      resultCode,
      resultExplanation,
      xmlPayload,
      rawResponse: responseText,
      isMock: false,
    };
  }

  return {
    success: false,
    resultCode: resultCode || 'ERR',
    resultExplanation: resultExplanation || 'Failed to create payment token from DPO',
    xmlPayload,
    rawResponse: responseText,
    isMock: false,
  };
}

/**
 * Securely verifies payment status with DPO Group.
 */
export async function verifyPaymentToken({
  companyToken = config.dpo.companyToken,
  transactionToken,
}) {
  if (!transactionToken) {
    throw new Error('TransactionToken is required to verify DPO payment.');
  }

  // Handle mock simulation verification
  if (config.dpo.mockGateway && String(transactionToken).startsWith('MOCK-')) {
    return {
      success: true,
      result: '000',
      resultExplanation: 'Transaction Approved (Mock Simulation)',
      transactionApproval: `APP-${Date.now().toString(36).toUpperCase()}`,
      customerName: 'Student Buyer',
      customerCredit: '411111XXXXXX1111',
      transactionNetDate: new Date().toISOString(),
      rawResponse: '<API3G><Result>000</Result><ResultExplanation>Transaction Approved</ResultExplanation></API3G>',
      isMock: true,
    };
  }

  const verifyXml = buildVerifyTokenXml({
    companyToken,
    transactionToken,
  });

  const response = await fetch(config.dpo.apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Accept': 'application/xml, text/xml',
    },
    body: verifyXml,
  });

  const responseText = await response.text();
  const parsed = parseDpoXml(responseText);

  const result = parsed.Result || parsed.result;
  const resultExplanation = parsed.ResultExplanation || parsed.resultExplanation || '';
  const isApproved = result === '000';

  return {
    success: isApproved,
    result,
    resultExplanation,
    customerName: parsed.CustomerName || parsed.customerName || null,
    customerCredit: parsed.CustomerCredit || parsed.customerCredit || null,
    transactionApproval: parsed.TransactionApproval || parsed.transactionApproval || null,
    transactionCurrency: parsed.TransactionCurrency || parsed.transactionCurrency || null,
    transactionAmount: parsed.TransactionAmount || parsed.transactionAmount || null,
    companyRef: parsed.CompanyRef || parsed.companyRef || null,
    fraudAlert: parsed.FraudAlert || parsed.fraudAlert || null,
    rawResponse: responseText,
    isMock: false,
  };
}

/**
 * Generates XML response expected by DPO IPN/callback endpoint.
 */
export function buildCallbackResponseXml(status = 'OK') {
  return `<?xml version="1.0" encoding="utf-8"?>
<API3G>
  <Response>${escapeXml(status)}</Response>
</API3G>`;
}


import assert from 'node:assert/strict';
import {
  generateTransactionReference,
  formatCurrencyCode,
  formatAmount,
  resolveServiceTypeId,
  buildCreateTokenXml,
  buildVerifyTokenXml,
  parseDpoXml,
  createPaymentToken,
  verifyPaymentToken,
  buildCallbackResponseXml,
  DPO_SERVICE_TYPE_MAP,
} from '../src/utils/dpoService.js';
import { config } from '../src/config.js';

async function runTests() {
  console.log('--- Starting DPO Payment Gateway Integration Tests ---');

  // Test 1: Unique alphanumeric transaction reference generation
  const ref1 = generateTransactionReference('CCPAY');
  const ref2 = generateTransactionReference('CCPAY');
  assert.ok(ref1.startsWith('CCPAY'), 'Reference must start with specified prefix');
  assert.match(ref1, /^[A-Z0-9]+$/, 'Reference must be purely alphanumeric');
  assert.notEqual(ref1, ref2, 'Transaction references must be unique');
  console.log('✓ Test 1: Alphanumeric Transaction Reference generation passed:', ref1);

  // Test 2: Currency Code validation (3-letter ISO code)
  assert.equal(formatCurrencyCode('zmw'), 'ZMW', 'Must convert to uppercase 3-letter ISO code');
  assert.equal(formatCurrencyCode('USD'), 'USD', 'Must preserve valid USD code');
  assert.equal(formatCurrencyCode('KES'), 'KES', 'Must preserve valid KES code');
  assert.equal(formatCurrencyCode('INVALID123'), 'INV', 'Must normalize to 3 letters');
  console.log('✓ Test 2: 3-letter ISO Currency Code formatting passed');

  // Test 3: Amount formatting
  assert.equal(formatAmount(50), '50.00');
  assert.equal(formatAmount('149.9'), '149.90');
  assert.throws(() => formatAmount(-10), /greater than zero/);
  console.log('✓ Test 3: Amount formatting passed');

  // Test 4: Dynamic Service Type ID mapping
  assert.equal(resolveServiceTypeId('Textbooks'), '3854');
  assert.equal(resolveServiceTypeId('Electronics'), '5525');
  assert.equal(resolveServiceTypeId('Furniture'), '4210');
  assert.equal(resolveServiceTypeId('CustomCategory', '9999'), '9999', 'Custom override takes precedence');
  console.log('✓ Test 4: Dynamic Service Type ID resolution passed');

  // Test 5: XML Payload Generation with all 5 required placeholder fields
  const mockCompanyToken = 'TEST-MERCHANT-TOKEN-XYZ';
  const mockServiceTypeId = '5525';
  const mockTransactionRef = 'CCPAY1A2B3C4D5E';
  const mockAmount = 250.75;
  const mockCurrency = 'ZMW';

  const xmlPayload = buildCreateTokenXml({
    companyToken: mockCompanyToken,
    serviceTypeId: mockServiceTypeId,
    transactionReference: mockTransactionRef,
    amount: mockAmount,
    currencyCode: mockCurrency,
    redirectUrl: 'http://localhost:5173/payment/complete',
    backUrl: 'http://localhost:5173/payment/cancelled',
    customerFirstName: 'Jane',
    customerLastName: 'Mwale',
    customerEmail: 'jane@unilus.ac.zm',
    customerPhone: '0971234567',
  });

  assert.ok(xmlPayload.includes(`<CompanyToken>${mockCompanyToken}</CompanyToken>`), 'Must contain Company Token');
  assert.ok(xmlPayload.includes(`<ServiceType>${mockServiceTypeId}</ServiceType>`), 'Must contain Service Type ID');
  assert.ok(xmlPayload.includes(`<CompanyRef>${mockTransactionRef}</CompanyRef>`), 'Must contain Transaction Reference');
  assert.ok(xmlPayload.includes('<PaymentAmount>250.75</PaymentAmount>'), 'Must contain Amount');
  assert.ok(xmlPayload.includes(`<PaymentCurrency>${mockCurrency}</PaymentCurrency>`), 'Must contain Currency Code');
  console.log('✓ Test 5: Dynamic XML payload contains all 5 required placeholder fields');

  // Test 6: Verify Token XML generation
  const verifyXml = buildVerifyTokenXml({
    companyToken: mockCompanyToken,
    transactionToken: 'MOCK-TRANS-TOKEN-7788',
  });
  assert.ok(verifyXml.includes(`<CompanyToken>${mockCompanyToken}</CompanyToken>`));
  assert.ok(verifyXml.includes('<TransactionToken>MOCK-TRANS-TOKEN-7788</TransactionToken>'));
  console.log('✓ Test 6: verifyToken XML generation passed');

  // Test 7: DPO XML Parser test
  const sampleDpoXml = `<?xml version="1.0" encoding="utf-8"?>
<API3G>
  <Result>000</Result>
  <ResultExplanation>Transaction Paid</ResultExplanation>
  <TransToken>98765-TOKEN</TransToken>
  <TransRef>DPO-REF-1234</TransRef>
  <CustomerName>Jane Mwale</CustomerName>
  <TransactionApproval>APP-556677</TransactionApproval>
  <TransactionCurrency>ZMW</TransactionCurrency>
  <TransactionAmount>250.75</TransactionAmount>
  <CompanyRef>CCPAY1A2B3C4D5E</CompanyRef>
</API3G>`;

  const parsed = parseDpoXml(sampleDpoXml);
  assert.equal(parsed.Result, '000');
  assert.equal(parsed.TransToken, '98765-TOKEN');
  assert.equal(parsed.CustomerName, 'Jane Mwale');
  assert.equal(parsed.TransactionAmount, '250.75');
  assert.equal(parsed.CompanyRef, 'CCPAY1A2B3C4D5E');
  console.log('✓ Test 7: DPO XML parsing passed');

  // Test 8: End-to-end Token Creation (Mock Mode)
  const tokenRes = await createPaymentToken({
    companyToken: mockCompanyToken,
    serviceTypeId: mockServiceTypeId,
    transactionReference: mockTransactionRef,
    amount: mockAmount,
    currencyCode: mockCurrency,
  });
  assert.ok(tokenRes.success);
  assert.equal(tokenRes.resultCode, '000');
  assert.ok(tokenRes.transToken);
  assert.ok(tokenRes.paymentUrl);
  console.log('✓ Test 8: Payment Token creation passed:', tokenRes.paymentUrl);

  // Test 9: End-to-end Token Verification
  const verifyRes = await verifyPaymentToken({
    companyToken: mockCompanyToken,
    transactionToken: tokenRes.transToken,
  });
  assert.ok(verifyRes.success);
  assert.equal(verifyRes.result, '000');
  assert.ok(verifyRes.transactionApproval);
  console.log('✓ Test 9: Token Verification passed:', verifyRes.transactionApproval);

  // Test 10: Callback response XML formatting
  const cbXml = buildCallbackResponseXml('OK');
  assert.ok(cbXml.includes('<Response>OK</Response>'));
  console.log('✓ Test 10: Callback response XML passed');

  console.log('\n--- ALL 10 TESTS PASSED SUCCESSFULLY! ---');
}

runTests().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});


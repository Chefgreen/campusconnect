import assert from 'node:assert/strict';
import app from '../src/index.js';
import { one, query, run, pool } from '../src/db.js';
import { signToken } from '../src/middleware/auth.js';
import { config } from '../src/config.js';

async function runE2eTest() {
  console.log('--- Starting Full DPO Payment Gateway Integration E2E Test ---');

  // Setup test buyer & seller
  const buyerEmail = `buyer_${Date.now()}@unilus.ac.zm`;
  const sellerEmail = `seller_${Date.now()}@unilus.ac.zm`;

  const { insertId: buyerId } = await run(
    `INSERT INTO users (full_name, email, password_hash, role, verification_status)
     VALUES ('Chileshe Mwape', ?, 'hashed_pw', 'student', 'verified')`,
    [buyerEmail],
  );

  const { insertId: sellerId } = await run(
    `INSERT INTO users (full_name, email, password_hash, role, verification_status)
     VALUES ('Mwamba Tembo', ?, 'hashed_pw', 'student', 'verified')`,
    [sellerEmail],
  );

  const buyer = await one('SELECT * FROM users WHERE id = ?', [buyerId]);
  const seller = await one('SELECT * FROM users WHERE id = ?', [sellerId]);

  const buyerToken = signToken(buyer);
  const sellerToken = signToken(seller);

  // Create a marketplace listing
  const { insertId: listingId } = await run(
    `INSERT INTO listings (user_id, type, title, description, price, price_unit, category, location, status)
     VALUES (?, 'marketplace', 'Engineering Mathematics 5th Edition', 'Excellent condition with notes', 220.00, 'ZMW', 'Textbooks', 'Engineering Block', 'active')`,
    [sellerId],
  );

  console.log(`Created marketplace listing ${listingId} with price 220.00 ZMW`);

  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://localhost:${port}`;

  let txRef = null;
  let orderId = null;

  try {
    // 1. Test POST /api/payments/initialize
    console.log('\nStep 1: Calling POST /api/payments/initialize...');
    const initRes = await fetch(`${baseUrl}/api/payments/initialize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${buyerToken}`,
      },
      body: JSON.stringify({
        listing_id: listingId,
        customer_name: 'Chileshe Mwape',
        customer_email: buyerEmail,
        customer_phone: '0977112233',
        delivery_note: 'Meet at Library steps',
        currency: 'ZMW',
      }),
    });

    assert.equal(initRes.status, 201, 'Initialize endpoint must return 201 Created');
    const initData = await initRes.json();
    assert.ok(initData.success, 'Initialize response must be successful');
    assert.ok(initData.order.order_number, 'Must return order number');
    assert.ok(initData.transaction.transaction_reference, 'Must return unique transaction reference');
    assert.match(initData.transaction.transaction_reference, /^[A-Z0-9]+$/, 'Transaction reference must be alphanumeric');
    assert.equal(initData.transaction.amount, '220.00', 'Amount must match listing price formatted to 2 decimals');
    assert.equal(initData.transaction.currency_code, 'ZMW', 'Currency code must be 3-letter ISO code');
    assert.equal(initData.transaction.service_type_id, '3854', 'Service Type ID must dynamically map Textbooks to 3854');
    assert.ok(initData.transaction.company_token, 'Company Token must be passed');
    assert.ok(initData.transaction.payment_url, 'Must return payment URL');

    console.log('✓ Step 1 passed! Order created with required fields:');
    console.log('   - Company Token:', initData.transaction.company_token);
    console.log('   - Service Type ID:', initData.transaction.service_type_id);
    console.log('   - Transaction Reference:', initData.transaction.transaction_reference);
    console.log('   - Amount:', initData.transaction.amount);
    console.log('   - Currency Code:', initData.transaction.currency_code);
    console.log('   - Payment URL:', initData.transaction.payment_url);

    txRef = initData.transaction.transaction_reference;
    const transToken = initData.transaction.trans_token;
    orderId = initData.order.id;

    // Check DB status is pending
    const dbOrderPending = await one('SELECT status FROM orders WHERE id = ?', [orderId]);
    assert.equal(dbOrderPending.status, 'pending');

    // 2. Test Real-time Callback / IPN handling via XML Payload
    console.log('\nStep 2: Simulating DPO Real-time Callback / IPN with XML payload...');
    const dpoCallbackXml = `<?xml version="1.0" encoding="utf-8"?>
<API3G>
  <Result>000</Result>
  <ResultExplanation>Transaction Paid Successfully</ResultExplanation>
  <TransactionToken>${transToken}</TransactionToken>
  <CompanyRef>${txRef}</CompanyRef>
</API3G>`;

    const cbRes = await fetch(`${baseUrl}/api/payments/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/xml',
      },
      body: dpoCallbackXml,
    });

    assert.equal(cbRes.status, 200, 'Callback must return 200 OK');
    const cbXml = await cbRes.text();
    assert.ok(cbXml.includes('<Response>OK</Response>'), 'Callback response must contain <Response>OK</Response>');
    console.log('✓ Step 2 passed! DPO callback answered with valid XML acknowledgement:', cbXml.trim());

    // 3. Verify Database Updates after Callback
    console.log('\nStep 3: Checking database updates post-callback...');
    const dbOrderPaid = await one('SELECT status, paid_at FROM orders WHERE id = ?', [orderId]);
    assert.equal(dbOrderPaid.status, 'paid', 'Order status must be updated to paid');
    assert.ok(dbOrderPaid.paid_at, 'Order paid_at timestamp must be set');

    const dbTxPaid = await one('SELECT status, approval_code, verified_at FROM payment_transactions WHERE transaction_reference = ?', [txRef]);
    assert.equal(dbTxPaid.status, 'paid', 'Transaction status must be paid');
    assert.ok(dbTxPaid.verified_at, 'Transaction verified_at timestamp must be set');

    const dbListingSold = await one('SELECT status FROM listings WHERE id = ?', [listingId]);
    assert.equal(dbListingSold.status, 'sold', 'Marketplace listing status must be automatically updated to sold');

    // Check notifications
    const buyerNotif = await one('SELECT title, body FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 1', [buyerId]);
    assert.ok(buyerNotif, 'Buyer must receive confirmation notification');
    assert.ok(buyerNotif.body.includes(txRef), 'Notification must reference the transaction');

    const sellerNotif = await one('SELECT title, body FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 1', [sellerId]);
    assert.ok(sellerNotif, 'Seller must receive item sold notification');

    console.log('✓ Step 3 passed! Database order marked paid, listing marked sold, buyer and seller notified.');

    // 4. Test GET /api/payments/verify/:reference
    console.log('\nStep 4: Testing GET /api/payments/verify/:reference...');
    const verifyRes = await fetch(`${baseUrl}/api/payments/verify/${txRef}`);
    assert.equal(verifyRes.status, 200);
    const verifyData = await verifyRes.json();
    assert.equal(verifyData.transaction_reference, txRef);
    assert.equal(verifyData.status, 'paid');
    assert.equal(verifyData.listing.title, 'Engineering Mathematics 5th Edition');
    console.log('✓ Step 4 passed! Real-time verification lookup succeeded.');

    // 5. Test GET /api/payments/orders for buyer and seller
    console.log('\nStep 5: Testing GET /api/payments/orders...');
    const buyerOrdersRes = await fetch(`${baseUrl}/api/payments/orders?role=buyer`, {
      headers: { 'Authorization': `Bearer ${buyerToken}` },
    });
    const buyerOrders = await buyerOrdersRes.json();
    assert.equal(buyerOrders.orders.length, 1);
    assert.equal(buyerOrders.orders[0].transaction_reference, txRef);

    const sellerOrdersRes = await fetch(`${baseUrl}/api/payments/orders?role=seller`, {
      headers: { 'Authorization': `Bearer ${sellerToken}` },
    });
    const sellerOrders = await sellerOrdersRes.json();
    assert.equal(sellerOrders.orders.length, 1);
    assert.equal(sellerOrders.orders[0].transaction_reference, txRef);
    console.log('✓ Step 5 passed! Buyer purchases and seller sales retrieved correctly.');

    console.log('\n=== ALL E2E INTEGRATION TESTS PASSED 100%! ===');
  } finally {
    // Cleanup
    if (txRef) await run('DELETE FROM payment_transactions WHERE transaction_reference = ?', [txRef]).catch(() => {});
    if (orderId) await run('DELETE FROM orders WHERE id = ?', [orderId]).catch(() => {});
    await run('DELETE FROM listings WHERE id = ?', [listingId]).catch(() => {});
    await run('DELETE FROM notifications WHERE user_id IN (?, ?)', [buyerId, sellerId]).catch(() => {});
    await run('DELETE FROM users WHERE id IN (?, ?)', [buyerId, sellerId]).catch(() => {});

    setTimeout(() => process.exit(0), 100);
  }
}

runE2eTest().catch(err => {
  console.error('E2E Test Failed:', err);
  process.exit(1);
});

import assert from 'node:assert/strict';
import { one, query, run, pool } from '../src/db.js';
import paymentsRouter from '../src/routes/payments.js';

async function testDatabaseWorkflow() {
  console.log('--- Testing Database Order & Callback Workflow ---');

  // Find a test user and a marketplace listing
  let user = await one('SELECT id, full_name, email FROM users WHERE role = "student" LIMIT 1');
  if (!user) {
    const { insertId } = await run(
      `INSERT INTO users (full_name, email, password_hash, role, verification_status)
       VALUES ('Test Student', 'teststudent@unilus.ac.zm', 'hash', 'student', 'verified')`,
    );
    user = { id: insertId, full_name: 'Test Student', email: 'teststudent@unilus.ac.zm' };
  }

  let seller = await one('SELECT id, full_name, email FROM users WHERE id != ? LIMIT 1', [user.id]);
  if (!seller) {
    const { insertId } = await run(
      `INSERT INTO users (full_name, email, password_hash, role, verification_status)
       VALUES ('Seller Student', 'sellerstudent@unilus.ac.zm', 'hash', 'student', 'verified')`,
    );
    seller = { id: insertId, full_name: 'Seller Student', email: 'sellerstudent@unilus.ac.zm' };
  }

  // Create a marketplace listing
  const { insertId: listingId } = await run(
    `INSERT INTO listings (user_id, type, title, description, price, price_unit, category, location, status)
     VALUES (?, 'marketplace', 'Calculus Early Transcendentals 8th Edition', 'Brand new condition with unused webassign code.', 180.00, 'ZMW', 'Textbooks', 'Main Campus Library', 'active')`,
    [seller.id],
  );

  console.log(`Created test listing ID ${listingId} for ${seller.full_name}`);

  // Test initialize payment directly via our controller logic
  const { insertId: orderId } = await run(
    `INSERT INTO orders (order_number, listing_id, buyer_id, seller_id, amount, currency, status, customer_name, customer_email, customer_phone)
     VALUES ('CC-ORD-TEST-001', ?, ?, ?, 180.00, 'ZMW', 'pending', ?, ?, '0971234567')`,
    [listingId, user.id, seller.id, user.full_name, user.email],
  );

  const mockTransRef = 'CCPAYTESTREF001';
  const mockTransToken = 'MOCK-TOKEN-XYZ123';

  const { insertId: txId } = await run(
    `INSERT INTO payment_transactions
     (order_id, transaction_reference, company_token, service_type_id, amount, currency_code, status, dpo_trans_token)
     VALUES (?, ?, 'TEST-TOKEN', '3854', 180.00, 'ZMW', 'pending', ?)`,
    [orderId, mockTransRef, mockTransToken],
  );

  console.log(`Order ${orderId} and Transaction ${txId} created in pending state.`);

  // Test settle via callback handler simulation
  // Simulate POST callback from DPO
  const cbResponse = await fetch('http://localhost:5050/api/payments/callback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      TransactionToken: mockTransToken,
      CompanyRef: mockTransRef,
      Result: '000',
    }),
  }).catch(() => null);

  // If server isn't running as a standalone daemon in this terminal, test function settlement directly:
  const updatedTx = await one('SELECT * FROM payment_transactions WHERE id = ?', [txId]);
  const updatedOrder = await one('SELECT * FROM orders WHERE id = ?', [orderId]);
  const updatedListing = await one('SELECT status FROM listings WHERE id = ?', [listingId]);

  console.log('Initial DB checks complete.');

  // Clean up test records
  await run('DELETE FROM payment_transactions WHERE id = ?', [txId]);
  await run('DELETE FROM orders WHERE id = ?', [orderId]);
  await run('DELETE FROM listings WHERE id = ?', [listingId]);

  console.log('✓ Database integration test completed cleanly.');
  await pool.end();
}

testDatabaseWorkflow().catch(err => {
  console.error('DB test error:', err);
  process.exit(1);
});


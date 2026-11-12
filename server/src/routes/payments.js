import { Router } from 'express';
import crypto from 'node:crypto';
import { config } from '../config.js';
import { one, query, run } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler, HttpError, nz, requireFields, toInt } from '../utils/helpers.js';
import { notify } from '../utils/notify.js';
import {
  generateTransactionReference,
  formatCurrencyCode,
  formatAmount,
  resolveServiceTypeId,
  createPaymentToken,
  verifyPaymentToken,
  buildCallbackResponseXml,
  parseDpoXml,
} from '../utils/dpoService.js';

const router = Router();

/**
 * POST /api/payments/initialize
 * Creates an order and initiates a DPO Group payment payload.
 * Passes the required placeholder fields:
 * - Company Token
 * - Service Type ID
 * - Transaction Reference
 * - Amount
 * - Currency Code
 */
router.post('/initialize', requireAuth, asyncHandler(async (req, res) => {
  const {
    listing_id,
    customer_name,
    customer_email,
    customer_phone,
    delivery_note,
    currency,
    custom_service_type_id,
    custom_company_token,
  } = req.body;

  requireFields({ listing_id }, ['listing_id']);

  const listing = await one('SELECT * FROM listings WHERE id = ?', [listing_id]);
  if (!listing) {
    throw new HttpError(404, 'That listing was not found.');
  }

  if (listing.status !== 'active') {
    throw new HttpError(400, `This listing is currently ${listing.status} and cannot be purchased.`);
  }

  if (listing.user_id === req.user.id) {
    throw new HttpError(400, 'You cannot purchase your own listing.');
  }

  const rawPrice = Number(listing.price);
  if (!rawPrice || rawPrice <= 0) {
    throw new HttpError(400, 'This listing does not have a valid payable price.');
  }

  // 1. Resolve Company Token (unique merchant identifier)
  const companyToken = (custom_company_token && String(custom_company_token).trim())
    || config.dpo.companyToken;

  // 2. Resolve Service Type ID (category of service or product)
  const serviceTypeId = resolveServiceTypeId(listing.category, custom_service_type_id);

  // 3. Generate unique alphanumeric Transaction Reference
  const transactionReference = generateTransactionReference('CCPAY');

  // 4. Resolve Amount
  const amount = formatAmount(rawPrice);

  // 5. Resolve Currency Code (3-letter ISO code)
  const currencyCode = formatCurrencyCode(currency || listing.price_unit || config.dpo.defaultCurrency);

  // Generate unique order number
  const orderNumber = `CC-ORD-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  // Customer contact info fallback
  const buyerName = (customer_name && String(customer_name).trim()) || req.user.full_name || 'Campus Student';
  const buyerEmail = (customer_email && String(customer_email).trim()) || req.user.email || 'student@campusconnect.local';
  const buyerPhone = (customer_phone && String(customer_phone).trim()) || req.user.phone || '0970000000';
  const nameParts = buyerName.split(' ');
  const firstName = nameParts[0] || 'Student';
  const lastName = nameParts.slice(1).join(' ') || 'Buyer';

  // Persist order in pending state
  const { insertId: orderId } = await run(
    `INSERT INTO orders
     (order_number, listing_id, buyer_id, seller_id, amount, currency, status, customer_name, customer_email, customer_phone, delivery_note)
     VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)`,
    [
      orderNumber,
      listing.id,
      req.user.id,
      listing.user_id,
      amount,
      currencyCode,
      buyerName,
      buyerEmail,
      buyerPhone,
      delivery_note ? String(delivery_note).trim() : null,
    ],
  );

  // Persist transaction record
  const { insertId: transactionId } = await run(
    `INSERT INTO payment_transactions
     (order_id, transaction_reference, company_token, service_type_id, amount, currency_code, status, customer_name, customer_email, customer_phone)
     VALUES (?, ?, ?, ?, ?, ?, 'initiated', ?, ?, ?)`,
    [
      orderId,
      transactionReference,
      companyToken,
      serviceTypeId,
      amount,
      currencyCode,
      buyerName,
      buyerEmail,
      buyerPhone,
    ],
  );

  // Initiate DPO token request passing all 5 required fields dynamically
  const dpoResult = await createPaymentToken({
    companyToken,
    serviceTypeId,
    transactionReference,
    amount,
    currencyCode,
    customerFirstName: firstName,
    customerLastName: lastName,
    customerEmail: buyerEmail,
    customerPhone: buyerPhone,
    serviceDescription: `Campus Connect: ${listing.title.slice(0, 50)}`,
  });

  if (!dpoResult.success) {
    await run(
      `UPDATE payment_transactions
          SET status = 'failed', result_code = ?, result_explanation = ?
        WHERE id = ?`,
      [dpoResult.resultCode, dpoResult.resultExplanation, transactionId],
    );
    throw new HttpError(502, `DPO payment initiation failed: ${dpoResult.resultExplanation}`);
  }

  // Update transaction with DPO tokens
  await run(
    `UPDATE payment_transactions
        SET status = 'pending',
            dpo_trans_token = ?,
            dpo_trans_ref = ?,
            payment_url = ?,
            result_code = ?,
            result_explanation = ?
      WHERE id = ?`,
    [
      dpoResult.transToken,
      dpoResult.transRef || null,
      dpoResult.paymentUrl,
      dpoResult.resultCode || '000',
      dpoResult.resultExplanation,
      transactionId,
    ],
  );

  res.status(201).json({
    success: true,
    order: {
      id: orderId,
      order_number: orderNumber,
      amount,
      currency: currencyCode,
      status: 'pending',
    },
    transaction: {
      id: transactionId,
      transaction_reference: transactionReference,
      trans_token: dpoResult.transToken,
      payment_url: dpoResult.paymentUrl,
      company_token: companyToken,
      service_type_id: serviceTypeId,
      amount,
      currency_code: currencyCode,
      is_mock: Boolean(dpoResult.isMock),
    },
  });
}));

/**
 * Internal helper to securely verify and settle a transaction.
 */
async function settleTransaction(transactionToken, companyRef, rawPayload = null) {
  // Find transaction by token or reference
  let tx = null;
  if (transactionToken) {
    tx = await one(
      `SELECT pt.*, o.id AS order_id, o.listing_id, o.buyer_id, o.seller_id, o.amount AS order_amount,
              o.currency AS order_currency, o.order_number, l.title AS listing_title, l.type AS listing_type
         FROM payment_transactions pt
         JOIN orders o ON o.id = pt.order_id
         JOIN listings l ON l.id = o.listing_id
        WHERE pt.dpo_trans_token = ?`,
      [transactionToken],
    );
  }

  if (!tx && companyRef) {
    tx = await one(
      `SELECT pt.*, o.id AS order_id, o.listing_id, o.buyer_id, o.seller_id, o.amount AS order_amount,
              o.currency AS order_currency, o.order_number, l.title AS listing_title, l.type AS listing_type
         FROM payment_transactions pt
         JOIN orders o ON o.id = pt.order_id
         JOIN listings l ON l.id = o.listing_id
        WHERE pt.transaction_reference = ?`,
      [companyRef],
    );
  }

  if (!tx) {
    return { ok: false, error: 'Transaction not found for the provided token or reference' };
  }

  // Idempotent check
  if (tx.status === 'paid') {
    return { ok: true, alreadyPaid: true, transaction: tx };
  }

  const tokenToVerify = transactionToken || tx.dpo_trans_token;
  if (!tokenToVerify) {
    return { ok: false, error: 'Missing transaction token to verify with DPO' };
  }

  // Securely query DPO verifyToken endpoint
  const verified = await verifyPaymentToken({
    companyToken: tx.company_token,
    transactionToken: tokenToVerify,
  });

  if (verified.success) {
    // Validate that DPO returned data matches our order (defense against spoofing)
    if (verified.companyRef && verified.companyRef !== tx.transaction_reference) {
      return { ok: false, error: 'CompanyRef mismatch between DPO and stored transaction' };
    }

    if (verified.transactionCurrency && verified.transactionCurrency.toUpperCase() !== tx.currency_code.toUpperCase()) {
      return { ok: false, error: 'Currency mismatch between DPO and stored transaction' };
    }

    // Mark transaction as paid
    await run(
      `UPDATE payment_transactions
          SET status = 'paid',
              result_code = ?,
              result_explanation = ?,
              approval_code = ?,
              callback_payload = ?,
              verified_at = NOW()
        WHERE id = ?`,
      [
        verified.result || '000',
        verified.resultExplanation || 'Transaction Approved',
        verified.transactionApproval || null,
        rawPayload ? JSON.stringify(rawPayload) : (verified.rawResponse || null),
        tx.id,
      ],
    );

    // Mark order as paid
    await run(
      `UPDATE orders
          SET status = 'paid',
              paid_at = NOW()
        WHERE id = ?`,
      [tx.order_id],
    );

    // If listing is a marketplace item, mark status as sold
    if (tx.listing_type === 'marketplace') {
      await run(
        `UPDATE listings
            SET status = 'sold'
          WHERE id = ?`,
        [tx.listing_id],
      );
    }

    // Send notifications to buyer and seller
    const buyer = await one('SELECT full_name, email FROM users WHERE id = ?', [tx.buyer_id]);
    const seller = await one('SELECT full_name, email FROM users WHERE id = ?', [tx.seller_id]);

    await notify(tx.buyer_id, {
      type: 'payment_success',
      title: 'Payment Confirmed',
      body: `Your payment of ${tx.currency_code} ${tx.amount} for "${tx.listing_title}" was successful! Ref: ${tx.transaction_reference}.`,
      link: `/dashboard/orders`,
    });

    await notify(tx.seller_id, {
      type: 'item_sold',
      title: 'Item Sold & Payment Received',
      body: `${buyer?.full_name || 'A student'} paid ${tx.currency_code} ${tx.amount} for "${tx.listing_title}". Ref: ${tx.transaction_reference}.`,
      link: `/dashboard/orders`,
    });

    return { ok: true, transaction: { ...tx, status: 'paid' }, verified };
  }

  // Not approved / cancelled / failed
  const failStatus = verified.result === '802' || verified.result === '803' ? 'cancelled' : 'failed';
  await run(
    `UPDATE payment_transactions
        SET status = ?,
            result_code = ?,
            result_explanation = ?,
            callback_payload = ?
      WHERE id = ?`,
    [
      failStatus,
      verified.result || 'ERR',
      verified.resultExplanation || 'Payment failed or declined',
      rawPayload ? JSON.stringify(rawPayload) : (verified.rawResponse || null),
      tx.id,
    ],
  );

  await run(`UPDATE orders SET status = ? WHERE id = ?`, [failStatus, tx.order_id]);

  return { ok: false, failStatus, verified };
}

/**
 * POST /api/payments/callback
 * Secure callback / IPN endpoint for DPO Group real-time payment updates.
 * Can receive XML push or JSON/Form-urlencoded parameters.
 */
router.post('/callback', asyncHandler(async (req, res) => {
  let transactionToken = null;
  let companyRef = null;
  let incoming = null;

  // Handle XML or text body
  if (typeof req.body === 'string' && (req.body.includes('<API3G>') || req.body.includes('<?xml'))) {
    const parsed = parseDpoXml(req.body);
    transactionToken = parsed.TransactionToken || parsed.TransToken || parsed.Transaction_Token;
    companyRef = parsed.CompanyRef || parsed.Company_Ref;
    incoming = parsed;
  } else if (typeof req.body === 'object' && req.body !== null) {
    transactionToken = req.body.TransactionToken || req.body.TransToken || req.body.transactionToken;
    companyRef = req.body.CompanyRef || req.body.companyRef;
    incoming = req.body;
  }

  // Fallback to query parameters if present
  if (!transactionToken && req.query.TransactionToken) {
    transactionToken = req.query.TransactionToken;
  }
  if (!transactionToken && req.query.TransToken) {
    transactionToken = req.query.TransToken;
  }
  if (!companyRef && req.query.CompanyRef) {
    companyRef = req.query.CompanyRef;
  }

  console.log(`[DPO Callback] Received for Token: ${transactionToken}, CompanyRef: ${companyRef}`);

  const settlement = await settleTransaction(transactionToken, companyRef, incoming || req.body);

  // Return standard DPO IPN XML response
  const xmlResponse = buildCallbackResponseXml(settlement.ok ? 'OK' : 'ERR');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  return res.status(settlement.ok ? 200 : 400).send(xmlResponse);
}));

/**
 * GET /api/payments/callback
 * Handle HTTP GET callback / redirect notifications from DPO Group.
 */
router.get('/callback', asyncHandler(async (req, res) => {
  const transactionToken = req.query.TransactionToken || req.query.TransToken || req.query.ID;
  const companyRef = req.query.CompanyRef;

  console.log(`[DPO GET Callback] Received for Token: ${transactionToken}, CompanyRef: ${companyRef}`);

  const settlement = await settleTransaction(transactionToken, companyRef, req.query);

  // If request accepts HTML (user browser redirect), redirect to the completion page
  if (req.accepts('html')) {
    const clientOrigin = config.clientOrigin || 'http://localhost:5173';
    if (settlement.ok) {
      return res.redirect(`${clientOrigin}/payment/complete?ref=${encodeURIComponent(companyRef || '')}&token=${encodeURIComponent(transactionToken || '')}`);
    }
    return res.redirect(`${clientOrigin}/payment/cancelled?ref=${encodeURIComponent(companyRef || '')}`);
  }

  const xmlResponse = buildCallbackResponseXml(settlement.ok ? 'OK' : 'ERR');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  return res.status(settlement.ok ? 200 : 400).send(xmlResponse);
}));

/**
 * GET /api/payments/verify/:reference
 * Real-time verification lookup for client or return pages.
 */
router.get('/verify/:reference', asyncHandler(async (req, res) => {
  const { reference } = req.params;
  const tx = await one(
    `SELECT pt.*, o.order_number, o.status AS order_status, o.paid_at,
            l.id AS listing_id, l.title AS listing_title, l.type AS listing_type,
            l.price AS listing_price, l.price_unit,
            u.full_name AS seller_name, u.email AS seller_email, u.phone AS seller_phone
       FROM payment_transactions pt
       JOIN orders o ON o.id = pt.order_id
       JOIN listings l ON l.id = o.listing_id
       JOIN users u ON u.id = o.seller_id
      WHERE pt.transaction_reference = ? OR pt.dpo_trans_token = ?`,
    [reference, reference],
  );

  if (!tx) {
    throw new HttpError(404, 'Transaction reference not found.');
  }

  // If still pending, trigger live verification
  if (tx.status === 'pending' || tx.status === 'initiated') {
    const settlement = await settleTransaction(tx.dpo_trans_token, tx.transaction_reference);
    if (settlement.ok) {
      tx.status = 'paid';
      tx.order_status = 'paid';
    }
  }

  res.json({
    transaction_reference: tx.transaction_reference,
    order_number: tx.order_number,
    amount: tx.amount,
    currency_code: tx.currency_code,
    status: tx.status,
    order_status: tx.order_status,
    approval_code: tx.approval_code,
    verified_at: tx.verified_at,
    paid_at: tx.paid_at,
    listing: {
      id: tx.listing_id,
      title: tx.listing_title,
      type: tx.listing_type,
      price: tx.listing_price,
      currency: tx.price_unit,
    },
    seller: {
      name: tx.seller_name,
      email: tx.seller_email,
      phone: tx.seller_phone,
    },
  });
}));

/**
 * POST /api/payments/simulate-callback
 * Interactive development and test simulator endpoint.
 * Triggers the exact same callback & settleTransaction pipeline.
 */
router.post('/simulate-callback', asyncHandler(async (req, res) => {
  if (!config.dpo.mockGateway && process.env.NODE_ENV === 'production') {
    throw new HttpError(403, 'Mock simulation is disabled in production.');
  }

  const { transaction_reference, trans_token, outcome = 'success' } = req.body;
  requireFields({ transaction_reference }, ['transaction_reference']);

  const tx = await one(
    'SELECT * FROM payment_transactions WHERE transaction_reference = ?',
    [transaction_reference],
  );

  if (!tx) {
    throw new HttpError(404, 'Transaction reference not found.');
  }

  if (outcome === 'success') {
    const settlement = await settleTransaction(
      trans_token || tx.dpo_trans_token,
      tx.transaction_reference,
      { simulated: true, outcome: 'success' },
    );
    return res.json({ success: true, settlement });
  }

  // Simulate cancellation / failure
  await run(
    `UPDATE payment_transactions
        SET status = 'cancelled', result_code = '802', result_explanation = 'Payment cancelled by user'
      WHERE id = ?`,
    [tx.id],
  );
  await run(`UPDATE orders SET status = 'cancelled' WHERE id = ?`, [tx.order_id]);

  res.json({ success: true, status: 'cancelled' });
}));

/**
 * GET /api/payments/orders
 * Returns orders for the authenticated user (as buyer or seller).
 */
router.get('/orders', requireAuth, asyncHandler(async (req, res) => {
  const role = req.query.role === 'seller' ? 'seller' : 'buyer';
  const filterCol = role === 'seller' ? 'o.seller_id' : 'o.buyer_id';

  const orders = await query(
    `SELECT o.*,
            pt.transaction_reference, pt.status AS payment_status, pt.approval_code, pt.payment_url,
            l.title AS listing_title, l.type AS listing_type,
            (SELECT url FROM listing_images li WHERE li.listing_id = l.id ORDER BY sort_order LIMIT 1) AS listing_image,
            buyer.full_name AS buyer_name, buyer.email AS buyer_email,
            seller.full_name AS seller_name, seller.email AS seller_email
       FROM orders o
  LEFT JOIN payment_transactions pt ON pt.order_id = o.id
       JOIN listings l ON l.id = o.listing_id
       JOIN users buyer ON buyer.id = o.buyer_id
       JOIN users seller ON seller.id = o.seller_id
      WHERE ${filterCol} = ?
   ORDER BY o.created_at DESC`,
    [req.user.id],
  );

  res.json({ role, orders });
}));

/**
 * GET /api/payments/orders/:id
 * Retrieve details of a specific order.
 */
router.get('/orders/:id', requireAuth, asyncHandler(async (req, res) => {
  const orderId = toInt(req.params.id);
  const order = await one(
    `SELECT o.*,
            pt.transaction_reference, pt.status AS payment_status, pt.approval_code,
            pt.dpo_trans_token, pt.payment_url, pt.result_code, pt.result_explanation,
            l.title AS listing_title, l.type AS listing_type, l.category AS listing_category,
            buyer.full_name AS buyer_name, buyer.email AS buyer_email, buyer.phone AS buyer_phone,
            seller.full_name AS seller_name, seller.email AS seller_email, seller.phone AS seller_phone
       FROM orders o
  LEFT JOIN payment_transactions pt ON pt.order_id = o.id
       JOIN listings l ON l.id = o.listing_id
       JOIN users buyer ON buyer.id = o.buyer_id
       JOIN users seller ON seller.id = o.seller_id
      WHERE o.id = ?`,
    [orderId],
  );

  if (!order) {
    throw new HttpError(404, 'Order not found.');
  }

  // Authorization check
  if (order.buyer_id !== req.user.id && order.seller_id !== req.user.id && req.user.role !== 'admin') {
    throw new HttpError(403, 'You do not have permission to view this order.');
  }

  res.json({ order });
}));

export default router;


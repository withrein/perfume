# QPay Testing Guide

## Quick Start

### 1. Start Servers

**Backend (Terminal 1):**
```bash
cd /Users/rein/pro/perfume/backend
npm run start:dev
```
✅ Should see: `Nest application successfully started`

**Frontend (Terminal 2):**
```bash
cd /Users/rein/pro/perfume/frontend
npm run dev
```
✅ Should see: `Ready in http://localhost:3000`

---

## Test Scenario 1: Complete Payment Flow

### Step 1: Setup Test Data
1. Open http://localhost:3000
2. Register/login an account
3. Add products to cart (at least 1 item)
4. Go to http://localhost:3000/checkout

### Step 2: Create Order
1. Review order items
2. Click **"Place Order & Pay"**
3. ✅ **MODAL SHOULD OPEN** with:
   - QR Code (centered)
   - "Scan QR code with QPay app" instruction
   - Deep links to payment apps
   - "Check Payment Status" button
   - "Close" button
   - "Cancel This Payment" button

### Step 3: Test Auto-Polling
1. Watch console/network tab
2. ✅ Should see API call every 3 seconds to `/api/qpay/check/:invoiceId`
3. Status shows: `paid_amount: 0`

### Step 4: Simulate Payment Success
Since we can't actually pay with QPay in dev:

**Option A - Manual Webhook Trigger:**
```bash
curl -X POST http://localhost:4000/api/qpay/webhook \
  -H "Content-Type: application/json" \
  -d '{
    "invoice_id": "YOUR_INVOICE_ID_FROM_STEP_2",
    "payment_id": "test_payment_123",
    "payment_status": "PAID",
    "payment_amount": 25000
  }'
```

**Option B - Direct Database Update:**
```sql
UPDATE payments 
SET status = 'completed', 
    qpay_payment_id = 'test_payment_123' 
WHERE qpay_invoice_id = 'YOUR_INVOICE_ID';

UPDATE orders 
SET status = 'processing' 
WHERE id = (SELECT order_id FROM payments WHERE qpay_invoice_id = 'YOUR_INVOICE_ID');
```

### Step 5: Verify Payment Completion
1. ✅ Modal should auto-close within 3 seconds
2. ✅ Should see success toast: "Payment successful!"
3. ✅ Should redirect to `/payment/callback`
4. ✅ **MODAL SHOULD OPEN** showing:
   - Green checkmark
   - "Payment Successful!" header
   - Order number
   - "Redirecting to your orders..."
   - Auto-redirect after 3 seconds

### Step 6: Check Orders Page
1. ✅ Should land on `/orders?success=true`
2. ✅ Should see success toast
3. ✅ Order should appear with:
   - Order number
   - Date
   - Status badge: "processing" (green/secondary)
   - Order items with images
   - Total amount
   - Payment: qpay - completed

---

## Test Scenario 2: Cancel Payment

### Step 1: Create Payment
1. Go to checkout and create order (as in Test 1)
2. Modal opens with QR code

### Step 2: Cancel Payment
1. Click **"Cancel This Payment"** button (red text, bottom)
2. ✅ Should see browser confirmation: "Are you sure you want to cancel this payment? This cannot be undone."
3. Click "OK"

### Step 3: Verify Cancellation
1. ✅ Should see success toast: "Payment cancelled"
2. ✅ Modal should close
3. ✅ Return to checkout page
4. Check database: `payments.status = 'failed'`
5. Check QPay: Invoice should be cancelled

---

## Test Scenario 3: Payment Errors

### Test A: Network Error
1. Stop backend server (Ctrl+C in terminal 1)
2. Try to check payment status
3. ✅ Should see error toast: "Failed to check payment status"
4. Restart backend

### Test B: Invalid Invoice
1. Manually modify invoiceId in code to invalid
2. Try to check payment
3. ✅ Should handle error gracefully

### Test C: Payment Timeout
1. Leave modal open for 2+ minutes without payment
2. ✅ Auto-polling continues every 3 seconds
3. Can manually close or cancel

---

## Test Scenario 4: Orders Page

### Step 1: View Orders
1. Go to http://localhost:3000/orders
2. ✅ Should see list of all orders

### Step 2: Test Status Badges
Create test orders with different statuses:
- `pending` → Gray outline badge
- `processing` → Secondary badge
- `shipped` → Secondary badge
- `delivered` → Default badge (green)
- `cancelled` → Destructive badge (red)
- `failed` → Destructive badge (red)

### Step 3: Test Empty State
1. Clear all test orders from database
2. Go to /orders
3. ✅ Should see: "No orders yet" + "Start Shopping" button

---

## API Testing (Optional)

### Test Backend Endpoints:

**1. Create Invoice:**
```bash
curl -X POST http://localhost:4000/api/orders \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"items": [{"productId": 1, "quantity": 1}]}'
```

**2. Check Payment Status:**
```bash
curl http://localhost:4000/api/qpay/check/INVOICE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**3. Get Payment by Invoice:**
```bash
curl http://localhost:4000/api/qpay/payment/INVOICE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**4. Cancel Invoice:**
```bash
curl -X DELETE http://localhost:4000/api/qpay/invoice/INVOICE_ID \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**5. List Payments:**
```bash
curl -X POST http://localhost:4000/api/qpay/payments/list \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "startDate": "2026-01-01T00:00:00Z",
    "endDate": "2026-01-31T23:59:59Z",
    "pageNumber": 1,
    "pageLimit": 100
  }'
```

---

## Debugging Tips

### Check Backend Logs:
- Look for QPay API errors
- Check webhook calls
- Verify database updates

### Check Frontend Console:
- Network tab: API calls
- Console: React errors
- Toast notifications: Success/error messages

### Check Database:
```sql
-- Check payments
SELECT * FROM payments WHERE payment_method = 'qpay' ORDER BY created_at DESC LIMIT 10;

-- Check orders
SELECT * FROM orders WHERE status != 'delivered' ORDER BY created_at DESC;

-- Check recent QPay invoices
SELECT id, order_id, qpay_invoice_id, status, amount, created_at 
FROM payments 
WHERE qpay_invoice_id IS NOT NULL 
ORDER BY created_at DESC;
```

---

## Success Indicators

✅ **Payment Modal Opens** on checkout
✅ **QR Code Displays** correctly
✅ **Auto-Polling Works** (3-second interval)
✅ **Webhook Updates** payment status
✅ **Callback Modal Shows** success/failure
✅ **Auto-Redirect** to orders page
✅ **Orders Page Shows** confirmed order
✅ **Cancel Payment** works correctly
✅ **Toast Notifications** appear appropriately
✅ **No Console Errors**

---

## Common Issues & Solutions

### Issue: "QPay authentication failed"
**Solution:** Check backend .env has correct credentials:
```env
QPAY_USERNAME=GRAND_IT
QPAY_PASSWORD=gY8ljnov
```

### Issue: "Payment not found"
**Solution:** Invoice ID mismatch. Check webhook payload matches database.

### Issue: Modal doesn't open
**Solution:** Check browser console for JavaScript errors. Verify React hydration.

### Issue: Webhook not called
**Solution:** 
- Check QPay merchant settings
- Verify callback URL is accessible
- Use ngrok for local testing: `ngrok http 3000`

### Issue: Auto-polling stops
**Solution:** Check interval is cleared on component unmount.

---

## Production Deployment Checklist

- [ ] Update `.env` with production QPay credentials
- [ ] Set production callback URL in QPay dashboard
- [ ] Enable HTTPS
- [ ] Test webhook in production environment
- [ ] Set up monitoring/logging
- [ ] Configure rate limiting
- [ ] Add error alerting
- [ ] Test with real QPay payments
- [ ] Verify refund process works

---

## Support

For issues or questions:
1. Check console logs
2. Review database records
3. Verify QPay merchant account status
4. Check backend logs for API errors

---

**Happy Testing! 🎉**

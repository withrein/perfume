/**
 * QPay GRAND_IT Integration - Complete API Module
 * 
 * This module contains all 9 API endpoints for QPay payment integration.
 * Base URL: https://merchant.qpay.mn/v2
 * 
 * Collection Variables:
 * - base_url: https://merchant.qpay.mn/v2
 * - username: GRAND_IT
 * - password: gY8ljnov
 * - invoice_code: GRAND_IT_INVOICE
 * - callback_url: http://localhost:3000/qpay/callback
 * - test_invoice_id: (dynamic - set after invoice creation)
 * - access_token: (dynamic - set after authentication)
 */

const QPayAPI = {
  // Configuration
  config: {
    baseUrl: 'https://merchant.qpay.mn/v2',
    credentials: {
      username: 'GRAND_IT',
      password: 'gY8ljnov'
    },
    invoiceCode: 'GRAND_IT_INVOICE',
    callbackUrl: 'http://localhost:3000/qpay/callback'
  },

  // ============================================
  // 1. AUTHENTICATION
  // ============================================

  /**
   * Get Access Token
   * Authenticate using Basic Auth to obtain access and refresh tokens
   */
  getAccessToken: {
    name: 'Get Access Token',
    description: 'Get access token using GRAND_IT credentials',
    method: 'POST',
    url: '{{base_url}}/auth/token',
    fullUrl: 'https://merchant.qpay.mn/v2/auth/token',
    headers: [
      { key: 'Content-Type', value: 'application/json' }
    ],
    auth: {
      type: 'basic',
      basic: {
        username: '{{username}}',  // GRAND_IT
        password: '{{password}}'   // gY8ljnov
      }
    },
    body: null,
    queryParams: [],
    pathVariables: [],
    preRequestScript: null,
    testScript: `// Save access token and expiry
if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.globals.set('access_token', response.access_token);
    pm.globals.set('refresh_token', response.refresh_token);
    pm.globals.set('token_expires', Date.now() + (response.expires_in * 1000));
    console.log('✅ Access token saved:', response.access_token.substring(0, 20) + '...');
    console.log('⏰ Token expires in:', response.expires_in, 'seconds');
} else {
    console.error('❌ Authentication failed');
}`
  },

  /**
   * Refresh Token
   * Refresh the access token using the refresh token
   */
  refreshToken: {
    name: 'Refresh Token',
    description: 'Refresh access token using refresh token',
    method: 'POST',
    url: '{{base_url}}/auth/refresh',
    fullUrl: 'https://merchant.qpay.mn/v2/auth/refresh',
    headers: [],
    auth: {
      type: 'bearer',
      bearer: {
        token: '{{refresh_token}}'
      }
    },
    body: null,
    queryParams: [],
    pathVariables: [],
    preRequestScript: null,
    testScript: `if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.globals.set('access_token', response.access_token);
    pm.globals.set('token_expires', Date.now() + (response.expires_in * 1000));
    console.log('✅ Token refreshed successfully');
}`
  },

  // ============================================
  // 2. INVOICE MANAGEMENT
  // ============================================

  /**
   * Create Simple Invoice
   * Create a basic invoice with minimal required fields
   */
  createSimpleInvoice: {
    name: 'Create Simple Invoice',
    description: 'Create a simple invoice for 25,000 MNT',
    method: 'POST',
    url: '{{base_url}}/invoice',
    fullUrl: 'https://merchant.qpay.mn/v2/invoice',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,  // Uses header-based auth
    body: {
      mode: 'raw',
      language: 'json',
      raw: `{
    "invoice_code": "{{invoice_code}}",
    "sender_invoice_no": "INV_{{$timestamp}}",
    "invoice_receiver_code": "terminal",
    "invoice_description": "Test Payment - Postman",
    "amount": 25000,
    "callback_url": "{{callback_url}}"
}`,
      parsed: {
        invoice_code: '{{invoice_code}}',           // GRAND_IT_INVOICE
        sender_invoice_no: 'INV_{{$timestamp}}',    // Dynamic timestamp
        invoice_receiver_code: 'terminal',
        invoice_description: 'Test Payment - Postman',
        amount: 25000,
        callback_url: '{{callback_url}}'            // http://localhost:3000/qpay/callback
      }
    },
    queryParams: [],
    pathVariables: [],
    preRequestScript: null,
    testScript: `if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.globals.set('test_invoice_id', response.invoice_id);
    console.log('✅ Invoice created:', response.invoice_id);
    console.log('🏦 Banks available:', response.urls.length);
    console.log('📱 QR text length:', response.qr_text.length);
} else {
    console.error('❌ Invoice creation failed');
}`
  },

  /**
   * Create Detailed Invoice
   * Create a comprehensive invoice with line items, tax info, and customer data
   */
  createDetailedInvoice: {
    name: 'Create Detailed Invoice',
    description: 'Create a detailed invoice with line items and tax information',
    method: 'POST',
    url: '{{base_url}}/invoice',
    fullUrl: 'https://merchant.qpay.mn/v2/invoice',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,
    body: {
      mode: 'raw',
      language: 'json',
      raw: `{
    "invoice_code": "{{invoice_code}}",
    "sender_invoice_no": "DETAIL_{{$timestamp}}",
    "invoice_receiver_code": "terminal",
    "sender_branch_code": "MAIN",
    "invoice_description": "Detailed Invoice - Postman Test",
    "enable_expiry": false,
    "allow_partial": false,
    "allow_exceed": false,
    "amount": 50000,
    "callback_url": "{{callback_url}}",
    "sender_staff_code": "online",
    "invoice_receiver_data": {
        "register": "МН12345678",
        "name": "Test Customer",
        "email": "test@example.com",
        "phone": "99887766"
    },
    "lines": [
        {
            "tax_product_code": "6401",
            "line_description": "Test Product",
            "line_quantity": "2.00",
            "line_unit_price": "20000.00",
            "note": "Test item",
            "taxes": [
                {
                    "tax_code": "VAT",
                    "description": "НӨАТ",
                    "amount": 10000,
                    "note": "VAT 10%"
                }
            ]
        }
    ]
}`,
      parsed: {
        invoice_code: '{{invoice_code}}',
        sender_invoice_no: 'DETAIL_{{$timestamp}}',
        invoice_receiver_code: 'terminal',
        sender_branch_code: 'MAIN',
        invoice_description: 'Detailed Invoice - Postman Test',
        enable_expiry: false,
        allow_partial: false,
        allow_exceed: false,
        amount: 50000,
        callback_url: '{{callback_url}}',
        sender_staff_code: 'online',
        invoice_receiver_data: {
          register: 'МН12345678',
          name: 'Test Customer',
          email: 'test@example.com',
          phone: '99887766'
        },
        lines: [
          {
            tax_product_code: '6401',
            line_description: 'Test Product',
            line_quantity: '2.00',
            line_unit_price: '20000.00',
            note: 'Test item',
            taxes: [
              {
                tax_code: 'VAT',
                description: 'НӨАТ',
                amount: 10000,
                note: 'VAT 10%'
              }
            ]
          }
        ]
      }
    },
    queryParams: [],
    pathVariables: [],
    preRequestScript: null,
    testScript: `if (pm.response.code === 200) {
    const response = pm.response.json();
    pm.globals.set('test_invoice_id', response.invoice_id);
    console.log('✅ Detailed invoice created:', response.invoice_id);
}`
  },

  /**
   * Cancel Invoice
   * Cancel an existing unpaid invoice
   */
  cancelInvoice: {
    name: 'Cancel Invoice',
    description: 'Cancel an existing invoice',
    method: 'DELETE',
    url: '{{base_url}}/invoice/{{test_invoice_id}}',
    fullUrl: 'https://merchant.qpay.mn/v2/invoice/{invoice_id}',
    headers: [
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,
    body: null,
    queryParams: [],
    pathVariables: [
      { key: 'test_invoice_id', description: 'The invoice ID to cancel' }
    ],
    preRequestScript: null,
    testScript: null
  },

  // ============================================
  // 3. PAYMENT OPERATIONS
  // ============================================

  /**
   * Check Payment Status
   * Check the payment status for a specific invoice
   */
  checkPaymentStatus: {
    name: 'Check Payment Status',
    description: 'Check payment status for an invoice',
    method: 'POST',
    url: '{{base_url}}/payment/check',
    fullUrl: 'https://merchant.qpay.mn/v2/payment/check',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,
    body: {
      mode: 'raw',
      language: 'json',
      raw: `{
    "object_type": "INVOICE",
    "object_id": "{{test_invoice_id}}",
    "offset": {
        "page_number": 1,
        "page_limit": 100
    }
}`,
      parsed: {
        object_type: 'INVOICE',
        object_id: '{{test_invoice_id}}',
        offset: {
          page_number: 1,
          page_limit: 100
        }
      }
    },
    queryParams: [],
    pathVariables: [],
    preRequestScript: null,
    testScript: `if (pm.response.code === 200) {
    const response = pm.response.json();
    console.log('✅ Payment check successful');
    console.log('📊 Payment count:', response.count);
    console.log('💰 Paid amount:', response.paid_amount || 0, 'MNT');
    if (response.rows && response.rows.length > 0) {
        response.rows.forEach((payment, index) => {
            console.log(\`Payment \${index + 1}: \${payment.payment_status} - \${payment.payment_amount} MNT\`);
        });
    }
}`
  },

  /**
   * Get Payment Details
   * Get detailed information about a specific payment
   */
  getPaymentDetails: {
    name: 'Get Payment Details',
    description: 'Get detailed payment information by payment ID',
    method: 'GET',
    url: '{{base_url}}/payment/{{test_payment_id}}',
    fullUrl: 'https://merchant.qpay.mn/v2/payment/{payment_id}',
    headers: [
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,
    body: null,
    queryParams: [],
    pathVariables: [
      { key: 'test_payment_id', description: 'The payment ID to retrieve' }
    ],
    preRequestScript: null,
    testScript: null
  },

  /**
   * List Payments
   * List all payments for the merchant within a date range
   */
  listPayments: {
    name: 'List Payments',
    description: 'List all payments for the merchant',
    method: 'POST',
    url: '{{base_url}}/payment/list',
    fullUrl: 'https://merchant.qpay.mn/v2/payment/list',
    headers: [
      { key: 'Content-Type', value: 'application/json' },
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,
    body: {
      mode: 'raw',
      language: 'json',
      raw: `{
    "object_type": "INVOICE",
    "object_id": "{{invoice_code}}",
    "start_date": "{{$isoTimestamp}}",
    "end_date": "{{$isoTimestamp}}",
    "offset": {
        "page_number": 1,
        "page_limit": 100
    }
}`,
      parsed: {
        object_type: 'INVOICE',
        object_id: '{{invoice_code}}',      // GRAND_IT_INVOICE
        start_date: '{{$isoTimestamp}}',    // Dynamic ISO timestamp
        end_date: '{{$isoTimestamp}}',      // Dynamic ISO timestamp
        offset: {
          page_number: 1,
          page_limit: 100
        }
      }
    },
    queryParams: [],
    pathVariables: [],
    preRequestScript: null,
    testScript: null
  },

  /**
   * Refund Payment
   * Refund a completed payment
   */
  refundPayment: {
    name: 'Refund Payment',
    description: 'Refund a completed payment',
    method: 'DELETE',
    url: '{{base_url}}/payment/refund/{{test_payment_id}}',
    fullUrl: 'https://merchant.qpay.mn/v2/payment/refund/{payment_id}',
    headers: [
      { key: 'Authorization', value: 'Bearer {{access_token}}' }
    ],
    auth: null,
    body: null,
    queryParams: [],
    pathVariables: [
      { key: 'test_payment_id', description: 'The payment ID to refund' }
    ],
    preRequestScript: null,
    testScript: null
  }
};

// ============================================
// COLLECTION-LEVEL CONFIGURATION
// ============================================

const CollectionConfig = {
  name: 'QPay GRAND_IT Integration - Complete Collection',
  description: 'Complete QPay API integration for GRAND_IT merchant with all endpoints and webhook testing',
  
  // Collection-level auth (inherited by requests unless overridden)
  auth: {
    type: 'bearer',
    bearer: {
      token: '{{access_token}}'
    }
  },
  
  // Collection variables
  variables: {
    base_url: 'https://merchant.qpay.mn/v2',
    username: 'GRAND_IT',
    password: 'gY8ljnov',
    invoice_code: 'GRAND_IT_INVOICE',
    callback_url: 'http://localhost:3000/qpay/callback',
    test_invoice_id: '',
    access_token: ''
  },
  
  // Collection-level pre-request script
  preRequestScript: `// Auto-refresh token if needed
if (!pm.globals.get('access_token') || pm.globals.get('token_expires') < Date.now()) {
    console.log('Token expired or missing, will refresh...');
}`
};

// ============================================
// HELPER FUNCTIONS FOR API USAGE
// ============================================

/**
 * Build a complete request configuration for use with fetch/axios
 * @param {string} endpointKey - Key from QPayAPI object
 * @param {object} variables - Variable replacements
 * @returns {object} Request configuration
 */
function buildRequest(endpointKey, variables = {}) {
  const endpoint = QPayAPI[endpointKey];
  if (!endpoint) {
    throw new Error(`Unknown endpoint: ${endpointKey}`);
  }

  // Replace variables in URL
  let url = endpoint.fullUrl;
  Object.entries(variables).forEach(([key, value]) => {
    url = url.replace(`{${key}}`, value);
    url = url.replace(`{{${key}}}`, value);
  });

  // Build headers object
  const headers = {};
  endpoint.headers.forEach(h => {
    let value = h.value;
    Object.entries(variables).forEach(([key, val]) => {
      value = value.replace(`{{${key}}}`, val);
    });
    headers[h.key] = value;
  });

  // Build request config
  const config = {
    method: endpoint.method,
    url: url,
    headers: headers
  };

  // Add body if present
  if (endpoint.body && endpoint.body.parsed) {
    let body = JSON.stringify(endpoint.body.parsed);
    Object.entries(variables).forEach(([key, value]) => {
      body = body.replace(new RegExp(`{{${key}}}`, 'g'), value);
    });
    config.body = JSON.parse(body);
  }

  // Add auth if present
  if (endpoint.auth) {
    config.auth = endpoint.auth;
  }

  return config;
}

// Export for use in Node.js/ES modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    QPayAPI,
    CollectionConfig,
    buildRequest
  };
}

// Export for ES modules
export { QPayAPI, CollectionConfig, buildRequest };
export default QPayAPI;




QPay GRAND_IT Credentials
Variable Name	Value	Description
base_url	https://merchant.qpay.mn/v2	QPay API base URL
username	GRAND_IT	QPay merchant username
password	gY8ljnov	QPay merchant password
invoice_code	GRAND_IT_INVOICE	Invoice code for creating invoices
callback_url	http://localhost:3000/qpay/callback	Webhook callback URL
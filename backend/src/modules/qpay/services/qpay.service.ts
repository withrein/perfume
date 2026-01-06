import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { DRIZZLE } from '@/database/database.module';
import * as schema from '@/database/schema';
import { eq } from 'drizzle-orm';

interface QPayAuthResponse {
  token_type: string;
  refresh_expires_in: string;
  refresh_token: string;
  access_token: string;
  expires_in: string;
}

interface QPayInvoiceResponse {
  invoice_id: string;
  qr_text: string;
  qr_image: string;
  urls: Array<{
    name: string;
    description: string;
    logo: string;
    link: string;
  }>;
}

export interface QPayPaymentCheckResponse {
  count: number;
  paid_amount: number;
  rows: Array<{
    payment_id: string;
    payment_status: string;
    payment_currency: string;
    payment_amount: number;
    payment_wallet: string;
  }>;
}

@Injectable()
export class QPayService {
  private baseURL: string;
  private username: string;
  private password: string;
  private invoiceCode: string;
  private accessToken: string | null = null;

  constructor(
    private configService: ConfigService,
    @Inject(DRIZZLE) private db: NeonHttpDatabase<typeof schema>,
  ) {
    this.baseURL =
      this.configService.get('QPAY_BASE_URL') || 'https://merchant.qpay.mn';
    this.username = this.configService.get('QPAY_USERNAME') || '';
    this.password = this.configService.get('QPAY_PASSWORD') || '';
    this.invoiceCode = this.configService.get('QPAY_INVOICE_CODE') || '';
  }

  async authenticate(): Promise<string> {
    try {
      const response = await axios.post<QPayAuthResponse>(
        `${this.baseURL}/v2/auth/token`,
        {},
        {
          auth: {
            username: this.username,
            password: this.password,
          },
        },
      );

      this.accessToken = response.data.access_token;
      return this.accessToken;
    } catch (error) {
      throw new BadRequestException('QPay authentication failed');
    }
  }

  async createInvoice(
    orderId: number,
    amount: number,
    description: string,
    callbackUrl: string,
    customerInfo?: {
      name?: string;
      email?: string;
      phone?: string;
      register?: string;
    },
  ): Promise<QPayInvoiceResponse> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      const invoiceNumber = `ORD-${orderId}-${Date.now()}`;
      
      // Calculate VAT (10% of amount)
      const vatAmount = Math.round(amount * 0.1);

      const response = await axios.post<QPayInvoiceResponse>(
        `${this.baseURL}/v2/invoice`,
        {
          invoice_code: this.invoiceCode,
          sender_invoice_no: invoiceNumber,
          invoice_receiver_code: 'terminal',
          sender_branch_code: 'MAIN',
          invoice_description: description,
          enable_expiry: false,
          allow_partial: false,
          allow_exceed: false,
          amount: amount,
          callback_url: callbackUrl,
          sender_staff_code: 'online',
          invoice_receiver_data: customerInfo ? {
            register: customerInfo.register || '',
            name: customerInfo.name || '',
            email: customerInfo.email || '',
            phone: customerInfo.phone || '',
          } : undefined,
          lines: [
            {
              tax_product_code: '6401',
              line_description: description,
              line_quantity: '1.00',
              line_unit_price: amount.toFixed(2),
              note: `Order #${orderId}`,
              taxes: [
                {
                  tax_code: 'VAT',
                  description: 'НӨАТ',
                  amount: vatAmount,
                  note: 'VAT 10%',
                },
              ],
            },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        },
      );

      // Save invoice data to payments table
      await this.db.insert(schema.payments).values({
        orderId,
        paymentMethod: 'qpay',
        qpayInvoiceId: response.data.invoice_id,
        amount: amount.toString(),
        status: 'pending',
        paymentData: response.data,
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        // Token expired, re-authenticate and retry
        await this.authenticate();
        return this.createInvoice(orderId, amount, description, callbackUrl, customerInfo);
      }
      throw new BadRequestException('Failed to create QPay invoice');
    }
  }

  async checkPayment(invoiceId: string): Promise<QPayPaymentCheckResponse> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      const response = await axios.post<QPayPaymentCheckResponse>(
        `${this.baseURL}/v2/payment/check`,
        {
          object_type: 'INVOICE',
          object_id: invoiceId,
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        },
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await this.authenticate();
        return this.checkPayment(invoiceId);
      }
      throw new BadRequestException('Failed to check QPay payment');
    }
  }

  async handlePaymentCallback(data: {
    invoice_id: string;
    payment_id: string;
    payment_status: string;
    payment_amount: number;
  }): Promise<void> {
    // Find the payment record
    const payment = await this.db.query.payments.findFirst({
      where: eq(schema.payments.qpayInvoiceId, data.invoice_id),
    });

    if (!payment) {
      throw new BadRequestException('Payment not found');
    }

    // Update payment status
    await this.db
      .update(schema.payments)
      .set({
        qpayPaymentId: data.payment_id,
        status: data.payment_status === 'PAID' ? 'completed' : 'failed',
        paymentData: data,
      })
      .where(eq(schema.payments.qpayInvoiceId, data.invoice_id));

    // Update order status if payment is successful
    if (data.payment_status === 'PAID' && payment.orderId) {
      await this.db
        .update(schema.orders)
        .set({ status: 'processing' })
        .where(eq(schema.orders.id, payment.orderId));
    }
  }

  async getPaymentByInvoiceId(invoiceId: string) {
    return this.db.query.payments.findFirst({
      where: eq(schema.payments.qpayInvoiceId, invoiceId),
      with: {
        order: true,
      },
    });
  }

  async refreshToken(refreshToken: string): Promise<string> {
    try {
      const response = await axios.post<QPayAuthResponse>(
        `${this.baseURL}/v2/auth/refresh`,
        {},
        {
          headers: {
            Authorization: `Bearer ${refreshToken}`,
          },
        },
      );

      this.accessToken = response.data.access_token;
      return this.accessToken;
    } catch (error) {
      throw new BadRequestException('Failed to refresh QPay token');
    }
  }

  async createDetailedInvoice(
    orderId: number,
    amount: number,
    description: string,
    callbackUrl: string,
    lineItems: Array<{
      productName: string;
      quantity: number;
      unitPrice: number;
      tax?: number;
    }>,
    customerData?: {
      register?: string;
      name?: string;
      email?: string;
      phone?: string;
    },
  ): Promise<QPayInvoiceResponse> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      const invoiceNumber = `ORD-${orderId}-${Date.now()}`;

      const lines = lineItems.map((item) => ({
        line_description: item.productName,
        line_quantity: item.quantity.toFixed(2),
        line_unit_price: item.unitPrice.toFixed(2),
        taxes: item.tax
          ? [
              {
                tax_code: 'VAT',
                description: 'НӨАТ',
                amount: item.tax,
              },
            ]
          : [],
      }));

      const response = await axios.post<QPayInvoiceResponse>(
        `${this.baseURL}/v2/invoice`,
        {
          invoice_code: this.invoiceCode,
          sender_invoice_no: invoiceNumber,
          invoice_receiver_code: 'terminal',
          invoice_description: description,
          amount: amount,
          callback_url: callbackUrl,
          sender_branch_code: 'MAIN',
          sender_staff_code: 'online',
          enable_expiry: false,
          allow_partial: false,
          allow_exceed: false,
          invoice_receiver_data: customerData,
          lines: lines,
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        },
      );

      // Save invoice data to payments table
      await this.db.insert(schema.payments).values({
        orderId,
        paymentMethod: 'qpay',
        qpayInvoiceId: response.data.invoice_id,
        amount: amount.toString(),
        status: 'pending',
        paymentData: response.data,
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await this.authenticate();
        return this.createDetailedInvoice(
          orderId,
          amount,
          description,
          callbackUrl,
          lineItems,
          customerData,
        );
      }
      throw new BadRequestException('Failed to create QPay detailed invoice');
    }
  }

  async cancelInvoice(invoiceId: string): Promise<void> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      await axios.delete(`${this.baseURL}/v2/invoice/${invoiceId}`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      // Update payment status in database
      await this.db
        .update(schema.payments)
        .set({ status: 'failed' })
        .where(eq(schema.payments.qpayInvoiceId, invoiceId));
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await this.authenticate();
        return this.cancelInvoice(invoiceId);
      }
      throw new BadRequestException('Failed to cancel QPay invoice');
    }
  }

  async getPaymentDetails(paymentId: string): Promise<any> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      const response = await axios.get(
        `${this.baseURL}/v2/payment/${paymentId}`,
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        },
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await this.authenticate();
        return this.getPaymentDetails(paymentId);
      }
      throw new BadRequestException('Failed to get payment details');
    }
  }

  async listPayments(
    startDate: string,
    endDate: string,
    pageNumber = 1,
    pageLimit = 100,
  ): Promise<any> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      const response = await axios.post(
        `${this.baseURL}/v2/payment/list`,
        {
          object_type: 'INVOICE',
          object_id: this.invoiceCode,
          start_date: startDate,
          end_date: endDate,
          offset: {
            page_number: pageNumber,
            page_limit: pageLimit,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
          },
        },
      );

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await this.authenticate();
        return this.listPayments(startDate, endDate, pageNumber, pageLimit);
      }
      throw new BadRequestException('Failed to list payments');
    }
  }

  async refundPayment(paymentId: string): Promise<void> {
    if (!this.accessToken) {
      await this.authenticate();
    }

    try {
      await axios.delete(`${this.baseURL}/v2/payment/refund/${paymentId}`, {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      });

      // Update payment status in database
      await this.db
        .update(schema.payments)
        .set({ status: 'refunded' })
        .where(eq(schema.payments.qpayPaymentId, paymentId));
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        await this.authenticate();
        return this.refundPayment(paymentId);
      }
      throw new BadRequestException('Failed to refund payment');
    }
  }
}

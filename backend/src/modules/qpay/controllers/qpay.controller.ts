import { Controller, Post, Body, Get, Param, UseGuards, Delete } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { QPayService, QPayPaymentCheckResponse } from '../services/qpay.service';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';


@ApiTags('qpay')
@Controller('qpay')
export class QPayController {
  constructor(private readonly qpayService: QPayService) {}

  @Post('webhook')
  @ApiOperation({ summary: 'QPay payment webhook callback' })
  async handleWebhook(
    @Body()
    data: {
      invoice_id: string;
      payment_id: string;
      payment_status: string;
      payment_amount: number;
    },
  ) {
    await this.qpayService.handlePaymentCallback(data);
    return { success: true };
  }

  @Get('check/:invoiceId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check QPay payment status' })
  async checkPayment(@Param('invoiceId') invoiceId: string): Promise<QPayPaymentCheckResponse> {
    return this.qpayService.checkPayment(invoiceId);
  }

  @Get('payment/:invoiceId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment by invoice ID' })
  async getPayment(@Param('invoiceId') invoiceId: string) {
    return this.qpayService.getPaymentByInvoiceId(invoiceId);
  }

  @Delete('invoice/:invoiceId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel a QPay invoice' })
  async cancelInvoice(@Param('invoiceId') invoiceId: string) {
    await this.qpayService.cancelInvoice(invoiceId);
    return { success: true, message: 'Invoice cancelled successfully' };
  }

  @Get('payment-details/:paymentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment details by payment ID' })
  async getPaymentDetails(@Param('paymentId') paymentId: string) {
    return this.qpayService.getPaymentDetails(paymentId);
  }

  @Post('payments/list')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List all payments within date range' })
  async listPayments(
    @Body()
    data: {
      startDate: string;
      endDate: string;
      pageNumber?: number;
      pageLimit?: number;
    },
  ) {
    return this.qpayService.listPayments(
      data.startDate,
      data.endDate,
      data.pageNumber,
      data.pageLimit,
    );
  }

  @Delete('refund/:paymentId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Refund a payment (Admin only)' })
  async refundPayment(@Param('paymentId') paymentId: string) {
    await this.qpayService.refundPayment(paymentId);
    return { success: true, message: 'Payment refunded successfully' };
  }
}

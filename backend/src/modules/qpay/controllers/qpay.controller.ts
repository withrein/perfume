import { Controller, Post, Body, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { QPayService } from '../services/qpay.service';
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
  async checkPayment(@Param('invoiceId') invoiceId: string) {
    return this.qpayService.checkPayment(invoiceId);
  }

  @Get('payment/:invoiceId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get payment by invoice ID' })
  async getPayment(@Param('invoiceId') invoiceId: string) {
    return this.qpayService.getPaymentByInvoiceId(invoiceId);
  }
}

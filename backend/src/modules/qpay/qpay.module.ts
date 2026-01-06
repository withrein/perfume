import { Module } from '@nestjs/common';
import { QPayController } from './controllers/qpay.controller';
import { QPayService } from './services/qpay.service';

@Module({
  controllers: [QPayController],
  providers: [QPayService],
  exports: [QPayService],
})
export class QPayModule {}

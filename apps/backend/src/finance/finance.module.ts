import { Module } from '@nestjs/common';
import { MentorshipModule } from '../mentorship/mentorship.module';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';

/** Finance operations (P2-M8): read-only totals, queues, exports and statement reconciliation. */
@Module({
  imports: [MentorshipModule],
  controllers: [FinanceController],
  providers: [FinanceService],
  exports: [FinanceService],
})
export class FinanceModule {}

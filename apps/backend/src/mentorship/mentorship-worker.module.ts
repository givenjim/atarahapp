import { Module } from '@nestjs/common';
import { MentorshipBookingCoreModule } from './mentorship-booking-core.module';
import { MentorshipProcessor } from './mentorship.processor';

/** Worker side of P2-M5: the booking jobs and the payment event handlers (via the core module). */
@Module({ imports: [MentorshipBookingCoreModule], providers: [MentorshipProcessor] })
export class MentorshipWorkerModule {}

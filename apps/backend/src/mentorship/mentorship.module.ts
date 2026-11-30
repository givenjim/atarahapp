import { Module } from '@nestjs/common';
import { AdminModule } from '../admin/admin.module';
import { MediaModule } from '../media/media.module';
import { AdminMentorshipController } from './admin-mentorship.controller';
import { AdminMentorshipService } from './admin-mentorship.service';
import { AvailabilityService } from './availability.service';
import { MentorshipHooks } from './busy-slots';
import { AdminBookingsService } from './admin-bookings.service';
import { BookingHooksRegistrar } from './booking-hooks.registrar';
import { BookingService } from './booking.service';
import { MentorshipBookingCoreModule } from './mentorship-booking-core.module';
import { MentorApplicationService } from './mentor-application.service';
import { MentorToolsService } from './mentor-tools.service';
import { MentorViewsService } from './mentor-views.service';
import {
  AdminBookingsController,
  BookingsController,
  MentorBookingsController,
} from './booking.controller';
import {
  MentorApplicationController,
  MentorshipController,
  MentorToolsController,
} from './mentorship.controller';
import { MentorshipService } from './mentorship.service';

/**
 * Mentorship discovery and mentor onboarding (P2-M4): hub, directory, mentor profile, applications, mentor tools and
 * staff operations. Booking, payment and sessions (P2-M5) plug in through `MentorshipHooks`; the state machine lives in
 * `MentorshipBookingCoreModule`, shared with the worker.
 */
@Module({
  imports: [AdminModule, MediaModule, MentorshipBookingCoreModule],
  controllers: [
    MentorshipController,
    MentorApplicationController,
    MentorToolsController,
    AdminMentorshipController,
    BookingsController,
    MentorBookingsController,
    AdminBookingsController,
  ],
  providers: [
    MentorshipHooks,
    AvailabilityService,
    MentorViewsService,
    MentorshipService,
    MentorApplicationService,
    MentorToolsService,
    AdminMentorshipService,
    BookingService,
    AdminBookingsService,
    BookingHooksRegistrar,
  ],
  exports: [MentorshipHooks, AvailabilityService, AdminBookingsService],
})
export class MentorshipModule {}

import { Injectable, type OnModuleInit } from '@nestjs/common';
import { BookingService } from './booking.service';
import { MentorshipHooks } from './busy-slots';

/** Plugs the booking table into the seams P2-M4 left (busy slots, booking requests, next session). */
@Injectable()
export class BookingHooksRegistrar implements OnModuleInit {
  constructor(
    private readonly hooks: MentorshipHooks,
    private readonly bookings: BookingService,
  ) {}

  onModuleInit(): void {
    this.hooks.registerBusySlots({
      busySlots: (mentorId, from, to) => this.bookings.busySlots(mentorId, from, to),
    });
    this.hooks.registerBookingRequests({
      list: (mentorUserId, page) => this.bookings.mentorRequests(mentorUserId, page),
    });
    this.hooks.registerNextSession({ nextSession: (userId) => this.bookings.nextSession(userId) });
  }
}

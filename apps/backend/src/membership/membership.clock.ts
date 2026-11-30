import { Injectable } from '@nestjs/common';

/**
 * The membership module's notion of "now". Production always answers the real time. Tests call `travelTo` to move the
 * lifecycle forward (renewal reminder, grace, expiry) without waiting; `reset` returns to real time.
 */
@Injectable()
export class MembershipClock {
  private fixed: Date | null = null;

  now(): Date {
    return this.fixed ? new Date(this.fixed) : new Date();
  }

  travelTo(date: Date): void {
    this.fixed = new Date(date);
  }

  reset(): void {
    this.fixed = null;
  }
}

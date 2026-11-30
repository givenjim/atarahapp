import { Module } from '@nestjs/common';
import { AdminMembershipController } from './admin-membership.controller';
import { AdminMembershipService } from './admin-membership.service';
import { MembershipCoreModule } from './membership-core.module';
import { MembershipController } from './membership.controller';

/** Atarah Pro (P2-M2): member actions, scholarships and the staff console. Logic is in `MembershipCoreModule`. */
@Module({
  imports: [MembershipCoreModule],
  controllers: [MembershipController, AdminMembershipController],
  providers: [AdminMembershipService],
  exports: [MembershipCoreModule],
})
export class MembershipModule {}

import { Module } from '@nestjs/common';
import { CreativeModule } from '../creative/creative.module';
import { MembershipCoreModule } from '../membership/membership-core.module';
import { IdentityModule } from '../identity/identity.module';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';
import { DeletionService } from './deletion.service';
import { ExportService } from './export.service';
import { PrivacyService, TwoStepService } from './privacy-twostep-membership.service';

/** Settings: account, privacy, security, export, deletion and the membership view (P1-M11). */
@Module({
  imports: [IdentityModule, CreativeModule, MembershipCoreModule],
  controllers: [AccountController],
  providers: [AccountService, PrivacyService, TwoStepService, ExportService, DeletionService],
  exports: [AccountService, ExportService, DeletionService],
})
export class AccountModule {}

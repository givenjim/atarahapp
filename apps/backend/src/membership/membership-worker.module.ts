import { Module } from '@nestjs/common';
import { MembershipCoreModule } from './membership-core.module';
import { MembershipLifecycleProcessor } from './membership-lifecycle.processor';

/** Worker side of membership: the lifecycle job on the `membership` queue. */
@Module({ imports: [MembershipCoreModule], providers: [MembershipLifecycleProcessor] })
export class MembershipWorkerModule {}

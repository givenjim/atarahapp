import { Module } from '@nestjs/common';
import { CvModule } from '../cv/cv.module';
import { MediaModule } from '../media/media.module';
import { OpportunitiesModule } from '../opportunities/opportunities.module';
import { PublicWebController } from './public-web.controller';
import { PublicWebService } from './public-web.service';

/** Read-only public data for the public web (P3-M4). */
@Module({
  imports: [CvModule, MediaModule, OpportunitiesModule],
  controllers: [PublicWebController],
  providers: [PublicWebService],
})
export class PublicWebModule {}

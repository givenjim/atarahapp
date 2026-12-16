import { Global, Module } from '@nestjs/common';
import { DevOutbox, LogSmsProvider, SmtpEmailProvider } from './dev-providers';
import { AppConfigService } from '../config/app-config.service';
import { AfricasTalkingSmsProvider } from './africastalking-sms.provider';
import { guardEmail, guardSms } from '../resilience/guarded-providers';
import { EMAIL_PROVIDER, SMS_PROVIDER } from './messaging';

@Global()
@Module({
  providers: [
    DevOutbox,
    SmtpEmailProvider,
    LogSmsProvider,
    AfricasTalkingSmsProvider,
    {
      provide: EMAIL_PROVIDER,
      inject: [SmtpEmailProvider],
      useFactory: (p: SmtpEmailProvider) => guardEmail(p),
    },
    {
      provide: SMS_PROVIDER,
      inject: [AppConfigService, LogSmsProvider, AfricasTalkingSmsProvider],
      useFactory: (c: AppConfigService, log: LogSmsProvider, at: AfricasTalkingSmsProvider) =>
        guardSms(c.smsProvider === 'africastalking' ? at : log),
    },
  ],
  exports: [DevOutbox, EMAIL_PROVIDER, SMS_PROVIDER],
})
export class MessagingModule {}

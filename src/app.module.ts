import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { RedisModule } from './redis/redis.module';
import { OtpModule } from './otp/otp.module';
import { MailModule } from './mail/mail.module';
import { AuthModule } from './auth/auth.module';
import { EventsModule } from './events/events.module';
import { AdminModule } from './admin/admin.module';
import { CompleteprofiledetailsModule } from './completeprofiledetails/completeprofiledetails.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    RedisModule,
    OtpModule,
    MailModule,
    AuthModule,
    EventsModule,
    AdminModule,
    CompleteprofiledetailsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

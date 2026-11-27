import { Global, Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { PrismaModule } from "../prisma/prisma.module";
import { MailProcessor } from "./mail.processor";
import { MailService } from "./mail.service";
import { MAIL_QUEUE } from "./mail.types";

@Global()
@Module({
    imports: [
        PrismaModule,
        BullModule.forRootAsync({
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => {
                const url = new URL(config.get<string>("REDIS_URL") ?? "redis://localhost:6379");
                return {
                    connection: {
                        host: url.hostname,
                        port: Number(url.port || 6379),
                        username: url.username || undefined,
                        password: url.password ? decodeURIComponent(url.password) : undefined,
                    },
                };
            },
        }),
        BullModule.registerQueueAsync({
            name: MAIL_QUEUE,
            imports: [ConfigModule],
            inject: [ConfigService],
            useFactory: (config: ConfigService) => ({
                defaultJobOptions: {
                    attempts: Number(config.get("MAIL_ATTEMPTS") ?? 5),
                    backoff: { type: "exponential", delay: Number(config.get("MAIL_BACKOFF_MS") ?? 2000) },
                    removeOnComplete: { age: 3600, count: 1000 },
                    removeOnFail: { age: 7 * 24 * 3600 },
                },
            }),
        }),
    ],
    providers: [MailService, MailProcessor],
    exports: [MailService],
})
export class MailModule { }

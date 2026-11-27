import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Job, UnrecoverableError } from "bullmq";
import { Resend } from "resend";
import { PrismaService } from "../prisma/prisma.service";
import { MAIL_QUEUE, MailJob } from "./mail.types";
import { renderMail } from "./render";

@Processor(MAIL_QUEUE, { concurrency: 5 })
export class MailProcessor extends WorkerHost {
    private readonly logger = new Logger(MailProcessor.name);
    private readonly resend: Resend | null;
    private readonly from: string;
    private readonly consoleMode: boolean;

    constructor(private readonly config: ConfigService, private readonly prisma: PrismaService) {
        super();
        const apiKey = this.config.get<string>("RESEND_API_KEY");
        this.consoleMode = !apiKey || this.config.get("MAIL_MODE") === "console";
        this.resend = this.consoleMode ? null : new Resend(apiKey);
        this.from = this.config.get<string>("MAIL_FROM") ?? "Alumni Meet <onboarding@resend.dev>";
        if (this.consoleMode) this.logger.warn("Mail is in console mode: emails are logged, not sent");
    }

    async process(job: Job<MailJob>) {
        const mail = job.data;
        const { subject, html, text } = await renderMail(mail);

        if (this.consoleMode) {
            if (mail.type === "otp") console.log(`[mail:console] OTP for ${mail.to}: ${mail.code}`);
            else console.log(`[mail:console] ${mail.type} -> ${mail.to}: ${subject}`);
            return;
        }

        const { error } = await this.resend!.emails.send({ from: this.from, to: mail.to, subject, html, text });
        if (!error) return;

        const status = (error as { statusCode?: number | null }).statusCode ?? null;
        const permanent = status !== null && status >= 400 && status < 500 && status !== 429;
        if (permanent) throw new UnrecoverableError(`${error.name}: ${error.message}`);
        throw new Error(`${error.name}: ${error.message}`);
    }

    @OnWorkerEvent("failed")
    async onFailed(job: Job<MailJob> | undefined, err: Error) {
        if (!job) return;
        const attempts = job.opts.attempts ?? 1;
        const exhausted = job.attemptsMade >= attempts || err instanceof UnrecoverableError;
        this.logger.warn(`mail ${job.name} to ${job.data.to} failed (${job.attemptsMade}/${attempts}): ${err.message}`);
        if (!exhausted) return;

        this.logger.error(`mail ${job.name} to ${job.data.to} gave up: ${err.message}`);
        if (job.data.type === "otp") {
            await this.prisma.user.updateMany({ where: { email: job.data.to }, data: { needsManualVerification: true } });
        }
    }
}

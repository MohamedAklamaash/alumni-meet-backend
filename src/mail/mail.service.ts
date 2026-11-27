import { Injectable } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { MAIL_QUEUE, MailJob } from "./mail.types";

@Injectable()
export class MailService {
    constructor(@InjectQueue(MAIL_QUEUE) private readonly queue: Queue<MailJob>) { }

    async enqueue(job: MailJob) {
        await this.queue.add(job.type, job);
    }
}

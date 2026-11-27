import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { createHash, randomInt, timingSafeEqual } from "crypto";
import Redis from "ioredis";
import { REDIS } from "../redis/redis.module";

export type OtpScope = "verify" | "reset";

const TTL_SECONDS = 10 * 60;
const COOLDOWN_SECONDS = 30;
const MAX_ATTEMPTS = 5;

const digest = (code: string) => createHash("sha256").update(code).digest();

@Injectable()
export class OtpService {
    constructor(@Inject(REDIS) private readonly redis: Redis) { }

    private key(kind: "code" | "attempts" | "cooldown", scope: OtpScope, email: string) {
        return `otp:${kind}:${scope}:${email.trim().toLowerCase()}`;
    }

    async issue(scope: OtpScope, email: string): Promise<string> {
        const cooldown = await this.redis.set(this.key("cooldown", scope, email), "1", "EX", COOLDOWN_SECONDS, "NX");
        if (cooldown === null) {
            throw new HttpException("Please wait a moment before requesting another code", HttpStatus.TOO_MANY_REQUESTS);
        }
        const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
        await this.redis
            .multi()
            .set(this.key("code", scope, email), digest(code).toString("hex"), "EX", TTL_SECONDS)
            .del(this.key("attempts", scope, email))
            .exec();
        return code;
    }

    async verify(scope: OtpScope, email: string, code: string): Promise<boolean> {
        const attemptsKey = this.key("attempts", scope, email);
        const attempts = await this.redis.incr(attemptsKey);
        if (attempts === 1) await this.redis.expire(attemptsKey, TTL_SECONDS);
        if (attempts > MAX_ATTEMPTS) {
            await this.redis.del(this.key("code", scope, email));
            throw new HttpException("Too many attempts. Request a new code.", HttpStatus.TOO_MANY_REQUESTS);
        }

        const stored = await this.redis.get(this.key("code", scope, email));
        if (!stored) return false;

        const expected = Buffer.from(stored, "hex");
        const given = digest(code);
        if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;

        await this.redis.del(this.key("code", scope, email), attemptsKey);
        return true;
    }
}

export type MailJob =
    | { type: "otp"; to: string; code: string; purpose: "verify" | "reset" }
    | { type: "welcome"; to: string; name: string }
    | { type: "event-registration"; to: string; name: string; eventName: string; about: string };

export const MAIL_QUEUE = "mail";

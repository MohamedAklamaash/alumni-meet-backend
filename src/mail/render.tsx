import { render } from "@react-email/render";
import { MailJob } from "./mail.types";
import { EventRegistrationEmail, eventRegistrationSubject } from "./templates/EventRegistrationEmail";
import { OtpEmail, otpSubject } from "./templates/OtpEmail";
import { WelcomeEmail, welcomeSubject } from "./templates/WelcomeEmail";

export type Rendered = { subject: string; html: string; text: string };

export async function renderMail(job: MailJob): Promise<Rendered> {
    switch (job.type) {
        case "otp": {
            const el = <OtpEmail code={job.code} purpose={job.purpose} />;
            return { subject: otpSubject(job.purpose), html: await render(el), text: await render(el, { plainText: true }) };
        }
        case "welcome": {
            const el = <WelcomeEmail name={job.name} />;
            return { subject: welcomeSubject(), html: await render(el), text: await render(el, { plainText: true }) };
        }
        case "event-registration": {
            const el = <EventRegistrationEmail name={job.name} eventName={job.eventName} about={job.about} />;
            return { subject: eventRegistrationSubject(job.eventName), html: await render(el), text: await render(el, { plainText: true }) };
        }
    }
}

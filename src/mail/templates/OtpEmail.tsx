import { Section, Text } from "@react-email/components";
import { brand, colors, fonts } from "../brand";
import { Heading, Layout, Muted, Paragraph } from "./Layout";

const copy = {
    verify: {
        subject: "Confirm your email",
        title: "Confirm your email",
        intro: (event: string) => `Use this code to finish creating your account for ${event}.`,
    },
    reset: {
        subject: "Reset your password",
        title: "Reset your password",
        intro: () => "Use this code to choose a new password for your account.",
    },
} as const;

export const otpSubject = (purpose: "verify" | "reset") => `${copy[purpose].subject} - ${brand().eventName}`;

export function OtpEmail({ code, purpose }: { code: string; purpose: "verify" | "reset" }) {
    const b = brand();
    const c = copy[purpose];
    return (
        <Layout preview={`Your code is ${code}`}>
            <Heading>{c.title}</Heading>
            <Paragraph>{c.intro(b.eventName)}</Paragraph>
            <Section style={{ margin: "26px 0", padding: "22px 12px", textAlign: "center", backgroundColor: "#f7f5f2", border: `1px solid ${colors.line}`, borderRadius: 16 }}>
                <Text style={{ margin: 0, fontFamily: fonts.body, fontSize: 40, lineHeight: "44px", letterSpacing: "0.32em", paddingLeft: "0.32em", fontWeight: 600, color: colors.ink }}>{code}</Text>
            </Section>
            <Muted>This code expires in 10 minutes. Never share it with anyone.</Muted>
            <Muted>
                {purpose === "verify"
                    ? "If you did not try to register, you can safely ignore this email."
                    : "If you did not ask for a password reset, you can safely ignore this email. Your password has not changed."}
            </Muted>
        </Layout>
    );
}

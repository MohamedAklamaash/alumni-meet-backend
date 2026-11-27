import { Body, Button as EmailButton, Container, Head, Hr, Html, Link, Preview, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";
import { brand, colors, fonts } from "../brand";

export function Layout({ preview, children }: { preview: string; children: ReactNode }) {
    const b = brand();
    return (
        <Html lang="en">
            <Head />
            <Preview>{preview}</Preview>
            <Body style={{ margin: 0, padding: "32px 12px", backgroundColor: colors.paper, fontFamily: fonts.body, color: colors.text }}>
                <Container style={{ maxWidth: 560, margin: "0 auto" }}>
                    <Section style={{ backgroundColor: colors.ink, borderRadius: "20px 20px 0 0", padding: "28px 36px 24px" }}>
                        <Text style={{ margin: 0, fontFamily: fonts.display, fontSize: 30, lineHeight: "34px", color: colors.paper }}>
                            Alumni <span style={{ fontStyle: "italic", color: colors.clay }}>Meet</span>
                        </Text>
                        <Text style={{ margin: "8px 0 0", fontFamily: fonts.body, fontWeight: 600, fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase", color: colors.clay }}>
                            Special edition &nbsp;/&nbsp; {b.specialEdition}
                        </Text>
                    </Section>
                    <Section style={{ height: 3, backgroundColor: colors.clay, fontSize: 0, lineHeight: "3px" }}>&nbsp;</Section>

                    <Section style={{ backgroundColor: colors.card, padding: "36px 36px 32px", borderRadius: "0 0 20px 20px", border: `1px solid ${colors.line}`, borderTop: "none" }}>
                        {children}
                    </Section>

                    <Section style={{ padding: "22px 12px 0", textAlign: "center" }}>
                        <Text style={{ margin: 0, fontSize: 12, lineHeight: "18px", color: colors.muted }}>
                            {b.institution}
                            <br />
                            {b.department}
                        </Text>
                        {b.supportEmail && (
                            <Text style={{ margin: "8px 0 0", fontSize: 12, color: colors.muted }}>
                                Questions? <Link href={`mailto:${b.supportEmail}`} style={{ color: colors.brick }}>{b.supportEmail}</Link>
                            </Text>
                        )}
                    </Section>
                </Container>
            </Body>
        </Html>
    );
}

export const Heading = ({ children }: { children: ReactNode }) => (
    <Text style={{ margin: "0 0 14px", fontFamily: fonts.display, fontSize: 34, lineHeight: "38px", fontWeight: 400, color: colors.ink }}>{children}</Text>
);

export const Paragraph = ({ children }: { children: ReactNode }) => (
    <Text style={{ margin: "0 0 16px", fontSize: 16, lineHeight: "26px", color: colors.text }}>{children}</Text>
);

export const Muted = ({ children }: { children: ReactNode }) => (
    <Text style={{ margin: "0 0 8px", fontSize: 13, lineHeight: "20px", color: colors.muted }}>{children}</Text>
);

export const Button = ({ href, children }: { href: string; children: ReactNode }) => (
    <EmailButton href={href} style={{ display: "inline-block", backgroundColor: colors.brick, color: colors.card, fontSize: 15, fontWeight: 600, textDecoration: "none", padding: "14px 28px", borderRadius: 999 }}>
        {children}
    </EmailButton>
);

export const Rule = () => <Hr style={{ border: "none", borderTop: `1px solid ${colors.line}`, margin: "26px 0" }} />;

export const Detail = ({ label, value }: { label: string; value: string }) => (
    <td style={{ padding: "0 24px 0 0", verticalAlign: "top" }}>
        <Text style={{ margin: 0, fontFamily: fonts.body, fontWeight: 600, fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase", color: colors.brick }}>{label}</Text>
        <Text style={{ margin: "4px 0 0", fontSize: 15, lineHeight: "22px", color: colors.ink, fontWeight: 600 }}>{value}</Text>
    </td>
);

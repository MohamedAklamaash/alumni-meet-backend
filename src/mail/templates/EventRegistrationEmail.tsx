import { colors, brand } from "../brand";
import { Button, Heading, Layout, Paragraph, Rule } from "./Layout";
import { Section, Text } from "@react-email/components";

const pretty = (name: string) => name.replace(/_/g, " ");

export const eventRegistrationSubject = (eventName: string) => `You are in for ${pretty(eventName)} - ${brand().eventName}`;

export function EventRegistrationEmail({ name, eventName, about }: { name: string; eventName: string; about: string }) {
    const b = brand();
    return (
        <Layout preview={`Your spot for ${pretty(eventName)} is confirmed`}>
            <Heading>You are in, {name.split(" ")[0]}.</Heading>
            <Paragraph>Your spot for the following event at the {b.eventName} is confirmed.</Paragraph>
            <Section style={{ margin: "22px 0", padding: "20px 24px", backgroundColor: "#f7f5f2", border: `1px solid ${colors.line}`, borderLeft: `4px solid ${colors.clay}`, borderRadius: 12 }}>
                <Text style={{ margin: 0, fontSize: 20, fontWeight: 600, color: colors.ink }}>{pretty(eventName)}</Text>
                <Text style={{ margin: "6px 0 0", fontSize: 15, lineHeight: "23px", color: colors.muted }}>{about}</Text>
            </Section>
            <Rule />
            <Button href={`${b.appUrl}/dashboard`}>View your events</Button>
        </Layout>
    );
}

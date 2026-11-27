import { brand } from "../brand";
import { Button, Detail, Heading, Layout, Paragraph, Rule } from "./Layout";

export const welcomeSubject = () => `You are registered - ${brand().eventName}`;

export function WelcomeEmail({ name }: { name: string }) {
    const b = brand();
    return (
        <Layout preview={`See you on ${b.eventDate}`}>
            <Heading>Welcome back, {name.split(" ")[0]}.</Heading>
            <Paragraph>
                Your registration for the {b.eventName} is complete. This year we are also celebrating {b.specialEdition}, and we would love to see your whole batch there.
            </Paragraph>
            <table role="presentation" cellPadding={0} cellSpacing={0} style={{ margin: "22px 0 8px" }}>
                <tbody>
                    <tr>
                        <Detail label="When" value={b.eventDate} />
                        <Detail label="Where" value={b.venue} />
                    </tr>
                </tbody>
            </table>
            <Rule />
            <Paragraph>Next, pick the events you want to take part in and tell us what you plan to sing.</Paragraph>
            <Button href={`${b.appUrl}/dashboard`}>Open your dashboard</Button>
        </Layout>
    );
}

export const brand = () => ({
    eventName: process.env.EVENT_NAME ?? "Alumni Meet",
    eventDate: process.env.EVENT_DATE_TEXT ?? "the event day",
    venue: process.env.EVENT_VENUE ?? "PSG College of Technology, Coimbatore",
    institution: process.env.INSTITUTION ?? "PSG College of Technology",
    department: process.env.DEPARTMENT ?? "Department of Applied Mathematics and Computational Sciences",
    specialEdition: process.env.SPECIAL_EDITION ?? "25 years of Software Engineering",
    appUrl: (process.env.APP_URL ?? "http://localhost:5173").replace(/\/$/, ""),
    supportEmail: process.env.SUPPORT_EMAIL ?? "",
});

export const colors = {
    ink: "#1b1a1d",
    ink2: "#26252a",
    clay: "#d9737e",
    brick: "#8e1f2f",
    paper: "#f7f5f2",
    card: "#ffffff",
    text: "#1b1a1d",
    muted: "#66625e",
    line: "#ddd8d0",
};

export const fonts = {
    display: "Fraunces, Georgia, 'Times New Roman', serif",
    body: "Figtree, 'Helvetica Neue', Arial, sans-serif",
};

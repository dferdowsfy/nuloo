
export const sendEmail = async ({ to, subject, html, text }: { to: string; subject: string; html: string; text?: string }) => {
    const RESEND_API_KEY = "re_j4eGdgsd_J5iWKCBkPmN3muzc8s3ca7qy";

    try {
        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${RESEND_API_KEY}`
            },
            body: JSON.stringify({
                from: "Nuloo <onboarding@resend.dev>", // Using default Resend sender for testing
                to: [to],
                subject: subject,
                html: html,
                text: text || html.replace(/<[^>]*>/g, '')
            })
        });

        if (!response.ok) {
            const error = await response.json();
            console.error("Resend API Error:", error);
            throw new Error(error.message || "Failed to send email");
        }

        return await response.json();
    } catch (error) {
        console.error("Email sending failed:", error);
        throw error;
    }
};

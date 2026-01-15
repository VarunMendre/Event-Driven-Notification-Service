import { Resend } from 'resend';
import dotenv from 'dotenv';
dotenv.config();

const resend = new Resend(process.env.RESEND_API_KEY);

export const sendEmail = async (event) => {
    // We get the email from the event data you send in Postman
    const toEmail = event.data.email || 'delivered@resend.dev'; // Resend allows 'delivered@resend.dev' for testing

    console.log(`📡 [RESEND] Sending real email to: ${toEmail}`);

    const { data, error } = await resend.emails.send({
        from: 'onboarding@resend.dev', // Default sender for free accounts
        to: toEmail,
        subject: `Notification: ${event.action}`,
        html: `<p>Identity: <strong>${event.eventId}</strong></p>
               <p>The action <strong>${event.action}</strong> was triggered from <strong>${event.source}</strong>.</p>`
    });

    if (error) {
        throw new Error(`Resend Error: ${error.message}`);
    }

    console.log(`✅ [RESEND] Email sent! ID: ${data.id}`);
    return true;
};
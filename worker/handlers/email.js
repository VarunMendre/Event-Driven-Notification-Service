import { Resend } from 'resend';
import { config } from "../../config/config.js";

const resend = new Resend(config.email.apiKey);

export const sendEmail = async (event) => {
    // We get the email from the event data you send in Postman
    const toEmail = event.data.email || 'delivered@resend.dev'; 

    console.log(`📡 [RESEND] Sending real email to: ${toEmail}`);

    const { data, error } = await resend.emails.send({
        from: config.email.from,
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
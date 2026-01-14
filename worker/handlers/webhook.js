export const sendWebhook = async (event) => {
    console.log(`📡 [WEBHOOK] Pinging delivery target for event: ${event.eventId}`);

    if (Math.random() < 0.2) {
        throw new Error('Webhook target gave 500 Internal Server Error');
    }

    console.log(`✅ [WEBHOOK] Delivery confirmed!`);
    return true;
}
import { connectQueue } from "../queue/rabbitmq.js";
import { sendEmail } from "./handlers/email.js";      
import { sendWebhook } from "./handlers/webhook.js";  
import pool from "../db/postgres.js";                 


const startWorker = async () => {
    const { channel } = await connectQueue();

    console.log('👷 Worker is active and waiting for messages...');

    // Every time a message arrives in 'notification.main'...
    channel.consume("notification.main", async (msg) => {
        if (msg !== null) {
            const event = JSON.parse(msg.content.toString());

            const {eventId, deliveryTargets} = event;
            console.log(`📥 Received event: ${eventId}`);

            try {
                // 1 Idempotency check

                const res = await pool.query('SELECT status FROM events WHERE event_id = $1', [eventId]);

                if (res.rows[0]?.status === 'COMPLETED') {
                    console.log(`⏭️ Event ${eventId} already processed. Skipping...`);
                    return channel.ack(msg);
                }

                // 2. Process the targets (email/webhook etc..)

                for (const target of deliveryTargets) {
                    try {
                        if (target === 'email') await sendEmail(event);
                        if (target === 'webhook') await sendWebhook(event);
                        await pool.query(
                            'INSERT INTO notification_logs (event_id, channel, status) VALUES ($1, $2, $3)',
                            [eventId, target, 'SUCCESS']
                        );
                    } catch (error) {
                        console.error(`⚠️ ${target} failed:`, error.message);
                        await pool.query(
                            'INSERT INTO notification_logs (event_id, channel, status, error_message) VALUES ($1, $2, $3, $4)',
                            [eventId, target, 'FAILED', error.message]
                        );

                        throw error;
                    }
                }

                // 3. Final Step: Mark Event as COMPLETED

                await pool.query('UPDATE events SET status = $1, updated_at = NOW() WHERE event_id = $2', ['COMPLETED', eventId]);
                channel.ack(msg);
                console.log(`✅ [WORKER] Event processed successfully: ${event.eventId}`);
            } catch (error) {
                console.error(`❌ [WORKER] Failed to process event: ${event.eventId}`, error);

                // 🔴 NACK (Negative Acknowledge) - tells RabbitMQ we failed
                setTimeout(() => {
                    channel.nack(msg, false, true);
                }, 1000);
            }
        }


    });
};

startWorker();
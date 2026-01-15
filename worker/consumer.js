import { connectQueue } from "../queue/rabbitmq.js";
import { sendEmail } from "./handlers/email.js";
import pool from "../db/postgres.js";
import { config } from "../config/config.js";

const handlerRegistry = {
    'email': sendEmail
};

const startWorker = async () => {
    const { channel } = await connectQueue();
    const { main, dlx } = config.rabbitmq.queues;

    console.log('👷 Worker is active and waiting for messages...');

    channel.consume(config.rabbitmq.queues.main, async (msg) => {
        if (msg !== null) {
            const event = JSON.parse(msg.content.toString());
            const { eventId, deliveryTargets } = event;
            console.log(`📥 Received event: ${eventId}`);

            try {
                // 1. Idempotency check
                const res = await pool.query('SELECT status FROM events WHERE event_id = $1', [eventId]);
                if (res.rows[0]?.status === 'COMPLETED') {
                    console.log(`⏭️ Event ${eventId} already processed. Skipping...`);
                    return channel.ack(msg);
                }

                // 2. Process targets using Registry (Strategy Pattern)
                for (const target of deliveryTargets) {
                    const handler = handlerRegistry[target];
                    if (!handler) {
                        console.warn(`⚠️ No handler found for target: ${target}`);
                        continue;
                    }

                    try {
                        await handler(event);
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

                // 3. Mark COMPLETED
                await pool.query('UPDATE events SET status = $1, updated_at = NOW() WHERE event_id = $2', ['COMPLETED', eventId]);
                channel.ack(msg);
                console.log(`✅ [WORKER] Event processed successfully: ${eventId}`);

            } catch (error) {
                console.error(`❌ [WORKER] Failed to process event: ${eventId}`, error);

                // 4. RETRY LOGIC (Using Config)
                const retryRes = await pool.query('SELECT retry_count FROM events WHERE event_id = $1', [eventId]);
                const currentRetries = retryRes.rows[0]?.retry_count || 0;
                const { maxRetries, retryDelayBase } = config.worker;

                if (currentRetries < maxRetries) {
                    const newCount = currentRetries + 1;
                    await pool.query('UPDATE events SET retry_count = $1 WHERE event_id = $2', [newCount, eventId]);
                    console.log(`🔄 Retrying event ${eventId} (Attempt ${newCount}/${maxRetries})...`);

                    setTimeout(() => channel.nack(msg, false, true), retryDelayBase * newCount);
                } else {
                    console.error(`⛔ Max retries reached for ${eventId}. Moving to DLQ.`);
                    await pool.query('UPDATE events SET status = $1 WHERE event_id = $2', ['FAILED', eventId]);
                    channel.nack(msg, false, false);
                }
            }
        }
    });
};

startWorker();
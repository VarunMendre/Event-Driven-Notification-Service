import pool from "../../db/postgres.js";
import { publishToQueue } from "../../queue/rabbitmq.js";
import { config } from "../../config/config.js";

export const createEventEntry = async (eventData) => {
    const { eventId, type, source, action, data } = eventData;

    const query = `
        INSERT INTO events (event_id, type, source, action, payload, status)
        VALUES ($1, $2, $3, $4, $5, 'PENDING')
        RETURNING *;
    `;

    const values = [eventId, type, source, action, JSON.stringify(data || {})];
    const res = await pool.query(query, values);

    // After saving to DB, publish to Queue
    await publishToQueue(config.rabbitmq.queues.main, eventData);

    return res.rows[0];
};

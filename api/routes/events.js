import express from "express";
import { v4 as uuidv4 } from "uuid";
import pool from "../../db/postgres.js";
import Joi from 'joi';
import { publishToQueue } from '../../queue/rabbitmq.js';

const router = express.Router();

router.post("/", async (req, res) => {
    try {
        const { type, source, action, data, deliveryTargets } = req.body;

        // 1. Generate a Unique ID for this event
        const eventId = uuidv4();

        const schema = Joi.object({
            type: Joi.string().required(),
            source: Joi.string().required(),
            action: Joi.string().required(),
            data: Joi.object().optional(),
            deliveryTargets: Joi.array().items(Joi.string().valid('email', 'webhook')).required()
        });
        const { error } = schema.validate(req.body);
        if (error) return res.status(400).json({ status: 'error', message: error.details[0].message });

        const query = `
             INSERT INTO events (event_id, type, source, action, payload, status)
            VALUES ($1, $2, $3, $4, $5, 'PENDING')
            RETURNING *;
        `;

        const values = [eventId, type, source, action, JSON.stringify(data || {})];
        await pool.query(query, values);

        // 3. TODO: Publish to RabbitMQ 
        await publishToQueue('notification.main', {
            eventId,
            type,
            source,
            action,
            data,
            deliveryTargets
        });
        // 4. Respond immediately to the user
        res.status(202).json({
            message: 'Event accepted and queued',
            eventId: eventId
        });

    } catch (error) {
        console.error('❌ Error processing event:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

export default router;
import { v4 as uuidv4 } from "uuid";
import * as eventService from "../services/eventService.js";

export const createEvent = async (req, res) => {
    try {
        const { type, source, action, data, deliveryTargets } = req.body;
        const eventId = uuidv4();

        const eventData = { eventId, type, source, action, data, deliveryTargets };

        await eventService.createEventEntry(eventData);

        res.status(202).json({
            message: 'Event accepted and queued',
            eventId: eventId
        });

    } catch (error) {
        console.error('❌ Controller Error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

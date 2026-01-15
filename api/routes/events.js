import express from "express";
import * as eventController from "../controllers/eventController.js";
import { validate } from "../middleware/validate.js";
import { eventSchema } from "../schemas/eventSchema.js";

const router = express.Router();

// The route is now extremely clean and readable!
router.post("/",
    validate(eventSchema),
    eventController.createEvent
);

export default router;
import express from 'express';
import dotenv from 'dotenv';
import eventRoutes from './routes/events.js';
import { connectQueue } from '../queue/rabbitmq.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware to understand JSON data sent to us
app.use(express.json());

// Tell the app to use our event routes
app.use('/events', eventRoutes);

// A simple home route to check if API is alive
app.get('/', (req, res) => {
    res.send('Notification API is Running! 🚀');
});

app.listen(PORT, async () => {
    console.log(`✅ API Service running on http://localhost:${PORT}`);
    await connectQueue(); // plug into rabbitMQ
});
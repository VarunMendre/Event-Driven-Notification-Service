import amqp from "amqplib";
import dotenv from "dotenv";
import { config } from "../config/config.js";
dotenv.config();

let connection = null;
let channel = null;

export const connectQueue = async () => {
    try {
        connection = await amqp.connect(config.rabbitmq.url);
        channel = await connection.createChannel();

        const { dlx } = config.rabbitmq.exchanges;
        const { dlq, main } = config.rabbitmq.queues;
        const { deadLetter } = config.rabbitmq.keys;

        await channel.assertExchange(dlx, 'direct');
        await channel.assertQueue(dlq, { durable: true });
        await channel.bindQueue(dlq, dlx, deadLetter);

        await channel.assertQueue(main, {
            durable: true,
            arguments: {
                'x-dead-letter-exchange': dlx,
                'x-dead-letter-routing-key': deadLetter
            }
        });

        console.log("✅ RabbitMQ connected with DLQ (Lost & Found) protection");
        return { connection, channel };
    } catch (error) {
        console.error("❌ RabbitMQ connection error:", error);
        process.exit(-1);
    }
}

export const publishToQueue = async (queueName, message) => {
    try {
        if (!channel) await connectQueue();
        channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
            persistent: true
        });
        console.log(`✉️ Message sent to ${queueName}`);
    } catch (error) {
        console.error("❌ Failed to send message to queue:", error);
    }
};
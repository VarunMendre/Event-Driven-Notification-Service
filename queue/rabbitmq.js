import amqp from "amqplib";
import dotenv from "dotenv";
dotenv.config();

let connection = null;
let channel = null;

export const connectQueue = async () => {
    try {
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await connection.createChannel();

        // 1. Create the "Dead Letter" Exchange and Queue (The Lost & Found Bin)
        const deadLetterExchange = 'notification.dlx';
        const deadLetterQueue = 'notification.dlq';

        await channel.assertExchange(deadLetterExchange, 'direct');
        await channel.assertQueue(deadLetterQueue, { durable: true });
        await channel.bindQueue(deadLetterQueue, deadLetterExchange, 'dead-letter-key');

        // 2. Create the Main Queue with DLQ settings
        // This tells RabbitMQ: "If a message is rejected forever, send it to the DLX"
        await channel.assertQueue("notification.main", {
            durable: true,
            arguments: {
                'x-dead-letter-exchange': deadLetterExchange,
                'x-dead-letter-routing-key': 'dead-letter-key'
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
import amqp from "amqplib"
import dotenv from "dotenv"
dotenv.config()

let connection = null;
let channel = null;

export const connectQueue = async () => {
    try {
        // Connect to the RabbitMQ Post Office
        connection = await amqp.connect(process.env.RABBITMQ_URL);
        channel = await connection.createChannel();

        // Create the "Mailbox" (Queue) for our events
        await channel.assertQueue("notification.main", { durable: true });

        console.log("✅ RabbitMQ connected and queue created");
        return { connection, channel };
    } catch (error) {
        console.error("❌ RabbitMQ connection error:", error);
        process.exit(-1);
    }
}


export const publishToQueue = async (queueName, message) => {
    try {
        if (!channel) await connectQueue();

        // Send the message as a "buffer" (its a special data format for RabbitMQ)

        channel.sendToQueue(queueName, Buffer.from(JSON.stringify(message)), {
            persistent: true // Ensure message survives a RabbitMQ crash
        });

        console.log(`✉️ Message sent to ${queueName}`);
    } catch (error) {
        console.error("❌ Failed to send message to queue:", error);
    }
}
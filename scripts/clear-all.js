import pool from "../db/postgres.js";
import { connectQueue } from "../queue/rabbitmq.js";
import { config } from "../config/config.js";

const clearAll = async () => {
    console.log("🧹 Starting system cleanup...");

    try {
        // 1. Clean Database
        console.log("💾 Clearing PostgreSQL tables...");
        await pool.query("TRUNCATE TABLE notification_logs, events CASCADE;");
        console.log("✅ Database tables truncated.");

        // 2. Clean RabbitMQ
        console.log("✉️ Purging RabbitMQ queues...");
        const { channel, connection } = await connectQueue();
        
        const { main, dlq } = config.rabbitmq.queues;
        
        await channel.purgeQueue(main);
        await channel.purgeQueue(dlq);
        
        console.log(`✅ Queues '${main}' and '${dlq}' purged.`);

        await connection.close();
        console.log("💪 Cleanup finished successfully!");
        process.exit(0);

    } catch (error) {
        console.error("❌ Cleanup failed:", error);
        process.exit(1);
    }
};

clearAll();

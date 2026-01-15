export const config = {
    rabbitmq: {
        url: process.env.RABBITMQ_URL,
        queues: {
            main: 'notification.main',
            dlq: 'notification.dlq'
        },
        exchanges: {
            dlx: 'notification.dlx'
        },
        keys: {
            deadLetter: 'dead-letter-key'
        }
    },
    worker: {
        maxRetries: 3,
        retryDelayBase: 3000
    },
    email: {
        apiKey: process.env.RESEND_API_KEY,
        from: 'onboarding@resend.dev'
    }
};

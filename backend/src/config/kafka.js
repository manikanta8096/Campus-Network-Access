'use strict';

// Silence the noisy KafkaJS v2 partitioner warning
process.env.KAFKAJS_NO_PARTITIONER_WARNING = '1';

const { Kafka } = require('kafkajs');
const logger = require('../utils/logger');

const kafka = new Kafka({
    clientId: 'campus-wifi-portal',
    brokers: [process.env.KAFKA_BROKER || 'localhost:9092'],
    retry: {
        initialRetryTime: 1000,
        retries: 3,             // Limit retries so startup is fast
        factor: 2,
    },
    connectionTimeout: 3000,    // Give up quickly so server starts fast
});

const producer = kafka.producer();
let isConnected = false;

/**
 * Connect to Kafka in background — NEVER blocks server startup.
 * Retries every 30 seconds if Kafka is not ready yet.
 */
async function connectKafka() {
    const tryConnect = async () => {
        try {
            await producer.connect();
            isConnected = true;
            logger.info('✅ Kafka Producer connected successfully');
        } catch (err) {
            isConnected = false;
            logger.warn(`⚠️  Kafka not available (${err.message}) — audit logs will be skipped. Retrying in 30s...`);
            // Retry silently in background — does NOT crash the server
            setTimeout(tryConnect, 30000);
        }
    };
    // Fire and forget — server starts immediately
    tryConnect();
}

async function publishEvent(topic, message) {
    if (!isConnected) return; // Skip silently — no Kafka = no problem
    try {
        await producer.send({
            topic,
            messages: [{ value: JSON.stringify(message) }],
        });
    } catch (err) {
        isConnected = false; // Mark as disconnected so future calls skip
        logger.warn(`Failed to publish to Kafka topic ${topic}: ${err.message}`);
    }
}

module.exports = { kafka, connectKafka, publishEvent };


const { WebSocket, WebSocketServer } = require('ws');
const http = require('http');
const crypto = require('crypto');

const CONFIG = {
  TARGET_URL: process.env.TARGET_URL || 'ws://localhost:8000/ws',
  DURATION: parseInt(process.env.DURATION) || 60,
  CONCURRENT_USERS: parseInt(process.env.USERS) || 10,
  RAMP_UP_TIME: parseInt(process.env.RAMP_UP) || 10,
  MESSAGE_INTERVAL: parseInt(process.env.INTERVAL) || 1000,
};

const stats = {
  totalConnections: 0,
  successfulConnections: 0,
  failedConnections: 0,
  totalMessages: 0,
  successfulMessages: 0,
  failedMessages: 0,
  latencies: [],
  errors: [],
  startTime: null,
  endTime: null,
};

function generateClientId() {
  return crypto.randomBytes(16).toString('hex');
}

function createMockAudioChunk() {
  const size = 24000 * 2;
  const buffer = Buffer.alloc(size);
  for (let i = 0; i < size; i += 2) {
    const sample = Math.sin(i / 1000) * 32767;
    buffer.writeInt16LE(Math.floor(sample), i);
  }
  return buffer.toString('base64');
}

function calculateLatency(startTime, endTime) {
  return endTime - startTime;
}

async function simulateUser(userId) {
  const clientId = generateClientId();
  const wsUrl = `${CONFIG.TARGET_URL}/${clientId}`;

  return new Promise((resolve) => {
    const startTime = Date.now();
    stats.totalConnections++;

    const ws = new WebSocket(wsUrl);

    ws.on('open', () => {
      stats.successfulConnections++;
      console.log(`[User ${userId}] Connected`);

      ws.send(JSON.stringify({
        type: 'configure',
        persona_prompt: 'You are a helpful assistant for load testing.',
        voice_id: 'EN-NAT-FEMALE-1',
      }));

      const sendAudioChunk = () => {
        if (Date.now() - startTime > CONFIG.DURATION * 1000) {
          ws.close();
          resolve();
          return;
        }

        const msgStartTime = Date.now();
        stats.totalMessages++;

        const audioChunk = createMockAudioChunk();
        ws.send(JSON.stringify({
          type: 'audio_chunk',
          audio_data: audioChunk,
        }));

        setTimeout(() => {
          ws.send(JSON.stringify({
            type: 'end_speech',
          }));
        }, 100);

        stats.latencies.push(calculateLatency(msgStartTime, Date.now()));
        stats.successfulMessages++;

        setTimeout(sendAudioChunk, CONFIG.MESSAGE_INTERVAL);
      };

      setTimeout(sendAudioChunk, (userId / CONFIG.CONCURRENT_USERS) * CONFIG.RAMP_UP_TIME * 1000);
    });

    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        if (message.type === 'response') {
          console.log(`[User ${userId}] Received response`);
        }
      } catch (e) {
        stats.errors.push({ userId, error: 'Failed to parse message' });
      }
    });

    ws.on('error', (error) => {
      stats.failedConnections++;
      stats.errors.push({ userId, error: error.message });
      console.error(`[User ${userId}] Error:`, error.message);
      resolve();
    });

    ws.on('close', () => {
      console.log(`[User ${userId}] Disconnected`);
      resolve();
    });
  });
}

function calculatePercentile(arr, p) {
  const sorted = arr.sort((a, b) => a - b);
  const index = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[index] || 0;
}

function printResults() {
  const duration = (stats.endTime - stats.startTime) / 1000;

  console.log('\n' + '='.repeat(60));
  console.log('LOAD TEST RESULTS');
  console.log('='.repeat(60));
  console.log(`Duration: ${duration}s`);
  console.log(`Concurrent Users: ${CONFIG.CONCURRENT_USERS}`);
  console.log('');
  console.log('Connection Stats:');
  console.log(`  Total: ${stats.totalConnections}`);
  console.log(`  Successful: ${stats.successfulConnections}`);
  console.log(`  Failed: ${stats.failedConnections}`);
  console.log(`  Success Rate: ${((stats.successfulConnections / stats.totalConnections) * 100).toFixed(2)}%`);
  console.log('');
  console.log('Message Stats:');
  console.log(`  Total: ${stats.totalMessages}`);
  console.log(`  Successful: ${stats.successfulMessages}`);
  console.log(`  Failed: ${stats.failedMessages}`);
  console.log(`  Throughput: ${(stats.successfulMessages / duration).toFixed(2)} msg/s`);
  console.log('');
  console.log('Latency Stats (ms):');
  console.log(`  Min: ${Math.min(...stats.latencies)}`);
  console.log(`  Max: ${Math.max(...stats.latencies)}`);
  console.log(`  Avg: ${(stats.latencies.reduce((a, b) => a + b, 0) / stats.latencies.length).toFixed(2)}`);
  console.log(`  P50: ${calculatePercentile(stats.latencies, 50)}`);
  console.log(`  P90: ${calculatePercentile(stats.latencies, 90)}`);
  console.log(`  P95: ${calculatePercentile(stats.latencies, 95)}`);
  console.log(`  P99: ${calculatePercentile(stats.latencies, 99)}`);
  console.log('');
  console.log('Errors:', stats.errors.length);
  if (stats.errors.length > 0) {
    console.log('First 5 errors:', stats.errors.slice(0, 5));
  }
  console.log('='.repeat(60));
}

async function runLoadTest() {
  console.log('Starting load test...');
  console.log(`Target: ${CONFIG.TARGET_URL}`);
  console.log(`Users: ${CONFIG.CONCURRENT_USERS}`);
  console.log(`Duration: ${CONFIG.DURATION}s`);
  console.log('');

  stats.startTime = Date.now();

  const users = [];
  for (let i = 0; i < CONFIG.CONCURRENT_USERS; i++) {
    users.push(simulateUser(i + 1));
  }

  await Promise.all(users);

  stats.endTime = Date.now();
  printResults();
}

runLoadTest().catch(console.error);

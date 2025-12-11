import express from 'express';

const router = express.Router();

// Store connected SSE clients
const clients: Set<express.Response> = new Set();

// Store recent logs (keep last 100)
const recentLogs: Array<{ timestamp: string; message: string; level: string }> = [];
const MAX_LOGS = 100;

// Function to broadcast log to all connected clients
export function broadcastLog(message: string, level: 'info' | 'success' | 'warning' | 'error' = 'info') {
  const logEntry = {
    timestamp: new Date().toISOString(),
    message,
    level
  };
  
  // Store in recent logs
  recentLogs.push(logEntry);
  if (recentLogs.length > MAX_LOGS) {
    recentLogs.shift();
  }
  
  // Broadcast to all connected clients
  const data = `data: ${JSON.stringify(logEntry)}\n\n`;
  clients.forEach(client => {
    try {
      client.write(data);
    } catch {
      clients.delete(client);
    }
  });
}

// SSE endpoint for log streaming
router.get('/stream', (req, res) => {
  // Set headers for SSE
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  
  // Send initial connection message
  res.write(`data: ${JSON.stringify({ timestamp: new Date().toISOString(), message: '🔌 Connected to log stream', level: 'info' })}\n\n`);
  
  // Send recent logs
  recentLogs.forEach(log => {
    res.write(`data: ${JSON.stringify(log)}\n\n`);
  });
  
  // Add client to set
  clients.add(res);
  
  // Keep-alive: Send a comment every 15 seconds to prevent Heroku H12 timeout
  const keepAliveInterval = setInterval(() => {
    try {
      res.write(': keepalive\n\n');
    } catch {
      clearInterval(keepAliveInterval);
      clients.delete(res);
    }
  }, 15000);
  
  // Remove client on disconnect
  req.on('close', () => {
    clearInterval(keepAliveInterval);
    clients.delete(res);
  });
});

// GET endpoint to fetch recent logs (for initial load)
router.get('/recent', (req, res) => {
  res.json(recentLogs);
});

// POST endpoint to clear logs
router.post('/clear', (req, res) => {
  recentLogs.length = 0;
  broadcastLog('🗑️ Logs cleared', 'info');
  res.json({ success: true });
});

export default router;

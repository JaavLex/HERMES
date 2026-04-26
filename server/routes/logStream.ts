import express from 'express';
import { authenticateToken, AuthRequest } from '../utils/auth.js';
import { requireAdmin } from '../utils/requireAdmin.js';
import { requireSudo } from '../utils/sudoMode.js';

const router = express.Router();

router.use(authenticateToken, requireAdmin);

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
  // Set headers for SSE. CORS handling is delegated to the global cors()
  // middleware in server/index.ts — never override Access-Control-Allow-Origin
  // with '*' here, since this endpoint is admin-gated and uses cookies.
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering
  
  // Flush headers immediately
  res.flushHeaders();
  
  // Send initial connection message
  res.write(`data: ${JSON.stringify({ timestamp: new Date().toISOString(), message: '🔌 Connected to log stream', level: 'info' })}\n\n`);
  
  // Send recent logs
  recentLogs.forEach(log => {
    res.write(`data: ${JSON.stringify(log)}\n\n`);
  });
  
  // Add client to set
  clients.add(res);
  
  // Keep-alive comment every 10s to hold the SSE connection open through
  // proxies and load balancers that would otherwise idle-close it.
  const keepAliveInterval = setInterval(() => {
    if (!res.writableEnded) {
      try {
        res.write(': keepalive\n\n');
        console.log('Sent SSE keepalive');
      } catch (err) {
        console.error('SSE keepalive failed:', err);
        clearInterval(keepAliveInterval);
        clients.delete(res);
      }
    } else {
      clearInterval(keepAliveInterval);
      clients.delete(res);
    }
  }, 10000);
  
  // Remove client on disconnect
  req.on('close', () => {
    console.log('SSE client disconnected');
    clearInterval(keepAliveInterval);
    clients.delete(res);
  });
  
  req.on('error', (err) => {
    console.error('SSE connection error:', err);
    clearInterval(keepAliveInterval);
    clients.delete(res);
  });
});

// GET endpoint to fetch recent logs (for initial load)
router.get('/recent', (req, res) => {
  res.json(recentLogs);
});

// POST endpoint to clear logs. Destructive — requires sudo elevation.
router.post('/clear', requireSudo, (req: AuthRequest, res) => {
  recentLogs.length = 0;
  broadcastLog(`🗑️ Logs cleared by ${req.user?.email ?? 'unknown admin'}`, 'info');
  res.json({ success: true });
});

export default router;

const express = require('express');
const cors = require('cors');
const { Expo } = require('expo-server-sdk');
const { Pool } = require('pg');

const app = express();
const expo = new Expo();

app.use(cors());
app.use(express.json());

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS push_tokens (
      id SERIAL PRIMARY KEY,
      token TEXT UNIQUE NOT NULL,
      device_id TEXT,
      platform TEXT,
      user_id TEXT,
      topics TEXT[] DEFAULT '{}',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      last_used_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      is_valid BOOLEAN DEFAULT TRUE
    )
  `);
  console.log('Database initialized');
}

app.post('/api/push/register', async (req, res) => {
  try {
    const { token, deviceId, platform, userId, topics } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Push token is required' });
    }

    if (!Expo.isExpoPushToken(token)) {
      return res.status(400).json({ error: 'Invalid Expo push token' });
    }

    await pool.query(
      `INSERT INTO push_tokens (token, device_id, platform, user_id, topics, last_used_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (token) DO UPDATE SET
         device_id = EXCLUDED.device_id,
         platform = EXCLUDED.platform,
         user_id = EXCLUDED.user_id,
         topics = EXCLUDED.topics,
         last_used_at = CURRENT_TIMESTAMP,
         is_valid = TRUE`,
      [token, deviceId || null, platform || null, userId || null, topics || []]
    );

    res.json({ success: true, message: 'Token registered' });
  } catch (error) {
    console.error('Error registering token:', error);
    res.status(500).json({ error: 'Failed to register token' });
  }
});

app.delete('/api/push/unregister', async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Push token is required' });
    }

    await pool.query('DELETE FROM push_tokens WHERE token = $1', [token]);
    res.json({ success: true, message: 'Token unregistered' });
  } catch (error) {
    console.error('Error unregistering token:', error);
    res.status(500).json({ error: 'Failed to unregister token' });
  }
});

app.post('/api/push/send', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'];
    if (apiKey !== process.env.PUSH_API_KEY) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { title, body, data, targetTokens, topic } = req.body;

    if (!title || !body) {
      return res.status(400).json({ error: 'Title and body are required' });
    }

    let tokens;
    if (targetTokens && targetTokens.length > 0) {
      tokens = targetTokens;
    } else if (topic) {
      const result = await pool.query(
        'SELECT token FROM push_tokens WHERE is_valid = TRUE AND $1 = ANY(topics)',
        [topic]
      );
      tokens = result.rows.map(r => r.token);
    } else {
      const result = await pool.query(
        'SELECT token FROM push_tokens WHERE is_valid = TRUE'
      );
      tokens = result.rows.map(r => r.token);
    }

    if (tokens.length === 0) {
      return res.json({ success: true, sent: 0, message: 'No registered tokens' });
    }

    const messages = tokens
      .filter(token => Expo.isExpoPushToken(token))
      .map(token => ({
        to: token,
        sound: 'default',
        title,
        body,
        data: data || {},
      }));

    const chunks = expo.chunkPushNotifications(messages);
    const tickets = [];

    for (const chunk of chunks) {
      try {
        const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
        tickets.push(...ticketChunk);
      } catch (error) {
        console.error('Error sending chunk:', error);
      }
    }

    const successCount = tickets.filter(t => t.status === 'ok').length;
    const errorCount = tickets.filter(t => t.status === 'error').length;

    const invalidTokens = [];
    tickets.forEach((ticket, index) => {
      if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
        if (messages[index]?.to) {
          invalidTokens.push(messages[index].to);
        }
      }
    });

    if (invalidTokens.length > 0) {
      await pool.query(
        'UPDATE push_tokens SET is_valid = FALSE WHERE token = ANY($1)',
        [invalidTokens]
      );
    }

    res.json({
      success: true,
      sent: successCount,
      failed: errorCount,
      total: tokens.length,
    });
  } catch (error) {
    console.error('Error sending notifications:', error);
    res.status(500).json({ error: 'Failed to send notifications' });
  }
});

app.get('/api/push/stats', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'];
    if (apiKey !== process.env.PUSH_API_KEY) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const result = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE is_valid = TRUE) as valid,
        COUNT(*) FILTER (WHERE is_valid = FALSE) as invalid,
        COUNT(DISTINCT platform) as platforms
      FROM push_tokens
    `);

    const platformBreakdown = await pool.query(`
      SELECT platform, COUNT(*) as count 
      FROM push_tokens 
      WHERE is_valid = TRUE 
      GROUP BY platform
    `);

    res.json({
      total: parseInt(result.rows[0].total),
      valid: parseInt(result.rows[0].valid),
      invalid: parseInt(result.rows[0].invalid),
      platforms: platformBreakdown.rows,
    });
  } catch (error) {
    console.error('Error getting stats:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3001;

initDB().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Push notification server running on port ${PORT}`);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

/**
 * Express Server — serves the chat UI and handles /api/chat requests.
 */
import express from 'express';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { routeIntent } from './router.js';
import { runBinance } from './skills/binance.js';
import { runOKX } from './skills/okx.js';
import { formatResponse } from './formatter.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: resolve(__dirname, '../.env') });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.static(resolve(__dirname, '../public')));

// ─── Chat API ──────────────────────────────────────────────────────────────

app.post('/api/chat', async (req, res) => {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
        return res.status(400).json({ error: 'Message is required' });
    }

    console.log(`\n[Chat] User: "${message}"`);

    try {
        // 1. Route intent
        const route = routeIntent(message);
        console.log(`[Chat] Route:`, JSON.stringify({ source: route.source, command: route.command, intent: route.intent }));

        // 2. If it's just info (no API call needed), return immediately
        if (route.source === 'info') {
            return res.json({
                reply: route.display,
                intent: route.intent,
                source: 'info',
                thinking: route.display,
            });
        }

        // 3. Execute skill
        let rawData;
        if (route.source === 'binance') {
            rawData = await runBinance(route.command, route.args);
        } else if (route.source === 'okx') {
            rawData = await runOKX(route.command, route.args);
        }

        // 4. Format response
        const reply = formatResponse(route.intent, rawData);

        console.log(`[Chat] Reply: ${reply.slice(0, 100)}...`);

        return res.json({
            reply,
            intent: route.intent,
            source: route.source,
            thinking: route.display,
        });

    } catch (error) {
        console.error(`[Chat] Error:`, error.message);
        return res.json({
            reply: `⚠️ Something went wrong: ${error.message}\n\nPlease try a different query.`,
            intent: 'error',
            source: 'error',
            thinking: 'Error processing request',
        });
    }
});

// ─── Health ────────────────────────────────────────────────────────────────

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', uptime: process.uptime() });
});

// ─── Start ─────────────────────────────────────────────────────────────────

app.listen(PORT, () => {
    console.log(`\n🤖 Crypto Chatbot running at http://localhost:${PORT}`);
    console.log(`   Press Ctrl+C to stop\n`);
});

/**
 * Intent Router — maps user natural language to skill commands.
 * Uses keyword matching (no LLM needed).
 */

// Chain name → chainId mapping
const CHAIN_MAP = {
    'bsc': '56', 'bnb': '56', 'binance': '56',
    'ethereum': '1', 'eth': '1',
    'base': '8453',
    'solana': 'CT_501', 'sol': 'CT_501',
    'xlayer': '196', 'x layer': '196', 'x-layer': '196',
    'polygon': '137', 'matic': '137',
    'arbitrum': '42161', 'arb': '42161',
};

// Detect chain from message
function detectChain(msg) {
    const lower = msg.toLowerCase();
    for (const [name, id] of Object.entries(CHAIN_MAP)) {
        if (lower.includes(name)) return { name, id };
    }
    return null;
}

// Extract token name/symbol from message
function extractToken(msg) {
    // Match quoted strings first
    const quoted = msg.match(/["']([^"']+)["']/);
    if (quoted) return quoted[1];

    // Match contract addresses
    const addr = msg.match(/0x[a-fA-F0-9]{40}/);
    if (addr) return addr[0];

    // Match uppercase token symbols (2-10 chars)
    const symbols = msg.match(/\b[A-Z]{2,10}\b/g);
    const stopWords = new Set(['THE', 'FOR', 'AND', 'BSC', 'ETH', 'IS', 'ON', 'WHAT', 'HOW', 'GET', 'SHOW', 'CHECK', 'FIND', 'USD', 'OK']);
    if (symbols) {
        const filtered = symbols.filter(s => !stopWords.has(s));
        if (filtered.length > 0) return filtered[0];
    }

    // Try to extract after common prepositions
    const after = msg.match(/(?:of|for|about|price|search|find|audit|check)\s+(\w+)/i);
    if (after) return after[1];

    return null;
}

/**
 * Route a user message to the appropriate skill + command.
 * Returns: { source: 'okx'|'binance', command: string, args: string[], intent: string, display: string }
 */
export function routeIntent(message) {
    const msg = message.toLowerCase().trim();
    const chain = detectChain(msg);
    const token = extractToken(message);

    // ─── Token Audit ───
    if (msg.includes('audit') || msg.includes('safe') || msg.includes('scam') || msg.includes('honeypot') || msg.includes('rug')) {
        const address = message.match(/0x[a-fA-F0-9]{40}/)?.[0];
        if (address) {
            const chainId = chain?.id || '56';
            return {
                source: 'binance', command: 'token-audit',
                args: [address, '--chain', chainId],
                intent: 'token-audit', display: `🛡️ Auditing contract ${address.slice(0, 8)}... on chain ${chainId}`
            };
        }
        return { source: 'info', intent: 'token-audit', display: '🛡️ Please provide a contract address to audit (e.g., "audit 0x1234...")' };
    }

    // ─── Smart Money / Signals ───
    if (msg.includes('smart money') || msg.includes('whale') || msg.includes('signal')) {
        const chainId = chain?.id || '56';
        if (msg.includes('signal')) {
            return {
                source: 'binance', command: 'trading-signal',
                args: ['--chain', chainId],
                intent: 'trading-signal', display: `📡 Fetching trading signals on chain ${chainId}...`
            };
        }
        return {
            source: 'binance', command: 'market-rank',
            args: ['smart-money', '--chain', chainId],
            intent: 'smart-money', display: `🐋 Smart money inflow on chain ${chainId}...`
        };
    }

    // ─── Trending / Rankings ───
    if (msg.includes('trending') || msg.includes('hot') || msg.includes('top') || msg.includes('rank')) {
        const chainId = chain?.id || '56';
        let rankType = 'trending';
        if (msg.includes('social') || msg.includes('hype') || msg.includes('buzz')) rankType = 'social';
        if (msg.includes('meme')) rankType = 'meme';
        if (msg.includes('pnl') || msg.includes('leaderboard') || msg.includes('trader')) rankType = 'pnl';

        return {
            source: 'binance', command: 'market-rank',
            args: [rankType, '--chain', chainId],
            intent: 'market-rank', display: `🔥 Fetching ${rankType} rankings on chain ${chainId}...`
        };
    }

    // ─── Meme Rush ───
    if (msg.includes('meme') && (msg.includes('rush') || msg.includes('pulse') || msg.includes('launch'))) {
        const chainId = chain?.id || '56';
        return {
            source: 'binance', command: 'meme-rush',
            args: ['--chain', chainId],
            intent: 'meme-rush', display: `🚀 Meme token Pulse rankings on chain ${chainId}...`
        };
    }

    // ─── Address/Wallet Info ───
    if ((msg.includes('address') || msg.includes('wallet') || msg.includes('portfolio') || msg.includes('balance')) && message.match(/0x[a-fA-F0-9]{40}/)) {
        const address = message.match(/0x[a-fA-F0-9]{40}/)[0];
        const chainId = chain?.id || '56';
        return {
            source: 'binance', command: 'address-info',
            args: [address, '--chain', chainId],
            intent: 'address-info', display: `👛 Checking wallet ${address.slice(0, 8)}... on chain ${chainId}...`
        };
    }

    // ─── Token Price ───
    if (msg.includes('price') || msg.includes('how much') || msg.includes('worth') || msg.includes('cost')) {
        if (token) {
            // Use OKX for OKB and X Layer tokens
            if (token.toUpperCase() === 'OKB' || chain?.name === 'xlayer') {
                return {
                    source: 'okx', command: 'market',
                    args: ['price', '--token', token, '--chain', chain?.id || '196'],
                    intent: 'token-price', display: `💰 Checking ${token} price via OKX...`
                };
            }
            // Use Binance for everything else
            const chainId = chain?.id || '56,8453,CT_501';
            return {
                source: 'binance', command: 'token-search',
                args: [token, '--chain', chainId],
                intent: 'token-price', display: `💰 Searching ${token} price via Binance...`
            };
        }
        return { source: 'info', intent: 'token-price', display: '💰 Which token would you like to check? (e.g., "price of BNB")' };
    }

    // ─── Token Search ───
    if (msg.includes('search') || msg.includes('find') || msg.includes('look up') || msg.includes('info') || msg.includes('about')) {
        if (token) {
            const chainId = chain?.id || '56,8453,CT_501';
            return {
                source: 'binance', command: 'token-search',
                args: [token, '--chain', chainId],
                intent: 'token-search', display: `🔍 Searching for ${token}...`
            };
        }
        return { source: 'info', intent: 'token-search', display: '🔍 What token would you like to search for?' };
    }

    // ─── Token Metadata ───
    if (msg.includes('metadata') || msg.includes('social') || msg.includes('links') || msg.includes('website')) {
        const address = message.match(/0x[a-fA-F0-9]{40}/)?.[0];
        if (address) {
            const chainId = chain?.id || '56';
            return {
                source: 'binance', command: 'token-metadata',
                args: [address, '--chain', chainId],
                intent: 'token-metadata', display: `📋 Fetching metadata for ${address.slice(0, 8)}...`
            };
        }
    }

    // ─── Swap (OKX) ───
    if (msg.includes('swap') || msg.includes('trade') || msg.includes('exchange') || msg.includes('convert')) {
        return { source: 'info', intent: 'swap', display: '🔄 Swap functionality requires wallet connection. Use the OKX onchainos CLI directly for swap quotes.' };
    }

    // ─── Fallback: try token search if we detected a token ───
    if (token && token.length >= 2) {
        return {
            source: 'binance', command: 'token-search',
            args: [token, '--chain', '56,8453,CT_501'],
            intent: 'token-search', display: `🔍 Looking up ${token}...`
        };
    }

    // ─── Default help ───
    return {
        source: 'info', intent: 'help',
        display: `🤖 I can help you with:
• **Price Check** — "What's the price of BNB?"
• **Token Search** — "Search for PEPE"
• **Trending** — "What's trending on BSC?"
• **Smart Money** — "Smart money inflow on Ethereum"
• **Token Audit** — "Audit 0x1234..."
• **Meme Rankings** — "Top meme tokens"
• **Trading Signals** — "Show trading signals"

Just ask naturally!`
    };
}

/**
 * Response Formatter — converts raw JSON API responses to readable chat messages.
 */

export function formatResponse(intent, data) {
    try {
        switch (intent) {
            case 'token-price':
            case 'token-search':
                return formatTokenSearch(data);
            case 'market-rank':
                return formatMarketRank(data);
            case 'smart-money':
                return formatSmartMoney(data);
            case 'token-audit':
                return formatTokenAudit(data);
            case 'trading-signal':
                return formatTradingSignal(data);
            case 'meme-rush':
                return formatMemeRush(data);
            case 'address-info':
                return formatAddressInfo(data);
            case 'token-metadata':
                return formatTokenMetadata(data);
            default:
                return formatRaw(data);
        }
    } catch (e) {
        console.error('[Formatter] Error:', e);
        return formatRaw(data);
    }
}

// ─── Formatters ────────────────────────────────────────────────────────────

function formatTokenSearch(data) {
    if (data?.raw) return data.raw;
    const tokens = data?.data;
    if (!Array.isArray(tokens) || tokens.length === 0) {
        return '❌ No tokens found. Try a different search term.';
    }

    const top = tokens.slice(0, 5);
    let result = `🔍 **Found ${tokens.length} token(s)**\n\n`;

    for (const t of top) {
        const price = parseFloat(t.price || 0);
        const change = parseFloat(t.percentChange24h || 0);
        const vol = parseFloat(t.volume24h || 0);
        const mcap = parseFloat(t.marketCap || 0);
        const changeIcon = change >= 0 ? '📈' : '📉';

        result += `**${t.symbol || t.name}** (${t.chainId})\n`;
        result += `💰 Price: $${formatNum(price)}\n`;
        result += `${changeIcon} 24h: ${change >= 0 ? '+' : ''}${change.toFixed(2)}%\n`;
        result += `📊 Volume: $${formatBig(vol)} · MCap: $${formatBig(mcap)}\n`;
        if (t.liquidity) result += `💧 Liquidity: $${formatBig(parseFloat(t.liquidity))}\n`;
        if (t.contractAddress) result += `📝 \`${t.contractAddress.slice(0, 10)}...${t.contractAddress.slice(-6)}\`\n`;
        result += '\n';
    }
    return result.trim();
}

function formatMarketRank(data) {
    if (data?.raw) return data.raw;

    // Social hype format
    const leaderboard = data?.data?.leaderBoardList;
    if (leaderboard) {
        let result = '🔥 **Social Hype Leaderboard**\n\n';
        for (const [i, item] of leaderboard.slice(0, 8).entries()) {
            const meta = item.metaInfo || {};
            const market = item.marketInfo || {};
            const social = item.socialHypeInfo || {};
            const change = market.priceChange || 0;
            const changeIcon = change >= 0 ? '📈' : '📉';
            const hype = social.socialHype || 0;
            result += `**${i + 1}. ${meta.symbol}** ${changeIcon} ${change >= 0 ? '+' : ''}${change.toFixed(2)}%`;
            result += ` · Buzz: ${formatBig(hype)}`;
            result += ` · [${social.sentiment || 'N/A'}]\n`;
            if (social.socialSummaryBriefTranslated) {
                result += `   💬 _${social.socialSummaryBriefTranslated}_\n`;
            }
            result += '\n';
        }
        return result.trim();
    }

    // Unified rank format (trending, etc.)
    const tokens = data?.data?.tokens;
    if (Array.isArray(tokens)) {
        let result = `🔥 **Token Rankings** (${tokens.length} results)\n\n`;
        for (const [i, t] of tokens.slice(0, 10).entries()) {
            const price = parseFloat(t.price || 0);
            const change24h = parseFloat(t.percentChange24h || 0);
            const vol = parseFloat(t.volume24h || 0);
            const changeIcon = change24h >= 0 ? '📈' : '📉';
            result += `**${i + 1}. ${t.symbol}** — $${formatNum(price)} ${changeIcon} ${change24h >= 0 ? '+' : ''}${change24h.toFixed(2)}%`;
            result += ` · Vol: $${formatBig(vol)}\n`;
        }
        return result.trim();
    }

    return formatRaw(data);
}

function formatSmartMoney(data) {
    if (data?.raw) return data.raw;
    const tokens = data?.data;
    if (!Array.isArray(tokens) || tokens.length === 0) {
        return '🐋 No smart money inflow data available.';
    }

    let result = '🐋 **Smart Money Inflow Rankings**\n\n';
    for (const [i, t] of tokens.slice(0, 8).entries()) {
        const inflow = t.inflow || 0;
        const price = parseFloat(t.price || 0);
        const change = parseFloat(t.priceChangeRate || 0);
        const changeIcon = change >= 0 ? '📈' : '📉';
        result += `**${i + 1}. ${t.tokenName}** — $${formatNum(price)} ${changeIcon} ${change >= 0 ? '+' : ''}${(change * 100).toFixed(2)}%\n`;
        result += `   Inflow: $${formatBig(Math.abs(inflow))} · Traders: ${t.traders || 'N/A'}\n\n`;
    }
    return result.trim();
}

function formatTokenAudit(data) {
    if (data?.raw) return data.raw;
    const audit = data?.data;
    if (!audit) return '🛡️ No audit data returned. The contract may not be indexed.';

    let result = '🛡️ **Token Security Audit**\n\n';
    if (audit.tokenName) result += `**Token**: ${audit.tokenName} (${audit.tokenSymbol})\n`;
    if (audit.riskLevel !== undefined) {
        const levels = { 1: '🟢 Low', 2: '🟡 Medium', 3: '🔴 High', '-1': '⚪ Unknown' };
        result += `**Risk Level**: ${levels[audit.riskLevel] || audit.riskLevel}\n`;
    }

    const flags = [];
    if (audit.isHoneypot) flags.push('🍯 Honeypot');
    if (audit.isMintable) flags.push('🔨 Mintable');
    if (audit.isBlacklisted) flags.push('🚫 Blacklist');
    if (audit.isProxy) flags.push('🔄 Proxy/Upgradeable');

    if (flags.length > 0) result += `**Flags**: ${flags.join(' · ')}\n`;

    return result.trim();
}

function formatTradingSignal(data) {
    if (data?.raw) return data.raw;
    const signals = data?.data;
    if (!signals || (Array.isArray(signals) && signals.length === 0)) {
        return '📡 No trading signals available right now.';
    }
    return `📡 **Trading Signals**\n\n${JSON.stringify(signals, null, 2).slice(0, 1500)}`;
}

function formatMemeRush(data) {
    if (data?.raw) return data.raw;
    const tokens = data?.data?.tokens || data?.data;
    if (!tokens || (Array.isArray(tokens) && tokens.length === 0)) {
        return '🚀 No meme rush data available.';
    }

    let result = '🚀 **Meme Rush Rankings**\n\n';
    const list = Array.isArray(tokens) ? tokens : [tokens];
    for (const [i, t] of list.slice(0, 8).entries()) {
        result += `**${i + 1}. ${t.symbol || t.name}**`;
        if (t.price) result += ` — $${formatNum(parseFloat(t.price))}`;
        if (t.score) result += ` · Score: ${t.score}`;
        result += '\n';
    }
    return result.trim();
}

function formatAddressInfo(data) {
    if (data?.raw) return data.raw;
    const positions = data?.data;
    if (!positions || (Array.isArray(positions) && positions.length === 0)) {
        return '👛 No active positions found for this address.';
    }
    let result = '👛 **Active Positions**\n\n';
    result += JSON.stringify(positions, null, 2).slice(0, 1500);
    return result;
}

function formatTokenMetadata(data) {
    if (data?.raw) return data.raw;
    const meta = data?.data;
    if (!meta) return '📋 No metadata found.';
    let result = '📋 **Token Metadata**\n\n';
    result += JSON.stringify(meta, null, 2).slice(0, 1500);
    return result;
}

function formatRaw(data) {
    if (data?.raw) return data.raw;
    if (typeof data === 'string') return data;
    return '```json\n' + JSON.stringify(data, null, 2).slice(0, 2000) + '\n```';
}

// ─── Helpers ───────────────────────────────────────────────────────────────

function formatNum(n) {
    if (n === 0) return '0';
    if (n < 0.001) return n.toExponential(4);
    if (n < 1) return n.toFixed(6);
    if (n < 100) return n.toFixed(4);
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function formatBig(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toFixed(2);
}

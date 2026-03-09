/**
 * Chat UI Frontend Logic
 */
const input = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const messagesEl = document.getElementById('messages');
const quickActions = document.querySelectorAll('.action-btn');

let isProcessing = false;

// ─── Send Message ──────────────────────────────────────────────────────────

async function sendMessage(text) {
    if (!text.trim() || isProcessing) return;
    isProcessing = true;
    sendBtn.disabled = true;
    input.value = '';

    // Add user message
    addMessage('user', text);

    // Add thinking indicator
    const thinkingEl = addThinking('Processing...');

    try {
        const res = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: text }),
        });

        const data = await res.json();

        // Update thinking text, then remove
        if (data.thinking) {
            thinkingEl.querySelector('.thinking-text').textContent = data.thinking;
        }

        await sleep(400);
        thinkingEl.remove();

        // Add bot reply
        addMessage('bot', data.reply, data.source);

    } catch (err) {
        thinkingEl.remove();
        addMessage('bot', `⚠️ Connection error: ${err.message}. Is the server running?`);
    } finally {
        isProcessing = false;
        sendBtn.disabled = false;
        input.focus();
    }
}

// ─── Message Rendering ─────────────────────────────────────────────────────

function addMessage(role, content, source) {
    const msgEl = document.createElement('div');
    msgEl.className = `message ${role}`;

    const avatar = document.createElement('div');
    avatar.className = 'avatar';
    avatar.textContent = role === 'user' ? '👤' : '🤖';

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    bubble.innerHTML = renderMarkdown(content);

    // Source badge for bot
    if (role === 'bot' && source && source !== 'info' && source !== 'error') {
        const badge = document.createElement('div');
        badge.style.cssText = 'font-size: 0.7rem; color: var(--text-muted); margin-top: 8px; opacity: 0.6;';
        badge.textContent = `via ${source.toUpperCase()}`;
        bubble.appendChild(badge);
    }

    msgEl.appendChild(avatar);
    msgEl.appendChild(bubble);
    messagesEl.appendChild(msgEl);
    scrollToBottom();
    return msgEl;
}

function addThinking(text) {
    const el = document.createElement('div');
    el.className = 'message bot';
    el.innerHTML = `
    <div class="avatar">🤖</div>
    <div class="thinking">
      <div class="thinking-dots"><span></span><span></span><span></span></div>
      <span class="thinking-text">${escapeHtml(text)}</span>
    </div>
  `;
    messagesEl.appendChild(el);
    scrollToBottom();
    return el;
}

// ─── Markdown-ish Rendering ─────────────────────────────────────────────────

function renderMarkdown(text) {
    if (!text) return '';
    let html = escapeHtml(text);

    // Bold
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

    // Italic
    html = html.replace(/_(.+?)_/g, '<em>$1</em>');

    // Inline code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Code blocks
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>');

    // Headings
    html = html.replace(/^### (.+)$/gm, '<h4>$1</h4>');
    html = html.replace(/^## (.+)$/gm, '<h3>$1</h3>');

    // Bullet points
    html = html.replace(/^[•·] (.+)$/gm, '<li>$1</li>');
    html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');

    // Line breaks
    html = html.replace(/\n\n/g, '</p><p>');
    html = html.replace(/\n/g, '<br>');

    return `<p>${html}</p>`;
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ─── Utilities ──────────────────────────────────────────────────────────────

function scrollToBottom() {
    requestAnimationFrame(() => {
        messagesEl.scrollTop = messagesEl.scrollHeight;
    });
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// ─── Event Listeners ────────────────────────────────────────────────────────

sendBtn.addEventListener('click', () => sendMessage(input.value));

input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(input.value);
    }
});

quickActions.forEach(btn => {
    btn.addEventListener('click', () => {
        const query = btn.dataset.query;
        if (query) sendMessage(query);
    });
});

// Focus input on load
input.focus();

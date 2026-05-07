// ============================================
// HANUMAX AI - MONOCHROME EDITION
// Groq API, Llama 3.3 70B
// BRHAX Software Solutions
// ============================================

const GROQ_API_KEY = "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";
const API_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

let conversationHistory = [];
let isProcessing = false;
let messageCount = 0;

const SYSTEM_PROMPT = `You are HanuMAX, a minimalist, highly intelligent AI assistant. 
Tone: neutral, precise, helpful. No emojis unless requested. Use clear markdown for code. 
You are an expert in programming, reasoning, and conversation. Respond concisely but thoroughly.`;

// ========== UI HELPERS ==========
function updateUI(connected, message, isThinking = false) {
    const dot = document.getElementById('statusDot');
    const text = document.getElementById('statusText');
    if (dot && text) {
        dot.style.background = connected ? '#ffffff' : '#333';
        dot.style.opacity = connected ? '0.9' : '0.4';
        text.textContent = message;
    }
}

function updateStats(responseTime) {
    const rt = document.getElementById('responseTime');
    const mc = document.getElementById('msgCount');
    if (rt) rt.textContent = responseTime ? `~${responseTime}ms` : '—';
    if (mc) mc.textContent = messageCount;
}

function addMessage(text, isUser = false) {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${isUser ? 'user' : 'bot'}`;
    let formatted = text;
    formatted = formatted.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => 
        `<pre><code class="language-${lang || 'txt'}">${escapeHtml(code.trim())}</code></pre>`);
    formatted = formatted.replace(/`([^`]+)`/g, '<code>$1</code>');
    formatted = formatted.replace(/\n/g, '<br>');
    msgDiv.innerHTML = `
        <div class="avatar">${isUser ? '●' : '◼'}</div>
        <div class="bubble">${formatted}</div>
    `;
    container.appendChild(msgDiv);
    scrollToBottom();
}

function addSystemMessage(text) {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    const msgDiv = document.createElement('div');
    msgDiv.className = 'message bot';
    msgDiv.innerHTML = `
        <div class="avatar">◼</div>
        <div class="bubble" style="background:rgba(255,255,255,0.02); font-size:12px;">${text}</div>
    `;
    container.appendChild(msgDiv);
    scrollToBottom();
}

function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function scrollToBottom() {
    const container = document.getElementById('messagesContainer');
    if (container) container.scrollTop = container.scrollHeight;
}

function showTyping() {
    const container = document.getElementById('messagesContainer');
    if (!container) return;
    removeTyping();
    const typingDiv = document.createElement('div');
    typingDiv.className = 'message bot';
    typingDiv.id = 'typingIndicator';
    typingDiv.innerHTML = `
        <div class="avatar">◼</div>
        <div class="bubble">
            <div class="typing-dots"><span></span><span></span><span></span></div>
        </div>
    `;
    container.appendChild(typingDiv);
    scrollToBottom();
}

function removeTyping() {
    const el = document.getElementById('typingIndicator');
    if (el) el.remove();
}

// ========== GROQ API ==========
async function callGroqAPI(userMessage) {
    const messages = [{ role: "system", content: SYSTEM_PROMPT }];
    const recent = conversationHistory.slice(-15);
    for (let item of recent) {
        messages.push({ role: "user", content: item.user });
        messages.push({ role: "assistant", content: item.bot });
    }
    messages.push({ role: "user", content: userMessage });

    const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
            model: MODEL,
            messages: messages,
            temperature: 0.7,
            max_tokens: 2048,
            top_p: 0.9
        })
    });
    if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message || 'API error');
    }
    const data = await res.json();
    return data.choices[0].message.content;
}

async function testConnection() {
    try {
        await callGroqAPI("Reply: OK");
        updateUI(true, "online · Llama 3.3 70B");
        addSystemMessage("✅ AI connection established.");
    } catch (e) {
        updateUI(false, "offline · check key");
        addSystemMessage(`⚠️ Connection error: ${e.message}`);
    }
}

// ========== SEND MESSAGE ==========
async function sendMessage() {
    if (isProcessing) return;
    const input = document.getElementById('userInput');
    const msg = input.value.trim();
    if (!msg) return;

    addMessage(msg, true);
    input.value = '';
    showTyping();
    isProcessing = true;
    const btn = document.getElementById('sendBtn');
    if (btn) btn.disabled = true;
    updateUI(true, "thinking...", true);
    const start = performance.now();

    try {
        const reply = await callGroqAPI(msg);
        const elapsed = Math.round(performance.now() - start);
        removeTyping();
        addMessage(reply, false);
        conversationHistory.push({ user: msg, bot: reply });
        localStorage.setItem('hanumax_conversation', JSON.stringify(conversationHistory));
        messageCount++;
        updateStats(elapsed);
        updateUI(true, "online · Llama 3.3 70B");
    } catch (err) {
        removeTyping();
        addMessage(`⚠️ Error: ${err.message}`, false);
        updateUI(false, "error · retry?");
    } finally {
        isProcessing = false;
        if (btn) btn.disabled = false;
        input.focus();
    }
}

function clearConversation() {
    if (confirm('Clear all messages?')) {
        conversationHistory = [];
        localStorage.removeItem('hanumax_conversation');
        const container = document.getElementById('messagesContainer');
        if (container) {
            container.innerHTML = `<div class="message bot"><div class="avatar">◼</div><div class="bubble">✨ Cleared. Start fresh.</div></div>`;
        }
        messageCount = 0;
        updateStats(0);
        addSystemMessage("Conversation history cleared.");
    }
}

// ========== LOAD ==========
document.addEventListener('DOMContentLoaded', () => {
    const saved = localStorage.getItem('hanumax_conversation');
    if (saved) {
        try {
            conversationHistory = JSON.parse(saved);
            messageCount = conversationHistory.length;
            updateStats(0);
        } catch(e) {}
    }

    setTimeout(() => {
        const loading = document.getElementById('loadingScreen');
        const app = document.getElementById('mainApp');
        if (loading && app) {
            loading.style.opacity = '0';
            setTimeout(() => {
                loading.style.display = 'none';
                app.style.display = 'block';
                document.getElementById('userInput').focus();
                testConnection();
            }, 800);
        }
    }, 2000);
});

document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !isProcessing && document.activeElement?.id === 'userInput') {
        sendMessage();
    }
});

window.sendMessage = sendMessage;
window.clearConversation = clearConversation;
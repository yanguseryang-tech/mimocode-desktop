class ChatManager {
    constructor() {
        this.messages = [];
        this.isTyping = false;
        
        this.init();
    }

    init() {
        this.setupInputHandlers();
    }

    setupInputHandlers() {
        const input = document.getElementById('message-input');
        const sendBtn = document.getElementById('send-btn');
        
        input?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                this.sendMessage();
            }
        });
        
        input?.addEventListener('input', () => {
            this.autoResizeInput(input);
        });
        
        sendBtn?.addEventListener('click', () => this.sendMessage());
        
        document.getElementById('attach-file-btn')?.addEventListener('click', () => {
            document.getElementById('file-input')?.click();
        });
        
        document.getElementById('attach-image-btn')?.addEventListener('click', () => {
            document.getElementById('image-input')?.click();
        });
        
        document.getElementById('file-input')?.addEventListener('change', (e) => {
            this.handleFileAttachment(e.target.files[0]);
            e.target.value = '';
        });
        
        document.getElementById('image-input')?.addEventListener('change', (e) => {
            this.handleImageAttachment(e.target.files[0]);
            e.target.value = '';
        });
    }

    autoResizeInput(input) {
        input.style.height = 'auto';
        input.style.height = Math.min(input.scrollHeight, 150) + 'px';
    }

    async sendMessage() {
        const input = document.getElementById('message-input');
        const message = input?.value.trim();
        
        if (!message || this.isTyping) return;
        
        this.addMessage('user', message);
        input.value = '';
        input.style.height = 'auto';
        
        this.isTyping = true;
        this.showTypingIndicator();
        
        try {
            const messages = this.messages.slice(-10).map(m => ({
                role: m.role,
                content: m.content
            }));
            messages.push({ role: 'user', content: message });
            
            this.hideTypingIndicator();
            const messageEl = this.createStreamMessage();
            
            await window.modelManager.generateResponseStream(messages, {
                systemPrompt: '你是一个专业的编程助手，擅长代码分析、编写和调试。请用中文回答。'
            }, (chunk, fullText) => {
                this.updateStreamMessage(messageEl, fullText);
            });
            
            this.finalizeStreamMessage(messageEl);
        } catch (error) {
            this.hideTypingIndicator();
            console.error('Chat error:', error);
            this.addMessage('assistant', `抱歉，出现错误: ${error.message}`);
        }
        
        this.isTyping = false;
    }

    createStreamMessage() {
        const container = document.getElementById('messages-container');
        if (!container) return null;
        
        const welcomeMessage = container.querySelector('.welcome-message');
        if (welcomeMessage) welcomeMessage.remove();
        
        const messageEl = document.createElement('div');
        messageEl.className = 'message assistant';
        
        const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        
        messageEl.innerHTML = `
            <div class="message-avatar">⚡</div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-sender">MiMo</span>
                    <span class="message-time">${time}</span>
                </div>
                <div class="message-body"></div>
            </div>
        `;
        
        container.appendChild(messageEl);
        this.scrollToBottom();
        return messageEl;
    }

    updateStreamMessage(messageEl, text) {
        if (!messageEl) return;
        const body = messageEl.querySelector('.message-body');
        if (!body) return;
        
        try {
            body.innerHTML = marked.parse(text);
        } catch (e) {
            body.textContent = text;
        }
        this.scrollToBottom();
    }

    finalizeStreamMessage(messageEl) {
        if (!messageEl) return;
        const body = messageEl.querySelector('.message-body');
        if (!body) return;
        
        const content = body.textContent || body.innerText;
        const message = {
            id: Date.now().toString(),
            role: 'assistant',
            content: content,
            timestamp: new Date()
        };
        this.messages.push(message);
        
        if (window.app?.currentChat) {
            window.app.currentChat.messages = this.messages;
        }
    }

    addMessage(role, content) {
        const message = {
            id: Date.now().toString(),
            role,
            content,
            timestamp: new Date()
        };
        
        this.messages.push(message);
        this.renderMessage(message);
        this.scrollToBottom();
        
        if (window.app?.currentChat) {
            window.app.currentChat.messages = this.messages;
            
            if (this.messages.length === 1 && role === 'user') {
                window.app.currentChat.title = content.substring(0, 30);
                window.app.updateChatHistory();
            }
        }
    }

    renderMessage(message) {
        const container = document.getElementById('messages-container');
        if (!container) return;
        
        const welcomeMessage = container.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }
        
        const messageEl = document.createElement('div');
        messageEl.className = `message ${message.role}`;
        
        let content = message.content;
        if (message.role === 'assistant') {
            try {
                content = marked.parse(message.content);
            } catch (e) {
                content = message.content;
            }
        }
        
        const time = new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
        
        messageEl.innerHTML = `
            <div class="message-avatar">${message.role === 'user' ? '👤' : '⚡'}</div>
            <div class="message-content">
                <div class="message-header">
                    <span class="message-sender">${message.role === 'user' ? '你' : 'MiMo'}</span>
                    <span class="message-time">${time}</span>
                </div>
                <div class="message-body">${content}</div>
            </div>
        `;
        
        container.appendChild(messageEl);
    }

    showTypingIndicator() {
        const container = document.getElementById('messages-container');
        if (!container) return;
        
        const indicator = document.createElement('div');
        indicator.className = 'typing-indicator';
        indicator.id = 'typing-indicator';
        indicator.innerHTML = `
            <div class="message assistant">
                <div class="message-avatar">⚡</div>
                <div class="message-content">
                    <div class="message-header">
                        <span class="message-sender">MiMo</span>
                        <span class="message-time">正在输入...</span>
                    </div>
                    <div class="typing-dots">
                        <span></span><span></span><span></span>
                    </div>
                </div>
            </div>
        `;
        container.appendChild(indicator);
        this.scrollToBottom();
    }

    hideTypingIndicator() {
        document.getElementById('typing-indicator')?.remove();
    }

    scrollToBottom() {
        const container = document.getElementById('messages-container');
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }

    clearMessages() {
        this.messages = [];
        const container = document.getElementById('messages-container');
        if (container) {
            container.innerHTML = `
                <div class="welcome-message">
                    <div class="welcome-icon">
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
                        </svg>
                    </div>
                    <h1>MiMo Code</h1>
                    <p>AI 驱动的编程助手，支持多模态交互</p>
                    <div class="quick-actions">
                        <button class="quick-action" data-prompt="帮我分析这个项目的结构">
                            <span class="qa-icon">📂</span>
                            <span>分析项目</span>
                        </button>
                        <button class="quick-action" data-prompt="解释这段代码的作用">
                            <span class="qa-icon">📖</span>
                            <span>解释代码</span>
                        </button>
                        <button class="quick-action" data-prompt="帮我写一个函数">
                            <span class="qa-icon">✍️</span>
                            <span>写函数</span>
                        </button>
                        <button class="quick-action" data-prompt="帮我调试这个错误">
                            <span class="qa-icon">🔧</span>
                            <span>调试错误</span>
                        </button>
                    </div>
                </div>
            `;
            
            container.querySelectorAll('.quick-action').forEach(btn => {
                btn.addEventListener('click', () => {
                    const action = btn.dataset.prompt;
                    window.app?.openQuickAction(action);
                });
            });
        }
    }

    loadMessages(messages) {
        this.messages = messages || [];
        const container = document.getElementById('messages-container');
        if (container) {
            container.innerHTML = '';
            this.messages.forEach(msg => this.renderMessage(msg));
            this.scrollToBottom();
        }
    }

    handleFileAttachment(file) {
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target.result;
            this.addMessage('user', `我上传了文件 ${file.name}:\n\n\`\`\`\n${content.substring(0, 2000)}\n\`\`\``);
        };
        reader.readAsText(file);
    }

    handleImageAttachment(file) {
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            const imageData = e.target.result;
            this.addMessage('user', `我上传了一张图片: ${file.name}`);
            
            try {
                const response = await window.modelManager.analyzeImage(imageData, '请描述这张图片');
                this.addMessage('assistant', response);
            } catch (error) {
                this.addMessage('assistant', `图片分析失败: ${error.message}`);
            }
        };
        reader.readAsDataURL(file);
    }
}

window.chatManager = new ChatManager();

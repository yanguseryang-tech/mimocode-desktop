class MiMoCodeApp {
    constructor() {
        this.currentTool = null;
        this.currentChat = null;
        this.chats = [];
        this.currentDir = null;
        
        this.init();
    }

    init() {
        this.setupWindowControls();
        this.setupSidebar();
        this.setupSettings();
        this.setupModelSelector();
        this.setupSplitView();
        this.populateModelSelect();
        this.loadSettings();
        this.loadSkills();
        
        if (window.electronAPI) {
            window.electronAPI.onNewChat(() => this.newChat());
            window.electronAPI.onFileOpened((data) => this.handleFileOpened(data));
            window.electronAPI.onSaveFile(() => this.saveCurrentFile());
        }
        
        this.newChat();
    }

    async loadSkills() {
        this.skills = [];
        if (window.electronAPI) {
            try {
                this.skills = await window.electronAPI.loadSkills();
            } catch (e) {
                console.error('Failed to load skills:', e);
            }
        }
    }

    getSkillsHTML() {
        const skills = this.skills || [];
        if (skills.length === 0) {
            return '<div class="empty-state small"><p>暂无可用技能</p></div>';
        }

        return skills.map(skill => `
            <div class="skill-card" data-skill-name="${skill.name}">
                <div class="skill-header">
                    <span class="skill-name">${this.escapeHtml(skill.name)}</span>
                    <span class="skill-version">v${skill.version}</span>
                </div>
                <div class="skill-desc">${this.escapeHtml(skill.description)}</div>
                <div class="skill-actions">
                    ${(skill.actions || []).map(action => `
                        <button class="skill-action-btn" data-skill="${skill.name}" data-action="${action.name}" title="${this.escapeHtml(action.description)}">
                            ${action.name}
                        </button>
                    `).join('')}
                </div>
            </div>
        `).join('');
    }

    executeSkill(skillName, actionName) {
        const skill = this.skills.find(s => s.name === skillName);
        if (!skill) return;
        const action = skill.actions.find(a => a.name === actionName);
        if (!action) return;

        const modal = document.getElementById('quick-action-modal');
        const title = document.getElementById('qa-modal-title');
        const body = document.getElementById('qa-modal-body');
        if (!modal || !title || !body) return;

        this._qaAction = `skill:${skillName}:${actionName}`;
        title.textContent = `${skill.name} - ${action.name}`;

        let html = `<p class="qa-hint">${this.escapeHtml(action.description)}</p>`;
        const params = action.parameters || {};
        for (const [key, param] of Object.entries(params)) {
            html += `<div class="form-group"><label>${this.escapeHtml(param.description || key)}</label>`;
            if (param.type === 'string' && (key.includes('code') || key.includes('Code'))) {
                html += `<textarea id="qa-input" class="qa-textarea" rows="6" placeholder="粘贴代码..."></textarea>`;
            } else if (param.type === 'string') {
                html += `<input type="text" id="qa-input" class="qa-input" placeholder="${this.escapeHtml(param.description || '')}">`;
            }
            html += `</div>`;
        }

        body.innerHTML = html;
        modal.style.display = 'block';
        setTimeout(() => document.getElementById('qa-input')?.focus(), 100);
    }

    confirmQuickAction() {
        const input = document.getElementById('qa-input')?.value?.trim();
        const extra = document.getElementById('qa-input-extra')?.value?.trim();

        if (this._qaAction?.startsWith('skill:')) {
            const [, skillName, actionName] = this._qaAction.split(':');
            const skill = this.skills.find(s => s.name === skillName);
            const action = skill?.actions.find(a => a.name === actionName);
            if (!input) {
                const mainInput = document.getElementById('qa-input');
                if (mainInput) { mainInput.style.borderColor = 'var(--error)'; setTimeout(() => mainInput.style.borderColor = '', 1500); }
                return;
            }

            let prompt = action?.template || input;
            const params = action?.parameters || {};
            for (const key of Object.keys(params)) {
                prompt = prompt.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), input);
            }

            this.closeQuickAction();
            document.getElementById('message-input').value = prompt;
            window.chatManager?.sendMessage();
            return;
        }

        if (!input) {
            const mainInput = document.getElementById('qa-input');
            if (mainInput) { mainInput.style.borderColor = 'var(--error)'; setTimeout(() => mainInput.style.borderColor = '', 1500); }
            return;
        }

        let message = input;
        if (extra) message += '\n\n补充要求：' + extra;

        this.closeQuickAction();
        document.getElementById('message-input').value = message;
        window.chatManager?.sendMessage();
    }

    setupWindowControls() {
        document.getElementById('minimize-btn')?.addEventListener('click', () => {
            window.electronAPI?.minimizeWindow();
        });
        
        document.getElementById('maximize-btn')?.addEventListener('click', () => {
            window.electronAPI?.maximizeWindow();
        });
        
        document.getElementById('close-btn')?.addEventListener('click', () => {
            window.electronAPI?.closeWindow();
        });
    }

    setupSidebar() {
        document.getElementById('new-chat-btn')?.addEventListener('click', () => {
            this.newChat();
        });

        document.querySelectorAll('.tool-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tool = btn.dataset.tool;
                this.openToolPanel(tool);
            });
        });

        document.getElementById('close-panel-btn')?.addEventListener('click', () => {
            this.closeToolPanel();
        });

        document.querySelectorAll('.quick-action').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.prompt;
                this.openQuickAction(action);
            });
        });
    }

    setupSettings() {
        document.getElementById('export-btn')?.addEventListener('click', () => {
            this.showExportMenu();
        });

        document.getElementById('settings-btn')?.addEventListener('click', () => {
            this.openSettings();
        });

        document.getElementById('close-settings')?.addEventListener('click', () => {
            this.closeSettings();
        });

        document.querySelectorAll('#settings-modal .modal-overlay').forEach(el => {
            el.addEventListener('click', () => this.closeSettings());
        });

        document.getElementById('cancel-settings-btn')?.addEventListener('click', () => {
            this.closeSettings();
        });

        document.getElementById('save-settings-btn')?.addEventListener('click', () => {
            this.saveSettings();
        });

        document.querySelectorAll('.settings-nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.settings-nav-item').forEach(b => b.classList.remove('active'));
                e.target.classList.add('active');
                const tab = e.target.dataset.tab;
                document.querySelectorAll('.settings-tab').forEach(t => t.style.display = 'none');
                document.getElementById(`tab-${tab}`).style.display = 'block';
            });
        });

        document.getElementById('custom-api-protocol')?.addEventListener('change', (e) => {
            this.updateProviderLabel();
        });

        document.getElementById('close-qa-modal')?.addEventListener('click', () => {
            this.closeQuickAction();
        });
        document.getElementById('qa-cancel-btn')?.addEventListener('click', () => {
            this.closeQuickAction();
        });
        document.getElementById('qa-confirm-btn')?.addEventListener('click', () => {
            this.confirmQuickAction();
        });
        document.querySelector('#quick-action-modal .modal-overlay')?.addEventListener('click', () => {
            this.closeQuickAction();
        });
    }

    openQuickAction(action) {
        const modal = document.getElementById('quick-action-modal');
        const title = document.getElementById('qa-modal-title');
        const body = document.getElementById('qa-modal-body');
        if (!modal || !title || !body) return;

        this._qaAction = action;

        const configs = {
            '帮我分析这个项目的结构': {
                title: '分析项目',
                html: `
                    <p class="qa-hint">描述你想分析的项目或提供项目路径，MiMo 将为你分析项目结构。</p>
                    <div class="form-group">
                        <label>项目描述或路径</label>
                        <textarea id="qa-input" class="qa-textarea" rows="4"
                            placeholder="例如：分析当前目录的项目结构&#10;或者：帮我分析 src/ 目录下的代码组织"></textarea>
                    </div>
                    <div class="form-group">
                        <label>分析重点（可选）</label>
                        <input type="text" id="qa-input-extra" class="qa-input"
                            placeholder="例如：关注性能问题、代码规范等">
                    </div>
                `
            },
            '解释这段代码的作用': {
                title: '解释代码',
                html: `
                    <p class="qa-hint">粘贴需要解释的代码，MiMo 将为你逐行解析。</p>
                    <div class="form-group">
                        <label>代码内容</label>
                        <textarea id="qa-input" class="qa-textarea" rows="8"
                            placeholder="粘贴你的代码..."></textarea>
                    </div>
                    <div class="form-group">
                        <label>语言（可选）</label>
                        <input type="text" id="qa-input-extra" class="qa-input"
                            placeholder="例如：Python、JavaScript、Go">
                    </div>
                `
            },
            '帮我写一个函数': {
                title: '写函数',
                html: `
                    <p class="qa-hint">描述你需要的函数，MiMo 将为你生成代码。</p>
                    <div class="form-group">
                        <label>函数名称或功能描述</label>
                        <input type="text" id="qa-input" class="qa-input"
                            placeholder="例如：实现一个快速排序函数">
                    </div>
                    <div class="form-group">
                        <label>具体要求（可选）</label>
                        <textarea id="qa-input-extra" class="qa-textarea" rows="3"
                            placeholder="例如：输入参数类型、返回值、需要处理边界情况等"></textarea>
                    </div>
                `
            },
            '帮我调试这个错误': {
                title: '调试错误',
                html: `
                    <p class="qa-hint">粘贴错误信息和相关代码，MiMo 将帮你定位和修复问题。</p>
                    <div class="form-group">
                        <label>错误信息</label>
                        <textarea id="qa-input" class="qa-textarea" rows="4"
                            placeholder="粘贴报错信息..."></textarea>
                    </div>
                    <div class="form-group">
                        <label>相关代码（可选）</label>
                        <textarea id="qa-input-extra" class="qa-textarea" rows="4"
                            placeholder="粘贴出错位置的代码..."></textarea>
                    </div>
                `
            }
        };

        const config = configs[action];
        if (!config) return;

        title.textContent = config.title;
        body.innerHTML = config.html;

        modal.style.display = 'block';

        setTimeout(() => {
            const mainInput = document.getElementById('qa-input');
            if (mainInput) mainInput.focus();
        }, 100);
    }

    closeQuickAction() {
        const modal = document.getElementById('quick-action-modal');
        if (modal) modal.style.display = 'none';
        this._qaAction = null;
    }

    confirmQuickAction() {
        const input = document.getElementById('qa-input')?.value?.trim();
        const extra = document.getElementById('qa-input-extra')?.value?.trim();

        if (!input) {
            const mainInput = document.getElementById('qa-input');
            if (mainInput) {
                mainInput.style.borderColor = 'var(--error)';
                mainInput.focus();
                setTimeout(() => { mainInput.style.borderColor = ''; }, 1500);
            }
            return;
        }

        let message = input;
        if (extra) {
            message += '\n\n补充要求：' + extra;
        }

        this.closeQuickAction();

        document.getElementById('message-input').value = message;
        window.chatManager?.sendMessage();
    }

    renderThemeGrid() {
        const grid = document.getElementById('theme-grid');
        if (!grid) return;

        const themes = window.themeManager?.getAllThemes() || [];
        const current = window.themeManager?.getCurrentTheme() || 'midnight-black';

        grid.innerHTML = themes.map(theme => `
            <div class="theme-card ${theme.id === current ? 'active' : ''}" data-theme-id="${theme.id}">
                <div class="theme-preview">
                    <div class="theme-color-dot" style="background: ${theme.preview}; border: 2px solid ${theme.accent}"></div>
                </div>
                <div class="theme-info">
                    <span class="theme-name">${theme.name}</span>
                    <span class="theme-desc">${theme.desc}</span>
                </div>
                ${theme.id === current ? '<span class="theme-check">✓</span>' : ''}
            </div>
        `).join('');

        grid.querySelectorAll('.theme-card').forEach(card => {
            card.addEventListener('click', () => {
                const themeId = card.dataset.themeId;
                window.themeManager?.previewTheme(themeId);
                grid.querySelectorAll('.theme-card').forEach(c => {
                    c.classList.remove('active');
                    const check = c.querySelector('.theme-check');
                    if (check) check.remove();
                });
                card.classList.add('active');
                const checkEl = document.createElement('span');
                checkEl.className = 'theme-check';
                checkEl.textContent = '✓';
                card.appendChild(checkEl);
            });
        });
    }

    renderAppearanceControls() {
        const cursorSelect = document.getElementById('cursor-style-select');
        const sidebarColor = document.getElementById('custom-sidebar-color');
        const chatBgColor = document.getElementById('custom-chat-bg-color');
        const inputBgColor = document.getElementById('custom-input-bg-color');
        const terminalBgColor = document.getElementById('custom-terminal-bg-color');

        const custom = window.themeManager?.getCustomAppearance() || {};

        if (cursorSelect) cursorSelect.value = custom.cursorStyle || 'default';
        if (sidebarColor) sidebarColor.value = custom.sidebarColor || '';
        if (chatBgColor) chatBgColor.value = custom.chatBgColor || '';
        if (inputBgColor) inputBgColor.value = custom.inputBgColor || '';
        if (terminalBgColor) terminalBgColor.value = custom.terminalBgColor || '';
    }

    saveAppearanceSettings() {
        const cursor = document.getElementById('cursor-style-select')?.value || 'default';
        const sidebarColor = document.getElementById('custom-sidebar-color')?.value || '';
        const chatBgColor = document.getElementById('custom-chat-bg-color')?.value || '';
        const inputBgColor = document.getElementById('custom-input-bg-color')?.value || '';
        const terminalBgColor = document.getElementById('custom-terminal-bg-color')?.value || '';

        window.themeManager?.setCustomAppearance({
            cursorStyle: cursor,
            sidebarColor, chatBgColor, inputBgColor, terminalBgColor
        });
    }

    setupSplitView() {
        document.getElementById('split-view-btn')?.addEventListener('click', () => this.toggleSplitView());
    }

    toggleSplitView() {
        const chatArea = document.getElementById('chat-area');
        const rightPanel = document.getElementById('right-panel');
        const mainContent = document.querySelector('.main-content');
        
        if (!chatArea || !rightPanel || !mainContent) return;
        
        this.splitViewActive = !this.splitViewActive;
        
        if (this.splitViewActive) {
            mainContent.classList.add('split-view');
            rightPanel.style.display = 'flex';
            rightPanel.style.width = '50%';
            
            if (!this.currentEditorFile) {
                const content = document.getElementById('panel-content');
                if (content) {
                    content.innerHTML = `
                        <div class="editor-panel">
                            <div class="editor-toolbar">
                                <span class="editor-filename">新建文件</span>
                                <div class="editor-actions">
                                    <button class="editor-btn run-btn" id="editor-run-btn" title="运行">▶ 运行</button>
                                </div>
                            </div>
                            <div class="editor-lang-tag">JavaScript</div>
                            <div class="editor-body">
                                <textarea class="editor-textarea" id="editor-textarea" spellcheck="false" placeholder="在这里写代码..."></textarea>
                                <div class="editor-output" id="editor-output" style="display:none">
                                    <div class="editor-output-header">
                                        <span>输出</span>
                                        <button class="editor-btn" id="editor-clear-output-btn">清除</button>
                                    </div>
                                    <pre class="editor-output-content" id="editor-output-content"></pre>
                                </div>
                            </div>
                        </div>
                    `;
                    this.currentEditorLang = 'JavaScript';
                    this.setupSplitEditorListeners();
                }
            }
            
            document.getElementById('split-view-btn').textContent = '⊟';
            document.getElementById('split-view-btn').title = '退出分屏';
        } else {
            mainContent.classList.remove('split-view');
            rightPanel.style.width = '';
            if (!this.currentTool) rightPanel.style.display = 'none';
            document.getElementById('split-view-btn').textContent = '⊞';
            document.getElementById('split-view-btn').title = '分屏视图';
        }
    }

    setupSplitEditorListeners() {
        const textarea = document.getElementById('editor-textarea');
        textarea?.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.runSplitCode();
            }
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                textarea.value = textarea.value.substring(0, start) + '    ' + textarea.value.substring(end);
                textarea.selectionStart = textarea.selectionEnd = start + 4;
            }
        });
        
        document.getElementById('editor-run-btn')?.addEventListener('click', () => this.runSplitCode());
        document.getElementById('editor-clear-output-btn')?.addEventListener('click', () => {
            const output = document.getElementById('editor-output');
            const content = document.getElementById('editor-output-content');
            if (output) output.style.display = 'none';
            if (content) content.textContent = '';
        });
    }

    async runSplitCode() {
        const textarea = document.getElementById('editor-textarea');
        const output = document.getElementById('editor-output');
        const outputContent = document.getElementById('editor-output-content');
        if (!textarea) return;

        const langMap = {
            'JavaScript': 'javascript', 'Python': 'python',
            'Shell': 'sh', 'Batch': 'bat', 'Ruby': 'ruby'
        };
        const lang = langMap[this.currentEditorLang] || 'javascript';

        if (output) output.style.display = 'block';
        if (outputContent) outputContent.textContent = '执行中...';

        try {
            const result = await window.electronAPI.executeCode(textarea.value, lang);
            if (result.success) {
                if (outputContent) outputContent.textContent = result.output;
            } else {
                if (outputContent) {
                    outputContent.textContent = `错误:\n${result.error}`;
                    outputContent.style.color = 'var(--error)';
                }
            }
        } catch (e) {
            if (outputContent) outputContent.textContent = `执行错误: ${e.message}`;
        }
    }

    setupModelSelector() {
        const modelSelect = document.getElementById('model-select');
        const settingsModelSelect = document.getElementById('settings-model-select');
        const providerSelect = document.getElementById('settings-provider-select');
        const testBtn = document.getElementById('test-connection-btn');
        
        modelSelect?.addEventListener('change', (e) => {
            window.modelManager?.setCurrentModel(e.target.value);
        });

        settingsModelSelect?.addEventListener('change', (e) => {
            window.modelManager?.setCurrentModel(e.target.value);
        });

        providerSelect?.addEventListener('change', (e) => {
            const providerId = e.target.value;
            window.modelManager?.setCurrentProvider(providerId);
            this.updateProviderUI(providerId);
        });

        testBtn?.addEventListener('click', async () => {
            const providerId = providerSelect?.value;
            testBtn.textContent = '测试中...';
            testBtn.disabled = true;

            if (providerId === 'custom') {
                const customUrl = document.getElementById('custom-base-url')?.value?.trim() || '';
                const protocol = document.getElementById('custom-api-protocol')?.value || 'openai';
                const modelId = document.getElementById('custom-model-id')?.value?.trim() || '';
                const modelName = document.getElementById('custom-model-name')?.value?.trim() || '';
                const ctxValue = document.getElementById('custom-model-context-window')?.value?.trim();
                const vision = document.getElementById('custom-model-vision')?.checked || false;

                if (!customUrl) {
                    testBtn.textContent = '请填写API地址 ✗';
                    testBtn.disabled = false;
                    setTimeout(() => { testBtn.textContent = '测试连接'; }, 2000);
                    return;
                }
                if (!modelId) {
                    testBtn.textContent = '请填写模型ID ✗';
                    testBtn.disabled = false;
                    setTimeout(() => { testBtn.textContent = '测试连接'; }, 2000);
                    return;
                }

                window.modelManager?.addCustomModel({
                    baseUrl: customUrl,
                    protocol,
                    modelId,
                    modelName,
                    contextWindow: ctxValue ? parseInt(ctxValue) : 0,
                    supportsVision: vision
                });
            }

            const result = await window.modelManager?.testConnection(providerId);
            testBtn.textContent = result?.success ? '连接成功 ✓' : '连接失败 ✗';
            testBtn.disabled = false;

            if (result?.success && providerId === 'custom') {
                const list = window.modelManager?.getCustomModelsList() || [];
                if (list.length > 0) {
                    const last = list[list.length - 1];
                    window.modelManager?.setCurrentModel(last.modelId);
                }
                this.updateProviderUI('custom');
                this.populateModelSelect();
                this.renderCustomModelsList();
            } else if (!result?.success && providerId === 'custom') {
                window.modelManager?.removeCustomModel(
                    document.getElementById('custom-model-id')?.value?.trim() || ''
                );
            }

            setTimeout(() => { testBtn.textContent = '测试连接'; }, 2000);
        });
    }

    updateProviderLabel() {
        const providerLabel = document.getElementById('provider-label');
        const providerSelect = document.getElementById('settings-provider-select');
        const protocol = document.getElementById('custom-api-protocol')?.value || 'openai';
        const providerId = providerSelect?.value;

        if (!providerLabel) return;

        if (providerId === 'custom') {
            providerLabel.textContent = protocol === 'anthropic' ? '自定义 (Anthropic)' : '自定义 (OpenAI)';
        } else {
            const provider = window.modelManager?.getProvider(providerId);
            if (provider) providerLabel.textContent = provider.name;
        }
    }

    updateProviderUI(providerId) {
        const apiKeyGroup = document.getElementById('api-key-group');
        const baseUrlGroup = document.getElementById('api-base-url-group');
        const settingsBaseUrl = document.getElementById('settings-base-url');
        const customUrlGroup = document.getElementById('custom-url-group');
        const customProtocolGroup = document.getElementById('custom-protocol-group');
        const customModelIdGroup = document.getElementById('custom-model-id-group');
        const customModelNameGroup = document.getElementById('custom-model-name-group');
        const customModelCtxGroup = document.getElementById('custom-model-ctx-group');
        const customModelVisionGroup = document.getElementById('custom-model-vision-group');
        const apiKeyInput = document.getElementById('api-key-input');
        const customUrlInput = document.getElementById('custom-base-url');
        const customModelIdInput = document.getElementById('custom-model-id');
        const customModelNameInput = document.getElementById('custom-model-name');
        const customModelCtxInput = document.getElementById('custom-model-context-window');
        const customModelVisionInput = document.getElementById('custom-model-vision');
        const settingsModelSelect = document.getElementById('settings-model-select');
        const providerLabel = document.getElementById('provider-label');

        const provider = window.modelManager?.getProvider(providerId);
        if (!provider) return;

        if (providerLabel) providerLabel.textContent = provider.name;

        const isCustom = providerId === 'custom';

        if (isCustom) {
            apiKeyGroup.style.display = 'block';
            apiKeyInput.value = window.modelManager?.apiKeys[providerId] || '';
            apiKeyInput.placeholder = '可选';
            baseUrlGroup.style.display = 'none';
            customUrlGroup.style.display = 'block';
            customProtocolGroup.style.display = 'block';
            customModelIdGroup.style.display = 'block';
            customModelNameGroup.style.display = 'block';
            customModelCtxGroup.style.display = 'block';
            customModelVisionGroup.style.display = 'block';

            const list = window.modelManager?.getCustomModelsList() || [];
            const lastUrl = list.length > 0 ? list[list.length - 1].baseUrl : '';
            if (customUrlInput) customUrlInput.value = lastUrl;
            if (customModelIdInput) customModelIdInput.value = '';
            if (customModelNameInput) customModelNameInput.value = '';
            if (customModelCtxInput) customModelCtxInput.value = '';
            if (customModelVisionInput) customModelVisionInput.checked = false;
        } else {
            customUrlGroup.style.display = 'none';
            customProtocolGroup.style.display = 'none';
            customModelIdGroup.style.display = 'none';
            customModelNameGroup.style.display = 'none';
            customModelCtxGroup.style.display = 'none';
            customModelVisionGroup.style.display = 'none';

            if (providerId === 'ollama') {
                apiKeyGroup.style.display = 'none';
            } else {
                apiKeyGroup.style.display = 'block';
                apiKeyInput.value = window.modelManager?.apiKeys[providerId] || '';
                apiKeyInput.placeholder = 'sk-...';
            }

            baseUrlGroup.style.display = 'block';
            if (settingsBaseUrl) settingsBaseUrl.value = provider.baseUrl || '';
        }

        const customModelsListGroup = document.getElementById('custom-models-list-group');
        if (customModelsListGroup) {
            customModelsListGroup.style.display = isCustom ? 'block' : 'none';
            if (isCustom) this.renderCustomModelsList();
        }

        if (settingsModelSelect) {
            if (provider.models.length === 0) {
                settingsModelSelect.innerHTML = '<option value="">请先填写模型ID并保存</option>';
            } else {
                settingsModelSelect.innerHTML = provider.models.map(m =>
                    `<option value="${m.id}">${m.name} - ${m.desc}</option>`
                ).join('');
            }
            settingsModelSelect.value = window.modelManager?.currentModel;
        }
    }

    populateModelSelect() {
        const modelSelect = document.getElementById('model-select');
        const providerLabel = document.getElementById('provider-label');
        if (!modelSelect) return;

        const provider = window.modelManager?.getCurrentProvider();
        if (providerLabel) providerLabel.textContent = provider.name;

        if (provider.models.length === 0) {
            modelSelect.innerHTML = '<option value="">未配置模型</option>';
        } else {
            modelSelect.innerHTML = provider.models.map(m =>
                `<option value="${m.id}">${m.name}</option>`
            ).join('');
        }
        modelSelect.value = window.modelManager?.currentModel;
    }

    loadSettings() {
        const providerId = window.modelManager?.currentProvider || 'mimo';
        const apiKey = window.modelManager?.apiKeys[providerId] || '';
        
        const providerSelect = document.getElementById('settings-provider-select');
        if (providerSelect) providerSelect.value = providerId;
        
        this.updateProviderUI(providerId);
    }

    openSettings() {
        document.getElementById('settings-modal').style.display = 'block';
        document.querySelectorAll('.settings-nav-item').forEach(b => b.classList.remove('active'));
        document.querySelector('.settings-nav-item[data-tab="theme"]')?.classList.add('active');
        document.querySelectorAll('.settings-tab').forEach(t => t.style.display = 'none');
        document.getElementById('tab-theme').style.display = 'block';
        this.loadSettings();
        this.renderThemeGrid();
        this.renderAppearanceControls();
        this.updateProviderLabel();
        this.renderStatusPanel();
    }

    closeSettings() {
        window.themeManager?.cancelPreview();
        this.renderThemeGrid();
        this.renderAppearanceControls();
        document.getElementById('settings-modal').style.display = 'none';
    }

    renderStatusPanel() {
        const panel = document.getElementById('status-panel');
        if (!panel) return;

        const provider = window.modelManager?.getCurrentProvider();
        const apiKey = window.modelManager?.getApiKey();
        const chats = this.chats?.length || 0;
        const skills = this.skills?.length || 0;
        const todayTokens = parseInt(localStorage.getItem('mimo-tokens-today') || '0');
        const totalTokens = parseInt(localStorage.getItem('mimo-tokens-total') || '0');

        const gatewayOk = apiKey || provider?.id === 'ollama';
        const gatewayText = gatewayOk ? '已连接' : '未连接';
        const gatewayColor = gatewayOk ? 'var(--accent)' : '#ff4d4f';

        panel.innerHTML = `
            <div class="status-row">
                <span class="status-label">网关状态</span>
                <span class="status-value" style="color:${gatewayColor}">● ${gatewayText}</span>
            </div>
            <div class="status-row">
                <span class="status-label">当前模型</span>
                <span class="status-value">${provider?.name || '未配置'}</span>
            </div>
            <div class="status-row">
                <span class="status-label">技能数量</span>
                <span class="status-value">${skills} 个</span>
            </div>
            <div class="status-row">
                <span class="status-label">会话数量</span>
                <span class="status-value">${chats} 个</span>
            </div>
            <div class="status-row">
                <span class="status-label">今日消耗</span>
                <span class="status-value">${todayTokens.toLocaleString()} tokens</span>
            </div>
            <div class="status-row">
                <span class="status-label">累计消耗</span>
                <span class="status-value">${totalTokens.toLocaleString()} tokens</span>
            </div>
            <div class="status-row">
                <span class="status-label">算力状态</span>
                <span class="status-value" style="color:var(--accent)">正常</span>
            </div>
        `;
    }

    renderCustomModelsList() {
        const container = document.getElementById('custom-models-list');
        const group = document.getElementById('custom-models-list-group');
        if (!container || !group) return;

        const list = window.modelManager?.getCustomModelsList() || [];
        if (list.length === 0) {
            container.innerHTML = '<div class="custom-models-empty">暂无已配置的自定义模型</div>';
            return;
        }

        container.innerHTML = list.map(m => `
            <div class="custom-model-item" data-model-id="${m.modelId}">
                <div class="model-info">
                    <span class="model-id">${this.escapeHtml(m.modelName || m.modelId)}</span>
                    <span class="model-meta">${this.escapeHtml(m.modelId)} · ${m.protocol === 'anthropic' ? 'Anthropic' : 'OpenAI'} · ${m.contextWindow ? m.contextWindow + ' tokens' : '?'} ${m.supportsVision ? '· Vision' : ''}</span>
                </div>
                <button class="model-remove" data-model-id="${m.modelId}">删除</button>
            </div>
        `).join('');

        container.querySelectorAll('.model-remove').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modelId = e.target.dataset.modelId;
                window.modelManager?.removeCustomModel(modelId);
                this.renderCustomModelsList();
                this.updateProviderUI('custom');
                this.populateModelSelect();
            });
        });
    }

    saveSettings() {
        const providerSelect = document.getElementById('settings-provider-select');
        const apiKeyInput = document.getElementById('api-key-input');
        const settingsModelSelect = document.getElementById('settings-model-select');
        
        const providerId = providerSelect?.value || 'mimo';
        const apiKey = apiKeyInput?.value?.trim() || '';
        const model = settingsModelSelect?.value;
        
        window.modelManager?.setCurrentProvider(providerId);
        window.modelManager?.setApiKey(providerId, apiKey);
        
        if (providerId === 'custom' && model) {
            window.modelManager?.setCurrentModel(model);
        } else if (providerId !== 'custom' && model) {
            window.modelManager?.setCurrentModel(model);
        }

        const pendingTheme = window.themeManager?.pendingTheme;
        if (pendingTheme) {
            window.themeManager?.applyTheme(pendingTheme);
        }
        this.saveAppearanceSettings();
        
        this.populateModelSelect();
        this.closeSettings();
        this.showToast('设置已保存');
    }

    showToast(message) {
        const toast = document.createElement('div');
        const bgCard = getComputedStyle(document.documentElement).getPropertyValue('--bg-card').trim();
        const textPrimary = getComputedStyle(document.documentElement).getPropertyValue('--text-primary').trim();
        const accentDim = getComputedStyle(document.documentElement).getPropertyValue('--accent-dim').trim();
        const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
        toast.style.cssText = `position:fixed;bottom:24px;right:24px;background:${bgCard};color:${textPrimary};padding:12px 24px;border-radius:10px;z-index:9999;font-size:13px;font-weight:500;border:1px solid ${accentDim};box-shadow:0 4px 16px rgba(0,0,0,0.5);animation:toastIn 0.3s ease;font-family:inherit;display:flex;align-items:center;gap:8px;`;
        toast.innerHTML = `<span style="color:${accentColor};font-size:16px;">✓</span> ${message}`;
        document.body.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 2000);
    }

    newChat() {
        const chatId = Date.now().toString();
        const chat = {
            id: chatId,
            title: '新对话',
            messages: [],
            createdAt: new Date()
        };
        
        this.chats.unshift(chat);
        this.currentChat = chat;
        
        this.updateChatHistory();
        window.chatManager?.clearMessages();
    }

    updateChatHistory() {
        const container = document.getElementById('chat-history');
        if (!container) return;
        
        container.innerHTML = this.chats.map(chat => `
            <div class="chat-item ${chat.id === this.currentChat?.id ? 'active' : ''}" 
                 data-chat-id="${chat.id}">
                <span class="chat-title">${chat.title}</span>
                <span class="chat-time">${this.formatTime(chat.createdAt)}</span>
            </div>
        `).join('');

        container.querySelectorAll('.chat-item').forEach(item => {
            item.addEventListener('click', () => {
                const chatId = item.dataset.chatId;
                this.selectChat(chatId);
            });
        });
    }

    selectChat(chatId) {
        this.currentChat = this.chats.find(c => c.id === chatId);
        this.updateChatHistory();
        
        if (this.currentChat) {
            window.chatManager?.loadMessages(this.currentChat.messages);
        }
    }

    formatTime(date) {
        const now = new Date();
        const diff = now - date;
        
        if (diff < 60000) return '刚刚';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
        return date.toLocaleDateString();
    }

    openToolPanel(tool) {
        const panel = document.getElementById('right-panel');
        const title = document.getElementById('panel-title');
        const content = document.getElementById('panel-content');
        
        this.currentTool = tool;
        
        const titles = {
            files: '文件管理',
            terminal: '终端',
            scheduler: '定时任务',
            mcp: 'MCP / Skills'
        };
        
        title.textContent = titles[tool] || tool;
        content.innerHTML = this.getToolContent(tool);
        
        panel.style.display = 'flex';
        this.setupToolEventListeners(tool);
    }

    getToolContent(tool) {
        switch (tool) {
            case 'files':
                return this.getFileExplorerHTML();
            case 'terminal':
                return this.getTerminalHTML();
            case 'scheduler':
                return this.getSchedulerHTML();
            case 'mcp':
                return this.getMCPHTML() + '<div class="mcp-section"><div class="mcp-section-title">可用技能 (Skills)</div>' + this.getSkillsHTML() + '</div>';
            case 'git':
                return this.getGitHTML();
            case 'workflow':
                return this.getWorkflowHTML();
            default:
                return '<p>功能开发中...</p>';
        }
    }

    getWorkflowHTML() {
        const workflows = [
            { id: 'code-review', name: '代码审查', icon: '🔍', desc: '审查代码质量、安全性和最佳实践', prompt: '请审查以下代码，检查：1.代码质量 2.潜在bug 3.安全问题 4.性能问题 5.最佳实践' },
            { id: 'debug', name: '调试助手', icon: '🐛', desc: '帮助定位和修复代码问题', prompt: '请帮我调试以下错误，分析原因并提供修复方案：' },
            { id: 'refactor', name: '代码重构', icon: '♻️', desc: '优化代码结构和可读性', prompt: '请重构以下代码，提高可读性和可维护性，遵循最佳实践：' },
            { id: 'test-gen', name: '生成测试', icon: '🧪', desc: '自动生成单元测试', prompt: '请为以下代码生成完整的单元测试，覆盖主要场景和边界情况：' },
            { id: 'doc-gen', name: '生成文档', icon: '📝', desc: '生成代码文档和注释', prompt: '请为以下代码生成详细的文档注释，包括功能说明、参数说明和使用示例：' },
            { id: 'api-design', name: 'API设计', icon: '🔗', desc: '设计RESTful API接口', prompt: '请帮我设计一个RESTful API，包括：接口路径、请求方法、参数说明、响应格式：' },
            { id: 'sql-gen', name: 'SQL生成', icon: '🗄️', desc: '根据需求生成SQL语句', prompt: '请根据以下需求生成SQL语句，包括建表语句和查询语句：' },
            { id: 'explain', name: '代码解释', icon: '💡', desc: '详细解释代码逻辑', prompt: '请详细解释以下代码的功能和逻辑，包括每一步的作用：' }
        ];

        return `
            <div class="workflow-panel">
                <div class="workflow-header">
                    <span class="workflow-title">工作流模板</span>
                </div>
                <div class="workflow-list">
                    ${workflows.map(w => `
                        <div class="workflow-card" data-workflow-id="${w.id}" data-prompt="${this.escapeHtml(w.prompt)}">
                            <div class="workflow-icon">${w.icon}</div>
                            <div class="workflow-info">
                                <span class="workflow-name">${w.name}</span>
                                <span class="workflow-desc">${w.desc}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    executeWorkflow(prompt) {
        document.getElementById('message-input').value = prompt;
        window.chatManager?.sendMessage();
    }

    getGitHTML() {
        if (!this.currentDir) {
            return '<div class="empty-state small"><p>请先打开一个文件夹</p></div>';
        }
        return `
            <div class="git-panel">
                <div class="git-header">
                    <span class="git-title">Git</span>
                    <button class="file-explorer-btn" id="git-refresh-btn" title="刷新">🔄</button>
                </div>
                <div class="git-branch" id="git-branch">加载中...</div>
                <div class="git-section">
                    <div class="git-section-title">变更文件</div>
                    <div class="git-file-list" id="git-file-list"></div>
                </div>
                <div class="git-section">
                    <div class="git-section-title">提交</div>
                    <div class="git-commit-form">
                        <input type="text" id="git-commit-msg" class="qa-input" placeholder="提交信息...">
                        <button class="btn btn-primary" id="git-commit-btn" style="width:100%">提交所有变更</button>
                    </div>
                </div>
                <div class="git-section">
                    <div class="git-section-title">最近提交</div>
                    <div class="git-log" id="git-log"></div>
                </div>
            </div>
        `;
    }

    async loadGitStatus() {
        if (!this.currentDir || !window.electronAPI) return;
        try {
            const result = await window.electronAPI.gitStatus(this.currentDir);
            const branchEl = document.getElementById('git-branch');
            const fileListEl = document.getElementById('git-file-list');
            const logEl = document.getElementById('git-log');
            
            if (!result.success) {
                if (branchEl) branchEl.textContent = '非Git仓库';
                return;
            }
            
            if (branchEl) branchEl.textContent = `分支: ${result.branch || 'HEAD'}`;
            
            if (fileListEl) {
                if (result.files.length === 0) {
                    fileListEl.innerHTML = '<div class="empty-state small"><p>无变更</p></div>';
                } else {
                    fileListEl.innerHTML = result.files.map(f => {
                        const statusMap = { 'M': '修改', 'A': '新增', 'D': '删除', '??': '未跟踪', 'R': '重命名' };
                        const statusText = statusMap[f.status] || f.status;
                        const statusClass = f.status === '??' ? 'untracked' : 'modified';
                        return `<div class="git-file-item" data-file="${this.escapeHtml(f.file)}">
                            <span class="git-file-status ${statusClass}">${statusText}</span>
                            <span class="git-file-name">${this.escapeHtml(f.file)}</span>
                        </div>`;
                    }).join('');
                }
            }
            
            if (logEl) {
                logEl.innerHTML = result.log.map(line => {
                    const [hash, ...rest] = line.split(' ');
                    return `<div class="git-log-item">
                        <span class="git-hash">${hash}</span>
                        <span class="git-msg">${this.escapeHtml(rest.join(' '))}</span>
                    </div>`;
                }).join('');
            }
        } catch (e) {
            console.error('Git error:', e);
        }
    }

    async gitCommit() {
        const msgInput = document.getElementById('git-commit-msg');
        const msg = msgInput?.value?.trim();
        if (!msg) { this.showToast('请输入提交信息'); return; }
        
        try {
            const result = await window.electronAPI.gitCommit(this.currentDir, msg);
            if (result.success) {
                this.showToast('提交成功');
                if (msgInput) msgInput.value = '';
                this.loadGitStatus();
            } else {
                this.showToast('提交失败: ' + result.error);
            }
        } catch (e) {
            this.showToast('提交失败');
        }
    }

    getFileExplorerHTML() {
        return `
            <div class="file-explorer">
                <div class="file-explorer-header">
                    <span class="file-explorer-title">工作区</span>
                    <div class="file-explorer-actions">
                        <button class="file-explorer-btn" id="open-folder-btn" title="打开文件夹">📂</button>
                        <button class="file-explorer-btn" id="refresh-files-btn" title="刷新">🔄</button>
                    </div>
                </div>
                <div class="file-search-container">
                    <input type="text" id="file-search-input" class="file-search-input" placeholder="搜索文件..." autocomplete="off">
                </div>
                <div class="file-tree" id="file-tree">
                    <div style="padding:20px;color:#808080;text-align:center;font-size:13px;">
                        点击 📂 按钮打开文件夹
                    </div>
                </div>
            </div>
        `;
    }

    getTerminalHTML() {
        return `
            <div class="terminal-panel">
                <div class="terminal-header">
                    <span class="terminal-title">终端</span>
                    <button class="file-explorer-btn" id="clear-terminal-btn" title="清空">🗑️</button>
                </div>
                <div class="terminal-display" id="terminal-display">
                    <div>MiMo Code Terminal v1.0.0</div>
                    <div>输入命令或问题，MiMo AI 将帮你处理</div>
                    <div>输入 'help' 查看内置命令</div>
                    <div></div>
                </div>
                <div class="terminal-input-container">
                    <span class="terminal-prompt">$</span>
                    <input type="text" class="terminal-input" id="terminal-input" 
                           placeholder="输入命令或问题..." autocomplete="off">
                </div>
            </div>
        `;
    }

    getSchedulerHTML() {
        const tasks = window.taskScheduler?.getAllTasks() || [];
        const taskListHTML = tasks.length === 0
            ? `<div class="empty-state">
                <div class="empty-icon">⏰</div>
                <p>暂无定时任务</p>
                <span>创建任务让 AI 定时执行分析</span>
               </div>`
            : tasks.map(task => `
                <div class="scheduler-task ${task.enabled ? '' : 'disabled'}" data-task-id="${task.id}">
                    <div class="scheduler-task-header">
                        <div class="scheduler-task-info">
                            <span class="scheduler-task-name">${this.escapeHtml(task.name)}</span>
                            <span class="scheduler-task-freq">${window.taskScheduler.getFrequencyLabel(task.frequency)}</span>
                        </div>
                        <div class="scheduler-task-toggle">
                            <label class="toggle-switch">
                                <input type="checkbox" ${task.enabled ? 'checked' : ''} data-toggle-task="${task.id}">
                                <span class="toggle-slider"></span>
                            </label>
                        </div>
                    </div>
                    <div class="scheduler-task-meta">
                        <span>上次执行: ${window.taskScheduler.formatTime(task.lastRun)}</span>
                        <span>下次执行: ${window.taskScheduler.formatNextRun(task.nextRun)}</span>
                        <span>已执行 ${task.runCount} 次</span>
                    </div>
                    ${task.history.length > 0 ? `
                    <div class="scheduler-task-latest">
                        <span class="latest-label">最近结果:</span>
                        <span class="latest-status ${task.history[0].status}">${task.history[0].status === 'success' ? '成功' : task.history[0].status === 'error' ? '失败' : '运行中'}</span>
                    </div>` : ''}
                    <div class="scheduler-task-actions">
                        <button class="task-action-btn run-now" data-run-task="${task.id}" title="立即执行">▶</button>
                        <button class="task-action-btn view-history" data-history-task="${task.id}" title="执行历史">📋</button>
                        <button class="task-action-btn delete-task" data-delete-task="${task.id}" title="删除">🗑</button>
                    </div>
                </div>
            `).join('');

        return `
            <div class="scheduler-panel">
                <div class="scheduler-header">
                    <span class="scheduler-title">定时任务</span>
                    <button class="file-explorer-btn create-task-btn" id="create-task-btn" title="新建任务">＋</button>
                </div>
                <div class="scheduler-list" id="scheduler-list">
                    ${taskListHTML}
                </div>
            </div>
        `;
    }

    getMCPHTML() {
        const servers = window.mcpManager?.getAllServers() || [];
        const presets = window.mcpManager?.getPresetServers() || [];

        const serverListHTML = servers.length === 0
            ? ''
            : servers.map(server => `
                <div class="mcp-server ${server.enabled ? '' : 'disabled'}" data-server-id="${server.id}">
                    <div class="mcp-server-header">
                        <div class="mcp-server-info">
                            <span class="mcp-server-icon">${this.getMCPTypeIcon(server.type)}</span>
                            <div>
                                <span class="mcp-server-name">${this.escapeHtml(server.name)}</span>
                                <span class="mcp-server-type">${server.type}</span>
                            </div>
                        </div>
                        <label class="toggle-switch">
                            <input type="checkbox" ${server.enabled ? 'checked' : ''} data-toggle-server="${server.id}">
                            <span class="toggle-slider"></span>
                        </label>
                    </div>
                    <div class="mcp-server-desc">${this.escapeHtml(server.description)}</div>
                    <div class="mcp-server-tools">${window.mcpManager.formatTools(server.tools)}</div>
                    <div class="mcp-server-actions">
                        <button class="task-action-btn" data-connect-server="${server.id}" title="测试连接">🔗</button>
                        <button class="task-action-btn" data-delete-server="${server.id}" title="删除">🗑</button>
                    </div>
                </div>
            `).join('');

        const presetListHTML = presets.filter(p => !servers.find(s => s.name === p.name)).map(preset => `
            <div class="mcp-preset" data-preset-name="${preset.name}">
                <div class="mcp-preset-info">
                    <span class="mcp-server-icon">${this.getMCPTypeIcon(preset.type)}</span>
                    <div>
                        <span class="mcp-server-name">${preset.name}</span>
                        <span class="mcp-server-desc">${preset.description}</span>
                    </div>
                </div>
                <button class="skill-btn" data-add-preset="${preset.name}">添加</button>
            </div>
        `).join('');

        return `
            <div class="mcp-panel">
                <div class="mcp-section">
                    <div class="mcp-section-title">已连接的服务器</div>
                    ${serverListHTML || '<div class="empty-state small"><p>暂无服务器</p></div>'}
                </div>
                <div class="mcp-section">
                    <div class="mcp-section-title">预置 MCP 服务</div>
                    <div class="mcp-presets">
                        ${presetListHTML || '<div class="empty-state small"><p>所有预置服务已添加</p></div>'}
                    </div>
                </div>
                <div class="mcp-section">
                    <div class="mcp-section-title">自定义 MCP 服务器</div>
                    <div class="mcp-add-form">
                        <input type="text" id="mcp-custom-name" class="qa-input" placeholder="服务器名称" style="margin-bottom:8px">
                        <input type="text" id="mcp-custom-url" class="qa-input" placeholder="MCP Server URL" style="margin-bottom:8px">
                        <select id="mcp-custom-type" class="form-select" style="margin-bottom:8px">
                            <option value="custom">自定义</option>
                            <option value="github">GitHub</option>
                            <option value="filesystem">文件系统</option>
                            <option value="database">数据库</option>
                            <option value="web">Web 服务</option>
                        </select>
                        <button class="btn btn-primary" id="add-custom-mcp" style="width:100%">添加服务器</button>
                    </div>
                </div>
            </div>
        `;
    }

    getMCPTypeIcon(type) {
        const icons = {
            'github': '🐙',
            'filesystem': '📁',
            'sqlite': '🗄',
            'database': '🗄',
            'web': '🌐',
            'memory': '🧠',
            'custom': '🔌'
        };
        return icons[type] || '🔌';
    }

    setupToolEventListeners(tool) {
        switch (tool) {
            case 'terminal':
                const terminalInput = document.getElementById('terminal-input');
                terminalInput?.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        this.executeTerminalCommand(terminalInput.value);
                        terminalInput.value = '';
                    }
                });
                
                document.getElementById('clear-terminal-btn')?.addEventListener('click', () => {
                    const display = document.getElementById('terminal-display');
                    if (display) {
                        display.innerHTML = '<div>MiMo Code Terminal v1.0.0</div><div>输入命令或问题，MiMo AI 将帮你处理</div><div>输入 \'help\' 查看内置命令</div><div></div>';
                    }
                });
                break;
                
            case 'files':
                document.getElementById('open-folder-btn')?.addEventListener('click', async () => {
                    if (window.electronAPI) {
                        const dirPath = await window.electronAPI.selectDirectory();
                        if (dirPath) {
                            this.currentDir = dirPath;
                            this.loadDirectory(dirPath);
                        }
                    }
                });
                
                document.getElementById('refresh-files-btn')?.addEventListener('click', () => {
                    if (this.currentDir) {
                        this.loadDirectory(this.currentDir);
                    }
                });

                const searchInput = document.getElementById('file-search-input');
                let searchTimeout;
                searchInput?.addEventListener('input', (e) => {
                    clearTimeout(searchTimeout);
                    const query = e.target.value.trim();
                    if (!query) {
                        if (this.currentDir) this.loadDirectory(this.currentDir);
                        return;
                    }
                    searchTimeout = setTimeout(() => this.searchFiles(query), 300);
                });
                break;

            case 'scheduler':
                this.setupSchedulerListeners();
                break;

            case 'mcp':
                this.setupMCPListeners();
                break;
            case 'git':
                this.loadGitStatus();
                document.getElementById('git-refresh-btn')?.addEventListener('click', () => this.loadGitStatus());
                document.getElementById('git-commit-btn')?.addEventListener('click', () => this.gitCommit());
                document.getElementById('git-commit-msg')?.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.gitCommit(); }
                });
                break;
            case 'workflow':
                document.querySelectorAll('.workflow-card').forEach(card => {
                    card.addEventListener('click', () => {
                        const prompt = card.dataset.prompt;
                        this.executeWorkflow(prompt);
                    });
                });
                break;
        }
    }

    setupSchedulerListeners() {
        document.getElementById('create-task-btn')?.addEventListener('click', () => {
            this.openCreateTaskModal();
        });

        document.getElementById('close-create-task')?.addEventListener('click', () => {
            this.closeCreateTaskModal();
        });
        document.getElementById('cancel-create-task')?.addEventListener('click', () => {
            this.closeCreateTaskModal();
        });
        document.querySelector('#create-task-modal .modal-overlay')?.addEventListener('click', () => {
            this.closeCreateTaskModal();
        });
        document.getElementById('confirm-create-task')?.addEventListener('click', () => {
            this.confirmCreateTask();
        });

        document.querySelectorAll('[data-toggle-task]').forEach(el => {
            el.addEventListener('change', (e) => {
                window.taskScheduler?.toggleTask(e.target.dataset.toggleTask);
                this.refreshSchedulerPanel();
            });
        });

        document.querySelectorAll('[data-run-task]').forEach(el => {
            el.addEventListener('click', async (e) => {
                const taskId = e.currentTarget.dataset.runTask;
                e.currentTarget.textContent = '⏳';
                e.currentTarget.disabled = true;
                await window.taskScheduler?.executeTask(taskId);
                this.refreshSchedulerPanel();
            });
        });

        document.querySelectorAll('[data-history-task]').forEach(el => {
            el.addEventListener('click', (e) => {
                this.showTaskHistory(e.currentTarget.dataset.historyTask);
            });
        });

        document.querySelectorAll('[data-delete-task]').forEach(el => {
            el.addEventListener('click', (e) => {
                if (confirm('确定删除此任务？')) {
                    window.taskScheduler?.removeTask(e.currentTarget.dataset.deleteTask);
                    this.refreshSchedulerPanel();
                }
            });
        });
    }

    openCreateTaskModal() {
        const modal = document.getElementById('create-task-modal');
        const mcpSelect = document.getElementById('task-mcp');
        if (!modal) return;

        const servers = window.mcpManager?.getEnabledServers() || [];
        if (mcpSelect) {
            mcpSelect.innerHTML = '<option value="">不使用 MCP</option>' +
                servers.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
        }

        document.getElementById('task-name').value = '';
        document.getElementById('task-prompt').value = '';
        document.getElementById('task-frequency').value = 'daily';
        document.getElementById('task-time').value = '09:00';

        modal.style.display = 'block';
        setTimeout(() => document.getElementById('task-name')?.focus(), 100);
    }

    closeCreateTaskModal() {
        const modal = document.getElementById('create-task-modal');
        if (modal) modal.style.display = 'none';
    }

    confirmCreateTask() {
        const name = document.getElementById('task-name')?.value?.trim();
        const prompt = document.getElementById('task-prompt')?.value?.trim();
        const frequency = document.getElementById('task-frequency')?.value;
        const time = document.getElementById('task-time')?.value;
        const mcpServer = document.getElementById('task-mcp')?.value;

        if (!name) {
            const el = document.getElementById('task-name');
            if (el) { el.style.borderColor = 'var(--error)'; setTimeout(() => el.style.borderColor = '', 1500); }
            return;
        }
        if (!prompt) {
            const el = document.getElementById('task-prompt');
            if (el) { el.style.borderColor = 'var(--error)'; setTimeout(() => el.style.borderColor = '', 1500); }
            return;
        }

        window.taskScheduler?.addTask({ name, prompt, frequency, time, mcpServer });
        this.closeCreateTaskModal();
        this.refreshSchedulerPanel();
    }

    refreshSchedulerPanel() {
        if (this.currentTool === 'scheduler') {
            const content = document.getElementById('panel-content');
            if (content) {
                content.innerHTML = this.getSchedulerHTML();
                this.setupSchedulerListeners();
            }
        }
    }

    showTaskHistory(taskId) {
        const task = window.taskScheduler?.getTask(taskId);
        if (!task) return;

        const historyHTML = task.history.length === 0
            ? '<div class="empty-state small"><p>暂无执行记录</p></div>'
            : task.history.map(h => `
                <div class="history-item">
                    <div class="history-meta">
                        <span class="history-status ${h.status}">${h.status === 'success' ? '✓' : h.status === 'error' ? '✗' : '⏳'}</span>
                        <span class="history-time">${window.taskScheduler.formatTime(h.timestamp)}</span>
                    </div>
                    <div class="history-response">${this.escapeHtml(h.response || '').substring(0, 200)}${(h.response || '').length > 200 ? '...' : ''}</div>
                </div>
            `).join('');

        const content = document.getElementById('panel-content');
        if (content) {
            content.innerHTML = `
                <div class="scheduler-panel">
                    <div class="scheduler-header">
                        <button class="file-explorer-btn" id="back-to-tasks" title="返回">←</button>
                        <span class="scheduler-title">${this.escapeHtml(task.name)} - 执行历史</span>
                    </div>
                    <div class="history-list">${historyHTML}</div>
                </div>
            `;
            document.getElementById('back-to-tasks')?.addEventListener('click', () => this.refreshSchedulerPanel());
        }
    }

    setupMCPListeners() {
        document.querySelectorAll('[data-toggle-server]').forEach(el => {
            el.addEventListener('change', (e) => {
                window.mcpManager?.toggleServer(e.target.dataset.toggleServer);
                this.refreshMCPPanel();
            });
        });

        document.querySelectorAll('[data-connect-server]').forEach(el => {
            el.addEventListener('click', async (e) => {
                const result = await window.mcpManager?.testConnection(e.currentTarget.dataset.connectServer);
                if (result?.success) {
                    this.showToast('连接成功');
                } else {
                    this.showToast(result?.error || '连接失败');
                }
            });
        });

        document.querySelectorAll('[data-delete-server]').forEach(el => {
            el.addEventListener('click', (e) => {
                if (confirm('确定删除此 MCP 服务器？')) {
                    window.mcpManager?.removeServer(e.currentTarget.dataset.deleteServer);
                    this.refreshMCPPanel();
                }
            });
        });

        document.querySelectorAll('[data-add-preset]').forEach(el => {
            el.addEventListener('click', (e) => {
                const presetName = e.currentTarget.dataset.addPreset;
                const preset = window.mcpManager?.getPresetServers().find(p => p.name === presetName);
                if (preset) {
                    window.mcpManager?.addServer(preset);
                    this.refreshMCPPanel();
                    this.showToast(`已添加 ${presetName}`);
                }
            });
        });

        document.querySelectorAll('.skill-action-btn').forEach(el => {
            el.addEventListener('click', (e) => {
                const skillName = e.currentTarget.dataset.skill;
                const actionName = e.currentTarget.dataset.action;
                this.executeSkill(skillName, actionName);
            });
        });

        document.getElementById('add-custom-mcp')?.addEventListener('click', () => {
            const name = document.getElementById('mcp-custom-name')?.value?.trim();
            const url = document.getElementById('mcp-custom-url')?.value?.trim();
            const type = document.getElementById('mcp-custom-type')?.value;

            if (!name || !url) {
                this.showToast('请填写名称和 URL');
                return;
            }

            window.mcpManager?.addServer({ name, url, type, description: '自定义 MCP 服务器', tools: [] });
            this.refreshMCPPanel();
            this.showToast(`已添加 ${name}`);
        });
    }

    refreshMCPPanel() {
        if (this.currentTool === 'mcp') {
            const content = document.getElementById('panel-content');
            if (content) {
                content.innerHTML = this.getMCPHTML() + '<div class="mcp-section"><div class="mcp-section-title">可用技能 (Skills)</div>' + this.getSkillsHTML() + '</div>';
                this.setupMCPListeners();
            }
        }
    }

    escapeHtml(str) {
        if (!str) return '';
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    async loadDirectory(dirPath) {
        if (window.electronAPI) {
            const items = await window.electronAPI.listDirectory(dirPath);
            this.renderFileTree(items, dirPath);
        }
    }

    async searchFiles(query) {
        if (!this.currentDir || !window.electronAPI) return;
        try {
            const results = await window.electronAPI.searchFiles(this.currentDir, query);
            this.renderSearchResults(results, query);
        } catch (e) {
            console.error('Search error:', e);
        }
    }

    renderSearchResults(results, query) {
        const fileTree = document.getElementById('file-tree');
        if (!fileTree) return;

        if (results.length === 0) {
            fileTree.innerHTML = '<div style="padding:20px;color:#808080;text-align:center;font-size:13px;">未找到匹配文件</div>';
            return;
        }

        fileTree.innerHTML = results.map(item => {
            const ext = item.name.split('.').pop()?.toLowerCase() || '';
            const iconClass = item.isDirectory ? 'folder' : `file ${this.getFileIconClass(ext)}`;
            const highlighted = item.name.replace(new RegExp(`(${query})`, 'gi'), '<mark>$1</mark>');
            
            return `
                <div class="file-tree-item ${iconClass}" 
                     data-path="${item.path}" 
                     data-is-directory="${item.isDirectory}"
                     data-name="${item.name}">
                    <span class="icon"></span>
                    <span>${highlighted}</span>
                </div>
            `;
        }).join('');

        fileTree.querySelectorAll('.file-tree-item').forEach(item => {
            item.addEventListener('click', () => {
                const isDir = item.dataset.isDirectory === 'true';
                const path = item.dataset.path;
                const name = item.dataset.name;
                if (isDir) {
                    this.loadDirectory(path);
                    const searchInput = document.getElementById('file-search-input');
                    if (searchInput) searchInput.value = '';
                } else {
                    this.openFile(path, name);
                }
            });
        });
    }

    renderFileTree(items, basePath) {
        const fileTree = document.getElementById('file-tree');
        if (!fileTree || !items) return;
        
        if (items.length === 0) {
            fileTree.innerHTML = '<div style="padding:20px;color:#808080;text-align:center;font-size:13px;">空文件夹</div>';
            return;
        }
        
        const sortedItems = items.sort((a, b) => {
            if (a.isDirectory && !b.isDirectory) return -1;
            if (!a.isDirectory && b.isDirectory) return 1;
            return a.name.localeCompare(b.name);
        });
        
        fileTree.innerHTML = sortedItems.map(item => {
            const ext = item.name.split('.').pop()?.toLowerCase() || '';
            const iconClass = item.isDirectory ? 'folder' : `file ${this.getFileIconClass(ext)}`;
            
            return `
                <div class="file-tree-item ${iconClass}" 
                     data-path="${item.path}" 
                     data-is-directory="${item.isDirectory}"
                     data-name="${item.name}">
                    <span class="icon"></span>
                    <span>${item.name}</span>
                </div>
            `;
        }).join('');
        
        fileTree.querySelectorAll('.file-tree-item').forEach(item => {
            item.addEventListener('click', () => {
                const isDir = item.dataset.isDirectory === 'true';
                const path = item.dataset.path;
                const name = item.dataset.name;
                
                if (isDir) {
                    this.loadDirectory(path);
                } else {
                    this.openFile(path, name);
                }
            });
        });
    }

    getFileIconClass(ext) {
        const iconMap = {
            'py': 'python',
            'js': 'javascript',
            'ts': 'typescript',
            'md': 'markdown',
            'json': 'javascript',
            'html': 'javascript',
            'css': 'javascript'
        };
        return iconMap[ext] || '';
    }

    async openFile(filePath, fileName) {
        if (window.electronAPI) {
            const result = await window.electronAPI.readFile(filePath);
            if (result.success) {
                this.openFileInEditor(filePath, fileName, result.content);
            }
        }
    }

    openFileInEditor(filePath, fileName, content) {
        const panel = document.getElementById('right-panel');
        const title = document.getElementById('panel-title');
        const panelContent = document.getElementById('panel-content');
        
        this.currentEditorFile = filePath;
        this.currentEditorLang = this.getLanguageFromExt(fileName.split('.').pop()?.toLowerCase() || '');
        title.textContent = fileName;
        
        const lang = this.currentEditorLang;
        const runLangs = ['JavaScript', 'Python', 'Shell', 'Batch', 'Ruby', 'TypeScript'];
        const canRun = runLangs.includes(lang);
        
        panelContent.innerHTML = `
            <div class="editor-panel">
                <div class="editor-toolbar">
                    <span class="editor-filename">${this.escapeHtml(fileName)}</span>
                    <div class="editor-actions">
                        ${canRun ? '<button class="editor-btn run-btn" id="editor-run-btn" title="运行 (Ctrl+R)">▶ 运行</button>' : ''}
                        <button class="editor-btn" id="editor-save-btn" title="保存 (Ctrl+S)">💾 保存</button>
                        <button class="editor-btn" id="editor-ask-ai-btn" title="问AI">🤖 问AI</button>
                        <button class="editor-btn" id="editor-copy-btn" title="复制全部">📋 复制</button>
                    </div>
                </div>
                <div class="editor-lang-tag">${lang}</div>
                <div class="editor-body">
                    <textarea class="editor-textarea" id="editor-textarea" spellcheck="false">${this.escapeHtml(content)}</textarea>
                    <div class="editor-output" id="editor-output" style="display:none">
                        <div class="editor-output-header">
                            <span>输出</span>
                            <button class="editor-btn" id="editor-clear-output-btn">清除</button>
                        </div>
                        <pre class="editor-output-content" id="editor-output-content"></pre>
                    </div>
                </div>
                <div class="editor-status">
                    <span id="editor-status-text">就绪</span>
                    <span id="editor-cursor-pos">行 1, 列 1</span>
                </div>
            </div>
        `;
        
        panel.style.display = 'flex';
        
        const textarea = document.getElementById('editor-textarea');
        textarea?.focus();
        
        textarea?.addEventListener('input', () => {
            this.updateEditorCursorPos(textarea);
        });
        textarea?.addEventListener('click', () => {
            this.updateEditorCursorPos(textarea);
        });
        textarea?.addEventListener('keyup', () => {
            this.updateEditorCursorPos(textarea);
        });
        
        textarea?.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 's') {
                e.preventDefault();
                this.saveEditorFile();
            }
            if (e.ctrlKey && e.key === 'r') {
                e.preventDefault();
                this.runEditorCode();
            }
            if (e.key === 'Tab') {
                e.preventDefault();
                const start = textarea.selectionStart;
                const end = textarea.selectionEnd;
                textarea.value = textarea.value.substring(0, start) + '    ' + textarea.value.substring(end);
                textarea.selectionStart = textarea.selectionEnd = start + 4;
            }
        });
        
        document.getElementById('editor-save-btn')?.addEventListener('click', () => this.saveEditorFile());
        document.getElementById('editor-run-btn')?.addEventListener('click', () => this.runEditorCode());
        document.getElementById('editor-clear-output-btn')?.addEventListener('click', () => {
            const output = document.getElementById('editor-output');
            const content = document.getElementById('editor-output-content');
            if (output) output.style.display = 'none';
            if (content) content.textContent = '';
        });
        document.getElementById('editor-copy-btn')?.addEventListener('click', () => {
            navigator.clipboard.writeText(textarea.value);
            this.showToast('已复制到剪贴板');
        });
        document.getElementById('editor-ask-ai-btn')?.addEventListener('click', () => {
            const selected = textarea.value.substring(textarea.selectionStart, textarea.selectionEnd);
            const code = selected || textarea.value.substring(0, 3000);
            const prompt = selected 
                ? `请解释以下代码：\n\n\`\`\`\n${code}\n\`\`\``
                : `请帮我审查文件 ${fileName} 的代码：\n\n\`\`\`\n${code}\n\`\`\``;
            document.getElementById('message-input').value = prompt;
            window.chatManager?.sendMessage();
        });
    }

    getLanguageFromExt(ext) {
        const map = {
            'js': 'JavaScript', 'jsx': 'JavaScript (JSX)', 'ts': 'TypeScript', 'tsx': 'TypeScript (TSX)',
            'py': 'Python', 'java': 'Java', 'c': 'C', 'cpp': 'C++', 'cs': 'C#',
            'go': 'Go', 'rs': 'Rust', 'rb': 'Ruby', 'php': 'PHP',
            'html': 'HTML', 'css': 'CSS', 'scss': 'SCSS', 'less': 'LESS',
            'json': 'JSON', 'yaml': 'YAML', 'yml': 'YAML', 'xml': 'XML',
            'md': 'Markdown', 'txt': 'Text', 'sh': 'Shell', 'bat': 'Batch',
            'sql': 'SQL', 'vue': 'Vue', 'svelte': 'Svelte'
        };
        return map[ext] || ext.toUpperCase();
    }

    updateEditorCursorPos(textarea) {
        if (!textarea) return;
        const pos = textarea.selectionStart;
        const text = textarea.value.substring(0, pos);
        const lines = text.split('\n');
        const line = lines.length;
        const col = lines[lines.length - 1].length + 1;
        const el = document.getElementById('editor-cursor-pos');
        if (el) el.textContent = `行 ${line}, 列 ${col}`;
    }

    async saveEditorFile() {
        if (!this.currentEditorFile) return;
        const textarea = document.getElementById('editor-textarea');
        const status = document.getElementById('editor-status-text');
        if (!textarea) return;
        
        if (status) status.textContent = '保存中...';
        
        try {
            const result = await window.electronAPI.writeFile(this.currentEditorFile, textarea.value);
            if (result.success) {
                if (status) status.textContent = '已保存';
                this.showToast('文件已保存');
                setTimeout(() => { if (status) status.textContent = '就绪'; }, 2000);
            } else {
                if (status) status.textContent = '保存失败';
                this.showToast('保存失败: ' + result.error);
            }
        } catch (e) {
            if (status) status.textContent = '保存失败';
            this.showToast('保存失败');
        }
    }

    async runEditorCode() {
        const textarea = document.getElementById('editor-textarea');
        const output = document.getElementById('editor-output');
        const outputContent = document.getElementById('editor-output-content');
        const status = document.getElementById('editor-status-text');
        if (!textarea) return;

        const langMap = {
            'JavaScript': 'javascript', 'TypeScript': 'typescript',
            'Python': 'python', 'Shell': 'sh', 'Batch': 'bat',
            'Ruby': 'ruby', 'Go': 'go', 'Rust': 'rust', 'Java': 'java'
        };
        const lang = langMap[this.currentEditorLang];
        if (!lang) { this.showToast('不支持运行此语言'); return; }

        if (status) status.textContent = '运行中...';
        if (output) output.style.display = 'block';
        if (outputContent) outputContent.textContent = '执行中...';

        try {
            const result = await window.electronAPI.executeCode(textarea.value, lang);
            if (result.success) {
                if (outputContent) outputContent.textContent = result.output;
                if (status) status.textContent = '运行完成';
            } else {
                if (outputContent) {
                    outputContent.textContent = `错误:\n${result.error}`;
                    outputContent.style.color = 'var(--error)';
                }
                if (status) status.textContent = '运行失败';
            }
        } catch (e) {
            if (outputContent) outputContent.textContent = `执行错误: ${e.message}`;
            if (status) status.textContent = '运行失败';
        }
    }

    executeTerminalCommand(command) {
        const display = document.getElementById('terminal-display');
        if (!display || !command.trim()) return;
        
        display.innerHTML += `<div><span style="color:var(--accent);">$</span> ${this.escapeHtml(command)}</div>`;
        
        const cmd = command.trim().toLowerCase();
        
        if (cmd === 'clear') {
            display.innerHTML = '<div>MiMo Code Terminal v1.0.0</div><div>输入命令或问题，MiMo AI 将帮你处理</div><div>输入 \'help\' 查看内置命令</div><div></div>';
            display.scrollTop = display.scrollHeight;
            return;
        }
        
        if (cmd === 'help') {
            display.innerHTML += `
<div style="color:var(--text-muted);">
Available commands:
  help     - Show help
  clear    - Clear terminal
  pwd      - Show current path
  date     - Show date
  version  - Show version
  
  任何其他输入将发送给 MiMo AI 助手处理
</div>
<div></div>`;
            display.scrollTop = display.scrollHeight;
            return;
        }
        
        if (cmd === 'pwd') {
            display.innerHTML += `<div style="color:var(--text-muted);">${this.escapeHtml(this.currentDir || 'C:\\Users\\NINGMEI\\Desktop\\mimocode-desktop')}</div><div></div>`;
            display.scrollTop = display.scrollHeight;
            return;
        }
        
        if (cmd === 'date') {
            display.innerHTML += `<div style="color:var(--text-muted);">${new Date().toLocaleString('zh-CN')}</div><div></div>`;
            display.scrollTop = display.scrollHeight;
            return;
        }
        
        if (cmd === 'version') {
            display.innerHTML += `<div style="color:var(--text-muted);">MiMo Code Terminal v1.0.0</div><div></div>`;
            display.scrollTop = display.scrollHeight;
            return;
        }
        
        this.executeWithAI(command);
    }

    async executeWithAI(command) {
        const display = document.getElementById('terminal-display');
        const input = document.getElementById('terminal-input');
        if (!display) return;
        
        if (input) input.disabled = true;
        
        const loadingId = 'loading-' + Date.now();
        display.innerHTML += `<div id="${loadingId}" style="color:var(--accent);">思考中...</div>`;
        display.scrollTop = display.scrollHeight;
        
        try {
            const apiKey = window.modelManager?.getApiKey();
            if (!apiKey) {
                document.getElementById(loadingId)?.remove();
                display.innerHTML += `<div style="color:var(--error);">未配置 API Key，请在设置中配置</div><div></div>`;
                display.scrollTop = display.scrollHeight;
                return;
            }
            
            const mcpServers = window.mcpManager?.getEnabledServers() || [];
            let mcpContext = '';
            if (mcpServers.length > 0) {
                mcpContext = '\n\n可用的 MCP 工具:\n' + mcpServers.map(s => `- ${s.name}: ${s.tools.join(', ')}`).join('\n');
            }

            const response = await window.modelManager.generateResponse([
                { role: 'user', content: command }
            ], {
                systemPrompt: `你是一个终端命令助手。用户会输入终端命令或编程相关问题，你需要：
1. 如果是有效的终端命令，解释该命令的作用和用法
2. 如果是编程问题，给出简洁的回答
3. 如果需要执行操作，给出具体的命令或代码
4. 回答要简洁，使用等宽字体友好的格式
5. 不要使用 markdown 格式，用纯文本回答
6. 用中文回答${mcpContext}`,
                maxTokens: 1024
            });
            
            document.getElementById(loadingId)?.remove();
            
            const formatted = response
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/\n/g, '<br>');
            
            display.innerHTML += `<div style="color:var(--text-secondary);line-height:1.6;">${formatted}</div><div></div>`;
        } catch (error) {
            document.getElementById(loadingId)?.remove();
            display.innerHTML += `<div style="color:var(--error);">错误: ${this.escapeHtml(error.message)}</div><div></div>`;
        }
        
        if (input) input.disabled = false;
        display.scrollTop = display.scrollHeight;
    }

    closeToolPanel() {
        const panel = document.getElementById('right-panel');
        panel.style.display = 'none';
        this.currentTool = null;
    }

    showExportMenu() {
        const existing = document.getElementById('export-menu');
        if (existing) { existing.remove(); return; }

        const menu = document.createElement('div');
        menu.id = 'export-menu';
        menu.style.cssText = `position:fixed;bottom:80px;left:16px;background:var(--bg-card);border:1px solid var(--border);border-radius:var(--radius-md);padding:6px;z-index:9999;box-shadow:var(--shadow-md);min-width:140px;`;
        menu.innerHTML = `
            <button class="export-option" data-format="markdown">📄 Markdown</button>
            <button class="export-option" data-format="text">📝 纯文本</button>
            <button class="export-option" data-format="json">📦 JSON</button>
        `;
        document.body.appendChild(menu);

        menu.querySelectorAll('.export-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.exportChat(e.currentTarget.dataset.format);
                menu.remove();
            });
        });

        setTimeout(() => {
            document.addEventListener('click', function handler(e) {
                if (!menu.contains(e.target)) { menu.remove(); document.removeEventListener('click', handler); }
            });
        }, 10);
    }

    exportChat(format) {
        if (!this.currentChat || !this.currentChat.messages.length) {
            this.showToast('当前没有对话内容');
            return;
        }

        const messages = this.currentChat.messages;
        const title = this.currentChat.title || '对话';
        let content = '';
        let filename = '';
        let mimeType = '';

        if (format === 'markdown') {
            content = `# ${title}\n\n`;
            content += `导出时间: ${new Date().toLocaleString('zh-CN')}\n\n---\n\n`;
            messages.forEach(msg => {
                const role = msg.role === 'user' ? '**你**' : '**MiMo**';
                content += `### ${role}\n\n${msg.content}\n\n---\n\n`;
            });
            filename = `${title}.md`;
            mimeType = 'text/markdown';
        } else if (format === 'json') {
            content = JSON.stringify({ title, exportedAt: new Date().toISOString(), messages }, null, 2);
            filename = `${title}.json`;
            mimeType = 'application/json';
        } else if (format === 'text') {
            content = `${title}\n${'='.repeat(40)}\n\n`;
            content += `导出时间: ${new Date().toLocaleString('zh-CN')}\n\n`;
            messages.forEach(msg => {
                const role = msg.role === 'user' ? '你' : 'MiMo';
                content += `[${role}]\n${msg.content}\n\n${'-'.repeat(40)}\n\n`;
            });
            filename = `${title}.txt`;
            mimeType = 'text/plain';
        }

        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast(`已导出为 ${format.toUpperCase()}`);
    }

    handleFileOpened(data) {
        console.log('File opened:', data.path);
    }

    saveCurrentFile() {
        console.log('Save file');
    }
}

window.app = new MiMoCodeApp();

const PROVIDERS = {
    mimo: {
        id: 'mimo',
        name: 'MiMo (小米)',
        baseUrl: 'https://token-plan-cn.xiaomimimo.com/v1',
        needsKey: true,
        models: [
            { id: 'mimo-v2.5-pro', name: 'MiMo V2.5 Pro', desc: '高级推理模型' },
            { id: 'mimo-v2.5', name: 'MiMo V2.5', desc: '标准模型' }
        ]
    },
    openai: {
        id: 'openai',
        name: 'OpenAI',
        baseUrl: 'https://api.openai.com/v1',
        needsKey: true,
        models: [
            { id: 'gpt-4o', name: 'GPT-4o', desc: '多模态旗舰模型' },
            { id: 'gpt-4o-mini', name: 'GPT-4o Mini', desc: '轻量高效模型' },
            { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', desc: '高性能模型' },
            { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', desc: '快速经济模型' }
        ]
    },
    deepseek: {
        id: 'deepseek',
        name: 'DeepSeek',
        baseUrl: 'https://api.deepseek.com/v1',
        needsKey: true,
        models: [
            { id: 'deepseek-chat', name: 'DeepSeek Chat', desc: '通用对话模型' },
            { id: 'deepseek-coder', name: 'DeepSeek Coder', desc: '代码专用模型' }
        ]
    },
    ollama: {
        id: 'ollama',
        name: 'Ollama (本地)',
        baseUrl: 'http://localhost:11434/v1',
        needsKey: false,
        models: [
            { id: 'llama3.1', name: 'Llama 3.1', desc: 'Meta开源模型' },
            { id: 'codellama', name: 'Code Llama', desc: '代码生成模型' },
            { id: 'qwen2.5', name: 'Qwen 2.5', desc: '通义千问模型' },
            { id: 'deepseek-coder-v2', name: 'DeepSeek Coder V2', desc: '代码模型' },
            { id: 'phi3', name: 'Phi-3', desc: '微软小模型' },
            { id: 'mistral', name: 'Mistral', desc: '高效开源模型' }
        ]
    },
    custom: {
        id: 'custom',
        name: '自定义 (OpenAI兼容)',
        baseUrl: '',
        needsKey: true,
        models: []
    }
};

class ModelManager {
    constructor() {
        this.providers = PROVIDERS;
        this.currentProvider = localStorage.getItem('mimo-provider') || 'mimo';
        this.currentModel = localStorage.getItem('mimo-model') || 'mimo-v2.5-pro';
        this.apiKeys = JSON.parse(localStorage.getItem('mimo-api-keys') || '{}');
        this.customBaseUrl = localStorage.getItem('mimo-custom-baseurl') || '';
        this.customModelsList = JSON.parse(localStorage.getItem('mimo-custom-models-list') || '[]');
        this.maxTokens = 4096;
        this.temperature = 0.7;
    }

    getProvider(id) {
        if (id === 'custom') {
            const models = this.customModelsList.map(m => ({
                id: m.modelId,
                name: m.modelName || m.modelId,
                desc: m.contextWindow ? `${m.contextWindow} tokens` : '自定义模型',
                baseUrl: m.baseUrl,
                supportsVision: m.supportsVision || false,
                contextWindow: m.contextWindow || 0
            }));
            const baseUrl = this.customModelsList.length > 0 ? this.customModelsList[0].baseUrl : this.customBaseUrl;
            return { ...this.providers.custom, baseUrl, models };
        }
        return this.providers[id] || this.providers.mimo;
    }

    getCurrentProvider() {
        return this.getProvider(this.currentProvider);
    }

    getApiKey() {
        return this.apiKeys[this.currentProvider] || '';
    }

    setApiKey(providerId, apiKey) {
        this.apiKeys[providerId] = apiKey;
        localStorage.setItem('mimo-api-keys', JSON.stringify(this.apiKeys));
    }

    setCurrentProvider(providerId) {
        this.currentProvider = providerId;
        localStorage.setItem('mimo-provider', providerId);
        const provider = this.getProvider(providerId);
        if (provider.models.length > 0 && !provider.models.find(m => m.id === this.currentModel)) {
            this.currentModel = provider.models[0].id;
            localStorage.setItem('mimo-model', this.currentModel);
        }
    }

    getCurrentModel() {
        return this.currentModel;
    }

    setCurrentModel(model) {
        this.currentModel = model;
        localStorage.setItem('mimo-model', model);
    }

    setCustomConfig(baseUrl, models) {
        this.customBaseUrl = baseUrl;
        this.customModels = models;
        localStorage.setItem('mimo-custom-baseurl', baseUrl);
        localStorage.setItem('mimo-custom-models', JSON.stringify(models));
    }

    setCustomModelConfig(config) {
        this.customModelConfig = config;
        if (config.baseUrl) this.customBaseUrl = config.baseUrl;
        localStorage.setItem('mimo-custom-model-config', JSON.stringify(config));
        if (config.baseUrl) localStorage.setItem('mimo-custom-baseurl', config.baseUrl);
    }

    getCustomModelConfig() {
        return this.customModelConfig;
    }

    addCustomModel(modelConfig) {
        const exists = this.customModelsList.find(m => m.modelId === modelConfig.modelId && m.baseUrl === modelConfig.baseUrl);
        if (exists) {
            Object.assign(exists, modelConfig);
        } else {
            this.customModelsList.push(modelConfig);
        }
        localStorage.setItem('mimo-custom-models-list', JSON.stringify(this.customModelsList));
    }

    removeCustomModel(modelId) {
        this.customModelsList = this.customModelsList.filter(m => m.modelId !== modelId);
        localStorage.setItem('mimo-custom-models-list', JSON.stringify(this.customModelsList));
        if (this.currentModel === modelId && this.customModelsList.length > 0) {
            this.currentModel = this.customModelsList[0].modelId;
            localStorage.setItem('mimo-model', this.currentModel);
        }
    }

    getCustomModelsList() {
        return this.customModelsList;
    }

    getAllProviders() {
        return Object.values(this.providers);
    }

    getModelsForProvider(providerId) {
        return this.getProvider(providerId).models;
    }

    getApiUrl(providerId) {
        return this.getProvider(providerId).baseUrl;
    }

    async testConnection(providerId) {
        const provider = this.getProvider(providerId);
        const apiKey = this.apiKeys[providerId] || '';
        
        if (providerId === 'ollama') {
            try {
                const resp = await fetch(`${provider.baseUrl}/../api/tags`);
                const data = await resp.json();
                return { success: true, models: data.models?.map(m => m.name) || [] };
            } catch (e) {
                return { success: false, error: '无法连接到 Ollama 服务，请确认 Ollama 已启动' };
            }
        }

        let baseUrl = provider.baseUrl;
        let protocol = 'openai';
        if (providerId === 'custom') {
            const cfg = this.customModelsList.length > 0 ? this.customModelsList[this.customModelsList.length - 1] : null;
            if (cfg?.baseUrl) baseUrl = cfg.baseUrl;
            if (cfg?.protocol) protocol = cfg.protocol;
        }
        
        if (provider.needsKey && !apiKey) return { success: false, error: '未配置 API Key' };
        if (providerId === 'custom' && !baseUrl) return { success: false, error: '未配置 API Base URL' };
        
        try {
            let resp;
            if (protocol === 'anthropic') {
                resp = await fetch(`${baseUrl}/messages`, {
                    method: 'POST',
                    headers: this._getHeaders(providerId, 'anthropic'),
                    body: JSON.stringify({
                        model: this.customModelsList[this.customModelsList.length - 1]?.modelId || 'test',
                        max_tokens: 1,
                        messages: [{ role: 'user', content: 'hi' }]
                    })
                });
            } else {
                resp = await fetch(`${baseUrl}/models`, {
                    headers: this._getHeaders(providerId, 'openai')
                });
            }
            if (resp.ok) return { success: true };
            const err = await resp.json().catch(() => ({}));
            return { success: false, error: err.error?.message || `API 返回 ${resp.status}` };
        } catch (e) {
            return { success: false, error: e.message };
        }
    }

    async fetchOllamaModels() {
        try {
            const resp = await fetch('http://localhost:11434/api/tags');
            const data = await resp.json();
            return (data.models || []).map(m => ({
                id: m.name,
                name: m.name,
                desc: `${(m.size / 1e9).toFixed(1)}GB`
            }));
        } catch (e) {
            return PROVIDERS.ollama.models;
        }
    }

    _getHeaders(providerId, protocol) {
        const apiKey = this.apiKeys[providerId] || '';
        const headers = { 'Content-Type': 'application/json' };
        if (protocol === 'anthropic') {
            if (apiKey) headers['x-api-key'] = apiKey;
            headers['anthropic-version'] = '2023-06-01';
        } else {
            if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
        }
        return headers;
    }

    _getModelProtocol(modelId) {
        const model = this.customModelsList.find(m => m.modelId === modelId);
        return model?.protocol || 'openai';
    }

    _getBaseUrl(providerId) {
        if (providerId === 'custom') {
            const model = this.customModelsList.find(m => m.modelId === this.currentModel);
            if (model?.baseUrl) return model.baseUrl;
            if (this.customModelsList.length > 0) return this.customModelsList[0].baseUrl;
        }
        return this.getProvider(providerId).baseUrl;
    }

    async generateResponse(messages, options = {}) {
        const providerId = options.provider || this.currentProvider;
        const apiKey = this.apiKeys[providerId] || '';
        const provider = this.getProvider(providerId);
        
        if (provider.needsKey && !apiKey) {
            throw new Error(`请在设置中配置 ${provider.name} 的 API Key`);
        }

        const baseUrl = options.baseUrl || this._getBaseUrl(providerId);
        const model = options.model || this.currentModel;
        const protocol = this._getModelProtocol(model);
        const systemPrompt = options.systemPrompt || '你是一个专业的编程助手，擅长代码分析、编写和调试。请用中文回答。';

        if (protocol === 'anthropic') {
            const response = await fetch(`${baseUrl}/messages`, {
                method: 'POST',
                headers: this._getHeaders(providerId, 'anthropic'),
                body: JSON.stringify({
                    model,
                    system: systemPrompt,
                    messages: messages.map(m => ({ role: m.role, content: m.content })),
                    max_tokens: options.maxTokens || this.maxTokens,
                    temperature: options.temperature ?? this.temperature,
                    stream: false
                })
            });
            if (!response.ok) {
                const error = await response.json().catch(() => ({}));
                throw new Error(error.error?.message || `API 错误: ${response.status}`);
            }
            const data = await response.json();
            return data.content?.[0]?.text || '';
        }

        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: this._getHeaders(providerId, 'openai'),
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...messages
                ],
                max_tokens: options.maxTokens || this.maxTokens,
                temperature: options.temperature ?? this.temperature,
                stream: false
            })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `API 错误: ${response.status}`);
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }

    async generateResponseStream(messages, options = {}, onChunk) {
        const providerId = options.provider || this.currentProvider;
        const apiKey = this.apiKeys[providerId] || '';
        const provider = this.getProvider(providerId);
        
        if (provider.needsKey && !apiKey) {
            throw new Error(`请在设置中配置 ${provider.name} 的 API Key`);
        }

        const baseUrl = options.baseUrl || this._getBaseUrl(providerId);
        const model = options.model || this.currentModel;
        const protocol = this._getModelProtocol(model);
        const systemPrompt = options.systemPrompt || '你是一个专业的编程助手，擅长代码分析、编写和调试。请用中文回答。';

        let url, body;
        if (protocol === 'anthropic') {
            url = `${baseUrl}/messages`;
            body = {
                model,
                system: systemPrompt,
                messages: messages.map(m => ({ role: m.role, content: m.content })),
                max_tokens: options.maxTokens || this.maxTokens,
                temperature: options.temperature ?? this.temperature,
                stream: true
            };
        } else {
            url = `${baseUrl}/chat/completions`;
            body = {
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...messages
                ],
                max_tokens: options.maxTokens || this.maxTokens,
                temperature: options.temperature ?? this.temperature,
                stream: true
            };
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: this._getHeaders(providerId, protocol),
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error?.message || `API 错误: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let fullText = '';
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop();

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith('data: ')) continue;
                const data = trimmed.slice(6);
                if (data === '[DONE]') return fullText;

                try {
                    const parsed = JSON.parse(data);
                    if (protocol === 'anthropic') {
                        if (parsed.type === 'content_block_delta') {
                            const text = parsed.delta?.text;
                            if (text) {
                                fullText += text;
                                if (onChunk) onChunk(text, fullText);
                            }
                        }
                    } else {
                        const delta = parsed.choices?.[0]?.delta?.content;
                        if (delta) {
                            fullText += delta;
                            if (onChunk) onChunk(delta, fullText);
                        }
                    }
                } catch (e) {}
            }
        }

        return fullText;
    }

    async analyzeImage(imageData, prompt) {
        const providerId = this.currentProvider;
        const apiKey = this.apiKeys[providerId] || '';
        const provider = this.getProvider(providerId);
        
        if (provider.needsKey && !apiKey) {
            throw new Error(`请在设置中配置 ${provider.name} 的 API Key`);
        }

        const protocol = this._getModelProtocol(this.currentModel);
        const baseUrl = this._getBaseUrl(providerId);

        if (protocol === 'anthropic') {
            const response = await fetch(`${baseUrl}/messages`, {
                method: 'POST',
                headers: this._getHeaders(providerId, 'anthropic'),
                body: JSON.stringify({
                    model: this.currentModel,
                    max_tokens: 10024,
                    messages: [{
                        role: 'user',
                        content: [
                            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageData.replace(/^data:image\/\w+;base64,/, '') } },
                            { type: 'text', text: prompt || '请描述这张图片' }
                        ]
                    }]
                })
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || '图片分析错误');
            }
            const data = await response.json();
            return data.content?.[0]?.text || '';
        }

        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: this._getHeaders(providerId, 'openai'),
            body: JSON.stringify({
                model: this.currentModel,
                messages: [
                    {
                        role: 'user',
                        content: [
                            { type: 'text', text: prompt || '请描述这张图片' },
                            { type: 'image_url', image_url: { url: imageData } }
                        ]
                    }
                ],
                max_tokens: 1000
            })
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || '图片分析错误');
        }

        const data = await response.json();
        return data.choices[0].message.content;
    }
}

window.modelManager = new ModelManager();

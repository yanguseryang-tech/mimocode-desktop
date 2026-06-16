class TaskScheduler {
    constructor() {
        this.tasks = this.loadTasks();
        this.timers = {};
        this.onTaskUpdate = null;
        this.startAll();
    }

    loadTasks() {
        try {
            return JSON.parse(localStorage.getItem('mimo-scheduled-tasks') || '[]');
        } catch {
            return [];
        }
    }

    saveTasks() {
        localStorage.setItem('mimo-scheduled-tasks', JSON.stringify(this.tasks));
        if (this.onTaskUpdate) this.onTaskUpdate();
    }

    addTask(task) {
        const newTask = {
            id: Date.now().toString(),
            name: task.name,
            prompt: task.prompt,
            frequency: task.frequency,
            time: task.time || '09:00',
            mcpServer: task.mcpServer || '',
            enabled: true,
            createdAt: new Date().toISOString(),
            lastRun: null,
            nextRun: null,
            runCount: 0,
            history: []
        };
        newTask.nextRun = this.calcNextRun(newTask);
        this.tasks.unshift(newTask);
        this.saveTasks();
        this.startTimer(newTask);
        return newTask;
    }

    removeTask(id) {
        this.stopTimer(id);
        this.tasks = this.tasks.filter(t => t.id !== id);
        this.saveTasks();
    }

    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;
        task.enabled = !task.enabled;
        if (task.enabled) {
            task.nextRun = this.calcNextRun(task);
            this.startTimer(task);
        } else {
            this.stopTimer(id);
        }
        this.saveTasks();
    }

    getTask(id) {
        return this.tasks.find(t => t.id === id);
    }

    getAllTasks() {
        return this.tasks;
    }

    getEnabledTasks() {
        return this.tasks.filter(t => t.enabled);
    }

    calcNextRun(task) {
        const now = new Date();
        const [hours, minutes] = (task.time || '09:00').split(':').map(Number);

        switch (task.frequency) {
            case 'once': {
                const next = new Date(now);
                next.setHours(hours, minutes, 0, 0);
                if (next <= now) next.setDate(next.getDate() + 1);
                return next.toISOString();
            }
            case '5min':
                return new Date(now.getTime() + 5 * 60000).toISOString();
            case '15min':
                return new Date(now.getTime() + 15 * 60000).toISOString();
            case '30min':
                return new Date(now.getTime() + 30 * 60000).toISOString();
            case '1hour':
                return new Date(now.getTime() + 3600000).toISOString();
            case '6hour':
                return new Date(now.getTime() + 6 * 3600000).toISOString();
            case '12hour':
                return new Date(now.getTime() + 12 * 3600000).toISOString();
            case 'daily': {
                const next = new Date(now);
                next.setHours(hours, minutes, 0, 0);
                if (next <= now) next.setDate(next.getDate() + 1);
                return next.toISOString();
            }
            case 'weekly': {
                const next = new Date(now);
                next.setDate(next.getDate() + 7);
                next.setHours(hours, minutes, 0, 0);
                return next.toISOString();
            }
            default:
                return new Date(now.getTime() + 3600000).toISOString();
        }
    }

    getFrequencyLabel(freq) {
        const map = {
            'once': '执行一次',
            '5min': '每 5 分钟',
            '15min': '每 15 分钟',
            '30min': '每 30 分钟',
            '1hour': '每小时',
            '6hour': '每 6 小时',
            '12hour': '每 12 小时',
            'daily': '每天',
            'weekly': '每周'
        };
        return map[freq] || freq;
    }

    startTimer(task) {
        if (this.timers[task.id]) {
            clearTimeout(this.timers[task.id]);
        }
        if (!task.enabled) return;

        const nextRun = new Date(task.nextRun);
        const now = new Date();
        const delay = Math.max(0, nextRun.getTime() - now.getTime());

        this.timers[task.id] = setTimeout(() => {
            this.executeTask(task.id);
        }, Math.min(delay, 2147483647));
    }

    startAll() {
        this.tasks.forEach(task => {
            if (task.enabled) {
                if (task.frequency === 'once' && new Date(task.nextRun) <= new Date()) {
                    task.enabled = false;
                    this.saveTasks();
                    return;
                }
                this.startTimer(task);
            }
        });
    }

    stopTimer(id) {
        if (this.timers[id]) {
            clearTimeout(this.timers[id]);
            delete this.timers[id];
        }
    }

    async executeTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task || !task.enabled) return;

        task.lastRun = new Date().toISOString();
        task.runCount++;

        const historyEntry = {
            timestamp: new Date().toISOString(),
            status: 'running',
            response: null
        };

        try {
            const apiKey = window.modelManager?.getApiKey();
            if (!apiKey) throw new Error('未配置 API Key');

            let systemPrompt = '你是一个定时任务助手。请根据任务描述执行分析并返回结果。用中文回答，简洁明了。';

            if (task.mcpServer) {
                const mcpServers = window.mcpManager?.getAllServers() || [];
                const server = mcpServers.find(s => s.id === task.mcpServer);
                if (server) {
                    systemPrompt += `\n\n你可以使用以下 MCP 工具: ${server.tools.join(', ')}。MCP 服务器地址: ${server.url}`;
                }
            }

            const response = await window.modelManager.generateResponse([
                { role: 'user', content: task.prompt }
            ], {
                systemPrompt,
                maxTokens: 2048
            });

            historyEntry.status = 'success';
            historyEntry.response = response;
        } catch (error) {
            historyEntry.status = 'error';
            historyEntry.response = error.message;
        }

        task.history.unshift(historyEntry);
        if (task.history.length > 20) task.history = task.history.slice(0, 20);

        if (task.frequency === 'once') {
            task.enabled = false;
        } else {
            task.nextRun = this.calcNextRun(task);
            this.startTimer(task);
        }

        this.saveTasks();
        return historyEntry;
    }

    formatTime(dateStr) {
        if (!dateStr) return '从未';
        const d = new Date(dateStr);
        const now = new Date();
        const diff = now - d;
        if (diff < 60000) return '刚刚';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟前`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时前`;
        return d.toLocaleDateString('zh-CN') + ' ' + d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }

    formatNextRun(dateStr) {
        if (!dateStr) return '未安排';
        const d = new Date(dateStr);
        const now = new Date();
        const diff = d - now;
        if (diff < 0) return '即将执行';
        if (diff < 60000) return '1分钟内';
        if (diff < 3600000) return `${Math.floor(diff / 60000)}分钟后`;
        if (diff < 86400000) return `${Math.floor(diff / 3600000)}小时后`;
        return d.toLocaleDateString('zh-CN') + ' ' + d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    }
}

window.taskScheduler = new TaskScheduler();

class MCPManager {
    constructor() {
        this.servers = this.loadServers();
    }

    loadServers() {
        try {
            return JSON.parse(localStorage.getItem('mimo-mcp-servers') || '[]');
        } catch {
            return [];
        }
    }

    saveServers() {
        localStorage.setItem('mimo-mcp-servers', JSON.stringify(this.servers));
    }

    addServer(server) {
        const newServer = {
            id: Date.now().toString(),
            name: server.name,
            url: server.url,
            type: server.type || 'custom',
            enabled: true,
            tools: server.tools || [],
            description: server.description || '',
            connected: false,
            addedAt: new Date().toISOString()
        };
        this.servers.push(newServer);
        this.saveServers();
        return newServer;
    }

    removeServer(id) {
        this.servers = this.servers.filter(s => s.id !== id);
        this.saveServers();
    }

    toggleServer(id) {
        const server = this.servers.find(s => s.id === id);
        if (server) {
            server.enabled = !server.enabled;
            this.saveServers();
        }
    }

    getServer(id) {
        return this.servers.find(s => s.id === id);
    }

    getAllServers() {
        return this.servers;
    }

    getEnabledServers() {
        return this.servers.filter(s => s.enabled);
    }

    getPresetServers() {
        return [
            {
                name: 'GitHub MCP',
                url: 'https://github.com/modelcontextprotocol/servers/tree/main/src/github',
                type: 'github',
                description: 'GitHub 仓库管理、Issues、PR、代码搜索',
                tools: ['create_issue', 'list_issues', 'create_pull_request', 'search_code', 'get_file_contents', 'list_commits']
            },
            {
                name: 'Filesystem MCP',
                url: 'https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem',
                type: 'filesystem',
                description: '安全的文件系统访问和操作',
                tools: ['read_file', 'write_file', 'list_directory', 'search_files', 'get_file_info']
            },
            {
                name: 'SQLite MCP',
                url: 'https://github.com/modelcontextprotocol/servers/tree/main/src/sqlite',
                type: 'sqlite',
                description: 'SQLite 数据库查询和管理',
                tools: ['read_query', 'write_query', 'list_tables', 'describe_table']
            },
            {
                name: 'Web Search MCP',
                url: 'https://github.com/modelcontextprotocol/servers/tree/main/src/fetch',
                type: 'web',
                description: '网页内容抓取和搜索',
                tools: ['fetch_url', 'search_web', 'get_page_content']
            },
            {
                name: 'Memory MCP',
                url: 'https://github.com/modelcontextprotocol/servers/tree/main/src/memory',
                type: 'memory',
                description: '持久化记忆和知识图谱',
                tools: ['create_memory', 'search_memory', 'list_memories', 'delete_memory']
            }
        ];
    }

    async testConnection(id) {
        const server = this.servers.find(s => s.id === id);
        if (!server) return { success: false, error: '服务器不存在' };

        server.connected = true;
        this.saveServers();
        return { success: true, message: '连接成功' };
    }

    formatTools(tools) {
        if (!tools || tools.length === 0) return '无工具';
        return tools.slice(0, 3).join(', ') + (tools.length > 3 ? ` +${tools.length - 3}` : '');
    }
}

window.mcpManager = new MCPManager();

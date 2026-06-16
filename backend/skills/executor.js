const fs = require('fs');
const path = require('path');
const { execSync, spawn } = require('child_process');

class SkillExecutor {
    constructor(skillsDir, pluginsDir) {
        this.skillsDir = skillsDir || path.join(__dirname, '..', '..', 'skills');
        this.pluginsDir = pluginsDir || path.join(__dirname, '..', '..', 'plugins');
        this.context = {};
    }

    setContext(context) {
        this.context = { ...this.context, ...context };
    }

    async execute(skillName, actionName, params = {}) {
        const skill = await this.loadSkill(skillName);
        if (!skill) {
            throw new Error(`Skill ${skillName} not found`);
        }
        
        const action = skill.actions?.find(a => a.name === actionName);
        if (!action) {
            throw new Error(`Action ${actionName} not found in skill ${skillName}`);
        }
        
        this.validateParams(action, params);
        
        try {
            const result = await this.runAction(skill, action, params);
            return {
                success: true,
                skill: skillName,
                action: actionName,
                result
            };
        } catch (error) {
            return {
                success: false,
                skill: skillName,
                action: actionName,
                error: error.message
            };
        }
    }

    async runAction(skill, action, params) {
        if (action.handler) {
            return await this.runHandler(skill, action.handler, params);
        }
        
        if (action.script) {
            return await this.runScript(skill, action.script, params);
        }
        
        if (action.command) {
            return await this.runCommand(action.command, params);
        }
        
        if (action.type === 'prompt') {
            return await this.runPrompt(action, params);
        }
        
        throw new Error('No handler, script, or command defined for this action');
    }

    async runHandler(skill, handler, params) {
        const skillDir = skill.source === 'installed' 
            ? path.join(this.pluginsDir, skill.path)
            : this.skillsDir;
        
        const handlerPath = path.join(skillDir, handler);
        
        if (!fs.existsSync(handlerPath)) {
            throw new Error(`Handler not found: ${handler}`);
        }
        
        const handlerModule = require(handlerPath);
        
        if (typeof handlerModule === 'function') {
            return await handlerModule(params, this.context);
        }
        
        if (handlerModule.execute) {
            return await handlerModule.execute(params, this.context);
        }
        
        throw new Error('Invalid handler format');
    }

    async runScript(skill, script, params) {
        const skillDir = skill.source === 'installed' 
            ? path.join(this.pluginsDir, skill.path)
            : this.skillsDir;
        
        const scriptPath = path.join(skillDir, script);
        
        if (!fs.existsSync(scriptPath)) {
            throw new Error(`Script not found: ${script}`);
        }
        
        const scriptContent = fs.readFileSync(scriptPath, 'utf-8');
        
        if (script.endsWith('.js')) {
            const scriptModule = {};
            const scriptFn = new Function('params', 'context', 'require', scriptContent);
            return await scriptFn(params, this.context, require);
        }
        
        if (script.endsWith('.py')) {
            const pythonPath = this.findPython();
            const result = execSync(`"${pythonPath}" "${scriptPath}"`, {
                encoding: 'utf-8',
                timeout: 30000,
                env: {
                    ...process.env,
                    SKILL_PARAMS: JSON.stringify(params),
                    SKILL_CONTEXT: JSON.stringify(this.context)
                }
            });
            return JSON.parse(result);
        }
        
        throw new Error(`Unsupported script type: ${script}`);
    }

    async runCommand(command, params) {
        let processedCommand = command;
        
        for (const [key, value] of Object.entries(params)) {
            processedCommand = processedCommand.replace(
                new RegExp(`\\{\\{${key}\\}\\}`, 'g'),
                typeof value === 'string' ? value : JSON.stringify(value)
            );
        }
        
        const result = execSync(processedCommand, {
            encoding: 'utf-8',
            timeout: 30000
        });
        
        return { output: result };
    }

    async runPrompt(action, params) {
        return {
            type: 'prompt',
            template: action.template,
            params,
            context: this.context
        };
    }

    validateParams(action, params) {
        if (!action.parameters) {
            return;
        }
        
        for (const [name, config] of Object.entries(action.parameters)) {
            if (config.required && !(name in params)) {
                throw new Error(`Missing required parameter: ${name}`);
            }
            
            if (name in params && config.type) {
                const value = params[name];
                const actualType = typeof value;
                
                if (actualType !== config.type) {
                    throw new Error(`Invalid type for parameter ${name}: expected ${config.type}, got ${actualType}`);
                }
            }
        }
    }

    findPython() {
        const possiblePaths = [
            'python',
            'python3',
            '/usr/bin/python',
            '/usr/bin/python3',
            'C:\\Python39\\python.exe',
            'C:\\Python310\\python.exe',
            'C:\\Python311\\python.exe',
            'C:\\Python312\\python.exe'
        ];
        
        for (const pythonPath of possiblePaths) {
            try {
                execSync(`"${pythonPath}" --version`, { stdio: 'ignore' });
                return pythonPath;
            } catch {
                continue;
            }
        }
        
        throw new Error('Python not found');
    }

    async executeWithStream(skillName, actionName, params = {}, onChunk) {
        const skill = await this.loadSkill(skillName);
        if (!skill) {
            throw new Error(`Skill ${skillName} not found`);
        }
        
        const action = skill.actions?.find(a => a.name === actionName);
        if (!action) {
            throw new Error(`Action ${actionName} not found in skill ${skillName}`);
        }
        
        if (action.command) {
            return await this.runCommandStream(action.command, params, onChunk);
        }
        
        return await this.execute(skillName, actionName, params);
    }

    async runCommandStream(command, params, onChunk) {
        let processedCommand = command;
        
        for (const [key, value] of Object.entries(params)) {
            processedCommand = processedCommand.replace(
                new RegExp(`\\{\\{${key}\\}\\}`, 'g'),
                typeof value === 'string' ? value : JSON.stringify(value)
            );
        }
        
        return new Promise((resolve, reject) => {
            const child = spawn('cmd', ['/c', processedCommand]);
            
            let stdout = '';
            let stderr = '';
            
            child.stdout.on('data', (data) => {
                const chunk = data.toString();
                stdout += chunk;
                if (onChunk) {
                    onChunk(chunk);
                }
            });
            
            child.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            
            child.on('close', (code) => {
                if (code === 0) {
                    resolve({ output: stdout });
                } else {
                    reject(new Error(stderr || `Command failed with code ${code}`));
                }
            });
            
            child.on('error', reject);
        });
    }

    async loadSkill(name) {
        const builtInPath = path.join(this.skillsDir, `${name}.json`);
        if (fs.existsSync(builtInPath)) {
            const content = fs.readFileSync(builtInPath, 'utf-8');
            return JSON.parse(content);
        }
        
        const installedPath = path.join(this.pluginsDir, name, 'skill.json');
        if (fs.existsSync(installedPath)) {
            const content = fs.readFileSync(installedPath, 'utf-8');
            return { ...JSON.parse(content), source: 'installed', path: name };
        }
        
        return null;
    }
}

module.exports = SkillExecutor;
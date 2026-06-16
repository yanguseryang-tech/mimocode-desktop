const fs = require('fs');
const path = require('path');

class SkillLoader {
    constructor(skillsDir, pluginsDir) {
        this.skillsDir = skillsDir || path.join(__dirname, '..', '..', 'skills');
        this.pluginsDir = pluginsDir || path.join(__dirname, '..', '..', 'plugins');
        this.skills = new Map();
    }

    async loadAll() {
        this.skills.clear();
        
        await this.loadBuiltInSkills();
        await this.loadInstalledSkills();
        
        return Array.from(this.skills.values());
    }

    async loadBuiltInSkills() {
        if (!fs.existsSync(this.skillsDir)) {
            return;
        }
        
        const files = fs.readdirSync(this.skillsDir)
            .filter(file => file.endsWith('.json'));
        
        for (const file of files) {
            try {
                const content = fs.readFileSync(path.join(this.skillsDir, file), 'utf-8');
                const skill = JSON.parse(content);
                skill.source = 'built-in';
                skill.loaded = true;
                this.skills.set(skill.name, skill);
            } catch (error) {
                console.error(`Failed to load built-in skill ${file}:`, error.message);
            }
        }
    }

    async loadInstalledSkills() {
        if (!fs.existsSync(this.pluginsDir)) {
            return;
        }
        
        const dirs = fs.readdirSync(this.pluginsDir, { withFileTypes: true })
            .filter(d => d.isDirectory())
            .map(d => d.name);
        
        for (const dir of dirs) {
            try {
                const skillJsonPath = path.join(this.pluginsDir, dir, 'skill.json');
                if (fs.existsSync(skillJsonPath)) {
                    const content = fs.readFileSync(skillJsonPath, 'utf-8');
                    const skill = JSON.parse(content);
                    skill.source = 'installed';
                    skill.path = dir;
                    skill.loaded = true;
                    this.skills.set(skill.name, skill);
                }
            } catch (error) {
                console.error(`Failed to load installed skill ${dir}:`, error.message);
            }
        }
    }

    async loadSkill(skillPath) {
        let skillJsonPath;
        
        if (fs.statSync(skillPath).isDirectory()) {
            skillJsonPath = path.join(skillPath, 'skill.json');
        } else {
            skillJsonPath = skillPath;
        }
        
        if (!fs.existsSync(skillJsonPath)) {
            throw new Error('skill.json not found');
        }
        
        const content = fs.readFileSync(skillJsonPath, 'utf-8');
        const skill = JSON.parse(content);
        skill.source = 'manual';
        skill.loaded = true;
        
        this.skills.set(skill.name, skill);
        
        return skill;
    }

    getSkill(name) {
        return this.skills.get(name);
    }

    getAllSkills() {
        return Array.from(this.skills.values());
    }

    getSkillsByCategory(category) {
        return this.getAllSkills()
            .filter(skill => skill.category === category);
    }

    searchSkills(query) {
        const lowerQuery = query.toLowerCase();
        return this.getAllSkills()
            .filter(skill => 
                skill.name.toLowerCase().includes(lowerQuery) ||
                skill.description?.toLowerCase().includes(lowerQuery) ||
                skill.tags?.some(tag => tag.toLowerCase().includes(lowerQuery))
            );
    }

    unloadSkill(name) {
        return this.skills.delete(name);
    }

    reloadSkill(name) {
        const skill = this.skills.get(name);
        if (!skill) {
            return null;
        }
        
        this.unloadSkill(name);
        
        if (skill.source === 'built-in') {
            const skillPath = path.join(this.skillsDir, `${name}.json`);
            if (fs.existsSync(skillPath)) {
                return this.loadSkill(skillPath);
            }
        } else if (skill.source === 'installed' && skill.path) {
            const skillPath = path.join(this.pluginsDir, skill.path);
            if (fs.existsSync(skillPath)) {
                return this.loadSkill(skillPath);
            }
        }
        
        return null;
    }

    getSkillManifest(name) {
        const skill = this.getSkill(name);
        if (!skill) {
            return null;
        }
        
        return {
            name: skill.name,
            version: skill.version,
            description: skill.description,
            author: skill.author,
            category: skill.category,
            tags: skill.tags,
            actions: skill.actions?.map(a => ({
                name: a.name,
                description: a.description,
                parameters: a.parameters
            }))
        };
    }
}

module.exports = SkillLoader;
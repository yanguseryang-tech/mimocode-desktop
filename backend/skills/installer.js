const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class SkillInstaller {
    constructor(pluginsDir) {
        this.pluginsDir = pluginsDir || path.join(__dirname, '..', '..', 'plugins');
    }

    async install(source, options = {}) {
        const { name, version, force = false } = options;
        
        if (!fs.existsSync(this.pluginsDir)) {
            fs.mkdirSync(this.pluginsDir, { recursive: true });
        }
        
        let skillName = name;
        let skillDir;
        
        try {
            if (source.startsWith('http') || source.startsWith('git@')) {
                skillDir = await this.installFromGit(source, skillName, force);
            } else if (source.startsWith('@') || !source.startsWith('/') && !source.match(/^[A-Z]:\\/i)) {
                skillDir = await this.installFromNpm(source, version, skillName, force);
            } else {
                skillDir = await this.installFromLocal(source, skillName, force);
            }
            
            const skill = await this.validateInstalledSkill(skillDir);
            
            return {
                success: true,
                skill,
                path: skillDir
            };
        } catch (error) {
            return {
                success: false,
                error: error.message
            };
        }
    }

    async installFromGit(url, name, force) {
        const skillName = name || this.extractNameFromGitUrl(url);
        const skillDir = path.join(this.pluginsDir, skillName);
        
        if (fs.existsSync(skillDir)) {
            if (force) {
                fs.rmSync(skillDir, { recursive: true, force: true });
            } else {
                throw new Error(`Skill ${skillName} already exists. Use force option to overwrite.`);
            }
        }
        
        execSync(`git clone "${url}" "${skillDir}"`, { 
            stdio: 'inherit',
            timeout: 60000
        });
        
        return skillDir;
    }

    async installFromNpm(packageName, version, name, force) {
        const skillName = name || packageName.replace(/^@.*\//, '');
        const skillDir = path.join(this.pluginsDir, skillName);
        
        if (fs.existsSync(skillDir)) {
            if (force) {
                fs.rmSync(skillDir, { recursive: true, force: true });
            } else {
                throw new Error(`Skill ${skillName} already exists. Use force option to overwrite.`);
            }
        }
        
        fs.mkdirSync(skillDir, { recursive: true });
        
        const versionStr = version ? `@${version}` : '';
        execSync(`npm init -y`, { 
            cwd: skillDir,
            stdio: 'inherit'
        });
        
        execSync(`npm install ${packageName}${versionStr}`, { 
            cwd: skillDir,
            stdio: 'inherit',
            timeout: 120000
        });
        
        const pkgPath = path.join(skillDir, 'node_modules', packageName);
        if (fs.existsSync(pkgPath)) {
            const files = fs.readdirSync(pkgPath);
            for (const file of files) {
                if (file !== 'node_modules') {
                    fs.cpSync(
                        path.join(pkgPath, file),
                        path.join(skillDir, file),
                        { recursive: true }
                    );
                }
            }
        }
        
        return skillDir;
    }

    async installFromLocal(source, name, force) {
        if (!fs.existsSync(source)) {
            throw new Error(`Source path does not exist: ${source}`);
        }
        
        const stat = fs.statSync(source);
        
        if (stat.isFile()) {
            return await this.installFromFile(source, name, force);
        }
        
        return await this.installFromDirectory(source, name, force);
    }

    async installFromFile(filePath, name, force) {
        const fileName = path.basename(filePath, path.extname(filePath));
        const skillName = name || fileName;
        const skillDir = path.join(this.pluginsDir, skillName);
        
        if (fs.existsSync(skillDir)) {
            if (force) {
                fs.rmSync(skillDir, { recursive: true, force: true });
            } else {
                throw new Error(`Skill ${skillName} already exists. Use force option to overwrite.`);
            }
        }
        
        fs.mkdirSync(skillDir, { recursive: true });
        fs.copyFileSync(filePath, path.join(skillDir, path.basename(filePath)));
        
        return skillDir;
    }

    async installFromDirectory(sourceDir, name, force) {
        const dirName = name || path.basename(sourceDir);
        const skillDir = path.join(this.pluginsDir, dirName);
        
        if (fs.existsSync(skillDir)) {
            if (force) {
                fs.rmSync(skillDir, { recursive: true, force: true });
            } else {
                throw new Error(`Skill ${dirName} already exists. Use force option to overwrite.`);
            }
        }
        
        fs.cpSync(sourceDir, skillDir, { recursive: true });
        
        return skillDir;
    }

    async validateInstalledSkill(skillDir) {
        const skillJsonPath = path.join(skillDir, 'skill.json');
        
        if (!fs.existsSync(skillJsonPath)) {
            throw new Error('Invalid skill: skill.json not found');
        }
        
        const content = fs.readFileSync(skillJsonPath, 'utf-8');
        const skill = JSON.parse(content);
        
        if (!skill.name) {
            throw new Error('Invalid skill: name is required');
        }
        
        if (!skill.version) {
            throw new Error('Invalid skill: version is required');
        }
        
        return skill;
    }

    extractNameFromGitUrl(url) {
        const match = url.match(/\/([^\/]+?)(?:\.git)?$/);
        return match ? match[1] : 'unknown-skill';
    }

    async uninstall(name) {
        const skillDir = path.join(this.pluginsDir, name);
        
        if (!fs.existsSync(skillDir)) {
            throw new Error(`Skill ${name} not found`);
        }
        
        fs.rmSync(skillDir, { recursive: true, force: true });
        
        return { success: true };
    }

    async update(name) {
        const skillDir = path.join(this.pluginsDir, name);
        
        if (!fs.existsSync(skillDir)) {
            throw new Error(`Skill ${name} not found`);
        }
        
        const gitDir = path.join(skillDir, '.git');
        if (fs.existsSync(gitDir)) {
            execSync('git pull', { 
                cwd: skillDir,
                stdio: 'inherit'
            });
            
            return await this.validateInstalledSkill(skillDir);
        }
        
        throw new Error('Skill is not a git repository');
    }

    listInstalled() {
        if (!fs.existsSync(this.pluginsDir)) {
            return [];
        }
        
        return fs.readdirSync(this.pluginsDir, { withFileTypes: true })
            .filter(d => d.isDirectory())
            .map(d => {
                const skillJsonPath = path.join(this.pluginsDir, d.name, 'skill.json');
                if (fs.existsSync(skillJsonPath)) {
                    const content = fs.readFileSync(skillJsonPath, 'utf-8');
                    return { ...JSON.parse(content), path: d.name };
                }
                return null;
            })
            .filter(Boolean);
    }
}

module.exports = SkillInstaller;
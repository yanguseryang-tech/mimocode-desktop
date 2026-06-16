const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills');
const PLUGINS_DIR = path.join(__dirname, '..', '..', 'plugins');

router.get('/', (req, res) => {
    try {
        const skills = [];
        
        if (fs.existsSync(SKILLS_DIR)) {
            const builtInSkills = fs.readdirSync(SKILLS_DIR)
                .filter(file => file.endsWith('.json'))
                .map(file => {
                    const content = fs.readFileSync(path.join(SKILLS_DIR, file), 'utf-8');
                    return { ...JSON.parse(content), source: 'built-in' };
                });
            skills.push(...builtInSkills);
        }
        
        if (fs.existsSync(PLUGINS_DIR)) {
            const installedSkills = fs.readdirSync(PLUGINS_DIR)
                .filter(dir => {
                    const skillJson = path.join(PLUGINS_DIR, dir, 'skill.json');
                    return fs.existsSync(skillJson);
                })
                .map(dir => {
                    const content = fs.readFileSync(path.join(PLUGINS_DIR, dir, 'skill.json'), 'utf-8');
                    return { ...JSON.parse(content), source: 'installed', path: dir };
                });
            skills.push(...installedSkills);
        }
        
        res.json({ skills });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/:name', (req, res) => {
    try {
        const { name } = req.params;
        
        const builtInPath = path.join(SKILLS_DIR, `${name}.json`);
        if (fs.existsSync(builtInPath)) {
            const content = fs.readFileSync(builtInPath, 'utf-8');
            return res.json({ ...JSON.parse(content), source: 'built-in' });
        }
        
        const installedPath = path.join(PLUGINS_DIR, name, 'skill.json');
        if (fs.existsSync(installedPath)) {
            const content = fs.readFileSync(installedPath, 'utf-8');
            return res.json({ ...JSON.parse(content), source: 'installed' });
        }
        
        res.status(404).json({ error: 'Skill not found' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/install', async (req, res) => {
    try {
        const { source, name } = req.body;
        
        if (!source) {
            return res.status(400).json({ error: 'Source is required' });
        }
        
        const skillDir = path.join(PLUGINS_DIR, name || 'temp-skill');
        
        if (!fs.existsSync(PLUGINS_DIR)) {
            fs.mkdirSync(PLUGINS_DIR, { recursive: true });
        }
        
        if (source.startsWith('http') || source.startsWith('git@')) {
            const { execSync } = require('child_process');
            execSync(`git clone ${source} "${skillDir}"`, { stdio: 'inherit' });
        } else if (source.startsWith('/') || source.match(/^[A-Z]:\\/i)) {
            const { execSync } = require('child_process');
            execSync(`cp -r "${source}" "${skillDir}"`, { stdio: 'inherit' });
        } else {
            const { execSync } = require('child_process');
            execSync(`npm install ${source} --prefix "${skillDir}"`, { stdio: 'inherit' });
        }
        
        const skillJsonPath = path.join(skillDir, 'skill.json');
        if (!fs.existsSync(skillJsonPath)) {
            return res.status(400).json({ error: 'Invalid skill: skill.json not found' });
        }
        
        const content = fs.readFileSync(skillJsonPath, 'utf-8');
        const skill = JSON.parse(content);
        
        res.json({ success: true, skill });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/:name/execute', async (req, res) => {
    try {
        const { name } = req.params;
        const { action, params } = req.body;
        
        const skill = await getSkill(name);
        if (!skill) {
            return res.status(404).json({ error: 'Skill not found' });
        }
        
        const skillAction = skill.actions?.find(a => a.name === action);
        if (!skillAction) {
            return res.status(404).json({ error: 'Action not found' });
        }
        
        res.json({ 
            success: true, 
            message: `Executed ${action} on ${name}`,
            result: { action, params, skill: skill.name }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/:name', (req, res) => {
    try {
        const { name } = req.params;
        const skillDir = path.join(PLUGINS_DIR, name);
        
        if (fs.existsSync(skillDir)) {
            fs.rmSync(skillDir, { recursive: true, force: true });
            res.json({ success: true });
        } else {
            res.status(404).json({ error: 'Skill not found' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

async function getSkill(name) {
    const builtInPath = path.join(SKILLS_DIR, `${name}.json`);
    if (fs.existsSync(builtInPath)) {
        const content = fs.readFileSync(builtInPath, 'utf-8');
        return JSON.parse(content);
    }
    
    const installedPath = path.join(PLUGINS_DIR, name, 'skill.json');
    if (fs.existsSync(installedPath)) {
        const content = fs.readFileSync(installedPath, 'utf-8');
        return JSON.parse(content);
    }
    
    return null;
}

module.exports = router;
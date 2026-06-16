const fs = require('fs');
const path = require('path');

const SKILLS_DIR = path.join(__dirname, '..', '..', 'skills');
const PLUGINS_DIR = path.join(__dirname, '..', '..', 'plugins');

const builtInSkills = [];

function loadBuiltInSkills() {
    if (!fs.existsSync(SKILLS_DIR)) return;
    
    const files = fs.readdirSync(SKILLS_DIR)
        .filter(f => f.endsWith('.json'));
    
    for (const file of files) {
        try {
            const content = fs.readFileSync(path.join(SKILLS_DIR, file), 'utf-8');
            const skill = JSON.parse(content);
            skill.source = 'built-in';
            builtInSkills.push(skill);
        } catch (e) {
            console.error(`Failed to load skill ${file}:`, e.message);
        }
    }
}

function getBuiltInSkills() {
    if (builtInSkills.length === 0) loadBuiltInSkills();
    return builtInSkills;
}

function getInstalledSkills() {
    const skills = [];
    if (!fs.existsSync(PLUGINS_DIR)) return skills;
    
    const dirs = fs.readdirSync(PLUGINS_DIR, { withFileTypes: true })
        .filter(d => d.isDirectory())
        .map(d => d.name);
    
    for (const dir of dirs) {
        try {
            const skillJsonPath = path.join(PLUGINS_DIR, dir, 'skill.json');
            if (fs.existsSync(skillJsonPath)) {
                const content = fs.readFileSync(skillJsonPath, 'utf-8');
                const skill = JSON.parse(content);
                skill.source = 'installed';
                skill.path = dir;
                skills.push(skill);
            }
        } catch (e) {
            console.error(`Failed to load skill ${dir}:`, e.message);
        }
    }
    return skills;
}

function getAllSkills() {
    return [...getBuiltInSkills(), ...getInstalledSkills()];
}

function getSkillByName(name) {
    return getAllSkills().find(s => s.name === name);
}

module.exports = { loadBuiltInSkills, getBuiltInSkills, getInstalledSkills, getAllSkills, getSkillByName };
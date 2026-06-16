const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

router.get('/read', (req, res) => {
    try {
        const { path: filePath } = req.query;
        
        if (!filePath) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        const content = fs.readFileSync(filePath, 'utf-8');
        res.json({ content, path: filePath });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/write', (req, res) => {
    try {
        const { path: filePath, content } = req.body;
        
        if (!filePath || content === undefined) {
            return res.status(400).json({ error: 'Path and content are required' });
        }
        
        fs.writeFileSync(filePath, content, 'utf-8');
        res.json({ success: true, path: filePath });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.get('/list', (req, res) => {
    try {
        const { path: dirPath } = req.query;
        
        if (!dirPath) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        const items = fs.readdirSync(dirPath, { withFileTypes: true })
            .map(item => ({
                name: item.name,
                isDirectory: item.isDirectory(),
                path: path.join(dirPath, item.name),
                extension: item.isDirectory() ? null : path.extname(item.name).toLowerCase()
            }))
            .sort((a, b) => {
                if (a.isDirectory && !b.isDirectory) return -1;
                if (!a.isDirectory && b.isDirectory) return 1;
                return a.name.localeCompare(b.name);
            });
        
        res.json({ items, path: dirPath });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/search', (req, res) => {
    try {
        const { path: dirPath, pattern, recursive = true } = req.body;
        
        if (!dirPath || !pattern) {
            return res.status(400).json({ error: 'Path and pattern are required' });
        }
        
        const results = [];
        const regex = new RegExp(pattern, 'i');
        
        function searchDir(currentPath) {
            const items = fs.readdirSync(currentPath, { withFileTypes: true });
            
            for (const item of items) {
                const itemPath = path.join(currentPath, item.name);
                
                if (item.isDirectory() && recursive) {
                    searchDir(itemPath);
                } else if (item.isFile() && regex.test(item.name)) {
                    results.push({
                        name: item.name,
                        path: itemPath,
                        extension: path.extname(item.name).toLowerCase()
                    });
                }
            }
        }
        
        searchDir(dirPath);
        res.json({ results, pattern });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/create-directory', (req, res) => {
    try {
        const { path: dirPath } = req.body;
        
        if (!dirPath) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        fs.mkdirSync(dirPath, { recursive: true });
        res.json({ success: true, path: dirPath });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.delete('/delete', (req, res) => {
    try {
        const { path: filePath } = req.body;
        
        if (!filePath) {
            return res.status(400).json({ error: 'Path is required' });
        }
        
        fs.rmSync(filePath, { recursive: true, force: true });
        res.json({ success: true, path: filePath });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
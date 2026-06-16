const express = require('express');
const router = express.Router();

router.get('/models', async (req, res) => {
    try {
        const { host } = req.query;
        const ollamaHost = host || 'http://localhost:11434';
        
        const response = await fetch(`${ollamaHost}/api/tags`);
        
        if (!response.ok) {
            throw new Error('Failed to fetch models');
        }
        
        const data = await response.json();
        res.json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/chat', async (req, res) => {
    try {
        const { host, model, messages, options } = req.body;
        const ollamaHost = host || 'http://localhost:11434';
        
        const response = await fetch(`${ollamaHost}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model || 'llama2',
                messages,
                stream: options?.stream || false
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            return res.status(response.status).json(error);
        }
        
        if (options?.stream) {
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                const chunk = decoder.decode(value);
                res.write(chunk);
            }
            
            res.end();
        } else {
            const data = await response.json();
            res.json(data);
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

router.post('/generate', async (req, res) => {
    try {
        const { host, model, prompt, options } = req.body;
        const ollamaHost = host || 'http://localhost:11434';
        
        const response = await fetch(`${ollamaHost}/api/generate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: model || 'llama2',
                prompt,
                stream: options?.stream || false
            })
        });
        
        if (!response.ok) {
            const error = await response.json();
            return res.status(response.status).json(error);
        }
        
        if (options?.stream) {
            res.setHeader('Content-Type', 'text/event-stream');
            res.setHeader('Cache-Control', 'no-cache');
            res.setHeader('Connection', 'keep-alive');
            
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                
                const chunk = decoder.decode(value);
                res.write(chunk);
            }
            
            res.end();
        } else {
            const data = await response.json();
            res.json(data);
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
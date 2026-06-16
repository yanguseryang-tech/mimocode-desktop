const express = require('express');
const router = express.Router();

router.post('/chat', async (req, res) => {
    try {
        const { apiKey, baseUrl, model, messages, options } = req.body;
        
        const baseApiUrl = baseUrl || 'https://api.example.com/v1';
        
        const headers = {
            'Content-Type': 'application/json'
        };
        
        if (apiKey) {
            headers['Authorization'] = `Bearer ${apiKey}`;
        }
        
        const response = await fetch(`${baseApiUrl}/chat/completions`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                model: model || 'mimo-auto',
                messages,
                max_tokens: options?.maxTokens || 2000,
                temperature: options?.temperature || 0.7,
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
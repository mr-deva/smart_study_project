const http = require('http');

const OLLAMA_HOST = 'localhost';
const OLLAMA_PORT = 11434;
const OLLAMA_PATH = '/api/generate';
const OLLAMA_MODEL = 'mistral';
const TIMEOUT_MS = 30000; // 30s — first cold-start response takes 15-30s to load model into RAM

/**
 * generateAIResponse
 * ------------------
 * Sends a prompt to the locally running Ollama model using Node's built-in
 * http module (no external dependencies required). Enforces a 5-second
 * timeout and returns a user-friendly fallback string if Ollama is offline
 * or too slow.
 *
 * @param {string} prompt - The full prompt text to send to the model
 * @returns {Promise<string>} - The AI response text or an offline message
 */
function generateAIResponse(prompt) {
    return new Promise((resolve) => {
        const body = JSON.stringify({
            model: OLLAMA_MODEL,
            prompt: prompt,
            stream: false,
            options: {
                temperature: 0.7,
                num_predict: 150,
                top_k: 40,
                top_p: 0.9,
            },
        });

        const options = {
            hostname: OLLAMA_HOST,
            port: OLLAMA_PORT,
            path: OLLAMA_PATH,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
            },
        };

        let resolved = false;

        // Hard timeout — resolve with fallback if Ollama is too slow
        const timer = setTimeout(() => {
            if (!resolved) {
                resolved = true;
                console.warn('[Ollama] Request timed out after', TIMEOUT_MS, 'ms');
                req.destroy();
                resolve('AI service is currently offline. The request timed out — please try again.');
            }
        }, TIMEOUT_MS);

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => {
                clearTimeout(timer);
                if (resolved) return;
                resolved = true;
                try {
                    const parsed = JSON.parse(data);
                    const text = parsed?.response;
                    if (!text || text.trim().length === 0) {
                        resolve('I could not generate a response. Please try again.');
                    } else {
                        resolve(text.trim());
                    }
                } catch (e) {
                    console.error('[Ollama] Failed to parse response:', e.message);
                    resolve('AI service is currently offline. Received an invalid response.');
                }
            });
        });

        req.on('error', (error) => {
            clearTimeout(timer);
            if (resolved) return;
            resolved = true;
            if (error.code === 'ECONNREFUSED' || error.code === 'ECONNRESET') {
                console.warn('[Ollama] Service is offline — is Ollama installed and running?');
                resolve('AI service is currently offline. Please install and run Ollama on your machine.');
            } else {
                console.error('[Ollama] Unexpected error:', error.message);
                resolve('AI service is currently offline. An unexpected error occurred.');
            }
        });

        req.write(body);
        req.end();
    });
}

module.exports = { generateAIResponse };

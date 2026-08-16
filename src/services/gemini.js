/**
 * Google Gemini AI service.
 *
 * Uses the current-generation Gemini Flash model (gemini-1.5-flash, which is
 * the last free-tier stable endpoint under the v1beta REST API; easily swappable
 * to gemini-2.5-flash when your key supports it). Supports plain text and
 * multi-modal (image) requests with exponential-backoff retries.
 */

const MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-1.5-flash';

export function getGeminiApiUrl() {
    const key = import.meta.env.VITE_GEMINI_API_KEY;
    return `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`;
}

export function isGeminiConfigured() {
    const key = import.meta.env.VITE_GEMINI_API_KEY;
    return Boolean(key && !String(key).includes('DEMO'));
}

/** Converts an image File to a base64 payload (without the data URL prefix). */
export function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result.split(',')[1]);
        reader.onerror = (error) => reject(error);
    });
}

export const SYSTEM_PROMPT = `You are Collab, a friendly and precise AI writing assistant embedded in a collaborative document editor (think Notion meets Google Docs). Keep your responses concise, practical, and directly relevant to the user's request. When the user asks you to edit, rewrite, translate, summarize, or fix the active document, return the FULL updated document text (not just the diff) so the application can replace the document content directly. For grammar and style fixes, preserve the author's voice.`;

/**
 * Sends a chat turn to the Gemini API.
 *
 * @param {string} text - user message
 * @param {object} context - { title, content } of the active document (optional)
 * @param {object} attachedFile - { mime, base64 } (optional multi-modal)
 * @param {number} [maxRetries=3]
 * @returns {Promise<string>} the AI response text
 */
export async function callGemini({ text, context, attachedFile, maxRetries = 3 }) {
    const parts = [];

    // Multi-modal: prepend inline image data when present.
    if (attachedFile?.base64) {
        parts.push({
            inlineData: {
                mimeType: attachedFile.mime || 'image/png',
                data: attachedFile.base64,
            },
        });
    }

    parts.push({ text: text || 'Continue helping me with my document.' });

    let systemInstruction = SYSTEM_PROMPT;

    if (context?.title || context?.content) {
        systemInstruction += `\n\n--- Active Document Context ---\nTitle: ${context.title || 'Untitled'}\nContent:\n${context.content || ''}`;
    }

    const payload = {
        contents: [{ parts }],
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: {
            maxOutputTokens: 4096,
            temperature: 0.7,
        },
    };

    const url = getGeminiApiUrl();
    let lastError = null;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const body = await response.text().catch(() => '');
                throw new Error(`Gemini API error ${response.status}: ${body.slice(0, 200)}`);
            }

            const result = await response.json();

            // Handle finishReason edge cases (safety blocks etc.)
            const candidate = result.candidates?.[0];
            if (!candidate || !candidate.content?.parts?.length) {
                const reason = candidate?.finishReason || 'unknown';
                throw new Error(`Gemini returned no content (finishReason: ${reason})`);
            }

            return candidate.content.parts.map((p) => p.text || '').join('\n');
        } catch (error) {
            lastError = error;
            console.error(`Gemini attempt ${attempt + 1} failed:`, error);
            if (attempt < maxRetries - 1) {
                await new Promise((resolve) => setTimeout(resolve, Math.pow(2, attempt) * 1000));
            }
        }
    }

    throw lastError || new Error('Gemini request failed after retries');
}

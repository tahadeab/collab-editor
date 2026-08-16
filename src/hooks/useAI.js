import { useEffect, useRef, useState } from 'react';
import { callGemini, fileToBase64, isGeminiConfigured } from '../services/gemini';

const DEMO_REPLY = (task) =>
    `This is demo mode: no Gemini API key is configured, so I can't generate real AI responses yet.\n\n` +
    `To enable the full assistant, add \`VITE_GEMINI_API_KEY\` to your \`.env\` file (see README).\n\n` +
    `If the key were configured, your "${task}" request would be sent to Google Gemini together with your active document as context, and the result would appear here — ready to apply directly to the document.`;

/**
 * AI chat hook with quick actions.
 *
 * When the Gemini API key is missing, the hook still works in demo mode by
 * returning a helpful explanation instead of crashing — the app always runs.
 */
export function useAI({ activeDoc, editorContent, editorTitle }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [attachedFile, setAttachedFile] = useState(null);
    const [pendingResult, setPendingResult] = useState(null); // { text } applyable result
    const chatRef = useRef(null);

    useEffect(() => {
        if (chatRef.current) {
            chatRef.current.scrollTop = chatRef.current.scrollHeight;
        }
    }, [messages, isLoading]);

    const sendMessage = async (overrideText) => {
        const text = (overrideText ?? input).trim();
        if (!text && !attachedFile) return;

        const userMessage = { role: 'user', text, fileName: attachedFile?.name };
        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        const fileToSend = attachedFile;
        setAttachedFile(null);
        setIsLoading(true);
        setPendingResult(null);

        try {
            let responseText;

            if (!isGeminiConfigured()) {
                // Demo mode — keep the app usable without an API key
                await new Promise((r) => setTimeout(r, 700));
                responseText = DEMO_REPLY(text || 'general assistance');
            } else {
                let attachedPayload = null;
                if (fileToSend) {
                    try {
                        const base64 = await fileToBase64(fileToSend);
                        attachedPayload = { mime: fileToSend.type, base64 };
                    } catch (err) {
                        console.error('File conversion failed:', err);
                    }
                }

                responseText = await callGemini({
                    text,
                    context: activeDoc
                        ? { title: editorTitle, content: editorContent }
                        : null,
                    attachedFile: attachedPayload,
                });
            }

            setMessages((prev) => [...prev, { role: 'ai', text: responseText }]);
            setPendingResult({ text: responseText });
        } catch (error) {
            const errorMessage =
                error?.message?.slice(0, 200) || 'Unknown error';
            setMessages((prev) => [
                ...prev,
                {
                    role: 'ai',
                    text: `Sorry, the AI assistant is unavailable right now (${errorMessage}). Please try again in a moment.`,
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    /** Quick actions that operate on the active document content. */
    const quickAction = async (action) => {
        if (!activeDoc) return;
        const prompts = {
            summarize: `Summarize the active document in a few clear bullet points.`,
            grammar: `Fix all grammar, spelling and punctuation issues in the active document. Return the FULL corrected text.`,
            improve: `Improve the writing of the active document: make it clearer, more engaging and more professional while preserving the meaning. Return the FULL improved text.`,
            translate: `Translate the active document into Arabic. Return the FULL translated text.`,
        };
        setPendingResult(null);
        await sendMessage(prompts[action]);
    };

    return {
        messages,
        input,
        setInput,
        isLoading,
        attachedFile,
        setAttachedFile,
        pendingResult,
        chatRef,
        sendMessage,
        quickAction,
    };
}

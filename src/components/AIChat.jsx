import { useState } from 'react';
import {
    Bot,
    X,
    Send,
    Image as ImageIcon,
    Loader2,
    FileText,
    Languages,
    Sparkles,
    Check,
    Wand2,
} from 'lucide-react';
import { marked } from 'marked';

marked.setOptions({ breaks: true, gfm: true });

const QUICK_ACTIONS = [
    { id: 'summarize', label: 'Summarize', icon: FileText },
    { id: 'grammar', label: 'Fix Grammar', icon: Check },
    { id: 'improve', label: 'Improve Writing', icon: Sparkles },
    { id: 'translate', label: 'Translate to Arabic', icon: Languages },
];

export default function AIChat({
    open,
    onToggle,
    messages,
    input,
    setInput,
    isLoading,
    attachedFile,
    setAttachedFile,
    chatRef,
    sendMessage,
    quickAction,
    pendingResult,
    activeDoc,
}) {
    const [applied, setApplied] = useState(false);

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024) {
            setAttachedFile(file);
        } else {
            alert('Please select an image file (PNG, JPEG, etc.) up to 5 MB.');
        }
        e.target.value = '';
    };

    const applyToDocument = () => {
        if (!pendingResult || !activeDoc) return;
        // If the AI returned the full updated document, replace the content;
        // otherwise append the response as a note.
        const looksLikeFullDoc =
            pendingResult.text.length > (activeDoc.content || '').length * 0.5;
        const newContent = looksLikeFullDoc
            ? pendingResult.text
            : (activeDoc.content || '') +
              '\n\n--- AI Assistant ---\n\n' +
              pendingResult.text;
        // setContent is lifted; communicate via custom event
        window.dispatchEvent(
            new CustomEvent('ai-apply-content', { detail: newContent })
        );
        setApplied(true);
        setTimeout(() => setApplied(false), 2000);
    };

    return (
        <div
            className={`transition-all duration-300 ease-in-out bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-2xl flex flex-col ${
                open ? 'w-96' : 'w-0 overflow-hidden'
            }`}
        >
            {open && (
                <div className="flex flex-col h-full w-96">
                    <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                        <h3 className="font-semibold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                            <Bot className="w-5 h-5 text-brand-600" />
                            <span>AI Assistant</span>
                        </h3>
                        <button
                            onClick={onToggle}
                            className="p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                            title="Close"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Quick actions */}
                    <div className="px-4 pt-3 pb-2 flex flex-wrap gap-1.5 border-b border-gray-100 dark:border-gray-800">
                        {QUICK_ACTIONS.map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                disabled={isLoading || !activeDoc}
                                onClick={() => quickAction(id)}
                                title={activeDoc ? label : 'Open a document first'}
                                className="flex items-center space-x-1 px-2.5 py-1.5 text-xs font-medium rounded-full bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 hover:bg-brand-100 dark:hover:bg-brand-900/50 disabled:opacity-40 disabled:cursor-not-allowed transition"
                            >
                                <Icon className="w-3.5 h-3.5" />
                                <span>{label}</span>
                            </button>
                        ))}
                    </div>

                    {/* Messages */}
                    <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-4">
                        {messages.length === 0 && (
                            <div className="text-center p-4 bg-brand-50 dark:bg-brand-900/20 rounded-lg">
                                <p className="text-sm text-brand-700 dark:text-brand-300">
                                    Hi! I can summarize, proofread, rewrite, and translate
                                    your document — or analyze images you attach. Ask me
                                    anything!
                                </p>
                            </div>
                        )}
                        {messages.map((msg, index) => (
                            <div
                                key={index}
                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                            >
                                <div
                                    className={`max-w-[85%] p-3 rounded-xl shadow ${
                                        msg.role === 'user'
                                            ? 'bg-brand-600 text-white'
                                            : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200'
                                    }`}
                                >
                                    {msg.role === 'ai' ? (
                                        <div
                                            className="md-content"
                                            dangerouslySetInnerHTML={{
                                                __html: marked.parse(msg.text || ''),
                                            }}
                                        />
                                    ) : (
                                        <p className="text-sm whitespace-pre-wrap">
                                            {msg.text}
                                        </p>
                                    )}
                                    {msg.fileName && (
                                        <div className="mt-2 text-xs bg-black/10 dark:bg-white/10 p-1.5 rounded flex items-center space-x-1">
                                            <ImageIcon className="w-3 h-3" />
                                            <span className="truncate">{msg.fileName}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                            <div className="flex justify-start">
                                <div className="max-w-[80%] p-3 rounded-xl bg-gray-100 dark:bg-gray-800 shadow flex items-center space-x-2">
                                    <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                                    <span className="text-sm text-gray-700 dark:text-gray-300">
                                        Thinking...
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Apply result banner */}
                    {pendingResult && activeDoc && !isLoading && (
                        <div className="px-4 py-2 bg-brand-50 dark:bg-brand-900/20 border-t border-brand-100 dark:border-brand-900/40 flex items-center justify-between">
                            <span className="text-xs text-brand-700 dark:text-brand-300">
                                Use this response in your document?
                            </span>
                            <button
                                onClick={applyToDocument}
                                className="flex items-center space-x-1 px-3 py-1.5 text-xs font-medium bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition"
                            >
                                {applied ? (
                                    <Check className="w-3.5 h-3.5" />
                                ) : (
                                    <Wand2 className="w-3.5 h-3.5" />
                                )}
                                <span>{applied ? 'Applied' : 'Apply to doc'}</span>
                            </button>
                        </div>
                    )}

                    {/* Input */}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            sendMessage();
                        }}
                        className="p-4 border-t border-gray-200 dark:border-gray-700"
                    >
                        {attachedFile && (
                            <div className="p-2 mb-2 flex justify-between items-center bg-brand-100 dark:bg-brand-900/40 rounded-lg">
                                <div className="flex items-center space-x-2 text-sm text-brand-700 dark:text-brand-300">
                                    <ImageIcon className="w-4 h-4" />
                                    <span className="truncate max-w-[200px]">{attachedFile.name}</span>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setAttachedFile(null)}
                                    className="text-brand-500 hover:text-brand-800 dark:hover:text-brand-200 p-1 rounded-full hover:bg-brand-200 dark:hover:bg-brand-800"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                        <div className="flex space-x-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                placeholder="Ask the AI a question..."
                                className="flex-1 p-2.5 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-brand-500 text-sm bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100"
                                disabled={isLoading}
                            />
                            <label
                                className="p-2.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 rounded-lg cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                                title="Attach image"
                            >
                                <ImageIcon className="w-5 h-5" />
                                <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={handleFileChange}
                                    disabled={isLoading}
                                />
                            </label>
                            <button
                                type="submit"
                                className="p-2.5 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition disabled:opacity-50"
                                disabled={isLoading || (!input.trim() && !attachedFile)}
                            >
                                <Send className="w-5 h-5" />
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

import { useRef } from 'react';
import {
    Globe,
    Lock,
    Check,
    AlertCircle,
    Loader2,
    Bold,
    Italic,
    List,
    Heading1,
    Heading2,
    Quote,
} from 'lucide-react';
import PresenceIndicators from './PresenceIndicators';

const STATS = (content) => {
    const text = content || '';
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const minutes = Math.max(1, Math.ceil(words / 225));
    return { words, chars, minutes };
};

/** Lightweight markdown-ish toolbar helpers operating on the textarea selection. */
function wrapSelection(textarea, before, after) {
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;
    const selected = value.slice(start, end) || 'text';
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    const setter = textarea._onChange;
    if (setter) {
        setter(next);
        requestAnimationFrame(() => {
            textarea.focus();
            textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
        });
    }
}

export default function Editor({
    activeDoc,
    title,
    setTitle,
    content,
    setContent,
    isSaving,
    saveStatus,
    editors,
    shortName,
    selfId,
    onCreate,
}) {
    const textareaRef = useRef(null);

    if (!activeDoc) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-8 bg-white dark:bg-gray-950 overflow-y-auto">
                <div className="text-center max-w-lg p-8 border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-2xl bg-gray-50 dark:bg-gray-900/50">
                    <h2 className="text-2xl font-bold text-gray-700 dark:text-gray-200 mb-2">
                        Collab Editor
                    </h2>
                    <p className="text-gray-500 dark:text-gray-400 mb-6">
                        A real-time collaborative workspace. Pick a document from the
                        sidebar, or start a fresh one to begin writing.
                    </p>
                    <div className="flex space-x-3 justify-center">
                        <button
                            onClick={() => onCreate(false)}
                            className="px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition shadow"
                        >
                            New Private Doc
                        </button>
                        <button
                            onClick={() => onCreate(true)}
                            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition"
                        >
                            New Public Doc
                        </button>
                    </div>
                    <p className="mt-6 text-xs text-gray-400 dark:text-gray-500">
                        You are signed in as{' '}
                        <code className="font-mono text-gray-600 dark:text-gray-300">{selfId}</code>
                    </p>
                </div>
            </div>
        );
    }

    const stats = STATS(content);

    const toolbarButtons = [
        { icon: Bold, before: '**', after: '**', title: 'Bold' },
        { icon: Italic, before: '_', after: '_', title: 'Italic' },
        { icon: Heading1, before: '# ', after: '', title: 'Heading 1' },
        { icon: Heading2, before: '## ', after: '', title: 'Heading 2' },
        { icon: List, before: '- ', after: '', title: 'List item' },
        { icon: Quote, before: '> ', after: '', title: 'Quote' },
    ];

    return (
        <div className="flex-1 flex flex-col bg-white dark:bg-gray-950 overflow-hidden relative">
            {/* Toolbar */}
            <div className="px-6 pt-4 border-b border-gray-100 dark:border-gray-800 flex items-center space-x-1">
                {toolbarButtons.map(({ icon: Icon, before, after, title: btnTitle }) => (
                    <button
                        key={btnTitle}
                        title={btnTitle}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() =>
                            wrapSelection(textareaRef.current, before, after)
                        }
                        className="p-1.5 rounded text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-800 transition"
                    >
                        <Icon className="w-4 h-4" />
                    </button>
                ))}
                <div className="flex-1" />
                <span className="text-xs text-gray-400 dark:text-gray-500 tabular-nums">
                    {stats.words} words · {stats.chars} chars · ~{stats.minutes} min read
                </span>
            </div>

            {/* Header */}
            <div className="px-6 py-3 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center sticky top-0 bg-white/95 dark:bg-gray-950/95 backdrop-blur z-10">
                <div className="flex items-center space-x-3 min-w-0">
                    {activeDoc.isPublic ? (
                        <Globe className="w-5 h-5 text-emerald-500 shrink-0" title="Public document" />
                    ) : (
                        <Lock className="w-5 h-5 text-amber-500 shrink-0" title="Private document" />
                    )}
                    <input
                        type="text"
                        maxLength={120}
                        className="text-xl font-bold bg-transparent border-none focus:ring-0 p-0 m-0 min-w-0 flex-1 text-gray-900 dark:text-gray-50"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Untitled Document"
                    />
                    <div
                        className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center space-x-1 ${
                            saveStatus === 'saving'
                                ? 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
                                : saveStatus === 'error'
                                ? 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-300'
                                : 'bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300'
                        }`}
                    >
                        {saveStatus === 'saving' ? (
                            <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Saving</span>
                            </>
                        ) : saveStatus === 'error' ? (
                            <>
                                <AlertCircle className="w-3 h-3" />
                                <span>Save failed</span>
                            </>
                        ) : (
                            <>
                                <Check className="w-3 h-3" />
                                <span>Saved</span>
                            </>
                        )}
                    </div>
                </div>
                <div className="flex items-center space-x-3 shrink-0">
                    <PresenceIndicators editors={editors} self={{ id: selfId, name: shortName }} />
                </div>
            </div>

            {/* Writing area */}
            <div className="flex-1 px-6 py-6 overflow-y-auto">
                <textarea
                    ref={textareaRef}
                    className="w-full text-lg leading-relaxed font-serif border-none focus:ring-0 resize-none min-h-full outline-none bg-transparent text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-600"
                    placeholder="Start writing here..."
                    value={content}
                    onChange={(e) => {
                        e.target._onChange = setContent;
                        setContent(e.target.value);
                    }}
                    spellCheck
                />
            </div>
        </div>
    );
}

import { useEffect, useState } from 'react';
import { Bot, History as HistoryIcon, Loader2 } from 'lucide-react';
import { initFirebase, signInAnonymous, isFirebaseConfigured } from './services/firebase';
import { seedDemoContent } from './services/localDB';
import { useIdentity } from './hooks/useIdentity';
import { useDocuments } from './hooks/useDocuments';
import { useAI } from './hooks/useAI';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import AIChat from './components/AIChat';
import VersionHistory from './components/VersionHistory';
import ExportMenu from './components/ExportMenu';

export default function App() {
    // --- Bootstrap: Firebase or local demo mode ---
    const { app, db, auth } = initFirebase();
    const firebaseReady = Boolean(isFirebaseConfigured() && app && db && auth);

    const [authReady, setAuthReady] = useState(!firebaseReady); // local mode is instantly ready
    const [userId, setUserId] = useState(null);

    // --- Identity (display name + avatar) ---
    const { stableId, displayName, setDisplayName, shortName, avatarText } =
        useIdentity(auth, userId);

    // --- Documents (works in both modes) ---
    const docs = useDocuments({
        db: firebaseReady ? db : null,
        userId: firebaseReady ? userId : null,
        shortName,
    });

    // --- AI assistant ---
    const ai = useAI({
        activeDoc: docs.activeDoc,
        editorContent: docs.editorContent,
        editorTitle: docs.editorTitle,
    });

    // --- UI state ---
    const [darkMode, setDarkMode] = useState(() => {
        try {
            const saved = localStorage.getItem('collab-editor-theme');
            if (saved) return saved === 'dark';
            return window.matchMedia('(prefers-color-scheme: dark)').matches;
        } catch {
            return false;
        }
    });
    const [showVersions, setShowVersions] = useState(false);
    const [loading, setLoading] = useState(false);
    const [aiOpen, setAiOpen] = useState(false);

    // Firebase auth effect
    useEffect(() => {
        if (!firebaseReady || !auth) return;
        setLoading(true);
        const unsub = signInAnonymous(auth);
        const authUnsub =
            auth.onAuthStateChanged((user) => {
                if (user) {
                    setUserId(user.uid);
                    setAuthReady(true);
                    setLoading(false);
                } else {
                    setUserId(null);
                }
            });
        return () => {
            unsub();
            authUnsub();
        };
    }, [firebaseReady, auth]);

    // Seed demo content the first time demo mode runs
    useEffect(() => {
        if (!firebaseReady) seedDemoContent();
    }, [firebaseReady]);

    // Dark mode application
    useEffect(() => {
        document.documentElement.classList.toggle('dark', darkMode);
        try {
            localStorage.setItem(
                'collab-editor-theme',
                darkMode ? 'dark' : 'light'
            );
        } catch {
            /* noop */
        }
    }, [darkMode]);

    // Listen for AI "apply to document" results from the chat panel
    useEffect(() => {
        const handler = (e) => {
            docs.setEditorContent(String(e.detail ?? ''));
        };
        window.addEventListener('ai-apply-content', handler);
        return () => window.removeEventListener('ai-apply-content', handler);
    }, [docs]);

    // Restore a version: replace content and title, then save
    const restoreVersion = (version) => {
        docs.setEditorContent(version.content || '');
        if (version.title) docs.setEditorTitle(version.title);
    };

    if (!firebaseReady && loading) {
        return (
            <div className="flex flex-col items-center justify-center h-screen bg-white dark:bg-gray-950">
                <Loader2 className="w-8 h-8 animate-spin text-brand-600 mb-4" />
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                    Loading workspace...
                </p>
            </div>
        );
    }

    return (
        <div className="flex h-screen bg-gray-100 dark:bg-gray-950 font-sans antialiased">
            <Sidebar
                documents={docs.allDocuments}
                activeDoc={docs.activeDoc}
                onCreate={docs.createDocument}
                onDelete={docs.deleteDocument}
                onRename={docs.renameDocument}
                onSelect={docs.selectDocument}
                userId={stableId}
                shortName={shortName}
                avatarText={avatarText}
                onEditName={setDisplayName}
                darkMode={darkMode}
                onToggleDark={() => setDarkMode((d) => !d)}
                isDemo={!firebaseReady}
            />

            <div className="flex flex-1 overflow-hidden">
                <Editor
                    activeDoc={docs.activeDoc}
                    title={docs.editorTitle}
                    setTitle={docs.setEditorTitle}
                    content={docs.editorContent}
                    setContent={docs.setEditorContent}
                    isSaving={docs.isSaving}
                    saveStatus={docs.saveStatus}
                    editors={docs.currentEditors}
                    shortName={shortName}
                    selfId={stableId}
                    onCreate={docs.createDocument}
                />

                {/* Editor header extras: version history + export + AI toggle */}
                {docs.activeDoc && (
                    <div className="absolute top-0 right-0 flex items-center space-x-1 p-2 pointer-events-none">
                        <div className="pointer-events-auto flex items-center space-x-1 bg-white/80 dark:bg-gray-900/80 backdrop-blur rounded-lg border border-gray-200 dark:border-gray-700">
                            <ExportMenu
                                title={docs.editorTitle}
                                content={docs.editorContent}
                            />
                            <button
                                onClick={() => setShowVersions(true)}
                                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-brand-600 transition"
                                title="Version history"
                            >
                                <HistoryIcon className="w-5 h-5" />
                            </button>
                            <button
                                onClick={() => setAiOpen((o) => !o)}
                                className={`p-2 rounded-lg transition ${
                                    aiOpen
                                        ? 'bg-brand-600 text-white shadow'
                                        : 'text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-brand-600'
                                }`}
                                title="AI assistant"
                            >
                                <Bot className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                )}

                <AIChat
                    open={aiOpen}
                    onToggle={() => setAiOpen((o) => !o)}
                    messages={ai.messages}
                    input={ai.input}
                    setInput={ai.setInput}
                    isLoading={ai.isLoading}
                    attachedFile={ai.attachedFile}
                    setAttachedFile={ai.setAttachedFile}
                    chatRef={ai.chatRef}
                    sendMessage={ai.sendMessage}
                    quickAction={ai.quickAction}
                    pendingResult={ai.pendingResult}
                    activeDoc={docs.activeDoc}
                />
            </div>

            {showVersions && (
                <VersionHistory
                    versions={docs.activeDoc?.versions || []}
                    onSelect={restoreVersion}
                    onClose={() => setShowVersions(false)}
                />
            )}
        </div>
    );
}


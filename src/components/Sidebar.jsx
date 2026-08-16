import { useState } from 'react';
import {
    Search,
    Plus,
    Users,
    Globe,
    Lock,
    Trash2,
    Moon,
    Sun,
    Pencil,
    Share2,
    Check,
} from 'lucide-react';
import { sharePublicLink } from '../utils/export';

export default function Sidebar({
    documents,
    activeDoc,
    onCreate,
    onDelete,
    onRename,
    onSelect,
    userId,
    shortName,
    avatarText,
    onEditName,
    darkMode,
    onToggleDark,
    isDemo,
}) {
    const [query, setQuery] = useState('');
    const [renamingId, setRenamingId] = useState(null);
    const [renameValue, setRenameValue] = useState('');
    const [editingName, setEditingName] = useState(false);
    const [nameValue, setNameValue] = useState(shortName);
    const [sharedId, setSharedId] = useState(null);

    const filtered = documents
        .filter((d) => (d.title || '').toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => new Date(b.lastEditedAt) - new Date(a.lastEditedAt));

    const privateDocs = filtered.filter((d) => d.isPrivate);
    const publicDocs = filtered.filter((d) => d.isPublic);

    const startRename = (d) => {
        setRenamingId(d.id);
        setRenameValue(d.title);
    };

    const commitRename = () => {
        const target = documents.find((d) => d.id === renamingId);
        if (target && renameValue.trim()) {
            onRename(target, renameValue.trim());
        }
        setRenamingId(null);
    };

    const shareDoc = (d) => {
        sharePublicLink(d.id);
        setSharedId(d.id);
        setTimeout(() => setSharedId(null), 2000);
    };

    return (
        <aside className="w-72 shrink-0 bg-gray-50 dark:bg-gray-900/60 border-r border-gray-200 dark:border-gray-700/60 flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700/60">
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                        <Users className="w-5 h-5 text-brand-600" />
                        <h2 className="text-lg font-bold text-gray-800 dark:text-gray-100">
                            Workspace
                        </h2>
                    </div>
                    <button
                        onClick={onToggleDark}
                        className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700 dark:text-gray-400 transition"
                        title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                    >
                        {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button>
                </div>

                {/* User identity */}
                <div className="flex items-center space-x-2 mb-3">
                    <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold select-none">
                        {avatarText}
                    </div>
                    {editingName ? (
                        <input
                            autoFocus
                            maxLength={32}
                            value={nameValue}
                            onChange={(e) => setNameValue(e.target.value)}
                            onBlur={() => {
                                onEditName(nameValue);
                                setEditingName(false);
                            }}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    onEditName(nameValue);
                                    setEditingName(false);
                                }
                            }}
                            className="flex-1 text-sm px-2 py-1 rounded border border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-gray-800 dark:text-gray-100"
                        />
                    ) : (
                        <button
                            onClick={() => {
                                setNameValue(shortName);
                                setEditingName(true);
                            }}
                            className="flex-1 text-left text-sm font-medium text-gray-700 dark:text-gray-200 hover:text-brand-600 dark:hover:text-brand-400 truncate"
                            title="Click to change your display name"
                        >
                            {shortName}
                        </button>
                    )}
                </div>

                <div className="relative mb-3">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search documents..."
                        className="w-full p-2 pl-9 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:ring-2 focus:ring-brand-500 focus:border-brand-500 transition"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>

                <div className="flex space-x-2">
                    <button
                        onClick={() => onCreate(false)}
                        className="flex-1 flex items-center justify-center p-2 text-sm font-medium text-white bg-brand-600 hover:bg-brand-700 rounded-lg shadow transition"
                    >
                        <Plus className="w-4 h-4 mr-1" /> Private
                    </button>
                    <button
                        onClick={() => onCreate(true)}
                        className="flex-1 flex items-center justify-center p-2 text-sm font-medium text-brand-700 dark:text-brand-300 bg-brand-100 dark:bg-brand-900/40 hover:bg-brand-200 dark:hover:bg-brand-900/60 rounded-lg transition"
                    >
                        <Globe className="w-4 h-4 mr-1" /> Public
                    </button>
                </div>
            </div>

            {/* Document lists */}
            <div className="flex-1 overflow-y-auto px-4 pb-4">
                {isDemo && (
                    <div className="mt-3 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700/40 rounded-lg">
                        <p className="text-xs font-semibold text-amber-800 dark:text-amber-300 mb-1">
                            Local demo mode
                        </p>
                        <p className="text-xs text-amber-700 dark:text-amber-400/90">
                            Documents are stored in this browser and sync across tabs.
                            Configure Firebase to enable real-time multi-user collaboration.
                        </p>
                    </div>
                )}
                <DocList
                    title="Private"
                    docs={privateDocs}
                    icon={Lock}
                    activeDoc={activeDoc}
                    userId={userId}
                    renamingId={renamingId}
                    renameValue={renameValue}
                    setRenameValue={setRenameValue}
                    sharedId={sharedId}
                    onStartRename={startRename}
                    onCommitRename={commitRename}
                    onShare={shareDoc}
                    onSelect={onSelect}
                    onDelete={onDelete}
                />
                <DocList
                    title="Public"
                    docs={publicDocs}
                    icon={Globe}
                    activeDoc={activeDoc}
                    userId={userId}
                    renamingId={renamingId}
                    renameValue={renameValue}
                    setRenameValue={setRenameValue}
                    sharedId={sharedId}
                    onStartRename={startRename}
                    onCommitRename={commitRename}
                    onShare={shareDoc}
                    onSelect={onSelect}
                    onDelete={onDelete}
                />
            </div>
        </aside>
    );
}

function DocList({
    title,
    docs,
    icon: Icon,
    activeDoc,
    userId,
    renamingId,
    renameValue,
    setRenameValue,
    sharedId,
    onStartRename,
    onCommitRename,
    onShare,
    onSelect,
    onDelete,
}) {
    return (
        <div className="mt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 mb-2 flex items-center space-x-1">
                <Icon className="w-3 h-3" />
                <span>
                    {title} ({docs.length})
                </span>
            </h3>
            {docs.length === 0 ? (
                <p className="text-sm text-gray-400 dark:text-gray-500 italic px-2">
                    No documents yet.
                </p>
            ) : (
                <ul className="space-y-1">
                    {docs.map((d) => (
                        <li key={d.id}>
                            {renamingId === d.id ? (
                                <div className="flex items-center space-x-1 p-1">
                                    <input
                                        autoFocus
                                        maxLength={80}
                                        value={renameValue}
                                        onChange={(e) => setRenameValue(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') onCommitRename();
                                            if (e.key === 'Escape') onCommitRename();
                                        }}
                                        onBlur={onCommitRename}
                                        className="flex-1 text-sm px-2 py-1 rounded border border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white dark:bg-gray-800 dark:text-gray-100"
                                    />
                                </div>
                            ) : (
                                <div
                                    onClick={() => onSelect(d)}
                                    className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition ${
                                        activeDoc?.id === d.id
                                            ? 'bg-brand-100 dark:bg-brand-900/40 text-brand-800 dark:text-brand-200 font-medium'
                                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
                                    }`}
                                >
                                    <span className="truncate text-sm mr-1">{d.title}</span>
                                    <div className="flex items-center space-x-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition">
                                        {d.isPublic && (
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onShare(d);
                                                }}
                                                className="p-1 rounded-full text-gray-400 hover:text-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition"
                                                title={sharedId === d.id ? 'Link copied!' : 'Copy share link'}
                                            >
                                                {sharedId === d.id ? (
                                                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                                                ) : (
                                                    <Share2 className="w-3.5 h-3.5" />
                                                )}
                                            </button>
                                        )}
                                        {d.creatorId === userId && (
                                            <>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onStartRename(d);
                                                    }}
                                                    className="p-1 rounded-full text-gray-400 hover:text-brand-600 hover:bg-brand-100 dark:hover:bg-brand-900/40 transition"
                                                    title="Rename"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        onDelete(d);
                                                    }}
                                                    className="p-1 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40 transition"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}


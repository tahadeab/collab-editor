import { useState } from 'react';
import { History, RotateCcw, X, Eye } from 'lucide-react';

export default function VersionHistory({ versions, onSelect, onClose }) {
    const [preview, setPreview] = useState(null);

    if (!versions || versions.length === 0) {
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
                <div className="w-full max-w-md bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                            <History className="w-5 h-5 text-brand-600" />
                            <span>Version History</span>
                        </h3>
                        <button
                            onClick={onClose}
                            className="p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        No versions saved yet. Versions are created automatically
                        whenever you save the document.
                    </p>
                </div>
            </div>
        );
    }

    const list = [...versions].reverse();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl max-h-[80vh] flex flex-col bg-white dark:bg-gray-900 rounded-2xl shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between p-5 border-b border-gray-200 dark:border-gray-700">
                    <h3 className="font-semibold text-gray-800 dark:text-gray-100 flex items-center space-x-2">
                        <History className="w-5 h-5 text-brand-600" />
                        <span>
                            Version History ({versions.length})
                        </span>
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-1 rounded-full text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    {preview ? (
                        <div>
                            <div className="flex items-center justify-between mb-3">
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Saved {new Date(preview.savedAt).toLocaleString()}
                                </p>
                                <div className="flex space-x-2">
                                    <button
                                        onClick={() => {
                                            onSelect(preview);
                                            onClose();
                                        }}
                                        className="flex items-center space-x-1 px-3 py-1.5 text-xs font-medium bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Restore this version</span>
                                    </button>
                                    <button
                                        onClick={() => setPreview(null)}
                                        className="px-3 py-1.5 text-xs font-medium text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition"
                                    >
                                        Back to list
                                    </button>
                                </div>
                            </div>
                            <pre className="whitespace-pre-wrap text-sm p-4 bg-gray-50 dark:bg-gray-800 rounded-lg text-gray-700 dark:text-gray-300 max-h-96 overflow-y-auto font-sans">
                                {preview.content}
                            </pre>
                        </div>
                    ) : (
                        <ul className="space-y-2">
                            {list.map((v, i) => (
                                <li
                                    key={v.savedAt + i}
                                    className="flex items-center justify-between p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-brand-300 dark:hover:border-brand-700 transition"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate max-w-xs">
                                            {v.title || 'Untitled'}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {new Date(v.savedAt).toLocaleString()} ·{' '}
                                            {(v.content || '').length} chars
                                        </p>
                                    </div>
                                    <div className="flex space-x-1">
                                        <button
                                            onClick={() => setPreview(v)}
                                            className="p-2 rounded-lg text-gray-500 hover:text-brand-600 hover:bg-brand-50 dark:hover:bg-brand-900/40 transition"
                                            title="Preview"
                                        >
                                            <Eye className="w-4 h-4" />
                                        </button>
                                        <button
                                            onClick={() => {
                                                onSelect(v);
                                                onClose();
                                            }}
                                            className="p-2 rounded-lg text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/40 transition"
                                            title="Restore"
                                        >
                                            <RotateCcw className="w-4 h-4" />
                                        </button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
}

import { FileDown, FileText, FileJson } from 'lucide-react';
import { exportAsMarkdown, exportAsText } from '../utils/export';

export default function ExportMenu({ title, content }) {
    return (
        <div className="relative group">
            <button
                className="p-2 rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-brand-600 dark:hover:text-brand-400 transition"
                title="Export document"
            >
                <FileDown className="w-5 h-5" />
            </button>
            <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20">
                <button
                    onClick={() => exportAsMarkdown(title, content)}
                    className="w-full flex items-center space-x-2 px-3 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-t-xl transition"
                >
                    <FileText className="w-4 h-4 text-brand-600" />
                    <span>Export as Markdown</span>
                </button>
                <button
                    onClick={() => exportAsText(title, content)}
                    className="w-full flex items-center space-x-2 px-3 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-b-xl transition"
                >
                    <FileJson className="w-4 h-4 text-brand-600" />
                    <span>Export as Text</span>
                </button>
            </div>
        </div>
    );
}

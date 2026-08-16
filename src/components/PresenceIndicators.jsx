import { PLACEHOLDER_AVATAR } from '../utils/avatars';

export default function PresenceIndicators({ editors, self }) {
    // Deduplicate and keep self first
    const seen = new Set();
    const others = editors.filter((e) => {
        if (seen.has(e.id) || e.id === self.id) return false;
        seen.add(e.id);
        return true;
    });
    const display = [self, ...others].slice(0, 5);
    const overflow = editors.length - display.length;

    return (
        <div className="flex items-center -space-x-2" title={`${editors.length} collaborator(s) online`}>
            {display.map((editor, index) => (
                <div
                    key={editor.id + index}
                    className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-[10px] font-bold select-none overflow-hidden ${
                        editor.id === self.id
                            ? 'border-brand-600 ring-2 ring-brand-200 dark:ring-brand-400/40'
                            : 'border-white dark:border-gray-800'
                    }`}
                    style={{ zIndex: 10 - index }}
                    title={editor.name}
                >
                    <img
                        src={PLACEHOLDER_AVATAR(editor.id)}
                        alt={editor.name}
                        className="w-full h-full rounded-full object-cover"
                        loading="lazy"
                    />
                </div>
            ))}
            {overflow > 0 && (
                <div
                    className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-xs font-medium border-2 border-white dark:border-gray-800"
                    style={{ zIndex: 5 }}
                    title={`${overflow} more collaborator(s)`}
                >
                    +{overflow}
                </div>
            )}
        </div>
    );
}

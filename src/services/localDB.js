/**
 * Local in-browser document database.
 *
 * When Firebase is not configured, Collab Editor runs in self-contained demo
 * mode using localStorage. This module exposes a Firestore-shaped API so the
 * rest of the application (hooks, components) works identically in both modes.
 *
 * Documents are stored under `collab-editor-v2` in localStorage. Cross-tab
 * synchronization is achieved via the `storage` event, so opening two tabs of
 * the app feels like live collaboration.
 */

const STORE_KEY = 'collab-editor-v2';

function loadStore() {
    try {
        return JSON.parse(localStorage.getItem(STORE_KEY)) || {};
    } catch {
        return {};
    }
}

function saveStore(store) {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
    // Notify other tabs (storage event only fires in other tabs)
    window.dispatchEvent(
        new CustomEvent('localdb-change', { detail: { store } })
    );
}

/** Unique id generator (8 hex chars) */
export function genId() {
    return (
        Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    );
}

export const STORAGE_SCOPE = 'local';

export function createDocument({ title, content, isPublic }) {
    const id = genId();
    const doc = {
        id,
        title: title || 'Untitled Document',
        content: content ?? 'Start writing here...',
        isPublic: Boolean(isPublic),
        isPrivate: !isPublic,
        creatorId: 'local-user',
        currentEditors: [],
        versions: [],
        createdAt: new Date().toISOString(),
        lastEditedAt: new Date().toISOString(),
    };
    const store = loadStore();
    store[id] = doc;
    saveStore(store);
    return doc;
}

export function updateDocument(id, patch) {
    const store = loadStore();
    if (!store[id]) return null;
    const doc = {
        ...store[id],
        ...patch,
        lastEditedAt: new Date().toISOString(),
    };
    store[id] = doc;
    saveStore(store);
    return doc;
}

export function deleteDocument(id) {
    const store = loadStore();
    delete store[id];
    saveStore(store);
}

export function getDocument(id) {
    return loadStore()[id] || null;
}

export function getAllDocuments() {
    return Object.values(loadStore()).sort(
        (a, b) => new Date(b.lastEditedAt) - new Date(a.lastEditedAt)
    );
}

/**
 * Save a version snapshot of a document. Keeps the last MAX_VERSIONS.
 * Called transparently by the editor's debounced save when content changed.
 */
export const MAX_VERSIONS = 15;

export function snapshotVersion(id, doc) {
    const store = loadStore();
    const target = store[id];
    if (!target) return null;
    const versions = target.versions || [];
    const latest = versions[versions.length - 1];
    // Avoid identical consecutive snapshots
    if (latest && latest.content === doc.content && latest.title === doc.title) {
        return versions;
    }
    const next = [
        ...versions,
        {
            content: doc.content,
            title: doc.title,
            savedAt: new Date().toISOString(),
        },
    ].slice(-MAX_VERSIONS);
    store[id] = { ...target, versions: next, lastEditedAt: new Date().toISOString() };
    saveStore(store);
    return next;
}

/** Subscribe to whole-store changes (emits the full document list). */
export function subscribeAll(callback) {
    const emit = () => callback(getAllDocuments());

    const onStorage = (e) => {
        if (e.key === STORE_KEY) emit();
    };
    const onCustom = () => emit();

    window.addEventListener('storage', onStorage);
    window.addEventListener('localdb-change', onCustom);

    emit();
    return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('localdb-change', onCustom);
    };
}

/** Subscribe to a single document's updates. */
export function subscribeDocument(id, callback) {
    const emit = () => callback(getDocument(id));

    const onStorage = (e) => {
        if (e.key === STORE_KEY) emit();
    };
    const onCustom = () => emit();

    window.addEventListener('storage', onStorage);
    window.addEventListener('localdb-change', onCustom);

    emit();
    return () => {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('localdb-change', onCustom);
    };
}

/** Seed demo content the first time the app runs in demo mode. */
export function seedDemoContent() {
    const store = loadStore();
    if (Object.keys(store).length > 0) return;
    createDocument({
        title: 'Welcome to Collab Editor',
        isPublic: false,
        content: `Welcome to Collab Editor!

This is a local demo mode. Your documents are saved in your browser, and changes sync across tabs in real time — open this app in a second tab to see it in action.

Try these features:
- Click the AI button (top right) to ask the AI assistant anything. If a Gemini API key is configured, you get a real AI; otherwise the app shows a helpful demo message.
- Use the quick actions in the AI panel: Summarize, Fix Grammar, Improve Writing.
- Track versions: every save snapshot is stored — open the Version History to restore an earlier draft.
- Export your document as Markdown or plain text.
- Toggle dark mode with the moon button in the sidebar.

Happy writing!`,
    });
    createDocument({
        title: 'Project Roadmap (Public)',
        isPublic: true,
        content: `Public documents are visible to every visitor in demo mode.

1. Define project scope and goals
2. Build a minimum viable product
3. Gather feedback from early users
4. Iterate on the most-requested improvements
5. Launch and share with the community`,
    });
}

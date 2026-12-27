import test from 'node:test';
import assert from 'node:assert/strict';

// Minimal browser stubs so the local (demo-mode) database can run under Node.
const storage = new Map();
globalThis.localStorage = {
    getItem: (k) => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
    clear: () => storage.clear(),
};
const listeners = new Map();
globalThis.window = {
    addEventListener(type, fn) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
        listeners.get(type)?.delete(fn);
    },
    dispatchEvent(event) {
        for (const fn of listeners.get(event.type) || []) fn(event);
        return true;
    },
};
globalThis.CustomEvent ??= class CustomEvent {
    constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
    }
};

const {
    createDocument,
    updateDocument,
    deleteDocument,
    getDocument,
    getAllDocuments,
    snapshotVersion,
    seedDemoContent,
    MAX_VERSIONS,
} = await import('../src/services/localDB.js');
const { PLACEHOLDER_AVATAR } = await import('../src/utils/avatars.js');

test('createDocument stores a document with defaults', () => {
    localStorage.clear();
    const doc = createDocument({ title: 'Notes' });
    assert.equal(doc.title, 'Notes');
    assert.equal(doc.content, 'Start writing here...');
    assert.equal(doc.isPrivate, true);
    assert.deepEqual(getDocument(doc.id), doc);
});

test('updateDocument patches fields and rejects unknown ids', () => {
    localStorage.clear();
    const doc = createDocument({ title: 'Draft', content: 'hello', isPublic: true });
    const updated = updateDocument(doc.id, { content: 'world' });
    assert.equal(updated.content, 'world');
    assert.equal(updated.title, 'Draft');
    assert.equal(updated.isPublic, true);
    assert.equal(updateDocument('missing-id', { content: 'x' }), null);
});

test('deleteDocument removes the document', () => {
    localStorage.clear();
    const doc = createDocument({ title: 'Temp' });
    deleteDocument(doc.id);
    assert.equal(getDocument(doc.id), null);
    assert.equal(getAllDocuments().length, 0);
});

test('getAllDocuments sorts by most recently edited first', () => {
    localStorage.clear();
    const first = createDocument({ title: 'First' });
    const second = createDocument({ title: 'Second' });
    // Force distinct timestamps.
    const store = JSON.parse(localStorage.getItem('collab-editor-v2'));
    store[first.id].lastEditedAt = '2026-01-01T00:00:00.000Z';
    store[second.id].lastEditedAt = '2026-01-02T00:00:00.000Z';
    localStorage.setItem('collab-editor-v2', JSON.stringify(store));
    const all = getAllDocuments();
    assert.deepEqual(all.map((d) => d.title), ['Second', 'First']);
});

test('snapshotVersion de-duplicates and keeps only MAX_VERSIONS entries', () => {
    localStorage.clear();
    const doc = createDocument({ title: 'Doc', content: 'v0' });
    const v1 = snapshotVersion(doc.id, { title: 'Doc', content: 'v1' });
    assert.equal(v1.length, 1);
    // Identical consecutive snapshot should be ignored.
    const same = snapshotVersion(doc.id, { title: 'Doc', content: 'v1' });
    assert.equal(same.length, 1);
    for (let i = 2; i <= MAX_VERSIONS + 3; i++) {
        snapshotVersion(doc.id, { title: 'Doc', content: `v${i}` });
    }
    const versions = getDocument(doc.id).versions;
    assert.equal(versions.length, MAX_VERSIONS);
    assert.equal(versions[versions.length - 1].content, `v${MAX_VERSIONS + 3}`);
});

test('seedDemoContent only seeds an empty store', () => {
    localStorage.clear();
    seedDemoContent();
    const firstCount = getAllDocuments().length;
    assert.equal(firstCount, 2);
    seedDemoContent();
    assert.equal(getAllDocuments().length, firstCount);
});

test('PLACEHOLDER_AVATAR is deterministic for the same seed', () => {
    assert.equal(PLACEHOLDER_AVATAR('alice'), PLACEHOLDER_AVATAR('alice'));
    assert.match(PLACEHOLDER_AVATAR('alice'), /^https:\/\/placehold\.co\/40x40\/[0-9A-F]{6}\/FFFFFF\?text=[A-Z0-9]{1,2}$/);
});

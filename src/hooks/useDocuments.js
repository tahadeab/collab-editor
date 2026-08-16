import { useCallback, useEffect, useRef, useState } from 'react';
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    onSnapshot,
    runTransaction,
    updateDoc,
    addDoc,
} from 'firebase/firestore';
import {
    getDocsCollectionPath,
    getDocPath,
    nowIso,
} from '../services/firebase';
import * as localDB from '../services/localDB';

const DEBOUNCE_DELAY = 800;
const PRESENCE_INTERVAL = 5000;
const PRESENCE_TTL = 10000;

/**
 * Shared document-management hook used in both Firebase and local demo modes.
 * It maintains the document list, active-document subscriptions, debounced
 * collaborative saves, presence heartbeat, versioning and document actions.
 */
export function useDocuments({ db, userId, shortName }) {
    const [allDocuments, setAllDocuments] = useState([]);
    const [activeDoc, setActiveDoc] = useState(null);
    const [editorContent, setEditorContent] = useState('');
    const [editorTitle, setEditorTitle] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState('saved'); // saved | saving | error
    const [currentEditors, setCurrentEditors] = useState([]);
    const [mode, setMode] = useState(db ? 'firebase' : 'local');

    const activeDocRef = useRef(activeDoc);
    activeDocRef.current = activeDoc;

    // ---------- Document list ----------
    useEffect(() => {
        if (mode === 'local') {
            return localDB.subscribeAll(setAllDocuments);
        }

        if (!db || !userId) return;
        let unsubPrivate = () => {};
        let unsubPublic = () => {};

        unsubPrivate = onSnapshot(
            collection(db, getDocsCollectionPath(userId, false)),
            (snap) => {
                const privateDocs = snap.docs.map((d) => ({
                    id: d.id,
                    ...d.data(),
                    isPrivate: true,
                    path: getDocPath(userId, d.id, false),
                }));
                setAllDocuments((prev) => [
                    ...prev.filter((d) => !d.isPrivate),
                    ...privateDocs,
                ]);
            },
            (err) => console.error('Error fetching private docs:', err)
        );

        unsubPublic = onSnapshot(
            collection(db, getDocsCollectionPath(userId, true)),
            (snap) => {
                const publicDocs = snap.docs.map((d) => ({
                    id: d.id,
                    ...d.data(),
                    isPrivate: false,
                    isPublic: true,
                    path: getDocPath(userId, d.id, true),
                }));
                setAllDocuments((prev) => [
                    ...prev.filter((d) => d.isPrivate),
                    ...publicDocs,
                ]);
            },
            (err) => console.error('Error fetching public docs:', err)
        );

        return () => {
            unsubPrivate();
            unsubPublic();
        };
    }, [mode, db, userId]);

    // ---------- Active document content ----------
    useEffect(() => {
        if (mode === 'local') {
            setEditorContent('');
            setEditorTitle('');
            setCurrentEditors([]);
            if (!activeDoc) return;
            return localDB.subscribeDocument(activeDoc.id, (d) => {
                if (!d) {
                    setActiveDoc(null);
                    setEditorContent('');
                    setEditorTitle('');
                    return;
                }
                setEditorContent(d.content || '');
                setEditorTitle(d.title || 'Untitled Document');
                setCurrentEditors(d.currentEditors || []);
                setActiveDoc((prev) => (prev && prev.id === d.id ? { ...prev, ...d, path: prev.path } : prev));
            });
        }

        if (!activeDoc || !db || !userId) {
            setEditorContent('');
            setEditorTitle('');
            return;
        }

        const docRef = doc(db, activeDoc.path);
        const unsubscribe = onSnapshot(
            docRef,
            (snap) => {
                if (!snap.exists()) {
                    setActiveDoc(null);
                    setEditorContent('');
                    setEditorTitle('');
                    return;
                }
                const data = snap.data();
                setEditorContent(data.content ?? '');
                setEditorTitle(data.title || 'Untitled Document');
                setCurrentEditors(data.currentEditors || []);
                setActiveDoc((prev) =>
                    prev && prev.id === snap.id
                        ? { ...prev, ...data }
                        : prev
                );
            },
            (err) => console.error('Error fetching active doc:', err)
        );
        return () => unsubscribe();
    }, [mode, activeDoc?.id, activeDoc?.path, db, userId]);

    // ---------- Debounced collaborative save ----------
    const saveTimerRef = useRef(null);
    const saveContent = useCallback(
        (content, title) => {
            clearTimeout(saveTimerRef.current);
            saveTimerRef.current = setTimeout(async () => {
                const current = activeDocRef.current;
                if (!current) return;
                setIsSaving(true);
                setSaveStatus('saving');
                try {
                    if (mode === 'local') {
                        const updated = localDB.updateDocument(current.id, {
                            content,
                            title,
                            currentEditors: (current.currentEditors || []).filter(
                                (e) => Date.now() - e.lastSeen < PRESENCE_TTL
                            ),
                        });
                        localDB.snapshotVersion(current.id, updated);
                    } else {
                        const docRef = doc(db, current.path);
                        // Merge content with presence in one write
                        await updateDoc(docRef, {
                            content,
                            title,
                            lastEditedAt: nowIso(),
                        });
                        // Version snapshot stored as metadata on the doc
                        const snap = await getDoc(docRef);
                        const data = snap.data();
                        const versions = data?.versions || [];
                        const latest = versions[versions.length - 1];
                        if (
                            !latest ||
                            latest.content !== content ||
                            latest.title !== title
                        ) {
                            await updateDoc(docRef, {
                                versions: [
                                    ...versions,
                                    { content, title, savedAt: nowIso() },
                                ].slice(-15),
                            });
                        }
                    }
                    setSaveStatus('saved');
                } catch (error) {
                    console.error('Error saving document:', error);
                    setSaveStatus('error');
                } finally {
                    setIsSaving(false);
                }
            }, DEBOUNCE_DELAY);
        },
        [mode, db]
    );

    useEffect(() => {
        if (activeDoc) {
            saveContent(editorContent, editorTitle);
        }
        return () => clearTimeout(saveTimerRef.current);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [editorContent, editorTitle]);

    // ---------- Presence heartbeat ----------
    useEffect(() => {
        if (!activeDoc) return;
        if (mode === 'local') {
            const entry = {
                id: userId || 'local-user',
                name: shortName,
                lastSeen: Date.now(),
            };
            localDB.updateDocument(activeDoc.id, {
                currentEditors: (activeDoc.currentEditors || [])
                    .filter(
                        (e) => Date.now() - e.lastSeen < PRESENCE_TTL && e.id !== entry.id
                    )
                    .concat(entry),
            });
            const intervalId = setInterval(() => {
                const latest = localDB.getDocument(activeDocRef.current?.id);
                if (!latest) return;
                const e = { id: entry.id, name: shortName, lastSeen: Date.now() };
                localDB.updateDocument(latest.id, {
                    currentEditors: (latest.currentEditors || [])
                        .filter(
                            (x) => Date.now() - x.lastSeen < PRESENCE_TTL && x.id !== e.id
                        )
                        .concat(e),
                });
            }, PRESENCE_INTERVAL);
            return () => {
                clearInterval(intervalId);
                const latest = localDB.getDocument(activeDocRef.current?.id);
                if (latest) {
                    localDB.updateDocument(latest.id, {
                        currentEditors: (latest.currentEditors || []).filter(
                            (e) => e.id !== entry.id
                        ),
                    });
                }
            };
        }

        // Firebase presence with transactional heartbeat
        if (!db || !userId) return;
        const docRef = doc(db, activeDoc.path);

        const updatePresence = async () => {
            const current = activeDocRef.current;
            if (!current) return;
            const ref = doc(db, current.path);
            const entry = { id: userId, name: shortName, lastSeen: Date.now() };
            try {
                await runTransaction(db, async (tx) => {
                    const snap = await tx.get(ref);
                    if (!snap.exists()) return;
                    const data = snap.data();
                    const fresh = (data.currentEditors || [])
                        .filter(
                            (e) => Date.now() - e.lastSeen < PRESENCE_TTL && e.id !== userId
                        )
                        .concat(entry);
                    tx.update(ref, { currentEditors: fresh });
                });
            } catch (e) {
                console.warn('Presence heartbeat failed:', e);
            }
        };

        updatePresence();
        const intervalId = setInterval(updatePresence, PRESENCE_INTERVAL);
        return () => {
            clearInterval(intervalId);
            try {
                updateDoc(docRef, {
                    currentEditors: (currentEditors || []).filter(
                        (e) => e.id !== userId
                    ),
                }).catch(() => {});
            } catch {
                /* noop */
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mode, db, userId, activeDoc?.id]);

    // ---------- Document actions ----------
    const createDocument = useCallback(
        async (isPublic) => {
            if (mode === 'local') {
                const created = localDB.createDocument({
                    title: 'Untitled Document',
                    content: 'Start writing here...',
                    isPublic,
                });
                setActiveDoc(created);
                setEditorContent(created.content);
                setEditorTitle(created.title);
                return;
            }
            if (!db || !userId) return;
            const newDoc = {
                title: 'Untitled Document',
                content: 'Start writing here...',
                creatorId: userId,
                isPublic,
                currentEditors: [],
                versions: [],
                createdAt: nowIso(),
                lastEditedAt: nowIso(),
            };
            try {
                const collectionRef = collection(
                    db,
                    getDocsCollectionPath(userId, isPublic)
                );
                const docRef = await addDoc(collectionRef, newDoc);
                const createdDoc = {
                    id: docRef.id,
                    ...newDoc,
                    isPrivate: !isPublic,
                    path: getDocPath(userId, docRef.id, isPublic),
                };
                setActiveDoc(createdDoc);
                setEditorContent(newDoc.content);
                setEditorTitle(newDoc.title);
            } catch (error) {
                console.error('Error creating document:', error);
            }
        },
        [mode, db, userId]
    );

    const deleteDocument = useCallback(
        async (docToDelete) => {
            if (!docToDelete) return;
            if (mode === 'local') {
                if (
                    window.confirm(
                        `Delete "${docToDelete.title}"? This cannot be undone.`
                    )
                ) {
                    localDB.deleteDocument(docToDelete.id);
                    if (activeDoc?.id === docToDelete.id) setActiveDoc(null);
                }
                return;
            }
            if (
                !window.confirm(`Delete "${docToDelete.title}"? This cannot be undone.`)
            )
                return;
            try {
                await deleteDoc(doc(db, docToDelete.path));
                if (activeDoc?.id === docToDelete.id) setActiveDoc(null);
            } catch (error) {
                console.error('Error deleting document:', error);
            }
        },
        [mode, db, activeDoc]
    );

    const renameDocument = useCallback(
        async (docToRename, newTitle) => {
            if (mode === 'local') {
                localDB.updateDocument(docToRename.id, { title: newTitle });
                return;
            }
            try {
                await updateDoc(doc(db, docToRename.path), {
                    title: newTitle,
                    lastEditedAt: nowIso(),
                });
            } catch (error) {
                console.error('Error renaming document:', error);
            }
        },
        [mode, db]
    );

    const selectDocument = useCallback((docToSelect) => {
        setActiveDoc(docToSelect);
    }, []);

    return {
        allDocuments,
        activeDoc,
        setActiveDoc,
        editorContent,
        setEditorContent,
        editorTitle,
        setEditorTitle,
        isSaving,
        saveStatus,
        currentEditors,
        mode,
        createDocument,
        deleteDocument,
        renameDocument,
        selectDocument,
    };
}

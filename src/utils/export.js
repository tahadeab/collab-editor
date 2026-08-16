function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

function sanitizeFilename(title) {
    const base = (title || 'document')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60) || 'document';
    const stamp = new Date().toISOString().slice(0, 10);
    return `${base}-${stamp}`;
}

export function exportAsMarkdown(title, content) {
    const body = `# ${title || 'Untitled Document'}\n\n${content || ''}\n`;
    downloadBlob(
        new Blob([body], { type: 'text/markdown;charset=utf-8' }),
        sanitizeFilename(title) + '.md'
    );
}

export function exportAsText(title, content) {
    downloadBlob(
        new Blob([`${title || 'Untitled Document'}\n\n${content || ''}\n`], {
            type: 'text/plain;charset=utf-8',
        }),
        sanitizeFilename(title) + '.txt'
    );
}

export function sharePublicLink(docId) {
    const url = `${window.location.origin}${window.location.pathname}?doc=${docId}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    return url;
}

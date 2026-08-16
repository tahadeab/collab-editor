const COLORS = [
    '4F46E5', '0E7490', 'BE185D', 'B45309', '15803D', '7C3AED',
];

/** Deterministic avatar placeholder: color depends on the user id. */
export function PLACEHOLDER_AVATAR(seed) {
    const s = String(seed || 'x');
    const hash = s.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const color = COLORS[hash % COLORS.length];
    const initials = s.replace(/[^A-Za-z0-9]/g, '').slice(-2).toUpperCase() || 'U';
    return `https://placehold.co/40x40/${color}/FFFFFF?text=${initials}`;
}

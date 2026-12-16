export function cleanCode(text, length) {
    return String(text ?? '').replace(/\D/g, '').slice(0, length);
}

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateBrowserTotpSecret(byteLength = 20) {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    let bits = 0;
    let value = 0;
    let output = '';

    for (const byte of bytes) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }
    return output;
}

function base32Decode(secret) {
    const cleaned = String(secret || '')
        .toUpperCase()
        .replace(/=+$/g, '')
        .replace(/[^A-Z2-7]/g, '');

    let bits = 0;
    let value = 0;
    const bytes = [];

    for (const char of cleaned) {
        const idx = BASE32_ALPHABET.indexOf(char);
        if (idx === -1) continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 255);
            bits -= 8;
        }
    }
    return new Uint8Array(bytes);
}

export async function generateBrowserTotpCode(secret, stepOffset = 0, timestampMs = Date.now()) {
    const keyBytes = base32Decode(secret);
    const step = Math.floor(timestampMs / 1000 / 30) + stepOffset;
    const counter = new ArrayBuffer(8);
    const view = new DataView(counter);
    view.setUint32(0, Math.floor(step / 0x100000000));
    view.setUint32(4, step >>> 0);

    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: 'HMAC', hash: 'SHA-1' },
        false,
        ['sign']
    );
    const signature = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, counter));
    const offset = signature[signature.length - 1] & 0x0f;
    const binary =
        ((signature[offset] & 0x7f) << 24) |
        ((signature[offset + 1] & 0xff) << 16) |
        ((signature[offset + 2] & 0xff) << 8) |
        (signature[offset + 3] & 0xff);

    return String(binary % 1_000_000).padStart(6, '0');
}

export async function verifyBrowserTotpCode(secret, rawCode, window = 1) {
    const cleanCode = String(rawCode || '').replace(/[\s-]+/g, '');
    if (!/^\d{6}$/.test(cleanCode) || !secret) return false;
    const now = Date.now();
    for (let offset = -window; offset <= window; offset += 1) {
        const expected = await generateBrowserTotpCode(secret, offset, now);
        if (expected === cleanCode) return true;
    }
    return false;
}

export function buildBrowserOtpAuthUri({ secret, email, issuer = 'Healthcare HMS' }) {
    return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

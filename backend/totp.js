const crypto = require('node:crypto');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
    let bits = 0;
    let value = 0;
    let output = '';

    for (const byte of buffer) {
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

    return Buffer.from(bytes);
}

function generateTotpSecret(byteLength = 20) {
    return base32Encode(crypto.randomBytes(byteLength));
}

function generateTotpCode(secret, stepOffset = 0, timestampMs = Date.now()) {
    const key = base32Decode(secret);
    const step = Math.floor(timestampMs / 1000 / 30) + stepOffset;
    const counter = Buffer.alloc(8);
    counter.writeBigInt64BE(BigInt(step));

    const hmac = crypto.createHmac('sha1', key).update(counter).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const binary =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);

    return String(binary % 1_000_000).padStart(6, '0');
}

function verifyTotpCode(secret, code, window = 1) {
    const cleanCode = String(code || '').replace(/[\s-]+/g, '');
    if (!/^\d{6}$/.test(cleanCode) || !secret) return false;

    const codeBuf = Buffer.from(cleanCode, 'utf8');
    const now = Date.now();
    for (let offset = -window; offset <= window; offset += 1) {
        const expected = generateTotpCode(secret, offset, now);
        const expectedBuf = Buffer.from(expected, 'utf8');
        if (crypto.timingSafeEqual(codeBuf, expectedBuf)) {
            return true;
        }
    }
    return false;
}

function buildOtpAuthUri({ secret, email, issuer = 'Healthcare HMS' }) {
    const encodedIssuer = encodeURIComponent(issuer);
    const encodedAccount = encodeURIComponent(email);
    return `otpauth://totp/${encodedIssuer}:${encodedAccount}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=6&period=30`;
}

function signChallengeToken(payload, hmacSecret, ttlSeconds = 300) {
    const data = {
        ...payload,
        exp: Math.floor(Date.now() / 1000) + ttlSeconds,
    };
    const encodedPayload = Buffer.from(JSON.stringify(data), 'utf8').toString('base64url');
    const signature = crypto.createHmac('sha256', hmacSecret).update(encodedPayload).digest('base64url');
    return `${encodedPayload}.${signature}`;
}

function verifyChallengeToken(token, hmacSecret) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [encodedPayload, signature] = token.split('.');
    if (!encodedPayload || !signature) return null;

    const expectedSig = crypto.createHmac('sha256', hmacSecret).update(encodedPayload).digest('base64url');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return null;
    }

    try {
        const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
        if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

module.exports = {
    generateTotpSecret,
    generateTotpCode,
    verifyTotpCode,
    buildOtpAuthUri,
    signChallengeToken,
    verifyChallengeToken,
};

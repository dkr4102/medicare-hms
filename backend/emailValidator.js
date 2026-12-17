const dns = require('node:dns').promises;

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const TYPO_DOMAIN_SUGGESTIONS = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'gmal.com': 'gmail.com',
    'gnail.com': 'gmail.com',
    'gmaill.com': 'gmail.com',
    'gmail.co': 'gmail.com',
    'gmail.con': 'gmail.com',
    'gmail.cm': 'gmail.com',
    'googlemal.com': 'googlemail.com',
    'yaho.com': 'yahoo.com',
    'yahooo.com': 'yahoo.com',
    'yhoo.com': 'yahoo.com',
    'hotmal.com': 'hotmail.com',
    'hotmai.com': 'hotmail.com',
    'outlok.com': 'outlook.com',
    'outllok.com': 'outlook.com',
    'outlook.con': 'outlook.com',
    'icoud.com': 'icloud.com',
};

const DISPOSABLE_DOMAINS = new Set([
    'mailinator.com',
    'tempmail.com',
    'temp-mail.org',
    '10minutemail.com',
    '10minutemail.net',
    'guerrillamail.com',
    'guerrillamail.info',
    'guerrillamail.org',
    'yopmail.com',
    'yopmail.fr',
    'trashmail.com',
    'fakeinbox.com',
    'getnada.com',
    'dispostable.com',
    'sharklasers.com',
    'maildrop.cc',
    'throwawaymail.com',
    'mohmal.com',
    'mailnesia.com',
    'emailondeck.com',
    'mintemail.com',
    'burnermail.io',
    'example.com',
    'example.org',
    'example.net',
    'test.com',
    'fake.com',
]);

function resolveMxWithTimeout(domain, timeoutMs = 3500) {
    return Promise.race([
        dns.resolveMx(domain),
        new Promise((_, reject) => {
            setTimeout(() => reject(Object.assign(new Error('DNS lookup timed out'), { code: 'ETIMEOUT' })), timeoutMs);
        }),
    ]);
}

/**
 * Validates email format, blocks disposable/fake domains, flags common domain typos,
 * and checks live DNS MX records (identifying Google Mail / Google Workspace hosts).
 */
async function validateEmailDeliverability(rawEmail) {
    const email = String(rawEmail || '').trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
        return { valid: false, reason: 'Please enter a valid email address format.' };
    }

    const [, domain] = email.split('@');
    if (!domain) {
        return { valid: false, reason: 'Invalid email domain.' };
    }

    if (TYPO_DOMAIN_SUGGESTIONS[domain]) {
        const suggested = TYPO_DOMAIN_SUGGESTIONS[domain];
        return {
            valid: false,
            suggestion: suggested,
            reason: `Invalid domain "${domain}". Did you mean @${suggested}?`,
        };
    }

    if (DISPOSABLE_DOMAINS.has(domain)) {
        return {
            valid: false,
            disposable: true,
            reason: `Disposable or temporary email domains (@${domain}) are not allowed. Use a real Google or official email.`,
        };
    }

    try {
        const mxRecords = await resolveMxWithTimeout(domain);
        if (!Array.isArray(mxRecords) || mxRecords.length === 0) {
            return {
                valid: false,
                reason: `No active mail server (MX record) exists for @${domain}.`,
            };
        }

        const sorted = [...mxRecords].sort((a, b) => (a.priority ?? 999) - (b.priority ?? 999));
        const primaryMx = String(sorted[0]?.exchange || '').toLowerCase();
        const isGoogleMail =
            domain === 'gmail.com' ||
            domain === 'googlemail.com' ||
            primaryMx.endsWith('.google.com') ||
            primaryMx.endsWith('.googlemail.com');

        return {
            valid: true,
            domain,
            mxHost: primaryMx,
            isGoogleMail,
            provider: isGoogleMail ? 'Google Mail / Workspace' : 'Verified Mail Domain',
            message: isGoogleMail
                ? `Google Mail server verified (${primaryMx}). Email verification link will confirm real inbox ownership.`
                : `Mail server verified (${primaryMx}). Email verification link will confirm real inbox ownership.`,
        };
    } catch (err) {
        if (['ENOTFOUND', 'ENODATA', 'ENOTIMP', 'ESERVFAIL', 'EREFUSED'].includes(err?.code)) {
            return {
                valid: false,
                reason: `Fake or non-existent email domain (@${domain}) — cannot receive email.`,
            };
        }
        return {
            valid: false,
            networkIssue: true,
            reason: 'Unable to verify email domain via DNS right now. Check your internet connection and try again.',
        };
    }
}

module.exports = {
    validateEmailDeliverability,
};

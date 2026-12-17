const { ensureDefaultAdmin, DB_PATH } = require('./db');

console.log(`Ensuring default admin in SQLite (${DB_PATH})...`);
ensureDefaultAdmin();
console.log('SUCCESS: Admin user ensured in SQLite (admin@hms.com).');

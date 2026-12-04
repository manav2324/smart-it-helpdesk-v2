// Checks the MySQL password; if wrong, asks for it and saves backend/.env
const fs = require('fs'), path = require('path'), readline = require('readline'), mysql = require('mysql2/promise');
const envPath = path.join(__dirname, '.env');
const read = () => Object.fromEntries((fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '').split(/\r?\n/).filter(l => l.includes('=') && !l.startsWith('#')).map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^"|"$/g, '')]; }));
const ask = q => new Promise(r => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, a => { rl.close(); r(a.trim()); }); });
const test = async e => { try { const c = await mysql.createConnection({ host: e.DB_HOST || 'localhost', user: e.DB_USER || 'root', password: e.DB_PASSWORD, port: Number(e.DB_PORT || 3306), allowPublicKeyRetrieval: true }); await c.end(); return null; } catch (x) { return x; } };
(async () => {
  const e = read(); let err = await test(e);
  for (let i = 0; err && i < 3; i++) {
    if (err.code !== 'ER_ACCESS_DENIED_ERROR') { console.log('Cannot reach MySQL: ' + err.message + '\nStart the MySQL80 service (Windows > Services > MySQL80 > Start) and run again.'); process.exit(1); }
    e.DB_PASSWORD = await ask(i ? 'Wrong again. MySQL root password: ' : 'Enter your MySQL root password (same as in Workbench): '); err = await test(e);
  }
  if (err) { console.log('Password still rejected. Reset the MySQL root password, then run again.'); process.exit(1); }
  const out = { DB_HOST: 'localhost', DB_USER: 'root', DB_NAME: 'smart_it_helpdesk', DB_PORT: '3306', PORT: '5000', JWT_SECRET: 'change_this_secret', ...e };
  fs.writeFileSync(envPath, Object.entries(out).map(([k, v]) => k === 'DB_PASSWORD' ? `${k}="${v}"` : `${k}=${v}`).join('\n') + '\n');
  console.log('MySQL password OK and saved.');
})();

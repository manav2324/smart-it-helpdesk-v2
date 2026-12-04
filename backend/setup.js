// Recreates ALL tables fresh + departments + demo data (run: npm.cmd run setup). Existing data is erased.
const fs = require('fs'), bcrypt = require('bcryptjs'), mysql = require('mysql2/promise'), db = require('./db');
(async () => {
  const root = await mysql.createConnection({ host: process.env.DB_HOST, user: process.env.DB_USER, password: process.env.DB_PASSWORD, port: Number(process.env.DB_PORT || 3306), allowPublicKeyRetrieval: true ,...(process.env.DB_SSL === 'true' && { ssl: { rejectUnauthorized: false } })});
  await root.query('CREATE DATABASE IF NOT EXISTS `' + process.env.DB_NAME + '`'); await root.end();
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for (const t of ['solutions', 'topics', 'ticket_history', 'comments', 'tickets', 'categories', 'departments', 'users']) await db.query('DROP TABLE IF EXISTS ' + t);
  await db.query('SET FOREIGN_KEY_CHECKS=1');
  const sql = fs.readFileSync(__dirname + '/schema.sql', 'utf8').split(';').map(s => s.trim()).filter(s => s && !/^(CREATE DATABASE|USE)/i.test(s));
  for (const s of sql) await db.query(s);
  const deps = ['IT Desktop Support', 'IT Network', 'IT Security', 'Finance', 'HR', 'Software & Applications', 'Facilities'];
  for (const d of deps) await db.query('INSERT IGNORE INTO departments(name) VALUES(?)', [d]);
  for (const c of ['Hardware', 'Software', 'Network', 'Email', 'Access / Password', 'Other']) await db.query('INSERT IGNORE INTO categories(name) VALUES(?)', [c]);
  const D = Object.fromEntries((await db.query('SELECT id,name FROM departments'))[0].map(d => [d.name, d.id]));
  const demo = [['Admin', 'admin@helpdesk.com', 'admin123', 'admin', null], ['Lila Carter', 'staff@helpdesk.com', 'staff123', 'staff', 'IT Desktop Support'],
    ['Nina Patel', 'network@helpdesk.com', 'staff123', 'staff', 'IT Network'], ['Mark Spencer', 'finance@helpdesk.com', 'staff123', 'staff', 'Finance'], ['Ella Rivers', 'user@helpdesk.com', 'user123', 'user', null]];
  for (const [n, e, p, r, d] of demo) {
    await db.query('INSERT IGNORE INTO users(name,email,password,role) VALUES(?,?,?,?)', [n, e, await bcrypt.hash(p, 10), r]);
    await db.query('UPDATE users SET department_id=? WHERE email=? AND department_id IS NULL', [d ? D[d] : null, e]);
  }
  const T = {}; const addT = async (n, p) => { const [r] = await db.query('INSERT INTO topics(name,parent_id) VALUES(?,?)', [n, p || null]); T[n] = r.insertId; };
  for (const n of ['Compliance and security', 'Data Management', 'General', 'Hardware', 'Network', 'Softwares']) await addT(n);
  for (const [n, p] of [['Cyber security', 'Compliance and security'], ['Desktop Hardware', 'Hardware'], ['Printers', 'Hardware'], ['Routers', 'Hardware'], ['Switches', 'Hardware'], ['Internet', 'Network']]) await addT(n, T[p]);
  const [[adm]] = await db.query("SELECT id FROM users WHERE email='admin@helpdesk.com'");
  for (const [t, tp, st, ac] of [['Internet connectivity is poor', 'Internet', 'Unapproved', 'Public'], ['Unable to connect to port', 'Switches', 'Approved', 'Private'], ['Password reset', 'General', 'Approved', 'Public'],
    ['VPN troubleshooting', 'Internet', 'Unapproved', 'Public'], ['VPN Setup', 'Internet', 'Approved', 'Public'], ['Error 502 gateway', 'Cyber security', 'Approved', 'Private'],
    ['Printer offline fix', 'Printers', 'Approved', 'Public'], ['Battery longevity tips for laptop', 'Desktop Hardware', 'Approved', 'Public'], ['Router keeps restarting', 'Routers', 'Unapproved', 'Private']])
    await db.query('INSERT INTO solutions(title,content,topic_id,status,accessibility,created_by) VALUES(?,?,?,?,?,?)', [t, t + ': follow these steps.\n1. Restart the device.\n2. Check cables and connections.\n3. If the problem continues, raise a ticket.', T[tp], st, ac, adm.id]);
  const [[{ n }]] = await db.query('SELECT COUNT(*) n FROM tickets');
  if (!n) { const [[u]] = await db.query("SELECT id FROM users WHERE email='user@helpdesk.com'");
    for (const [t, p, s, d] of [['VPN access request', 'Low', 'Open', 'IT Network'], ["Laptop won't boot", 'High', 'Open', 'IT Desktop Support'], ['Invoice approval stuck', 'Urgent', 'In Progress', 'Finance'],
      ['Wi-Fi keeps dropping', 'Medium', 'Assigned', 'IT Network'], ['Software license request', 'Medium', 'Resolved', 'Software & Applications'], ['Payroll portal access', 'High', 'Open', 'HR']])
      await db.query('INSERT INTO tickets(title,description,priority,status,department_id,created_by) VALUES(?,?,?,?,?,?)', [t, 'Sample ticket: ' + t, p, s, D[d], u.id]); }
  console.log('Database ready. Logins: admin@helpdesk.com/admin123 | staff@helpdesk.com, network@helpdesk.com, finance@helpdesk.com /staff123 | user@helpdesk.com/user123');
  process.exit(0);
})().catch(e => { console.error('SETUP FAILED:', e.message); process.exit(1); });

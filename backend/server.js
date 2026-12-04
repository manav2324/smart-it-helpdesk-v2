require('dotenv').config();
const express = require('express'), cors = require('cors'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), db = require('./db');
const app = express(), SECRET = process.env.JWT_SECRET || 'dev_secret';
app.use(cors()); app.use(express.json());
const wrap = f => (req, res) => f(req, res).catch(e => { console.error(e); res.status(500).json({ error: 'Server error: ' + (e.code || e.message) + ' (did you run npm.cmd run setup?)' }); });
const auth = (req, res, next) => { try { req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), SECRET); next(); } catch { res.status(401).json({ error: 'Please log in' }); } };
const only = (...r) => (req, res, next) => r.includes(req.user.role) ? next() : res.status(403).json({ error: 'Not allowed' });
const sign = u => ({ token: jwt.sign({ id: u.id, role: u.role, name: u.name }, SECRET, { expiresIn: '7d' }), user: { id: u.id, name: u.name, email: u.email, role: u.role, department_id: u.department_id || null } });
const log = (t, u, a) => db.query('INSERT INTO ticket_history(ticket_id,changed_by,action) VALUES(?,?,?)', [t, u, a]);

// Auto-detection rules for mapping problem text + category to the right department
const DEPT_RULES = {
  'IT Desktop Support': {
    strong: ['laptop', 'desktop', 'printer', 'scanner', 'monitor', 'keyboard', 'mouse', 'blue screen', 'bsod', 'won\'t boot', 'wont boot', 'not booting', 'battery', 'charger', 'touchpad', 'webcam', 'headset', 'docking', 'workstation', 'macbook', 'motherboard', 'hard drive', 'ssd', 'ram'],
    normal: ['computer', 'pc', 'screen', 'display', 'hardware', 'usb', 'speaker', 'audio', 'microphone', 'mic', 'overheating', 'fan', 'power button', 'cable', 'peripheral', 'dell', 'hp', 'lenovo', 'boot', 'slow laptop', 'slow pc', 'broken screen']
  },
  'IT Network': {
    strong: ['wifi', 'wi-fi', 'vpn', 'router', 'switch', 'ethernet', 'internet', 'network', 'lan', 'wan', 'dns', 'firewall', 'gateway', 'bandwidth', 'outage', 'modem', 'broadband', 'fiber', 'vlan', 'subnet', 'hotspot', 'proxy'],
    normal: ['ping', 'latency', 'disconnect', 'dropping', 'connection', 'offline', 'port', 'ip address', 'server down', 'slow internet', 'no signal', 'packet loss', 'connectivity']
  },
  'IT Security': {
    strong: ['virus', 'malware', 'phishing', 'ransomware', 'breach', 'hacked', 'hack', 'mfa', '2fa', 'otp', 'antivirus', 'trojan', 'data leak', 'cyber', 'compromised', 'unauthorized', 'suspicious email', 'scam'],
    normal: ['security', 'password', 'locked out', 'account locked', 'login failed', 'access denied', 'permission', 'certificate', 'ssl', 'encryption', 'compliance', 'suspicious', 'spam', 'reset password', 'blocked']
  },
  'Finance': {
    strong: ['invoice', 'reimbursement', 'purchase order', 'expense', 'billing', 'accounting', 'ledger', 'wire transfer', 'vendor payment', 'budget', 'tax', 'gst', 'tds', 'refund', 'credit card'],
    normal: ['payment', 'bill', 'receipt', 'purchase', 'vendor', 'finance', 'financial', 'quote', 'cost', 'bank', 'audit', 'approval stuck', 'po']
  },
  'HR': {
    strong: ['payroll', 'payslip', 'salary', 'onboarding', 'offboarding', 'recruitment', 'hiring', 'appraisal', 'resignation', 'maternity', 'sick leave', 'pto', 'human resources', 'attendance', 'timesheet'],
    normal: ['hr', 'leave', 'vacation', 'benefits', 'insurance', 'employee', 'promotion', 'policy', 'termination', 'training', 'id card', 'joining', 'holiday', 'workday']
  },
  'Software & Applications': {
    strong: ['software', 'license', 'install', 'installation', 'excel', 'outlook', 'microsoft teams', 'slack', 'zoom', 'adobe', 'photoshop', 'jira', 'vscode', 'erp', 'crm', 'sap', 'salesforce', 'chrome', 'plugin', 'extension'],
    normal: ['app', 'application', 'update', 'upgrade', 'crash', 'crashing', 'bug', 'error', 'word', 'office', 'browser', 'database', 'sql', 'email', 'mail', 'calendar', 'patch', 'activation', 'subscription', 'download', 'freeze', 'freezing']
  },
  'Facilities': {
    strong: ['air conditioning', 'hvac', 'plumbing', 'elevator', 'lift', 'cafeteria', 'pantry', 'washroom', 'restroom', 'conference room', 'meeting room', 'parking', 'janitor', 'cleaning', 'keycard', 'furniture'],
    normal: ['ac', 'heating', 'cooling', 'light', 'lighting', 'bulb', 'electricity', 'power outlet', 'chair', 'desk', 'water', 'coffee', 'badge', 'door', 'lock', 'building', 'floor', 'projector', 'maintenance', 'leak', 'temperature', 'seat', 'seating', 'workspace']
  }
};

const CATEGORY_HINTS = {
  'Hardware': 'IT Desktop Support',
  'Network': 'IT Network',
  'Software': 'Software & Applications',
  'Email': 'Software & Applications',
  'Access / Password': 'IT Security'
};

function escapeReg(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function detectDepartment(title, description, categoryName, departments) {
  const titleText = String(title || '').toLowerCase();
  const descText = String(description || '').toLowerCase();
  const combined = `${titleText} ${descText}`.trim();

  const scores = {};
  const matched = {};
  for (const d of departments) {
    scores[d.name] = 0;
    matched[d.name] = [];
  }

  for (const [deptName, rules] of Object.entries(DEPT_RULES)) {
    if (scores[deptName] === undefined) continue;
    for (const kw of rules.strong) {
      const re = new RegExp(`(^|[^a-z0-9])${escapeReg(kw)}([^a-z0-9]|$)`, 'i');
      if (re.test(titleText)) { scores[deptName] += 5; matched[deptName].push(kw); }
      else if (re.test(descText)) { scores[deptName] += 3; matched[deptName].push(kw); }
    }
    for (const kw of rules.normal) {
      const re = new RegExp(`(^|[^a-z0-9])${escapeReg(kw)}([^a-z0-9]|$)`, 'i');
      if (re.test(titleText)) { scores[deptName] += 3; matched[deptName].push(kw); }
      else if (re.test(descText)) { scores[deptName] += 2; matched[deptName].push(kw); }
    }
  }

  // Secondary category boost (only if category explicitly maps to a department, never for "Other" or empty)
  const hintDept = CATEGORY_HINTS[categoryName];
  if (hintDept && scores[hintDept] !== undefined && combined.length > 0) {
    scores[hintDept] += 2;
    if (!matched[hintDept].length) matched[hintDept].push(`category:${categoryName}`);
  }

  let bestDept = null, bestScore = 0, secondScore = 0;
  for (const d of departments) {
    const s = scores[d.name] || 0;
    if (s > bestScore) { secondScore = bestScore; bestScore = s; bestDept = d; }
    else if (s > secondScore) { secondScore = s; }
  }

  // Minimum confidence threshold: if nothing matched, route to Unassigned
  if (!bestDept || bestScore < 2) {
    return { department: null, score: 0, matched: [] };
  }
  return {
    department: bestDept,
    score: bestScore,
    matched: [...new Set(matched[bestDept.name])].slice(0, 5)
  };
}

app.get('/', (q, r) => r.send('Smart IT Helpdesk Backend is Running!'));
app.get('/db-test', wrap(async (q, r) => { await db.query('SELECT 1'); r.send('MySQL Connected Successfully!'); }));

app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' });
  const [ex] = await db.query('SELECT id FROM users WHERE email=?', [email]);
  if (ex.length) return res.status(400).json({ error: 'Email already registered' });
  const [r] = await db.query('INSERT INTO users(name,email,password) VALUES(?,?,?)', [name, email, await bcrypt.hash(password, 10)]);
  res.json(sign({ id: r.insertId, name, email, role: 'user' }));
}));
app.post('/api/auth/login', wrap(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM users WHERE email=?', [req.body.email]);
  if (!rows.length || !(await bcrypt.compare(req.body.password || '', rows[0].password))) return res.status(401).json({ error: 'Wrong email or password' });
  res.json(sign(rows[0]));
}));

app.get('/api/categories', auth, wrap(async (q, r) => r.json((await db.query('SELECT * FROM categories'))[0])));
app.get('/api/departments', auth, wrap(async (q, r) => {
  const [deps] = await db.query('SELECT * FROM departments ORDER BY id');
  const [st] = await db.query("SELECT id,name,department_id FROM users WHERE role='staff' AND department_id IS NOT NULL");
  r.json(deps.map(d => ({ ...d, staff: st.filter(x => x.department_id === d.id) })));
}));
app.get('/api/staff', auth, only('admin'), wrap(async (q, r) => r.json((await db.query("SELECT id,name,department_id FROM users WHERE role='staff'"))[0])));
app.get('/api/users', auth, only('admin'), wrap(async (q, r) => r.json((await db.query('SELECT u.id,u.name,u.email,u.role,u.department_id,d.name department FROM users u LEFT JOIN departments d ON d.id=u.department_id ORDER BY u.id'))[0])));
app.patch('/api/users/:id', auth, only('admin'), wrap(async (req, res) => { await db.query('UPDATE users SET role=COALESCE(?,role), department_id=? WHERE id=?', [req.body.role || null, req.body.department_id || null, req.params.id]); res.json({ ok: true }); }));
app.delete('/api/users/:id', auth, only('admin'), wrap(async (req, res) => {
  if (+req.params.id === req.user.id) return res.status(400).json({ error: "You can't delete yourself" });
  try { await db.query('DELETE FROM users WHERE id=?', [req.params.id]); res.json({ ok: true }); } catch { res.status(400).json({ error: 'User has tickets and cannot be deleted' }); }
}));

// Live preview endpoint for problem & department auto-detection
app.post('/api/tickets/detect', auth, wrap(async (req, res) => {
  const { title, description, category_id } = req.body;
  const [deps] = await db.query('SELECT * FROM departments ORDER BY id');
  let catName = '';
  if (category_id) {
    const [[c]] = await db.query('SELECT name FROM categories WHERE id=?', [category_id]);
    if (c) catName = c.name;
  }
  const result = detectDepartment(title, description, catName, deps);
  res.json({
    department_id: result.department ? result.department.id : null,
    department: result.department ? result.department.name : null,
    matched: result.matched
  });
}));

const SEL = `SELECT t.*, c.name category, d.name department, u.name customer, u.email customer_email, s.name teammate FROM tickets t
  LEFT JOIN categories c ON c.id=t.category_id LEFT JOIN departments d ON d.id=t.department_id JOIN users u ON u.id=t.created_by LEFT JOIN users s ON s.id=t.assigned_to`;
app.get('/api/tickets', auth, wrap(async (req, res) => {
  const w = {
    admin: '',
    staff: 'WHERE (t.assigned_to=? OR t.created_by=? OR t.department_id=(SELECT department_id FROM users WHERE id=?) OR t.department_id IS NULL)',
    user: 'WHERE t.created_by=?'
  }[req.user.role];
  const params = req.user.role === 'staff' ? [req.user.id, req.user.id, req.user.id] : (req.user.role === 'user' ? [req.user.id] : []);
  res.json((await db.query(`${SEL} ${w} ORDER BY t.id DESC`, params))[0]);
}));
app.post('/api/tickets', auth, wrap(async (req, res) => {
  const { title, description, priority, category_id, department_id } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });

  const [deps] = await db.query('SELECT * FROM departments ORDER BY id');
  let finalDeptId = department_id && department_id !== 'auto' ? Number(department_id) : null;
  let finalDeptName = null;
  let autoDetected = false;
  let matched = [];

  if (!finalDeptId) {
    autoDetected = true;
    let catName = '';
    if (category_id) {
      const [[c]] = await db.query('SELECT name FROM categories WHERE id=?', [category_id]);
      if (c) catName = c.name;
    }
    const detected = detectDepartment(title, description, catName, deps);
    if (detected.department) {
      finalDeptId = detected.department.id;
      finalDeptName = detected.department.name;
      matched = detected.matched;
    }
  } else {
    const found = deps.find(d => d.id === finalDeptId);
    finalDeptName = found ? found.name : null;
  }

  const [r] = await db.query(
    'INSERT INTO tickets(title,description,priority,category_id,department_id,created_by) VALUES(?,?,?,?,?,?)',
    [title, description || '', priority || 'Medium', category_id || null, finalDeptId, req.user.id]
  );

  const histMsg = autoDetected
    ? (finalDeptName ? `Ticket created · Auto-routed to ${finalDeptName}` : 'Ticket created · Unassigned (could not auto-detect department)')
    : `Ticket created · Routed to ${finalDeptName || 'Unassigned'}`;
  await log(r.insertId, req.user.id, histMsg);

  res.json({
    id: r.insertId,
    department_id: finalDeptId,
    department: finalDeptName,
    auto_detected: autoDetected,
    matched
  });
}));
const load = async (req, res) => {
  const [rows] = await db.query(`${SEL} WHERE t.id=?`, [req.params.id]); const t = rows[0];
  const [[me]] = await db.query('SELECT department_id FROM users WHERE id=?', [req.user.id]);
  const ok = t && (
    req.user.role === 'admin' ||
    t.created_by === req.user.id ||
    t.assigned_to === req.user.id ||
    (req.user.role === 'staff' && ((me.department_id && t.department_id === me.department_id) || t.department_id === null))
  );
  if (!ok) { res.status(404).json({ error: 'Ticket not found' }); return null; } return t;
};
app.get('/api/tickets/:id', auth, wrap(async (req, res) => {
  const t = await load(req, res); if (!t) return;
  t.comments = (await db.query('SELECT c.*,u.name,u.role FROM comments c JOIN users u ON u.id=c.user_id WHERE ticket_id=? ORDER BY c.id', [t.id]))[0];
  t.history = (await db.query('SELECT h.*,u.name FROM ticket_history h JOIN users u ON u.id=h.changed_by WHERE ticket_id=? ORDER BY h.id DESC', [t.id]))[0];
  res.json(t);
}));
app.patch('/api/tickets/:id', auth, only('admin', 'staff'), wrap(async (req, res) => {
  const t = await load(req, res); if (!t) return;
  let { status, priority, assigned_to, department_id } = req.body;
  if (req.user.role === 'staff') { priority = undefined; department_id = undefined; if (assigned_to !== req.user.id) assigned_to = undefined; }
  if (assigned_to !== undefined && assigned_to !== t.assigned_to) {
    await db.query('UPDATE tickets SET assigned_to=? WHERE id=?', [assigned_to || null, t.id]);
    const [[st]] = assigned_to ? await db.query('SELECT name FROM users WHERE id=?', [assigned_to]) : [[null]];
    await log(t.id, req.user.id, assigned_to ? `Assigned to ${st ? st.name : 'user #' + assigned_to}` : 'Teammate unassigned');
    if (assigned_to && t.status === 'Open' && !status) status = 'Assigned';
  }
  if (status && status !== t.status) { await db.query('UPDATE tickets SET status=? WHERE id=?', [status, t.id]); await log(t.id, req.user.id, `Status: ${t.status} → ${status}`); }
  if (priority && priority !== t.priority) { await db.query('UPDATE tickets SET priority=? WHERE id=?', [priority, t.id]); await log(t.id, req.user.id, `Priority: ${t.priority} → ${priority}`); }
  if (department_id !== undefined && department_id !== t.department_id) {
    await db.query('UPDATE tickets SET department_id=? WHERE id=?', [department_id || null, t.id]);
    const [[dp]] = department_id ? await db.query('SELECT name FROM departments WHERE id=?', [department_id]) : [[null]];
    await log(t.id, req.user.id, `Department: ${t.department || 'Unassigned'} → ${dp ? dp.name : 'Unassigned'}`);
  }
  res.json({ ok: true });
}));
app.post('/api/tickets/:id/comments', auth, wrap(async (req, res) => {
  const t = await load(req, res); if (!t) return;
  if (!req.body.message) return res.status(400).json({ error: 'Write a comment first' });
  await db.query('INSERT INTO comments(ticket_id,user_id,message) VALUES(?,?,?)', [t.id, req.user.id, req.body.message]); res.json({ ok: true });
}));
app.get('/api/stats', auth, only('admin', 'staff'), wrap(async (req, res) => {
  const [rows] = await db.query('SELECT status, COUNT(*) n FROM tickets GROUP BY status');
  const [[u]] = await db.query('SELECT COUNT(*) n FROM users'); res.json({ byStatus: rows, users: u.n });
}));
app.get('/api/topics', auth, wrap(async (q, r) => r.json((await db.query('SELECT * FROM topics ORDER BY id'))[0])));
const SOL = 'SELECT s.*, t.name topic FROM solutions s LEFT JOIN topics t ON t.id=s.topic_id';
app.get('/api/solutions', auth, wrap(async (req, res) => {
  const w = req.user.role === 'user' ? " WHERE s.status='Approved' AND s.accessibility='Public'" : '';
  res.json((await db.query(`${SOL}${w} ORDER BY s.id DESC`))[0]);
}));
app.post('/api/solutions', auth, only('admin', 'staff'), wrap(async (req, res) => {
  const { title, content, topic_id, accessibility } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required' });
  await db.query('INSERT INTO solutions(title,content,topic_id,accessibility,status,created_by) VALUES(?,?,?,?,?,?)', [title, content || '', topic_id || null, accessibility || 'Public', req.user.role === 'admin' ? 'Approved' : 'Unapproved', req.user.id]);
  res.json({ ok: true });
}));
app.patch('/api/solutions/:id', auth, only('admin', 'staff'), wrap(async (req, res) => {
  const b = req.body, sets = [], v = [];
  for (const k of ['title', 'content', 'topic_id', 'accessibility']) if (b[k] !== undefined) { sets.push(k + '=?'); v.push(b[k] === '' ? null : b[k]); }
  if (b.status !== undefined && req.user.role === 'admin') { sets.push('status=?'); v.push(b.status); }
  if (!sets.length) return res.status(400).json({ error: 'Nothing to update' });
  await db.query(`UPDATE solutions SET ${sets.join(',')} WHERE id=?`, [...v, req.params.id]); res.json({ ok: true });
}));
app.post('/api/solutions/:id/like', auth, wrap(async (req, res) => { await db.query('UPDATE solutions SET likes=likes+1 WHERE id=?', [req.params.id]); res.json({ ok: true }); }));
app.delete('/api/solutions/:id', auth, only('admin'), wrap(async (req, res) => { await db.query('DELETE FROM solutions WHERE id=?', [req.params.id]); res.json({ ok: true }); }));
if (!process.env.VERCEL) {
  app.listen(process.env.PORT || 5000, async () => {
    console.log('Server running on port ' + (process.env.PORT || 5000));
    try { await db.query('SELECT 1'); console.log('MySQL connected OK'); }
    catch (e) { console.log('\n!! MySQL connection FAILED: ' + e.message + '\n!! Open backend/.env and ...'); }
  });
  }

module.exports = app;

app.listen(process.env.PORT || 5000, async () => {
  console.log('Server running on port ' + (process.env.PORT || 5000));
  try { await db.query('SELECT 1'); console.log('MySQL connected OK'); }
  catch (e) { console.log('\n!! MySQL connection FAILED: ' + e.message + '\n!! Open backend/.env and set DB_PASSWORD to your MySQL root password, then restart.\n'); }
});

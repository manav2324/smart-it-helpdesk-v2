import { useEffect, useState } from 'react';
import { api } from './api';

const STATUSES = ['Open', 'Assigned', 'In Progress', 'Resolved', 'Closed'], PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];
const DC = ['#4f46e5', '#0e7490', '#b91c1c', '#047857', '#b45309', '#6d28d9', '#be185d'];
const dc = id => DC[((id || 1) - 1) % 7], sk = s => 's' + s.replace(' ', '');
const P = {"home": "M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", "ticket": "M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z", "building": "M4 21V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v17M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 7h3M8 11h3M8 15h3", "book": "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M9 7h6", "users": "M16 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 20v-1a4 4 0 0 0-3-3.9M16 4.1a3.5 3.5 0 0 1 0 6.8", "bell": "M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0", "headset": "M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H5a1 1 0 0 1-1-1zM20 14h-3v5h2a1 1 0 0 0 1-1z", "sun": "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4", "moon": "M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z", "logout": "M9 21H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4M16 17l5-5-5-5M21 12H9", "inbox": "M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 13h5l1 3h6l1-3h5", "clock": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2", "check": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M8 12l3 3 5-6", "alert": "M12 3 2 20h20zM12 10v5M12 18h.01", "thumb": "M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h5.5a2 2 0 0 1 2 2.3l-1 6A2 2 0 0 1 17.5 20H7", "globe": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18", "lock": "M6 11V8a6 6 0 0 1 12 0v3M5 11h14v10H5z", "spark": "M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"};
const Icon = ({ n, s = 18 }) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}><path d={P[n]} /></svg>;
const Avatar = ({ name = '?', sm }) => <div className={'av' + (sm ? ' sm' : '')} style={{ background: DC[name.charCodeAt(0) % 7] }}>{name[0]}</div>;
const Pill = ({ s }) => <span className={'pill ' + sk(s)}>{s}</span>;
const Pri = ({ p }) => <span className={'pr p' + p}>{{ Low: '↓', Medium: '●', High: '↑', Urgent: '⇈' }[p]} {p}</span>;
const Dept = ({ t }) => t.department
  ? <span className="chip" style={{ background: dc(t.department_id) + '1f', color: dc(t.department_id) }}><i className="dot" style={{ background: dc(t.department_id), marginRight: 7 }} />{t.department}</span>
  : <span className="chip unassigned"><i className="dot" style={{ background: '#94a3b8', marginRight: 7 }} />Unassigned</span>;
const Teammate = ({ name }) => name
  ? <span className="mate"><Avatar name={name} sm /><span className="mate-name">{name}</span></span>
  : <span className="mate empty">Unassigned</span>;
const Bars = ({ rows }) => { const m = Math.max(1, ...rows.map(r => r.n)); return rows.map(r => <div className="brow" key={r.k}><span>{r.k}</span><div className="track"><i style={{ width: r.n / m * 100 + '%', background: r.c }} /></div><b>{r.n}</b></div>); };

function Auth({ onLogin }) {
  const [reg, setReg] = useState(false), [f, setF] = useState({ name: '', email: '', password: '' }), [err, setErr] = useState('');
  const go = async (body = f) => { try { const d = await api(reg ? '/auth/register' : '/auth/login', 'POST', body); localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); onLogin(d.user); } catch (e) { setErr(e.message); } };
  const set = k => e => setF({ ...f, [k]: e.target.value });
  return <div className="auth"><div className="hero"><h1>Smart IT Helpdesk</h1><p>One place to raise, auto-route and resolve support requests. Describe your issue and your ticket reaches the right department automatically.</p>
    <div className="tags">{['Auto-Detect', 'IT Desktop', 'IT Network', 'Security', 'Finance', 'HR'].map(x => <span key={x}>{x}</span>)}</div></div>
    <div className="form"><h2 style={{ margin: 0 }}>{reg ? 'Create account' : 'Welcome back'}</h2><p className="muted">{reg ? 'Register as an employee' : 'Log in to continue'}</p>
      {reg && <input placeholder="Full name" value={f.name} onChange={set('name')} />}
      <input placeholder="Email" value={f.email} onChange={set('email')} /><input type="password" placeholder="Password" value={f.password} onChange={set('password')} onKeyDown={e => e.key === 'Enter' && go()} />
      {err && <div className="err">{err}</div>}<button className="btn" onClick={() => go()}>{reg ? 'Register' : 'Log in'}</button>
      <p className="muted">{reg ? 'Have an account?' : 'New here?'} <span className="link" onClick={() => { setReg(!reg); setErr(''); }}>{reg ? 'Log in' : 'Register'}</span></p>
      {!reg && <><div className="muted">Quick demo login:</div><div className="demo">{[['Admin', 'admin@helpdesk.com', 'admin123'], ['Staff', 'staff@helpdesk.com', 'staff123'], ['User', 'user@helpdesk.com', 'user123']].map(([n, e, p]) => <button key={n} className="btn ghost sm" onClick={() => go({ email: e, password: p })}>{n}</button>)}</div></>}</div></div>;
}

function NewTicket({ deps, pre, onClose, onDone }) {
  const [cats, setCats] = useState([]);
  const [f, setF] = useState({ title: '', description: '', priority: 'Medium', category_id: '', department_id: pre || 'auto' });
  const [det, setDet] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => { api('/categories').then(setCats); }, []);

  // Live auto-detection preview when typing problem details
  useEffect(() => {
    if (f.department_id !== 'auto') { setDet(null); return; }
    const hasInput = (f.title + f.description).trim().length > 1 || f.category_id;
    if (!hasInput) { setDet(null); return; }
    const t = setTimeout(() => {
      api('/tickets/detect', 'POST', { title: f.title, description: f.description, category_id: f.category_id })
        .then(setDet)
        .catch(() => {});
    }, 220);
    return () => clearTimeout(t);
  }, [f.title, f.description, f.category_id, f.department_id]);

  const set = k => e => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    if (!f.title.trim()) { setErr('Subject is required'); return; }
    setBusy(true); setErr('');
    try {
      const res = await api('/tickets', 'POST', f);
      onDone(res);
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  return <><div className="mask" onClick={onClose} /><div className="modal"><div className="box"><h2 style={{ marginTop: 0 }}>Create ticket</h2>
    <label>1. Describe the problem</label>
    <input value={f.title} onChange={set('title')} placeholder="e.g. Wi-Fi keeps dropping, Printer offline, Invoice stuck…" />
    <label>Description</label>
    <textarea rows="3" value={f.description} onChange={set('description')} placeholder="Add details to help auto-detect the right department…" />
    <label>Category</label>
    <select value={f.category_id} onChange={set('category_id')}><option value="">Select…</option>{cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>

    <label>2. Department routing</label>
    <div className="deps" style={{ margin: '8px 0 10px' }}>
      <div className={'dcard auto-card' + (f.department_id === 'auto' ? ' on' : '')} onClick={() => setF({ ...f, department_id: 'auto' })}>
        <div className="auto-title"><Icon n="spark" s={15} /><b>Auto-Detect</b></div>
        <small>Routes automatically</small>
      </div>
      {deps.map(d => <div key={d.id} className={'dcard' + (f.department_id === d.id ? ' on' : '')} onClick={() => setF({ ...f, department_id: d.id })}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}><i className="dot" style={{ background: dc(d.id) }} /><b>{d.name}</b></div>
      </div>)}
    </div>

    {f.department_id === 'auto' && <div className={'detect-box ' + (det ? (det.department ? 'hit' : 'miss') : 'idle')}>
      <Icon n="spark" s={15} />
      {!det
        ? <span>Type your problem above — we will auto-detect the department or send it to <b>Unassigned</b>.</span>
        : det.department
          ? <span>Auto-detected: <b style={{ color: dc(det.department_id) }}>{det.department}</b>{det.matched && det.matched.length > 0 && <small className="muted"> (matched: {det.matched.join(', ')})</small>}</span>
          : <span>Could not detect a matching department — ticket will go to <b>Unassigned</b>.</span>}
    </div>}

    <label>3. Priority</label>
    <div className="seg">{PRIORITIES.map(p => <div key={p} className={f.priority === p ? 'on' : ''} onClick={() => setF({ ...f, priority: p })}>{p}</div>)}</div>
    {err && <div className="err">{err}</div>}
    <button className="btn" disabled={busy} onClick={save}>{busy ? 'Submitting…' : 'Submit ticket'}</button> <button className="btn ghost" onClick={onClose}>Cancel</button>
  </div></div></>;
}

function Detail({ id, user, deps, onClose, onChange, say }) {
  const [t, setT] = useState(null), [staff, setStaff] = useState([]), [msg, setMsg] = useState('');
  const load = () => api('/tickets/' + id).then(setT);
  useEffect(() => { load(); if (user.role === 'admin') api('/staff').then(setStaff); }, [id]);
  const patch = async b => { await api('/tickets/' + id, 'PATCH', b); await load(); onChange(); say('Ticket updated'); };
  const send = async () => { if (!msg.trim()) return; await api(`/tickets/${id}/comments`, 'POST', { message: msg }); setMsg(''); load(); };
  if (!t) return null;
  const sorted = [...staff].sort((a, b) => (b.department_id === t.department_id) - (a.department_id === t.department_id));
  return <><div className="mask" onClick={onClose} /><div className="drawer">
    <div className="row2" style={{ justifyContent: 'space-between' }}><span className="muted">Ticket #{t.id}</span><button className="btn ghost sm" onClick={onClose}>Close</button></div>
    <h2 style={{ margin: '4px 0 8px' }}>{t.title}</h2><div className="row2"><Pill s={t.status} /><Pri p={t.priority} /><Dept t={t} /></div>
    <div className="who" style={{ margin: '14px 0' }}><Avatar name={t.customer} /><div>{t.customer}<small>{t.customer_email} · {t.category || 'No category'}</small></div></div>
    <p>{t.description || 'No description.'}</p>
    {user.role !== 'user' && <div className="card" style={{ boxShadow: 'none' }}><div className="row2" style={{ margin: 0 }}>
      <select className="inp" value={t.status} onChange={e => patch({ status: e.target.value })}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      {user.role === 'staff' && t.assigned_to !== user.id && <button className="btn sm" onClick={() => patch({ assigned_to: user.id })}>Assign to me</button>}
      {user.role === 'admin' && <><select className="inp" value={t.priority} onChange={e => patch({ priority: e.target.value })}>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select>
        <select className="inp" value={t.department_id || ''} onChange={e => patch({ department_id: e.target.value ? +e.target.value : null })}><option value="">Unassigned</option>{deps.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <select className="inp" value={t.assigned_to || ''} onChange={e => patch({ assigned_to: e.target.value ? +e.target.value : null })}><option value="">Unassigned</option>{sorted.map(s => <option key={s.id} value={s.id}>{s.name}{s.department_id === t.department_id ? ' ★' : ''}</option>)}</select></>}
    </div><div className="muted" style={{ marginTop: 8 }}>Teammate: {t.teammate || 'Unassigned'}{user.role === 'admin' && ' (★ = same department)'}</div></div>}
    <h4>Comments</h4>{!t.comments.length && <div className="muted">No comments yet.</div>}
    {t.comments.map(c => <div className="cm" key={c.id}><small><b>{c.name}</b> · {c.role} · {new Date(c.created_at).toLocaleString()}</small><div>{c.message}</div></div>)}
    <div className="row2"><input className="inp" style={{ flex: 1 }} placeholder="Write a comment…" value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key === 'Enter' && send()} /><button className="btn" onClick={send}>Send</button></div>
    <h4>Activity</h4><div className="tl">{t.history.map(h => <div key={h.id}><b style={{ color: 'var(--tx)' }}>{h.action}</b><br />{h.name} · {new Date(h.created_at).toLocaleString()}</div>)}</div></div></>;
}

function Users({ deps, say }) {
  const [us, setUs] = useState([]);
  const load = () => api('/users').then(setUs); useEffect(() => { load(); }, []);
  const upd = async (u, b) => { await api('/users/' + u.id, 'PATCH', { role: u.role, department_id: u.department_id, ...b }); load(); say('User updated'); };
  const del = async id => { if (confirm('Delete this user?')) try { await api('/users/' + id, 'DELETE'); load(); } catch (e) { say(e.message); } };
  return <><div className="head"><div><h1>Users</h1><p>Set roles and put staff into departments</p></div></div><div className="card tbl"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th></th></tr></thead><tbody>{us.map(u => <tr key={u.id}>
    <td><div className="who"><Avatar name={u.name} />{u.name}</div></td><td>{u.email}</td>
    <td><select className="inp" value={u.role} onChange={e => upd(u, { role: e.target.value })}><option>user</option><option>staff</option><option>admin</option></select></td>
    <td><select className="inp" value={u.department_id || ''} onChange={e => upd(u, { department_id: e.target.value ? +e.target.value : null })}><option value="">—</option>{deps.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></td>
    <td><button className="btn red sm" onClick={() => del(u.id)}>Delete</button></td></tr>)}</tbody></table></div></>;
}

function Departments({ user, deps, tickets, sel, setSel, onOpen, onNew }) {
  const [st, setSt] = useState('All'), [q, setQ] = useState('');
  const mine = user.role === 'staff' && user.department_id ? deps.filter(d => d.id === user.department_id) : deps;
  const isUnassigned = sel === 'unassigned';
  const cur = isUnassigned ? null : (mine.find(d => d.id === sel) || null);
  const of = d => tickets.filter(t => t.department_id === d.id);
  const unassignedList = tickets.filter(t => !t.department_id);
  const c = (a, s) => a.filter(t => t.status === s).length;
  const all = isUnassigned ? unassignedList : (cur ? of(cur) : []);
  const list = all.filter(t => (st === 'All' || t.status === st) && (t.title + t.customer + (t.teammate || '') + t.status).toLowerCase().includes(q.toLowerCase()));

  const pick = val => { setSel(val); setSt('All'); setQ(''); };

  return <><div className="tree"><div className="th">DEPARTMENTS</div>
    <div className={'tn' + (!cur && !isUnassigned ? ' on' : '')} onClick={() => pick('')}>Overview</div>
    {mine.map(d => <div key={d.id} className={'tn' + (cur && cur.id === d.id ? ' on' : '')} onClick={() => pick(d.id)}>
      <i className="dot" style={{ background: dc(d.id) }} />
      <span className="tn-lbl">{d.name}</span>
      <span className="cnt">{of(d).length || ''}</span>
    </div>)}
    <div className="th" style={{ marginTop: 12 }}>QUEUE</div>
    <div className={'tn' + (isUnassigned ? ' on' : '')} onClick={() => pick('unassigned')}>
      <i className="dot" style={{ background: '#94a3b8' }} />
      <span className="tn-lbl">Unassigned</span>
      <span className={'cnt' + (unassignedList.length ? ' warn' : '')}>{unassignedList.length || ''}</span>
    </div>
  </div>
    <div className="content">{!cur && !isUnassigned ? <>
      <div className="head"><div><div className="muted">Departments</div><h2 className="h2" style={{ margin: '2px 0 0' }}>Overview</h2></div><button className="btn" onClick={() => onNew('auto')}>New ticket (Auto-Detect)</button></div>
      <div className="dgrid">
        {mine.map(d => { const a = of(d); return <div className="card dcardx" key={d.id} onClick={() => pick(d.id)}><div className="row2" style={{ margin: 0 }}><i className="dot lg" style={{ background: dc(d.id) }} /><b>{d.name}</b></div>
          <div className="dnums"><div><b>{a.length}</b><span>Total</span></div><div><b>{c(a, 'Open')}</b><span>Open</span></div><div><b>{c(a, 'In Progress')}</b><span>In progress</span></div><div><b>{(d.staff || []).length}</b><span>Staff</span></div></div></div>; })}
        <div className={'card dcardx unassigned-card' + (unassignedList.length ? ' has-items' : '')} onClick={() => pick('unassigned')}>
          <div className="row2" style={{ margin: 0 }}><i className="dot lg" style={{ background: '#94a3b8' }} /><b>Unassigned</b></div>
          <div className="dnums"><div><b>{unassignedList.length}</b><span>Total</span></div><div><b>{c(unassignedList, 'Open')}</b><span>Open</span></div><div><b>{c(unassignedList, 'In Progress')}</b><span>In progress</span></div><div><b>—</b><span>Needs dept</span></div></div>
        </div>
      </div></> : <>
      <div className="head">
        <div>
          <div className="muted">{isUnassigned ? 'Queue' : 'Departments'}</div>
          <h2 className="h2" style={{ margin: '2px 0 0' }}>
            <i className="dot lg" style={{ background: isUnassigned ? '#94a3b8' : dc(cur.id), marginRight: 10 }} />
            {isUnassigned ? 'Unassigned' : cur.name}
          </h2>
        </div>
        <button className="btn" onClick={() => onNew(isUnassigned ? 'auto' : cur.id)}>New ticket</button>
      </div>

      <div className="cards">{[['Total', all.length], ['Open', c(all, 'Open')], ['In progress', c(all, 'In Progress')], ['Resolved', c(all, 'Resolved')]].map(([l, v]) => <div className="card stat" key={l}><span>{l}</span><b>{v}</b></div>)}</div>

      {isUnassigned
        ? <div className="card info-bar"><Icon n="alert" s={17} /><span>Tickets whose problem could not be auto-detected are placed here. Click any ticket to assign a department and teammate.</span></div>
        : <div className="card team-bar">
            <div className="team-title">Team <span className="cnt-pill">{(cur.staff || []).length}</span></div>
            <div className="team-list">
              {(cur.staff || []).map(m => <div className="team-chip" key={m.id}><Avatar name={m.name} sm /><span>{m.name}</span></div>)}
              {!(cur.staff || []).length && <span className="muted">No staff assigned to this department yet.</span>}
            </div>
          </div>}

      <div className="card dept-panel">
        <div className="dept-toolbar">
          <div className="tabs" style={{ marginBottom: 0, borderBottom: 0 }}>{['All', ...STATUSES].map(s => <div key={s} className={'tab' + (st === s ? ' on' : '')} onClick={() => setSt(s)}>{s}{s === 'All' ? '' : ` (${c(all, s)})`}</div>)}</div>
          <div className="dept-search">
            <input className="inp" placeholder="Search subject, customer, teammate…" value={q} onChange={e => setQ(e.target.value)} />
            <span className="muted" style={{ whiteSpace: 'nowrap' }}>{list.length} {list.length === 1 ? 'ticket' : 'tickets'}</span>
          </div>
        </div>
        <div className="tbl-wrap">
          <table className="dept-table">
            <thead>
              <tr>
                <th style={{ width: '25%' }}>Customer</th>
                <th style={{ width: '31%' }}>Subject</th>
                <th style={{ width: '12%' }}>Priority</th>
                <th style={{ width: '18%' }}>Teammate</th>
                <th style={{ width: '14%' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {list.map(t => <tr className="row" key={t.id} onClick={() => onOpen(t.id)}>
                <td><div className="who"><Avatar name={t.customer} /><div className="who-txt"><b>{t.customer}</b><small>{t.customer_email}</small></div></div></td>
                <td><div className="subj-txt"><b>{t.title}</b><small>#{t.id}{t.category ? ` · ${t.category}` : ''}</small></div></td>
                <td className="nowrap"><Pri p={t.priority} /></td>
                <td className="nowrap"><Teammate name={t.teammate} /></td>
                <td className="nowrap"><Pill s={t.status} /></td>
              </tr>)}
              {!list.length && <tr><td colSpan="5" className="muted" style={{ textAlign: 'center', padding: '28px 12px' }}>No tickets in {isUnassigned ? 'Unassigned' : cur.name}.</td></tr>}
            </tbody>
          </table>
        </div>
      </div></>}</div></>;
}

function Solutions({ user, say }) {
  const [sols, setSols] = useState([]), [topics, setTopics] = useState([]), [tp, setTp] = useState(''), [sel, setSel] = useState([]), [q, setQ] = useState(''), [form, setForm] = useState(null), [view, setView] = useState(null);
  const load = () => { api('/solutions').then(setSols).catch(e => say(e.message)); api('/topics').then(setTopics).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const staff = user.role !== 'user', admin = user.role === 'admin';
  const kids = id => topics.filter(t => t.parent_id === id);
  const cnt = t => sols.filter(s => s.topic_id === t.id || kids(t.id).some(k => k.id === s.topic_id)).length;
  const shown = sols.filter(s => (!tp || s.topic_id === tp || kids(tp).some(k => k.id === s.topic_id)) && (s.title + (s.topic || '')).toLowerCase().includes(q.toLowerCase()));
  const cur = topics.find(t => t.id === tp);
  const bulk = async fn => { if (!sel.length) return say('Select at least one solution first'); try { for (const id of sel) await fn(id); setSel([]); load(); say('Done'); } catch (e) { say(e.message); } };
  const save = async () => { const { id, ...b } = form; if (!b.title) return say('Title is required'); try { if (id) await api('/solutions/' + id, 'PATCH', b); else await api('/solutions', 'POST', b); setForm(null); load(); say('Solution saved'); } catch (e) { say(e.message); } };
  const like = async s => { await api(`/solutions/${s.id}/like`, 'POST'); load(); setView(v => v && { ...v, likes: v.likes + 1 }); };
  const node = (t, sub) => <div key={t.id} className={'tn' + (sub ? ' sub' : '') + (tp === t.id ? ' on' : '')} onClick={() => { setTp(t.id); setSel([]); }}>{t.name}<span className="cnt">{cnt(t) || ''}</span></div>;
  return <><div className="tree"><div className="th">TOPIC</div>
    <div className={'tn' + (!tp ? ' on' : '')} onClick={() => setTp('')}>All Topics<span className="cnt">{sols.length}</span></div>
    {topics.filter(t => !t.parent_id).map(t => <div key={t.id}>{node(t)}{kids(t.id).map(k => node(k, 1))}</div>)}</div>
    <div className="content"><div className="muted">Solutions</div><h2 style={{ margin: '2px 0 14px' }}>{cur ? cur.name : 'All Topics'}</h2>
      <div className="tb">{staff && <button className="btn sm" onClick={() => setForm({ title: '', content: '', topic_id: tp || '', accessibility: 'Public' })}>New solution</button>}
        <input className="inp" placeholder="Search solutions" value={q} onChange={e => setQ(e.target.value)} />
        {admin && <select className="inp" value="" onChange={e => e.target.value && bulk(id => api('/solutions/' + id, 'PATCH', { status: e.target.value }))}><option value="">Approve Actions</option><option value="Approved">Approve</option><option value="Unapproved">Unapprove</option></select>}
        {staff && <select className="inp" value="" onChange={e => e.target.value && bulk(id => api('/solutions/' + id, 'PATCH', { topic_id: e.target.value }))}><option value="">Move to…</option>{topics.map(t => <option key={t.id} value={t.id}>{t.parent_id ? '— ' : ''}{t.name}</option>)}</select>}
        {admin && <button className="btn red sm" onClick={() => sel.length && confirm('Delete selected solutions?') ? bulk(id => api('/solutions/' + id, 'DELETE')) : !sel.length && say('Select at least one solution first')}>Delete</button>}
        <span className="muted" style={{ marginLeft: 'auto' }}>{shown.length} solutions</span></div>
      <div className="card tbl"><table><thead><tr>{staff && <th style={{ width: 30 }}><input type="checkbox" checked={shown.length > 0 && shown.every(s => sel.includes(s.id))} onChange={e => setSel(e.target.checked ? shown.map(s => s.id) : [])} /></th>}<th>Solutions</th><th>Status</th><th>Accessibility</th><th>Likes</th></tr></thead><tbody>
        {shown.map(s => <tr key={s.id} className="row">{staff && <td><input type="checkbox" checked={sel.includes(s.id)} onChange={() => setSel(sel.includes(s.id) ? sel.filter(x => x !== s.id) : [...sel, s.id])} /></td>}
          <td onClick={() => setView(s)}><b>{s.title}</b><div className="muted" style={{ fontSize: 12.5 }}>{s.topic || '—'}</div></td>
          <td><span className="sq" style={{ background: s.status === 'Approved' ? '#4caf50' : '#9e9e9e' }} />{s.status}</td><td><Icon n={s.accessibility === 'Public' ? 'globe' : 'lock'} s={14} /> {s.accessibility}</td>
          <td><button className="btn ghost sm" onClick={() => like(s)}><Icon n="thumb" s={14} /> {s.likes}</button></td></tr>)}
        {!shown.length && <tr><td colSpan="5" className="muted">No solutions found.</td></tr>}</tbody></table></div></div>
    {view && <><div className="mask" onClick={() => setView(null)} /><div className="modal"><div className="box"><h2 style={{ marginTop: 0 }}>{view.title}</h2>
      <div className="row2"><span className="chip" style={{ background: '#6366f11f', color: '#6366f1' }}>{view.topic || 'No topic'}</span><span className="muted">{view.status} · {view.accessibility}</span></div>
      <p style={{ whiteSpace: 'pre-wrap' }}>{view.content || 'No content.'}</p>
      <button className="btn ghost" onClick={() => like(view)}><Icon n="thumb" s={14} /> {view.likes}</button> {staff && <button className="btn" onClick={() => { setForm({ id: view.id, title: view.title, content: view.content || '', topic_id: view.topic_id || '', accessibility: view.accessibility }); setView(null); }}>Edit</button>} <button className="btn ghost" onClick={() => setView(null)}>Close</button></div></div></>}
    {form && <><div className="mask" onClick={() => setForm(null)} /><div className="modal"><div className="box"><h2 style={{ marginTop: 0 }}>{form.id ? 'Edit solution' : 'New solution'}</h2>
      <label>Title</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
      <label>Topic</label><select value={form.topic_id} onChange={e => setForm({ ...form, topic_id: e.target.value })}><option value="">No topic</option>{topics.map(t => <option key={t.id} value={t.id}>{t.parent_id ? '— ' : ''}{t.name}</option>)}</select>
      <label>Accessibility</label><select value={form.accessibility} onChange={e => setForm({ ...form, accessibility: e.target.value })}><option>Public</option><option>Private</option></select>
      <label>Content</label><textarea rows="6" value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
      {!admin && !form.id && <div className="muted" style={{ marginBottom: 10 }}>Staff solutions are saved as Unapproved until an admin approves them.</div>}
      <button className="btn" onClick={save}>Save</button> <button className="btn ghost" onClick={() => setForm(null)}>Cancel</button></div></div></>}</>;
}

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null')), [tickets, setTickets] = useState([]), [deps, setDeps] = useState([]);
  const [view, setView] = useState(user && user.role === 'user' ? 'tickets' : 'dashboard'), [st, setSt] = useState('All'), [dep, setDep] = useState(''), [q, setQ] = useState(''), [pf, setPf] = useState('');
  const [deptSel, setDeptSel] = useState(''), [newDep, setNewDep] = useState('auto'), [openId, setOpenId] = useState(null), [showNew, setShowNew] = useState(false), [toast, setToast] = useState(''), [dark, setDark] = useState(localStorage.getItem('dark') === '1');
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : ''; localStorage.setItem('dark', dark ? '1' : '0'); }, [dark]);
  const say = m => { setToast(m); setTimeout(() => setToast(''), 4500); };
  const logout = () => { localStorage.removeItem('token'); localStorage.removeItem('user'); setUser(null); };
  const load = () => { api('/tickets').then(setTickets).catch(e => e.status === 401 ? logout() : say(e.message)); api('/departments').then(setDeps).catch(() => {}); };
  useEffect(() => { if (user) load(); }, [user]);
  if (!user) return <Auth onLogin={u => { setUser(u); setView(u.role === 'user' ? 'tickets' : 'dashboard'); setDeptSel(''); }} />;

  const n = (k, v) => tickets.filter(t => t[k] === v).length;
  const unassignedCount = tickets.filter(t => !t.department_id).length;
  const shown = tickets.filter(t =>
    (st === 'All' || t.status === st) &&
    (!dep || (dep === 'unassigned' ? !t.department_id : t.department_id === dep)) &&
    (!pf || t.priority === pf) &&
    (t.title + t.customer + (t.customer_email || '') + (t.teammate || '')).toLowerCase().includes(q.toLowerCase())
  );
  const nav = [['dashboard', 'home', 'Home'], ['tickets', 'ticket', 'Tickets'], ['departments', 'building', 'Departments'], ['solutions', 'book', 'Solutions'], ['users', 'users', 'Users']].filter(([k]) => !(k === 'dashboard' && user.role === 'user') && !(k === 'departments' && user.role === 'user') && !(k === 'users' && user.role !== 'admin'));
  const openNew = (id = 'auto') => { setNewDep(id || 'auto'); setShowNew(true); };
  const handleTicketCreated = res => {
    setShowNew(false);
    load();
    const targetDept = res && res.department_id ? res.department_id : 'unassigned';
    if (user.role !== 'user') {
      // Automatically navigate into the detected department section (or Unassigned)
      setView('departments');
      setDeptSel(targetDept);
    } else {
      setView('tickets');
      setSt('All');
      setDep(targetDept);
    }
    if (res && res.auto_detected) {
      say(res.department ? `Auto-routed to ${res.department}` : "Couldn't detect department — moved to Unassigned");
    } else {
      say(res && res.department ? `Ticket routed to ${res.department}` : 'Ticket created in Unassigned');
    }
  };
  const bell = n('status', 'Open'), recent = tickets.slice(0, 5);
  const deptBars = [...deps.map(d => ({ k: d.name, n: n('department_id', d.id), c: dc(d.id) })), { k: 'Unassigned', n: unassignedCount, c: '#94a3b8' }];

  return <div className="app"><nav className="rail">{nav.map(([k, i, l]) => <div key={k} className={'ri' + (view === k ? ' on' : '')} title={l} onClick={() => setView(k)}><Icon n={i} /></div>)}
    <div className="ri" style={{ marginTop: 'auto' }} title="Theme" onClick={() => setDark(!dark)}><Icon n={dark ? 'sun' : 'moon'} /></div><div className="ri" title="Log out" onClick={logout}><Icon n="logout" /></div></nav>
    <div className="col"><header className="hdr"><div className="logo"><Icon n="headset" s={19} /></div><b style={{ fontSize: 18 }}>IT Help Desk</b>
      <div className="who" style={{ marginLeft: 'auto' }}><span className="bell" title="Open tickets"><Icon n="bell" />{bell > 0 && <i>{bell}</i>}</span><Avatar name={user.name} /><div>{user.name}<small>{user.role}</small></div></div></header>
      <div className="body">
        {view === 'tickets' && <div className="tree"><div className="th">VIEWS</div>{['All', ...STATUSES].map(s => <div key={s} className={'tn' + (st === s ? ' on' : '')} onClick={() => setSt(s)}>{s}<span className="cnt">{s === 'All' ? tickets.length : n('status', s) || ''}</span></div>)}</div>}
        {view === 'departments' && <Departments user={user} deps={deps} tickets={tickets} sel={deptSel} setSel={setDeptSel} onOpen={setOpenId} onNew={openNew} />}
        {view === 'departments' ? null : view === 'solutions' ? <Solutions user={user} say={say} /> : <div className="content">{view === 'users' ? <Users deps={deps} say={say} /> : view === 'dashboard' ? <>
          <div className="head"><div><h1>Welcome back, {user.name.split(' ')[0]}</h1><p>Here is what is happening across your helpdesk</p></div><button className="btn" onClick={() => openNew('auto')}>New ticket</button></div>
          <div className="cards">{[['Total tickets', tickets.length, 'ticket', '#4f46e5'], ['Open', n('status', 'Open'), 'inbox', '#0e7490'], ['In progress', n('status', 'In Progress'), 'clock', '#b45309'], ['Resolved', n('status', 'Resolved'), 'check', '#047857'], ['Unassigned', unassignedCount, 'alert', '#64748b']].map(([l, v, i, c]) => <div className="card stat" key={l} style={l === 'Unassigned' ? { cursor: 'pointer' } : undefined} onClick={l === 'Unassigned' ? () => { setView('departments'); setDeptSel('unassigned'); } : undefined}><span className="ic"><Icon n={i} s={17} /></span><span>{l}</span><b>{v}</b></div>)}</div>
          <div className="grid2"><div className="card"><h3>Tickets by status</h3><Bars rows={STATUSES.map((s, i) => ({ k: s, n: n('status', s), c: DC[i] }))} /></div>
            <div className="card"><h3>Tickets by department</h3><Bars rows={deptBars} /></div></div>
          <div className="card"><h3>Recent tickets</h3>{recent.map(t => <div className="row2" key={t.id} style={{ cursor: 'pointer', justifyContent: 'space-between' }} onClick={() => setOpenId(t.id)}><div className="who"><Avatar name={t.customer} />{t.title}</div><Dept t={t} /><Pill s={t.status} /></div>)}{!recent.length && <div className="muted">No tickets yet.</div>}</div></> : <>
          <div className="muted">Tickets</div><h2 style={{ margin: '2px 0 14px' }}>{st === 'All' ? 'All tickets' : st}</h2>
          <div className="tb"><button className="btn sm" onClick={() => openNew('auto')}>New ticket</button><input className="inp" placeholder="Search tickets or customers" value={q} onChange={e => setQ(e.target.value)} />
            <select className="inp" value={dep} onChange={e => setDep(e.target.value === 'unassigned' ? 'unassigned' : (e.target.value ? +e.target.value : ''))}><option value="">All departments</option><option value="unassigned">Unassigned</option>{deps.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select><select className="inp" value={pf} onChange={e => setPf(e.target.value)}><option value="">All priorities</option>{PRIORITIES.map(p => <option key={p}>{p}</option>)}</select><span className="muted" style={{ marginLeft: 'auto' }}>{shown.length} tickets</span></div>
          <div className="card tbl"><table><thead><tr><th>Customer</th><th>Subject</th><th>Department</th><th>Priority</th><th>Teammate</th><th>Status</th></tr></thead><tbody>
            {shown.map(t => <tr className="row" key={t.id} onClick={() => setOpenId(t.id)}><td><div className="who"><Avatar name={t.customer} /><div className="who-txt"><b>{t.customer}</b><small>{t.customer_email}</small></div></div></td>
              <td><div className="subj-txt"><b>{t.title}</b><small>#{t.id}{t.category ? ` · ${t.category}` : ''}</small></div></td><td className="nowrap"><Dept t={t} /></td><td className="nowrap"><Pri p={t.priority} /></td><td className="nowrap"><Teammate name={t.teammate} /></td><td className="nowrap"><Pill s={t.status} /></td></tr>)}
            {!shown.length && <tr><td colSpan="6" className="muted">No tickets found.</td></tr>}</tbody></table></div></>}</div>}
      </div></div>
    {showNew && <NewTicket deps={deps} pre={newDep} onClose={() => setShowNew(false)} onDone={handleTicketCreated} />}
    {openId && <Detail id={openId} user={user} deps={deps} onClose={() => setOpenId(null)} onChange={load} say={say} />}
    {toast && <div className="toast">{toast}</div>}</div>;
}

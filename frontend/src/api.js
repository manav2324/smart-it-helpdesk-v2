const RAW = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const BASE = RAW
  ? (RAW.endsWith('/api') ? RAW : `${RAW}/api`)
  : `http://${window.location.hostname}:5000/api`;
export async function api(path, method = 'GET', body) {
  const token = localStorage.getItem('token');
  let res;
  try { res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) }); }
  catch { throw new Error('Cannot reach the backend. Start it: open a terminal in the backend folder and run npm.cmd run dev'); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) { const e = new Error(data.error || 'Something went wrong'); e.status = res.status; throw e; }
  return data;
}

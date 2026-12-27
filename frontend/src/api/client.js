import { storage } from './storage.js';

const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const response = await fetch(`${BASE}/api${path}`, { ...options, signal: controller.signal, headers: { 'Content-Type': 'application/json' } });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

export const socketUrl = (path) => {
  const url = new URL(BASE || window.location.origin);
  return `${url.protocol === 'https:' ? 'wss' : 'ws'}://${url.host}${path}`;
};

export const createRoom = () => request('/rooms', { method: 'POST' });

// localhost с телефона не откроется, подставляем адрес в локальной сети
export async function pultUrl(code) {
  const url = new URL(window.location.href);
  if (['localhost', '127.0.0.1'].includes(url.hostname)) {
    const info = await request('/info').catch(() => null);
    if (info?.lan_ip) url.hostname = info.lan_ip;
  }
  url.hash = `#/pult?room=${code}`;
  return url.toString();
}

export async function saveMatch(match) {
  storage.set('arena.matches', [match, ...storage.get('arena.matches', [])].slice(0, 30));
  await request('/matches', { method: 'POST', body: JSON.stringify(match) }).catch(() => {});
}

export async function loadMatches() {
  try {
    return { source: 'server', items: await request('/matches') };
  } catch {
    return { source: 'local', items: storage.get('arena.matches', []) };
  }
}

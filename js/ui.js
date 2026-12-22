import { esc } from './util.js';
import { icon } from './icons.js';
import { motif } from './motifs.js';
export const actions = {};            // name -> (arg, element, event)
export const on = (name, fn) => { actions[name] = fn; };
export const A = (name, arg = '') => `data-a="${name}" data-p="${esc(arg)}"`;
export const tick = (onn, name, arg, label) => `<button class="tick" aria-pressed="${!!onn}" ${A(name, arg)} aria-label="${esc(label)}">${icon('check')}</button>`;
export const bar = (r, c = '') => `<div class="bar ${c}"><i style="width:${Math.min(100, Math.round(r * 100))}%"></i></div>`;
export const opts = (list, val) => list.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('');
export const field = (label, html) => `<label class="f"><span style="font-size:14px;color:var(--soft)">${label}</span>${html}</label>`;
export const head = (t, p = '', right = '', m = '') => `<header class="head ${m ? 'mo' : ''}"><div><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>${m ? motif(m) : ''}${right}</header>`;
let toastT;
export function toast(msg, undo) {
  const t = document.getElementById('toast');
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) t.querySelector('button').onclick = () => { undo(); t.classList.remove('on'); };
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), undo ? 6000 : 3200);
}
// Opens a form in a dialog. onSave gets the form data; return a string to show an error and stay open.
export function sheet(title, body, onSave, { save = 'Save', extra = '' } = {}) {
  const d = document.getElementById('dlg');
  d.innerHTML = `<form><div class="row sp"><h2>${title}</h2><button type="button" class="ib" data-x aria-label="Close">${icon('close')}</button></div>${body}<p class="err" role="alert" style="color:var(--red)" hidden></p><div class="row wrap">${onSave ? `<button class="btn">${save}</button>` : ''}${extra}</div></form>`;
  const f = d.querySelector('form');
  d.querySelector('[data-x]').onclick = () => d.close();
  d.onclick = e => { if (e.target === d && !onSave) d.close(); };
  f.onsubmit = e => {
    e.preventDefault(); if (!onSave) return;
    const err = onSave(Object.fromEntries(new FormData(f)), f);
    if (typeof err === 'string') { const p = f.querySelector('.err'); p.textContent = err; p.hidden = false; } else d.close();
  };
  if (!d.open) d.showModal();
  return d;
}
export const closeSheet = () => document.getElementById('dlg').close();
export const ask = (title, text, yes, fn) => sheet(title, `<p>${text}</p>`, fn, { save: yes });
export function download(name, text, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// Small Markdown renderer for course pages. Everything is escaped first; only the marks below become HTML.
export function md(src) {
  const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const toc = []; let out = '', list = '', tab = null;
  const close = () => { if (list) { out += `</${list}>`; list = ''; } if (tab) { out += `<div class="scroll"><table><thead><tr>${tab[0].map(c => `<th>${inl(c)}</th>`).join('')}</tr></thead><tbody>${tab.slice(1).map(r => `<tr>${r.map(c => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; tab = null; } };
  const lines = src.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i].trim(); let m;
    if (!l) { close(); continue; }
    if (l.startsWith('|')) { if (list) close(); const cells = l.replace(/^\||\|$/g, '').split('|').map(c => c.trim()); if (cells.every(c => /^:?-+:?$/.test(c))) continue; (tab ??= []).push(cells); continue; }
    if ((m = l.match(/^(#{2,3}) (.+)/))) { close(); if (m[1].length === 2) { toc.push(m[2]); out += `<h2 id="s${toc.length}">${inl(m[2])}</h2>`; } else out += `<h3>${inl(m[2])}</h3>`; continue; }
    if ((m = l.match(/^\? (.+)/))) { close(); let a = ''; while (lines[i + 1]?.trim().startsWith('! ')) a += `<p>${inl(lines[++i].trim().slice(2))}</p>`; out += `<details><summary>${inl(m[1])}</summary>${a}</details>`; continue; }
    if ((m = l.match(/^(-|\d+\.) (.+)/))) { const k = m[1] === '-' ? 'ul' : 'ol'; if (list !== k) { close(); out += `<${k}>`; list = k; } out += `<li>${inl(m[2])}</li>`; continue; }
    close(); out += `<p>${inl(l)}</p>`;
  }
  close(); return { html: out, toc };
}

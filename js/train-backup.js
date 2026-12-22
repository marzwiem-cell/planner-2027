// A quiet weekly reminder to keep a copy somewhere other than this phone.
import * as U from './util.js';
import { S, save, hasData } from './store.js';
import { A, on } from './ui.js';
import { icon } from './icons.js';
import { L } from './lib-db.js';
const used = () => Object.keys(S.days).some(hasData) || S.tasks.some(t => t.status === 'done') || S.events.length > 0;
export const canSend = () => { try { return !!navigator.canShare?.({ files: [new File(['{}'], 'planner-backup.txt', { type: 'text/plain' })] }); } catch { return false; } };
export function backupDue(d) { const t = S.train; return !!t.every && used() && !(t.snooze > d) && (!S.lastBackup || U.diff(S.lastBackup, d) >= t.every); }
export const backupNote = (d, extra = '') => backupDue(d) ? `<div class="note bk"><p>${icon('leaf')} <b>${S.lastBackup ? `Your last backup was ${U.diff(S.lastBackup, d)} days ago.` : 'You have no backup yet.'}</b> Everything you record lives only on this phone, so keep a copy somewhere else too.${extra}</p><span class="row wrap">${canSend() ? `<button class="btn s" ${A('backup-send')}>Send me a copy</button><button class="btn o s" ${A('backup')}>Save on this phone</button>` : `<button class="btn s" ${A('backup')}>Save a backup</button>`}<button class="lk" ${A('backup-later')}>Tomorrow</button></span></div>` : '';
export const backupChoice = () => `<div><p class="soft sm" style="margin-bottom:8px">Remind me on Home</p><div class="chips" role="group" aria-label="Backup reminder">${[[7, 'Every week'], [14, 'Every two weeks'], [0, 'Never']].map(([n, l]) => `<button class="chip" aria-pressed="${S.train.every === n}" ${A('backup-every', n)}>${l}</button>`).join('')}</div></div>`;
on('backup-later', () => { S.train.snooze = U.addDays(U.today(), 1); save(); });
on('backup-every', n => { S.train.every = +n; S.train.snooze = ''; save(); });
// Covers and uploaded files are too heavy for this backup; the library saves them on its own.
export const libraryFiles = () => L.books.some(b => b.files?.length) ? ' Your PDF and EPUB files are not inside it: <a href="#library-options">save them from the library</a>.' : '';

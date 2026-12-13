'use strict';
// Общее для всех страниц портфолио: экранирование, тема, увеличение скриншотов.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// *слово* в заголовке выделяется акцентным цветом
const emph = (s) => esc(s).replace(/\*(.+?)\*/g, '<em>$1</em>');

(() => {
  const T = ['auto', 'dark', 'light'], TL = { auto: 'как в системе', light: 'светлая', dark: 'тёмная' };
  let ti = 0;
  try { ti = Math.max(0, T.indexOf(localStorage.getItem('pf-theme') || 'auto')); } catch {}
  const btn = document.getElementById('theme');
  const apply = () => {
    const t = T[ti];
    if (t === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = t;
    if (btn) {
      const next = TL[T[(ti+1)%3]];
      btn.title = 'Тема — ' + TL[t] + '. Переключить — ' + next;
      btn.setAttribute('aria-label',btn.title);
      const icons={
        auto:'<circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/>',
        light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>',
        dark:'<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>'
      };
      btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[t]+'</svg>';
    }
    try { localStorage.setItem('pf-theme', t); } catch {}
  };
  apply();
  if (btn) btn.onclick = () => { ti = (ti + 1) % 3; apply(); };

  const dlg = document.getElementById('zoom'), zi = document.getElementById('zoom-img');
  if (!dlg) return;
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.shot'); if (!b) return;
    zi.src = b.dataset.full; zi.alt = b.querySelector('img')?.alt || '';
    if (dlg.showModal) dlg.showModal();
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
})();

// Only animate content entering the viewport. No hidden content when JS is unavailable.
function reveal(selector) {
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer=new IntersectionObserver(entries=>{
    entries.filter(e=>e.isIntersecting).forEach(({target},index)=>{
      observer.unobserve(target);
      target.animate([{opacity:0,translate:'0 26px'},{opacity:1,translate:'0 0'}],{
        duration:620, delay:Math.min(index,3)*70,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'
      });
    });
  });
  document.querySelectorAll(selector).forEach(el=>observer.observe(el));
}

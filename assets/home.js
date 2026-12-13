'use strict';
const byId = id => document.getElementById(id);
const arrow = '<svg aria-hidden="true"><use href="#out"/></svg>';
const menu=byId('menu');
function openMenu(open) {
  menu.setAttribute('aria-expanded',open);
  byId('nav').classList.toggle('open',open);
}
document.addEventListener('click',e=>openMenu(menu.contains(e.target) && menu.getAttribute('aria-expanded')==='false'));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && byId('nav').classList.contains('open')) {openMenu(false);menu.focus()}
});

async function json(path) {
  const response=await fetch(path);
  if(!response.ok) throw Error(path);
  return response.json();
}
const chips=items=>items.map(x=>`<span class="chip">${esc(x)}</span>`).join('');
const timeline=items=>items.map(x=>`<li><time>${esc(x.period)}</time><div><b>${esc(x.title)}</b><span>${esc(x.place)}</span>${x.text?`<p>${esc(x.text)}</p>`:''}</div></li>`).join('');

async function profile() {
  const me=await json('profile.json');
  byId('brand').textContent=me.nickname || me.name;
  byId('name').innerHTML=me.name.split(' ').map((word,i,words)=>`<span>${esc(word)}${i===words.length-1?'<i>.</i>':''}</span>`).join(' ');
  byId('available').textContent=me.available;
  byId('summary').innerHTML=emph(me.intro || me.headline);
  document.title=me.name+' — '+me.role;
  const github=me.contacts.find(c=>c.label==='GitHub');
  if (github?.url) byId('github').href=github.url;
  else byId('github').remove();
  byId('about').innerHTML=me.about.map(p=>`<p>${esc(p)}</p>`).join('');
  byId('exp').innerHTML=timeline(me.experience||[]);
  byId('edu').innerHTML=timeline(me.education||[]);
  byId('skills').innerHTML=chips([...(me.languages||[]), ...me.stack,...(me.soft||[])]);
  byId('svc').innerHTML=me.services.map((s,i)=>`<article><span>${String(i+1).padStart(2,'0')}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></article>`).join('');
  const socials=me.socials||[];
  byId('social-list').innerHTML=socials.map(s=>`<a class="social" data-network="${esc(s.id)}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">
    <span class="social-icon"><svg aria-hidden="true"><use href="#${esc(s.id)}"/></svg></span>
    <span class="social-text"><b>${esc(s.label)}</b><span>${esc(s.value)}</span></span>
    ${arrow}
  </a>`).join('');
  const contacts=[...socials.filter(s=>s.id==='telegram'),...me.contacts];
  byId('contact-list').innerHTML=contacts.map((c,i)=>`<div>
    <a ${c.url?`href="${esc(c.url)}" target="_blank" rel="noopener"`:''}><b>${esc(c.label)} ${c.url?arrow:''}</b><span>${esc(c.value)}</span></a>
    <button class="icon" aria-label="Копировать ${esc(c.label)}" data-index="${i}"><svg><use href="#copy"/></svg></button>
    <small role="status"></small></div>`).join('');
  byId('contact-list').addEventListener('click', async e=>{
    const button=e.target.closest('button');
    if(!button) return;
    const label=button.nextElementSibling;
    const select=()=>{
      const selection=getSelection();
      selection.selectAllChildren(button.previousElementSibling.lastElementChild);
    };
    try {
      if(navigator.clipboard) await navigator.clipboard.writeText(contacts[button.dataset.index].value);
      else {
        select();
        if(!document.execCommand('copy')) throw Error();
        getSelection().removeAllRanges();
      }
      label.textContent='Скопировано';
    } catch {select();label.textContent='Выделено'}
    clearTimeout(label.timer);
    label.timer=setTimeout(()=>label.textContent='',1800);
  });
  byId('foot').textContent='© '+new Date().getFullYear()+' '+me.name+' · '+me.location;
}

const list=byId('project-list');
const views=document.querySelectorAll('.views button');
const statuses={idea:'Идея', in_progress:'В работе', testing:'Тестирование', deployed:'Запущен', done:'Готов', paused:'На паузе'};
function project(p) {
  const url='projects/'+encodeURIComponent(p.slug)+'/';
  return `<a class="proj" data-slug="${esc(p.slug)}" href="project.html?p=${encodeURIComponent(p.slug)}">
    <div class="cover">
      <img class="desktop" loading="lazy" src="${url+esc(p.cover)}" alt="">
      ${p.hero?.phone?`<img class="mobile" loading="lazy" src="${url+esc(p.hero.phone)}" alt="">`:''}
    </div>
    <div class="project-copy">
      <h3>${esc(p.title)}</h3><p>${esc(p.subtitle)}</p>
      <div class="tags">${p.status?`<span>${esc(statuses[p.status]||p.status)}</span>`:''}${chips(p.tags||[])}</div>
    </div>
    <span class="go">${arrow}</span>
  </a>`;
}
async function projects() {
  const {projects}=await json('projects/index.json');
  const data=await Promise.all(projects.map(slug=>json('projects/'+encodeURIComponent(slug)+'/project.json').catch(()=>null)));
  const loaded=data.filter(Boolean);
  const categories=['Все','Веб-сервисы','Приложения','Инструменты','Обучение'];
  const filters=byId('filters');
  filters.innerHTML=categories.map(label=>`<button type="button" aria-pressed="false">${esc(label)}</button>`).join('');
  function show(category) {
    const visible=loaded.filter(item=>category==='Все'||item.category===category);
    for(const button of filters.children) button.setAttribute('aria-pressed',button.textContent===category);
    byId('count').textContent=String(visible.length).padStart(2,'0');
    list.innerHTML=visible.map(project).join('');
    reveal('.proj');
  }
  show('Все');
  filters.addEventListener('click',e=>{
    if(e.target.matches('button[aria-pressed=false]')) show(e.target.textContent);
  });
  if (loaded.length!==data.length) list.insertAdjacentHTML('beforeend','<p>Часть проектов не загрузилась. <a href="./">Обновить</a></p>');
  if(!data.length)list.textContent='Проекты скоро появятся.';
}
views.forEach((button,index)=>button.onclick=()=>{
  const change=()=>{
    list.classList.toggle('rows',index===1);
    views.forEach(b=>b.setAttribute('aria-pressed',b===button));
  };
  change();
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    list.animate([{opacity:.45,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'cubic-bezier(.16,1,.3,1)'});
  }
});

// Restore deep links after the project grid and local fonts have settled.
const initialHash=location.hash;
if(initialHash) document.documentElement.style.scrollBehavior='auto';
Promise.all([
  profile().catch(()=>byId('contact-list').innerHTML='<a href="https://github.com/0oda0">GitHub ↗</a>'),
  projects().catch(()=>list.textContent='Не удалось загрузить проекты. Обновите страницу.')
]).then(()=>{
  reveal('.social, .cv>div, #svc article, #about p');
  if(initialHash) document.fonts.ready.then(()=>{
    if(location.hash===initialHash) byId(initialHash.slice(1))?.scrollIntoView({behavior:'instant'});
    document.documentElement.style.removeProperty('scroll-behavior');
  });
});
const bear=byId('bear');
if (window.WebGL2RenderingContext && bear.getContext('webgl2',{alpha:true,antialias:true})) {
  import('./mishka.js').catch(()=>bear.remove());
} else bear.remove();

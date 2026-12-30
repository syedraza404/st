/* Shareable navigation for the Theory Laboratory; no server rewrites required. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const slug=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'entry';
const seg=s=>encodeURIComponent(String(s));
const baseTitle=document.title;
const tabs=new Map([...document.querySelectorAll('.tab')].map(b=>[b.dataset.tab,b.textContent.trim()]));
const catalogue=[...T,...(window.theoryThinkerCatalogue?.entries||[])];
const traditions=window.theoryTraditionRoutes;
const map=window.theoryMapRoutes;
function indexEntries(items,key,label,qualifier){
 const bySlug=new Map(),byKey=new Map();
 for(const item of items){
  let s=slug(label(item)),root=s;
  if(bySlug.has(s))s=root+'--'+slug(qualifier(item));
  let n=2;while(bySlug.has(s))s=root+'--'+slug(qualifier(item))+'-'+n++;
  bySlug.set(s,item);byKey.set(String(key(item)),s);
 }
 return {bySlug,byKey};
}
const people=indexEntries(catalogue,t=>t.id,t=>t.name,t=>t.name+'-'+t.id);
const schools=indexEntries(traditions.items,i=>i.key,i=>i.name,i=>i.familyId||i.key);
const historyNames=indexEntries(histories.map((h,i)=>({h,i})),x=>x.i,x=>x.h[1],x=>x.h[0]);
const personSlug=id=>people.byKey.get(String(id));
const schoolSlug=id=>schools.byKey.get(String(id));
const activeTab=()=>document.querySelector('.tab[aria-selected="true"]')?.dataset.tab||'overview';
const hashFor=parts=>parts.length?'#/'+parts.map(seg).join('/'):'';
const personTitle=s=>people.bySlug.get(s)?.name||'';
const schoolTitle=s=>schools.bySlug.get(s)?.name||'';
let applying=false,lastHash=null;
function describe(parts){
 const [tab,a,b,c]=parts;
 if(tab==='thinkers'&&a)return personTitle(a);
 if(tab==='traditions'){
  if(a==='constellations')return [schoolTitle(b),'Constellations'].filter(Boolean).join(' · ');
  if(a==='compare')return [schoolTitle(b),schoolTitle(c)].filter(Boolean).join(' vs ');
  if(a==='circles')return 'Intellectual circles';
  if(a)return schoolTitle(a);
 }
 if(tab==='histories'&&a)return historyNames.bySlug.get(a)?.h[1];
 if(tab==='compare'&&a)return [personTitle(a),personTitle(b)].filter(Boolean).join(' vs ');
 if(tab==='cases'&&a)return cases.find(x=>slug(x.title)===a)?.title;
 if(tab==='concepts'&&a)return a;
 if(tab==='readings'&&a)return sourceTitles[a]||tabs.get(tab);
 if(tab==='map'&&a)return a==='connections'?personTitle(b)||'Thinker trajectories':a==='place'?b?.split(',').map(id=>theoryGeography.places[id]?.name||id).join(' · '):'Intellectual geography';
 return tabs.get(tab)||'';
}
function title(parts){const label=describe(parts);document.title=label&&parts[0]!=='overview'?label+' | Sociological Theory | Syed Raza':baseTitle}
function current(){
 const tab=activeTab(),s=traditions.state;
 switch(tab){
  case 'overview':return [];
  case 'thinkers':{const p=personSlug(selected);return p?[tab,p]:[tab]}
  case 'traditions':
   if(s.mode==='network')return [tab,'constellations',schoolSlug(s.networkFamily)].filter(Boolean);
   if(s.mode==='compare')return [tab,'compare',schoolSlug(s.left),schoolSlug(s.right)].filter(Boolean);
   if(s.mode==='circles')return [tab,'circles'];
   return [tab,schoolSlug(s.selected)].filter(Boolean);
  case 'compare':return [tab,personSlug($('left').value),personSlug($('right').value)].filter(Boolean);
  case 'cases':return [tab,slug(cases[ci].title)];
  case 'concepts':return [tab,$('concept-search').value.trim()].filter(Boolean);
  case 'map':{
   const m=map.getState();
   if(m.mode==='connections'){const t=catalogue.find(t=>t.name===m.tracedName);return [tab,'connections',t&&personSlug(t.id)].filter(Boolean)}
   if(m.selection.length)return [tab,'place',m.selection.join(','),m.mode];
   if(m.region)return [tab,'region',m.region,m.mode];
   return m.mode==='all'?[tab]:[tab,m.mode];
  }
  default:return [tab];
 }
}
function setRoute(parts,replace=false){
 if(applying)return;
 const h=hashFor(parts);
 if(location.hash!==h)history[replace?'replaceState':'pushState'](null,'',location.pathname+location.search+h);
 lastHash=h;title(parts);
}
function copy(parts,b){
 const url=new URL(location.href);url.hash=hashFor(parts);
 const done=()=>{const old=b.textContent;b.textContent='Copied!';setTimeout(()=>{if(b.isConnected)b.textContent=old},1200)};
 if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url.href).then(done,()=>window.prompt('Copy this link:',url.href));
 else window.prompt('Copy this link:',url.href);
}
function copyButton(parts){
 const b=document.createElement('button');b.type='button';b.className='secondary deep-link-copy';b.textContent='Copy link';b.setAttribute('aria-label','Copy link to '+(describe(parts)||'this page'));b.dataset.deepLink=JSON.stringify(parts);return b;
}
function attach(host,parts,prepend=false){
 if(!host||host.querySelector(':scope > .deep-link-copy'))return;
 const b=copyButton(parts);if(prepend)host.prepend(b);else host.append(b);
}
function decorate(){
 const tab=activeTab();
 if(tab==='thinkers'&&personSlug(selected))attach($('profile').querySelector('.profile-head')||$('profile').querySelector('h2')?.parentElement||$('profile'),current());
 if(tab==='traditions'&&traditions.state.mode==='directory'&&traditions.state.selected)attach($('tr-detail').querySelector('.tr-profile-head'),current());
 if(tab==='histories')histories.forEach((h,i)=>attach($('history-'+i),['histories',historyNames.byKey.get(String(i))]));
 if(tab==='readings')Array.from($('reading-grid').children).forEach((section,i)=>{
  const k=['c','t','z','s','u','g'][i];
  section.querySelectorAll('.chapter').forEach((chapter,j)=>attach(chapter,['readings',k,slug(chapterGuides[k][j][0])]));
 });
 if(['compare','cases','map','concepts'].includes(tab)||(tab==='traditions'&&traditions.state.mode!=='directory')){
  const h=$(tab).querySelector('.section-head')||$(tab);
  const existing=h.querySelector(':scope > .deep-link-copy');if(existing){existing.dataset.deepLink=JSON.stringify(current());existing.setAttribute('aria-label','Copy current '+tabs.get(tab)+' link')}else attach(h,current());
 }
}
function navigate(parts,scroll=true){
 const [tab,a,b,c]=parts;
 const target=tabs.has(tab)?tab:'overview';
 applying=true;
 try{
  if(target==='thinkers'&&a&&people.bySlug.has(a)){
   const t=people.bySlug.get(a);if(t.context)showContextThinker(t.name);else showPerson(t.id);
  }else if(target==='traditions'){
   if(a==='constellations'){
    openTab(target,scroll);const f=schools.bySlug.get(b);
    traditions.openMode('network',f?{networkFamily:f.familyId||f.key}:{});
   }else if(a==='compare'){
    openTab(target,scroll);const l=schools.bySlug.get(b),r=schools.bySlug.get(c);
    traditions.openMode('compare',{...(l?{left:l.key}:{}),...(r?{right:r.key}:{})});
   }else if(a==='circles'){openTab(target,scroll);traditions.openMode('circles')}
   else if(schools.bySlug.has(a))traditions.openEntry(schools.bySlug.get(a).key,scroll);
   else {openTab(target,scroll);traditions.openMode('directory')}
  }else if(target==='histories'&&historyNames.bySlug.has(a)){
   openTab(target,false);$('history-'+historyNames.bySlug.get(a).i).scrollIntoView({block:'start',behavior:'instant'});
  }else if(target==='compare'&&people.bySlug.has(a)&&people.bySlug.has(b)){
   const l=people.bySlug.get(a),r=people.bySlug.get(b);
   if(!l.context&&!r.context){$('left').value=l.id;$('right').value=r.id;renderCompare()}openTab(target,scroll);
  }else if(target==='cases'&&a){
   const i=cases.findIndex(x=>slug(x.title)===a);if(i>=0){ci=i;renderCase()}openTab(target,scroll);
  }else if(target==='concepts'){
   $('concept-search').value=a||'';renderConcepts();openTab(target,scroll);
  }else if(target==='readings'&&a){
   openTab(target,false);const k=['c','t','z','s','u','g'].indexOf(a),section=$('reading-grid').children[k];
   if(section){const i=chapterGuides[a].findIndex(x=>slug(x[0])===b);(section.querySelectorAll('.chapter')[i]||section).scrollIntoView({block:'start',behavior:'instant'})}
  }else if(target==='map'){
   openTab(target,scroll);
   const modes=['all','formation','work','connections'];
   if(a==='connections')map.restore({mode:'connections',name:personTitle(b)});
   else if(a==='place')map.restore({mode:modes.includes(c)?c:'all',ids:(b||'').split(',').filter(Boolean)});
   else if(a==='region')map.restore({mode:modes.includes(c)?c:'all',region:b||''});
   else map.restore({mode:modes.includes(a)?a:'all'});
  }else openTab(target,scroll);
  title(parts);decorate();
 }finally{applying=false}
}
function readRoute(){
 if(lastHash===location.hash)return;
 lastHash=location.hash;
 if(!location.hash){navigate([],false);window.scrollTo(0,0);return}
 if(!location.hash.startsWith('#/'))return;
 let parts;try{parts=location.hash.slice(2).split('/').filter(Boolean).map(decodeURIComponent)}catch{return}
 navigate(parts);
}
function onInteraction(ev){
 if(applying||!(ev.target instanceof Element))return;
 const copyControl=ev.target.closest('[data-deep-link]');
 if(copyControl){if(ev.type!=='click')return;const parts=JSON.parse(copyControl.dataset.deepLink);setRoute(parts);copy(parts,copyControl);return}
 const historyCard=ev.target.closest('[data-history]');
 if(historyCard&&ev.type==='click'){setRoute(['histories',historyNames.byKey.get(historyCard.dataset.history)]);decorate();return}
 const tab=activeTab();
 const relevant=ev.target.closest('.tab,[data-open],[data-start],[data-theme],[data-person],[data-id],[data-case],[data-tr-open],[data-tr-mode],[data-tr-person],[data-tr-scholar],[data-tr-network],[data-tr-compare],[data-tr-debate],[data-geo-mode],[data-geo-ids],[data-geo-place],[data-geo-region],[data-geo-person],[data-geo-clear],[data-geo-back],#addcompare,#swap,#tr-swap,#geo-clear,#left,#right,#tr-left,#tr-right,#tr-network-family,#geo-person,#geo-region,#concept-search,#query,#era,#theme,#thinker-tradition,#tr-query,#tr-type,#tr-region,#tr-period,#tr-theme,#tr-clear');
 if(!relevant)return;
 if(ev.type==='keydown'&&!['Enter',' ','ArrowLeft','ArrowRight','Home','End'].includes(ev.key))return;
 if(ev.type==='click'&&['INPUT','SELECT'].includes(relevant.tagName))return;
 if(ev.type==='input'&&!['INPUT','TEXTAREA'].includes(relevant.tagName))return;
 if(ev.type==='change'&&relevant.tagName==='INPUT'&&relevant.type==='search')return;
 setRoute(current(),ev.type==='input');decorate();
}
const style=document.createElement('style');style.textContent='.deep-link-copy{font-size:12px;margin:8px 0 0;white-space:nowrap}.profile-head>.deep-link-copy{align-self:start;margin-left:auto}.tr-profile-head>.deep-link-copy{margin-top:12px}.section-head>.deep-link-copy{align-self:start}.history-card,.chapter{scroll-margin-top:75px}@media(max-width:640px){.profile-head>.deep-link-copy{margin:8px 0 0;justify-self:start}.section-head>.deep-link-copy{align-self:flex-start}}';document.head.append(style);
document.addEventListener('click',onInteraction);
document.addEventListener('change',onInteraction);
document.addEventListener('input',onInteraction);
document.addEventListener('keydown',onInteraction);
window.addEventListener('popstate',readRoute);window.addEventListener('hashchange',readRoute);
readRoute();
})();
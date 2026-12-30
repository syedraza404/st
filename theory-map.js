/* Interactive map integrated with the existing T, histories, and showPerson. */
(function(){
'use strict';
const D=theoryGeography, canvas=$('geo-canvas'), detail=$('geo-detail'), region=$('geo-region'), cohort=$('geo-cohort'), theme=$('geo-theme'), history=$('geo-history'), query=$('geo-search'), picker=$('geo-person'), markerLayer=$('geo-markers'), lineLayer=$('geo-lines');
const colors={formation:'#a85d32',work:'#1d534b',both:'#586a84'};
const regions=[...new Set(Object.values(D.places).map(p=>p.region))].sort();
const world={x:0,y:0,w:1000,h:500};
let mode='all',view={...world},selection=[],records=[],visible=[],locations=[],tracedName='W. E. B. Du Bois',initialized=false,drag=null,moved=false;
const notes={
 all:'Selected locations connected with the thinkers in this resource. A thinker may be associated with more than one place.',
 formation:'Early intellectual settings: selected upbringing, education and formative encounters. These are not necessarily birthplaces.',
 work:'Sites of teaching, publishing, activism, fieldwork and institutional engagement. These places are not exclusive affiliations.',
 connections:'Trace a thinker across associated settings. Dashed lines connect formative and working places; they do not represent exact travel paths.'
};
const opt=(value,label)=>'<option value="'+esc(value)+'">'+esc(label)+'</option>';
region.innerHTML+=regions.map(r=>opt(r,r)).join('');
theme.innerHTML+=[...new Set(T.map(t=>t.theme))].sort().map(p=>opt(p,p)).join('');
history.innerHTML+=histories.map((h,i)=>opt(i,h[1])).join('');
function project(p){return {x:(p.lon+180)/360*1000,y:(85-p.lat)/150*500}}
function cohortOf(t){let m=t.dates.match(/\d+/);if(!m)return 'unknown';let y=+m[0];if(t.dates.includes('BCE'))y=-y;return y<1500?'ancient':y<1800?'early':y<1850?'nineteenth':y<1900?'late':y<1950?'twentieth':'recent'}
function assoc(t,m=mode){const a=D.people[t.name]||{formation:[],work:[]};if(m==='formation')return a.formation;if(m==='work')return a.work;return [...new Set([...a.formation,...a.work])]}
function role(t,id){const a=D.people[t.name];return a.formation.includes(id)&&a.work.includes(id)?'both':a.formation.includes(id)?'formation':'work'}
function roleLabel(t,id){return ({formation:'Formation',work:'Work / inquiry',both:'Formation & work'})[role(t,id)]}
function inScope(t){const ids=assoc(t),qs=query.value.toLowerCase().trim().split(/\s+/).filter(Boolean),hay=[t.name,t.theme,t.dates,...t.concepts,...assoc(t,'all').flatMap(id=>[D.places[id].name,D.places[id].region])].join(' ').toLowerCase();return ids.length&&(!region.value||ids.some(id=>D.places[id].region===region.value))&&(!theme.value||t.theme===theme.value)&&(!cohort.value||cohortOf(t)===cohort.value)&&(!history.value||histories[+history.value][4].includes(t.name))&&qs.every(q=>hay.includes(q))}
function selectedPlaces(t){const ids=assoc(t);return mode==='connections'||!region.value?ids:ids.filter(id=>D.places[id].region===region.value)}
function makeLocations(ts){const groups=new Map();ts.forEach(t=>selectedPlaces(t).forEach(id=>{if(!groups.has(id))groups.set(id,{id,...D.places[id],...project(D.places[id]),thinkers:[]});groups.get(id).thinkers.push(t)}));return [...groups.values()].sort((a,b)=>b.thinkers.length-a.thinkers.length||a.name.localeCompare(b.name))}
function filteredRecords(){return T.filter(inScope)}
function setView(v){const w=Math.max(62.5,Math.min(1000,v.w)),h=w/2;view={x:Math.max(0,Math.min(1000-w,v.x)),y:Math.max(0,Math.min(500-h,v.y)),w,h};drawMap()}
function fit(ids,atLeast=105){if(!ids.length){setView(world);return}const ps=ids.map(id=>project(D.places[id]));const minX=Math.min(...ps.map(p=>p.x)),maxX=Math.max(...ps.map(p=>p.x)),minY=Math.min(...ps.map(p=>p.y)),maxY=Math.max(...ps.map(p=>p.y));const w=Math.min(1000,Math.max(atLeast,(maxX-minX)*1.3+35,(maxY-minY)*2.6+70));setView({x:(minX+maxX)/2-w/2,y:(minY+maxY)/2-w/4,w})}
function zoom(factor,x=view.x+view.w/2,y=view.y+view.h/2){const w=Math.max(62.5,Math.min(1000,view.w*factor));setView({x:x-(x-view.x)*w/view.w,y:y-(y-view.y)*w/view.w,w})}
function regionView(){if(region.value&&mode!=='connections')fit(locations.map(p=>p.id),140);else if(mode==='connections'&&visible.length)fit(locations.map(p=>p.id),320);else setView(world)}
function setMode(next){mode=next;selection=[];document.querySelectorAll('[data-geo-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.geoMode===mode)));$('geo-mode-note').textContent=notes[mode];$('geo-person-picker').hidden=mode!=='connections';refresh(true)}
function refresh(refit=false){records=filteredRecords();if(mode==='connections'){const choices=records.filter(t=>assoc(t,'all').length>1);picker.innerHTML=choices.length?choices.map(t=>opt(t.name,t.name)).join(''):opt('','No multi-location thinkers match');if(!choices.some(t=>t.name===tracedName))tracedName=choices[0]?.name||'';picker.value=tracedName;picker.disabled=!choices.length;visible=choices.filter(t=>t.name===tracedName)}else visible=records;
locations=makeLocations(visible);selection=selection.filter(id=>locations.some(p=>p.id===id));
$('geo-count').textContent=mode==='connections'?(visible.length?visible[0].name+' · '+locations.length+' selected locations · '+records.length+' matching thinkers': 'No multi-location trajectory matches these filters.'):visible.length+' of '+T.length+' thinkers · '+locations.length+' mapped locations';
if(refit)regionView();else drawMap();drawDetail();drawLegend()}
function drawBase(){let grids='';for(let l=-150;l<=150;l+=30){const x=project({lat:0,lon:l}).x;grids+='<path class="geo-grid" d="M'+x+' 0V500"/>'}for(let a=-60;a<=60;a+=30){const y=project({lat:a,lon:0}).y;grids+='<path class="geo-grid" d="M0 '+y+'H1000"/>'}$('geo-base').innerHTML='<path class="geo-land" fill-rule="evenodd" d="'+D.land+'"/>'+grids}
function getScale(){const rect=canvas.getBoundingClientRect();return Math.max(.15,Math.min((rect.width||680)/view.w,(rect.height||380)/view.h))}
function clusters(scale){const limit=29/scale,bins=[];for(const p of locations){if(p.x<view.x-25/scale||p.x>view.x+view.w+25/scale||p.y<view.y-25/scale||p.y>view.y+view.h+25/scale)continue;let best=bins.find(c=>Math.hypot(p.x-c.x,p.y-c.y)<limit);if(best){best.ps.push(p);best.x=best.ps.reduce((s,v)=>s+v.x,0)/best.ps.length;best.y=best.ps.reduce((s,v)=>s+v.y,0)/best.ps.length}else bins.push({x:p.x,y:p.y,ps:[p]})}
return bins.sort((a,b)=>a.ps.length-b.ps.length)}
function markerType(c){if(mode==='formation'||mode==='work')return mode;const rs=new Set(c.ps.flatMap(p=>p.thinkers.map(t=>role(t,p.id))));return rs.size===1?[...rs][0]:'both'}
function drawMap(){canvas.setAttribute('viewBox',[view.x,view.y,view.w,view.h].join(' '));const scale=getScale();$('geo-extent').textContent=view.w>=999?'World view':Math.round(1000/view.w*10)/10+'× zoom';
let lines='';if(mode==='connections'&&visible.length){let t=visible[0],a=D.people[t.name];let pairs=[];if(a.formation.length&&a.work.length){const start=a.formation[0];pairs=a.work.filter(id=>id!==start).map(id=>[start,id]);a.formation.slice(1).filter(id=>id!==start&&!a.work.includes(id)).forEach(id=>pairs.push([start,id]))}else{const ids=assoc(t,'all');pairs=ids.slice(1).map(id=>[ids[0],id])}lines=pairs.map(([a,b])=>{const p=project(D.places[a]),q=project(D.places[b]);return '<path class="geo-route" d="M'+p.x+','+p.y+'L'+q.x+','+q.y+'"/>'}).join('')}lineLayer.innerHTML=lines;
markerLayer.innerHTML=clusters(scale).map(c=>{const ids=c.ps.map(p=>p.id),n=new Set(c.ps.flatMap(p=>p.thinkers.map(t=>t.id))).size,active=ids.some(id=>selection.includes(id)),kind=markerType(c),label=c.ps.length===1?c.ps[0].name:c.ps.length+' nearby places',r=(n===1?8.5:Math.min(19,10+Math.sqrt(n)*1.4))/scale,showLabel=c.ps.length===1&&view.w<240&&locations.length<30,short=label.split(',')[0];return '<g class="geo-marker" role="button" tabindex="0" aria-pressed="'+active+'" data-geo-ids="'+ids.join(',')+'" aria-label="'+esc(label+': '+n+(n===1?' thinker':' thinkers'))+'" transform="translate('+c.x+' '+c.y+')"><title>'+esc(label+' · '+n+' thinker'+(n===1?'':'s'))+'</title><circle class="geo-dot" r="'+r+'" fill="'+colors[kind]+'"/><text class="geo-number" font-size="'+(n>99?9:11)/scale+'">'+n+'</text>'+(showLabel?'<text class="geo-label" x="'+(r+3/scale)+'" y="'+(3/scale)+'" font-size="'+(10/scale)+'">'+esc(short)+'</text>':'')+'</g>'}).join('')}
function key(color,label){return '<span class="geo-key"><i class="geo-dot-key" style="background:'+color+'"></i>'+label+'</span>'}
function drawLegend(){$('geo-legend').innerHTML=mode==='formation'?key(colors.formation,'Selected formative setting'):mode==='work'?key(colors.work,'Work / inquiry'):key(colors.formation,'Formation')+key(colors.work,'Work / inquiry')+key(colors.both,'Both or mixed cluster')+(mode==='connections'?'<span class="geo-key"><i class="geo-keyline"></i>Selected spatial link</span>':'')}
function profileLink(t,label){return '<button type="button" class="geo-link" data-geo-person="'+t.id+'"><strong>'+esc(t.name)+'</strong><span>'+esc(label||'Open profile')+' →</span></button>'}
function cityBlock(p){return '<section class="geo-city"><div class="geo-city-head"><h4>'+esc(p.name)+'</h4><small>'+p.thinkers.length+' thinker'+(p.thinkers.length===1?'':'s')+'</small></div><div class="meta">'+esc(p.region)+'</div><div style="display:grid;gap:5px">'+p.thinkers.map(t=>profileLink(t,roleLabel(t,p.id))).join('')+'</div></section>'}
function drawDetail(){if(!locations.length){detail.innerHTML='<h3>'+(mode==='connections'&&records.length?'No multi-location trajectory':'No mapped locations')+'</h3><p class="meta">Try clearing a filter, changing the view or looking for a different thinker.</p><button type="button" class="secondary" data-geo-clear>Clear filters</button>';return}
if(selection.length){let ps=locations.filter(p=>selection.includes(p.id));detail.innerHTML='<div class="kicker">'+(ps.length===1?'Selected location':'Selected cluster')+'</div><h3>'+esc(ps.length===1?ps[0].name:ps.length+' nearby locations')+'</h3><div class="meta">'+new Set(ps.flatMap(p=>p.thinkers.map(t=>t.id))).size+' distinct thinkers</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px"><button class="secondary" type="button" data-geo-fit>Zoom to selection</button><button class="secondary" type="button" data-geo-back>Show overview</button></div><div class="geo-list">'+ps.map(cityBlock).join('')+'</div>';return}
if(mode==='connections'&&visible.length){let t=visible[0],a=D.people[t.name],early=a.formation.map(id=>D.places[id].name),work=a.work.map(id=>D.places[id].name);detail.innerHTML='<div class="kicker">Spatial trajectory</div><h3>'+esc(t.name)+'</h3><div class="meta">'+esc(t.dates+' · '+t.theme)+'</div><p>'+esc(t.claim)+'</p><h4>Formative settings</h4><p class="meta">'+esc(early.join(' · ')||'Not mapped')+'</p><h4>Work &amp; inquiry</h4><p class="meta">'+esc(work.join(' · ')||'Not mapped')+'</p>'+profileLink(t)+'<details class="geo-data-note"><summary>Biographical and historical context</summary><p>'+esc(ecology[t.name][1])+'</p><p>'+esc(ecology[t.name][0])+'</p></details><h4>Explore related locations</h4><div class="geo-list">'+locations.map(p=>'<button type="button" class="geo-link" data-geo-place="'+p.id+'">'+esc(p.name)+'<span>'+esc(roleLabel(t,p.id))+' →</span></button>').join('')+'</div>';return}
const totals=regions.map(r=>[r,new Set(locations.filter(p=>p.region===r).flatMap(p=>p.thinkers.map(t=>t.id))).size]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1]);let max=totals[0]?.[1]||1;
detail.innerHTML='<div class="kicker">Distribution</div><h3>'+esc(region.value||'Regional concentrations')+'</h3><p class="meta">Distinct thinkers in each region. The same thinker can appear in several regions.</p>'+totals.map(([r,n])=>'<button type="button" class="geo-region-button" data-geo-region="'+esc(r)+'"><span class="geo-region-label"><span>'+esc(r)+'</span><span>'+n+'</span></span><span class="geo-bar"><i style="width:'+100*n/max+'%"></i></span></button>').join('')+'<h4 style="margin-top:17px">Locations ('+locations.length+')</h4><div class="geo-list">'+locations.map(p=>'<button type="button" class="geo-link" data-geo-place="'+p.id+'"><strong>'+esc(p.name)+'</strong><span>'+p.thinkers.length+' →</span></button>').join('')+'</div>'}
function clearFilters(){query.value=region.value=cohort.value=theme.value=history.value='';selection=[];refresh(true)}
function select(ids,scroll=true){selection=ids;drawMap();drawDetail();if(scroll&&matchMedia('(max-width:930px)').matches)detail.scrollIntoView({behavior:'smooth',block:'nearest'})}
function onMarker(e){if(moved)return;const b=e.target.closest('[data-geo-ids]');if(b)select(b.dataset.geoIds.split(','))}
markerLayer.addEventListener('click',onMarker);
markerLayer.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onMarker(e)}});
document.querySelectorAll('[data-geo-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.geoMode)));
query.addEventListener('input',()=>{selection=[];refresh(true)});
[cohort,theme,history].forEach(el=>el.addEventListener('change',()=>{selection=[];refresh(true)}));
region.addEventListener('change',()=>{selection=[];refresh(true)});
picker.addEventListener('change',()=>{tracedName=picker.value;selection=[];refresh(true)});
$('geo-clear').addEventListener('click',clearFilters);
detail.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.dataset.geoPerson!==undefined)showPerson(+b.dataset.geoPerson);else if(b.dataset.geoPlace){select([b.dataset.geoPlace],false);fit([b.dataset.geoPlace],135)}else if(b.dataset.geoRegion){region.value=b.dataset.geoRegion;selection=[];refresh(true)}else if(b.hasAttribute('data-geo-clear'))clearFilters();else if(b.hasAttribute('data-geo-back')){selection=[];drawMap();drawDetail()}else if(b.hasAttribute('data-geo-fit'))fit(selection,80)});
$('geo-zoom-in').addEventListener('click',()=>zoom(.65));
$('geo-zoom-out').addEventListener('click',()=>zoom(1/.65));
$('geo-reset').addEventListener('click',()=>setView(world));
document.querySelectorAll('[data-geo-pan]').forEach(b=>b.addEventListener('click',()=>{const dx=view.w*.22,dy=view.h*.22;setView({x:view.x+({left:-dx,right:dx}[b.dataset.geoPan]||0),y:view.y+({up:-dy,down:dy}[b.dataset.geoPan]||0),w:view.w})}));
canvas.addEventListener('pointerdown',e=>{moved=false;if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('[data-geo-ids]'))return;drag={x:e.clientX,y:e.clientY,ox:view.x,oy:view.y,scale:getScale(),pointer:e.pointerId};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4){moved=true;canvas.classList.add('is-dragging');setView({x:drag.ox-dx/drag.scale,y:drag.oy-dy/drag.scale,w:view.w})}});
function endDrag(){drag=null;canvas.classList.remove('is-dragging');setTimeout(()=>{moved=false},0)}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
if(window.ResizeObserver)new ResizeObserver(()=>{if(initialized&&!$('map').hidden)drawMap()}).observe(canvas);
window.theoryMapRoutes={
 getState:()=>({mode,tracedName,selection:[...selection],region:region.value}),
 restore({mode:next='all',name='',ids=[],region:area=''}){query.value=cohort.value=theme.value=history.value='';region.value=area;tracedName=name||tracedName;setMode(next);if(ids.length){const valid=ids.filter(id=>locations.some(p=>p.id===id));if(valid.length){select(valid,false);fit(valid,135)}}}
};
window.theoryMapOnOpen=function(){if(!initialized){initialized=true;drawBase();setMode('all')}else drawMap()};
})();

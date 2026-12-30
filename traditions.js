/* Traditions tab, integrated with the existing thinker catalogue. */
(() => {
'use strict';
const $tr = id => document.getElementById(id);
const e = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const split = value => String(value||'').split('; ').filter(Boolean);
const aliases = new Map(Object.entries({
 'John H. Goldthorpe':'John Goldthorpe','John H Goldthorpe':'John Goldthorpe','Walter W. Powell':'Walter Powell',
 'Howard S. Becker':'Howard Becker','Cedric J. Robinson':'Cedric Robinson','Peter A. Hall':'Peter Hall',
 'Beverly J. Silver':'Beverly Silver','Margaret R. Somers':'Margaret Somers','Martha R. Somers':'Margaret Somers',
 'Margaret Somers':'Margaret Somers','Mustafa Emirbayer':'Mustafa Emirbayer','Isaac Ariail Reed':'Isaac Reed',
 'Dave Elder-Vass':'David Elder-Vass','Elizabeth Clemens':'Elisabeth S. Clemens','Elizabeth S. Clemens':'Elisabeth S. Clemens',
 'Richard J. Bernstein':'Richard J. Bernstein','Richard Bernstein':'Richard J. Bernstein','C. K. Yang':'Yang Qingkun (C. K. Yang)',
 'Don Zimmerman':'Don H. Zimmerman','Andre Gunder Frank':'André Gunder Frank','Mariam Dalla Costa':'Mariarosa Dalla Costa'
}));
const canonicalName=n=>aliases.get(n.trim())||n.trim();
const personRefs = value => split(value).map(x=>{const [name,role]=x.split('~');return {name:canonicalName(name),role:role||'Related reading',note:'',work:''}});
const mergePeople=(...lists)=>{
 const entries=new Map();
 lists.flat().forEach(p=>{const k=p.name;if(!entries.has(k)||(!entries.get(k).note&&p.note))entries.set(k,p)});
 return [...entries.values()];
};
const rosterGroups=new Map();
[TR_ROSTER_TEXT,TR_ROSTER_MORE,TR_ROSTER_GLOBAL,TR_ROSTER_EXTRAS].join('\n').trim().split(/\n/).filter(x=>x.trim()).forEach(line=>{
 const [key,label,raw]=line.split('|');
 const people=raw.split(';').filter(Boolean).map(x=>{const [name,role,note,work]=x.split('~');return {name:canonicalName(name),role,note:note||'',work:work||''}});
 if(!rosterGroups.has(key))rosterGroups.set(key,[]);
 rosterGroups.get(key).push({label,people:mergePeople(people)});
});
// Add all three historical generations and contemporary successors before building the data model.
for(const [id,branch] of TR_EXTRA_BRANCHES){const f=TRADITION_ROWS.find(r=>r[0]===id);if(f)f[15].push(branch)}
// The Frankfurt overview appears in both Marxian and critical-theory pathways.
// Show the same generational rosters, rather than a shortened or conflicting version.
rosterGroups.set('marx:10',['critical:0','critical:5','critical:6','critical:7'].flatMap(k=>rosterGroups.get(k)||[]));
rosterGroups.set('history:0',rosterGroups.get('history:4')||[]);
TRADITION_SOURCE_LINKS.push(
 ['Annales School: Peter Burke, The French Historical Revolution','https://www.wiley.com/en-sg/the-french-historical-revolution-the-annales-school-1929-2014-2nd-edition-p-9780745661131'],
 ['Annales School: University of Münster historiographical guide','https://www.uni-muenster.de/Geschichte/SWG-Online/alltagsgeschichte/glossar_annales.htm'],
 ['Frankfurt School: Internet Encyclopedia of Philosophy','https://iep.utm.edu/critical-theory-frankfurt-school/']
);

const families = TRADITION_ROWS.map(r=>{
 const [id,name,period,region,themes,origins,problem,commitments,debatetext,institutions,encounters,today,reading,people,related,branches]=r;
 return {id,key:id,name,type:'Tradition',period,region,themes,origins,problem,commitments,debatetext,institutions,encounters,today,reading:split(reading),people:personRefs(people),related:split(related),branches:branches.map((b,i)=>({key:id+':'+i,familyId:id,name:b[0],type:b[1],period:b[2],region:b[2],description:b[3],people:personRefs(b[4]),reading:split(b[5])}))};
});
for(const f of families){
 for(const b of f.branches){
  const groups=rosterGroups.get(b.key)||[];
  const rosterPeople=mergePeople(groups.flatMap(g=>g.people));
  const existing=b.people.filter(p=>!rosterPeople.some(x=>x.name===p.name));
  b.groups=[...groups,...(existing.length?[{label:'Additional reading connections',people:existing}]:[])];
  b.people=mergePeople(rosterPeople,existing);
 }
 if(f.id==='critical'){
  const generationKeys=['critical:0','critical:5','critical:6','critical:7'];
  const generationGroups=generationKeys.flatMap(k=>f.branches.find(b=>b.key===k)?.groups||[]);
  const themeGroups=f.branches.filter(b=>!generationKeys.includes(b.key)).map(b=>({label:b.name,people:b.people}));
  f.groups=[...generationGroups,...themeGroups];
 }else{
  f.groups=f.branches.map(b=>({label:b.name,people:b.people}));
 }
 const originals=f.people.filter(p=>!f.groups.some(g=>g.people.some(x=>x.name===p.name)));
 if(originals.length)f.groups.unshift({label:'Additional orientation and reading connections',people:originals});
 f.people=mergePeople(f.groups.flatMap(g=>g.people),originals);
 // Present Frankfurt's chronological genealogy ahead of its thematic currents.
 if(f.id==='critical'){const keys=['critical:0','critical:5','critical:6','critical:7'];f.branches.sort((a,b)=>(keys.includes(a.key)?keys.indexOf(a.key):10+Number(a.key.split(':')[1]))-(keys.includes(b.key)?keys.indexOf(b.key):10+Number(b.key.split(':')[1])))}
}
const all = families.flatMap(f=>[f,...f.branches]);

const byKey = new Map(all.map(x=>[x.key,x]));
const familyFor = item => item.familyId?byKey.get(item.familyId):item;
const allNames = new Map(T.map(t=>[canonicalName(t.name),t]));
const scholars = new Map();
for(const item of all.filter(x=>x.familyId)){
 for(const p of item.people){
  if(!scholars.has(p.name))scholars.set(p.name,{name:p.name,connections:[]});
  scholars.get(p.name).connections.push({item,person:p});
 }
}
for(const f of families)for(const p of f.people){
 if(!scholars.has(p.name))scholars.set(p.name,{name:p.name,connections:[{item:f,person:p}]});
}
const uniqueScholars=scholars.size;

const numCurrents=all.length-families.length;
const circles=all.filter(x=>/Institutional school|Institutional tradition|Intellectual circle/.test(x.type));
const compareDebates=[
 {title:'Humanism and structural causality',a:'Marxist humanism',b:'Structural Marxism',note:'Compare the place of alienation, praxis and a human subject with the explanatory priority of structures and ideological apparatuses. Neither current is uniform.'},
 {title:'Revolutionary organization and mass initiative',a:'Leninism',b:'Luxemburgian Marxism',note:'Compare different accounts of revolutionary organization, popular initiative, strategy and historical conditions.'},
 {title:'Communicative rationality and recognition',a:'Communicative critical theory',b:'Recognition theory',note:'Where does the normative force of critique come from: conditions of communication, relations of recognition, or their combination?'},
 {title:'Field relations and situated criticism',a:'Field theory',b:'French pragmatic sociology',note:'Compare structured positions and symbolic domination with plural orders of justification and actors’ situated critical competences.'},
 {title:'Structure and agency',a:'Structuration theory',b:'Morphogenetic approach',note:'Compare the duality of structure in recurrent conduct with the analytical separation of structural conditioning, interaction and elaboration.'},
 {title:'Institutional legitimacy and institutional change',a:'Sociological neo-institutionalism',b:'Historical institutionalism',note:'Compare mechanisms of legitimacy and cultural scripts with temporal sequences, institutional feedback and distributional conflict.'},
 {title:'Development and global hierarchy',a:'Dependency theory',b:'World-systems analysis',note:'Compare dependency through national and transnational social relations with the capitalist world-economy as a historical system.'},
 {title:'National social reform and anti-caste emancipation',a:'Gandhian social and political thought',b:'Ambedkarite anti-caste thought',note:'Examine distinct diagnoses of caste, moral reform, political representation and institutional transformation.'},
 {title:'Colonial discourse and modernity/coloniality',a:'Postcolonial critique',b:'Modernity/coloniality and decoloniality',note:'Compare different intellectual histories and emphases on representation, colonial power, labor, epistemology and modernity. The traditions overlap.'},
 {title:'Scientific knowledge and material associations',a:'Strong Programme and Edinburgh School',b:'Actor-network theory',note:'Compare symmetrical explanation of beliefs with tracing heterogeneous associations and the stabilization of facts.'},
 {title:'Action systems and communication systems',a:'Parsonian action systems',b:'Luhmannian social systems',note:'Contrast action-centered normative integration and differentiation with recursively reproduced communications.'},
 {title:'Culture and social reproduction',a:'Strong program in cultural sociology',b:'Cultural reproduction and symbolic power',note:'Compare cultural codes and meaning with the distribution of capital and struggles over legitimate classifications.'}
].map(d=>({...d,left:all.find(x=>x.name===d.a)?.key,right:all.find(x=>x.name===d.b)?.key})).filter(d=>d.left&&d.right);
const state={mode:'directory',selected:'marx',networkFamily:'marx',networkScope:'all',query:'',type:'',region:'',period:'',theme:'',left:'marx',right:'weber',debate:null,browse:false};
let initialized=false;
function itemButton(item,css='related-link',label=item.name){
 return '<button type="button" class="'+css+'" data-tr-open="'+e(item.key)+'">'+e(label)+'</button>';
}
function personCard(p){
 const t=allNames.get(p.name);
 const target=t?' data-tr-person="'+t.id+'"':' data-tr-scholar="'+e(p.name)+'"';
 return '<button type="button" class="tr-person '+(t?'tr-full-person':'tr-context')+'"'+target+' data-tr-roster-person="'+e(p.name+' '+p.role+' '+p.note+' '+p.work)+'"><b>'+e(p.name)+'</b><small class="tr-person-role">'+e(p.role)+'</small>'+(p.note?'<span class="tr-person-note">'+e(p.note)+'</span>':'')+(p.work?'<span class="tr-person-work">'+e(p.work)+'</span>':'')+'<span class="tr-person-action">'+(t?'Thinker profile →':'Scholar note →')+'</span></button>';
}
function peopleMarkup(list,groups){
 if(!list.length)return '<p class="meta">See the primary readings for this entry.</p>';
 const display=groups?.length?groups:[{label:'Reading connections',people:list}];
 const open=display.length===1||list.length<=20;
 return '<div class="tr-roster"><div class="tr-roster-head"><p class="meta"><strong>'+list.length+' distinct thinkers</strong> across '+display.length+' '+(display.length===1?'group':'groups')+'. Relationships and schools overlap.</p><div class="tr-roster-controls"><input type="search" class="search" data-tr-roster-search placeholder="Find a thinker in this roster…" aria-label="Find a thinker in this roster"><button type="button" class="secondary" data-tr-roster-expand>'+(open?'Collapse groups':'Expand all groups')+'</button></div></div>'+display.map(g=>'<details class="tr-roster-group" '+(open?'open':'')+'><summary><span>'+e(g.label)+'</span><small>'+g.people.length+' figures</small></summary><div class="tr-people">'+g.people.map(personCard).join('')+'</div></details>').join('')+'<p class="empty tr-roster-empty" hidden>No matching names or research connections.</p></div>';
}
function showScholar(name){
 const scholar=scholars.get(name);if(!scholar)return;
 const dialog=$tr('tr-scholar-dialog');
 const connections=scholar.connections;
 const works=[...new Set(connections.map(c=>c.person.work).filter(Boolean))];
 $tr('tr-scholar-name').textContent=name;
 $tr('tr-scholar-content').innerHTML='<button type="button" class="secondary" data-tr-thinker-note="'+e(name)+'">Open in Thinkers →</button><p class="meta">Contextual scholar · '+connections.length+' linked '+(connections.length===1?'entry':'entries')+' in Traditions</p><div class="tr-scholar-connections">'+connections.map(c=>'<article><div class="eyebrow">'+e(c.person.role)+'</div><h3>'+e(c.item.name)+'</h3><p>'+e(c.person.note||'Read this thinker alongside the specified tradition and its primary works.')+'</p>'+itemButton(c.item,'related-link','Open this tradition or current →')+'</article>').join('')+'</div>'+(works.length?section('Selected works',readingsMarkup(works)):'');
 if(!dialog.open)dialog.showModal();
}
// A shared index powers the expanded Thinkers directory without duplicating dossiers.
function thinkerMetadata(name){
 const connections=scholars.get(name)?.connections||[];
 const ids=[...new Set(connections.map(c=>familyFor(c.item).id))];
 const label=ids.map(id=>byKey.get(id).name).slice(0,2).join(' · ');
 return {families:ids,label,search:[name,...connections.flatMap(c=>[c.item.name,familyFor(c.item).name,c.person.role,c.person.note,c.person.work])].join(' ')};
}
function contextualProfile(name){
 const scholar=scholars.get(name);if(!scholar)return '';
 const connections=scholar.connections;
 const works=[...new Set(connections.map(c=>c.person.work).filter(Boolean))];
 // Consolidate equivalent labels, but preserve each distinct intellectual connection.
 const groups=new Map();
 for(const c of connections){const key=[c.person.role,c.person.note,c.person.work].join('|');if(!groups.has(key))groups.set(key,{person:c.person,items:[]});groups.get(key).items.push(c.item);}
 return '<div class="profile-head"><div><div class="kicker">Contextual scholar note</div><h2>'+e(name)+'</h2><p class="meta">'+connections.length+' linked '+(connections.length===1?'entry':'entries')+' in Traditions</p></div></div><p class="scholar-note-intro">Research contributions and reading connections across intellectual traditions. Connections can include membership, influence, affinity or critical dialogue.</p>'+section('Intellectual contributions and connections','<div class="scholar-note-connections">'+[...groups.values()].map(g=>'<article><div class="eyebrow">'+e(g.person.role)+'</div><h3>'+e(g.items[0].name)+'</h3><p>'+e(g.person.note||'Read this thinker alongside the primary works of this tradition.')+'</p><div class="related-links">'+g.items.map(i=>itemButton(i)).join('')+'</div></article>').join('')+'</div>')+(works.length?section('Selected works',readingsMarkup(works)):'')+'<div class="source">Independent synthesis based on the reading connections in Traditions.</div>';
}
const contextualEntries=[...scholars.keys()].filter(n=>!allNames.has(n)).map(name=>({id:'ctx:'+name,name,context:true,...thinkerMetadata(name)})).sort((a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'}));
window.theoryThinkerCatalogue={entries:contextualEntries,fullMeta:Object.fromEntries(T.map(t=>[t.id,thinkerMetadata(canonicalName(t.name))])),profile:contextualProfile};
function filterRoster(input){
 const roster=input.closest('.tr-roster'),q=norm(input.value).trim();
 let visible=0;
 roster.querySelectorAll('.tr-roster-group').forEach(group=>{
  let count=0;
  group.querySelectorAll('[data-tr-roster-person]').forEach(card=>{
   const yes=!q||q.split(/\s+/).every(word=>norm(card.dataset.trRosterPerson).includes(word));
   card.hidden=!yes;if(yes){count++;visible++}
  });
  group.hidden=count===0;if(q&&count)group.open=true;
 });
 roster.querySelector('.tr-roster-empty').hidden=visible>0;
}

function readingsMarkup(reading){return '<ul class="tr-reading">'+reading.map(r=>'<li>'+e(r)+'</li>').join('')+'</ul>'}
function typeBadge(x){return '<span class="tr-badge">'+e(x.type)+'</span>'}
function section(title,content){return '<section class="tr-dossier"><h3>'+e(title)+'</h3>'+content+'</section>'}
function relatedFamilies(f){return f.related.map(k=>byKey.get(k)).filter(Boolean)}
function peopleForSearch(i){return i.people.map(p=>p.name+' '+p.role+' '+p.note+' '+p.work).join(' ')}
function searchable(i){
 if(i.familyId)return [i.name,i.type,i.period,i.description,peopleForSearch(i),i.reading.join(' '),familyFor(i).name].join(' ');
 return [i.name,i.type,i.period,i.region,i.themes,i.origins,i.problem,i.commitments,i.debatetext,i.institutions,i.encounters,i.today,peopleForSearch(i),i.reading.join(' ')].join(' ');
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const regionMatches=(i,f,filter)=>!filter||norm((i.familyId?i.period+' ':'')+f.region).includes(norm(filter));
function firstPeriod(x){
 const s=norm(x.period);
 if(s.includes('ancient')||s.includes('classical greece'))return 'early';
 const year=s.match(/\b(1[0-9]{3}|20[0-9]{2})/);
 if(year)return +year[0]<1800?'early':+year[0]<1900?'nineteenth':+year[0]<1950?'early20':+year[0]<1980?'mid20':'recent';
 let c=s.match(/(\d+)(?:th|st|nd|rd) century/);
 if(c)return +c[1]<19?'early':+c[1]===19?'nineteenth':+c[1]===20?(s.includes('late')?'recent':s.includes('mid')?'mid20':'early20'):'recent';
 return 'other';
}
function matches(i,f){
 const words=norm(state.query).trim().split(/\s+/).filter(Boolean);
 return (!state.type||state.type===i.type)&&regionMatches(i,f,state.region)&&(!state.period||firstPeriod(i)===state.period)&&(!state.theme||norm(f.themes).includes(norm(state.theme)))&&words.every(w=>norm(searchable(i)).includes(w));
}
function results(){
 return families.map(f=>({f,self:matches(f,f),branches:f.branches.filter(b=>matches(b,f))})).filter(x=>x.self||x.branches.length);
}
function renderDirectory(){
 const r=results();
 const selectedItem=byKey.get(state.selected);
 if(!selectedItem||!r.some(x=>x.f.id===familyFor(selectedItem).id&&(selectedItem.familyId?x.branches.includes(selectedItem)||x.self:true))){
  state.selected=r[0]?(r[0].self?r[0].f.key:r[0].branches[0].key):null;
 }
 const isFiltered=Boolean(state.query||state.type||state.region||state.period||state.theme);
 $tr('tr-resultcount').textContent=isFiltered?r.length+' matching families · '+r.reduce((sum,x)=>sum+x.branches.length,0)+' matching currents':families.length+' traditions · '+numCurrents+' currents';
 $tr('tr-browse-count').textContent=r.length+' families';
 $tr('tr-familylist').innerHTML=r.length?r.map(({f,self,branches})=>'<div class="tr-family-group"><button type="button" class="tr-family '+(state.selected&&familyFor(byKey.get(state.selected)).id===f.id?'active':'')+'" data-tr-open="'+e(self?f.key:branches[0].key)+'"><strong>'+e(f.name)+'</strong><span>'+e(f.period)+' · '+(isFiltered?branches.length+' matching':f.branches.length)+' currents</span></button>'+((isFiltered&&branches.length)?'<div class="tr-search-hits">'+branches.map(b=>itemButton(b,'tr-hit')).join('')+'</div>':'')+'</div>').join(''):'<p class="empty">No entries match these filters.</p>';
 $tr('tr-detail').innerHTML=state.selected?profile(byKey.get(state.selected)):'<p class="empty">No results. Change the search or clear the filters.</p>';
 $tr('tr-browse').classList.toggle('tr-open',state.browse);
 $tr('tr-browse-toggle').setAttribute('aria-expanded',String(state.browse));
}
function profile(i){
 const f=familyFor(i);
 const header='<div class="tr-profile-head">'+(i.familyId?itemButton(f,'tr-back','← '+f.name):'')+'<div class="tr-meta">'+typeBadge(i)+'<span>'+e(i.period)+'</span></div><h2>'+e(i.name)+'</h2>'+(!i.familyId?'<p class="meta">'+e(i.region)+'</p>':'')+'</div>';
 const actions='<div class="tr-actions"><button class="secondary" type="button" data-tr-network="'+e(f.key)+'">View constellation</button><button class="secondary" type="button" data-tr-compare="'+e(i.key)+'">Compare with another</button><button class="secondary" type="button" data-tr-roster-jump>Browse '+i.people.length+' thinkers</button></div>';
 if(i.familyId){
  const related=all.filter(x=>x.key!==i.key&&x.name===i.name);
  const generations=i.key==='marx:10'?section('Generations and subsequent critical theory','<p>Three conventional historical generations plus a separate, contested grouping of contemporary successors. Select a generation for its own roster and readings.</p><div class="related-links">'+['critical:0','critical:5','critical:6','critical:7'].map(k=>itemButton(byKey.get(k))).join('')+'</div>'):'';
  return header+'<p class="tr-claim">'+e(i.description)+'</p>'+generations+section('Thinkers, generations and reading connections',peopleMarkup(i.people,i.groups))+section('Primary reading pathway',readingsMarkup(i.reading))+section('Bigger intellectual context','<p>'+e(f.debatetext)+'</p>'+itemButton(f,'related-link','Explore the full '+f.name+' profile'))+(related.length?section('Also included in',related.map(x=>itemButton(x,'related-link',familyFor(x).name+' · '+x.name)).join(' ')):'')+actions;
 }
 const localDebates=compareDebates.filter(d=>familyFor(byKey.get(d.left)).id===f.id||familyFor(byKey.get(d.right)).id===f.id);
 const currents='<div class="tr-currents">'+f.branches.map(b=>'<button class="tr-current" type="button" data-tr-open="'+e(b.key)+'">'+typeBadge(b)+'<strong>'+e(b.name)+'</strong><span>'+e(b.period)+'</span><p>'+e(b.description)+'</p><small>Read current →</small></button>').join('')+'</div>';
 const debates=localDebates.length?'<div class="tr-debates">'+localDebates.map((d)=>'<button type="button" data-tr-debate="'+compareDebates.indexOf(d)+'" class="tr-debate"><b>'+e(d.title)+'</b><span>'+e(d.note)+'</span><small>Compare positions →</small></button>').join('')+'</div>':'';
 return header+'<div class="tr-claim">'+e(f.problem)+'</div>'+actions+
 section('Historical conditions of emergence','<p>'+e(f.origins)+'</p>')+
 section('Theoretical commitments','<p>'+e(f.commitments)+'</p>')+
 section('Internal divisions and disputes','<p>'+e(f.debatetext)+'</p>'+debates)+
 section('Schools, currents and research programs','<p class="meta">These pathways can overlap. Select one for its own historical setting and reading connections.</p>'+currents)+
 section('Intellectual and institutional ecology','<p>'+e(f.institutions)+'</p>')+
 section('Encounters with other traditions','<p>'+e(f.encounters)+'</p><div class="related-links">'+relatedFamilies(f).map(x=>itemButton(x)).join('')+'</div>')+
 section('Thinking with the tradition today','<p>'+e(f.today)+'</p>')+
 section('Thinkers, schools and intellectual networks',peopleMarkup(f.people,f.groups))+
 section('Primary reading pathway',readingsMarkup(f.reading));
}
function setFiltersFromControls(){
 for(const k of ['query','type','region','period','theme'])state[k]=$tr('tr-'+k).value;
 renderDirectory();
}
function clearFilters(){for(const k of ['query','type','region','period','theme']){$tr('tr-'+k).value='';state[k]=''}}
function ensureMode(mode){
 state.mode=mode;
 $tr('traditions').querySelectorAll('[data-tr-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.trMode===mode)));
 $tr('traditions').querySelectorAll('[data-tr-view]').forEach(v=>v.hidden=v.dataset.trView!==mode);
 if(mode==='directory')renderDirectory();
 if(mode==='network')renderNetwork();
 if(mode==='compare')renderComparison();
 if(mode==='circles')renderCircles();
}
function focusPanel(){
 if(!$tr('traditions').hidden)$tr('tr-modebar').scrollIntoView({block:'start',behavior:'instant'});
}
function openEntry(key,scroll=true){
 if(!byKey.has(key))return;
 clearFilters();
 state.selected=key;state.networkFamily=familyFor(byKey.get(key)).id;state.browse=false;
 openTab('traditions',false);ensureMode('directory');if(scroll)focusPanel();
}
function wrapped(text,max=25){
 const out=[];let line='';
 text.split(' ').forEach(w=>{if(line&&(line.length+w.length+1>max)){out.push(line);line=w;}else line+=(line?' ':'')+w;});
 if(line)out.push(line);
 return out;
}
function graphLabel(name,x,y,max){
 const lines=wrapped(name,max);
 return '<text x="'+x+'" y="'+(y-(lines.length-1)*8)+'" text-anchor="middle" dominant-baseline="central">'+lines.map((line,j)=>'<tspan x="'+x+'" dy="'+(j?'16':'0')+'">'+e(line)+'</tspan>').join('')+'</text>';
}
function renderNetwork(){
 const f=byKey.get(state.networkFamily)||families[0];
 $tr('tr-network-family').value=f.id;
 $tr('tr-network-scope').value=state.networkScope;
 const cs=state.networkScope==='related'?[]:f.branches,rs=state.networkScope==='currents'?[]:relatedFamilies(f);
 const items=[...cs.map(x=>({x,kind:'current'})),...rs.map(x=>({x,kind:'related'}))];
 const perSide=Math.ceil(items.length/2),width=940,h=Math.max(240,perSide*73+44),mid=h/2;
 const left=items.slice(0,perSide),right=items.slice(perSide);
 let lines='',nodes='';
 [left,right].forEach((side,j)=>side.forEach(({x,kind},i)=>{
  const nx=j===0?14:650,ny=(h-side.length*73)/2+i*73+5;
  const edge=j===0?nx+276:nx,centre=j===0?350:590;
  lines+='<path class="tr-edge '+kind+'" d="M '+centre+' '+mid+' C '+(j===0?325:615)+' '+mid+', '+(j===0?315:625)+' '+(ny+28)+', '+edge+' '+(ny+28)+'"/>';
  nodes+='<g class="tr-node '+kind+'" role="button" tabindex="0" data-tr-open="'+e(x.key)+'" aria-label="'+e(x.name+(kind==='related'?', related tradition':', internal current'))+'"><title>'+e(x.name+' — '+(kind==='related'?'Related reading':x.type))+'</title><rect x="'+nx+'" y="'+ny+'" width="276" height="56" rx="4"/>'+graphLabel(x.name,nx+138,ny+28,31)+'</g>';
 }));
 $tr('tr-graph').innerHTML='<svg viewBox="0 0 '+width+' '+h+'" role="group" aria-label="'+e('Constellation of '+f.name)+'"><g>'+lines+'</g>'+nodes+'<g class="tr-node center" role="button" tabindex="0" data-tr-open="'+e(f.key)+'" aria-label="'+e(f.name)+'"><rect x="350" y="'+(mid-49)+'" width="240" height="98" rx="5"/>'+graphLabel(f.name,470,mid,23)+'</g></svg>';
 const mobileGroups=(label,items)=>items.length?'<div class="tr-mobile-group"><h4>'+e(label)+'</h4><div class="related-links">'+items.map(x=>itemButton(x)).join('')+'</div></div>':'';
 $tr('tr-graph-mobile').innerHTML='<div class="tr-center-mobile">'+itemButton(f,'primary')+'</div>'+mobileGroups('Internal currents',cs)+mobileGroups('Related traditions',rs);
 $tr('tr-network-caption').textContent=f.name+' · '+cs.length+' internal currents and '+rs.length+' cross-reading connections. Select a node for its profile.';
}
function compareOpts(){return families.map(f=>'<optgroup label="'+e(f.name)+'"><option value="'+e(f.key)+'">'+e(f.name)+' (tradition)</option>'+f.branches.map(b=>'<option value="'+e(b.key)+'">'+e(b.name)+'</option>').join('')+'</optgroup>').join('')}
function compareValue(i,field){
 const f=familyFor(i);
 if(field==='type')return i.type;
 if(field==='period')return i.familyId?i.period:i.period+' · '+i.region;
 if(field==='form')return i.familyId?i.description:i.origins;
 if(field==='focus')return i.familyId?'Family framing: '+f.problem:i.problem;
 if(field==='theory')return i.familyId?i.description:i.commitments;
 if(field==='divisions')return i.familyId?'Broader family: '+f.debatetext:i.debatetext;
 if(field==='institutions')return i.familyId?'Broader family: '+f.institutions:i.institutions;
 if(field==='today')return i.familyId?'Broader family applications: '+f.today:i.today;
 if(field==='people')return i.people.slice(0,18).map(p=>p.name).join(' · ')+(i.people.length>18?' · plus '+(i.people.length-18)+' additional figures (open full roster)':'');
 if(field==='reading')return i.reading.join(' · ');
 return '';
}
function renderComparison(){
 const a=byKey.get(state.left)||families[0],b=byKey.get(state.right)||families[1];
 $tr('tr-left').value=a.key;$tr('tr-right').value=b.key;
 $tr('tr-debate-note').hidden=state.debate===null;
 $tr('tr-debate-note').textContent=state.debate===null?'':compareDebates[state.debate].note;
 const fields=[['Kind of formation','type'],['Historical setting','period'],['Origins / distinctive orientation','form'],['Central problem','focus'],['Explanatory commitments','theory'],['Internal disagreements','divisions'],['Institutional ecology','institutions'],['Applications today','today'],['Thinkers and reading connections','people'],['Primary readings','reading']];
 $tr('tr-comparison').innerHTML='<div class="criterion blank">Analytical dimension</div><div class="name"><h3>'+e(a.name)+'</h3></div><div class="name"><h3>'+e(b.name)+'</h3></div>'+fields.map(([l,k])=>'<div class="criterion">'+e(l)+'</div><div>'+e(compareValue(a,k))+'</div><div>'+e(compareValue(b,k))+'</div>').join('')+'<div class="criterion blank">Explore</div><div>'+itemButton(a,'related-link','Open profile →')+'</div><div>'+itemButton(b,'related-link','Open profile →')+'</div>';
}
function showCompare(key){
 if(key)state.left=key;if(state.left===state.right)state.right=state.left==='marx'?'weber':'marx';
 state.debate=null;ensureMode('compare');focusPanel();
}
function showDebate(i){const d=compareDebates[i];if(!d)return;state.left=d.left;state.right=d.right;state.debate=i;ensureMode('compare');focusPanel()}
function renderCircles(){
 const q=norm($tr('tr-circle-query').value).trim();
 const list=circles.filter(i=>!q||q.split(/\s+/).every(w=>norm(searchable(i)).includes(w)));
 $tr('tr-circle-count').textContent=list.length+' institutional schools and intellectual circles';
 $tr('tr-circles-list').innerHTML=list.length?list.map(i=>'<article class="tr-circle-card">'+typeBadge(i)+'<h3>'+e(i.name)+'</h3><p class="meta">'+e(i.period)+'</p><p>'+e(i.description)+'</p><div class="tr-circle-footer"><span>'+e(familyFor(i).name)+'</span>'+itemButton(i,'secondary','Explore circle →')+'</div></article>').join(''):'<p class="empty">No circles match the search.</p>';
}
window.theoryTraditionTags = function(t){
 const hits=all.filter(i=>i.people.some(p=>p.name===canonicalName(t.name)));
 if(!hits.length)return '';
 const sorted=hits.sort((a,b)=>Number(!!a.familyId)-Number(!!b.familyId)||a.name.localeCompare(b.name));
 const first=sorted.slice(0,6),more=sorted.slice(6);
 return '<section class="tr-affiliations"><div class="eyebrow">Intellectual traditions &amp; reading connections</div><div class="related-links">'+first.map(i=>itemButton(i,'related-link')).join('')+'</div>'+(more.length?'<details class="tr-more-affiliations"><summary>Show '+more.length+' more connections</summary><div class="related-links">'+more.map(i=>itemButton(i,'related-link')).join('')+'</div></details>':'')+'<p class="meta">Connections include affinities, influences and critical interlocutors; they are not claims of exclusive membership.</p></section>';
};
window.theoryTraditionsOnOpen = ()=>{
 if(!initialized)return;
 ensureMode(state.mode);
};
function init(){
 $tr('tr-stats').textContent=families.length+' traditions · '+numCurrents+' currents · '+uniqueScholars.toLocaleString('en-US')+' linked intellectual figures';
 const opts=(values)=>values.map(x=>'<option value="'+e(x)+'">'+e(x)+'</option>').join('');
 $tr('tr-type').innerHTML+=[...new Set(all.map(x=>x.type))].sort().map(x=>'<option>'+e(x)+'</option>').join('');
 $tr('tr-region').innerHTML+=opts(['Africa','Asia','Australia','Caribbean','China','Europe','France','Germany','global','India','Latin America','United States','Oceania','South Asia','UK']);
 const themes=[...new Set(families.flatMap(f=>split(f.themes).map(x=>x.toLowerCase())))].sort((a,b)=>a.localeCompare(b)).map(x=>x[0].toUpperCase()+x.slice(1));
 $tr('tr-theme').innerHTML+=opts(themes);
 $tr('tr-network-family').innerHTML=families.map(f=>'<option value="'+f.id+'">'+e(f.name)+'</option>').join('');
 $tr('tr-left').innerHTML=$tr('tr-right').innerHTML=compareOpts();
 $tr('tr-debate-list').innerHTML=compareDebates.map((d,i)=>'<button type="button" class="tr-debate" data-tr-debate="'+i+'"><b>'+e(d.title)+'</b><span>'+e(d.a)+' / '+e(d.b)+'</span></button>').join('');
 $tr('tr-source-links').innerHTML=TRADITION_SOURCE_LINKS.map(([label,url])=>'<li><a href="'+e(url)+'" target="_blank" rel="noopener noreferrer">'+e(label)+'</a></li>').join('');
 for(const k of ['query','type','region','period','theme'])$tr('tr-'+k).addEventListener(k==='query'?'input':'change',setFiltersFromControls);
 $tr('tr-clear').onclick=()=>{clearFilters();renderDirectory()};
 $tr('tr-browse-toggle').onclick=()=>{state.browse=!state.browse;renderDirectory()};
 $tr('tr-network-family').onchange=()=>{state.networkFamily=$tr('tr-network-family').value;renderNetwork()};
 $tr('tr-network-scope').onchange=()=>{state.networkScope=$tr('tr-network-scope').value;renderNetwork()};
 $tr('tr-left').onchange=()=>{state.left=$tr('tr-left').value;state.debate=null;renderComparison()};
 $tr('tr-right').onchange=()=>{state.right=$tr('tr-right').value;state.debate=null;renderComparison()};
 $tr('tr-swap').onclick=()=>{[state.left,state.right]=[state.right,state.left];renderComparison()};
 $tr('tr-circle-query').oninput=renderCircles;
 $tr('traditions').addEventListener('click',ev=>{
  const b=ev.target.closest('[data-tr-mode],[data-tr-open],[data-tr-person],[data-tr-network],[data-tr-compare],[data-tr-debate],[data-tr-scholar],[data-tr-roster-expand],[data-tr-close-scholar],[data-tr-roster-jump],[data-tr-thinker-note]');if(!b)return;
  if(b.hasAttribute('data-tr-thinker-note')){$tr('tr-scholar-dialog').close();showContextThinker(b.dataset.trThinkerNote)}
  else if(b.hasAttribute('data-tr-scholar'))showScholar(b.dataset.trScholar);
  else if(b.hasAttribute('data-tr-close-scholar'))$tr('tr-scholar-dialog').close();
  else if(b.hasAttribute('data-tr-roster-jump')){const roster=$tr('tr-detail').querySelector('.tr-roster');if(roster)roster.scrollIntoView({block:'start',behavior:'smooth'})}
  else if(b.hasAttribute('data-tr-roster-expand')){
   const gs=[...b.closest('.tr-roster').querySelectorAll('.tr-roster-group:not([hidden])')];
   const open=gs.some(g=>!g.open);gs.forEach(g=>g.open=open);b.textContent=open?'Collapse groups':'Expand all groups';
  }
  else if(b.hasAttribute('data-tr-mode'))ensureMode(b.dataset.trMode);
  else if(b.hasAttribute('data-tr-open')){if($tr('tr-scholar-dialog').open)$tr('tr-scholar-dialog').close();openEntry(b.dataset.trOpen);}
  else if(b.hasAttribute('data-tr-person'))showPerson(b.dataset.trPerson);
  else if(b.hasAttribute('data-tr-network')){state.networkFamily=b.dataset.trNetwork;ensureMode('network');focusPanel()}
  else if(b.hasAttribute('data-tr-compare'))showCompare(b.dataset.trCompare);
  else if(b.hasAttribute('data-tr-debate'))showDebate(Number(b.dataset.trDebate));
 });
 $tr('traditions').addEventListener('input',ev=>{if(ev.target.hasAttribute('data-tr-roster-search'))filterRoster(ev.target)});
 $tr('tr-graph').addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)&&ev.target.hasAttribute('data-tr-open')){ev.preventDefault();openEntry(ev.target.getAttribute('data-tr-open'))}});
 $tr('profile').addEventListener('click',ev=>{const b=ev.target.closest('[data-tr-open]');if(b)openEntry(b.dataset.trOpen)});
 // First renderProfile occurs in index.html before this enhancement is loaded.
 const total=T.length+contextualEntries.length, fmt=n=>n.toLocaleString('en-US');
 $tr('home-thinker-count').textContent=fmt(total);$tr('thinker-total').textContent=fmt(total);$tr('dossier-total').textContent=fmt(T.length);$tr('context-total').textContent=fmt(contextualEntries.length);
 $tr('thinker-tradition').innerHTML='<option value="">All traditions</option>'+families.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(f=>'<option value="'+e(f.id)+'">'+e(f.name)+'</option>').join('');
 if(typeof renderPeople==='function')renderPeople(true);else renderProfile();
 initialized=true;ensureMode('directory');
}
init();
})();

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
 return '<button type="button" class="tr-person '+(t?'tr-full-person':'tr-context')+'"'+target+' data-tr-roster-person="'+e(p.name+' '+p.role+' '+p.note+' '+p.work)+'"><b>'+e(p.name)+'</b><small class="tr-person-role">'+e(p.role)+'</small>'+(p.note?'<span class="tr-person-note">'+e(p.note)+'</span>':'')+(p.work?'<span class="tr-person-work">'+e(p.work)+'</span>':'')+'<span class="tr-person-action">'+'Thinker profile →'+'</span></button>';
}
function peopleMarkup(list,groups){
 if(!list.length)return '<p class="meta">See the primary readings for this entry.</p>';
 const display=groups?.length?groups:[{label:'Reading connections',people:list}];
 const open=display.length===1||list.length<=20;
 return '<div class="tr-roster"><div class="tr-roster-head"><p class="meta"><strong>'+list.length+' distinct thinkers</strong> across '+display.length+' '+(display.length===1?'group':'groups')+'. Relationships and schools overlap.</p><div class="tr-roster-controls"><input type="search" class="search" data-tr-roster-search placeholder="Find a thinker in this roster…" aria-label="Find a thinker in this roster"><button type="button" class="secondary" data-tr-roster-expand>'+(open?'Collapse groups':'Expand all groups')+'</button></div></div>'+display.map(g=>'<details class="tr-roster-group" '+(open?'open':'')+'><summary><span>'+e(g.label)+'</span><small>'+g.people.length+' figures</small></summary><div class="tr-people">'+g.people.map(personCard).join('')+'</div></details>').join('')+'<p class="empty tr-roster-empty" hidden>No matching names or research connections.</p></div>';
}
function showScholar(name){if(!scholars.has(name))return;const t=allNames.get(name);if(t)showPerson(t.id);else showContextThinker(name);}
// A shared index powers the expanded Thinkers directory without duplicating dossiers.
function thinkerMetadata(name){
 const connections=scholars.get(name)?.connections||[];
 const ids=[...new Set(connections.map(c=>familyFor(c.item).id))];
 const label=ids.map(id=>byKey.get(id).name).slice(0,2).join(' · ');
 return {families:ids,label,search:[name,...connections.flatMap(c=>[c.item.name,familyFor(c.item).name,c.person.role,c.person.note,c.person.work])].join(' ')};
}
// The same five-section dossier layout is available for every indexed figure.
// For figures with less personal documentation, distinguish school context from
// the individual's recorded contribution; never infer a biography or membership.
const inquiryGuides={
 marx:['Compare a workplace experiencing restructuring, following control of assets, employment, the allocation of surplus and workers’ organizations.','Ownership records, labor contracts, workplace observation, wage and profit data, and movement archives.','Establish the actual mechanisms that connect class relations to outcomes; compare the independent effects of gender, race, state institutions and cultural meanings.'],
 weber:['Compare how authorities establish legitimacy and coordinate conduct in a bureaucracy, religious organization or market.','Organizational records, decision rules, actors’ accounts, historical sequences and patterns of compliance.','Formal authority and actors’ motives can diverge; treat ideal types as analytical tools rather than historical descriptions.'],
 durkheim:['Investigate how shared rituals, professional rules or collective classifications sustain solidarity or generate exclusion.','Observe rituals, compare institutional norms and examine patterns of integration, sanction and dissent.','Durable collective norms may be contested, unequal and coercive rather than evidence of consensus.'],
 simmel:['Trace how recurring relational forms organize experiences of money, distance, secrecy, exchange or belonging.','Observe encounters, trace social ties and compare recurring forms across different institutional settings.','Formal similarities across cases should not obscure differences in material resources and power.'],
 pragmatism:['Follow a community or organization addressing a practical problem through experimentation, disagreement and revision.','Record situated judgments, collective inquiry, alternative proposals and the consequences of decisions.','Learning is uneven: investigate who can participate, whose knowledge counts and what constrains experimentation.'],
 interaction:['Investigate how people establish meanings and coordinate action in a workplace, classroom or public encounter.','Ethnographic observation, interviews, records of situations and changing definitions across encounters.','Interactional processes are conditioned by resources, institutional hierarchy and durable inequalities.'],
 functional:['Compare how institutions coordinate roles and expectations and how conflicts or unintended consequences challenge their operation.','Institutional records, comparative evidence of routines, sanctions, unintended effects and failures.','A beneficial consequence does not prove that a practice emerged or persists because of that consequence.'],
 interpretive:['Examine how participants construct shared realities and interpret an ambiguous institutional event.','Situated interviews, observation, language use and comparisons of participants’ definitions.','Distinguish participants’ meanings from the analyst’s categories and investigate constraints on interpretation.'],
 ethnomethod:['Record an interaction in a service organization or public setting and trace how participants produce intelligible sequences of action.','Naturally occurring interaction, transcripts of sequential turns, repair practices and participants’ orientations.','Do not impose motivations or categories that cannot be supported by the interactional evidence.'],
 structural:['Compare how classifications or relations organize a cultural system and how variation reveals its underlying arrangements.','Compare relational patterns, classifications, texts and institutional settings.','Structural regularities need historical explanation and should not erase practice, conflict or change.'],
 poststructural:['Trace the historical formation of a category such as deviance, normality, deservingness or expertise.','Archives, discourses, classifications, administrative practices and evidence of contestation.','Genealogy must distinguish documented changes from broad claims about pervasive power; consider material and organizational mechanisms.'],
 critical:['Study an institution promising autonomy or democratic participation while exposing participants to administrative constraint, cultural standardization or unequal power.','Compare its stated commitments, organizational rules, material conditions, participant accounts and mechanisms for contesting decisions.','Do not assume that domination is total or that one normative ideal is uncontested; compare alternative sources of critique and evidence of resistance.'],
 feminist:['Investigate the organization of care, paid work, bodily autonomy or professional recognition across differently situated groups.','Combine institutional records, interviews, time-use evidence and analysis of gendered, racialized and class-based rules.','Avoid treating gender or women as homogeneous and account for historically specific intersections and differences.'],
 race:['Investigate how classifications, property relations, law and collective organization reproduce or challenge racialized inequality.','Historical records, institutional rules, resources and outcomes differentiated by race and other axes of inequality, and community accounts.','Distinguish historically specific racial formations and avoid assuming one mechanism applies across all settings.'],
 postcolonial:['Compare classifications of development, citizenship or expertise across colonial and postcolonial institutions.','Colonial archives, administrative categories, economic relations and accounts from historically subordinated communities.','Neither colonial continuity nor resistance should be presumed; establish actual institutional transformations and internal differences.'],
 bourdieu:['Compare positions, resources and categories of worth within a professional or cultural field.','Map positions and relational resources, observe contests over evaluation, and reconstruct institutional trajectories.','Specify which forms of capital operate and how they are converted; do not infer habitus from outcomes alone.'],
 institutions:['Investigate why organizations adopt similar rules and whether their practices change as a result.','Trace policy adoption, professional networks, historical sequences, regulatory decisions and actual routines.','Separate legitimacy, efficiency, coercion, historical lock-in and strategic conflict as competing explanations.'],
 rational:['Investigate coordination or exchange in a social setting where actors have unequal information and alternatives.','Compare incentives, opportunity structures, networks, strategic choices and observable outcomes.','Preferences, information and constraints need empirical specification rather than being inferred from observed outcomes.'],
 relational:['Trace how a social position or collective identity changes as relationships and networks are reorganized.','Longitudinal tie data, actor trajectories, interactions and evidence of changing institutional relations.','Specify the kinds of relations and mechanisms involved; a relational vocabulary alone establishes no explanation.'],
 systems:['Examine how specialized institutions process communications and respond to pressures from other domains.','Analyze organizational communications, classifications, decision sequences and intersystem coordination.','System boundaries and codes are analytical propositions; test them against empirical overlap, conflict and historical variation.'],
 realism:['Compare the structural conditions that precede an institutional change with the interactions and subsequent outcomes that transform them.','Historical sequences, interviews, institutional rules and evidence for proposed causal mechanisms.','Distinguish mechanisms from observed regularities and consider alternative explanations or countervailing conditions.'],
 sts:['Follow a scientific claim or technical artifact from design and testing through regulatory or institutional adoption.','Laboratory or organizational observation, design documents, funding, classification and controversy records.','Examine material performance and validity as well as social organization; distinguish expertise from authority and participation.'],
 history:['Compare institutional transformations across cases with contrasting sequences of crisis, conflict or reform.','Archival evidence, historical timelines, institutional records and comparative process tracing.','Avoid selecting only cases that fit a proposed path; rule out alternative explanations and account for contingency.'],
 politicaleconomy:['Trace the distribution of value, investment, labor and regulatory authority across a transnational production or financial network.','Trade and financial records, institutional histories, labor arrangements, state policies and ownership networks.','Global relations do not erase local agency or internal variation; distinguish mechanisms of dependence, exchange and political authority.'],
 cultural:['Compare the categories, narratives and interpretive repertoires used to evaluate objects or conduct in different social settings.','Content analysis, ethnography, institutional records, practices of evaluation and reception evidence.','Distinguish shared cultural codes from contested meanings and the distribution of material resources.'],
 conflict:['Investigate conflicts over authority, agenda setting and allocation of public or organizational resources.','Map organizational positions, decision-making records, resource distributions, coalitions and excluded groups.','Do not infer power only from visible outcomes; investigate agenda control, resistance and alternate explanations.'],
 class:['Compare class positions and opportunities in employment, schooling or housing across groups and generations.','Occupational and mobility data, household resources, institutional rules and accounts of class formation.','Different measures capture different dimensions of inequality; distinguish category membership, resources and collective action.'],
 modernity:['Investigate changes in institutions, technologies and everyday life through historically differentiated forms of modernization.','Longitudinal institutional records, social indicators, biographies and comparative historical evidence.','Avoid using a single national or civilizational trajectory as the universal standard of modernity.'],
 knowledge:['Trace how an intellectual category or research claim acquires authority across universities, professions, publishers and publics.','Texts, citations, archival correspondence, organizational positions and histories of classification.','An explanation of the social organization of knowledge is not by itself an evaluation of whether a claim is valid.'],
 french:['Observe a public controversy in which participants invoke competing standards of worth and criticize institutional decisions.','Arguments, justificatory tests, documents, situated observation and records of the outcome.','Attend to differences in access to critique and resources for making interpretations authoritative.'],
 practice:['Follow routine practices and the material arrangements or competencies that make them recurrent.','Observe practices and disruptions; document tools, learned dispositions, rules and shifting coordination.','Recurrence alone does not explain reproduction; identify relevant resources, constraints and historical conditions.'],
 islamic:['Compare historically specific institutions of learning, authority, religious obligation or political organization.','Primary texts in context, institutional histories, legal and scholarly records, and accounts of lived practice.','Distinguish theological and jurisprudential arguments from sociological explanation; avoid treating diverse Islamic traditions as homogeneous.'],
 southasia:['Compare historical institutions of caste, religious identity, political membership and reform with their contemporary transformations.','Primary texts, colonial and postcolonial archives, institutional records and accounts of differentiated communities.','Avoid projecting uniform national or civilizational identities onto diverse regional, caste, class and religious histories.'],
 eastasia:['Investigate how historically specific institutions of family, education, government or intellectual life organize authority and belonging.','Primary texts, institutional histories, contextual comparative research and contemporary social practices.','Distinguish regional intellectual trajectories and avoid treating East Asian societies as a single cultural system.'],
 africa:['Analyze a locally situated debate about development, political membership, land, knowledge or collective life through its own intellectual history.','Regional archives, primary writings, economic and legal arrangements, oral histories and situated scholarship.','Avoid treating the continent as homogeneous or equating African thought with an externally defined development problem.'],
 indigenous:['Investigate how governance, research, land and community institutions determine whose knowledge can be used and by whom.','Community-authorized sources, research governance arrangements, oral histories where appropriate and institutional records.','Respect community authority over knowledge and distinguish locally specific traditions; do not presume permission or interchangeability.'],
 classical:['Reconstruct an argument about justice, authority, association or human conduct within its historical political and intellectual setting.','Read primary texts in context and compare institutional arrangements and competing arguments.','Do not retrospectively attribute modern sociological categories or universal validity to historically situated philosophical projects.'],
 public:['Study how sociological knowledge enters public debate or institutional decision-making and how audiences shape its purposes.','Research and publication records, stakeholder consultations, public arguments and institutional outcomes.','Public significance is not equivalent to scholarly validity; examine unequal access and the autonomy of publics.']
};
const frameFor=f=>inquiryGuides[f.id]||['Compare institutions, social practices and the changing organization of relationships in a concrete case.', 'Historical records, institutional rules, situated observation and actors’ accounts.', 'Check whether the proposed concepts and mechanisms actually fit the particular case.'];
const sentence=s=>/[.!?]$/.test(s||'')?s:s?s+'.':'';
const para=s=>s?'<p>'+e(s)+'</p>':'';
const dossier=(label,body)=>'<section class="dossier-section"><h3>'+e(label)+'</h3>'+body+'</section>';
function primaryConnection(scholar){
 const score=c=>Number(!!c.person.note)*20+Number(!!c.person.work)*8+Number(!!c.item.familyId)*2+(/foundational|director|member|researcher|author/i.test(c.person.role)?1:0)+(c.item.key.startsWith('critical:')?1:0);
 return [...scholar.connections].sort((a,b)=>score(b)-score(a))[0];
}
function peerNames(name,fullOnly=false){
 const scholar=scholars.get(name);if(!scholar)return [];
 const ordered=[primaryConnection(scholar),...scholar.connections];
 const list=[...new Set(ordered.flatMap(c=>c.item.people.map(p=>p.name)))].filter(n=>n!==name);
 return (fullOnly?list.filter(n=>allNames.has(n)):list.sort((a,b)=>Number(!allNames.has(a))-Number(!allNames.has(b)))).slice(0,7);
}
function contextPersonButton(name){
 const t=allNames.get(name);
 return '<button class="related-link" '+(t?'data-tr-person="'+t.id+'"':'data-tr-scholar="'+e(name)+'"')+'>'+e(name)+'</button>';
}
function contextualProfile(name){
 const scholar=scholars.get(name);if(!scholar)return '';
 const connections=scholar.connections,main=primaryConnection(scholar),item=main.item,f=familyFor(item),guide=frameFor(f);
 const works=[...new Set(connections.map(c=>c.person.work).filter(Boolean))];
 const roles=[...new Set(connections.map(c=>c.person.role).filter(Boolean))];
 const notes=[...new Set(connections.map(c=>c.person.note).filter(Boolean))];
 const groups=new Map();
 for(const c of connections){const key=[c.person.role,c.person.note,c.person.work].join('|');if(!groups.has(key))groups.set(key,{person:c.person,items:[]});groups.get(key).items.push(c.item);}
 const schoolReadings=[...new Set([...item.reading,...f.reading])].filter(x=>!works.includes(x)).slice(0,5);
 const links=[...new Set(connections.map(c=>c.item))];
 const head='<div class="profile-head">'+personPortrait({name})+'<div><div class="kicker">Tradition-based theory profile</div><h2>'+e(name)+'</h2><p class="meta">'+e(thinkerMetadata(name).label)+'</p>'+portraitSourceMarkup(name)+'</div></div>';
 const tags='<div class="related-links">'+links.map(i=>itemButton(i)).join('')+'</div>';
 const historical=dossier('Historical conditions',para('Intellectual setting: '+item.name+' · '+item.period+'.')+para(f.origins));
 const formation=dossier('Biographical and intellectual formation',para(name+' is included in this reading pathway as '+roles.join('; ')+'.')+para('The wider institutional ecology of this tradition includes '+f.institutions.replace(/\.$/,'')+'.')+para('This contextual account records intellectual roles and connections; it does not establish individual biographical dates, training or formal membership.'));
 const development=dossier('How the theory developed', notes.map(note=>para(sentence(note))).join('')+para('The relevant theoretical current: '+(item.description||f.commitments))+(works.length?para('Follow the argument in '+works.join('; ')+'.'):para('The readings below provide the broader intellectual context for this contribution.')));
 const legacy=dossier('Circulation and contested legacy',para('Debates in the surrounding tradition: '+f.debatetext)+para('Intellectual encounters: '+f.encounters)+(links.length>1?para('The reading connections on this site also place '+name+' across '+links.map(i=>i.name).join('; ')+'.'):'')); 
 const contemporary=dossier('Thinking with the theory today',para('An investigation inspired by this reading pathway: '+guide[0])+para('The broader tradition has been applied to '+f.today.replace(/\.$/,'')+'.')+para('Consider this question when developing the investigation: '+f.problem));
 const tools='<h3 class="analysis-title">Analytical tools</h3><div class="factgrid">'+[['Central question (tradition)',f.problem],['How to study it',guide[1]],['Critical limit',guide[2]],['Start reading',works[0]||schoolReadings[0]||'See the tradition’s primary reading list.']].map(([k,v])=>'<div class="fact"><b>'+e(k)+'</b>'+e(v)+'</div>').join('')+'</div>';
 const reading=(works.length?'<div class="primary-works"><h3>Primary reading pathway</h3>'+readingsMarkup(works)+'</div>':'')+(schoolReadings.length?'<div class="primary-works"><h3>Readings from the surrounding tradition</h3>'+readingsMarkup(schoolReadings)+'</div>':'');
 const peers=peerNames(name);
 const readAlong=peers.length?'<div class="related"><h3>Read alongside</h3><p class="meta">Thinkers connected to this research current; compare their distinct questions and arguments.</p><div class="related-links">'+peers.map(contextPersonButton).join('')+'</div></div>':'';
 const contributions=dossier('Intellectual contributions and connections','<div class="scholar-note-connections">'+[...groups.values()].map(g=>'<article><div class="eyebrow">'+e(g.person.role)+'</div><h3>'+e(g.items[0].name)+'</h3>'+para(sentence(g.person.note))+'<div class="related-links">'+g.items.map(i=>itemButton(i)).join('')+'</div></article>').join('')+'</div>');
 return head+tags+(notes.length?'<div class="bigclaim">'+e(sentence(notes[0]))+'</div>':'')+historical+formation+development+legacy+contemporary+tools+reading+readAlong+contributions+'<div class="source">Independent synthesis based on the reading connections in Traditions. School-level context and proposed applications are distinguished from individual biographical claims.</div>';
}
const contextualEntries=[...scholars.keys()].filter(n=>!allNames.has(n)).map(name=>({id:'ctx:'+name,name,context:true,...thinkerMetadata(name)})).sort((a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'}));
window.theoryThinkerCatalogue={entries:contextualEntries,fullMeta:Object.fromEntries(T.map(t=>[t.id,thinkerMetadata(canonicalName(t.name))])),profile:contextualProfile,related:name=>peerNames(name,true)};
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
 $tr('profile').addEventListener('click',ev=>{const b=ev.target.closest('[data-tr-open],[data-tr-person],[data-tr-scholar]');if(!b)return;if(b.hasAttribute('data-tr-open'))openEntry(b.dataset.trOpen);else if(b.hasAttribute('data-tr-person'))showPerson(b.dataset.trPerson);else showScholar(b.dataset.trScholar)});
 // First renderProfile occurs in index.html before this enhancement is loaded.
 const total=T.length+contextualEntries.length, fmt=n=>n.toLocaleString('en-US');
 $tr('home-thinker-count').textContent=fmt(total);$tr('thinker-total').textContent=fmt(total);$tr('dossier-total').textContent=fmt(T.length);$tr('context-total').textContent=fmt(contextualEntries.length);
 $tr('thinker-tradition').innerHTML='<option value="">All traditions</option>'+families.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(f=>'<option value="'+e(f.id)+'">'+e(f.name)+'</option>').join('');
 if(typeof renderPeople==='function')renderPeople(true);else renderProfile();
 initialized=true;ensureMode('directory');
}
window.theoryTraditionRoutes={items:all,state,openEntry,openMode(mode,values={}){clearFilters();Object.assign(state,values);state.debate=values.debate??null;state.browse=false;ensureMode(mode);}};
init();
})();

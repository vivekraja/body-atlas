// One case per tab. Only confirmed observations enter the reader.
(()=>{
'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const {makeScene,icon}=AtlasScene, {lookup,systems,sources}=AtlasGuide;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const action=(a,label,cls='text')=>`<button type="button" class="${cls}" data-act="${a}">${label}</button>`;
const pick=(k,label,cls='system')=>`<button data-pick="${k}" class="${cls}">${label}</button>`;
const dialog=$('#modal'), panel=$('#panel'), wide=$('#wide'), pop=$('#popover'), avatar=$('#profile img').src;
const order=['blood','heart','liver','pancreas','kidneys','bladder','thyroid','bones','brain','lungs','gut','whole'];
const statuses={inside:['in','In range'],outside:['out','Outside range'],unknown:['unknown','Unclassified']};
const title=k=>k==='overview'?'Overview':systems[k].title;
const ico=k=>icon(k==='bones'?'vitamins':k);
const badge=r=>`<span class="badge ${statuses[r.status][0]}"><i class="dot"></i>${r.critical?'Critical flag':r.direction && r.status==='outside'?(r.direction==='high'?'High':'Low'):statuses[r.status][1]}</span>`;
const value=r=>esc([r.value,r.unit].filter(Boolean).join(' '));
const provenance=r=>esc([r.date,`Report ${r.report} · p. ${r.page}`].filter(Boolean).join(' · '));
let period=null,fromTable=false,reportPages=[],tagPage=0;
let rows=[],reports=0,demo=false,alias='',picture='',view='atlas',part='overview',tour=false,focusId=-1,q='',filter='',group='',report='',toaster,voice=false;
const scene=makeScene(k=>visit(k,tour&&route().includes(k)));
const getRows=k=>k==='overview'?rows:rows.filter(r=>r.key===k);
const rank=r=>r.critical?0:r.status==='outside'?1:r.status==='unknown'?2:3;
const priority=list=>list.slice().sort((a,b)=>rank(a)-rank(b)||a.id-b.id);
const route=()=>[...new Set(priority(rows).map(r=>r.key))];
const caseName=()=>demo?'Sample case':alias|| (reports?'Private case':'New case');
const stopVoice=()=>{if(voice&&window.speechSynthesis)window.speechSynthesis.cancel()};
function syncSpeech(){
 const toggle=$('#speak');
 toggle.setAttribute('aria-pressed',voice);toggle.querySelector('i').innerHTML=icon(voice?'sound':'mute');
 const control=$('[data-act="voiceControl"]');if(control)control.setAttribute('aria-checked',voice)
}
function speak(){
 stopVoice();if(!voice)return;
 const synth=window.speechSynthesis;
 const v=synth?.getVoices().find(v=>v.localService===true&&/^en\b/i.test(v.lang));
 const failed=()=>{voice=false;syncSpeech();const msg='No local English voice is available. Online voices are disabled.';if($('#voiceInfo'))$('#voiceInfo').textContent=msg;else notify(msg)};
 if(!v||!window.SpeechSynthesisUtterance){failed();return}
 const clip=view==='results'?'All results. Filter the list by system, date, or lab comparison. Select a test to check its source.':view==='doctor'?'Questions for your doctor. Ask which findings matter, how they fit your history, and what needs follow-up.':part==='overview'?'Body Atlas. Explore the model by selecting a label, or start a guided tour from your reviewed results.':rows[focusId]?.guide?.what||systems[part].about;
 try{const m=new SpeechSynthesisUtterance(clip);m.voice=v;m.lang=v.lang;
 m.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))failed()};synth.speak(m);syncSpeech()}
 catch{failed()}
}
function toggleVoice(){
 stopVoice();voice=!voice;syncSpeech();if(voice)speak()
}
function notify(s){const t=$('#toast');t.textContent=s;t.hidden=false;clearTimeout(toaster);toaster=setTimeout(()=>t.hidden=true,3600)}
function close(){if(dialog.open)dialog.close();dialog.replaceChildren();dialog.className=''}
function modal(t,body,cls=''){
 pop.hidden=true;$('.layerbtn').setAttribute('aria-expanded','false');stopVoice();dialog.className=cls;
 dialog.innerHTML=`<div class="dialogtop"><h3 id="dialogTitle" tabindex="-1">${esc(t)}</h3><button class="x" data-act="close" aria-label="Close dialog">${icon('close')}</button></div><div class="dialogbody">${body}</div>`;
 // Replacing the contents of an open dialog removes the focused control. Move focus to the new
 // title so keyboard and screen reader users land at the start of what changed.
 if(!dialog.open)dialog.showModal();else $('#dialogTitle').focus({preventScroll:true});
 dialog.scrollTop=0
}
function profile(){
 $('#profile img').src=picture||avatar;$('#profile strong').textContent=caseName();$('#profile small').textContent=reports?`${rows.length} results`:'No report yet';
 $('.count').textContent=rows.length;$('.count').hidden=!rows.length;
}
function menu(){
 return ['overview',...order.filter(k=>!rows.length||getRows(k).length||k===part)].map((k,i)=>`${i===1?'<h5>Body systems</h5>':''}<button class="system" data-pick="${k}" aria-pressed="${part===k&&view==='atlas'}">${ico(k)}${esc(title(k))}<span>${getRows(k).length||''}</span></button>`).join('')
}
function mapControls(){
 const s=scene.state, focus=part!=='overview'&&part!=='whole';
 const list=part==='overview'?[]:priority(getRows(part)), size=matchMedia('(max-width:650px)').matches?2:3;
 const pages=Math.ceil(list.length/size);
 tagPage=Math.min(tagPage,Math.max(0,pages-1));
 const tagged=list.slice(tagPage*size,tagPage*size+size);
 const step=(k,label)=>pages>1?`<button data-pagekey="${k}" aria-label="${label}" title="${label}">${icon(k==='prev'?'back':'right',15)}</button>`:'';
 $('#focus-tools').innerHTML=(part==='overview'?'':`<div class="focus-title">${action('home',icon('back',15)+'Overview','miniBtn')}${focus&&!s.flat?`<button class="miniBtn" data-c="iso" aria-pressed="${s.isolate}">${icon('focus',15)}${s.isolate?'Show context':'Isolate organ'}</button>`:''}</div>`)
 + (!tagged.length?'':`<div id="tag-row" aria-label="Result tags">${step('prev','Previous tags')}${tagged.map(r=>`<button aria-pressed="${r.id===focusId}" data-detail="${r.id}" title="${esc(r.name)} · ${provenance(r)}">${esc(r.name)}${reports>1?' · '+r.report:''}</button>`).join('')}${step('next','Next tags')}</div>`);
 const b=$('[data-c="pause"]');b.innerHTML=icon(s.paused?'play':'pause');b.title=s.paused?'Resume motion':'Pause motion';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',s.paused);
 b.hidden=s.reduced; $('.controlbar').hidden=s.flat&&s.reduced;
}
function controls(){
 const s=scene.state;
 const toggles={skin:'Body surface',bones:'Skeleton',organs:'Organs',vessels:'Vessels',labels:'Labels',reduce:'Reduced motion'};
 pop.innerHTML=`<h5>${s.flat?'2D illustrations':'Visible layers'}</h5>`+Object.entries(toggles).filter(([k])=>!s.flat||['labels','reduce'].includes(k)).map(([k,v])=>`<button data-c="${k}" role="switch" aria-checked="${k==='reduce'?s.reduced:s.layers[k]}">${v}<b></b></button>`).join('')+action('restore','Restore view','text defaultView')
}
function restore(){
 if(scene.state.isolate)scene.control('iso');
 for(const [k,v] of Object.entries(scene.state.layers))if(!v)scene.control(k);
 scene.control('reset');mapControls();controls();
 if(!pop.hidden)pop.querySelector('.defaultView').focus({preventScroll:true});if(dialog.open)close();
}
function classification(){
 modal('How comparisons work',`<p>${disclaimer}</p>
 <h4>In range</h4><p>The confirmed value fits the lab’s printed reference. This can include a matching qualitative finding.</p>
 <h4>Outside range</h4><p>The value is clearly above, below or different from the printed reference. A lab comparison alone cannot tell you whether treatment is needed.</p>
 <h4>Unclassified</h4><p>Check for a missing or conditional reference, ambiguous units, a boundary crossed by an inequality, or a conflicting lab flag. No substitute range is used.</p>
 <h4>Lab formatting</h4><p>Printed flags and manually marked bold text are shown separately. A bold entry can fall in any comparison category.</p>${refs(['range'])}`)
}
const disclaimer='The counts describe reviewed results against the printed lab ranges. They cannot determine overall health or personal treatment goals.';
const criticalText='A critical flag needs immediate attention. Follow the lab’s urgent instructions and contact the treating clinician or urgent medical service now. For severe symptoms, seek emergency care.';
function alertBox(list){
 const flags=list.filter(r=>r.critical);
 return flags.length?`<div role="alert" class="urgent"><b>${esc(flags.map(r=>r.name).join(', '))}</b><p>${criticalText}</p></div>`:''
}
function home(){
 return `<div class="summary welcome"><div class="meta"><span>${icon('shield',16)}Private workspace</span><span>Local only</span></div>
 <h1>Check a lab report</h1><p>See which results need review and how they relate to the body.</p>
 <div id="drop" class="drop"> <svg height="50" width="58" viewBox="0 0 58 50" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 8h17l8 8v27H14zM31 8v9h8" fill="#113651" stroke="#70e8ff" stroke-width="1.7"/><path d="M5 21v-5h5m36 0h6v5M5 32v5h5m36 0h6v-5M7 26h44" stroke="#58eeec" stroke-width="2"/><path stroke="#87aeda" stroke-width="1.8" d="M20 20h6m-6 12h12m-12 5h7"/></svg>
 <h3>Drop one report here</h3><small>PDF, PNG, JPG, CSV or TXT</small>${action('file',icon('plus',19)+'Choose report','primary')}
 ${action('paste','Paste text or enter results')}</div>
 <div class="how"><strong>${icon('scan',18)} Review every page</strong><p>Verify values, units and ranges. Enter scans and photos by hand.</p>
 <strong>${icon('lock',18)} One person at a time</strong><p>Get permission first. You can cover IDs, addresses, phone numbers and barcodes.</p></div>
 <div class="actions">${action('sample',icon('flask',18)+'Try a sample report','secondary')}${action('explore','Explore anatomy '+icon('arrow',16))}</div></div>`
}
function chart(){
 let n=0;
 const ring=Object.entries(statuses).map(([key,[cls]])=>{
 const x=rows.filter(r=>r.status===key).length*100/rows.length;let offset=n;n+=x;
 return `<circle class="${cls}" cx="56" cy="56" r="47" fill="none" pathLength="100" stroke="var(--hue)" stroke-width="8" stroke-dasharray="${Math.max(0,x-.65)} 100" stroke-dashoffset="${-offset}"/>`
 }).join('');
 return `<div class="chart"><div class="donut"><svg viewBox="0 0 112 112" style="transform:rotate(-90deg)" aria-hidden="true">${ring}</svg><strong>${rows.length}</strong><small>results</small></div><div class="legend">${Object.entries(statuses).map(([key,[cls,label]])=>`<button data-status="${key}"><i class="dot ${cls}"></i>${label}<b>${rows.filter(r=>r.status===key).length}</b></button>`).join('')}</div></div>`
}
function resultList(list){
 return '<div class="sys-results">'+list.map(r=>`<button data-detail="${r.id}"><span>${esc(r.name)}<small>${value(r)}${r.flag?' · '+esc(r.flag):''}</small></span>${badge(r)}${icon('right',15)}</button>`).join('')+'</div>'
}
function summary(){
 if(!rows.length)return home();
 const list=priority(rows).filter(r=>rank(r)<3);
 return `<div class="summary"><div class="meta"><span>${icon('scan',17)}${demo?'Synthetic example':'Case summary'}</span>${action('case','Manage case')}</div><h1>Report overview</h1>
 ${alertBox(rows)}${chart()}<p class="mini">${disclaimer}</p>${action("classification",icon("info",14)+"How comparisons work","explain")}<div class="sep"></div><div class="row"><h3>${list.length?'Review first':'Reviewed findings'}</h3>${action('results','All results '+icon('right',14))}</div>
 ${resultList((list.length?list:rows).slice(0,3))}
 <div class="actions">${action('start',icon('play',16)+'Start guided tour','primary')}${action('explore',icon('compass',18)+'Explore freely','secondary')}
 ${action('clear',demo?'Leave sample':'Clear and start another case')}</div></div>`
}
function organ(){
 const current=getRows(part), sequence=route(),idx=sequence.indexOf(part),info=systems[part],item=rows[focusId];
 const count=current.length;
 const active=tour&&idx>=0, back=active?'prev':item?'systemList':'home';
 const primary=active?'next':item?'systemList':'explore';
 const intro=`<div class="meta"><span>${ico(part)}${active?`Tour · ${idx+1} of ${sequence.length}`:'Body system'}</span>${action('home','Overview')}</div>
 <h1>${esc(info.title)}</h1><p>${esc(info.about)}</p>`;
 const focus=priority(current).filter(r=>rank(r)<3);
 const connections=count?`<div class="row"><h3>${count} result${count===1?'':'s'}</h3>${action('systemTable','See in table '+icon('right',12))}</div>
 ${resultList(priority(current))}
 ${focus.length?`<div class="insight"><h4>${icon('info',15)}What stands out</h4><p>${esc(focus[0].name)} · ${esc(focus[0].reason)} Open the reading to check its context.</p></div>`:''}`:'<p>No reviewed results are linked to this system.</p>';
 const body=item?`<div class="meta"><span>${ico(part)}${esc(info.title)}</span>${action('systemList','All in system '+icon('right',14))}</div><h1>${esc(item.name)}</h1>${record(item,true)}`:intro+connections+'<small>This link can be indirect. The model illustrates anatomy and cannot show your organ function.</small>';
 const nav=item&&!active?`${action('systemList',icon('back',15)+'System','secondary')}${action(fromTable?'returnResults':'systemTable',fromTable?'Back to results':'All results','primary')}`:`${action(back,icon('back',16)+'Back','secondary')}${action(primary,(active?(idx===sequence.length-1?'Doctor notes':'Next'):'Systems')+icon('right',16),'primary')}`;
 return `<div class="flowbody">${body}</div><div class="foot">${nav}</div>`
}
function refreshPanel(mobileJump=false){
 const top=$('#panel');
 top.innerHTML=part==='overview'?summary():organ();top.scrollTop=0;
 const h=top.querySelector('h1');if(h){h.tabIndex=-1;if(mobileJump)h.focus({preventScroll:true})}
 mapControls();speak();
 if(mobileJump&&matchMedia('(max-width:900px)').matches)top.scrollIntoView({block:'start',behavior:scene.state.reduced||scene.state.paused?'instant':'smooth'});
}
function viewPage(tab){
 close();stopVoice();view=tab;pop.hidden=true;$('.layerbtn').setAttribute('aria-expanded','false');
 $('#atlas').hidden=tab!=='atlas';wide.hidden=tab==='atlas';
 all('[data-tab]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
 $('#systems').innerHTML=menu();profile();window.scrollTo(0,0);wide.scrollTop=0;
 if(tab==='atlas'){wide.replaceChildren();scene.resize();scene.focus(part);refreshPanel()}
 else if(!rows.length)wide.innerHTML=`<div class="fullbody"><h1>${tab==='results'?'All results':'Doctor notes'}</h1><p>Review a report first to see this section.</p>${action('home','Open workspace '+icon('arrow'))}</div>`;
 else if(tab==='results')resultsPage();else notes();if(tab!=='atlas')speak()
}
function visit(k,inTour=false,id=-1){
 if(!order.includes(k)&&k!=='overview')return;
 part=k;tour=inTour;focusId=id;tagPage=0;fromTable=false;
 if(id>=0)positionTag(id);
 viewPage('atlas')
}
function positionTag(id){
 const i=priority(getRows(part)).findIndex(r=>r.id===id);
 tagPage=Math.floor(Math.max(0,i)/(matchMedia('(max-width:650px)').matches?2:3))
}
function browse(status='',key='',number='',date=null){
 q='';filter=status;group=key;report=String(number);period=date;viewPage('results')
}
function dates(list=rows){return [...new Set(list.map(r=>r.date||''))]}
function reportHistory(){
 if(!rows.length)return '';
 return `<h3>Report history</h3>${Array.from({length:reports},(_,n)=>{
 const num=n+1,rs=rows.filter(r=>r.report===num),days=dates(rs);
 const pages=reportPages[n]||1;
 const pageRows=Array.from({length:pages},(_,p)=>rs.filter(r=>r.page===p+1));
 return `<section class="collection"><button data-collection="${num}"><span>Report ${num} · ${rs.length} results<small>${days.map(d=>esc(d||'No date printed')).join(' · ')}</small></span>${icon('right',16)}</button><details><summary>Reviewed pages · ${pages}</summary>
 ${pageRows.map((entries,i)=>`<div class="pair"><span>Page ${i+1}</span><strong>${entries.length} results</strong></div>`).join('')}</details></section>`
 }).join('')}`
}
function dateBar(){
 const days=dates();
 if(days.length<2)return '';
 return `<div class="datebar" aria-label="Report dates">${[null,...days].map((d,i)=>`<button data-period="${i}" aria-pressed="${period===d}">${i===0?'All dates':esc(d||'Undated')} <b>${i===0?rows.length:rows.filter(r=>(r.date||'')===d).length}</b></button>`).join('')}</div>`
}
function resultsPage(){
 const options=(obj,v)=>Object.entries(obj).map(([k,label])=>`<option value="${k}" ${k===v?'selected':''}>${esc(label)}</option>`).join('');
 wide.innerHTML=`<section class="fullbody"><div class="meta"><span>${demo?'Synthetic sample':'Reviewed observations'}</span>${action('case','Manage case')}</div><h1>All results</h1>
 ${alertBox(rows)}<p>${disclaimer}</p>
 ${dateBar()}<div class="filters"><label class="search">${icon('search',18)}<input type="search" id="query" autocomplete="off" placeholder="Search tests or units" aria-label="Search results"></label>
 <select id="status" aria-label="Range filter"><option value="">All ranges</option>${options({inside:'In range',outside:'Outside range',high:'Above range',low:'Below range',unknown:'Unclassified',flag:'Printed flag',bold:'Bold in report',critical:'Critical flag',history:'Has history'},filter)}</select>
 <select id="system" aria-label="System"><option value="">All systems</option>${options(Object.fromEntries(order.filter(k=>getRows(k).length).map(k=>[k,title(k)])),group)}</select>
 ${reports>1?`<select id="report" aria-label="Report"><option value="">All reports</option>${options(Object.fromEntries(Array.from({length:reports},(_,i)=>[i+1,'Report '+(i+1)])),report)}</select>`:''}</div>
 <div class="row"><p class="mini" id="matches" role="status"></p>${action("resetFilters","Clear filters")}</div><div id="table"></div></section>`;
 $('#query').value=q;
 $('.filters').oninput=()=>{q=$('#query').value;filter=$('#status').value;group=$('#system').value;report=$('#report')?.value||'';table()};table()
}
function table(){
 const found=rows.filter(r=>(period===null||(r.date||'')===period)&&(!filter||r.status===filter||(['high','low'].includes(filter)&&r.status==='outside'&&filter===r.direction)||(filter==='bold'&&r.bold)||(filter==='history'&&(r.previous||hasRepeat(r)))||(filter==='critical'&&r.critical)||(filter==='flag'&&r.flag))&&(!group||group===r.key)&&(!report||+report===r.report)&&[r.name,r.unit,r.value,r.guide?.label,r.date,r.flag,title(r.key)].join(' ').toLowerCase().includes(q.toLowerCase().trim()));
 $('#matches').textContent=`${found.length} of ${rows.length} reviewed results`;
 $('#table').innerHTML=`<div class="tableheader"><span>Test &amp; date</span><span>Result</span><span>Lab range</span><span>Comparison</span><span>Page</span></div>`+found.map(r=>`<button class="tr" data-detail="${r.id}"><span>${r.bold?"<strong>"+esc(r.name)+"</strong>":esc(r.name)}<small>${provenance(r)}${r.bold?" · Bold":""}</small></span><span>${value(r)}<small>${esc(r.flag)}</small></span><span>${esc(r.range||'—')}</span><span>${badge(r)}</span><span>${r.page}</span></button>`).join('')+(!found.length?'<p class="empty">No results match the current filters.</p>':'')
}
function refs(keys){
 return '<div class="refs">'+[...new Set(keys)].filter(k=>Object.hasOwn(sources,k)).map(k=>`<p>${esc(sources[k][0])}<small class="url">${esc(sources[k][1])}</small></p>`).join('')+'</div>'
}
function gauge(r){
 if(r.status==='unknown'||!/^[-+]?\d+(\.\d+)?$/.test(r.value))return '';
 const m=/^(-?\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(-?\d+(?:\.\d+)?)$/i.exec(r.range.replace(/^\(([^()]+)\)$|^\[([^\[\]]+)\]$/,'$1$2'));
 if(!m||+m[2]<=+m[1])return '';
 const pos=20+60*(+r.value-m[1])/(m[2]-m[1]);
 if(!Number.isFinite(pos)||pos<0||pos>100)return '';
 return `<div class="gauge ${statuses[r.status][0]}" aria-hidden="true"><div class="track" style="--l:20%;--r:80%;--p:${pos}%"><b></b><i></i></div><div class="scale"><span style="left:20%">${m[1]}</span><span style="left:80%">${m[2]}</span></div></div>`
}
// Exact matching only. Never mix units or systems when linking readings.
const measurementKey=r=>JSON.stringify([r.key,r.name.toLowerCase(),r.unit]);
const occurrences=new Map();
function hasRepeat(r){return occurrences.get(measurementKey(r))>1}
function history(r){
 // Match strictly by source name, unit and user-confirmed system. Retain report order.
 const related=hasRepeat(r)?rows.filter(x=>measurementKey(x)===measurementKey(r)):[];
 return (r.previous?`<p>Printed previous reading <strong>${esc(r.previous)}</strong></p>`:'')+(related.length>1?`<h4>Readings in upload order</h4>${related.map(x=>`<div class="pair"><span>${provenance(x)}</span><strong>${value(x)}</strong></div>`).join('')}<p class="mini">Confirm the specimen, method, laboratory and dates before comparing.</p>`:'')
}
function detail(id){
 const r=rows[id];if(!r)return;
 if(view==='atlas'){
 if(part!==r.key)visit(r.key,tour&&route().includes(r.key),id);
 else{focusId=id;positionTag(id);refreshPanel(true)}
 return
 }
 modal(r.name,record(r,false))
}
function record(r,inline){
 const g=r.guide;
 return `<div class="record">${alertBox([r])}
 <div class="valuebox"><div class="row"><span class="mini">${provenance(r)}</span>${badge(r)}</div>
 <div class="value"><b>${esc(r.value)}</b> ${esc(r.unit)}</div><div class="range">Lab reference <strong>${esc(r.range||'Unspecified')}</strong></div>
 ${gauge(r)}${r.bold?'<p class="mini"><strong>Bold in the original</strong> · Marked during review</p>':''}${r.flag?`<p>Lab flag <b>${esc(r.flag)}</b></p>`:''}<p class="mini">${esc(r.reason)}</p></div>
 ${r.source?`<details class="audit" ${inline?"":"open"}><summary>Source line · Report ${r.report} · p. ${r.page}</summary><pre>${esc(r.source)}</pre><p class="mini">${r.changed?.length?'Changed during review: '+esc(r.changed.join(', '))+'.':'Fields are as read from this line.'} Compare with the original report.</p></details>`:'<p class="mini audit">Entered by hand during review. No source line was kept.</p>'}
 ${history(r)}
 <p>${r.status==='unknown'?'Ask the lab to clarify the applicable comparison.':r.status==='outside'?'Ask how this finding fits your symptoms and other results. A flag alone does not establish a diagnosis.':'This matches the printed reference. Discuss symptoms even when the result is in range.'}</p>
 ${g?`<h4>What it measures</h4><p>${esc(g.what)}</p><details ${r.status==='outside'?'open':''}><summary>${r.key==='bladder'?'How findings may vary':'Higher and lower findings'}</summary>${r.key==='bladder'?'':'<h4>Higher</h4>'}<p>${esc(g.high)}</p>${r.key==='bladder'?'':'<h4>Lower</h4>'}<p>${esc(g.low)}</p></details>
 <div class="step"><h4>${icon('check',16)}Practical step</h4><p>${esc(g.step)}</p></div>`:'<div class="insight"><h4>Check the test name</h4><p>This test has no matched guide. Ask what it measures and whether any action is needed.</p></div>'}
 <small>Personal goals can differ from lab ranges. Check with a clinician before changing medicines or supplements.</small>
 <details><summary>Sources &amp; context</summary>${refs([...(g?.refs||[]),'range'])}</details>
 ${inline?`<details><summary>Connection to this report</summary><p>${esc(systems[r.key].about)}</p></details>`:`<button class="secondary" data-locate="${r.id}">${ico(r.key)}View ${esc(title(r.key))} in atlas</button>`}</div>`
}
function notes(){
 const attention=priority(rows).filter(r=>rank(r)<3);
 const outside=rows.filter(r=>r.status==='outside'),unclear=rows.filter(r=>r.status==='unknown');
 const repeat=rows.find(r=>r.previous||hasRepeat(r));
 const prompts=[];
 if(outside.length)prompts.push([`What does the ${outside[0].name} result mean for me?`,'Ask which findings need follow-up, whether the collection conditions mattered and when to retest.',outside[0]]);
 if(unclear.length)prompts.push([`Which reference applies to ${unclear[0].name}?`,'Confirm the printed value, units, test method and any reference specific to your situation.',unclear[0]]);
 if(repeat)prompts.push([`Can we compare my ${repeat.name} readings?`,'Ask whether both measurements used a comparable method, specimen type and unit.',repeat]);
 if(!outside.length&&!unclear.length)prompts.push(['How do these findings fit my symptoms?','Bring any symptoms or concerns even when every reviewed result falls within range.']);
 prompts.push(['Which targets apply to me?','Discuss the difference between a personal goal and the interval printed by this laboratory.']);
 wide.innerHTML=`<div class="fullbody"><div class="meta"><span>${demo?'Sample visit':'Visit preparation'}</span>${action('case','Manage case')}</div><h1>Questions for your doctor</h1>
 ${alertBox(rows)}<p>${disclaimer}</p>
 <div class="questions">${prompts.map(([question,why,r],i)=>`<article><i>0${i+1}</i><div><strong>${esc(question)}</strong><p>${esc(why)}</p>${r?`<button class="text" data-detail="${r.id}">${value(r)} · ${provenance(r)} ${icon('right',15)}</button>`:''}</div></article>`).join('')}</div>
 ${attention.length?`<h3>Findings to discuss · ${attention.length}</h3>${resultList(attention)}`:''}
 <div class="step"><h4>Habits and supplements</h4><p>Bring a list of medicines, vitamins and supplements. Ask whether they affect these tests, what evidence supports their use, and which interactions matter for you. Discuss any changes with a clinician.</p></div>
 <div class="insight"><h4>When to seek care</h4><p>${criticalText} Check the original for instructions even if the viewer found no alert.</p></div>
 <details><summary>Further reading</summary>${refs(['range','sup','emergency'])}</details>
 <div class="foot">${action(tour?'last':'results',tour?'Back to tour':'All results','secondary')}${action('home','Back to overview','primary')}</div></div>`
}
let revision=0;
function caseFile(){
 modal('Case file',`<div class="portrait"><img src="${picture||avatar}" width="68" height="68" alt="Case portrait"><div><h3>${esc(caseName())}</h3>${rows.length} reviewed results · ${reports} report${reports===1?'':'s'}</div></div>${reportHistory()}
 ${demo?'<p>This is a synthetic example. Clear it before opening a real report.</p>':`<div class="identity"><label>Optional name or initials<input id="alias" type="text" autocomplete="off" maxlength="36" value="${esc(alias)}"></label><label>Optional portrait<input id="portrait" type="file" accept="image/jpeg,image/png"></label>${action('savecase','Save for this session','secondary')}</div>
 <div class="sep"></div>${reports?`<p>Only add a follow-up for the same person. To check someone else, clear this case first.</p>${action('follow','Add same-person report','primary')}`:action('file','Open report','primary')}`}
 <p class="mini">This tab holds one case in memory. Clearing it removes the app’s copy and leaves the original files on your device.</p>
 ${action('clear','Clear case and start over','secondary')}`)
}
async function saveCase(){
 const newName=$('#alias').value.trim(),photo=$('#portrait').files[0],rev=revision;
 let img=picture;
 if(photo){
 try{
 const bytes=new Uint8Array(await photo.slice(0,3).arrayBuffer());
 if(bytes[0]!==137&&bytes[0]!==255)throw Error();
 const doc=await AtlasDocuments.open(photo);
 try{img=(await doc.page(1)).image}finally{await doc.close()}
 }catch{if(rev===revision&&$('#portrait')){$('#portrait').setCustomValidity('Choose a valid PNG or JPEG portrait.');$('#portrait').reportValidity();$('#portrait').onchange=()=>$('#portrait').setCustomValidity('')}return}
 }
 if(rev!==revision||!$('#alias'))return;
 alias=newName;picture=img;profile();close()
}
function reset(){
 revision++;window.AtlasIntake?.cancel();stopVoice();voice=false;
 for(const [k,v] of Object.entries(scene.state.layers))if(!v)scene.control(k);
 $('#speak').setAttribute('aria-pressed','false');$('#speak i').innerHTML=icon('mute');
 $('#toast').hidden=true;rows=[];reports=0;reportPages=[];period=null;fromTable=false;occurrences.clear();demo=false;alias=picture=q=filter=group=report='';visit('overview')
}
function commit(entries,sample=false,pages=1){
 if(!entries.length||demo||sample&&rows.length)return;
 if(sample){alias=picture='';demo=true}
 reports++;reportPages.push(pages);
 for(const entry of entries){
 const g=lookup(entry.name,entry.unit);
 const key=order.includes(entry.system)?entry.system:g?.key||'whole';
 const signature=measurementKey({...entry,key});
 occurrences.set(signature,(occurrences.get(signature)||0)+1);
 rows.push({...entry,id:rows.length,report:reports,guide:g&&g.key===key?g:null,key,...AtlasParser.classify(entry)})
 }
 visit('overview');
 if(matchMedia('(max-width:900px)').matches)panel.scrollIntoView({block:'start'})
}
function explore(){
 modal('Explore the body',`<div class="explore">${order.map(k=>pick(k,ico(k)+esc(title(k))+`<small>${getRows(k).length||''}</small>`+icon('right',16),'')).join('')}</div>`)
}
function settings(){
 const s=scene.state;
 modal('Display & privacy',`<h5>Settings</h5>
 <button role="switch" data-c="reduce" aria-checked="${s.reduced}">Reduced motion<b></b></button>
 <button role="switch" data-act="voiceControl" aria-checked="${voice}">On-device narration<b></b></button>
 <p class="mini" id="voiceInfo" role="status">Uses a local English voice for general explanations. Uploaded values, source text and names are excluded.</p>
 <div class="insight"><h4>${s.flat?'2D illustrations':'Interactive 3D'}</h4><p>${s.flat?'WebGL 2 is unavailable. Use the labels or system list to open the illustrations.':'Drag to rotate and pinch or scroll to zoom. When the model has keyboard focus, use the arrow keys, plus, minus and Home.'}</p>
 ${action('restore','Restore view and layers')}</div>
 <details><summary>Model and software</summary><p>Illustrative anatomy for education. The model does not use personal imaging. This local viewer has no clinical validation.</p><p class="mini">Three.js r174 · PDF.js 5.4.296 · Inter · IBM Plex Mono · adapted MakeHuman base mesh. Notices are embedded in the file.</p></details>
 ${action('privacy','Privacy details')}${action('sources','Guide & sources')}${action('clear','Clear case','secondary')}`)
}
const actions={
 classification,restore,voiceControl:toggleVoice,
 last:()=>visit(route().includes(part)?part:route().at(-1),true),
 resetFilters:()=>browse(),systemTable:()=>browse('',part),returnResults:()=>viewPage('results'),
 systemList:()=>{focusId=-1;refreshPanel(true)},
 home:()=>visit('overview'),close,case:caseFile,savecase:saveCase,
 file:()=>window.AtlasIntake.pick(),paste:()=>window.AtlasIntake.paste(),sample:()=>window.AtlasIntake.sample(),
 follow:()=>modal('Add a follow-up',`<p>Use only a report belonging to <strong>${esc(caseName())}</strong>. The app cannot verify identity. Add each file once.</p><div class="actions">${action('file','Same person · Choose file','primary')}${action('paste','Same person · Enter text','secondary')}${action('case','Back')}</div>`),
 clear:()=>modal('Clear this case?',`<p>This removes the reports, portrait and case label from this session. Reopen the original files to recover them.</p><div class="actions">${action('erase','Clear case','primary')}${action('close','Keep working','secondary')}</div>`),erase:reset,
 start:()=>visit(route()[0],true),prev:()=>{const prev=route()[route().indexOf(part)-1];prev?visit(prev,true):visit('overview')},
 next:()=>{const next=route()[route().indexOf(part)+1];next?visit(next,true):viewPage('doctor')},
 results:()=>browse(),explore,menu:()=>modal('Body systems',menu()+action('case','Case file')+action('sources','Sources')),
 speak:toggleVoice,
 layers:()=>{controls();pop.hidden=!pop.hidden;$('.layerbtn').setAttribute('aria-expanded',!pop.hidden)},settings,
 privacy:()=>modal('Private by design',`<p>Body Atlas reads files in this tab. It has no server, account, tracking or saved case database. Source addresses are shown as text. Reports and portraits stay out of voice narration.</p><p>The app blocks outbound connections. During local tests it loaded no external resources. It cannot control what your browser, its extensions or your device do with what is on screen.</p><p>Use a trusted, updated browser with translation, cloud spellcheck and untrusted extensions disabled. Close the tab after clearing a case, especially on a shared device.</p><p>Only open files you trust. This app cannot verify identity, track consent or securely erase your original files.</p>${action('case','Manage case','secondary')}`),
 sources:()=>modal('Guide & sources',`<p>${disclaimer}</p><p>Confirm all findings against the original, including any urgent instructions. An unclassified row may have a missing, conflicting or conditional reference. Only some test names have a matched guide.</p><p>${criticalText}</p><p>Source addresses are shown as plain text to keep this file offline.</p>${refs(Object.keys(sources))}`)
};
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!e.target.closest('#popover,.layerbtn')){pop.hidden=true;$('.layerbtn').setAttribute('aria-expanded','false')}
 if(!b||b.disabled)return;
 const d=b.dataset;
 if(d.c){
 const layer=pop.contains(b),iso=d.c==='iso';
 scene.control(d.c);mapControls();controls();
 if(layer)pop.querySelector('[data-c="'+d.c+'"]')?.focus({preventScroll:true});
 if(iso)$('#focus-tools [data-c="iso"]')?.focus({preventScroll:true});
 if(d.c==='reduce'&&dialog.open)b.setAttribute('aria-checked',scene.state.reduced)
 }
 else if(d.period!==undefined){
 period=+d.period===0?null:dates()[+d.period-1];
 all('[data-period]').forEach(el=>el.setAttribute('aria-pressed',el===b));table()
 }
 else if(d.collection)browse('','',d.collection);
 else if(d.pagekey){
 const count=Math.ceil(getRows(part).length/(matchMedia('(max-width:650px)').matches?2:3));
 tagPage=(tagPage+(d.pagekey==='next'?1:-1)+count)%count;mapControls();
 $('[data-pagekey="'+d.pagekey+'"]')?.focus({preventScroll:true})
 }
 else if(d.locate!==undefined){
 const r=rows[+d.locate],returning=view==='results';if(r){visit(r.key,false,r.id);fromTable=returning;if(returning)panel.innerHTML=organ()}
 }
 else if(d.pick)visit(d.pick,tour&&route().includes(d.pick));
 else if(d.tab)d.tab==='results'?browse():viewPage(d.tab);
 else if(d.status)browse(d.status);
 else if(d.detail!==undefined)detail(+d.detail);
 else if(d.act&&Object.hasOwn(actions,d.act))actions[d.act]()
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!pop.hidden){actions.layers();$('.layerbtn').focus()}});
dialog.addEventListener('close',()=>{if(!dialog.open){dialog.replaceChildren();dialog.className='';window.AtlasIntake?.cancel()}});
window.addEventListener('pagehide',reset);
$('#anatomy').addEventListener('atlasflat',()=>{mapControls();controls()});
matchMedia('(max-width:650px)').addEventListener?.('change',()=>{if(focusId>=0)positionTag(focusId);mapControls()});
all('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
$('#dust').innerHTML=Array.from({length:43},(_,i)=>`<b style="left:${i*83%100}%;top:${i*49%100}%;animation-delay:-${i/2}s"></b>`).join('');
globalThis.AtlasReader={esc,action,modal,close,notify,commit,order,title,hasCase:()=>!!reports,prior:()=>rows.slice(),criticalText};
visit('overview');
})();



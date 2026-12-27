// Separate drafts from reviewed data. No local storage, external services or patient identifiers required.
(()=>{
'use strict';
const $=s=>document.querySelector(s), dlg=$('#modal');
const {esc,action,modal,close,notify,commit,order,title,hasCase,prior,criticalText}=AtlasReader;
const {classify,parse}=AtlasParser;
const fields={name:'Test / specimen',value:'Reading',unit:'Unit',range:'Lab reference',flag:'Flag',date:'Date',previous:'Previous'};
const example=`Test,Value,Unit,Range,Flag,Date,Previous
Hemoglobin,13.9,g/dL,12.0-16.0,,2025-01-01,13.6
Platelet count,225,10^3/µL,150-450,,2025-01-01,
Fasting glucose,106,mg/dL,70-99,H,2025-01-01,101
LDL-C,129,mg/dL,<100,H,2025-01-01,
TSH,2.10,mIU/L,0.4-4.0,,2025-01-01,
ALT,24,U/L,7-45,,2025-01-01,
Serum creatinine,0.88,mg/dL,0.60-1.10,,2025-01-01,
Urine protein,Negative,,Negative,,2025-01-01,
Urine colour,Yellow,,,,2025-01-01,`;
let draft=null,epoch=0,escapeUntil=0;
function cancel(){
 epoch++;escapeUntil=0;
 if(draft){const d=draft;draft=null;d.pages=[];d.current=null;void d.doc.close()}
}
function fail(s){cancel();modal('Check the file',`<p>${esc(s)}</p>${action('paste','Enter results by hand','primary')}${action('close','Cancel')}`)}
function paste(){
 cancel();modal('Enter lab results',`<p>Paste text for one person, or start with an empty row. Use one test per line. CSV and tab-separated tables work best with column names.</p>
 <textarea id="pastebox" spellcheck="false" aria-label="Report text" autocomplete="off" placeholder="Test,Value,Unit,Range,Flag,Date,Previous" maxlength="80001"></textarea>
 <div class="actions"><button class="primary" data-draft="read">Review text</button><button class="secondary" data-draft="manual">Start with an empty row</button></div>`)
}
const textDoc=text=>({count:1,page:async()=>({text,image:''}),close:()=>{}});
function pick(){
 const v=epoch,input=document.createElement('input');input.type='file';input.multiple=true;input.accept='.pdf,.png,.jpg,.jpeg,.txt,.csv,.tsv';
 input.onchange=()=>{if(v===epoch&&input.files?.length)loadFiles([...input.files])};input.click()
}
async function loadFiles(files){
 if(files.length>32)return fail('Choose one PDF or up to 32 images of the same report.');
 if(files.length>1&&!files.every(f=>/\.(png|jpe?g)$/i.test(f.name)))return fail('Open one PDF or text report at a time. Select multiple images only for pages of one report.');
 cancel();const v=epoch;
 modal('Opening locally','<p role="status">Reading this file on your device…</p>');
 try{
 let doc;
 if(files.every(f=>/\.(png|jpe?g)$/i.test(f.name))){
 doc={count:files.length,async page(n){
 const f=files[n-1],sig=new Uint8Array(await f.slice(0,2).arrayBuffer());
 if(sig[0]!==137&&sig[0]!==255)throw Error('Choose valid PNG or JPEG images.');
 const image=await AtlasDocuments.open(f);
 try{return await image.page(1)}finally{await image.close()}
 },close(){}}
 }else if(/\.(txt|csv|tsv)$/i.test(files[0].name)){
 if(files[0].size>240000)throw Error('Split the text into smaller files before opening it.');
 // Never silently replace an invalid byte in a reading, sign, unit or range.
 let t;
 try{t=new TextDecoder('utf-8',{fatal:true}).decode(await files[0].arrayBuffer())}
 catch{throw Error('Could not read this file as UTF-8. Save a UTF-8 text copy or paste the readings for review.')}
 if(!t.trim()||t.includes('\0'))throw Error('Use nonempty UTF-8 text.');doc=textDoc(t)
 }else doc=await AtlasDocuments.open(files[0]);
 if(v!==epoch||!dlg.open){await doc.close();return}
 begin(doc)
 }catch(e){if(v===epoch&&dlg.open)fail(e.message)}
}
function begin(doc,manual=false){
 cancel();draft={doc,pages:[],i:0,current:null,manual};page(0)
}
async function page(i){
 const d=draft,v=epoch;d.i=i;
 modal(`Review · Page ${i+1} of ${d.doc.count}`,'<p role="status">Preparing a local preview…</p>');
 try{
 const pageView=await d.doc.page(i+1);
 if(v!==epoch||!dlg.open)return;
 d.current=pageView;
 if(!d.pages[i]){
 const t=pageView.text||'';
 if(t.length>80000)throw Error('This page exceeds 80,000 characters. Split it before review.');
 const data=parse(t);
 if(data.rows.length>350)throw Error('Split pages longer than 350 results before review.');
 d.pages[i]={...data,date:'',blank:false};
 // Remember what was read before any correction, so a later view can show what the reviewer changed.
 for(const r of data.rows)r.origin=Object.fromEntries(Object.keys(fields).map(k=>[k,String(r[k]??'').trim()]));
 if(!data.rows.length&&(!t||d.manual))data.rows.push({})
 }
 review()
 }catch(e){if(v===epoch&&dlg.open)fail(e.message)}
}
function rowHTML(r,i){
 const opts=order.map(k=>`<option value="${k}" ${r.system===k?'selected':''}>${esc(title(k))}</option>`).join('');
 return `<div class="editrow" data-index="${i}">
 ${Object.entries(fields).map(([key,label])=>`<label>${label}<input data-field="${key}" value="${esc(r[key])}" autocomplete="off" autocorrect="off" spellcheck="false"></label>`).join('')}
 <label>System<select data-field="system"><option value="">Auto</option>${opts}</select></label>
 <div class="srcline">${r.source?'Read from: <code>'+esc(r.source.length>300?r.source.slice(0,300)+'…':r.source)+'</code>':'Added by hand. No source line.'}</div>
 <div class="reviewline"><span class="linehint"></span><label class="emphasis"><input type="checkbox" data-field="bold" ${r.bold?"checked":""}> Bold in report</label><button data-draft="remove" aria-label="Remove row ${i+1}">Remove</button></div></div>`
}
function review(){
 escapeUntil=0;
 const d=draft,p=d.pages[d.i],{text,image}=d.current;
 const hasText=!!text?.trim(), final=d.i===d.doc.count-1;
 modal(`Review · Page ${d.i+1} of ${d.doc.count}`,`<div class="checkgrid"><div class="original">
 <div class="row"><h3>Source page</h3>${image?'<button data-draft="zoom" class="text">Zoom preview</button>':''}</div>
 ${/\b(critical|panic|urgent|alert|HH|LL)\b/i.test(text||'')?'<p role="alert" class="warning">Possible alert text on this page. Check the original for urgent instructions and copy any critical flags into the Flag field.</p>':''}
 ${!hasText&&image?'<p class="warning">No readable text layer. Enter every result by hand, including any urgent flags.</p>':''}
 ${image?`<div class="preview"><img alt="Preview of report page ${d.i+1}" src="${image}"></div>`:''}
 ${p.ignored.length?`<details open><summary>${p.ignored.length} lines outside the table</summary><pre>${esc(p.ignored.join('\n'))}</pre></details>`:''}
 ${hasText?`<details ${!image?'open':''}><summary>Original text</summary><pre>${esc(text)}</pre></details>`:''}
 <p class="mini">Compare against your original file. Some fonts, columns, annotations and forms may be missing from the preview. Follow any urgent lab instructions immediately.</p></div>
 <div class="editarea"><h3>Check each result</h3><p class="mini" id="reviewSummary" role="status"></p><p class="mini">Correct any missed signs, units and flags. Add missing findings. Remove headings and duplicates. Include the specimen in ambiguous test names.</p>
 <label class="date">Collection date for undated rows on this page<input id="pageDate" autocomplete="off" placeholder="As printed, if known" value="${esc(p.date)}"></label>
 <div id="entries">${p.rows.map(rowHTML).join('')}</div>
 <button data-draft="add" class="secondary">+ Add finding</button>
 </div></div><div class="verify">
 <div class="confirmline"><label><input type="checkbox" id="confirm"> <span id="confirmText"></span></label><label id="extraLabel" hidden><input type="checkbox" id="extra"> I checked the repeated entries and kept only separate measurements.</label></div>
 <div id="interlock" role="alert"></div>
 <div class="row"><button class="text" data-draft="back">${d.i?'Previous page':'Discard'}</button><button data-draft="approve" class="primary" disabled>${final?'View summary':'Confirm & next page'}</button></div></div>`,'review');
 update();
}
function allEntries(){
 // Each entry carries its source line and the names of fields changed in review. Memory only.
 return draft.pages.flatMap((p,i)=>p.rows.map(r=>{
 const data=Object.fromEntries(Object.keys(fields).map(k=>[k,String(r[k]??'').trim()]));
 if(!data.date)data.date=p.date.trim();
 const changed=r.origin?Object.keys(fields).filter(k=>data[k]!==r.origin[k]).map(k=>fields[k]):[];
 if(r.origin&&r.system)changed.push('System');
 if(r.origin&&r.bold)changed.push('Bold in report');
 return {...data,bold:!!r.bold,system:r.system||'',page:i+1,source:r.source||'',changed}
 }))
}
// A browser can fill inputs without delivering input events. Check visible fields
// again before navigating or committing and invalidate approval if they differ.
function syncVisible(){
 const p=draft.pages[draft.i];
 let edited=false;
 if($('#pageDate').value!==p.date){p.date=$('#pageDate').value;edited=true}
 for(const el of dlg.querySelectorAll('#entries [data-field]')){
 const r=p.rows[+el.closest('.editrow').dataset.index],k=el.dataset.field;
 const v=k==='bold'?el.checked:el.value;
 if((r[k]??(k==='bold'?false:''))!==v){r[k]=v;edited=true}
 }
 if(edited)$('#confirm').checked=$('#extra').checked=false;
 return edited
}
function update(){
 const d=draft,p=d.pages[d.i],old=prior(),entries=allEntries(),seen=new Set(),repeats=new Set(),critical=[];
 for(const r of [...old,...entries]){
 const k=JSON.stringify([r.name.toLowerCase(),r.value,r.unit,r.date]);
 if(seen.has(k))repeats.add(k);seen.add(k)
 }
 let missing=false,repeat=false,noRange=0,checkRange=0,doubtful=0;
 p.rows.forEach((r,i)=>{
 const a=classify(r),suggestion=AtlasGuide.lookup(r.name||'',r.unit||'');
 const key=JSON.stringify([(r.name||'').trim().toLowerCase(),(r.value||'').trim(),(r.unit||'').trim(),r.date?.trim()||p.date.trim()]);
 const repeated=repeats.has(key);repeat=repeat||repeated;
 if(!r.name?.trim()||!r.value?.trim())missing=true;
 if(a.critical)critical.push(i+1);
 const el=$('[data-index="'+i+'"] .linehint');
 const hasRange=!!(r.range||'').trim();
 if(a.status==='unknown'){if(hasRange)checkRange++;else noRange++}
 const warning=AtlasParser.reviewWarning(r);
 if(warning)doubtful++;
 el.textContent=[warning,repeated?'Possible duplicate':'',a.critical?'Critical flag':'',title(r.system||suggestion?.key||'whole'),a.status==='unknown'?(hasRange?'Check range':'No range read'):a.status==='inside'?'In range':'Outside range'].filter(Boolean).join(' · ');
 el.className='linehint '+(a.critical||repeated||warning?'warning':'')
 });
 const count=(n,one,many)=>n?n+' '+(n===1?one:many):'';
 $('#reviewSummary').textContent=[(count(p.rows.length,'result','results')||'0 results')+' on this page',count(noRange,'with no range read','with no range read'),count(checkRange,'with a range to check','with a range to check'),count(doubtful,'to double-check','to double-check')].filter(Boolean).join(' · ')+(noRange||checkRange?'. Rows without a comparable range stay unclassified.':'.');
 $('#confirmText').textContent=`These pages belong to one person${old.length?', the same as this open case':''}. I checked ${p.rows.length?p.rows.length+' result'+(p.rows.length===1?'':'s')+' on this page against the original':'that this page has no new results to add'}.`;
 $('#extraLabel').hidden=!repeat;
 const block=missing?'Every row needs a test and a reading. Remove unused rows.':!entries.length&&d.i===d.doc.count-1?'Add at least one finding to the report.':'';
 $('#interlock').textContent=[critical.length?criticalText:'',block].filter(Boolean).join(' ');
 $('[data-draft="approve"]').disabled=!!block||!$('#confirm').checked||(repeat&&!$('#extra').checked)
}
dlg.addEventListener('input',e=>{
 if(!draft||!$('#entries'))return;
 escapeUntil=0;
 const el=e.target;
 if(el.id==='confirm'||el.id==='extra'){update();return}
 const p=draft.pages[draft.i];
 if(el.id==='pageDate')p.date=el.value;
 else if(el.dataset.field){
 const edited=p.rows[+el.closest('.editrow').dataset.index];edited[el.dataset.field]=el.dataset.field==='bold'?el.checked:el.value;
 // The reviewer has now looked at this row, so the parser's own doubt no longer applies.
 if(el.dataset.field==='name'||el.dataset.field==='value')delete edited.check
 }
 $('#confirm').checked=$('#extra').checked=false;update()
});
dlg.addEventListener('click',e=>{
 const b=e.target.closest('button[data-draft]');if(!b||b.disabled)return;
 const a=b.dataset.draft;
 if(a==='manual'||a==='read'){
 const t=a==='manual'?'':$('#pastebox').value;
 if(a==='read'&&!t.trim()){$('#pastebox').focus();return}
 begin(textDoc(t),a==='manual');return
 }
 if(!draft)return;
 const d=draft,p=d.pages[d.i];
 if(a!=='zoom'){
 escapeUntil=0;
 const edited=syncVisible();
 if(a==='approve'){
 update();
 if(edited)$('#interlock').textContent+=' Review the changed fields and confirm this page again.';
 if(b.disabled)return
 }
 }
 if(a==='zoom'){$('.preview').classList.toggle('zoomed');b.textContent=$('.preview').classList.contains('zoomed')?'Fit preview':'Zoom preview'}
 if(a==='back'){if(d.i)page(d.i-1);else{cancel();close()}}
 if(a==='remove'){
 const y=dlg.scrollTop,at=+b.closest('.editrow').dataset.index;p.rows.splice(at,1);review();dlg.scrollTop=y;
 // Keep keyboard focus where the reviewer was working.
 const next=dlg.querySelectorAll('[data-draft="remove"]');(next[Math.min(at,next.length-1)]||$('[data-draft="add"]')).focus({preventScroll:true})
 }
 if(a==='add'){
 if(p.rows.length>=350){$('#interlock').textContent='Split pages longer than 350 results.';return}
 p.rows.push({});$('#entries').insertAdjacentHTML('beforeend',rowHTML({},p.rows.length-1));$('#confirm').checked=$('#extra').checked=false;update();$('.editrow:last-child input').focus()
 }
 if(a==='approve'){
 if(d.i+1<d.doc.count){page(d.i+1);return}
 const data=allEntries(),pages=d.doc.count;cancel();commit(data,false,pages)
 }
});
// Escape closes a dialog at once. In a review that would discard typed corrections, so ask first.
dlg.addEventListener('cancel',e=>{
 if(!draft||!$('#entries')||Date.now()<escapeUntil)return;
 e.preventDefault();escapeUntil=Date.now()+4000;
 $('#interlock').textContent='Press Escape again to discard this review, or keep checking.'
});
document.addEventListener('dragover',e=>{e.preventDefault();if(!dlg.open)$('#drop')?.classList.add('drag')});
document.addEventListener('dragleave',()=>$('#drop')?.classList.remove('drag'));
document.addEventListener('drop',e=>{
 e.preventDefault();$('#drop')?.classList.remove('drag');
 if(dlg.open)return;
 if(hasCase()){notify('Use Case file to add a follow-up or clear this case first.');return}
 if(e.dataTransfer.files.length)loadFiles([...e.dataTransfer.files])
});
globalThis.AtlasIntake={pick,paste,cancel,sample:()=>commit(parse(example).rows.map(r=>({...r,page:1})),true)};
})();


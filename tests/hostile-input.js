// Security suite. Feeds markup and script payloads through every text entry point and checks that
// nothing is turned into elements, attributes or running code. All content is fictional.
(async()=>{
 const results=[],notes=[];
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const ok=(b,name,info='')=>results.push({name,ok:!!b,info:b?'':String(info)});
 const wait=n=>new Promise(r=>setTimeout(r,n));
 const until=async(fn,label)=>{for(let n=0;n<150;n++){if(fn())return;await wait(50)}throw Error('Timeout '+label)};
 const click=s=>{const x=$(s);if(!x||x.disabled)throw Error('Unavailable '+s);x.click()};
 const input=(s,v)=>{const el=$(s);if(!el)throw Error('Missing '+s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
 const payloads=[
  '<img src=x onerror=window.__xss=1>',
  '"><img src=x onerror=window.__xss=2>',
  "'><svg onload=window.__xss=3>",
  '</script><script>window.__xss=4</script>',
  '" onmouseover="window.__xss=5" x="',
  "' onfocus='window.__xss=6' autofocus x='",
  '<i id=pwn>x</i>',
  '</textarea><iframe src=javascript:window.__xss=7>',
  '<a href=javascript:window.__xss=8>go</a>',
  '${window.__xss=9}',
  '&lt;b id=pwn2&gt;'
 ];
 const scripts0=document.scripts.length;
 const handlers=()=>$$('body *').filter(el=>[...el.attributes].some(a=>/^on/i.test(a.name))).length;
 const handlers0=handlers();
 // Scan the whole page for any sign that a payload became markup or ran.
 const clean=where=>{
  const found=[];
  if(window.__xss!==undefined)found.push('code ran: '+window.__xss);
  if($('#pwn')||$('#pwn2'))found.push('injected element');
  if($$('img[src="x"],img[src$="/x"],iframe,object,embed,a[href^="javascript"]').length)found.push('injected tag');
  if($$('svg[onload]').length||handlers()!==handlers0)found.push('injected handler');
  if(document.scripts.length!==scripts0)found.push('injected script');
  ok(!found.length,'no injection: '+where,found.join(', '));
 };
 const q=v=>'"'+v.replace(/"/g,'""')+'"';
 const cols=['Test','Value','Unit','Range','Flag','Date','Previous'];
 try{
  clean('blank page');
  // One row per payload and column, plus a row that is hostile in every column.
  const lines=[cols.join(',')];
  payloads.forEach((p,i)=>cols.forEach((c,j)=>{
   const cells=['Marker '+i+'-'+j,String(i+j+1),'mg/L','0 - 99','','',''];
   cells[j]=j===1?(i+1)+' '+p:p;
   if(j===0)cells[0]='Marker '+i+' '+p;
   lines.push(cells.map(q).join(','));
  }));
  lines.push(payloads.slice(0,7).map(q).join(','));
  const text=lines.join('\n');
  click('[data-act="paste"]');await until(()=>$('#pastebox'),'paste box');
  input('#pastebox',text);clean('paste box filled');
  click('[data-draft="read"]');await until(()=>$('#confirm')||$('.editrow'),'review screen');
  notes.push($$('.editrow').length+' rows reached review');
  ok($$('.editrow').length>=payloads.length,'hostile rows reach the review screen',$$('.editrow').length);
  clean('review screen');
  ok(payloads.some(p=>$$('.editrow input').some(el=>el.value.includes(p))),'payloads are kept as text in the fields');
  // Free text with payloads on lines the parser sets aside.
  const original=$('.original');ok(!original||!original.querySelector('img,svg,script,iframe,i#pwn'),'source preview holds text only');
  // Add a hostile row by hand as well.
  if($('[data-draft="add"]')){click('[data-draft="add"]');const last=$$('.editrow').at(-1);
   for(const el of last.querySelectorAll('input')){el.value=payloads[0];el.dispatchEvent(new Event('input',{bubbles:true}))}
   clean('hand-added row')}
  click('#confirm');
  if($('#extra')&&!$('#extraLabel')?.hidden)click('#extra');
  ok(!$('[data-draft="approve"]').disabled,'review can be approved',$('.linehint')?.textContent);
  click('[data-draft="approve"]');await wait(400);
  const rows=AtlasReader.prior();notes.push(rows.length+' rows committed');
  ok(rows.length>=payloads.length,'hostile rows are committed',rows.length);
  clean('overview after commit');
  click('[data-tab="results"]');await wait(200);clean('results table');
  ok($$('.tr').length===rows.length,'every committed row is listed',$$('.tr').length+' of '+rows.length);
  let opened=0;
  for(const row of $$('.tr')){row.click();await wait(15);if($('.valuebox'))opened++;if(opened%12===0)clean('result detail '+opened);
   const close=$('[data-act="close"]');if(close)close.click()}
  ok(opened===rows.length,'every result detail opens',opened);clean('all result details');
  input('#query',payloads[1]);await wait(100);clean('search box');input('#query','');
  click('[data-tab="doctor"]');await wait(200);clean('doctor notes');
  click('[data-tab="atlas"]');await wait(200);
  for(const b of $$('#systems button')){b.click();await wait(30)}
  clean('every body system panel');
  // Case label and narration text.
  click('[data-act="case"]');await until(()=>$('#alias'),'case dialog');
  input('#alias',payloads[1]+payloads[6]);click('[data-act="savecase"]');await wait(300);
  clean('case label saved');
  ok($('#profile strong').textContent.includes('<img'),'case label is shown as text');
  click('[data-act="case"]');await wait(200);clean('case dialog reopened');
  const close=$('[data-act="close"]');if(close)close.click();
  ok(document.title.indexOf('<')<0,'page title carries no report text');
  ok(!performance.getEntriesByType('resource').some(r=>/^https?:/.test(r.name)),'no remote resources were loaded');
  await wait(600);clean('after a pause for delayed handlers');
 }catch(e){ok(false,'suite ran to the end',e.message+' · '+($('#dialogTitle')?.textContent||''))}
 if($('#modal')?.open)$('#modal').close();
 return JSON.stringify({results,notes});
})()

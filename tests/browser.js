// Embedded only by scripts/smoke.py. All examples are synthetic.
(async()=>{
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], results=[];
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async fn=>{for(let i=0;i<200;i++){if(fn())return;await wait(55)}throw Error('Timeout. '+($('#dialogTitle')?.textContent||'No open dialog'))};
 const ok=(b,label)=>{if(!b)throw Error(label);results.push(label)};
 const click=s=>{if(!$(s)||$(s).disabled)throw Error('Unavailable '+s);$(s).click()};
 const act=a=>click('[data-act="'+a+'"]');
 const input=(s,v)=>{const el=$(s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
 const file=n=>new File([Uint8Array.from(atob(testFixtures[n]),c=>c.charCodeAt(0))],n,{type:n.endsWith('jpg')?'image/jpeg':'application/pdf'});
 const drop=async name=>{
 const dt=new DataTransfer();dt.items.add(file(name));
 document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,cancelable:true}));
 await until(()=>$('#confirm')||$('#dialogTitle')?.textContent==='Check the file');
 if(!$('#confirm'))throw Error('Document load: '+$('.dialogbody p')?.textContent);
 };
 const check=()=>{click('#confirm');click('[data-draft="approve"]')};
 const pause=()=>wait(110);
 const reset=async()=>{act('case');click('#modal [data-act="clear"]');act('erase');await pause()};
 let output='PASS';
 try{
 await pause();ok(!!$('#drop')&&!AtlasReader.hasCase(),'no initial patient');
 ok($('#profile img').naturalWidth>0,'avatar');
 ok(document.documentElement.scrollWidth<=innerWidth+2,'initial width');
 const mode=$('#still').hidden?'3D':'2D';results.push(mode);
 if(mode==='2D')ok($('#still').naturalWidth>0,'fallback illustration');
 act('sample');ok(AtlasReader.prior().length===9,'9 synthetic rows');
 act('start');for(let i=0;i<15&&$('[data-act="next"]');i++){
 if(i===0&&mode==='3D'){for(const op of ['iso','in','out','left','right','reset'])click('[data-c="'+op+'"]')}
 act('next')
 }
 ok(!!$('.questions'),'tour to visit notes');
 click('[data-tab="results"]');ok($$('.tr').length===9,'sample results');
 ok(document.documentElement.scrollWidth<=innerWidth+2,'table width');
 input('#query','TSH');ok($$('.tr').length===1,'search');input('#query','');
 input('#status','outside');ok($$('.tr').length===2,'filter');
 input('#status','');
 for(const row of $$('.tr')){row.click();if(!$('.valuebox'))throw Error('Missing detail');act('close')}
 results.push('all sample details');await reset();
 ok(!AtlasReader.hasCase()&&!$('.tr')&&!$('#modal').textContent,'clear demo');
 act('case');input('#alias','Synthetic Alpha');const dt=new DataTransfer();dt.items.add(file('synthetic.jpg'));$('#portrait').files=dt.files;act('savecase');
 await until(()=>!$('#modal').open);
 ok($('#profile strong').textContent==='Synthetic Alpha'&&$('#profile img').src.startsWith('data:image/jpeg'),'portrait and name');
 await drop('synthetic.pdf');
 ok($$('.editrow').length===3&&$('[data-draft="approve"]').disabled,'page one and consent gate');
 ok($('#modal').scrollWidth<=$('#modal').clientWidth+2,'review width');
 check();await until(()=>$('#confirm'));ok($$('.editrow').length===3&&$('#dialogTitle').textContent.includes('2 of 2'),'page two');
 click('[data-draft="back"]');await until(()=>$('#confirm'));check();await until(()=>$('#confirm'));check();await pause();
 const rows=AtlasReader.prior();
 ok(rows.length===6&&rows.filter(r=>r.status==='inside').length===3&&rows.filter(r=>r.status==='outside').length===3,'PDF totals');
 ok(rows.filter(r=>r.page===2).length===3&&rows.some(r=>r.value==='<5'),'page and inequality');
 act('case');act('follow');click('#modal [data-act="paste"]');
 input('#pastebox','Test,Value,Unit,Range,Flag,Date,Previous\nHemoglobin,14.1,g/dL,12.0 - 16.0,,,\nSynthetic marker,10,U,8-9,HH,,');
 click('[data-draft="read"]');await until(()=>$('#confirm'));click('#confirm');
 ok(!$('[id="extraLabel"]').hidden&&$('[data-draft="approve"]').disabled,'duplicate gate');
 click('#extra');click('[data-draft="approve"]');await pause();
 ok($('.urgent')&&AtlasReader.prior().length===8,'follow-up and printed critical flag');
 click('[data-tab="results"]');click('.tr');ok($('.record').textContent.includes('upload order'),'comparison history');act('close');await reset();
 ok(!document.body.innerText.includes('Synthetic Alpha')&&!$('#profile img').src.startsWith('data:image/jpeg'),'identity removed');
 await drop('scan.pdf');ok($$('.editrow').length===1&&!$('[data-field="name"]').value,'scan manual review');
 input('[data-field="name"]','<img src=x onerror=alert(1)>');input('[data-field="value"]','Trace');check();await pause();
 ok(AtlasReader.prior()[0].status==='unknown'&&!$('#panel img')&&$('#panel').textContent.includes('<img'),'unknown and escaped markup');
 await reset();await drop('synthetic.jpg');ok(!!$('.preview img')&&!!$('#confirm'),'JPEG intake');act('close');await pause();
 ok(!AtlasReader.hasCase(),'cancelled draft excluded');
 await drop('layout.pdf');
 const cell=f=>$$('.editrow').map(r=>r.querySelector('[data-field="'+f+'"]').value);
 ok(cell('name').join('|')==='Zorbium|Quillate count|Vexin|Plim','dated headings and reference labels excluded');
 ok(cell('value').join('|')==='14.1|110|5.2|6.4'&&cell('unit').join('|')==='g/dL|10^3/uL|mmol/L|mg/dL','positional values and units');
 ok(cell('range').join('|')==='12.0 - 16.0|150 - 450||1.0 - 5.5','printed ranges kept and missing range left empty');
 ok($('.original').textContent.includes('21 May 2024')&&$('.original').textContent.includes('Female : 3.5 - 5.5'),'excluded lines stay visible');
 ok($('[data-draft="approve"]').disabled&&$$('.linehint')[2].textContent.includes('No range read'),'layout review gate');
 check();await pause();
 const laid=AtlasReader.prior();
 ok(laid.length===4&&laid.map(r=>r.status).join('|')==='inside|outside|unknown|outside','layout totals with unclassified row');
 await reset();ok(!AtlasReader.hasCase(),'layout case cleared');
 await drop('qualifier.pdf');
 ok(cell('name').join('|')==='Marker A (17-XY)|Marker B5|Marker C (9-2)|Marker D|Marker E with a very long descriptive name (17-XY)','qualifier names');
 ok(cell('value').join('|')==='3.2|110.0|7.0|4.0|3.2'&&cell('unit').join('|')==='mg/L|mg/L|U/L|U/L|mg/L','qualifier values and units');
 ok(cell('range').join('|')==='20 - 80|90 - 500||1 - 6|20 - 80','qualifier ranges on their own rows');
 ok($('.original pre').textContent.split('\n').includes('2 - 9')&&$$('.linehint')[2].textContent.includes('No range read'),'distant reference left unattached and visible');
 ok($('[data-draft="approve"]').disabled,'qualifier review gate');
 check();await pause();
 ok(AtlasReader.prior().map(r=>r.status+r.direction).join('|')==='outsidelow|inside|unknown|inside|outsidelow','qualifier totals with unclassified row');
 await reset();ok(!AtlasReader.hasCase(),'qualifier case cleared');
 await drop('trends.pdf');
 ok($('.original').textContent.includes('Marker A (17-XY)  3.2  mg/L  20 - 80')&&$('.original').textContent.includes('Trends (For last three tests)'),'trends source text on one line');
 ok(cell('name').join('|')==='Marker A (17-XY)|Marker B5|Marker C|Marker D|Marker E (25-XY)','trends names without dated headings');
 ok(cell('value').join('|')==='3.2|110.0|7.0|4.0|3.2'&&cell('unit').join('|')==='mg/L|mg/L|U/L|U/L|mg/L','trends readings and units');
 ok(cell('range').join('|')==='20 - 80|90 - 500|||20 - 80','same-line ranges kept and uncertain ones left empty');
 ok($$('.linehint')[2].textContent.includes('No range read')&&$$('.linehint')[3].textContent.includes('No range read')&&$('[data-draft="approve"]').disabled,'trends review gate');
 check();await pause();
 ok(AtlasReader.prior().map(r=>r.status+r.direction).join('|')==='outsidelow|inside|unknown|unknown|outsidelow','trends totals with unclassified rows');
 await reset();ok(!AtlasReader.hasCase(),'trends case cleared');
 ok(!performance.getEntriesByType('resource').some(r=>/^https?:/.test(r.name)),'no remote resources');
 }catch(e){output='FAIL '+e.message}
 const log=output+' · '+results.length+' checks · '+innerWidth+'px\n'+results.join(' | ');
 if($('#modal')?.open)$('#modal').close();
 const o=document.createElement('pre');o.id='testResult';o.style.cssText='position:fixed;inset:0;z-index:10000;margin:0;white-space:pre-wrap;overflow:auto;background:#081829;color:white;padding:18px;font:16px/1.7 monospace';o.textContent=log;document.body.append(o);document.title=output
})();

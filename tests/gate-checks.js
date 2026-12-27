// QA only. Call after loading a clean test page with the fictional suite.
async function checkReviewGate(){
 const $=s=>document.querySelector(s);
 if(AtlasReader.hasCase()||$('#modal').open)throw Error('This test requires a blank page.');
 const results=[];
 const ok=(value,name)=>results.push({name,ok:Boolean(value),info:value?'':'Gate assertion failed'});
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async fn=>{for(let n=0;n<120;n++){if(fn())return;await wait(30)}throw Error('No review screen')};
 const edit=(s,v)=>{const el=$(s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
 const click=s=>{const el=$(s);if(!el||el.disabled)throw Error('Unavailable '+s);el.click()};
 const approve='[data-draft="approve"]';
 const paste=async t=>{AtlasIntake.paste();edit('#pastebox',t);click('[data-draft="read"]');await until(()=>$('#confirm'))};
 const cancel=()=>{const e=new Event('cancel',{cancelable:true});$('#modal').dispatchEvent(e);return e.defaultPrevented};
 const example='Test,Value,Unit,Range,Flag,Date,Previous\nFictional marker,3.0,mg/L,1-5,,,2.9';
 // An invalid sequence must be rejected, never replaced within an expression.
 const dt=new DataTransfer();
 dt.items.add(new File([new Uint8Array([0x41,0xC3,0x28])],'fictional.txt',{type:'text/plain'}));
 document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,cancelable:true}));
 await until(()=>$('#dialogTitle')?.textContent==='Check the file');
 ok(!AtlasReader.hasCase()&&$('#modal').textContent.includes('UTF-8'),'Invalid UTF-8 cannot silently alter a reading');
 click('#modal [data-act="close"]');await wait(80);
 await paste(example);ok(cancel(),'First Escape protects a draft');
 click('#modal [data-act="close"]');await wait(80);
 await paste(example);ok(cancel(),'New draft has independent Escape protection');
 edit('#pageDate','2025-01-02');ok(cancel(),'Editing disarms a pending discard');
 edit('[data-field="system"]','whole');click('#confirm');
 $('[data-field="value"]').value='<3.0'; // Browser autofill with no input event.
 click(approve);
 ok(!AtlasReader.hasCase()&&$(approve)?.disabled&&!$('#confirm')?.checked,'Changed fields invalidate previous approval');
 click('#confirm');click(approve);await wait(80);
 const row=AtlasReader.prior()[0];
 ok(row?.value==='<3.0'&&row.date==='2025-01-02'&&row.previous==='2.9'&&row.source.includes('3.0,mg/L'),'Corrected value and prior reading retain original source');
 ok(['Reading','Date','System'].every(k=>row?.changed?.includes(k)),'Audit tracks page-level date and system assignment');
 click('[data-act="case"]');click('#modal [data-act="clear"]');click('#modal [data-act="erase"]');await wait(80);
 await paste(example+'\nFictional marker,3.0,mg/L,1-5,,,2.9');
 click('#confirm');ok(!$('#extraLabel').hidden&&$(approve).disabled,'Duplicate readings require a second confirmation');
 click('#extra');ok(!$(approve).disabled,'Separate measurements can be retained explicitly');
 edit('[data-field="flag"]','H');
 ok(!$('#confirm').checked&&!$('#extra').checked&&$(approve).disabled,'Any correction invalidates both confirmations');
 click('#modal [data-act="close"]');await wait(80);
 ok(!AtlasReader.hasCase(),'Discard leaves no committed results');
 return results;
}

// Layout regressions found with invented look-alike reports. Fictional names and values only.
// Reference bands, age and trimester bands and report furniture must not become results.
(async()=>{
 const results=[],notes=[];
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const ok=(b,name,info='')=>results.push({name,ok:!!b,info:b?'':String(info)});
 const wait=n=>new Promise(r=>setTimeout(r,n));
 const until=async(fn,label)=>{for(let n=0;n<160;n++){if(fn())return;await wait(50)}throw Error('Timeout '+label)};
 const click=s=>{const x=$(s);if(!x||x.disabled)throw Error('Unavailable '+s);x.click()};
 const input=(s,v)=>{const el=$(s);el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))};
 const file=n=>new File([Uint8Array.from(atob(__fixtures[n]),c=>c.charCodeAt(0))],n,{type:'application/pdf'});
 const cell=f=>$$('.editrow').map(r=>r.querySelector('[data-field="'+f+'"]').value);
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const P=AtlasParser;
 const fields=t=>P.parse(t).rows.map(r=>[r.name,r.value,r.unit,r.range,r.flag]);
 const reset=async()=>{
  if($('#modal').open){const x=$('#modal [data-act="close"]');if(x)x.click();else $('#modal').close();await wait(80)}
  if(AtlasReader.hasCase()){click('[data-act="case"]');click('#modal [data-act="clear"]');click('[data-act="erase"]');await wait(150)}
 };
 try{
  // 1. A positional PDF with bands printed under the reference column.
  const dt=new DataTransfer();dt.items.add(file('bands.pdf'));
  document.dispatchEvent(new DragEvent('drop',{dataTransfer:dt,cancelable:true}));
  await until(()=>$('#confirm'),'open bands.pdf');
  const names=cell('name');notes.push('bands.pdf rows: '+names.join(' | '));
  ok(same(names,['Glycated marker (HbZ)','Total lipid marker','Vitamin marker (25-XY)','Hormone marker','Blood Group','Quillate count']),'bands.pdf: only the six results become rows',names.join(' | '));
  ok(same(cell('value'),['5.4','182','22.4','1.8','B Positive','240']),'bands.pdf: readings',cell('value').join(' | '));
  ok(same(cell('unit'),['%','mg/dL','ng/mL','mIU/L','','10^3/uL']),'bands.pdf: units',cell('unit').join(' | '));
  ok(same(cell('range'),['Non-diabetic: < 5.7','Desirable: < 200','Deficiency: < 20','0.35 - 5.50','','150 - 410']),'bands.pdf: first reference line kept as printed',cell('range').join(' | '));
  const outside=$('.original')?.textContent||'';
  for(const line of ['Pre-diabetic: 5.7 - 6.4','Diabetic: >= 6.5','Borderline High: 200 - 239','High: >= 240','Insufficiency: 20 - 30','Sufficiency: 30 - 100','1st Trimester: 0.1 - 2.5','2nd Trimester: 0.2 - 3.0','SIN No : 12345678','Instrument : Example Analyzer 6000'])
   ok(outside.includes(line),'bands.pdf: stays visible outside the table: '+line);
  click('#confirm');click('[data-draft="approve"]');await wait(400);
  const rows=AtlasReader.prior();
  const status=n=>rows.find(r=>r.name===n)?.status;
  ok(rows.length===6,'bands.pdf: six results committed',rows.length);
  ok(status('Glycated marker (HbZ)')==='unknown'&&status('Total lipid marker')==='unknown'&&status('Vitamin marker (25-XY)')==='unknown','a worded band reference is never compared');
  ok(status('Hormone marker')==='inside'&&status('Quillate count')==='inside','plain intervals beside bands are still compared');
  ok(status('Blood Group')==='unknown','a blood group is kept as text and not compared');
  await reset();
  // 2. The same rules on pasted text, with and without a table heading.
  const H='Test Name  Result  Unit  Bio. Ref. Interval\n';
  const bands=['Pre-diabetic: 5.7 - 6.4','Non-diabetic : < 5.7 %','Desirable : < 200 mg/dL','Borderline High  200 - 239','Near Optimal: 100 - 129','Very High: >= 500','Deficient : < 20 ng/mL','Normal: 70 - 100','Impaired Fasting Glucose: 100 - 125','Good control: < 7.0','Average risk: 1.0 - 3.0','First trimester : 0.1 - 2.5','1 - 5 years: 11.0 - 14.0','> 60 years: 0.5 - 8.9','Prediabetes  5.7 - 6.4','Negative: < 0.9','Equivocal: 0.9 - 1.1','Post-menopausal: 25 - 135','Luteal phase: 1.8 - 24','Euthyroid: 0.4 - 4.0'];
  for(const line of bands) for(const head of ['',H]) {
   const out=P.parse(head+line);
   ok(out.rows.length===0&&out.ignored.includes(line),'band set aside'+(head?' in a table':'')+': '+line,JSON.stringify(fields(head+line)));
  }
  for(const line of ['SIN No : 12345678','CRM No 4521','Equipment : Example Analyzer 6000','Instrument: XN-1000','Plot 12, Example Road, Sampletown 500001','Processed at : Example Reference Lab'])
   ok(P.parse(line).rows.length===0,'furniture set aside: '+line,JSON.stringify(fields(line)));
  // 3. Real-looking test names that contain a band word must still be read.
  for(const [line,want] of [
   ['High Sensitivity CRP  1.2  mg/L  < 3.0',['High Sensitivity CRP','1.2','mg/L','< 3.0','']],
   ['Low Density Lipoprotein  96  mg/dL  < 100',['Low Density Lipoprotein','96','mg/dL','< 100','']],
   ['Reactive Lymphocytes  2  %  0 - 5',['Reactive Lymphocytes','2','%','0 - 5','']],
   ['Pregnancy Test  Negative    Negative',['Pregnancy Test','Negative','','Negative','']],
   ['Target Cells  Absent    Absent',['Target Cells','Absent','','Absent','']],
   ['Normal Saline Marker  4.0  U/L  1 - 6',['Normal Saline Marker','4.0','U/L','1 - 6','']],
   ['Diabetes Risk Index  12  ratio  1 - 20',['Diabetes Risk Index','12','ratio','1 - 20','']],
   ['Glucose, Fasting  92  mg/dL  70 - 100',['Glucose, Fasting','92','mg/dL','70 - 100','']],
   ['pH  6.0    4.6 - 8.0',['pH','6.0','','4.6 - 8.0','']],
   ['Sinus Marker  4.0  U/L  1 - 6',['Sinus Marker','4.0','U/L','1 - 6','']],
  ]) for(const head of ['',H]) ok(same(fields(head+line),[want]),'still a result'+(head?' in a table':'')+': '+line,JSON.stringify(fields(head+line)));
  // 4. Blood groups.
  for(const [line,name,value] of [['Blood Group  B Positive','Blood Group','B Positive'],['Blood Group : AB Negative','Blood Group','AB Negative'],['Blood Group O Positive','Blood Group','O Positive'],['ABO Group & Rh Type  A Positive','ABO Group & Rh Type','A Positive'],['Blood Grouping and Rh Typing  O +ve','Blood Grouping and Rh Typing','O +ve']])
   for(const head of ['',H]) ok(same(fields(head+line),[[name,value,'','','']]),'blood group'+(head?' in a table':'')+': '+line,JSON.stringify(fields(head+line)));
  // 4b. Telephone lines labelled "Ph" are set aside, and genuine pH results are kept.
  for(const line of ['Ph : 9876543210','Ph. No. 040-1234 5678','Ph : +91 98765 43210','Ph : (040) 1234 5678','ph 1800 123 4567','Ph : 91 98765 43210','Mob : 9876543210','Helpline : 1800 123 4567'])
   for(const head of ['',H]) {const out=P.parse(head+line);ok(out.rows.length===0&&out.ignored.includes(line),'telephone line set aside'+(head?' in a table':'')+': '+line,JSON.stringify(fields(head+line)));}
  for(const [line,want] of [['pH  6.0    4.6 - 8.0',['pH','6.0','','4.6 - 8.0','']],['Ph  6.5  4.6 - 8.0',['Ph','6.5','','4.6 - 8.0','']],['pH  7.40  7.35 - 7.45',['pH','7.40','','7.35 - 7.45','']],['pH : 6.0',['pH','6.0','','','']],['pH 14',['pH','14','','','']],['pH  6  5 - 8',['pH','6','','5 - 8','']]])
   for(const head of ['',H]) ok(same(fields(head+line),[want]),'genuine pH kept'+(head?' in a table':'')+': '+line,JSON.stringify(fields(head+line)));
  ok(P.parse('pH  6  5 - 8  6  7  6').rows.length===1,'a pH line with whole-number earlier readings is not taken for a telephone line');
  // Through the review screen: a pasted block with a telephone line and a pH result shows one row.
  click('[data-act="paste"]');await until(()=>$('#pastebox'),'paste box');
  input('#pastebox','Ph : 9876543210\npH  6.0    4.6 - 8.0');
  click('[data-draft="read"]');await until(()=>$('#confirm'),'paste review');
  ok(same(cell('name'),['pH'])&&same(cell('value'),['6.0']),'review screen keeps the pH row and drops the telephone line',cell('name').join(' | '));
  ok(($('.original')?.textContent||'').includes('Ph : 9876543210'),'the telephone line stays visible outside the table');
  await reset();
  // 4c. pH reported in words, and unitless tests followed by earlier readings.
  for(const [line,want] of [['pH  Acidic',['pH','Acidic','','','']],['Urine pH  Acidic  Acidic',['Urine pH','Acidic','','Acidic','']],['Reaction (pH)  Alkaline',['Reaction (pH)','Alkaline','','','']],
   ['Alkaline Phosphatase  96  IU/L  40 - 129',['Alkaline Phosphatase','96','IU/L','40 - 129','']],['Serum Alkaline Phosphatase 96 IU/L',['Serum Alkaline Phosphatase','96','IU/L','','']],['Neutral Fats  Absent    Absent',['Neutral Fats','Absent','','Absent','']]])
   for(const head of ['',H]) ok(same(fields(head+line),[want]),'worded pH and look-alike names'+(head?' in a table':'')+': '+line,JSON.stringify(fields(head+line)));
  for(const [line,want] of [['pH  6.0  4.6 - 8.0  5.5  6.5  7.0',['pH','6.0','','4.6 - 8.0','']],['Specific Gravity  1.015  1.005 - 1.030  1.010  1.020',['Specific Gravity','1.015','','1.005 - 1.030','']],['A/G Ratio  1.45  1.2 - 2.2  1.5',['A/G Ratio','1.45','','1.2 - 2.2','']]]) {
   const out=P.parse(line).rows;
   ok(same(fields(line),[want])&&/after the reference/i.test(out[0]?.check||''),'unitless test with earlier readings keeps its reading and warns: '+line,JSON.stringify(fields(line)));
  }
  for(const line of ['Factor 8 50 - 150 80','Interleukin 6  0 - 7  4.2','Marker Z 4.0 1 - 6 3.9']) {
   const out=P.parse(line).rows;
   ok(out.length===1&&/name contains a number/i.test(out[0].check||'')&&!out[0].range,'other names with trailing numbers are left for the reviewer, with a warning: '+line,JSON.stringify(fields(line)));
  }
  // 5. A band label that does carry its own reference is kept, with a warning.
  const kept=P.parse('Normal  5.0  mg/dL  1 - 9').rows[0];
  ok(kept&&/reference band/i.test(kept.check||''),'a band-like name with its own reference is kept and flagged',JSON.stringify(kept||null));
  const range=P.parse('Marker Q  2 - 5').rows[0];
  ok(range&&/reference band/i.test(range.check||''),'a range with no unit or reference carries a warning',JSON.stringify(range||null));
  // 6. Through the review screen: band lines pasted with results add no rows.
  click('[data-act="paste"]');await until(()=>$('#pastebox'),'paste box');
  input('#pastebox',H+'Total lipid marker  182  mg/dL  Desirable: < 200\nBorderline High: 200 - 239\nHigh: >= 240\nBlood Group  B Positive');
  click('[data-draft="read"]');await until(()=>$('#confirm'),'paste review');
  ok(same(cell('name'),['Total lipid marker','Blood Group']),'review screen shows two rows for a pasted block with bands',cell('name').join(' | '));
  await reset();
 }catch(e){ok(false,'suite ran to the end',e.message+' · '+($('#dialogTitle')?.textContent||''))}
 if($('#modal')?.open)$('#modal').close();
 return JSON.stringify({results,notes});
})()

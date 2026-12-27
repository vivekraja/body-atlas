// Browser regressions. Each fictional row starts in its own blank case.
(async()=>{
  const results=[],notes=[];
  const $=s=>document.querySelector(s);
  const wait=n=>new Promise(resolve=>setTimeout(resolve,n));
  const click=s=>{const el=$(s); if(!el||el.disabled) throw Error('Unavailable '+s); el.click()};
  const edit=(s,v)=>{const el=$(s); el.value=v; el.dispatchEvent(new Event('input',{bubbles:true}))};
  const field=k=>'.editrow [data-field="'+k+'"]';
  const approve='[data-draft="approve"]';
  async function exercise(label,text,reading,unit,correction=''){
    const check=(condition,step)=>results.push({name:label+' / '+step,ok:!!condition,info:condition?'':$('.linehint')?.textContent||''});
    const original=text.split('\n').at(-1);
    const unknown=unit!=='mm/1st hr';
    check(!AtlasReader.hasCase() && !!$('#drop'),'blank start');
    click('[data-act="paste"]');
    edit('#pastebox',text);
    click('[data-draft="read"]');
    for(let n=0;n<100&&!$('#confirm');n++) await wait(40);
    check(document.querySelectorAll('.editrow').length===1,'exactly one reviewed row');
    for(const [key,expected] of Object.entries({name:'Drax',value:reading,unit,range:'0 - 15',flag:''}))
      check($(field(key)).value===expected,'exact '+key);
    check($('.srcline code').textContent===original,'source line preserved in review');
    check($(approve).disabled && !$('#confirm').checked && !AtlasReader.prior().length,'confirmation initially required');
    const warned=()=>$('.linehint').classList.contains('warning') && /unrecognized unit/i.test($('.linehint').innerText);
    const clean=()=>!$('.linehint').classList.contains('warning') && /in range/i.test($('.linehint').innerText);
    check(unknown ? warned() && !/in range/i.test($('.linehint').innerText) : clean(),'review status');
    check(/1 to double-check/.test($('#reviewSummary').textContent)===unknown,'summary warning count');
    check($('#modal').scrollWidth<=$('#modal').clientWidth+2,'review fits viewport');
    click('#confirm');
    check(!$(approve).disabled && !AtlasReader.prior().length,'no commit on checkbox alone');
    if(correction){
      edit(field('unit'),correction);
      check(!$('#confirm').checked && $(approve).disabled && !AtlasReader.prior().length,'edit invalidates confirmation');
      check(correction==='mm/1st hr'?clean():warned(),'review recomputed after unit edit');
      click('#confirm');
    }
    click(approve);
    const finalUnit=correction||unit, status=finalUnit==='mm/1st hr'?'inside':'unknown';
    const data=AtlasReader.prior(),row=data[0];
    check(data.length===1 && row.page===1 && row.source===original,'source and page retained after review');
    check(row.name==='Drax' && row.value===reading && row.unit===finalUnit && row.range==='0 - 15','exact committed fields');
    check(row.status===status,'committed status');
    check(JSON.stringify(row.changed)===JSON.stringify(correction?['Unit']:[]),'edit history');
    click('[data-tab="results"]');
    edit('#status',status);
    check(document.querySelectorAll('.tr').length===1,'correct status filter');
    click('.tr');
    check($('#modal .value').textContent===reading+' '+finalUnit && $('#modal .range strong').textContent==='0 - 15','detail shows exact fields');
    check($('#modal .audit pre').textContent===original,'detail shows original source');
    check(status==='unknown'?/unrecognized unit/i.test($('#modal .valuebox').textContent):/within the printed lab range/i.test($('#modal .valuebox').textContent),'detail explains comparison');
    notes.push(label+' '+row.value+' '+row.unit+' / '+row.range+' / '+row.status);
    click('#modal [data-act="close"]');
    click('[data-act="case"]');
    click('#modal [data-act="clear"]');
    click('[data-act="erase"]');
    await wait(100);
    check(!AtlasReader.hasCase()&&!AtlasReader.prior().length,'clear leaves no rows');
  }
  await exercise('Known','Drax 12 mm/1st hr 0 - 15','12','mm/1st hr');
  await exercise('Unfamiliar','Drax 12 zorps 0 - 15','12','zorps');
  await exercise('CSV','Test,Value,Unit,Range\nDrax,12.00,zorps,0 - 15','12.00','zorps');
  await exercise('Corrected','Drax 12 zorps 0 - 15','12','zorps','mm/1st hr');
  await exercise('Edited to unknown','Drax 12 mm/1st hr 0 - 15','12','mm/1st hr','glints');
  return JSON.stringify({results,notes});
})()

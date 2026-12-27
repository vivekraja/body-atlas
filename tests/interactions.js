// Extra UI and privacy checks, fictional observations only. Runs in the isolated QA host.
(async()=>{
 const results=[],notes=[];
 const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
 const ok=(b,name,info='')=>results.push({name,ok:!!b,info:b?'':String(info)});
 const wait=n=>new Promise(r=>setTimeout(r,n));
 const until=async(fn,label)=>{for(let n=0;n<125;n++){if(fn())return;await wait(55)}throw Error('Timeout '+label)};
 const click=s=>{const x=$(s);if(!x||x.disabled)throw Error('No control '+s);x.click()};
 const a=n=>click('[data-act="'+n+'"]'),c=n=>click('[data-c="'+n+'"]'),tab=n=>click('[data-tab="'+n+'"]');
 const input=(q,v)=>{const x=$(q);x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}))};
 const clear=async()=>{a('case');click('#modal [data-act="clear"]');a('erase');await wait(85)};
 const width=(label)=>ok(document.documentElement.scrollWidth<=innerWidth+2&&(!$('#modal').open||$('#modal').scrollWidth<=$('#modal').clientWidth+2),label+' fits viewport',document.documentElement.scrollWidth);
 const confirm=()=>{click('#confirm');click('[data-draft="approve"]')};
 try{
 await wait(250);
 const flat=!$('#still').hidden;
 notes.push(flat?'Illustrations':'WebGL');
 width('Blank workspace');
 ok($('#profile img').naturalWidth>0&&!AtlasReader.hasCase(),'No case or missing avatar on startup');
 ok(innerWidth<=900?$('#panel').getBoundingClientRect().top>=$('#stage').getBoundingClientRect().bottom-1:$('#panel').getBoundingClientRect().left>=$('#stage').getBoundingClientRect().right-1,'Responsive model and panel order');
 if(typeof checkReviewGate==='function')results.push(...await checkReviewGate());
 const neutral=$('#profile img').src;
 a('case');input('#alias','Ivy Sample');
 const portrait=new DataTransfer();portrait.items.add(new File([Uint8Array.from(atob(__fixtures['scan.png']),x=>x.charCodeAt(0))],'fiction.png',{type:'image/png'}));
 $('#portrait').files=portrait.files;a('savecase');await until(()=>!$('#modal').open,'portrait');
 await until(()=>$('#profile img').complete,'portrait load');
 ok($('#profile img').naturalWidth>0&&$('#profile img').src!==neutral&&$('#profile strong').textContent==='Ivy Sample','Fictional profile image and name');
 await clear();
 ok($('#profile img').src===neutral&&!document.body.innerText.includes('Ivy Sample'),'Portrait resets with case');
 const switchBox=$('.layerbtn').getBoundingClientRect(),pinBox=$('.labelpin[data-pick="thyroid"]').getBoundingClientRect();
 ok(pinBox.top>=switchBox.bottom-1||pinBox.right<switchBox.left,'Thyroid label clears layers',pinBox.top+' vs '+switchBox.bottom);
 const speech=Object.getOwnPropertyDescriptor(window,'speechSynthesis');
 const utterance=Object.getOwnPropertyDescriptor(window,'SpeechSynthesisUtterance');
 // Feature probes use fake local and remote voices and do not play or send audio.
 const clips=[];
 let allowedVoices=[{localService:false,lang:'en-GB'}];
 Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>allowedVoices,cancel:()=>{},speak:m=>clips.push(m)}});
 Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text}}});
 a('speak');ok(!clips.length&&$('#speak').getAttribute('aria-pressed')==='false','Remote-only narration refused');
 allowedVoices.push({localService:true,lang:'en-IN'});a('speak');
 ok(clips.length===1&&clips[0].voice.localService===true,'Local voice selected with simulated voices');
 a('speak');
 if(speech)Object.defineProperty(window,'speechSynthesis',speech);else delete window.speechSynthesis;
 if(utterance)Object.defineProperty(window,'SpeechSynthesisUtterance',utterance);else delete window.SpeechSynthesisUtterance;
 a('settings');ok(!!$('[data-act="voiceControl"]')&&!!$('#modal [data-c="reduce"]'),'Local narration and motion settings');
 if($('#modal [data-c="reduce"]').getAttribute('aria-checked')==='true')click('#modal [data-c="reduce"]');
 a('close');await wait(80);a('sample');
 ok($('#panel h1').textContent.includes('overview'),'Sample overview');
 a('classification');ok($('#modal').innerText.includes('Unclassified'),'Classification help');a('close');
 a('case');ok(!!$('#modal [data-collection="1"]'),'Report history');a('close');
 a('layers');ok(!$('#popover').hidden,'Layer menu opens');
 for(const key of (flat?['labels']:['skin','organs','vessels','bones','labels'])){
 const control='#popover [data-c="'+key+'"]';click(control);ok($(control).getAttribute('aria-checked')==='false'&&(key!=='labels'||$('#labels').hidden),'Disable '+key);click(control);ok($(control).getAttribute('aria-checked')==='true','Restore '+key)
 }
 a('layers');
 if(!flat){
 click('.labelpin[data-pick="heart"]');c('in');c('pause');ok($('#stage').classList.contains('paused'),'Pause during focus');c('pause');await wait(950);
 c('iso');ok($('[data-c="iso"]').getAttribute('aria-pressed')==='true','Isolation on');a('layers');click('#popover [data-c="bones"]');ok($('[data-c="iso"]').getAttribute('aria-pressed')==='false','Layer changes exit isolation');click('#popover [data-act="restore"]');a('layers');
 c('left');c('left');await wait(640);ok($('#orientation').textContent!=='Anterior','Rotate left');c('right');c('out');c('reset');await wait(980);ok($('#orientation').textContent==='Anterior','Reset camera');
 const can=$('#anatomy'),rect=can.getBoundingClientRect();
 can.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));can.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));await wait(550);
 ok($('#orientation').textContent!=='Anterior','Keyboard rotation');
 }else{
 ok(!$('#still').hidden&&$('#anatomy').hidden&&![...$$('[data-webgl]')].some(el=>!el.hidden),'Fallback hides unavailable 3D controls')
 }
 a('home');a('settings');click('#modal [data-c="reduce"]');ok(document.body.classList.contains('reduce'),'Reduced motion setting');a('close');
 a('explore');ok($$('#modal .explore button').length===12,'Twelve explorable systems');
 const keys=$$('#modal .explore button').map(x=>x.dataset.pick);a('close');
 for(const key of keys){
 a('explore');click('#modal [data-pick="'+key+'"]');await wait(90);
 const h=$('#panel h1'),valid=h&&AtlasGuide.systems[key].title===h.innerText;
 if(flat){await until(()=>$('#still').complete,'still');ok(valid&&$('#still').naturalWidth>0&&$('#still').dataset.part===(key==='whole'?'overview':key),'Illustration '+key)}
 else ok(valid&&$('#anatomy').width&&$('#anatomy').height,'Focus '+key)
 }
 a('home');a('start');const first=$('#panel h1').textContent;
 click('#tag-row [data-detail]');ok(!$('#modal').open&&$('#panel .record .valuebox')&&$('#panel .audit'),'Inline detail and audit');width('Inline detail');
 a('next');ok($('#panel h1').textContent!==first,'Next');a('prev');ok($('#panel h1').textContent===first,'Back');
 let visits=0;while($('[data-act="next"]')&&!$('#atlas').hidden&&visits<15){visits++;a('next')}
 ok(visits===7&&!!$('.questions'),'Seven guided stops and clinician questions',visits);width('Questions');
 click('.questions [data-detail]');ok(!!$('#modal .valuebox'),'Linked question');a('close');a('last');ok(!$('#atlas').hidden,'Return to final stop');
 tab('results');width('All results');let seen=0;
 for(const el of $$('.tr')){el.click();if($('#modal .valuebox')&&$('.audit')&&$('#modal [data-locate]'))seen++;a('close')}
 ok(seen===9,'Every sample result and source',seen);
 input('#status','high');ok($$('.tr').length===2,'Above range');input('#query','fasting');ok($$('.tr').length===1,'Combined search');click('.tr');click('#modal [data-locate]');ok($('#panel .record')&&$('#panel h1').innerText==='Fasting glucose','Fly from result to model');a('returnResults');ok($('#query').value==='fasting'&&$$('.tr').length===1,'Return with search intact');a('resetFilters');ok($$('.tr').length===9,'Clear filters');await clear();
 const head='Test,Value,Unit,Range,Flag,Date,Previous\n';
 a('paste');input('#pastebox',head+'Hemoglobin,9.10,g/dL,12-16,L,2025-01-01,9.03\nPlatelet count,220,10^3/uL,150-450,,2025-01-01,\nMCV,88,fL,80-100,,2025-01-01,\nMCH,30,pg,27-33,,2025-01-01,');click('[data-draft="read"]');
 await until(()=>$('#confirm'),'table');click('#confirm');click('[data-field="bold"]');ok($('[data-draft="approve"]').disabled,'Manual emphasis resets confirmation');confirm();await wait(110);
 ok(AtlasReader.prior().length===4&&AtlasReader.prior()[0].value==='9.10','Preserve precision');
 click('#systems [data-pick="blood"]');if(!$('#tag-row [data-pagekey="next"]'))throw Error('Missing tag pagination');
 click('[data-pagekey="next"]');ok(!!$('#tag-row [data-detail="3"]'),'Additional result tags reachable');width('Many tags');
 a('case');a('follow');click('#modal [data-act="paste"]');input('#pastebox',head+'Hemoglobin,13.2,g/dL,12-16,,2025-05-01,9.10');click('[data-draft="read"]');await until(()=>$('#confirm'),'follow-up');
 ok(AtlasReader.prior().length===4,'Draft absent from summary');confirm();await wait(100);a('case');ok($$('.collection').length===2,'Two separate reports');
 click('[data-collection="2"]');ok($$('.tr').length===1,'Report filter');click('.tr');ok($('.record').textContent.includes('9.10')&&$('.record').textContent.includes('upload order'),'Comparable readings in order');a('close');
 a('resetFilters');click('[data-period="1"]');ok($$('.tr').length===4,'Date filter');input('#status','bold');ok($$('.tr').length===1&&$('.tr').innerText.includes('9.10'),'Manually confirmed bold only');
 input('#status','low');ok($$('.tr').length===1,'Below range');
 await clear();ok(!AtlasReader.hasCase()&&!$('.tr')&&!$('.collection')&&!$('#tag-row')&&!!$('#drop'),'Clear all data and return to welcome');
 ok(!performance.getEntriesByType('resource').some(x=>/^https?:/.test(x.name)),'No network subresources')
 }catch(e){ok(false,'Interaction suite interrupted',e.message)}
 return JSON.stringify({results,notes})
})()

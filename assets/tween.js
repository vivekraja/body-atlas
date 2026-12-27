// Body Atlas tween helper. Drives camera flights and layer fades with requestAnimationFrame.
// It covers only what scene.js needs: to(), kill(), paused(), killTweensOf() and getTweensOf().
const tween=(()=>{
  const eases={none:p=>p,'power2.out':p=>1-(1-p)**3,'power3.inOut':p=>p<.5?8*p**4:1-(-2*p+2)**4/2};
  const reserved=new Set(['duration','ease','onUpdate','onComplete']);
  const live=new Set();
  let frame=0,last=0;
  function tick(now){
    frame=0;
    let dt=(now-last)/1000;last=now;
    // After a long gap, such as a hidden tab, continue smoothly instead of jumping to the end.
    if(!(dt>=0&&dt<.5))dt=.033;
    for(const item of [...live])if(!item.held)item.advance(dt);
    if(live.size)frame=requestAnimationFrame(tick);
  }
  function wake(){if(!frame&&live.size){last=performance.now();frame=requestAnimationFrame(tick)}}
  function to(target,vars){
    let keys=Object.keys(vars).filter(k=>!reserved.has(k)&&typeof vars[k]==='number'&&isFinite(vars[k]));
    const from={};for(const k of keys)from[k]=Number(target[k])||0;
    const ease=eases[vars.ease]||eases.none,duration=Math.max(0,Number(vars.duration)||0);
    let elapsed=0,done=false;
    const render=p=>{const e=ease(p);for(const k of keys)target[k]=from[k]+(vars[k]-from[k])*e;vars.onUpdate?.()};
    const item={target,held:false,
      advance(dt){
        if(done)return;
        elapsed+=dt;const p=duration?Math.min(1,elapsed/duration):1;
        render(p);
        if(p>=1){done=true;live.delete(item);vars.onComplete?.()}
      },
      // kill() stops the tween. kill(target,'a,b') releases only those properties and keeps the rest moving.
      kill(of,props){
        if(props&&(!of||of===target)){
          const drop=new Set(String(props).split(',').map(s=>s.trim()));
          keys=keys.filter(k=>!drop.has(k));
          if(keys.length)return item;
        }
        done=true;live.delete(item);return item;
      },
      paused(value){if(value===undefined)return item.held;item.held=!!value;if(!item.held)wake();return item}
    };
    live.add(item);
    // A zero-length tween shows its end state at once. Its onComplete still runs on the next frame,
    // after the caller has stored the returned tween.
    if(!duration)render(1);
    wake();
    return item;
  }
  const getTweensOf=targets=>{const set=new Set([].concat(targets));return [...live].filter(item=>set.has(item.target))};
  const killTweensOf=targets=>{for(const item of getTweensOf(targets))item.kill()};
  return {to,getTweensOf,killTweensOf};
})();

function shell(){
 const raw=Uint8Array.from(atob(bodyData),x=>x.charCodeAt(0)).buffer
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(new Int16Array(raw,0,3*vertices),x=>x/150),3))
 geo.setIndex(new T.BufferAttribute(new Uint16Array(raw,6*vertices),1))
 geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({
 transparent:true,depthWrite:false,depthTest:false,uniforms:{uFade:{value:1},uTime:{value:0}},
 vertexShader:`varying vec3 n;varying vec3 v;varying vec3 p;void main(){p=position;vec4 mv=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-mv.xyz;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:`varying vec3 n;varying vec3 v;varying vec3 p;uniform float uFade;uniform float uTime;
 void main(){
 vec3 N=normalize(n);
 float rim=pow(1.-max(0.,dot(normalize(v),N)),2.);
 float side=pow(max(0.,dot(N,normalize(vec3(-.62,.45,.35)))),2.);
 float edge=pow(max(0.,dot(N,normalize(vec3(.87,.3,.1)))),3.);
 float head=smoothstep(153.,162.,p.y);
 float scan=exp(-pow(abs((p.y-105.-66.*sin(uTime*.39))*.43),2.));
 float bands=.015*cos(8.*p.y);
 vec3 col=vec3(.035,.31,.55)+vec3(.06,.28,.32)*side+vec3(.03,.15,.24)*edge+vec3(.45,.72,.61)*rim+vec3(.06,.34,.32)*scan;
 float a=.105+.17*head+.22*side+.24*edge+.78*rim+bands+.115*scan;
 gl_FragColor=vec4(col,min(.91,a)*uFade);
 }`})
 let m=new T.Mesh(geo,mat);m.renderOrder=12;return m
}
const target={bones:[0,80,0,224,.23],overview:[0,90,0,202,0],whole:[0,90,0,202,0],blood:[0,119,0,102,.18],heart:[3,129,6,36,-.27],lungs:[0,134,0,59,.2],pancreas:[2,110,1,36,-.1],liver:[-6,115,5,39,.32],kidneys:[0,107,-4,40,Math.PI],thyroid:[0,151,6,19,.17],brain:[0,169,0,35,.55],gut:[0,98,1,55,.08],bladder:[0,88,3,23,.14]}
const pins=[
 ['bones','Bones',-10,65,1,-1,.646],
 ['thyroid','Thyroid',2,151,7,1,.109],
 ['blood','Blood',-19,139,3,-1,.175],
 ['heart','Heart',4,129,9,1,.25],
 ['liver','Liver',-8,115,8,-1,.313],
 ['pancreas','Pancreas',7,110,2,1,.393],
 ['kidneys','Kidneys',-8,106,-3,-1,.45],
 ['bladder','Bladder',1,88,6,1,.55]
]
function makeScene(onPick){
 const el=s=>document.querySelector(s),host=el('#view'),canvas=el('#anatomy'),stage=el('#stage'),links=el('#leaders'),labels=el('#labels'),still=el('#still')
 const layers={skin:true,bones:true,organs:true,vessels:true,labels:true}
 const state={key:'overview',isolate:false,paused:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,flat:false,layers}
 const orbit={x:0,y:90,z:0,span:202,yaw:0,pitch:0,fit:.46}
 // Preserve the destination when rotate or zoom interrupts a camera flight.
 const goal={...orbit}
 let width=0,height=0,scene,camera,renderer,flow,organs,groups,skin,light,ray,objects=[],last=0,t=0,dirty=true,focusTween
 const animating=()=>!state.reduced&&!state.paused
 const clamp=T.MathUtils.clamp,counts={}
 labels.innerHTML=pins.map(([id,name])=>'<button class="labelpin" data-pick="'+id+'">'+name+'</button>').join('')
 links.innerHTML=pins.map(([key])=>'<g data-pin="'+key+'"><path/><circle r="7" fill="#30f8ff21"/><circle r="3.1" fill="#a4faff"/></g>').join('')
 links.addEventListener('click',e=>{const pin=e.target.closest('[data-pin]');if(pin)onPick(pin.dataset.pin)})
 function mark(){
   const hasLabels=['overview','whole'].includes(state.key)&&layers.labels
   labels.hidden=!hasLabels;links.style.display=hasLabels?'':'none'
   if(!hasLabels)return
   let H=Math.min(height,width*2.06),W=Math.min(width,H*1.16)
   for(let [i,[key,name,x,y,z,dir,f]] of pins.entries()){
     let pos=new T.Vector3(x,y,z)
     if(!state.flat)pos.project(camera)
     let px=state.flat?width*.5+x*H/202:width*(1+pos.x)*.5
     let py=state.flat?height*.5+(90-y)*H/202:height*(1-pos.y)*.5
     const btn=labels.children[i],g=links.children[i]
     const show=px>0&&px<width&&py>0&&py<height&&(state.flat||(pos.z>=-1&&pos.z<=1))
     g.style.display=btn.style.display=show?'':'none'
     if(!show)continue
     let ex=width*.5+dir*(W/2-(width<440?14:32)),ey=(height-H)*.5+f*H
     // Keep the four right-side labels below the layer control even on short screens.
     if(dir>0&&height<550)ey=Math.max(ey,56+{thyroid:0,heart:1,pancreas:2,bladder:3}[key]*36)
     let off=btn.offsetWidth, tx=ex-(dir>0?off:0),edge=ex-dir*(off+6)
     btn.style.transform='translate('+tx+'px,'+(ey-16)+'px)'
     const bend=px+dir*Math.min(Math.abs(ey-py),Math.abs(edge-px)*.64)
     g.firstElementChild.setAttribute('d','M'+px+' '+py+'L'+bend+' '+ey+'H'+edge)
     for(let c of g.querySelectorAll('circle')){c.setAttribute('cx',px);c.setAttribute('cy',py)}
   }
 }
 function fallback(){
   const changed=!state.flat
   focusTween?.kill();focusTween=null
   for(const part of Object.values(counts))tween.killTweensOf(part)
   state.flat=true;stage.classList.add('flat');canvas.hidden=true;still.hidden=false
   state.isolate=false
   let id=state.key==='whole'?'overview':state.key
   still.src=fallbackImages[id]||fallbackImages.overview
   still.className=['overview','blood','bones'].includes(id)?'full':''
   still.dataset.part=id;still.alt='Illustrative anatomy · '+id
   el('#orientation').textContent='2D view'
   document.querySelectorAll('[data-webgl]').forEach(b=>b.hidden=true)
   mark()
   if(changed)canvas.dispatchEvent(new Event('atlasflat'))
 }
 function setup(){
   const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
   if(!context){fallback();return}
   renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true})
   renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.8))
   scene=new T.Scene();camera=new T.PerspectiveCamera(27,1,.1,1800)
   ray=new T.Raycaster()
   scene.add(new T.HemisphereLight(0xd6efff,0x587393,1.04))
   light=new T.DirectionalLight(0xfff1e7,2.34);scene.add(light)
   let rim=new T.DirectionalLight(0x60cfff,2.1);rim.position.set(65,40,-85);scene.add(rim)
   let fill=new T.DirectionalLight(0x83b6f9,.75);fill.position.set(20,-30,90);scene.add(fill)
   organs=buildOrgans(T);organs.liver.position.x=-5;organs.liver.scale.x=.86;organs.bladder.position.y=88;flow=buildFlow(T);skin=shell()
   groups={...organs,skin,bones:buildBones(T),blood:flow.group}
   for(const [id,g] of Object.entries(groups)){
     g.traverse(o=>{if(!o.material)return
       o.userData.base=o.material.opacity;o.userData.part=id
       if(organs[id]){o.material.transparent=true;o.material.forceSinglePass=true}
       if(id==='bones')o.renderOrder=2
       if(id==='blood'&&o.isMesh)o.renderOrder=3
       if(id!=='skin'&&o.isMesh)objects.push(o)
     })
     scene.add(g);counts[id]={fade:1}
   }
   canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()})
 }
 function resize(){
   const w=host.clientWidth,h=host.clientHeight
   if(!w||!h||w===width&&h===height)return
   width=w;height=h
   if(!state.flat){
     try{renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix()}
     catch{fallback();return}
   }
   dirty=true
   if(state.flat)mark()
 }
 function fade(instant=false){
   if(state.flat)return
   let key=state.key,all=['overview','whole'].includes(key)
   for(let [id,g] of Object.entries(groups)){
     let visible=layers[organs[id]?'organs':id==='blood'?'vessels':id]
     let value=all?({brain:.72,lungs:.60,gut:.59,bones:.62,blood:.86,skin:1}[id]??1):
       id===key?(id==='bones'?2.15:1):state.isolate?0:({skin:.22,blood:.17,bones:.21}[id]??.105)
     if(!visible)value=0
     if(key==='whole'&&id==='blood'&&visible)value=1
     const fade=counts[id]
     tween.killTweensOf(fade)
     const apply=()=>{
       dirty=true;g.visible=fade.fade>.003
       g.traverse(o=>{if(!o.material)return
         if(id==='skin'){o.material.uniforms.uFade.value=fade.fade;return}
         o.material.opacity=o.userData.base*fade.fade
         o.material.depthWrite=(id!=='bones'||fade.fade>1.3)&&!o.isPoints&&fade.fade>.52
         if(id!=='bones'&&id!=='blood')o.renderOrder=id===key?-2:id==='heart'||id==='thyroid'?0:1
       })
     }
     if(instant||!animating()){fade.fade=value;apply()}
     else tween.to(fade,{fade:value,duration:.54,ease:'power2.out',onUpdate:apply})
   }
 }
 function move(vals,duration=.85){
   focusTween?.kill();focusTween=null
   Object.assign(goal,vals)
   if(!animating()||!duration){Object.assign(orbit,goal);dirty=true;return}
   focusTween=tween.to(orbit,{...goal,duration,ease:'power3.inOut',onUpdate:()=>dirty=true,onComplete:()=>focusTween=null})
 }
 function focus(key,resetIso=true){
   if(!Object.hasOwn(target,key))return
   state.key=key
   if(resetIso)state.isolate=false
   stage.classList.toggle('focused',key!=='overview'&&key!=='whole')
   if(state.flat){fallback();return}
   if(key==='bones')layers.bones=true
   if(key==='blood')layers.vessels=true
   if(organs[key])layers.organs=true
   const [x,y,z,span,yaw]=target[key]
   orbit.yaw=yaw+Math.atan2(Math.sin(orbit.yaw-yaw),Math.cos(orbit.yaw-yaw))
   const fit=['overview','whole','blood','bones'].includes(key)?.46:.88
   move({x,y,z,span,yaw,pitch:0,fit})
   fade();dirty=true
 }
 function draw(){
   const {x,y,z,span,yaw,pitch}=orbit
   const r=span*Math.max(1,orbit.fit*height/width)/(.48016)
   camera.position.set(x+r*Math.sin(yaw)*Math.cos(pitch),y+r*Math.sin(pitch),z+r*Math.cos(yaw)*Math.cos(pitch))
   camera.lookAt(x,y,z);camera.updateMatrixWorld()
   light.position.set(100*Math.sin(yaw-.7+.16*Math.sin(t*.49)),72+10*Math.sin(t*.55),100*Math.cos(yaw-.7+.16*Math.sin(t*.49)))
   const beat=(Math.pow(Math.max(0,Math.sin(t*7.2)),11)+.43*Math.pow(Math.max(0,Math.sin(t*7.2-1.67)),14))*.048
   organs.heart.scale.set(1-beat,1-.6*beat,1+beat*.3)
   const breath=Math.sin(t*1.51)
   organs.lungs.scale.set(1+.019*breath,1+.023*breath,1+.046*breath)
   skin.material.uniforms.uTime.value=t
   flow.update(t)
   el('#orientation').textContent=['Anterior','Left side','Posterior','Right side'][(Math.round(yaw*2/Math.PI)%4+4)%4]
   renderer.render(scene,camera);if(dirty)mark();dirty=false
 }
 function loop(now){
   if(state.flat)return
   requestAnimationFrame(loop)
   if(!width||!height||!host.clientHeight||!host.clientWidth||document.hidden){last=now;return}
   const active=animating()
   if(!dirty&&(!active||now-last<32))return
   if(active)t+=clamp((now-last)*.001,0,.08)
   last=now
   try{draw()}catch{fallback()}
 }
 function pick(e,hover=false){
   if(state.flat||state.isolate||!camera||!ray)return
   const rect=canvas.getBoundingClientRect()
   if(!rect.width||!rect.height)return
   ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera)
   // Avoid testing dense vessel and bone meshes on every mouse movement. On taps,
   // give the organs behind those translucent layers first refusal.
   const visible=objects.filter(o=>o.visible&&groups[o.userData.part]?.visible&&o.material.opacity>.18)
   const hit=test=>ray.intersectObjects(visible.filter(o=>test(o.userData.part)),false)[0]?.object.userData.part
   const part=hit(id=>organs[id])
   if(part||hover)return part
   return hit(id=>id==='blood')||hit(id=>id==='bones')
 }
 let pts=new Map(),down,dist,lastHover=0
 const gap=()=>{let [a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoom(f){
   if(!Number.isFinite(f)||f<=0)return
   const span=clamp(goal.span*f,8,294)
   if(focusTween)move({span},.22)
   else{orbit.span=goal.span=span;dirty=true}
 }
 canvas.onpointerdown=e=>{
   if(state.flat||e.button!==0||pts.size>=2)return
   try{canvas.setPointerCapture(e.pointerId)}catch{}
   pts.set(e.pointerId,{x:e.clientX,y:e.clientY});down=pts.size===1?{x:e.clientX,y:e.clientY}:null
   if(pts.size===2)dist=gap()
 }
 canvas.onpointermove=e=>{
   if(!pts.has(e.pointerId)){
     if(!state.flat&&e.pointerType==='mouse'&&e.timeStamp-lastHover>50){
       lastHover=e.timeStamp
       canvas.style.cursor=pick(e,true)?'pointer':'grab'
     }
     return
   }
   const pt=pts.get(e.pointerId),dx=e.clientX-pt.x,dy=e.clientY-pt.y
   pt.x=e.clientX;pt.y=e.clientY
   if(down&&Math.hypot(pt.x-down.x,pt.y-down.y)>5)down=null
   if(!down){
     if(pts.size===2){let d=gap();zoom(dist/(d||1));dist=d}
     else {
       // Drag takes over orientation only. The selected organ still reaches its final framing.
       if(focusTween&&!state.paused)focusTween.kill(orbit,'yaw,pitch')
       else if(focusTween)move({},0)
       goal.yaw=orbit.yaw-=dx*.011;goal.pitch=orbit.pitch=clamp(orbit.pitch+dy*.008,-1.33,1.33);dirty=true
     }
   }
 }
 canvas.onpointerup=e=>{if(!pts.delete(e.pointerId))return;if(down){const hit=pick(e);if(hit&&hit!==state.key)onPick(hit)}down=null}
 canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(pts.delete(e.pointerId))down=null}
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*.0016,-.19,.19)))}
 function control(action){
   if(action==='pause'){
     state.paused=!state.paused
     focusTween?.paused(state.paused)
     for(const fadeTween of tween.getTweensOf(Object.values(counts)))fadeTween.paused(state.paused)
   }
   if(action==='reduce'){state.reduced=!state.reduced;if(state.reduced){move({},0);fade(true)}}
   if(action==='iso'&&!state.flat&&!['overview','whole'].includes(state.key)){state.isolate=!state.isolate;if(state.isolate)layers[state.key==='blood'?'vessels':state.key==='bones'?'bones':'organs']=true;fade()}
   if(action==='reset')focus(state.key,false)
   if(action==='left'||action==='right')move({yaw:goal.yaw+(action==='left'?1:-1)*Math.PI/5},.32)
   if(action==='in'||action==='out')move({span:clamp(goal.span*(action==='in'?.79:1.26),8,294)},.22)
   if(Object.hasOwn(layers,action)){layers[action]=!layers[action];if(action!=='labels'){state.isolate=false;fade()}if(action==='labels'||state.flat)mark()}
   stage.classList.toggle('paused',state.paused||state.reduced)
   document.body.classList.toggle('reduce',state.reduced)
   dirty=true
 }
 canvas.onkeydown=e=>{const a={ArrowLeft:'left',ArrowRight:'right','+':'in','=':'in','-':'out',Home:'reset'}[e.key];if(a){e.preventDefault();control(a)}}
 try{setup()}catch(e){fallback()}
 resize();fade(true);control('init')
 new ResizeObserver(resize).observe(host)
 requestAnimationFrame(loop)
 return {state,focus,control,resize}
}


// Procedural educational anatomy, in centimetres. The viewer owns lighting, pose and picking.
function buildOrgans(T) {
  const {PI, sin, cos, abs, max, min, exp, sqrt, pow} = Math, TAU=2*PI, V=T.Vector3;
  const out={}, uv=(u,t)=>[sin(u*TAU)*sin(t*PI),cos(t*PI),cos(u*TAU)*sin(t*PI)];
  const soft=(x,n)=>Math.sign(x)*pow(abs(x),n), bell=x=>exp(-x*x);
  let seed=37251;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  // All maps are embedded procedural data. Opposite edges align at the seam.
  const skins={};
  function texture(type){
    if(skins[type])return skins[type];
    const w=512,h=256,p=new Uint8Array(w*h*4);
    for(let j=0;j<h;j++){
      const v=j/h*TAU;
      for(let i=0;i<w;i++){
        const u=i/w*TAU, n=rand()-.5, k=(j*w+i)*4;
        let tone=0;
        if(type==='muscle'){
          const a=32*v+7*u+2*sin(u*3+v)+2*sin(v*3-u*2)+.32*sin(9*v+7*u);
          tone=223+7*sin(a)+10*sin(2*a+sin(7*u+3*v))+7*sin(3*a)+11*cos(6*v+2*u)+n*21;
        }else if(type==='silk'){
          tone=238+3*sin(4*u+2*sin(v))*cos(4*v+sin(2*u))+7*sin(u+4*v)+n*12;
        }else{
          tone=232+7*sin(7*u+3*sin(3*v))*cos(9*v+sin(5*u))+8*sin(2*v+2*u)+n*32;
        }
        p[k]=p[k+1]=p[k+2]=min(255,tone); p[k+3]=255;
      }
    }
    const m=new T.DataTexture(p,w,h);m.wrapS=m.wrapT=T.RepeatWrapping;
    m.generateMipmaps=true;m.minFilter=T.LinearMipmapLinearFilter;m.magFilter=T.LinearFilter;m.needsUpdate=true;
    return skins[type]=m;
  }
  let g,batches;
  function begin(name,x,y,z){
    g=out[name]=new T.Group();g.name=name;g.position.set(x,y,z);batches=new Map();
  }
  function end(){
    // Merge components so branches and lobules don't each require a draw call.
    for(const [style,b] of batches){
      let geom=new T.BufferGeometry();
      for(const [key,data,n] of [['position',b.p,3],['normal',b.n,3],['color',b.c,3],['uv',b.uv,2]])
        geom.setAttribute(key,new T.Float32BufferAttribute(data,n));
      geom.setIndex(b.idx);geom.computeBoundingSphere();
      const [rough,scale]=({muscle:[.47,.033],silk:[.31,.012],gland:[.54,.028],soft:[.54,0],vessel:[.39,0],dark:[.86,0]})[style];
      const map=scale?texture(style):null;
      const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:rough,metalness:0,map,bumpMap:map,bumpScale:scale});
      const m=new T.Mesh(geom,mat);m.name=g.name+' '+style;m.castShadow=m.receiveShadow=true;g.add(m);
    }
    batches=null;
  }
  // Parametric patches recompute their normals after deformation, including the UV seam.
  function patch(style,color,n,m,fn,spherical=true,shade=null){
    let b=batches.get(style);if(!b)batches.set(style,b={p:[],n:[],c:[],uv:[],idx:[]});
    const base=b.p.length/3, c=new T.Color(color),s=n+1, pos=[],idx=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,t=j/m,xyz=fn(u,t,i,j),f=shade?shade(u,t,...xyz):1;
      pos.push(...xyz);b.p.push(...xyz);b.c.push(c.r*f,c.g*f,c.b*f);b.uv.push(u,t);
      if(j<m&&i<n){const a=j*s+i;
        if(spherical){if(j)idx.push(a,a+s,a+1);if(j<m-1)idx.push(a+1,a+s,a+s+1)}
        else idx.push(a,a+1,a+s,a+1,a+s+1,a+s);
      }
    }
    for(const i of idx)b.idx.push(base+i);
    const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));mesh.setIndex(idx);
    mesh.computeVertexNormals();const q=mesh.attributes.normal,v=new V(),tmp=new V();
    for(let j=0;j<=m;j++){
      let a=j*s;
      if(spherical&&(j===0||j===m)){
        v.set(0,0,0);for(let i=a;i<=a+n;i++)v.add(tmp.fromBufferAttribute(q,i));v.normalize();
        for(let i=a;i<=a+n;i++)q.setXYZ(i,v.x,v.y,v.z);
      }else{
        v.fromBufferAttribute(q,a).add(tmp.fromBufferAttribute(q,a+n)).normalize();
        q.setXYZ(a,v.x,v.y,v.z);q.setXYZ(a+n,v.x,v.y,v.z);
      }
    }
    for(const x of q.array)b.n.push(x);
    mesh.dispose();
  }
  function egg(style,c,p,r,n=16,m=10,rot=0,warp=null){
    patch(style,c,n,m,(u,t)=>{
      let [x,y,z]=uv(u,t);if(warp)[x,y,z]=warp(x,y,z,u,t);
      x*=r[0];y*=r[1];z*=r[2];return [p[0]+x*cos(rot)-y*sin(rot),p[1]+y*cos(rot)+x*sin(rot),p[2]+z];
    });
  }
  // Open tubes may have a recessed, darker lumen at either visible end.
  function tube(c,pts,r0,r1=r0,m=18,n=7,style='vessel',rib=null,cap=''){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new V(...p)),false,'centripetal');
    curve.arcLengthDivisions=max(24,m*2);const f=curve.computeFrenetFrames(m,false), ps=curve.getSpacedPoints(m);
    patch(style,c,n,m,(u,t,i,j)=>{
      let angle=u*TAU,rr=(r0+(r1-r0)*t)*(rib?rib(t,angle):1);
      return ps[j].clone().addScaledVector(f.normals[j],rr*cos(angle)).addScaledVector(f.binormals[j],rr*sin(angle)).toArray();
    },false,rib?((u,t)=>.94+.06*sin(9*t)):null);
    for(const side of cap){
      const j=side==='a'?0:m,dr=j?-1:1,r=j?r1:r0;
      const d=f.tangents[j],o=ps[j],a=f.normals[j],bb=f.binormals[j];
      patch('vessel',c,n,3,(u,t)=>{
        let ang=-u*TAU*dr,rad=(1-.13*t)*r;
        return o.clone().addScaledVector(a,rad*cos(ang)).addScaledVector(bb,rad*sin(ang)).addScaledVector(d,-dr*.045*r*sin(t*PI)).toArray()
      },false);
      patch('dark',0x42172c,n,4,(u,t)=>{
        let ang=-u*TAU*dr,rad=.87*r*(1-t);
        return o.clone().addScaledVector(a,rad*cos(ang)).addScaledVector(bb,rad*sin(ang)).addScaledVector(d,dr*r*t*.68).toArray()
      },false);
    }
  }
  const artery=0xd34c4d,vein=0x476dab,blue=0x3f75b1;
  begin('heart',3,128,6);
  {
    // Ventricular mass. The anterior interventricular groove curves down to the apex.
    const sep=t=>.039+.063*t+.015*sin(TAU*t);
    function wall(u,t,raise=0){
      let [x,y,z]=uv(u,t);
      const groove=.084*bell(sin(PI*(u-sep(t)))*10)*sin(t*PI);
      let rr=1-groove-.054*bell((t-.286)/.036)+.022*sin(3*TAU*u+4*t)*sin(t*PI);
      let flare=1+.30*y,skew=2.81*pow(t,2.55)-.58;
      return [skew+x*(4.96*flare*rr+raise),6.12*y-1.0+1.08*x+raise*y,z*(3.6*flare*rr+raise)+.25*x+.16*sin(PI*t)];
    }
    patch('muscle',0xc63647,72,52,(u,t)=>wall(u,t),true,(u,t,x,y,z)=>.99-.28*bell((t-.265)/.075)-.23*bell(sin(PI*(u-sep(t)))*8)+.075*sin(8*u+5*t)+.08*z);
    const auricle=(x,y,z,u,t)=>[x*(1+.15*y),y+.12*sin(x*6)*z*z,z*(1+.06*sin(7*x+3*y))];
    egg('muscle',0xad3040,[-3.13,3.06,-.32],[2.36,2.73,2.65],24,17,-.42,auricle);
    egg('muscle',0xb33145,[2.72,3.16,-1.22],[2.39,2.48,2.33],24,17,.5,auricle);
    egg('muscle',0xd04955,[3.61,3.19,1],[1.04,1.95,1.04],20,12,.89,auricle);
    // Great vessels, from posterior veins to the anterior pulmonary trunk.
    tube(vein,[[-3.87,-.6,-2],[-3.67,2,-1],[-3.35,5,-1],[-3.53,7.75,-1]],1.22,1.01,24,18,'vessel',null,'ab');
    for(const side of [-1,1])for(const row of [0,1])
      tube(artery,[[1,3.53,-2],[2.5*side,4.1-row*1.55,-2.42],[side*5.89,4.51-row*1.6,-2.21]],.76,.56,10,12,'vessel',null,'b');
    tube(0xc84041,[[-1.15,2.5,1.1],[-1.49,5.48,.8],[-.97,7.34,.23],[.67,7.87,-.62],[2.02,6.85,-1.68],[2.2,4.52,-2.42],[1.76,.64,-3]],1.51,1.17,43,22,'vessel',null,'b');
    for(const [x,y,z,dx,r] of [[-1,7,.29,-.96,.66],[.26,7.6,-.3,.1,.48],[1.3,7.15,-1,1.27,.57]])
      tube(0xdb5350,[[x,y,z],[x+dx*.42,8.7,z],[x+dx,9.97-.34*abs(x),z-.21]],r,r*.8,10,13,'vessel',null,'b');
    tube(blue,[[.61,2.1,2.26],[.72,4.27,2.49],[1.71,5.65,1.11],[3.14,5.97,.32],[5.66,5.84,.1]],1.25,.79,27,18,'vessel',null,'b');
    tube(blue,[[1.51,5.68,.55],[.83,6.29,-1.74],[-1.81,6.34,-2.32],[-5.49,6.15,-2.51]],.96,.72,18,15,'vessel',null,'b');
    egg('muscle',0xc3414b,[-3.35,3.71,1.54],[2.17,1.38,1.1],24,14,.32,auricle);
    // Branches cling to the underlying deformed surface.
    function coronary(c,route,r,depth=.05,m=22,tip=.03){
      const pts=[];for(let i=0;i<=m;i++){const [u,t]=route(i/m);pts.push(wall(u,t,depth))}
      tube(c,pts,r,tip,m,r>.1?8:5);
    }
    const lad=t=>[sep(t),t];
    for(let j=0;j<72;j++){
      const t=.27+rand()*.57,u=sep(t)+(rand()-.5)*.044;
      const r=(.08+.21*rand())*(1.15-t*.72);
      egg('soft',0xe3a663,wall(u,t,.012),[r*.89,r*1.19,r],6,4);
    }
    coronary(0xffa365,s=>lad(.24+.68*s),.21,.167,48,.053);
    coronary(0x586aaa,s=>[sep(.278+.62*s)-.019+.004*sin(18*s),.278+.62*s],.126,.14,40);
    coronary(0xf9935f,s=>[.04-.46*s,.265+.16*s+.027*sin(8*s)],.17,.094,43);
    coronary(0x6e789d,s=>[.05-.43*s,.287+.17*s+.028*sin(8*s)],.105,.065,35);
    coronary(0xf7a15e,s=>[.051+.42*s,.245+.071*s+.027*sin(8*s)],.15,.088,40);
    for(let j=0;j<18;j++){
      const side=j%2?1:-1,t0=.29+Math.floor(j/2)*.059+rand()*.03,du=(.076+.078*rand())*side;
      const fn=s=>[sep(t0)+du*s+.006*sin(9*s),t0+(.095+.15*(1-t0))*s*s+.044*s+.013*sin(8*s)];
      coronary(j%4===1?0x7278a5:0xf48b68,fn,.07+(1-t0)*.043,.067,17,.012);
      let [u,v]=fn(.49);
      coronary(0xf18e71,s=>[u+s*du*.72,v+.068*s+.009*sin(s*7)],.05,.041,10,.011);
    }
    for(let j=0;j<11;j++){
      const u0=-.13-j*.052,drift=.03+.098*rand(),wiggle=7+rand()*5;
      coronary(j%3===1?0x746992:0xe38466,s=>[u0+drift*s+.016*sin(wiggle*s),.29+(.37+.08*sin(j))*s+.064*s*s],.104,.075,21,.024);
    }
  }
  end();
  begin('liver',-6,115,5);
  {
    function surface(u,t,h=0){
      let [x,y,z]=uv(u,t); x=soft(x,.82);y=soft(y,.78);z=soft(z,.74);
      const slit=bell((x-.153+.038*y)/.073)*max(0,.35-y);
      const span=(1.07-.385*x)*(1-.055*sin(5*x));
      return [10.55*x-.74*y+h*x,(5.19*y+1.47*(1-y*y))*span+2.08*x+1.06*slit+h*y,
        4.34*z*(1-.29*x)*(.94+.087*y)-.45*slit+.24*cos(x*5)+h*z];
    }
    patch('silk',0xa84446,84,48,(u,t)=>surface(u,t),true,(u,t,x,y,z)=>.95+.13*cos(x*.38)+.022*z-.26*bell((x-1.72)/.59));
    // Falciform ligament and fine capsular branches.
    const line=[];
    for(let j=0;j<=30;j++){const t=.13+.653*j/30;line.push(surface(.0165+.016*t,t,.032))}
    tube(0xeab891,line,.101,.064,30,7);
    for(let j=0;j<8;j++){
      const a=j%2===1?-1:1,t0=.205+Math.floor(j/2)*.112+.055*rand(),sweep=.07*rand()+.033,bend=.07*rand();
      const pts=[];for(let k=0;k<=15;k++){
        const s=k/15;pts.push(surface(.021+a*sweep*s,t0+bend*sin(5*s)+.114*s+.013*sin(12*s),.018));
      }
      tube(0xb55c56,pts,.041,.009,16,5);
    }
    egg('silk',0x929e50,[-2.42,-4.43,-.47],[1.27,2.43,1.21],24,15,-.36,(x,y,z)=>[x*(1-y*.44),y,z*(1-y*.44)]);
    tube(0x96a954,[[-2,-3,-.2],[-.88,-1.2,-2.6],[.04,-1.85,-3.5],[.43,-4.23,-3.36]],.27,.2,14,9);
    tube(0x666899,[[2.9,4,-3],[1.1,2.1,-3.9],[.22,-1.6,-4.2],[1.61,-3.9,-4.53]],.79,.6,16,12,'vessel',null,'ab');
    for(const s of [-1,1]){
      tube(vein,[[.6,-.7,-4.2],[3*s,.8,-3.87],[6*s,1.36,-3.24],[7.5*s,1.5,-1.6]],.46,.087,17,9);
      tube(artery,[[.8,-2.7,-4.25],[1.52*s,-.39,-4.04],[5*s,.06,-3.2]],.22,.052,15,7);
    }
  }
  end();

  // Cellular ridges for secretory tissue. A deterministic 3-D Voronoi field keeps
  // the lobulation continuous across the back, UV seam and poles.
  function field(x,y,z){
    let near=1e5,next=1e5,id=0;
    const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z);
    for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++)for(let k=c-1;k<=c+1;k++){
      let h=(Math.imul(i,73856093)^Math.imul(j,19349663)^Math.imul(k,83492791))>>>0;
      h=Math.imul(h^(h>>>13),0x5bd1e995)>>>0;h^=h>>>15;
      const dx=x-(i+.096+.00317*(h&255)),dy=y-(j+.096+.00317*((h>>>8)&255)),dz=z-(k+.096+.00317*((h>>>16)&255));
      const q=dx*dx+dy*dy+dz*dz;
      if(q<near){next=near;near=q;id=h}
      else if(q<next)next=q;
    }
    return [sqrt(next)-sqrt(near),(id>>>24)/255];
  }
  begin('pancreas',2,111,1);
  {
    let tint;
    function gland(u,t){
      let [a,b,c]=uv(u,t);
      // Long axis from broad head to tail.
      const x=-8.3*b,y=soft(a,.88),z=soft(c,.88),s=(1-b)/2;
      const head=bell((s-.119)/.142);
      let p=x+.4*y-.15*z,
        q=y*(2.22-.5*s+1.98*head)+2.51*s-1.14-1.47*head+.38*sin(10*s)-1.03*head*max(0,-y),
        r=z*(1.8+.96*head-.32*s)+.47*sin(5*s)+.18*y;
      const [gap,cell]=field(p*1.33+.19*sin(q*2.3),q*1.5+.18*sin(r*3.4),r*1.58+.19*sin(p*1.4));
      const bulge=.30*(1-exp(-5.07*gap))+.07*cell+.043*sin(5*q+9*p)*sin(r*5-3*p);
      tint=.66+.28*cell+.28*(1-exp(-5*gap));
      return [p-b*bulge,q+y*bulge,r+z*bulge];
    }
    patch('gland',0xf4ac4d,73,130,gland,true,()=>tint);
    // Uncinate process and the adjacent arterial arcade.
    egg('gland',0xe5a052,[-4.62,-3.34,.08],[1.92,.79,.92],31,18,.27,(x,y,z)=>{
      const d=.89+.24*(1-exp(-6*field(3*x,2*y,2*z)[0]));return [x*d,y*d,z*d];
    });
    const route=[[-6.72,1.11,-.43],[-4.49,1.82,.06],[-3.13,1.76,.88],[-1.45,1.67,1.3],[-.28,1.98,1.11],[.84,1.98,.99],[2.12,1.76,1.35],[3.71,2.46,.71],[4.96,2.74,.43],[6.5,2.31,.26],[8.19,1.69,-.19]];
    tube(0xda5e4b,route,.28,.13,42,10);
    tube(0x6481ab,[[-4.43,-1.61,-1.08],[-3.65,.7,-1.62],[-1.17,1.35,-1.39],[2.93,1.57,-1.16],[7.48,1.92,-1.08]],.49,.26,35,11);
    tube(0xbf5c4a,[[-6.52,1.21,-.19],[-7.48,-.28,.19],[-8.41,-1.89,.24],[-7.6,-4.8,.4],[-6,-5.15,.4],[-4.53,-3.7,.63]],.21,.087,32,8);
    for(const i of [1,3,5,7,8]){
      const [x,y,z]=route[i],w=1.85-.01*x*x;
      tube(0xe47954,[[x,y,z],[x+.31,y-.52,w*.67],[x-.23,y-1,w*.89],[x+.39,y-1.88,w]],.084,.017,14,6);
    }
  }
  end();
  begin('kidneys',0,107,-4);
  for(const side of [-1,1]){
    const cy=side*.79;
    function renal(u,t,offset=0){
      const [x,y,z]=uv(u,t);
      const dip=bell((y-.046)/.43)*max(0,-side*x);
      return [side*(7-.69*y+1.66*dip)+(3.46+offset)*x,(5.84+offset)*y+cy+.4*side*x*y,(2.97+offset)*z*(1-.16*dip)+.37*y];
    }
    patch('silk',0xb9474b,43,31,(u,t)=>renal(u,t),true,(u,t,x,y,z)=>.97-.2*bell((abs(x)-4.7)/1.24)+.035*z);
    const R=pts=>pts.map(([x,y,z])=>[x*side,y+cy,z]);
    egg('silk',0xf8c58d,[5.23*side,cy-.59,0],[1.05,1.68,1.18],15,12);
    tube(0xf4ba86,R([[5.42,.14,.35],[4.82,-1,.7],[4.29,-3.53,.52],[4.35,-6.33,.04]]),.45,.22,20,9,'soft',null,'b');
    tube(artery,R([[.27,.54,.1],[2.76,.81,.14],[4.39,.67,.57],[6.17,1.12,1.25]]),.52,.28,16,11,'vessel',null,'a');
    tube(blue,R([[.31,-.43,.33],[2.37,-.09,.82],[4.29,.11,1.01],[5.85,-.11,1.27]]),.65,.37,16,12,'vessel',null,'a');
    tube(artery,R([[3.83,.81,.49],[4.99,.63,1.34],[5.91,-1.12,1.66]]),.26,.13,12,8);
    for(let i=0;i<6;i++){
      const t0=.33+i*.058, pts=[];
      for(let j=0;j<15;j++){let s=j/14;pts.push(renal(side*(-.136+.136*s+.011*sin(7*s)),t0+.028*sin(6*s)+(i-2.4)*.076*s,.035))}
      tube(i%3===1?0x96628a:0xcf735d,pts,.068,.016,14,5);
    }
    egg('gland',0xe5a452,[6.05*side,cy+5.58,0],[2.36,1.15,1.81],20,12,.24*side,(x,y,z)=>[x*(1-.34*y),y-.52*x*x+.13*sin(8*x+4*z)*z*z,z]);
  }
  end();
  begin('lungs',0,131,1);
  {
    for(const side of [-1,1]){
      function pulmonary(u,t,extend=0){
        let [x,y,z]=uv(u,t);
        let x1=side*x,y1=soft(y,.82),z1=soft(z,.85);
        const cavity=max(0,-x1+.23)*max(0,z1+.21)*bell((y+.34)/.7);
        const breadth=1-.25*y;
        const cut=side>0?4.9:2.22;
        const X=side*(7.72-.75*y+cut*cavity)+x*(7.19*breadth+extend);
        const Y=11.68*y1-1.98*max(-y,0)*x1+1.36*max(-y,0)*z1+extend*y;
        const Z=z1*(6.89*breadth+extend)-1.29*y*y-cavity*cut-.39;
        return [X,Y,Z];
      }
      patch('gland',side<0?0x9e657f:0xa76d8e,47,35,(u,t)=>pulmonary(u,t),true,(u,t,x,y,z)=>.98+.024*z-.11*bell((t-.58-.107*cos(TAU*u))/.014));
      for(const f of [0,1]){
        if(f===1&&side===1)continue;
        const pts=[];for(let i=0;i<=55;i++){
          let u=-.23+.7*i/55;
          const t=f===0?.58+.108*cos(TAU*u):.49-.057*cos(TAU*u+.69);
          pts.push(pulmonary(u,t,.004))
        }
        tube(0x744764,pts,.062,.037,53,5,'soft');
      }
      for(let j=0;j<7;j++){
        let s0=-.185*side,t0=.39+.044*j;
        const path=[];
        for(let k=0;k<=20;k++){
          let t=k/20;path.push(pulmonary(s0+side*(.239*t+.011*sin(8*t)),t0+(j-3.12)*.064*t+.022*sin(t*6),.037));
        }
        tube(j%2===1?0xaf667d:0x82688e,path,.087,.016,20,5);
      }
      const path=[[0,6.8,-1.51],[1.6*side,5.41,-1.4],[4.89*side,3,-.39],[8*side,0,.29]];
      tube(0xc4949a,path,1.07,.57,28,11,'soft',t=>1+.051*sin(19*PI*t));
      tube(0x517ba3,[[.95*side,2,.95],[3.9*side,1.47,.33],[7.5*side,-.33,-.03]],.79,.48,14,10,'vessel',null,'a');
      tube(0xc3626e,[[.77*side,-.42,.64],[4.1*side,-1.11,.86],[7.51*side,-2.33,.24]],.76,.44,14,10,'vessel',null,'a');
    }
    tube(0xb58f9c,[[0,16.7,-.44],[0,11.84,-1.09],[0,6.24,-1.48]],1.06,1.25,48,16,'soft',t=>1+.065*sin(24*PI*t),'a');
  }
  end();

  begin('thyroid',0,151,5.63);
  {
    egg('gland',0xd35974,[0,-.28,0],[1.97,.76,.54],23,15);
    for(const side of [-1,1]){
      let tint;
      function thyroid(u,t,e=0){
        let [x,y,z]=uv(u,t);
        const f=1-.21*y+.038*sin(5*y+3*z);
        let l=field(x*2.89,y*5,z*2.2)[0],d=.95+.085*(1-exp(-7*l));
        tint=.86+.19*(1-exp(-6*l));
        return [side*(1.88+.41*y)+x*(1.16*f*d+e),y*(2.88*d+e)+.29*x*side,z*(1.26*f*d+e)-.29-.4*x*side];
      }
      patch('gland',0xd75276,32,29,(u,t)=>thyroid(u,t),true,()=>tint);
      const line=[];
      for(let i=0;i<=24;i++){let t=i/24;line.push(thyroid(.073*side+.013*sin(t*8),.116+.74*t,.031))}
      tube(0xf7907b,line,.077,.027,20,6);
      for(let i=0;i<6;i++){
        const pts=[];for(let j=0;j<=9;j++){
          let t=j/9;pts.push(thyroid(side*(.073-.157*t)+.009*sin(t*9),.22+.102*i+.131*t,.039))
        }
        tube(i%2?0xcd869b:0xeb896e,pts,.046,.012,9,5);
      }
    }
  }
  end();

  begin('brain',0,170,-.8);
  {
    for(const side of [-1,1]){
      let tint;
      function cortex(u,t){
        const [a,b,c]=uv(u,t);
        let x=3.45*side+3.42*soft(a,.65),y=5.94*soft(b,.79)-.64*c*c+.38*c,z=8.35*soft(c,.89);
        const [gap,cell]=field(.71*x+.29*sin(y*1.44)+.22*sin(z*1.6),.65*y+.34*sin(z*1.39+x*.7),z*.44+.31*cos(y*1.52)+.26*sin(x*.73));
        let fold=1-exp(-6.5*gap),d=.46*fold-.196+.094*cell;
        tint=.49+.51*fold+.11*cell;
        return [x+a*d*(side*a<0?.31:1),y+b*d,z+c*d];
      }
      patch('gland',0xc4869d,73,61,cortex,true,()=>tint);
      egg('gland',0xa77599,[side*1.83,-4.29,-4.13],[2.89,2.27,2.91],24,22,0,(x,y,z)=>{
        let f=1+.058*sin(y*29+z*5);return [x*f,y,z*f];
      })
    }
    tube(0xc88691,[[0,-3.53,-1],[0,-5.91,-1.94],[0,-7.81,-2.83]],1.59,1.02,13,13,'soft',null,'b');
  }
  end();

  begin('gut',0,97,1.43);
  {
    // Ascending, transverse and descending colon, with haustra.
    const colon=[[-9.84,-6.43,1.19],[-10.49,-3.6,1.37],[-10.62,.91,1.43],[-10.1,5.23,1.51],[-8.84,7.48,1.89],[-5.51,6.14,2.97],[-.87,5.38,3.23],[3.84,6.3,3.06],[7.43,7.59,2.43],[9.98,8.44,1.71],[10.73,4.1,1.22],[10.29,-2.42,1.26],[9.58,-6.39,1.66],[6.3,-7.6,2.46],[4.27,-6.09,2.13],[2.44,-5.46,.91],[.9,-7.81,-.85],[0,-10.62,-2]];
    tube(0xbe747c,colon,1.81,1.39,204,17,'gland',(t,a)=>1-.159*pow(.5+.5*cos(TAU*33*t+.69*cos(a*3)),3)+.065*sin(3*a),'b');
    const bowel=[[-9,-4.59,.58],[-6.4,-5.08,1.91],[-2.35,-5.44,2.31],[-.73,-4.37,2.37],[-1.5,-3.33,2.61],[-6.02,-3.02,2.47],[-7.41,-1.61,2.33],[-6.14,-.29,2.55],[-2.76,-.71,2.68],[-.94,.55,2.71],[-2.74,2.11,2.47],[-6.6,1.64,2.41],[-7.66,2.98,2.4],[-5.02,4.05,1.61],[-.85,3.67,1.64],[1.96,1.53,1.89],[1.62,-1.57,2.31],[1.67,-3.87,2.72],[3.84,-3.66,2.61],[6.54,-4.92,1.97],[7.79,-3,1.73],[6.39,-1.66,2.11],[3.74,-1.31,2.57],[4.21,.6,2.53],[6.9,.32,2.11],[7.92,1.75,1.94],[6.83,3.15,1.66],[3.79,3.43,1.89],[1.81,4.64,1.36],[-.27,6.25,.32],[.81,7.08,-.05]];
    tube(0xd88c7d,bowel,1.08,1.05,197,12,'silk',(t,a)=>1+.033*cos(35*TAU*t+.36*cos(4*a)));
    tube(0xc6838a,[[-9.74,-6.07,1.26],[-9.98,-7.24,1.33],[-9.52,-8.21,.95],[-9.76,-9.11,.24]],.49,.34,18,9);
    egg('silk',0xb56971,[-9.78,-6.18,1.14],[1.61,1.6,1.65],18,13);
    const upper=new T.CatmullRomCurve3([[3.34,20.04,-.78],[3.82,18.14,-.56],[6.07,18.72,-.1],[8.33,17.94,.17],[9.73,15.48,.46],[9.43,12.42,.58],[7.86,10.15,.71],[5.08,9.16,.69],[1.55,9.33,.16],[.14,9.16,-.23],[-.36,8.88,-.4],[-.03,7.55,-.34],[.91,6.87,.24]].map(p=>new V(...p)));
    const lower=new T.CatmullRomCurve3([[1.13,20.04,-.78],[1.64,17.69,-.54],[2.28,16.07,-.2],[3.13,14.76,.12],[3.48,13.28,.42],[3.45,12.76,.54],[2.89,12,.52],[2.38,11.47,.49],[1.19,11.38,.16],[-.36,11.17,-.23],[-2.11,9.52,-.4],[-1.91,6.97,-.34],[-.49,5.27,.24]].map(p=>new V(...p)));
    patch('silk',0xc87878,28,60,(u,t)=>{
      const a=upper.getPoint(t),b=lower.getPoint(t),s=.5+.5*cos(TAU*u),r=1.04+1.69*bell((t-.358)/.204);
      return [a.x*s+b.x*(1-s),a.y*s+b.y*(1-s),a.z+r*sin(TAU*u)];
    },false);
  }
  end();

  begin('bladder',0,85,2.76);
  {
    const bladder=(u,t,e=0)=>{
      const [x,y,z]=uv(u,t),k=1+.27*y+.026*sin(3*TAU*u+4*t)*sin(PI*t);
      return [x*(4.31*k+e),y*(4.05+e),z*(3.57*k+e)];
    }
    patch('muscle',0xd78689,38,26,(u,t)=>bladder(u,t),true,(u,t,x,y,z)=>1-.24*t+.03*z);
    tube(0xe69b8d,[[0,-3.21,0],[0,-4.42,.08],[0,-5.93,.49]],.89,.52,14,11,'soft',null,'b');
    for(let side of [-1,1]){
      tube(0xe9b492,[[2.09*side,-1.4,-1.53],[3.31*side,.19,-2.07],[3.57*side,3.83,-2.14],[4.42*side,6.16,-2.46]],.39,.27,21,9,'soft',null,'b');
      for(let j=0;j<6;j++){
        const line=[];for(let i=0;i<=14;i++){
          const s=i/14;
          line.push(bladder(side*(.148-s*(.028*j))+.009*sin(13*s),.83-.61*s+.022*cos(8*s+j),.027));
        }
        tube(j%2?0xcb706b:0xba6a78,line,.069,.018,14,5);
      }
    }
  }
  end();
  return out;
}

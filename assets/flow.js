// Schematic circulatory anatomy, dimensions in viewer-space centimetres.

function buildFlow(T) {
  const group = new T.Group();
  group.name = 'Circulation';
  const V = T.Vector3, red = 0, blue = 1;
  const layers = [[],[],[],[]], paths = [];
  let seed = 91573;
  const rng = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  const point = a => Array.isArray(a) ? new V(...a) : a.clone();
  function vessel(type, r, nodes, tip = r*.19, pulse = 0) {
    const points = nodes.map(point).filter((v,i,a) => i===0 || v.distanceToSquared(a[i-1])>.00001);
    if (points.length<2) return;
    const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
    curve.arcLengthDivisions = Math.min(180,points.length*7);
    const len = curve.getLength();
    const sides = r>.55 ? 11 : r>.31 ? 8 : r>=.17 ? 6 : 5;
    const n = Math.max(points.length*2-1,Math.ceil(len*(r>=.26?1.25:0.94)));
    const geom = new T.TubeGeometry(curve,n,1,sides,false);
    // Rescale every cross-section about its center to taper towards the periphery.
    const pos = geom.attributes.position, ns = geom.attributes.normal;
    const v = new V(), dir = new V();
    for(let i=0;i<=n;i++){
      const t = i/n, center = curve.getPointAt(t);
      const radius = (r+(tip-r)*Math.pow(t,1.33))*(1+.022*Math.sin(t*len*1.5));
      for (let j=0;j<=sides;j++) {
        const k=i*(sides+1)+j;
        v.copy(center).addScaledVector(dir.fromBufferAttribute(ns,k),radius);
        pos.setXYZ(k,v.x,v.y,v.z);
      }
    }
    layers[type+(r<.205?2:0)].push(geom);
    if(pulse && len>4) paths.push({curve,type,len,speed:pulse,rad:r});
    return curve;
  }
  const from = (line,t) => line.getPointAt(t);
  const A = (r,p,end,speed) => vessel(red,r,p,end,speed);
  const B = (r,p,end,speed) => vessel(blue,r,p,end,speed);
  // Ascending aorta and arch, descending aorta, superior and inferior vena cava.
  const arch = A(.90,[[2.9,129,5.8],[1.4,132.1,6],[.3,135.7,4.9],[1.4,137.5,2.7],[3.35,136.4,.4],[3.1,132,-1.5],[2.1,127,-2.25],[1.25,118,-2.45],[1,110,-2.5],[.85,100,-2.35],[.52,96,-2.4]],.52,21);
  const cava = B(.82,[[-.8,128.7,4.2],[-1.3,123.2,2.2],[-1.55,118.3,.3],[-1,112.1,-1.9],[-.9,102.5,-2.15],[-.68,95.7,-2.2]],.66,16);
  const svc = B(.80,[[-.8,130,5.3],[-1.8,135.5,3.2],[-2.45,140.3,2.7]],.65,14);
  // Abdominal and portal circulations.
  A(.38,[from(arch,.568),[1.8,115,0],[.3,115.4,2],[-3.3,116,2.5],[-8,115.8,3.6],[-12.5,114,3.1]],.11,13);
  A(.30,[from(arch,.596),[2,113.8,.6],[5.3,114.1,2],[7.7,114.8,1.8],[10,114,1.1]],.085,10);
  B(.45,[from(cava,.33),[-4,118,2],[-8.5,117,3.2],[-11.3,115.2,3.1]],.15,10);
  const mes = A(.31,[from(arch,.66),[1.45,110,.4],[1.4,107,2.65],[.2,103,3.2],[-.3,99,3.6],[-4.5,95,3]],.095,12);
  const portal = B(.40,[[-6.3,114.5,3.8],[-3.45,113,1.6],[-.7,111.5,1.5],[.3,108,2.75],[-.42,104,3],[-1.1,101,3.4],[-3.7,97,3.25]],.11,10);
  B(.25,[from(portal,.37),[3.9,110.6,1.35],[7.3,111,1.5],[10.4,112,1]],.06);
  for(const s of [-1,1]) {
    const m = (x,y,z) => [x*s,y,z];
    const local = (t,r,pts,last,vel) => vessel(t,r,pts.map(p=>Array.isArray(p)?m(...p):p),last,vel);
    const a = (r,pts,last,vel) => local(red,r,pts,last,vel);
    const b = (r,pts,last,vel) => local(blue,r,pts,last,vel);
    const sprout = (t,parent,q,r,pts) => local(t,r,[from(parent,q),...pts],.031);
    // A paired pulmonary fan at each hilar root.
    for(const t of [red,blue]) {
      const z=t===red?2.8:1.2;
      const stalk = local(t,.44,[t===red?[1.8,128.8,4.9]:[-.65,131.9,5.5],[4,131,z],[6.7,131,z-.7],[8.1,132,z-1.1],[8.8,136,z-1.6],[10.2,140,z-.9]],.12,11);
      const low = local(t,.29,[from(stalk,.52),[8.5+t,129.3,z-.55],[9.2+t,125.5,z-.8],[9.5+t,120.3,z-.85]],.061,8);
      sprout(t,stalk,.75,.17,[[11,135.1,z],[12.75,137.7,z-.7]]);
      sprout(t,stalk,.65,.16,[[10.6,132.2,z-.3],[13.6,133.1,z-1.2]]);
      sprout(t,low,.3,.166,[[10.9,128,z],[12.5,125.1,z-1.25],[14,124,z-2]]);
      sprout(t,low,.62,.13,[[8.55,124,z],[7.3,121,z-.4]]);
    }
    // Carotids and jugulars, including branches toward temples, face and scalp.
    const stem = a(.51,[from(arch,s<0?.191:.255),[s<0?2.35:3.35,139,3.4],[3.5,142.2,3.15],[3.25,146,3.25],[3.04,151,2.85],[3.48,155,2.1],[4,159,1.55],[3.4,163.2,1],[3,167,2]],.19,17);
    const vein = b(.56,[from(svc,1),[s<0?3.8:1.9,141.5,2.55],[4.6,144,2.4],[4.42,147,2.5],[4.1,151,1.9],[3.82,155,1.5],[4.26,159,1.6],[4.35,165,1],[4,168,1.85]],.2,14);
    for(const t of [red,blue]){
      const root=t?vein:stem;
      const temporal=local(t,.189,[from(root,.685),[5.17,159.4,2.9+t],[6.42,162,2.7+t],[6.86,165.5,2.55+t],[6.76,169,3.6+t],[6.25,173,3.4+t],[4,176.7,2.9+t],[1.05,178.1,2.1+t]],.035,9);
      sprout(t,temporal,.52,.107,[[6.1,170.3,5.4+t*.5],[4.1,172.4,6.05+t*.4],[3.1,174.5,5.4]]);
      sprout(t,temporal,.61,.10,[[6.95,172.3,1.2],[6.2,174,-2.3],[4.75,175,-3.7]]);
      sprout(t,temporal,.36,.081,[[6.5,166,4.55+t*.5],[5.5,167,5.3+t*.5],[4.3,167.1,5.6+t*.42]]);
      const facial=local(t,.145,[from(root,.59),[3.55,156.32,2.2+t*.15],[3.8,157.5,3.5+t*.72],[4.45,158.4,5.3+t*.5],[3.9,160.4,6.92-t*.66],[2.77,161.4,7.13-t*.6],[2.3,163.4,7.44-t*.55],[1.48,165.2,7.6-t*.54]],.038);
      sprout(t,facial,.55,.078,[[2.5,159.82,7.75-t*.45],[1.1,160,7.8-t*.45]]);
      const brow=local(t,.106,[from(facial,.94),[1.54,166.2,8.1+t*.35],[1.92,169.52,8.16+t*.29],[1.56,172.25,7.15+t*.23],[.78,174.2,6.33+t*.2]],.028);
      sprout(t,brow,.47,.068,[[2.85,170.5,7.82],[4.2,170.78,6.64]]);
      const inside=local(t,.15,[from(root,.96),[4.2,168.9,1.86+t],[5.1,171.6,2.2+t],[2.5,174.5,1+t],[.8,176.2,1+t]],.035);
      sprout(t,inside,.34,.105,[[4.35,171,-1],[3.9,172,-3.6],[2.3,173,-5.2]]);
      local(t,.19,[from(root,.36),[3.35,149,-.3-t],[2.9,154,-2.8-t],[3.21,159,-3.2-t],[3.56,164,-4.36-t],[5.05,169,-5.76-t],[4.62,172.65,-5.35-t],[2.8,175.4,-4.6-t]],.045);
      sprout(t,root,.50,.126,[[2.55,151,3.55+t*.35],[1.65,150,3.82+t*.38],[.64,150.42,3.9+t*.33]]);
    }
    // Subclavian and brachial trunks.
    const armA=a(.428,[from(stem,.24),[7.1,144.2,2.44],[11.9,144.1,2.05],[15.85,142.6,1.3],[18.72,141.3,1.18],[20.75,136.6,1.33],[22,131.2,1.63],[23.51,124.1,1.26],[25.15,117,1.63],[25.9,114.95,1.55]],.235,18);
    const armB=b(.462,[from(vein,.16),[7.05,142.35,3.3],[11.3,141.88,3.11],[15.8,141.39,2.3],[18.92,140.3,1.85],[20.5,135.55,2.05],[21.11,130.02,2.41],[22.1,125,2.09],[23.8,120,1.71],[24.35,117.5,1.67],[25,115.58,1.52]],.258,14);
    const cephalic=b(.247,[from(armB,.23),[15.25,143.95,3.66],[18.88,144.3,4.15],[21.55,141.5,3.8],[23.32,136.25,3.35],[24.35,131,3.42],[25.1,126.55,3.14],[26.53,121.4,2.12],[27.3,117.1,1.55],[28.2,113,1.9],[29.55,107.4,3.18],[30.1,103.5,3.13],[31.76,98.3,2.26],[32.84,91.2,2.08]],.093,11);
    b(.2,[from(armB,.89),[26.1,117,1.87],[27.3,115,1.78],from(cephalic,.615)],.124);
    const azygos=b(.23,[from(svc,.81),[2.42,137.42,1.1],[2.3,137.6,-2.73],[2.5,135.7,-4.1],[2.6,128,-4.4],[2.45,121,-4.2],[2,116,-4.1]],.086,7);
    for(const t of [red,blue]){
      const root=t?armB:armA;
      const h=t?.18:0;
      const delt = local(t,.195,[from(root,.37),[19.6,143,2.86+h],[21.95,144.55,2.61+h],[23.7,141.4,1.5+h],[24.35,138.6,1.4+h],[24.5,135.3,.8+h]],.043);
      sprout(t,delt,.51,.134,[[23.25,143.36,-1.5],[22.6,142,-3.95],[22.6,139,-4.4]]);
      sprout(t,delt,.28,.119,[[20,146,2.7],[18.57,147,1.4],[16,147.97,.8]]);
      const deep=local(t,.215,[from(root,.51),[21,134.6,-1.4-t],[23.18,130,-2.3-t],[24.6,124.48,-2.85-t],[25.7,120.26,-2.28-t],[26.22,115,-2-t]],.048);
      sprout(t,deep,.43,.127,[[24.88,129.5,-1.67-t],[26.1,126,-.71-t],[26.8,123,-1.3]]);
      sprout(t,root,.54,.158,[[21.3,135,2.96],[22.4+t*.73,132,3.79],[22.7+t*.9,128.8,3.18],[24.2+t*.96,124,2.74]]);
      sprout(t,root,.70,.123,[[23.88,125,2.56],[24.1+t,122,2.67],[25+t,119,1.92]]);
      const radial=local(t,.211,[from(root,1),[26.9-t*.9,112.5,1.58+t*.75],[28.15-t*.58,109.89,2.39+t*.72],[29.12-t*.61,106.8,2.5+t*.78],[30.11-t*.62,101.2,2.99+t*.5],[31.58-t*.62,95.4,3.12+t*.31],[32.43-t*.66,91.2,2.88+t*.36],[33.54-t*.5,88,2.95+t*.3]],.114,15);
      const ulnar=local(t,.201,[from(root,.97),[25.28-t*.57,112,1.5+t*.59],[25.94-t*.53,109.9,2.16+t*.6],[26.62-t*.52,106.28,2.2+t*.64],[28.74-t*.49,100.6,2.62+t*.58],[29.9-t*.48,96.3,2.8+t*.52],[30.98-t*.46,91.35,2.85+t*.49],[31.1-t*.37,87.8,2.9+t*.45]],.104,13);
      sprout(t,radial,.16,.129,[[28,111,.28],[29.45,107+.5*t,-1.21],[30.2,102,-.86],[31.24,98.15,-.1]]);
      sprout(t,ulnar,.26,.13,[[27.24-t*.7,107,2.64],[28.44-t*.7,103,3.28],[29.23-t*.7,100,3.3]]);
      sprout(t,ulnar,.42,.105,[[27,103,-.3],[28.69,99.5,-.2],[29.37,97.6,.47]]);
      sprout(t,radial,.5,.105,[[30.76,100.05,2.05],[31.8,97.35,1.13],[32.22,94,.8]]);
      const palmar=local(t,.133,[from(ulnar,1),[31.75,85.62+t*.7,4.54],[33.23,85.04+t*.8,3.28],[34.04,85.74+t*.7,1.86],from(radial,1)],.095);
      for(let f=0;f<4;f++){
        const x = [32.1,33.77,34.85,35.12][f]+t*.24, z = [5.53,3.12,.78,-1.08][f];
        sprout(t,palmar,.20+.206*f,.074,[[x,82.35,z],[x+.15,79.1,[6.16,3.29,.61,-1.72][f]],[x,[76.5,74.61,76.45,78.4][f],[6.62,3.22,.52,-2.04][f]]]);
      }
      sprout(t,ulnar,.95,.098,[[30.27,88.21,4.58],[29.28,86.4,5.7],[28.4,84.15,6.68],[28.05,82.85,7.14]]);
      // Intercostals fan around the thorax. The subcutaneous network drapes over the ribs.
      const mam = local(t,.205,[from(root,.22),[6.1+t,140.5,5.3],[4.2+t*.8,137,7.72],[3.34+t*.8,132,8.9],[3.22+t*.8,125.3,8.92],[3.8+t*.8,120.25,7.66],[4.4+t*.8,115.3,6.52]],.071,10);
      for(let k=0;k<5;k++){
        const y=138.6-k*4.01-t*1.02, z=[7.77,8.87,9.4,8.91,8.4][k]-.53*t;
        const outer=local(t,.124,[from(mam,.205+k*.157),[5.8,y-.3,z],[8,y-.01,z-.52],[11.24,y+.9,z-1.8],[14.03,y+1.78,z-4.37],[14.16,y+1.91,.79]],.031);
        sprout(t,outer,.37,.071,[[9,y-1.11,z-.65],[10.1,y-1.8,z-1.4],[11.9,y-1.67,z-2.41]]);
      }
      for(let k=0;k<6;k++){
        const y=137.1-k*3.64-t*.78;
        const depthLift=Math.max(0,k-3)*.8;
        const back=local(t,.147,[from(t?azygos:arch,t?.325+k*.12:.236+k*.078),[3.53,y,-4.79],[6,y-.42,-7.61+depthLift*.5],[9.65,y-.51,-6.94+depthLift],[13.18,y+.35,-4.36+depthLift],[14.4-k*.12,y+.76,-1.39+depthLift]],.039);
        sprout(t,back,.4,.074,[[7.4,y-1.62,-7.53],[9.4,y-2.07,-6.89+depthLift]]);
      }
      // Renal and intestinal branches.
      const renal = local(t,.326,[from(t?cava:arch,t?.61:.718),[3.5,109.1-t*1.3,-2.3],[5.8,108.55-t*1.05,-2.7],[7.6,108.85-t*.77,-3.6],[8.69,110.2-t*.54,-4.41]],.084,13);
      sprout(t,renal,.67,.18,[[7.4,107-t*.62,-3.3],[8.33,105-t*.55,-3.76],[8.89,103.5,-4.25]]);
      sprout(t,renal,.7,.162,[[6.6,110.1-t*.42,-3.95],[7.91,111.5-t*.57,-4.37]]);
      for(let k=0;k<4;k++){
        const y=107-k*3.25-t*.63;
        const fan=local(t,.135,[from(t?portal:mes,(t?.52:.34)+k*.12),[2.7,y,3.36],[4.2,y-.86,3.57],[7,y-1.3,3.63],[9.1,y-.91,3.21]],.04);
        sprout(t,fan,.53,.084,[[5.8,y-1.99,3.47],[7.8,y-2.35,3.2]]);
      }
      const ab=local(t,.15,[from(mam,.91),[6.3+t*.85,113,6.35],[8.23+t*.98,109.2,6.15],[8.97+t,104,5.63],[10.9+t,98.3,5.2],[10.6+t,94.7,5.32]],.05);
      sprout(t,ab,.48,.092,[[6.6+t,105.9,7.5],[4.9+t,103.35,7.61],[4.5+t,101.11,7.4]]);
      sprout(t,ab,.2,.1,[[9.3+t,112,5.58],[11.7+t,109.4,4.5],[12.3+t,106,3.2]]);
      sprout(t,ab,.73,.084,[[8.3+t,98.62,6.64],[6.6+t,96.91,6.7]]);
    }
    // Iliac, femoral and popliteal trunks. The superficial veins take 
    // separate routes around the knee and ankle.
    const femA=a(.433,[from(arch,1),[2.45,93.8,-1.74],[4.75,91.5,-.27],[6.69,88.91,2.55],[7.55,86.32,4.1],[7.66,81.97,4.44],[7.18,76.71,4.06],[7,72.25,3],[7.01,67.33,1.6],[7.52,60.1,.06],[8.94,54.16,-1.28],[9.95,48.72,-1.55],[10.06,45,-1.45]],.268,19);
    const femB=b(.487,[from(cava,1),[1.83,93.63,-1],[3.9,91.52,.32],[5.52,88.7,2.78],[6.3,85.83,4.3],[6.4,81.46,4.63],[5.9,76.1,4],[5.88,71.9,2.95],[6,66.85,1.75],[6.68,59.92,.43],[8,54.38,-1.22],[9.1,48.88,-1.6],[9.13,45.1,-1.45]],.29,15);
    const sap = b(.227,[from(femB,.34),[4.45,77.33,4.97],[3.75,71.11,3.9],[4.24,65.06,3.1],[4.9,59.5,2.9],[5.78,54.82,2.27],[6.26,49.38,1.38],[6.03,44,1.2],[6.66,38.85,1.65],[7.21,33,1.63],[7.86,27.46,1.33],[7.92,20.45,.77],[8.64,14.15,.58],[8.95,8.1,1.52],[9.4,5,5.1],[10.03,4.2,8.47]],.094,12);
    sprout(blue,sap,.155,.146,[[5.9,63.55,4.1],[7.05,61.27,5.39],[8.6,57.29,5.34]]);
    sprout(blue,sap,.544,.136,[[7.9,33.46,2.35],[8.44,30.73,2.54],[8.8,26.3,2.47]]);
    for(const t of [red,blue]){
      const top=t?femB:femA;
      const hip=local(t,.287,[from(top,.102),[5.71,92.32,-2.77-t],[9.75,91.5,-4.65-t],[11.61,88.39,-4.92-t],[12.1,84.56,-4.43-t],[12.48,81.72,-3.8-t]],.07,10);
      sprout(t,hip,.4,.16,[[10.3,94.36,-4.42-t],[12.53,95.75,-3.24-t],[13.91,95.98,-1.76-t]]);
      sprout(t,hip,.69,.145,[[13.2,87.27,-2.34-t],[14.27,85.35,-1.3-t],[14.44,83.31,-.62-t]]);
      sprout(t,top,.12,.21,[[3.69-t*.7,88,1.8],[2.7-t*.65,86.55,2.5],[1.38,85,3.5]]);
      const quad=local(t,.27,[from(top,.265),[9.25,82.11,3.87+t*.65],[11.28+t,78.52,4.48+t*.62],[12.04+t,72.01,4.9],[12.67+t,66.09,4.08],[12.38+t,60,3.9],[12.41+t,54,3.2]],.076,11);
      sprout(t,quad,.22,.139,[[13.2+t*.55,79.74,3.21],[14.6+t*.55,76.5,2.54],[15.3+t*.55,73.4,1.9]]);
      sprout(t,quad,.35,.162,[[10.15+t*.66,71.6,5.42],[9.8+t*.66,68,5.95],[10.35+t*.66,64.4,5.19],[10.25+t*.66,61.3,5.33]]);
      sprout(t,quad,.48,.128,[[13.79+t*.54,66.14,3.04],[14.56+t*.52,63.12,1.94],[14.73+t*.4,59.32,1.16]]);
      sprout(t,quad,.8,.126,[[11.3+t*.63,56.13,4.2],[11.88+t*.69,53.1,4.08],[12.53+t*.49,50,3.64]]);
      const profunda=local(t,.272,[from(top,.32),[9.98+t,79.32,.11],[10.91+t,75.74,-3.81],[11.42+t,70.36,-4.41],[10.86+t,65.49,-4.11],[10.51+t,59.24,-3.09],[10.4+t,53.31,-2.56]],.074,11);
      sprout(t,profunda,.42,.155,[[9.15+t*.74,70.67,-5.1],[8.05+t*.7,67.63,-4.85],[7.31+t*.7,63.44,-3.38]]);
      sprout(t,profunda,.6,.163,[[12.74+t*.5,63.11,-3.59],[13.14+t*.64,60.43,-2.42],[13.22+t*.45,56.34,-1.81]]);
      sprout(t,top,.53,.174,[[5.6-t*.8,65.83,.16],[5.84-t*.79,62.24,-1],[6.23-t*.64,59.56,-.71]]);
      sprout(t,top,.65,.159,[[7.95-t*.64,59.42,2.34],[8.55-t*.63,54.92,3.81],[7.88-t*.66,51.61,3.69]]);
      // Around the patella and the head of the tibia.
      for(const k of [-1,1]){
        const ring = local(t,.161,[from(top,.839),[10+1.91*k,52.1-t,-.54],[10+3.11*k,49.8-t,1.3],[10+3.02*k,47.09-t,2.43],[10+2.11*k,44.25-t,3.49],[10+.57*k,43.31-t,3.81]],.042);
        sprout(t,ring,.51,.105,[[10+k*2.35,48.83-t,3.8],[10+k*1.14,49.35-t,4.49],[10,49.32-t,4.77]]);
      }
      const shin=local(t,.232,[from(top,1),[11.21+t*.65,43.41,-.09],[11.11+t*.65,41.26,1.83],[10.85+t*.64,37.1,2.47],[10.91+t*.63,32,2.79],[11.1+t*.61,26.31,2.58],[11.3+t*.61,18.95,1.92],[11.12+t*.6,12.5,1.72],[11.03+t*.57,8,1.64],[11.3+t*.57,5.4,5.68],[11.44+t*.52,4.48,9.31],[11.61+t*.46,2.82,13.94]],.093,15);
      const calf=local(t,.23,[from(top,.96),[9.65-t*.64,42.4,-1.86],[9.52-t*.65,37.62,-2.88],[9.8-t*.66,32,-3.08],[10.11-t*.64,24.6,-2.05],[10.34-t*.62,18.14,-1.28],[10.12-t*.6,12.87,-1.21],[10.13-t*.59,8.01,-1.31],[9.89-t*.59,5.75,.64],[10.27-t*.58,3,3.9],[10.76-t*.56,2.5,10.9]],.088,12);
      const fib = local(t,.16,[from(calf,.11),[12+t*.63,41,-2.3],[13.1+t*.68,37.5,-3.09],[13.24+t*.67,32.85,-2.77],[12.85+t*.64,27,-1.84],[12.44+t*.6,19,-1.23],[12.14+t*.51,12,-.53],[12.4+t*.5,8,.15]],.039);
      sprout(t,fib,.27,.119,[[13.97+t*.75,34.71,-.92],[14.12+t*.72,31.22,.33],[13.61+t*.7,28.21,.64]]);
      sprout(t,shin,.19,.131,[[12.38+t*.63,36.98,2.34],[13.01+t*.6,34.03,2.11],[12.98+t*.51,30.6,1.45]]);
      sprout(t,shin,.27,.111,[[10.11-t*.63,31.19,2.78],[9.53-t*.6,28.28,2.31],[9.05-t*.51,24.66,1.78]]);
      sprout(t,calf,.12,.145,[[8.19-t*.64,39.82,-2.61],[7.44-t*.66,36.5,-2.26],[7.7-t*.58,33.56,-1.43],[8.3-t*.61,30.46,-.82]]);
      sprout(t,calf,.34,.13,[[11.48+t*.48,28.75,-3.24],[11.83+t*.46,25.73,-2.33],[11.51+t*.44,22.1,-1.8]]);
      sprout(t,shin,.54,.108,[[12.38+t*.52,16.88,1.39],[12.56+t*.49,13.51,1.11],[12.64+t*.44,10.54,.88]]);
      for(let k=0;k<5;k++){
        const x=8.5+1.48*k+t*.35;
        sprout(t,shin,.875+k*.013,.083,[[x*.68+3.54,3.08,12.12],[x,2.39,14.71-.32*k],[x+.45,1.7,16.5-.58*k]]);
      }
    }
  }
  // Two draw calls each for the trunks and finer, softer branches.
  const colors=[0xff4a50,0x199ee9,0xfa626e,0x2caeff];
  layers.forEach((batch,i)=>{
    const geo=mergeGeometries(batch,false);
    const mat=new T.MeshStandardMaterial({color:colors[i],emissive:colors[i],emissiveIntensity:i<2?.45:.54,metalness:.07,roughness:.38,transparent:true,opacity:i<2?.97:.78});
    const mesh=new T.Mesh(geo,mat);
    mesh.name=['Arteries','Veins','Arterioles','Venules'][i];
    group.add(mesh);
    batch.forEach(g=>g.dispose());
  });
  // Two additive point batches. Each sprite has a bright core and a faint falloff.
  const resolution=48, pixels = new Uint8Array(resolution*resolution*4);
  for(let y=0;y<resolution;y++)for(let x=0;x<resolution;x++){
    const d=Math.hypot(x+.5-resolution*.5,y+.5-resolution*.5)/(resolution*.5);
    const k=(y*resolution+x)*4;
    pixels[k]=pixels[k+1]=pixels[k+2]=255;
    pixels[k+3]=Math.round(255*Math.min(1,Math.pow(1-Math.min(d,1),2.55)*.48+Math.exp(-d*d*39)));
  }
  const disc=new T.DataTexture(pixels,resolution,resolution,T.RGBAFormat);
  disc.magFilter=T.LinearFilter;
  disc.minFilter=T.LinearFilter;
  disc.needsUpdate=true;
  const runners = [red,blue].map(type=>{
    const particles=[];
    for(const p of paths) if(p.type===type){
      const count = Math.max(1,Math.round(p.len/21));
      const offset = rng();
      const samples=p.curve.getSpacedPoints(Math.max(14,Math.ceil(p.len*1.55)));
      const speed=(.90+.2*rng())*p.speed/p.len;
      for(let j=0;j<count;j++) particles.push({samples,speed,phase:(j+offset)/count});
    }
    const geom=new T.BufferGeometry();
    const attr=new T.BufferAttribute(new Float32Array(particles.length*3),3).setUsage(T.DynamicDrawUsage);
    geom.setAttribute('position',attr);
    const mat = new T.PointsMaterial({color:type===red?0xffb79b:0x8eeeff, map:disc, size:6.7, sizeAttenuation:true, opacity:.94, blending:T.AdditiveBlending, transparent:true,depthWrite:false,depthTest:false,toneMapped:false});
    const cloud = new T.Points(geom,mat);
    cloud.name=type===red?'Arterial pulse':'Venous return';
    cloud.frustumCulled=false;
    cloud.renderOrder = 6;
    group.add(cloud);
    const v=new V();
    return function(time){
      particles.forEach(({samples,speed,phase},j)=>{
        const t=(phase+time*speed)%1;
        const n=(type===red?t:1-t)*(samples.length-1),i=Math.min(n|0,samples.length-2);
        v.lerpVectors(samples[i],samples[i+1],n-i);
        attr.setXYZ(j,v.x,v.y,v.z);
      });
      attr.needsUpdate=true;
    };
  });
  function update(seconds=0){
    if(!group.visible) return;
    const t=seconds+.027*Math.sin(2*Math.PI*1.12*seconds)+.028;
    runners[0](t); runners[1](t);
  }
  update(0);
  return {group,update};
}

import * as T from 'boat/vendor/three.module.min.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function treasure(portrait){
  const canvas=document.createElement('canvas'),r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  r.setSize(960,540,false);r.setClearColor(0,0);r.localClippingEnabled=false;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,16/9,1,2500),cut=new T.Plane(new T.Vector3(0,1,0),.2);
  scene.add(new T.HemisphereLight(0xffefce,0x72aeb5,1.9));
  const sun=new T.DirectionalLight(0xffe2a2,2.65);sun.position.set(-120,280,-90);scene.add(sun);
  const fill=new T.DirectionalLight(0xcef5ff,.95);fill.position.set(120,75,130);scene.add(fill);
  function mat(color,rough=.45,metal=.12){
    return new T.MeshStandardMaterial({color,roughness:rough,metalness:metal,clippingPlanes:[cut]});
  }
  const dark=mat('#16464a'),blue=mat('#287b79'),edge=mat('#bc8240',.39,.28),brass=mat('#f7c45f',.29,.27),pale=mat('#ffe299',.34,.21),inside=mat('#3a382c'),gold=mat('#efae37',.28,.26);
  const root=new T.Group();scene.add(root);
  function mesh(parent,geo,material,x,y,z){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o;
  }
  const box=(p,x,y,z,w,h,d,m)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
  function cyl(p,x,y,z,a,b,h,m,n=24){return mesh(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z);}
  box(root,0,2,0,34,4.5,22,dark);
  box(root,0,7,-10.3,34,10,2,blue);box(root,0,7,10.3,34,10,2,blue);
  for(const side of [-1,1]){
    box(root,side*16.2,7,0,1.9,10,21,blue);
    box(root,side*11,7,10.9,2.4,12,1.2,edge);
    box(root,side*11,7,-10.9,2.4,12,1.2,edge);
    box(root,side*16.9,7,0,1.0,2.5,21,edge);
    for(const z of [-10.6,10.6])box(root,side*16,8,z,2.2,11,2.1,brass);
  }
  for(const z of [-10.5,10.5])box(root,0,12.2,z,34.8,1.9,2.1,brass);
  for(const x of [-16.4,16.4])box(root,x,12.2,0,2.1,1.9,21,brass);
  box(root,0,4.8,0,30,1,18,inside);
  const lid=new T.Group();root.add(lid);lid.position.set(0,13,-10.5);
  box(lid,0,.7,10.5,35,2.3,22,dark);
  const lining=new T.MeshStandardMaterial({color:0x925533,roughness:.78});
  for(let k=0;k<5;k++)box(lid,0,-.56,2.0+k*4.1,31,.45,3.7,lining);
  for(const x of [-12,12])box(lid,x,-.96,10.4,1.5,.48,19.7,edge);
  const crest=cyl(lid,0,-1.03,10.4,3.9,3.9,.55,edge,8);
  cyl(lid,0,-1.38,10.4,2.6,2.6,.31,brass,8);
  // Barrel top with two brass straps across its curvature.
  function roof(x0,x1,m,lift){
    const verts=[];function point(x,u){return [x,1.8+5.4*Math.sin(u*Math.PI)+lift,21*u];}
    for(let j=0;j<12;j++){
      const a=j/12,b=(j+1)/12,v0=point(x0,a),v1=point(x1,a),v2=point(x1,b),v3=point(x0,b);
      for(const v of [v0,v2,v1,v0,v3,v2])verts.push(...v);
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();
    m.side=T.DoubleSide;mesh(lid,geo,m,0,0,0);
  }
  roof(-17.4,17.4,blue,0);for(const x of [-12,11])roof(x,x+2.5,brass,.22);
  box(lid,0,.1,21.4,5.6,5.8,1.6,brass);
  box(lid,0,-.25,22.3,1.4,2.2,.3,dark);
  for(const x of [-11,11]){
    const hinge=cyl(root,x,12.2,-10.8,1.4,1.4,5.2,edge);hinge.rotation.z=Math.PI/2;
  }
  const studio=document.createElement('canvas');studio.width=512;studio.height=256;
  const ctx=studio.getContext('2d');
  const grad=ctx.createLinearGradient(0,0,0,256);
  for(const [k,c] of [[0,'#f8ead0'],[.33,'#adb7c6'],[.48,'#fde3a1'],[.55,'#3c363d'],[.8,'#a07c55'],[1,'#554432']])grad.addColorStop(k,c);
  ctx.fillStyle=grad;ctx.fillRect(0,0,512,256);
  for(const [x,y,w,h] of [[35,30,57,116],[308,48,26,86],[419,25,52,59]]){
    ctx.fillStyle='#fff9e6';ctx.fillRect(x,y,w,h);
  }
  const env=new T.CanvasTexture(studio);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;scene.environment=env;
  const fig=new T.Group();scene.add(fig);
  const alloy=mat('#e8a337',.29,.69),shine=mat('#ffe193',.24,.63),bronze=mat('#945423',.33,.6),boot=mat('#ab7029',.29,.72);
  function oval(x,y,z,sx,sy,sz,m=alloy,parent=fig){
    const o=mesh(parent,new T.SphereGeometry(1,40,28),m,x,y,z);o.scale.set(sx,sy,sz);return o;
  }
  function ribbon(points,w,m,parent=fig){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    return mesh(parent,new T.TubeGeometry(curve,28,w,8,false),m,0,0,0);
  }
  function panel(points,m){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));geo.computeVertexNormals();
    m.side=T.DoubleSide;mesh(fig,geo,m,0,0,0);
  }
  cyl(fig,0,1.2,0,9.6,10.3,2.4,boot,64);cyl(fig,0,2.65,0,8.9,9.7,.78,shine,64);
  // Front-elevation landmarks in the reference image. Depth separates the crossing forearms and ankles.
  const at=(x,y,z)=>[(x-88)*.173,(345-y)*.173+3.2,z];
  const coat=mat('#ad762d',.44,.68),trousers=mat('#94652c',.43,.65),lapel=mat('#d89e46',.35,.64);
  function tailored(rows,material){
    const vertices=[],faces=[],sides=48;
    for(const [x,y,z,rx,rz] of rows){
      for(let i=0;i<sides;i++){
        const a=2*Math.PI*i/sides;
        vertices.push(...at(x+rx*Math.cos(a),y,z+rz*Math.sin(a)));
      }
    }
    for(let j=0;j<rows.length-1;j++)for(let i=0;i<sides;i++){
      const a=j*sides+i,b=j*sides+(i+1)%sides;faces.push(a,b,a+sides,b,b+sides,a+sides);
    }
    for(let i=1;i<sides-1;i++){const b=(rows.length-1)*sides;faces.push(0,i+1,i,b,b+i,b+i+1);}
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geom.setIndex(faces);geom.computeVertexNormals();
    material.side=T.DoubleSide;mesh(fig,geom,material,0,0,0);
  }
  function sleeve(a,b,width,depth,m){
    const A=new T.Vector3(...at(...a)),B=new T.Vector3(...at(...b)),v=B.clone().sub(A),mid=A.clone().lerp(B,.5);
    const o=oval(mid.x,mid.y,mid.z,width,v.length()*.5+width*.60,depth,m);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
  }
  const seam=(ps,w,m)=>ribbon(ps.map(p=>at(...p)),w,m);
  const suitPanel=(ps,m)=>panel(ps.map(p=>at(...p)),m);
  // Weight on the straighter leg, other knee angled out, shoe crossing the supporting ankle.
  tailored([[101,202,-.6,16,2.55],[99,225,-.8,16,2.5],[91,249,-.7,14,2.22],[89,277,-.6,12,2.04],[86,302,-.5,8.8,1.83],[82,326,-.5,7.1,1.46]],trousers);
  tailored([[76,203,.1,16,2.6],[67,237,.4,13.8,2.55],[57,263,1.25,12,2.15],[58,274,1.65,11.5,2.05],[72,291,2.25,10.2,1.86],[86,306,2.95,8.1,1.56],[92,311,3.0,7.2,1.25]],coat);
  const shoe1=oval(...at(81,333,.45),1.55,2.15,2.55,boot);shoe1.rotation.z=-.23;
  const shoe2=oval(...at(94,311,3.35),1.57,1.3,2.8,boot);shoe2.rotation.y=.69;shoe2.rotation.z=.36;
  seam([[62,241,2.52],[56,265,3.35],[60,272,3.50]],.09,lapel);
  tailored([[89,85,-.22,14,1.8],[88,95,-.18,38,2.90],[88,111,-.05,42,3.80],[89,143,0,39,4.45],[90,177,.0,32,3.95],[89,199,0,38,3.82],[89,211,0,38,3.4],[86,220,0,30,2.75]],coat);
  oval(...at(90,84,.10),2.36,2.58,2.15,shine);
  for(const tri of [[[70,91,2.86],[87,100,3.91],[78,116,4.15]],[[87,100,3.91],[103,89,2.88],[96,117,4.23]],[[78,116,4.15],[87,100,3.91],[96,117,4.23]],[[78,116,4.15],[96,117,4.23],[84,144,4.65]]])suitPanel(tri,shine);
  for(const tri of [[[65,93,2.82],[74,85,2.42],[84,108,4.16]],[[91,103,4.04],[106,84,2.32],[105,98,3.85]]])suitPanel(tri,alloy);
  for(const tri of [[[67,91,2.7],[56,108,2.64],[83,146,4.67]],[[56,108,2.64],[65,110,3.4],[83,146,4.67]],[[107,90,2.8],[118,103,2.58],[85,149,4.73]]])suitPanel(tri,lapel);
  seam([[83,147,4.59],[83,184,4.02],[80,205,3.85],[76,215,3.22]],.135,bronze);
  for(const y of [180,192])oval(...at(83,y,4.02),.27,.27,.16,shine);
  // Lower arm goes behind the upper forearm. Both hands emerge beside the opposite sleeve.
  sleeve([124,105,-.1],[129,168,1.1],2.48,2.28,coat);
  sleeve([128,168,1.28],[70,169,4.48],1.94,1.69,coat);
  oval(...at(68,168,4.56),1.63,.79,.74,alloy);
  sleeve([53,105,-.17],[45,155,1.52],2.48,2.25,coat);
  sleeve([45,155,1.76],[101,149,4.76],2.02,1.74,lapel);
  const hand=oval(...at(108,148,4.34),1.77,1.02,.89,shine);hand.rotation.z=.18;
  seam([[53,158,3.67],[73,154,5.2],[97,150,6.32]],.085,bronze);
  // A wraparound sculpt follows the photographed jaw and temples at each height.
  const bands=[[0,356,377],[.04,315,413],[.12,274,448],[.23,254,469],[.41,245,479],[.52,241,486],[.61,247,479],[.72,254,469],[.83,263,455],[.91,278,441],[.96,300,423],[1,348,385]];
  function dimensions(v){
    let i=1;while(i<bands.length-1&&bands[i][0]<v)i++;
    let a=bands[i-1],b=bands[i],t=(v-a[0])/(b[0]-a[0]);
    return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  }
  const tex=new T.Texture(portrait);tex.needsUpdate=true;tex.colorSpace=T.SRGBColorSpace;
  const skin=new T.MeshStandardMaterial({map:tex,color:0xffe5a9,roughness:.58,metalness:.2,side:T.DoubleSide});
  const head=new T.Group();fig.add(head);head.position.set(...at(90,86,.25));head.scale.set(.421,.46,.441);
  oval(0,9.7,-.7,8.3,9.9,6.65,alloy,head);
  const pos=[],uv=[],idx=[];const nx=70,ny=54;
  for(let j=0;j<=ny;j++){
    const v=j/ny,[lo,hi]=dimensions(v);
    for(let i=0;i<=nx;i++){
      const ang=(i/nx-.5)*Math.PI,xx=Math.sin(ang),wd=(hi-lo)/238;
      const depth=(.78+.22*Math.sin(Math.PI*v))*6.9*wd*Math.cos(ang);
      const nose=1.9*Math.exp(-((xx/.19)**2)-(((v-.576)/.079)**2));
      pos.push(xx*8.62*wd,20*(1-v),depth+nose+.65);
      uv.push(((lo+hi)/2+xx*(hi-lo)*.49-231)/266,1-(2+v*324)/331);
      if(i<nx&&j<ny){const a=j*(nx+1)+i;idx.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
    }
  }
  const mask=new T.BufferGeometry();mask.setAttribute('position',new T.Float32BufferAttribute(pos,3));mask.setAttribute('uv',new T.Float32BufferAttribute(uv,2));mask.setIndex(idx);mask.computeVertexNormals();mesh(head,mask,skin,0,0,0);
  const camera=new T.OrthographicCamera(-80,80,45,-45,.1,500);
  camera.position.set(0,49,155);camera.lookAt(0,33,0);
  return (n)=>{
    const open=smooth((n+1)/8),up=smooth((n-5)/13),appear=smooth((n+13)/12),exit=smooth((n-35)/6);
    root.scale.setScalar(.91*appear*(1-exit));
    root.position.set(0,11.5-18*up,0);root.rotation.y=-.19+.13*up;
    lid.rotation.x=-1.96*open-.09*Math.sin(Math.max(0,n-7)*.62)*Math.exp(-Math.max(0,n-7)*.17);
    fig.visible=n>=6&&n<41;const growth=Math.max(.001,up)*(1-exit);
    fig.scale.setScalar(growth);fig.position.set(0,root.position.y+10+up*2.5,3);fig.rotation.y=-.69*(1-up)+.075*Math.sin(up*Math.PI);
    r.render(scene,camera);return canvas;
  };
}



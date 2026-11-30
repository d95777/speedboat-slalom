import * as T from 'boat/vendor/three.module.min.js';
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export function treasure(){
  const canvas=document.createElement('canvas'),r=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
  r.setSize(960,540,false);r.setClearColor(0,0);r.localClippingEnabled=true;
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
  const stacks=[];
  for(const [x,z,layers] of [[-8,1.2,4],[.8,-2.2,6],[8,3.0,3]]){
    for(let j=0;j<layers;j++){
      const coin=new T.Group();root.add(coin);
      cyl(coin,0,0,0,4.75,4.85,1.52,edge);cyl(coin,0,.83,0,4.7,4.72,.38,gold);cyl(coin,0,1.05,0,3.65,3.65,.14,pale);
      const mark=box(coin,0,1.18,0,1.28,.16,3.9,brass);mark.rotation.y=.48;
      stacks.push({coin,x,z,j,layers});
    }
  }
  const shadow=mesh(scene,new T.CircleGeometry(1,40),new T.MeshBasicMaterial({color:0x214c55,transparent:true,opacity:.28,depthWrite:false}),0,.32,0);
  shadow.rotation.x=-Math.PI/2;
  const ripples=[];
  for(let j=0;j<2;j++){
    const ring=mesh(scene,new T.RingGeometry(.96,1,48,1,.15+j*1.2,5.3),new T.MeshBasicMaterial({color:0xceedda,transparent:true,opacity:.4,depthWrite:false}),0,.46,0);
    ring.rotation.x=-Math.PI/2;ripples.push(ring);
  }
  const invis=new T.MeshBasicMaterial({colorWrite:false,depthWrite:true});
  const hull=mesh(scene,new T.BoxGeometry(64,8,23),invis,0,0,0);hull.renderOrder=-10;
  return (m,e,a)=>{
    cam.position.set(...m.eye);cam.lookAt(...m.eye.map((x,i)=>x+m.axes[2][i]));cam.updateMatrixWorld();cam.updateProjectionMatrix();
    const p=cam.projectionMatrix.elements,s=m.zoom;p[0]*=s;p[5]*=s;p[8]-=s-1+2*m.off[0]/960;p[9]-=1-s-2*m.off[1]/540;
    hull.position.set(m.p[0]-400,4,m.p[1]-225/.65);hull.rotation.y=-Math.atan2(m.d[1],m.d[0]);
    const visible=smooth((a+.46)/.30)*(1-smooth((a-.97)/.38));
    const rise=(1-visible)*-37;
    root.position.set(e.box[0]-400,2+rise+.55*Math.sin(4.6*a),e.box[1]-225/.65);
    root.scale.setScalar(1.12);root.rotation.set(.055*Math.cos(4*a),-.34,.045*Math.sin(5*a));
    const lift=smooth(a/.26),settle=Math.max(0,a-.20);
    lid.rotation.x=(-1.92*lift-.22*Math.sin(settle*19)*Math.exp(-6*settle))*(1-smooth((a-.79)/.25));
    for(const v of stacks){
      const t=clamp((a-.10-v.j*.034)/.42),bounce=Math.abs(Math.sin(Math.PI*2.5*t))*Math.pow(1-t,1.5);
      const tray=smooth((a-.08)/.27)*(1-smooth((a-.72)/.25));
      const target=5.4+1.70*v.j;
      v.coin.position.set(v.x,target+tray*(5+10*bounce),v.z);
      v.coin.rotation.set(bounce*.16,.21*v.j,bounce*.22);
    }
    // The chest clips against the water plane; the ripple and shadow stay at the water line.
    shadow.position.set(root.position.x+2,.3,root.position.z+2);shadow.scale.set(22*visible,16*visible,1);shadow.material.opacity=.29*visible;
    ripples.forEach((o,i)=>{o.position.set(root.position.x,.42,root.position.z);let f=(a+.55+i*.36)%1;o.scale.set((22+6*f)*visible,(15+5*f)*visible,1);o.material.opacity=.42*(1-f)*visible;});
    r.render(scene,cam);return canvas;
  };
}

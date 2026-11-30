import * as T from 'boat/vendor/three.module.min.js';
import {swellHeight} from 'boat/mesh-water.js';

const palette=new Map();
function finish(hex,metal=.04,rough=.62){
  const key=hex+'|'+metal+'|'+rough;
  if(!palette.has(key))palette.set(key,new T.MeshStandardMaterial({color:hex,metalness:metal,roughness:rough,side:T.DoubleSide}));
  return palette.get(key);
}
function part(group,shape,tone,x,y,z){
  const o=new T.Mesh(shape,tone);o.position.set(x,y,z);group.add(o);return o;
}
function box(group,x,y,z,w,h,d,mat){return part(group,new T.BoxGeometry(w,h,d),mat,x,y,z);}
function ring(group,x,y,z,r,h,mat,n=24){return part(group,new T.CylinderGeometry(r,r,h,n),mat,x,y,z);}
function cone(group,x,y,z,top,base,h,mat,n=24){return part(group,new T.CylinderGeometry(top,base,h,n),mat,x,y,z);}
function rod(group,a,b,r,mat){
  const from=new T.Vector3(...a),to=new T.Vector3(...b),d=to.clone().sub(from);
  const mesh=part(group,new T.CylinderGeometry(r,r,d.length(),7),mat,0,0,0);
  mesh.position.copy(from.add(to).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
}
function skin(group,verts,mat){
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.Float32BufferAttribute(verts.flat(),3));geom.computeVertexNormals();
  return part(group,geom,mat,0,0,0);
}
function reserve(group){
  group.updateMatrixWorld(true);
  const batches=new Map(),result=new T.Group();
  group.traverse(obj=>{
    if(!obj.isMesh)return;
    const geo=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone();
    geo.applyMatrix4(obj.matrixWorld);
    if(!batches.has(obj.material))batches.set(obj.material,{pos:[],normal:[]});
    const batch=batches.get(obj.material);for(const v of geo.attributes.position.array)batch.pos.push(v);for(const v of geo.attributes.normal.array)batch.normal.push(v);
    geo.dispose();obj.geometry.dispose();
  });
  for(const [material,batch] of batches){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(batch.pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(batch.normal,3));
    result.add(new T.Mesh(geo,material));
  }
  return result;
}
function makeStation(){
  const g=new T.Group();
  const basalt=finish('#485a65'),concrete=finish('#a18e76'),trim=finish('#e9d3a8'),wall=finish('#e9dbc1');
  const red=finish('#ab4437'),brass=finish('#ce9b55',.48,.36),iron=finish('#343f49',.46,.46),glass=finish('#6fabb5',.44,.19);
  const timber=finish('#775a46'),roof=finish('#786d65'),amber=finish('#fff0a7',.06,.29);
  const stones=['#5b6770','#727473','#8c877e','#555e65'].map(c=>finish(c));
  const base=new T.Shape();base.moveTo(-34,-8);base.lineTo(-12,-19);base.lineTo(29,-16);base.lineTo(55,-1);base.lineTo(47,12);base.lineTo(18,19);base.lineTo(-18,15);base.closePath();
  const geo=new T.ExtrudeGeometry(base,{depth:8,bevelEnabled:true,bevelSize:2.1,bevelThickness:1.7,bevelSegments:2,curveSegments:1});geo.rotateX(-Math.PI/2);
  part(g,geo,basalt,0,-4,0);
  for(let i=0;i<24;i++){
    const a=i*Math.PI*2/24;
    const rock=part(g,new T.DodecahedronGeometry(3.1+(i%5)*.61,0),stones[i%4],5+40*Math.cos(a),.4+Math.sin(i*.7),16*Math.sin(a));
    rock.rotation.set(.5*i,.93*i,i*.17);rock.scale.set(1.45,1,1.04);
  }
  // Stone plinth, tapered masonry, gallery, mullions and copper cap.
  ring(g,0,5.5,0,10.3,3.5,concrete,32);ring(g,0,7.5,0,8.9,1.4,trim);
  cone(g,0,15,0,6.8,8.2,14,wall,36);cone(g,0,24.7,0,6.23,6.91,6.5,red,36);
  cone(g,0,32.6,0,5.55,6.25,9.4,wall,36);ring(g,0,37.7,0,6.0,1.0,concrete);
  cone(g,0,39.4,0,8.4,5.85,3.,trim);ring(g,0,41.25,0,8.55,.95,iron,36);
  for(let n=0;n<18;n++){
    const a=n*Math.PI/9,b=(n+1)*Math.PI/9;
    rod(g,[8.1*Math.cos(a),41.4,8.1*Math.sin(a)],[8.1*Math.cos(a),45,8.1*Math.sin(a)],.21,iron);
    for(const h of [43.0,44.9])rod(g,[8.1*Math.cos(a),h,8.1*Math.sin(a)],[8.1*Math.cos(b),h,8.1*Math.sin(b)],.21,iron);
  }
  ring(g,0,42.7,0,5.46,1.7,red,16);
  ring(g,0,46.1,0,4.99,5.5,glass,12);
  box(g,.0,46,4.7,2.8,3.1,.76,amber);
  for(let n=0;n<10;n++){const a=n*Math.PI*.2;rod(g,[5.22*Math.cos(a),43.2,5.22*Math.sin(a)],[5.22*Math.cos(a),49.1,5.22*Math.sin(a)],.27,iron);}
  ring(g,0,49.35,0,6.38,1.0,iron,24);cone(g,0,51.35,0,.9,6.72,3.3,red,28);
  ring(g,0,53.4,0,.68,1.8,brass,12);rod(g,[0,53.5,0],[0,57.8,0],.18,iron);
  box(g,1,12.4,7.75,3.4,7.6,.4,iron);box(g,1,12.2,8,2.,5.6,.25,timber);
  for(const [h,z] of [[19,7.24],[28.8,6.26],[34.4,5.7]]){
    box(g,0,h,z,2.25,2.6,.54,iron);box(g,.0,h,z+.30,1.3,1.75,.14,glass);box(g,0,h-1.55,z+.15,3.1,.45,1.25,trim);
  }
  // The keeper's cottage has a gabled roof, chimney, doors and separate windows.
  box(g,21,9,1,22,8.6,12,wall);
  const v=[ [8,13,-6],[34,13,-6],[34,17.7,1],[8,17.7,1],[8,13,8],[34,13,8] ];
  skin(g,[v[0],v[1],v[2],v[0],v[2],v[3],v[3],v[2],v[5],v[3],v[5],v[4]],roof);
  skin(g,[v[0],v[3],v[4],v[1],v[5],v[2]],wall);box(g,26.5,16.1,-1.7,2.5,6.3,2.7,red);
  for(const xx of [13.7,18.4,25.4,30]){
    box(g,xx,9.7,7.19,2.7,2.9,.33,iron);box(g,xx,9.7,7.40,1.85,2,.25,glass);box(g,xx,9.7,7.57,.25,2.1,.19,trim);
  }
  for(let i=0;i<8;i++){const x=-10-i*6.7,z=7.6+i*.54;
    box(g,x,2.3,z,7.1,4.7,5.6,stones[(i+2)%4]);box(g,x,5,z,7.1,.84,6.4,concrete);
    rod(g,[x,5.42,z+2.45],[x,8.0,z+2.45],.25,iron);
    if(i>0)rod(g,[x,7.92,z+2.45],[x+6.7,7.92,z+1.91],.23,iron);
    if(i<5)box(g,x+2.1,1.1,z+2.85,.55,2.1,.35,basalt);
  }
  ring(g,-56.7,6,11.3,2.5,1.2,trim);cone(g,-56.7,8.5,11.3,1.05,1.50,4.4,red,14);ring(g,-56.7,11.15,11.3,.9,1.,amber);
  const station=reserve(g);station.position.set(283,0,(90-225)/.65);station.rotation.y=-.14;
  return station;
}
function makeSailer(){
  const g=new T.Group(),hull=finish('#283d48',.14,.35),boot=finish('#a34b39'),wood=finish('#ac7a51'),deck=finish('#e2c596');
  const cream=finish('#fff0ce'),gold=finish('#e0ae70'),seam=finish('#c2aa85'),rope=finish('#4d5150'),panes=finish('#59828b');
  const xs=[-21,-17,-9,3,15,22.5],ws=[3.6,5.3,6,5.7,3.7,.18];
  for(let i=1;i<xs.length;i++)for(const sign of [-1,1]){
    const point=(k,t)=>[xs[k],[.2,1.65,4.7][t]+(k===5?.92:0),sign*ws[k]*[.45,.87,1][t]];
    for(let j=0;j<2;j++){const a=point(i-1,j),b=point(i,j),c=point(i,j+1),d=point(i-1,j+1);skin(g,[a,b,c,a,c,d],j===0?boot:hull);}
    const a=point(i-1,2),b=point(i,2);skin(g,[a,b,[xs[i],4.65,0],a,[xs[i],4.65,0],[xs[i-1],4.65,0]],deck);
    rod(g,a,b,.23,cream);
  }
  box(g,-6.4,5.9,0,8.8,2.9,6.2,deck);box(g,-6.2,7.47,0,9.4,.6,6.7,wood);
  for(const x of [-9.1,-6.7,-4.2])for(const s of [-1,1])box(g,x,6.1,s*3.16,1.22,1.05,.16,panes);
  rod(g,[1,4.9,0],[.2,39.5,0],.48,wood);rod(g,[.3,10,0],[-17.3,10.9,0],.43,wood);
  for(const [a,b] of [[[.2,39,0],[22.3,5.1,0]],[[.2,39,0],[-19,4.9,0]],[[.2,30,0],[1,4.8,5.5]],[[.2,30,0],[1,4.8,-5.5]]])rod(g,a,b,.16,rope);
  function sail(top,foot,clew,cloth,billow){
    const rows=9,cols=6,points=[];
    const point=(r,c)=>{const v=r/rows,u=c/cols;return [top[0]*(1-v)+(foot[0]*(1-u)+clew[0]*u)*v,top[1]*(1-v)+(foot[1]*(1-u)+clew[1]*u)*v,.44+billow*v*Math.sin(Math.PI*u)*Math.sin(v*Math.PI*.84)];};
    for(let j=1;j<=rows;j++)for(let i=0;i<cols;i++){
      const a=point(j-1,i),b=point(j,i),c=point(j,i+1),d=point(j-1,i+1);points.push(a,b,c,a,c,d);
    }
    skin(g,points,cloth);
    for(const j of [3,6,8])for(let i=0;i<cols;i++){const a=point(j,i),b=point(j,i+1);a[2]+=.08;b[2]+=.08;rod(g,a,b,.105,seam);}
  }
  sail([-.3,37.1],[-.5,10.8],[-16.8,11.5],cream,3.1);sail([2,33.2],[19.8,7.8],[3.0,8.9],gold,2.1);
  skin(g,[[.18,39.2,0],[-6.4,37.4,.48],[.18,36.8,0]],boot);
  rod(g,[-15,4.8,-4.8],[-15,6.8,-4.8],.17,rope);rod(g,[-19,6.3,-4.0],[-11,6.8,-4.8],.15,rope);
  return reserve(g);
}
export function harborModels(scene){
  const station=makeStation(),sail=makeSailer();scene.add(station,sail);
  
  return {station,sail,update(t){
    const phase=t*2*Math.PI/19.2+.26, sx=462+48*Math.sin(phase),sy=118+10*Math.cos(phase);
    const bearing=Math.atan2(-10/.65*Math.sin(phase),48*Math.cos(phase));
    sail.position.set(sx-400,.30+swellHeight(sx,sy,t),(sy-225)/.65);
    sail.rotation.set(.045*Math.sin(phase)+.017*Math.sin(4*phase),-bearing,.025*Math.sin(4*phase+.65),'YXZ');
  }};
}
export function waterReflections(renderer,cam,objects){
  const target=new T.WebGLRenderTarget(720,405,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
  const reflected=new T.Scene(),mirror=new T.Group();mirror.scale.y=-1;reflected.add(mirror);
  const flat=new Map();
  const twins=objects.map(original=>{
    const copy=original.clone(true);
    copy.traverse(o=>{if(!o.isMesh)return;const mat=o.material;
      if(!flat.has(mat))flat.set(mat,new T.MeshBasicMaterial({color:mat.color||new T.Color('#ad9a79'),vertexColors:mat.vertexColors,side:T.DoubleSide}));
      o.material=flat.get(mat);
    });
    mirror.add(copy);return copy;
  });
  const saved=new T.Color();
  return {texture:target.texture,draw(){
    twins.forEach((o,i)=>{o.position.copy(objects[i].position);o.quaternion.copy(objects[i].quaternion);o.scale.copy(objects[i].scale);});
    renderer.getClearColor(saved);const alpha=renderer.getClearAlpha();
    renderer.setRenderTarget(target);renderer.setClearColor(0,0);renderer.clear();renderer.render(reflected,cam);
    renderer.setRenderTarget(null);renderer.setClearColor(saved,alpha);
  }};
}

export function helmsman(group){
  const coat=finish('#e7ae4d'),blue=finish('#324b55'),skinTone=finish('#b98462'),brim=finish('#485c61');
  const ball=(x,y,z,rx,ry,rz,mat)=>{
    const o=part(group,new T.SphereGeometry(1,12,8),mat,x,y,z);o.scale.set(rx,ry,rz);return o;};
  ball(-7.6,9.3,-4.1,3.0,3.3,2.8,coat);ball(-6.5,12.7,-4.1,2.18,2.4,2.0,skinTone);
  ball(-6.6,14.,-4.1,2.45,1.32,2.18,blue);box(group,-4.7,13.8,-4.1,3.0,.52,3.2,brim);
  for(const side of [-1,1]){
    rod(group,[-7.7,11.,-4.1+side*2.1],[-4.2,9.1,-4.1+side*3.2],.87,blue);
    rod(group,[-4.2,9.1,-4.1+side*3.2],[-1.7,9.5,-4.1+side*2.7],.59,skinTone);
  }
}
export function courseFurniture(scene){
  const g=new T.Group(),wood=finish('#916e50'),light=finish('#bfa381'),dark=finish('#675443'),rope=finish('#c4ab84'),iron=finish('#414b49',.35);
  const plank=['#af8962','#b28d6b','#a78463','#ac896b','#b89879'].map(x=>finish(x));
  const orange=finish('#d3633e'),ivory=finish('#f4dfb3'),green=finish('#558478'),deep=finish('#33665f');
  function pt(s,l,h){return [612+137*s-.32*l-400,h,(369+54*s+.62*l-225)/.65];}
  function board(s0,s1,l0,l1,h0,h1,top,sideMat=wood){
    const corners=h=>[pt(s0,l0,h),pt(s1,l0,h),pt(s1,l1,h),pt(s0,l1,h)];
    const a=corners(h0),b=corners(h1);
    skin(g,[b[0],b[2],b[1],b[0],b[3],b[2]],top);
    for(let j=0;j<4;j++){const k=(j+1)%4;skin(g,[a[j],a[k],b[k],a[j],b[k],b[j]],sideMat);}
  }
  for(const l of [-11,11])board(-.054,1.034,l-1.3,l+1.3,6.0,10.6,dark,dark);
  for(let i=0;i<29;i++){
    const s=-.060+i*.038,d=i<5?24:15;
    board(s,s+.036,-d,d,10.15,12.1,plank[(i*3)%5],dark);
    if(i%2===0)rod(g,pt(s+.017,-d+3,12.18),pt(s+.018,4+(i%5),12.2),.11,light);
    for(const l of [-d+2,d-2]){const p=pt(s+.017,l,12.18);ring(g,...p,.37,.21,iron,7);}
  }
  for(const s of [0,.24,.48,.72,.96])for(const l of [-13,13]){
    const p=pt(s,l,3.9);
    cone(g,...p,2.05,2.28,20.,dark,11);
    if(s<.5)rod(g,pt(s,l,0),pt(s+.20,l,9),.81,wood);
  }
  for(const s of [.02,.31,.59,.86]){
    const p=pt(s,-13,19.5);ring(g,...p,1.5,14.9,wood,10);ring(g,...pt(s,-13,26.9),1.7,.7,light,10);
  }
  for(const [lo,hi] of [[.02,.31],[.31,.59],[.59,.86]])for(let i=0;i<8;i++){
    const knot=u=>pt(lo+(hi-lo)*u,-13,24.6-3.6*Math.sin(Math.PI*u));rod(g,knot(i/8),knot((i+1)/8),.47,rope);
  }
  for(const s of [.54,.70]){
    board(s,s+.084,-9,2,12.15,19.5,deep,green);
    for(let i=0;i<4;i++)board(s+.001,s+.083,-9+i*2.8,-6.51+i*2.8,19.5,20.1,green,deep);
    board(s+.012,s+.022,-9.65,2.6,19.9,20.7,light,wood);
  }
  const lp=pt(.16,15,10.);
  for(let i=0;i<8;i++){
    const o=part(g,new T.TorusGeometry(5.1,1.48,8,8,Math.PI/4),i%2===0?orange:ivory,...lp);
    o.rotation.set(0,-.31,i*Math.PI/4,'YXZ');
  }
  rod(g,pt(.16,13,15),pt(.16,15,15),.45,rope);
  const pier=reserve(g);scene.add(pier);
  const b=new T.Group(),teal=finish('#28777b'),gold=finish('#efb248'),steel=finish('#425456');
  cone(b,0,1.5,0,9.,10.3,3.6,teal);cone(b,0,6.55,0,4.7,8.6,8.9,teal);cone(b,0,6.4,0,7.5,8.0,1.6,ivory);
  cone(b,0,16.,0,1.32,2.35,14.5,gold);ring(b,0,30.7,0,.58,18.8,steel,10);
  ring(b,0,40.1,0,1.43,1.55,ivory);
  const spar=reserve(b);scene.add(spar);
  const fgeo=new T.PlaneGeometry(1,1,10,1),flag=new T.Mesh(fgeo,gold);
  flag.frustumCulled=false;spar.add(flag);
  const birds=[];
  for(let i=0;i<3;i++){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(18),3));
    const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#766b72',side:T.DoubleSide}));mesh.frustumCulled=false;scene.add(mesh);birds.push(mesh);
  }
  return {pier,spar,update(t){
    const ph=t*2*Math.PI/19.2,base=swellHeight(172,236,t);
    spar.position.set(172-400,.85+base,(236-225)/.65);
    spar.rotation.z=.044*(swellHeight(176,236,t)-swellHeight(168,236,t));
    const v=fgeo.attributes.position;
    for(let j=0;j<=1;j++)for(let i=0;i<=10;i++){
      const u=i/10,bend=Math.sin(10*ph-u*3.2);
      v.setXYZ(j*11+i,.6+19*u,38.5-3.1*u+(j===0?0:-7.1*(1-u))+.98*bend*u,2.45*u*bend);
    }
    v.needsUpdate=true;fgeo.computeVertexNormals();
    birds.forEach((bird,i)=>{
      const a=ph+i*1.8,wing=.65+.93*Math.sin(7*ph+i);const x=[359,377,433][i]+9*Math.sin(a),y=[35,30,44][i]+3*Math.cos(a);
      const h=78;bird.position.set(x-400,h,(y+.759934*h-225)/.65);
      const pos=bird.geometry.attributes.position;pos.array.set([-4.2,wing,0,-1,wing*.5,.5,0,0,0,0,0,0,1.35,wing*.62,.5,4.35,wing,0]);pos.needsUpdate=true;
    });
  }};
}


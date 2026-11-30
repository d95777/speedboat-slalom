import {makeRaceModels} from 'boat/race-models.js';
import {hullSections} from 'boat/course.js';
import {coastalTextures,contactTrack} from 'boat/coast.js';
import {oceanCode} from 'boat/wave-clock.js';
import {addReef} from 'boat/rock-mesh.js';
import {makeWater,swellHeight,boatOnSwells} from 'boat/mesh-water.js';
import {harborModels,waterReflections,courseFurniture,helmsman} from 'boat/harbor-models.js';
import {addHeadlands} from 'boat/headlands.js';
import {volumeSpray} from 'boat/volume-spray.js';
import * as T from 'boat/vendor/three.module.min.js';
const W=800,H=450,S=.65,C=Math.sqrt(1-S*S),TAU=2*Math.PI;
const world=(x,py,y=0)=>new T.Vector3(x-400,y,(py-225)/S);
const hash=(i,j)=>{const n=Math.sin(i*127.1+j*311.7)*43758.5453;return n-Math.floor(n);};
function standard(color,roughness=.56,metalness=.04){return new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,flatShading:true});}
function mesh(parent,geometry,mat,x=0,y=0,z=0){const o=new T.Mesh(geometry,mat);o.position.set(x,y,z);parent.add(o);return o;}
function cuboid(parent,x,y,z,l,h,w,color){return mesh(parent,new T.BoxGeometry(l,h,w),standard(color),x,y,z);}
function cyl(parent,x,y,z,top,base,height,color,n=14){return mesh(parent,new T.CylinderGeometry(top,base,height,n),standard(color),x,y,z);}
function rod(parent,a,b,r,color){
  const v=new T.Vector3(...a),w=new T.Vector3(...b),delta=w.clone().sub(v);
  const stem=mesh(parent,new T.CylinderGeometry(r,r,delta.length(),6),standard(color,.27,.35));
  stem.position.copy(v).add(w).multiplyScalar(.5);stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return stem;
}
function triangles(flat){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(flat,3));geo.computeVertexNormals();return geo;
}
function deckPiece(parent,pts,height,mat){
  const flat=[],p0=pts[0];for(let i=1;i<pts.length-1;i++)for(const p of [p0,pts[i+1],pts[i]])flat.push(p[0],height,p[1]);
  return mesh(parent,triangles(flat),mat);
}
function disc(parent,x,y,z,rx,rz,color,opacity){
  const obj=mesh(parent,new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,side:T.DoubleSide}),x,y,z);
  obj.rotation.x=-Math.PI/2;obj.scale.set(rx,rz,1);return obj;
}
function makeBoat(scene,boatData){
  const body=new T.Group();scene.add(body);
  const xs=hullSections.map(([x])=>x),ws=hullSections.map(([,w])=>w);
  const lower=[],upper=[];
  for(let i=1;i<xs.length;i++)for(const sign of [-1,1]){
    function pt(k,tier){return [xs[k],[-3.8,.3,3.3,5.4][tier]+(k===6?1.6:0),sign*ws[k]*[.15,.79,.99,1][tier]];}
    for(let t=0;t<3;t++){let a=pt(i-1,t),b=pt(i,t),c=pt(i,t+1),d=pt(i-1,t+1);let dst=t<2?lower:upper;
      for(const v of [a,b,c,a,c,d])dst.push(...v);}
  }
  mesh(body,triangles(lower),standard('#b33932',.36));mesh(body,triangles(upper),standard('#f0b68a',.32));
  cuboid(body,-36.6,1.8,0,1.4,6.6,24.4,'#b54b42');
  for(const piece of boatData.parts){
    if(!['ivory','red','cream','wood','brass','cockpit','chrome'].includes(piece.color)||piece.height<4.5)continue;
    if(piece.color==='cream'&&piece.height>6)continue;
    const mat=standard(boatData.colors[piece.color],piece.color==='chrome'?.22:.48,piece.color==='chrome'?.52:.06);
    deckPiece(body,piece.pts,5.55+(piece.height-4.8)*.28,mat);
  }
  cuboid(body,-38.8,3.1,0,8.3,7.1,10.2,'#303e43');cuboid(body,-40.1,6.9,0,6.1,1.6,8.4,'#7f9897');
  for(const [x,z,width] of [[-18.7,0,15.5],[-8.7,-5.0,6.9],[-8.7,5,6.9]]){
    cuboid(body,x,6.8,z,6,2.4,width,'#c99365');
    const back=cuboid(body,x-2,8.8,z,2.4,4.6,width+.25,'#ffe4ab');back.rotation.z=.14;
  }
  // Curved smoked windscreen with a metal frame. It is geometry in the scene.
  const edge=[[1,-12],[7,-8.6],[9,-3],[9,3],[7,8.6],[1,12]],glass=[];
  for(let i=1;i<edge.length;i++){
    const a=edge[i-1],b=edge[i],p=[a[0]+2,5.9,a[1]],q=[b[0]+2,5.9,b[1]],r=[b[0]-.7,11.4,b[1]],s=[a[0]-.7,11.4,a[1]];
    for(const v of [p,q,r,p,r,s])glass.push(...v);
    rod(body,s,r,.37,'#f4dfac');
    if(i===1||i===edge.length-1)rod(body,p,s,.36,'#abb7ab');
  }
  mesh(body,triangles(glass),new T.MeshPhysicalMaterial({color:'#40818a',metalness:.30,roughness:.20,side:T.DoubleSide,clearcoat:.8}));
  for(const s of [-1,1]){rod(body,[-24,6.3,s*13.8],[1,6.6,s*14.4],.43,'#f5dab0');rod(body,[16,6.3,s*11.8],[30,7.0,s*7.6],.32,'#f0d4a4');}
  helmsman(body);
  return body;
}
function makeBuoy(scene){
  const b=new T.Group();scene.add(b);
  cyl(b,0,1,0,13.8,14.8,3.3,'#a74435');cyl(b,0,3.4,0,14.9,15.5,2.8,'#ef7743');
  cyl(b,0,5.2,0,10.8,13.2,1.4,'#fbd491');cyl(b,0,9.6,0,7.9,9.6,8.,'#d95234');
  cyl(b,0,15.7,0,6.35,7.95,4.4,'#fff2c9');cyl(b,0,21.2,0,4.4,6.4,7.,'#eb6540');
  cyl(b,0,26,0,4.1,4.6,2.,'#784f46');cyl(b,0,29.1,0,2.6,3.0,4.4,'#eeb356');
  cyl(b,0,32.1,0,1.1,2.7,2.1,'#ffe8a1');rod(b,[0,32.8,0],[0,36,0],.34,'#715149');
  return b;
}
const skyV='void main(){gl_Position=vec4(position.xy,0.,1.);}';
const skyF=`precision highp float;uniform vec2 res;
 void main(){vec2 p=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y)*vec2(800,450);
 vec3 c=mix(vec3(.76,.55,.57),vec3(1.,.79,.59),clamp(p.y/78.,0.,1.));
 float d=length(p-vec2(236.,50.));c+=vec3(.11,.056,.011)*exp(-max(0.,d-18.)*.07);
 c=mix(c,vec3(1.,.93,.67),1.-smoothstep(18.7,19.7,d)); gl_FragColor=vec4(c,1.);}`;


export async function create(canvas,route,pose,course){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,preserveDrawingBuffer:true});
  renderer.debug.onShaderError=(gl,program,vertex,fragment)=>{
    throw new Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vertex),gl.getShaderInfoLog(fragment)].filter(Boolean).join('\n'));
  };
  renderer.setPixelRatio(1);renderer.setSize(canvas.width,canvas.height,false);renderer.autoClear=false;
  const sky=new T.Scene(),nullCam=new T.Camera();
  const skyPlane=mesh(sky,new T.PlaneGeometry(2,2),new T.ShaderMaterial({vertexShader:skyV,fragmentShader:skyF,uniforms:{res:{value:new T.Vector2(canvas.width,canvas.height)}},depthWrite:false,depthTest:false}));skyPlane.frustumCulled=false;
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,16/9,1,2500);
  cam.position.set(0,900*S,900*C);cam.lookAt(0,0,0);cam.updateMatrixWorld();
  scene.add(new T.HemisphereLight(0xffe8c4,0x85a5b8,1.53));
  const sun=new T.DirectionalLight(0xffddb0,1.94);sun.position.set(-290,365,-350);scene.add(sun);
  const fill=new T.DirectionalLight(0xbce9ff,.65);fill.position.set(230,178,260);scene.add(fill);
  const [waterImages,contacts,fieldCode]=await Promise.all([coastalTextures(),contactTrack(),oceanCode()]);
  const sea=await makeWater(scene,fieldCode,waterImages,canvas.width,canvas.height);
  await addReef(scene);const spray=volumeSpray(scene);
  const terrain=addHeadlands(scene);
  const updateRaceModels=makeRaceModels(scene,course);
  const harbor=harborModels(scene),furniture=courseFurniture(scene);
  const boatData=await(await window.localFetch('./boat.json')).json(),body=makeBoat(scene,boatData),buoy=makeBuoy(scene);
  buoy.position.copy(world(467,236));
  const shadow=disc(scene,0,1.24,0,40,13,'#24464f',.17);shadow.renderOrder=1;
  const bw=world(471,239);disc(scene,bw.x,1.0,bw.z,17,9,'#315a60',.21);
  const rings=[];
  for(let i=0;i<3;i++){let g=new T.RingGeometry(1,1.044,32,1,.04,Math.PI*1.68);let o=mesh(scene,g,new T.MeshBasicMaterial({color:'#eeddb7',transparent:true,opacity:.4,side:T.DoubleSide,depthWrite:false}),buoy.position.x,1.8,buoy.position.z);o.rotation.x=-Math.PI/2;rings.push(o);}
  const mirror=waterReflections(renderer,cam,[terrain,harbor.station,harbor.sail,furniture.pier,furniture.spar,buoy,body]);
  sea.uniforms.mirrorWater.value=mirror.texture;
  const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
  return {device:'Three.js r'+T.REVISION+' / '+(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'WebGL2'),draw(f){
    const steering=window.helm; const hullPose=i=>steering.pose(pose,i,f); const p=hullPose(f),t=steering.manual ? steering.waterTime : f/30;
    const ahead=pose(f+12),aimX=202+.51*ahead[0],aimY=222+.23*(ahead[1]-236);
    const aim=world(aimX,aimY,0);
    const orbit=.085*Math.sin(f*TAU/576-.6);
    cam.position.set(aim.x+54+435*orbit,aim.y+275,aim.z+488);
    cam.lookAt(aim);cam.updateMatrixWorld();
    sea.update(f,p,pose,t);updateRaceModels(t);harbor.update(t);furniture.update(t);
    const [heave,pitch,roll]=boatOnSwells(p,t);
    body.position.copy(world(p[0],p[1],1.18+heave));
    body.rotation.set(p[3]-Math.max(-.26,Math.min(.26,roll)),-p[2],.023+Math.max(-.24,Math.min(.24,pitch)),'YXZ');
    shadow.position.copy(world(p[0]+1.6,p[1]+1.3,.74+heave));shadow.rotation.set(-Math.PI/2,0,-p[2]);
    const buoyHeight=0;
    const bz=236/.65;
    const waterline=sea.wake.height(467,bz);
    const slope=(sea.wake.height(475,bz)-sea.wake.height(459,bz))/16;
    buoy.position.y=1.1+Math.max(-2.8,Math.min(2.8,waterline*.70));
    buoy.rotation.z=Math.max(-.31,Math.min(.31,slope*.88));
    rings.forEach((o,i)=>{const k=(t*(8/19.2)+i/3)%1;o.position.y=1.6+buoyHeight;o.scale.setScalar(14+k*15);o.material.opacity=(1-k)*.31;});
    spray(f,hullPose,contacts);mirror.draw();
    renderer.clear();renderer.render(sky,nullCam);renderer.clearDepth();renderer.render(scene,cam);
  }};
}

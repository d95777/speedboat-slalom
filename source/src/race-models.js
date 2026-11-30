import * as T from 'boat/vendor/three.module.min.js';
import {swellHeight} from 'boat/mesh-water.js';

// Race coordinates use the horizontal chart plane. Rendering converts to Three.js world units.
export function makeRaceModels(scene,course){
  const floats=[], cloths=[];
  const paint=(color,metalness=.07)=>new T.MeshStandardMaterial({color,metalness,roughness:.43});
  const brass=paint(0xb17b38,.35), yellow=paint(0xf4b842), ivory=paint(0xffedbb);
  const navy=paint(0x253d47), steel=paint(0x495b60,.5);
  const lens=new T.MeshStandardMaterial({color:0xffc45c,emissive:0xffa12c,emissiveIntensity:.6,roughness:.22});
  function floating(point){
    const group=new T.Group();
    group.position.set(point[0]-400,0,point[1]-225/.65);
    scene.add(group);floats.push({group,point});
    return group;
  }
  function part(parent,geometry,material,height){
    const m=new T.Mesh(geometry,material);m.position.y=height;parent.add(m);return m;
  }
  function cylinder(parent,low,high,bottom,top,material){
    return part(parent,new T.CylinderGeometry(top,bottom,high-low,16),material,(high+low)/2);
  }
  function pennant(parent,height,length,depth,color){
    const positions=new Float32Array(7*2*3),indices=[];
    for(let i=0;i<6;i++){
      const j=2*i;indices.push(j,j+1,j+2,j+1,j+3,j+2);
    }
    const geometry=new T.BufferGeometry(),vertex=new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',vertex);geometry.setIndex(indices);
    const material=paint(color);material.side=T.DoubleSide;
    const flag=part(parent,geometry,material,height);
    flag.frustumCulled=false;
    cloths.push({vertex,geometry,length,depth,phase:cloths.length*1.72});
  }
  const lamp=floating(course.gate.lamp);
  cylinder(lamp,-2,3,10,11,navy);cylinder(lamp,3,11,10,6,yellow);
  cylinder(lamp,6,7.7,8.9,8.0,ivory);cylinder(lamp,11,27,1.5,1.1,steel);
  pennant(lamp,25,11,5,0xffca43);
  cylinder(lamp,27,29,4.6,4.6,brass);
  part(lamp,new T.SphereGeometry(4.1,16,10),lens,32.5);
  cylinder(lamp,35.6,37,3.3,1.4,steel);
  const flags=course.flags.map((point,i)=>{
    const group=floating(point);
    cylinder(group,-1.8,2.2,4.5,4.5,navy);cylinder(group,2.2,4,4.4,3.4,yellow);
    cylinder(group,4,25,.86,.64,ivory);
    pennant(group,24.5,15,8,[0xffc844,0xff8742,0xffdc66][i]);
    return group;
  });
  const {center,normal,halfWidth}=course.finish;
  const across=[-normal[1],normal[0]],angle=-Math.atan2(across[1],across[0]);
  function finishPoint(x,z){
    return [center[0]+across[0]*x+normal[0]*z,center[1]+across[1]*x+normal[1]*z];
  }
  // Short floating panels follow the swell separately along the finite finish line.
  const tile=new T.BoxGeometry(7,.95,6.8);
  for(let i=0;i<12;i++){
    const group=floating(finishPoint(-halfWidth+(i+.5)*7,0));
    group.rotation.y=angle;
    for(let j=0;j<2;j++){
      const m=part(group,tile,(i+j)%2?ivory:navy,1.35);
      m.position.z=(j-.5)*7;
    }
  }
  for(const sign of [-1,1]){
    const group=floating(finishPoint(sign*(halfWidth+4),0));
    cylinder(group,-2,2,3.6,3.6,navy);cylinder(group,2,19,.85,.65,ivory);
    pennant(group,19,10,5,0xffc844);
  }
  let green=null;
  return function update(t){
    const passed=course.hits[0]!==null;
    if(passed!==green){
      green=passed;lens.color.setHex(green?0x5aff9a:0xffc45c);
      lens.emissive.setHex(green?0x16ee63:0xffa12c);
    }
    for(const {group,point:[x,z]} of floats)group.position.y=swellHeight(x,z*.65,t);
    flags.forEach((flag,i)=>{
      const hit=course.hits[i+1],age=hit===null?0:course.now-hit;
      flag.visible=hit===null || age<.3;
      flag.position.y-=32*T.MathUtils.smoothstep(age,0,.3);
    });
    for(const {vertex,geometry,length,depth,phase} of cloths){
      for(let j=0;j<7;j++){
        const u=j/6,bend=Math.sin(t*4+phase-u*6)*u;
        const y=-2*u+.8*bend,z=2.2*bend+u*u*1.5;
        vertex.setXYZ(2*j,length*u,y,z);vertex.setXYZ(2*j+1,length*u,y-depth*(1-u),z);
      }
      vertex.needsUpdate=true;geometry.computeVertexNormals();
    }
  };
}

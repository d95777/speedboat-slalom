import * as T from 'boat/vendor/three.module.min.js';
import {swellHeight} from 'boat/mesh-water.js';

function hash(n,k){const r=Math.sin(n*81.81+k*59.17)*35458.79;return r-Math.floor(r);}
const project=(p,a,b)=>[p[0]+Math.cos(p[2])*a-Math.sin(p[2])*b,p[1]+.65*(Math.sin(p[2])*a+Math.cos(p[2])*b)];
function makeSheet(scene,side){
  const count=17,positions=new Float32Array(count*6),colors=[],indices=[];
  const top=new T.Color('#eef4e8'),foot=new T.Color('#78aebb');
  for(let i=0;i<count;i++){
    colors.push(foot.r,foot.g,foot.b,top.r,top.g,top.b);
    if(i+1<count){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices);
  geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const uv=[];for(let i=0;i<count;i++)uv.push(i/(count-1),0,i/(count-1),1);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{seconds:{value:0},power:{value:1}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform float seconds,power;
      float h(vec2 a){return fract(sin(dot(a,vec2(41.7,93.1)))*4951.3);}
      float noise2(vec2 a){vec2 q=floor(a),f=fract(a);f=f*f*(3.-2.*f);return mix(mix(h(q),h(q+vec2(1,0)),f.x),mix(h(q+vec2(0,1)),h(q+vec2(1)),f.x),f.y);}
      void main(){float te=noise2(vec2(v.x*16.-sin(seconds*.32724923475)*6.72,v.y*3.8));
        float air=smoothstep(.03,.21,v.x)*(1.-smoothstep(.64,1.,v.x));
        float edge=1.-smoothstep(.68+.21*te,.94+.06*te,v.y);
        float foam=smoothstep(.38,.83,te+.20*v.y);
        float opacity=air*edge*(.17+.56*foam)*(.81+.19*v.y);
        gl_FragColor=vec4(mix(vec3(.43,.69,.74),vec3(.98,.97,.85),foam),opacity*power);}`});
  const obj=new T.Mesh(geo,mat);obj.frustumCulled=false;obj.renderOrder=3;scene.add(obj);
  return function update(f,pose,contacts){
    const power=window.helm.thrust;obj.visible=power>.08;if(!obj.visible)return;mat.opacity=power;mat.uniforms.power.value=power;const t=f/30;mat.uniforms.seconds.value=t;
    for(let i=0;i<count;i++){
      const u=i/(count-1),p=pose(f-i),m=contacts.motion(f-i),outer=Math.max(0,-p[3]*side);
      const lift=Math.sin(Math.PI*Math.pow(u,.76))*(3.6+outer*9.4+.9*Math.sin(f*(22.*Math.PI*2/576)+i*1.1))*(.85+.19*Math.sin(f*(13.*Math.PI*2/576)+i*.9));
      const reach=12.6+u*(12.2+outer*11);
      const origin=-9-u*19;
      for(let j=0;j<2;j++){
        const local=project(p,origin-(j?0:1.8),(reach+(j?4.5*(1-u):-.8))*side);
        const h=swellHeight(local[0],local[1],t)*.88+m[0]*.40;
        const idx=(i*2+j)*3;
        positions[idx]=local[0]-400;positions[idx+1]=h+.56+(j?lift:0);positions[idx+2]=(local[1]-225)/.65;
      }
    }
    geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  };
}
export function volumeSpray(scene){
  const sheets=[makeSheet(scene,-1),makeSheet(scene,1)];
  const count=2*32*4;
  const mat=new T.MeshBasicMaterial({color:'#eef4ef'});
  const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat,count);
  drops.frustumCulled=false;drops.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(drops);
  const tmp=new T.Object3D(),up=new T.Vector3(0,1,0),velocity=new T.Vector3(),tone=new T.Color();
  for(let i=0;i<count;i++){tone.set(i%5===0?'#a2c9d3':i%3===0?'#c9e9e6':'#f4f3e4');drops.setColorAt(i,tone);}
  return function update(f,pose,contacts){
    sheets.forEach(draw=>draw(f,pose,contacts));
    const power=window.helm.thrust;if(power<.08){drops.count=0;return;}let n=0;
    for(let age=0;age<32;age++)for(const side of [-1,1])for(let k=0;k<4;k++){
      const born=f-age,p=pose(born),m=contacts.motion(born);
      const id=side*9+k*3,seed=(born%576+576)%576,r=hash(seed,id),v=hash(seed,id+105),phase=hash(seed,id+233);
      const outward=.67+v*.75+Math.max(0,-p[3]*side)*1.85;
      const flight=12+9*r,life=flight+8+3*v;
      if(age>=life)continue;
      const origin=project(p,-25+phase*24-age*(.49+r*.42),side*(13+outward*age));
      const altitude=age<flight?Math.sin(age/flight*Math.PI)*(2.9+6.7*v+Math.abs(p[3])*4.6):0;
      const floor=swellHeight(origin[0],origin[1],f/30)*.90+m[0]*.40;
      tmp.position.set(origin[0]-400,floor+1.25+altitude,(origin[1]-225)/.65);
      const radius=power*(.42+v*1.21)*(1-age/life)**.54;
      if(age<flight){
        tmp.scale.set(radius*.64,radius*(1.75+phase*.77),radius*.67);
        velocity.set(-Math.sin(p[2])*side*outward-Math.cos(p[2])*.62,Math.cos(age/flight*Math.PI)*2.3,Math.cos(p[2])*side*outward-Math.sin(p[2])*.62).normalize();
        tmp.quaternion.setFromUnitVectors(up,velocity);
      }else{tmp.quaternion.identity();tmp.scale.set(radius*1.4,radius*.35,radius*.89);}
      tmp.updateMatrix();drops.setMatrixAt(n++,tmp.matrix);
    }
    drops.count=n;drops.instanceMatrix.needsUpdate=true;
  };
}


import * as T from 'boat/vendor/three.module.min.js';

function noise(x,z){
  const u=x-Math.floor(x),v=z-Math.floor(z);
  const fu=u*u*(3-2*u),fv=v*v*(3-2*v);
  function value(i,j){const n=Math.sin(i*127.1+j*317.7)*53383.21;return n-Math.floor(n);}
  const a=Math.floor(x),b=Math.floor(z);
  return (value(a,b)*(1-fu)+value(a+1,b)*fu)*(1-fv)+(value(a,b+1)*(1-fu)+value(a+1,b+1)*fu)*fv;
}
function height(u,v,seed,amplitude){
  const edge=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.65);
  const front=Math.pow(Math.max(0,Math.sin(Math.PI*v)),.81);
  const spine=.54+.22*Math.sin(u*7.8+seed)+.16*noise(u*13,seed)+.08*Math.sin(u*34+v*5);
  const gully=Math.abs(Math.sin(u*22+v*4.3+seed+1.2*noise(u*8,v*4)));
  const groove=Math.pow(1-Math.abs(Math.sin(u*47+v*9+1.9*noise(u*12,v*5+seed))),2.7);
  return amplitude*edge*front*(spine+.24*gully+.25*noise(u*27+seed,v*10)-.15*groove);
}
export function addHeadlands(scene){
  const pines=[],terrain=new T.Group();scene.add(terrain);
  function island(x0,x1,baseY,width,amp,seed,colors,plant){
    const nx=Math.ceil((x1-x0)/3.2),nz=18,pos=[],shade=[],indices=[];
    const palette=colors.map(c=>new T.Color(c));
    function vertex(u,v){
      const x=x0+u*(x1-x0);
      const bank=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.72);
      const coast=3.1*Math.sin(u*13.7+seed)+2.5*noise(u*19,seed);
      const shore=70.8+bank*((baseY>68?9.0:2.6)+coast*.60);
      const z=(shore-225)/.65-(1-v)*width*bank;
      return [x-400,height(u,v,seed,amp)-.9,z];
    }
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/nz,q=vertex(u,v);pos.push(...q);
      const shape=q[1]/amp;
      const stone=.25+.66*noise(u*23+seed,v*6)+.18*Math.sin(u*39+v*8);
      const col=palette[0].clone().lerp(palette[1],Math.min(1,Math.max(0,stone*.69+shape*.37)));
      const fold=Math.abs(Math.sin(u*69+v*7+1.2*noise(u*15,v*4)));
      if(fold>.89&&shape>.30)col.lerp(palette[2],.21);
      const foot=(v>.69?(v-.69)*2.8:0)+.27*noise(u*41,v*11+seed)*(1-shape);
      col.lerp(palette[3],Math.min(.82,foot));shade.push(col.r,col.g,col.b);
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,d=a+nx+1,c=d+1;indices.push(a,d,c,a,c,b);}
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(shade,3));geo.setIndex(indices);geo.computeVertexNormals();
    const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,metalness:0,side:T.DoubleSide,emissive:palette[0],emissiveIntensity:.35});
    terrain.add(new T.Mesh(geo,mat));
    if(plant){
      for(let n=0;n<plant;n++){
        const u=.025+.95*noise(n*10.7,seed),v=.47+.50*noise(n*7.9,seed+13);
        const q=vertex(u,v);let h=1.8+4.8*noise(n*8.7,seed+1.7);
        if(q[1]<.7||noise(u*12,v*7)<.23)continue;
        pines.push([q,h,seed]);
      }
    }
    for(let i=0;i<plant;i++){
      const u=.02+.96*noise(i*1.73,seed+1.9),v=.50+.42*noise(i*2.13,seed+10);
      const strength=noise(u*13+seed,v*5);
      if(strength<.30)continue;
      const clusterSize=baseY>68?7:3;
      for(let j=0;j<clusterSize;j++){
        const au=Math.max(.012,Math.min(.988,u+(noise(i+.39,j*2.8)-.5)*.023));
        const av=Math.max(.08,Math.min(.98,v+(noise(j*.72,i*1.31)-.5)*.18));
        const location=vertex(au,av),h=(baseY>68?2.75:1.72)+noise(i,j+seed)*(baseY>68?4.3:2.2);
        pines.push([location,h,seed]);
      }
    }
  }
  island(-64,228,62,32,35,2.8,['#9b98a1','#b1a4a5','#d2b4a7','#7d8a94'],36);
  island(302,655,59,31,29,7.5,['#a0a0a7','#bab0aa','#d9bcab','#8d979e'],28);
  island(487,878,61,46,60,1.1,['#8a8f9c','#a69ba0','#d3b2a6','#76858d'],85);
  island(603,857,71,36,31,4.9,['#656f7b','#8f8b88','#c0a993','#536e73'],168);
  const leaves=new T.InstancedMesh(new T.ConeGeometry(1,1,6),new T.MeshStandardMaterial({color:'#648178',roughness:1,emissive:'#586372',emissiveIntensity:.35}),pines.length*2);
  const o=new T.Object3D();
  pines.forEach(([q,h,seed],i)=>{for(let k=0;k<2;k++){
    o.rotation.y=i*.89;o.scale.set(h*(k?.17:.23),h*(k?.61:.75),h*(k?.18:.24));
    o.position.set(q[0],q[1]+h*(k?.67:.40),q[2]);o.updateMatrix();leaves.setMatrixAt(i*2+k,o.matrix);
  }});
  terrain.add(leaves);return terrain;
}

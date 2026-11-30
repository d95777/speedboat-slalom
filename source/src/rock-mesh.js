import * as T from 'boat/vendor/three.module.min.js';

export async function addReef(scene){
  const footprints=await(await window.localFetch('./rock-footprints.json')).json();
  const colors=['#94908a','#7f8487','#a4a097','#848780','#92928b'];
  footprints.forEach(([ox,oy,rx,ry],i)=>{
    const geo=new T.SphereGeometry(1,36,24),v=geo.attributes.position;
    const rockColor=new T.Color(colors[i%colors.length]),color=[],temp=new T.Color();
    for(let j=0;j<v.count;j++){
      const x=v.getX(j),y=v.getY(j),z=v.getZ(j);
      const swell=1+.095*Math.sin(x*4.9+z*3.1+i*1.3)*Math.cos(z*4.1-y*2.3)+.047*Math.sin(y*9.1+x*6.3+z*2.);
      const top=Math.min(.87,y+.13*x-.08*z);
      const bx=x*rx*swell,by=(top*.75+.18)*ry*swell,bz=z*ry*swell/.65;
      v.setXYZ(j,bx,by,bz);
      const strata=Math.sin(bx*.29+bz*.19-by*.88+i+.4*Math.sin(bx*.48));
      const patina=.91+.09*strata+.07*Math.sin(bx*.14+bz*.18+i);
      temp.copy(rockColor).multiplyScalar(patina);
      if(by<1.7)temp.multiplyScalar(.64);
      color.push(temp.r,temp.g,temp.b);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.computeVertexNormals();
    const material=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.86,metalness:.035});
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 granitePosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n granitePosition=position;');
      shader.fragmentShader='varying vec3 granitePosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 p=granitePosition;
        float mineral=fract(sin(dot(floor(p*2.4),vec3(13.73,75.97,47.16)))*9415.2);
        float seam=sin(p.x*.34+p.z*.21-p.y*.74+.88*sin(p.z*.30)+.31*sin(p.x*.79));
        float split=1.-smoothstep(.026,.128,abs(seam+.28));
        float mica=smoothstep(.92,.99,mineral)*smoothstep(.1,.84,seam);
        diffuseColor.rgb*=.91+.15*mineral-.23*split;
        diffuseColor.rgb+=vec3(.042,.037,.027)*mica;`);
    };
    const rock=new T.Mesh(geo,material);
    rock.position.set(ox-400,0,(oy-225)/.65);scene.add(rock);
  });
}

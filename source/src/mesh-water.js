import {createWake} from 'boat/live-wake.js';
import * as T from 'boat/vendor/three.module.min.js';
import {imageAsset} from 'boat/coast.js';
import {loadWaveClock,arrival,waveHeight as swellHeight} from 'boat/wave-clock.js';
export {swellHeight};

const S=.65;
export function boatOnSwells(p,t){
  const c=Math.cos(p[2]),s=Math.sin(p[2]);
  const height=(axial,side)=>swellHeight(p[0]+c*axial-s*side,p[1]+S*(s*axial+c*side),t);
  const fore=height(25,0),aft=height(-23,0),port=height(0,-11),starboard=height(0,11);
  return [(fore+aft+port+starboard)*.25,Math.atan2(fore-aft,48),Math.atan2(starboard-port,22)];
}
const helpers=String.raw`
  uniform sampler2D windTex,wakeTex,mirrorWater;

  uniform vec2 resolution;
  varying vec2 pp,geoSlope;
  varying vec3 wp;
  vec3 vessel(vec2 q){
    vec2 uv=((q-vec2(105.,133.*.65))/vec2(2.,1.3)+.5)/vec2(280.,238.);
    if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec3(128./255.,0.,0.);
    return texture2D(wakeTex,uv).rgb;
  }
  float surfaceHeight(vec2 q){
    float d=shoreX(q.y)-q.x;
    float wetted=smoothstep(-5.,7.,d+runningTide(q,tm));
    float damping=(.30+.70*smoothstep(0.,100.,d))*wetted*smoothstep(70.,88.,q.y);
    vec2 packet=q*.82+vec2(37.,14.);
    float irregular=.80*waveRaw(packet,0.,tm).x+.18*waveRaw(packet,1.,tm).x;
    float pressure=(vessel(q).r*255.-128.)/12.;
    return (incomingHeight(q,tm)+pressure*.28)*wetted+irregular*damping;
  }
  float surfNoise(vec2 p){
    return coastNoise(p)*.55+coastNoise(p*2.02+vec2(9.3,3.1))*.29+coastNoise(p*4.09-vec2(2.5,6.9))*.16;
  }
  vec2 windKey(vec2 q,float f){
    vec2 cell=vec2(mod(f,12.),floor(f/12.));
    return texture2D(windTex,(cell*162.+1.5+fract(q/112.)*160.)/vec2(1944.,1296.)).rg;
  }
  vec2 windSlope(vec2 q,float phase){
    float f=mod(tm*96./19.2+phase,96.),i=floor(f);
    return (mix(windKey(q,i),windKey(q,mod(i+1.,96.)),fract(f))*255.-128.)*.48/127.;
  }
  vec2 windWaveFaces(float phase,float across,float windPatch,vec2 n,vec2 tangent){
    float bend=.76*sin(across*.015+.33*sin(across*.026))+.42*sin(across*.031+.24);
    float a=2.*phase+bend+.50*sin(across*.024+.7*sin(across*.009))+.36;
    float b=3.*phase-.58*bend+.64*sin(across*.032)+1.78;
    float groupA=.43+.57*smoothstep(.20,.77,windPatch);
    float groupB=.33+.67*coastNoise(vec2(across*.022,8.1));
    return -n*(.068*groupA*(sin(a)+.15*sin(2.*a-.34))+.037*groupB*sin(b))
           -tangent*(.013*groupA*cos(across*.017)*sin(a));
  }
`;
// 与实际礁石和木桩共用水面坐标。到浪时刻取迎浪侧边缘。
async function obstacleSource(){
  const rocks=await(await window.localFetch('./rock-footprints.json')).json();
  const obstacles=rocks.map(([x,y,a,b])=>[x,y,a,b/.65,0]);
  for(const along of [0,.24,.48,.72,.96])for(const side of [-13,13]){
    const x=612+137*along-.32*side,y=369+54*along+.62*side;
    obstacles.push([x,y,2.23,2.23,1]);
  }
  const num=x=>Number(x).toFixed(6);
  const calls=obstacles.map(([x,y,rx,rz,pile],i)=>{
    const dx=arrival(x+3,y)-arrival(x-3,y),dz=arrival(x,y+1.95)-arrival(x,y-1.95);
    const len=Math.hypot(dx,dz),nx=dx/len,nz=dz/len;
    const rad=1/Math.hypot(nx/rx,nz/rz);
    const hit=arrival(x-nx*rad,y-.65*nz*rad);
    return 'if(abs(q.x-'+num(x)+')<'+num(rx+35)+' && abs(q.y-'+num(y)+')<'+num(.65*(rz+35))+') foam=max(foam,contactPatch(q,vec2('+num(x)+','+num(y)+'),vec2('+num(rx)+','+num(rz)+'),vec2('+num(nx)+','+num(nz)+'),'+num(hit)+','+num(pile)+','+num(i)+'));';
  });
  return 'float allContacts(vec2 q){float foam=0.;if(q.x<563.||q.y<111.)return foam;'+calls.join('\n')+'return foam;}';
}
const contactShader=String.raw`
float contactPatch(vec2 q,vec2 center,vec2 radius,vec2 dir,float hit,float pile,float seed){
  vec2 delta=(q-center)*vec2(1.,1./.65);
  vec2 u=delta/radius;float l=max(.001,length(u));vec2 radial=u/l;
  float dist=(l-1.)*length(radius*radial);
  if(dist< -2.7||dist>33.)return 0.;
  float facing=clamp(dot(radial,-dir),-1.,1.);
  float around=acos(facing)/3.14159;
  float age=mod(tm-hit-around*mix(1.45,.68,pile)+48.,4.8);
  float spread=smoothstep(0.,1.63,age),drain=smoothstep(1.65,3.97,age);
  float strength=smoothstep(0.,.26,age)*(1.-smoothstep(2.20,4.03,age));
  float reach=mix(22.,12.8,pile)*(.76+.26*sin(around*3.14))*(.85+.15*cos(seed*2.7));
  float front=1.1+reach*spread*(1.-.85*drain);
  vec2 back=delta-radial*front*.72;
  float grain=surfNoise(back*.17+vec2(seed*3.2,1.8));
  float coarse=surfNoise(back*.084+vec2(seed,2.));
  float edge=dist-front-(coarse-.5)*mix(6.8,4.8,pile)-1.1*sin(5.*around+seed)*spread;
  float rim=exp(-edge*edge/(3.+3.*spread));
  float sheet=smoothstep(-2.4,.8,dist)*(1.-smoothstep(-2.,2.,edge));
  float lace=1.-smoothstep(.015,.115,abs(grain-.50));
  float torn=smoothstep(.22+.11*spread,.57,coarse+.13*sin(9.*around+seed));
  float fragments=smoothstep(.31+.14*drain,.65,coarse+.15*grain);
  return strength*(.90-.49*around)*clamp(rim*(.32+.75*grain)*(.27+.73*torn)+sheet*(.12+.69*lace)*fragments,0.,1.);
}`;
const vertex=String.raw`
  void main(){
    wp=position;pp=vec2(wp.x+400.,wp.z*.65+225.);
    float h=surfaceHeight(pp);wp.y=h;
    geoSlope=vec2(surfaceHeight(pp+vec2(2.,0.))-h,surfaceHeight(pp+vec2(0.,1.3))-h)*.5;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.);
  }`;
const fragment=String.raw`
  __CONTACTS__
  void main(){
    float shore=shoreX(pp.y)-pp.x;
    float d=shore+runningTide(pp,tm);
    vec2 groundSize=vec2(800.,450.);
    if(d<-.45){
      vec3 beach=texture2D(seabedTex,pp/groundSize).rgb;
      float wet=1.-smoothstep(.4,19.,-d);
      gl_FragColor=vec4(beach*mix(vec3(1.02,.97,.90),vec3(.79,.79,.73),wet),1.);return;
    }
    vec3 field=vessel(pp);
    float clouds=field.b,skinFoam=field.g;
    vec2 worldQ=vec2(pp.x,pp.y/.65);
    vec2 direction=normalize(travelGradient(pp)),tangent=vec2(-direction.y,direction.x);
    float arrival=arrivalTime(pp),phase=(arrival-tm)*INCOMING_RATE;
    float across=dot(worldQ,vec2(.392,.920)),along=arrival*32.,localSpeed=arrivalSample(pp).b;
    vec2 windUV=vec2(worldQ.x*.24-worldQ.y*.045,worldQ.x*.16+worldQ.y*.41);
    windUV+=vec2(2.8*sin(worldQ.y*.007+worldQ.x*.004),2.3*cos(worldQ.x*.008-worldQ.y*.004));
    vec2 windSample=windSlope(windUV,0.)*.52+
                  (windSlope(windUV+vec2(1.9,.9),0.)+windSlope(windUV-vec2(1.9,.9),0.))*.24;
    vec2 detail=vec2(.89,-.45)*windSample.x*.25+vec2(.45,.89)*windSample.y*.33;
    vec3 choppy=waveRaw(pp*.85,1.,tm);
    float wall=smoothstep(0.,65.,d);
    float windPatch=surfNoise(worldQ*vec2(.0071,.012)+vec2(-eddyTime(tm)*.041,eddyTime(tm)*.022));
    float breeze=.32+.62*smoothstep(.28,.76,windPatch);
    float distanceBlend=.48+.52*smoothstep(87.,275.,pp.y);
    vec2 windFaces=windWaveFaces(phase,across,windPatch,direction,tangent);
    vec2 slope=geoSlope+(windFaces+detail*breeze)*distanceBlend*(.38+.62*wall)*(1.-clouds*.65);
    float windward=smoothstep(-.018,.11,dot(slope,direction));
    vec2 facetUV=vec2(.39*worldQ.x-.062*worldQ.y,.17*worldQ.x+.61*worldQ.y)
                 +vec2(1.9*sin(along*.02),2.1*sin(across*.012+.32724923475*tm));
    vec2 textured=windSlope(facetUV,31.);
    vec2 crestFacets=(vec2(.89,-.45)*textured.x*.45+vec2(.45,.89)*textured.y*.60)*(.48+.52*localSpeed);
    float facetStrength=(.20+.80*windward)*(.43+.57*breeze)*distanceBlend*(.40+.60*wall)*(1.-clouds*.72);
    vec2 fineSlope=crestFacets*facetStrength;
    vec3 normal=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 view=normalize(cameraPosition-wp);
    float facing=max(.035,dot(normal,view));
    float fres=.0204+.9796*pow(1.-facing,5.);
    vec3 reflectedDir=reflect(-view,normal);
    float skyY=clamp(reflectedDir.y,0.,1.);
    float band=1.-smoothstep(.14,.76,skyY);
    float west=.43+.57*smoothstep(-.30,.60,-reflectedDir.x);
    vec3 skyColor=mix(vec3(.38,.63,.76),mix(vec3(.67,.78,.82),vec3(.99,.82,.64),west),band);
    float bar=exp(-pow((pp.x-327.)/162.,2.)-pow((pp.y-326.)/74.,2.));
    float depth=max(.08,d*(.0133+.0024*sin(pp.y*.027))-.47*bar);
    float bedBend=min(depth,3.5)*9.5;
    vec3 floorColor=texture2D(seabedTex,clamp((pp+slope*bedBend)/groundSize,.001,.999)).rgb;
    float lightPool=optic(pp*.84,0.,tm).g*.76+optic(pp*.90,1.,tm).g*.28;
    floorColor+=vec3(.13,.15,.086)*smoothstep(.43,.77,lightPool)*exp(-.45*depth)*smoothstep(.08,.65,depth);
    vec3 transmission=exp(-depth*vec3(.92,.41,.29));
    vec3 volume=mix(vec3(.033,.42,.43),vec3(.019,.222,.285),smoothstep(.75,6.,depth));
    vec3 water=(floorColor*vec3(.83,.92,.88))*transmission+volume*(1.-transmission);
    vec3 light=normalize(vec3(-.14,.60,-.79)),halfVector=normalize(light+view);
    water*=.89+.18*max(0.,dot(normal,light));
    vec3 color=mix(water,skyColor,clamp(fres*2.18+.061,0.,.84));
    float skyFace=smoothstep(-.11,.14,dot(mix(geoSlope,slope,.45),normalize(mix(direction,vec2(.20,.98),.25))));
    color+=vec3(.044,.075,.086)*(skyFace-.45)*(.60+.40*wall);
    float smallFace=clamp(dot(slope-geoSlope,direction)*4.0,-.42,.53);
    color+=vec3(.044,.077,.088)*smallFace*(.40+.60*wall);
    float clearReflection=clamp(dot(fineSlope,direction)*7.0,-.46,.77);
    color+=vec3(.055,.087,.095)*clearReflection;
    color+=vec3(.026,.043,.050)*(reflectedDir.y-.50);
    // 用可连续追踪的迎光波面反射太阳，亮度随视线和水面朝向变化。
    vec2 halfSlope=-halfVector.xz/halfVector.y;
    vec2 mismatch=(slope-halfSlope)*vec2(1.20,1.08);
    float angle=dot(mismatch,mismatch);
    float sunPath=exp(-pow(abs(pp.x-236.)/(13.+(pp.y-70.)*.18),1.60));
    vec2 resolvedMismatch=mismatch+fineSlope*vec2(1.20,1.08);
    float facetAngle=dot(resolvedMismatch,resolvedMismatch);
    float sunFacet=exp(-angle/.0017)*.24+exp(-angle/.010)*.12+exp(-facetAngle/.00068)*.58;
    float streakPhase=phase*2.+.12*worldQ.y+.63*sin(.031*across)+.36*sin(.059*across+.32724923475*tm);
    float narrowCrest=smoothstep(.40,.93,cos(streakPhase));
    float openingLight=coastNoise(worldQ*vec2(.021,.039)+vec2(-.09*eddyTime(tm),7.));
    sunFacet+=.16*exp(-facetAngle/.0042)*narrowCrest*smoothstep(.24,.78,openingLight);
    float grouping=.61+.39*smoothstep(.29,.72,windPatch);
    color+=vec3(1.,.86,.66)*sunPath*sunFacet*grouping*(1.-clouds*.78);
    vec2 mirrorSlope=slope+fineSlope*.48;
    vec2 mirrorUV=gl_FragCoord.xy/resolution+vec2(-mirrorSlope.x*.023,mirrorSlope.y*.026);
    vec4 mirrorColor=texture2D(mirrorWater,clamp(mirrorUV,vec2(.001),vec2(.999)));
    color=mix(color,pow(max(mirrorColor.rgb,vec3(0.)),vec3(.72))*.69+vec3(.021,.069,.084),
              mirrorColor.a*(.31+.58*fres)*(1.-clouds*.70));
    vec2 foamP=pp*vec2(.054,.082);
    vec2 eddy=vec2(surfNoise(foamP*.62+vec2(eddyTime(tm)*.055,2.)),surfNoise(foamP*.71+vec2(-eddyTime(tm)*.074,9.)));
    vec2 roll=foamP+(eddy-.5)*1.47+vec2(eddyTime(tm)*.072,-eddyTime(tm)*.061);
    float pocket=surfNoise(roll*1.39),fine=surfNoise(roll*3.56+eddy*1.5+vec2(-eddyTime(tm)*.11,eddyTime(tm)*.10));
    vec2 bubbles=worldQ*.36+(eddy-.5)*.6+vec2(-eddyTime(tm)*.095,eddyTime(tm)*.072);
    float fleck=.64*coastNoise(bubbles)+.36*coastNoise(bubbles*2.21+vec2(12.,7.));
    float opening=smoothstep(.47,.72,fleck)*smoothstep(.42,.62,fine);
    float air=smoothstep(.015,.68,clouds);
    color=mix(color,vec3(.41,.71,.70)+vec3(.060,.040,.022)*(pocket-.36),
              air*(.63+.16*pocket));
    float threads=1.-smoothstep(.012,.145,abs(fine-.51));
    float gathered=skinFoam*1.43+(pocket-.48)*.80+(fine-.50)*.37+(fleck-.50)*.14;
    float white=smoothstep(.20,.64,gathered+threads*.078)*smoothstep(.035,.14,skinFoam);
    vec3 foamTint=mix(vec3(.68,.81,.80),vec3(.98,.975,.90),clamp(.26+skinFoam*.94+threads*.21+.26*(fleck-.5),0.,1.));
    float frothBreak=opening*(.82-.44*smoothstep(.42,.91,skinFoam));
    foamTint+=vec3(.073,.063,.051)*(fleck-.5);
    color=mix(color,foamTint,white*(1.-frothBreak)*.99);
    float runout=abs(d-2.2-(pocket-.50)*4.4);
    float rd=reefDistance(pp),lee=reefDistance(pp-vec2(3.3,2.8));
    color*=1.-.14*(1.-smoothstep(-1.,8.,lee))*(1.-white);
    float contact=allContacts(pp)*smoothstep(0.,2.,d);
    float wash=(1.-smoothstep(.25,2.1,runout))*(.34+.62*smoothstep(.30,.72,fine));
    float breaking=breakerBand(phase,shore)*smoothstep(2.,8.,d);
    float cream=breaking*(.18+.48*smoothstep(.27,.68,fine));
    color=mix(color,vec3(.91,.94,.84),clamp(contact*1.18+wash+cream,0.,.92));
    color=mix(color,vec3(.75,.73,.66),(1.-smoothstep(70.,112.,pp.y))*.22);
    gl_FragColor=vec4(color,1.);
  }`;
function texture(image){
  const tex=new T.Texture(image);tex.flipY=false;tex.colorSpace=T.NoColorSpace;
  tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
  return tex;
}
export async function makeWater(scene,fieldCode,images,resX,resY){
  const pos=[],index=[],nx=211,nz=125;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const noise=Math.sin(i*19.8+j*61.4);
    const x=(i===0?-1200:i===nx?1150:-455+i*910/nx)+(i>0&&i<nx?noise*.66:0);
    const screenY=70+404*j/nz+(j>0&&j<nz?Math.sin(j*12.4+i*18.3)*.52:0);
    pos.push(x,0,(screenY-225)/.65);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const a=j*(nx+1)+i,b=a+1,d=a+nx+1,c=d+1;
    if((j+i)%2)index.push(a,d,b,b,d,c);else index.push(a,d,c,a,c,b);
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(index);
  const [clock,wind]=await Promise.all([loadWaveClock(),imageAsset('wind-ripples.png')]);
  const maps=images.slice(0,3).map(texture),wake=createWake();
  const uniforms={tm:{value:0},spectrumTex:{value:maps[0]},opticsTex:{value:maps[1]},seabedTex:{value:maps[2]},
    waveClockTex:{value:texture(clock)},windTex:{value:texture(wind)},wakeTex:{value:wake.texture},
    mirrorWater:{value:null},resolution:{value:new T.Vector2(resX,resY)}};
  const source='uniform sampler2D spectrumTex,opticsTex,seabedTex,waveClockTex;uniform float tm;\n#define TEX texture2D\n'+fieldCode+helpers;
  const material=new T.ShaderMaterial({uniforms,side:T.DoubleSide,vertexShader:source+vertex,fragmentShader:source+fragment.replace("__CONTACTS__",contactShader+await obstacleSource())});
  const surface=new T.Mesh(geo,material);surface.frustumCulled=false;scene.add(surface);
  return {uniforms,wake,update(f,p,base,t){uniforms.tm.value=t;wake.update(f,p,base);}};
}

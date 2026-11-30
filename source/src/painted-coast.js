import {coastX,clamp} from 'boat/coast.js';
import {loadWaveClock,arrival,phaseAt,crestCrossing,shoreRun,wavePeriod} from 'boat/wave-clock.js';

const width=800, bottom=450, top=70, tau=Math.PI*2;
const rockInk=['#638581','#728d86','#52787c'];
function fillPath(g,points,color){
  g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  g.closePath();g.fillStyle=color;g.fill();
}
function brush(g,x,y,length,rise,thickness,color){
  g.beginPath();g.moveTo(x,y);
  g.bezierCurveTo(x+length*.28,y+rise*.76-thickness,x+length*.60,y+rise*1.22-thickness,x+length,y+rise);
  g.bezierCurveTo(x+length*.57,y+rise*.94+thickness,x+length*.34,y+rise*.38+thickness,x,y);
  g.fillStyle=color;g.fill();
}
function coastBand(g,edge,color){
  const points=[[width+5,top]];
  for(let y=top;y<=bottom+4;y+=3)points.push([edge(y),y]);
  points.push([width+5,bottom+4]);fillPath(g,points,color);
}
export async function paintedCoast(){
  const [rocks]=await Promise.all([window.localFetch('./rock-footprints.json').then(r=>r.json()),loadWaveClock()]);
  let state=42481;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const wavelets=Array.from({length:224},()=>({x:rand()*856-32,y:76+rand()*371,r:rand(),phase:rand()*tau}));
  const shine=Array.from({length:75},()=>({pos:rand()*2-1,y:75+rand()*365,r:rand(),phase:rand()*tau}));
  const bottomMarks=Array.from({length:87},()=>({y:96+rand()*355,d:8+rand()*129,s:1.5+rand()*3.6,phase:rand()*tau}));
  const waters=[];for(let y=top+1;y<=bottom+4;y+=3.6)waters.push({y,beach:coastX(y)});
  const lo=Math.min(...waters.map(w=>arrival(-20,w.y))),hi=Math.max(...waters.map(w=>arrival(Math.min(width+18,w.beach+10),w.y)));
  function paintCrests(g,t){
    const first=Math.ceil((lo-t)/wavePeriod),last=Math.floor((hi-t)/wavePeriod);
    for(let n=first;n<=last;n++){
      const travel=t+n*wavePeriod,edges=[],rims=[];
      function flush(){
        if(edges.length>2){
          const ribbon=(rows,tone)=>fillPath(g,rows.map(v=>[v[0],v[2]]).concat(rows.slice().reverse().map(v=>[v[1],v[2]])),tone);
          ribbon(edges,'rgba(20,106,129,.14)');ribbon(rims,'rgba(218,240,212,.45)');
        }
        edges.length=0;rims.length=0;
      }
      for(const row of waters){
        const y=row.y,x=crestCrossing(y,travel);
        if(!Number.isFinite(x)||x< -12||x>width+12||x>row.beach+shoreRun(y,t)-3){flush();continue;}
        const near=1-clamp((row.beach-x)/65);
        const billow=.32+.41*Math.sin(y*.049+n*1.57079632679+x*.004)+.30*Math.cos(y*.079+n*3.14159265359-x*.008);
        const taper=clamp((billow-.19+near*.20)*1.65);
        if(taper<.025){flush();continue;}
        const far=.37+.63*clamp((y-top)/210);
        edges.push([x-5.4*taper*far,x+1.1*taper,y]);
        rims.push([x-.3*taper,x+taper*far*(2.02+2.1*near),y]);
      }
      flush();
    }
  }
  for(const mark of wavelets){
    mark.travel=arrival(mark.x,mark.y);
    const next=crestCrossing(mark.y+10,mark.travel);
    mark.angle=Number.isFinite(next)?Math.atan2(10,next-mark.x):1.15;
  }
  return function draw(g,t){
    g.fillStyle='#287d95';g.fillRect(0,top,width,bottom-top);
    const swell=(d,y)=>2.9*Math.cos(phaseAt(coastX(y)-d,y,t));
    for(const [d,tint] of [[555,'#328b9d'],[387,'#429fa9'],[256,'#59b2b1'],[157,'#80c4b7'],[81,'#a4d5bc'],[32,'#c4ddbd']]){
      coastBand(g,y=>coastX(y)-d+swell(d,y)*(.23+d/600)+7*Math.sin(.021*y+d*.026),tint);
    }
    paintCrests(g,t);
    for(const m of wavelets){
      if(m.x>coastX(m.y)-12)continue;
      const phase=(m.travel-t)*Math.PI*2/wavePeriod;
      const lit=clamp((Math.cos(phase+.26*m.phase)-.18)*1.28);
      if(lit<.1)continue;
      const scale=.46+.52*(m.y-top)/(bottom-top),len=(6+19*m.r)*scale;
      g.save();g.translate(m.x,m.y);g.rotate(.23*m.angle);
      brush(g,-len*.5,0,len,1.7*m.r,(.7+.32*m.r)*scale,'rgba(211,237,217,'+(.39*lit)+')');g.restore();
    }
    for(const m of shine){
      const band=11+(m.y-top)*.22,xx=236+m.pos*band;
      const light=clamp((Math.cos(phaseAt(xx,m.y,t)+.22*m.phase)-.13)*1.14);
      if(light<.08)continue;
      brush(g,xx,m.y,(4+22*m.r)*(.45+light),.4,.45+.95*light,'rgba(255,222,158,'+(.16+.53*light)+')');
    }
    for(const m of bottomMarks){
      const x=coastX(m.y)-m.d;
      if(m.s>4.15){
        for(let j=-1;j<=1;j++)brush(g,x+j*.8,m.y,j*(5+m.s)+1,-5-m.s,m.s*.21,'rgba(67,149,145,.40)');
      }else{brush(g,x,m.y,m.s*2.1,-1.6,.79,'rgba(93,157,146,.45)');}
    }
    const shore=y=>coastX(y)+shoreRun(y,t);
    coastBand(g,y=>shore(y)-(2.8+1.7*Math.max(0,Math.cos(phaseAt(coastX(y),y,t)))),'#f6f0d4');coastBand(g,shore,'#c7ac83');
    coastBand(g,y=>shore(y)+10+2*Math.sin(y*.074),'#e7cda1');
    coastBand(g,y=>coastX(y)+34+3.7*Math.sin(y*.037),'#f3dcb5');
    rocks.forEach((rock,index)=>{
      const [x,y,a,b]=rock;
      g.beginPath();g.ellipse(x,y+1,a+4.3+1.4*Math.cos(phaseAt(x,y,t)),b+2,0,.03,Math.PI*.89);
      g.strokeStyle='#edf1cf';g.lineWidth=1.55;g.stroke();
      const outline=[];
      for(let n=0;n<11;n++){const angle=n*tau/11,variation=.88+.10*Math.sin(n*2.6+index*2.1)+.055*Math.cos(n*4.13+index);
        outline.push([x+Math.cos(angle)*a*variation,y+Math.sin(angle)*b*variation]);}
      fillPath(g,outline,rockInk[index%3]);g.lineWidth=1.2;g.strokeStyle='#476c74';g.stroke();
      brush(g,x-a*.59,y-b*.07,a*.61,-b*.23,.72,'#bad1b9');
      brush(g,x+a*.08,y+b*.25,a*.32,-b*.17,.49,'#afc6ad');
    });
  };
}


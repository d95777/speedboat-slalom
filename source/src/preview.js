import {createCourse} from 'boat/course.js';
import {create} from 'boat/three.js';
import {treasure as createChest} from 'boat/regular.js';
import {treasure as createFinalChest} from 'boat/vault.js';

const byId = id => document.getElementById(id);
async function readJSON(path) {
  const response = await window.localFetch(path);
  if (!response.ok) throw new Error(path + ' ' + response.status);
  return response.json();
}
async function loadImage(path) {
  const image = new Image();
  image.src = window.localAsset(path);
  await image.decode();
  return image;
}
async function start() {
  const [route, motion, portrait] = await Promise.all([
    readJSON('route.json'), readJSON('motion.json'), loadImage('sculpt.png')
  ]);
  const pose = f => route.poses[route.history + ((f % route.count) + route.count) % route.count];
  const course=createCourse(route,motion.events);
  const sea=await create(byId('sea'),route,pose,course);
  const sample=n=>pose(Math.round(n*route.count/motion.frames.length));
  let demoFrame=-1;
  const regular = createChest();
  const final = createFinalChest(portrait);
  const audio = byId('audio');
  const frameCount = motion.frames.length;
  const fps = 30;
  let visiblePrize = null;
  let current = -1, running = true, audible = false, origin = performance.now();

  function showPrize(canvas) {
    if (canvas === visiblePrize) return;
    if (visiblePrize) visiblePrize.hidden = true;
    if (canvas) {
      canvas.className = 'prize';
      canvas.hidden = false;
      if (!canvas.isConnected) byId('prizes').append(canvas);
    }
    visiblePrize = canvas;
  }
  let lastDraw=-100;
  function draw(frame,force=false) {
    const n = ((frame % frameCount) + frameCount) % frameCount;
    if (current === n && !force) return;
    lastDraw=performance.now();
    current = n;
    if(!window.helm.manual){
      if(n<demoFrame || demoFrame<0){course.reset();demoFrame=-1;}
      while(demoFrame<n){
        demoFrame++;
        course.advance(sample(demoFrame),demoFrame/fps);
      }
    }else demoFrame=-1;
    sea.draw(Math.round(n * route.count / frameCount) % route.count);
    const event=motion.events[course.last];
    if(event){
      const elapsed=(course.now-course.hits[course.last])*fps;
      const k=event.v===500 && window.helm.manual ? Math.min(27,elapsed) : elapsed;
      if(event.v===500 && k<54){
        showPrize(final(k>20?Math.max(20,k-12):k));
      }else if(event.v!==500 && k<42){
        showPrize(regular(motion.frames[n],event,k/fps));
      }else showPrize(null);
    }else showPrize(null);
    byId('seek').value = n;
    byId('time').textContent = (n/fps).toFixed(1) + ' / 10s';
  }
  function seek(n,force=false) {
    draw(n,force);
    origin = performance.now() - current*1000/fps;
    if (audible) audio.currentTime = current/fps;
  }
  function setPlaying(on) {
    running = on;
    byId('play').textContent = on ? '暂停' : '继续';
    origin = performance.now() - current*1000/fps;
    if (audible && on) {
      audio.currentTime = current/fps;
      audio.play().catch(disableSound);
    } else audio.pause();
  }
  function disableSound() {
    audible = false;
    audio.pause();
    byId('sound').textContent = '开启声音';
  }
  byId('play').onclick = () => setPlaying(!running);
  byId('final').onclick = () => { seek(motion.events.at(-1).n); setPlaying(true); };
  byId('seek').oninput = e => seek(Number(e.target.value));
  byId('sound').onclick = () => {
    if (audible) return disableSound();
    audible = true;
    byId('sound').textContent = '关闭声音';
    setPlaying(running);
  };
  function tick(now) {
    if(!running && window.helm.manual && now-lastDraw>=32)draw(current,true);
    if (running) {
      const seconds = audible && !audio.paused && audio.readyState >= 2 ? audio.currentTime : (now-origin)/1000;
      draw(Math.floor(seconds*fps));
    }
    requestAnimationFrame(tick);
  }
  draw(0);
  for (const id of ['play','seek','sound','final']) byId(id).disabled = false;
  byId('status').hidden = true;
  window.preview = {seek,setPlaying,get frame(){return current;},device:sea.device};
  origin = performance.now();
  requestAnimationFrame(tick);
  window.helm.start(window.preview,course,sample);
}
start().catch(error => {
  console.error(error);
  byId('status').textContent = '预览加载失败。请使用支持 WebGL 2 的浏览器，从解压目录双击启动脚本。详情：' + error.message;
});

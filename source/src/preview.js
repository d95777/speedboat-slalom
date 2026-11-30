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
  const [route, motion, portrait, track] = await Promise.all([
    readJSON('route.json'), readJSON('motion.json'), loadImage('sculpt.png'), readJSON('track/frames.json')
  ]);
  const pose = f => route.poses[route.history + ((f % route.count) + route.count) % route.count];
  const [sea, sheets] = await Promise.all([
    create(byId('sea'), route, pose),
    Promise.all(Array.from({length:track.pages}, (_, i) => loadImage('track/' + i + '.png')))
  ]);
  const marks = byId('marks').getContext('2d');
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
    sea.draw(Math.round(n * route.count / frameCount) % route.count);
    marks.clearRect(0,0,960,540);
    const tile = track.frames[n];
    if (tile) {
      const [sheet,x,y,w,h,left,top] = tile;
      marks.drawImage(sheets[sheet],x,y,w,h,left,top,w,h);
    }
    const event = motion.events.filter(e => n >= e.n-14 && n < e.n+(e.v===500 ? 54 : 42)).at(-1);
    if (event && window.helm.allowReward(event,n)) {
      const k = n-event.n;
      showPrize(event.v === 500 ? final(k > 20 ? Math.max(20,k-12) : k) : regular(motion.frames[n],event,k/fps));
    } else showPrize(null);
    byId('seek').value = n;
    byId('time').textContent = (n/fps).toFixed(1) + ' / 10s';
  }
  function seek(n) {
    draw(n);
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
  window.helm.start(window.preview,motion);
}
start().catch(error => {
  console.error(error);
  byId('status').textContent = '预览加载失败。请使用支持 WebGL 2 的浏览器，从解压目录双击启动脚本。详情：' + error.message;
});

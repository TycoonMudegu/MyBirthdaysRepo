'use strict';

const form=$('settings-form');
const drawerNames=['settings','savings'];
let activePanel, pulling, moving;

function chooseScene(id) {
  previewScene=id;
  document.querySelectorAll('#scenes button').forEach(el=>{
    el.setAttribute('aria-pressed',el.dataset.scene===id);
  });
  renderScene();
}
$('scenes').onclick = e => {
  const scene = e.target.closest('button')?.dataset.scene;
  if (scene) chooseScene(scene);
};
function prepareSettings() {
  if (!$('scenes').children.length) $('scenes').innerHTML = Object.entries(scenes).map(([id,title]) =>
  `<button type="button" data-scene="${id}"><i style="background-image:url('${sceneUrl(id==='auto'?coastalScene():id)}')"></i>${title}</button>`
).join('');

  $('birthday-input').value = state.birthday;
  $('goal-input').value = state.goal;
  $('weather-location').value = state.location;
  $('reduce-motion').checked = state.reduceMotion;
  $('splash-on').checked = state.splash;
  $('splash-on').disabled = state.reduceMotion || motionMedia.matches;
  chooseScene(state.scene);
}
$('reduce-motion').onchange = () => {
  $('splash-on').disabled = $('reduce-motion').checked || motionMedia.matches;
};
form.onsubmit = e => {
  e.preventDefault();
  if (!validDate($('birthday-input').value) || !form.reportValidity()) return;
  const changed = state.location !== $('weather-location').value;
  state.birthday = $('birthday-input').value;
  state.location = $('weather-location').value;
  state.goal = +$('goal-input').value;
  state.scene = previewScene;
  state.splash = $('splash-on').checked;
  state.reduceMotion = $('reduce-motion').checked;
  const stored = persist();
  configureMotion(); setBirthday(); renderSavings(); updateTotal();
  showPanel(null,true);
  if (changed) refreshWeather();
  if (stored) toast('Settings saved');
};

// Keep the cloth under the pointer and let the top and bottom edges lag behind.
const curtains = {};
for (const name of drawerNames) {
  const panel = $(name), handle=$(name+'-toggle');
  const dir = name==='savings'?1:-1;
  const cloth = {amount:0, bend:0, y:.7};
  function paint() {
    const {amount,y,bend} = cloth;
    const w=panel.offsetWidth, h=panel.offsetHeight;
    const depth=reduced()?0:Math.max(0,Math.min(bend,w*.2));
    panel.style.transform = 'translate3d('+ (dir*(amount-1)*w) +'px,0,0)';
    panel.style.visibility=amount<=0 && panel.inert?'hidden':'visible';
    if (depth>0.3) {
      const near=dir===1?w:0, far=w-near, x=near-dir*depth;
      const waist=y*h;
      panel.style.clipPath = `path('M${far} 0 H${x} C${x} ${waist*.58} ${near} ${waist-45} ${near} ${waist} S${x} ${waist+(h-waist)*.42} ${x} ${h} H${far} Z')`;
    } else panel.style.clipPath='none';
    panel.style.setProperty('--fold',Math.min(.84,depth/74));
    panel.style.setProperty('--stretch',(.5+amount*.5));
    panel.style.setProperty('--gather',y*100+'%');
    handle.style.opacity = Math.max(0,1-amount*4);
    handle.style.pointerEvents = amount>.15?'none':'';
  }
  function settle(open) {
    window.gsap?.killTweensOf(cloth);
    if(reduced() || !window.gsap) {
      cloth.amount=Number(open); cloth.bend=0; paint(); return;
    }
    const duration = open ? .58 : .43;
    const animation = gsap.timeline({onUpdate:paint});
    if(cloth.bend<6) animation.to(cloth,{bend:42,duration:.15,ease:'power1.out'},0);
    animation.to(cloth,{amount:Number(open),duration,ease:open?'power3.out':'power2.inOut'},0)
      .to(cloth,{bend:0,duration:duration*.76,ease:'power2.out'},duration*.24);
  }
  function start(e,open) {
    if (e.button!==0 || !e.isPrimary || pulling || moving) return;
    if (!open && activePanel) showPanel(null);
    if (!open && name==='settings') prepareSettings();
    if (!open) panel.querySelector('.drawer-body').scrollTop=0;
    window.gsap?.killTweensOf(cloth);
    const origin=cloth.amount;
    cloth.y = Math.max(.06,Math.min(.94,e.clientY/innerHeight));
    pulling = {id:e.pointerId,name,open,origin,dir,x:e.clientX,last:e.clientX,t:e.timeStamp,velocity:0,dragged:false};
    panel.classList.add('pulling');
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  const edge=panel.querySelector('.edge');
  for(const control of [handle,edge]) {
    const open=control===edge;
    control.onpointerdown=e=>start(e,open);
    control.onclick=e=>{
      if (e.detail && control.dataset.dragged==='yes') {control.dataset.dragged='';return;}
      showPanel(open?null:name, true);
    };
    control.onpointermove=e=>{
      if(!pulling || e.pointerId!==pulling.id) return;
      const d=pulling, delta=(e.clientX-d.x)*dir;
      if(!d.dragged && Math.abs(delta)<4)return;
      d.dragged=true;
      d.velocity=(e.clientX-d.last)*dir/Math.max(1,e.timeStamp-d.t);
      d.last=e.clientX;d.t=e.timeStamp;
      cloth.amount=Math.max(0,Math.min(1,d.origin + delta/panel.offsetWidth));
      cloth.y=Math.max(.06,Math.min(.94,e.clientY/innerHeight));
      cloth.bend=Math.sin(cloth.amount*Math.PI)*64;
      document.body.classList.add('moving');
      paint();
    };
    control.onpointerup=control.onpointercancel=control.onlostpointercapture=e=>{
      if(!pulling || e.pointerId!==pulling.id) return;
      const d=pulling;
      pulling=null;
      document.body.classList.remove('moving');
      panel.classList.remove('pulling');
      control.dataset.dragged=d.dragged?'yes':'';
      if(e.type!=='pointerup') {if (!open && name==='settings') previewScene=undefined;settle(open);return;}
      if(!d.dragged) return;
      const speed=e.timeStamp-d.t<90?d.velocity:0;
      const next = Math.abs(speed)>.45?speed>0:cloth.amount>(open ? .63 : .37);
      if(next===open) {if (!open && name==='settings') previewScene=undefined;settle(open);}
      else showPanel(next?name:null,true);
    };
  }
  curtains[name]={settle,paint};
  paint();
}
function showPanel(name,focus=false) {
  const previous = activePanel;
  if (previous===name) return;
  if (previous) {
    $(previous+'-toggle').setAttribute('aria-expanded','false');
    if(previous==='checklist') $('checklist').hidden=true;
    else {
      $(previous).inert=true;
      curtains[previous].settle(false);
      if(previous==='settings') {previewScene=undefined; renderScene();}
    }
  }
  activePanel = name;
  if (!name) {
    if(focus && previous) $(previous+'-toggle').focus({preventScroll:true});
    return;
  }
  if (name==='settings') prepareSettings();
  if (name==='savings' && !reduced()) {
    setTimeout(() => {
      if (activePanel==='savings' && !reduced()) import('./pig.js').catch(()=>{});
    },560);
  }
  $(name+'-toggle').setAttribute('aria-expanded','true');
  if(name==='checklist') $('checklist').hidden=false;
  else {
    $(name).inert=false;
    $(name).style.visibility='visible';
    $(name).querySelector('.drawer-body').scrollTop=0;
    curtains[name].settle(true);
  }
  if(focus) $(name).querySelector('.close').focus({preventScroll:true});
}
$('edit-goal').onclick=()=>{showPanel('settings');$('goal-input').focus();$('goal-input').select();};
$('checklist-toggle').onclick=()=>showPanel(activePanel==='checklist'?null:'checklist',true);
document.querySelectorAll('.close').forEach(btn=>btn.onclick=()=>showPanel(null,true));
document.addEventListener('pointerdown',e=>{
  if (activePanel && !e.target.closest('.drawer, #checklist, .pull, #checklist-toggle')) showPanel(null);
  if(!e.target.closest('.weather')) {
    $('weather-details').hidden=true;
    $('weather-toggle').setAttribute('aria-expanded','false');
  }
},true);

// A card follows the hand freely, then the rest of the grid makes room on drop.
const board = $('board'), cards = [...board.children];
const original = cards.map(card=>card.id);
const savedOrder=read('watamu-agenda-order');
let order = Array.isArray(savedOrder)&&savedOrder.length===cards.length&&original.every(id=>savedOrder.includes(id))?savedOrder.slice():original.slice();
function layout(animate) {
  const first=animate && cards.map(c=>c.getBoundingClientRect());
  if (animate || order.some((id,i)=>id!==original[i])) order.forEach(id=>board.append($(id)));
  if (!animate) return;
  cards.forEach((card,i)=>{
    card.style.transform='';
    const end=card.getBoundingClientRect();
    if(animate && !reduced())card.animate([{transform:`translate(${first[i].x-end.x}px,${first[i].y-end.y}px)`},{transform:'none'}],{duration:360,easing:'cubic-bezier(.15,.8,.16,1)'});
  });
  if (animate) {
    try {localStorage.setItem('watamu-agenda-order',JSON.stringify(order));}catch{toast('Layout saved until reload');}
  }
}
function placeCard(card,index) {
  order.splice(order.indexOf(card.id),1);
  order.splice(Math.max(0,Math.min(order.length,index)),0,card.id);
  layout(true);
}
function drop(cancel) {
  if (!moving) return;
  const d=moving;
  moving=null;
  document.body.classList.remove('moving');
  cards.forEach(card=>card.classList.remove('dragging','target'));
  if(d.moved && !cancel)placeCard(d.card,d.index);
  else d.card.style.transform='';
}
for (const card of cards) {
  const head=card.querySelector('.day-head');
  head.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary || pulling || moving || (e.pointerType==='touch'&&!e.target.closest('.grip')))return;
    const i=order.indexOf(card.id);
    moving={card,id:e.pointerId,x:e.clientX,y:e.clientY,index:i,boxes:order.map(id=>$(id).getBoundingClientRect())};
    head.setPointerCapture(e.pointerId);
  };
  head.onpointermove=e=>{
    const d=moving;
    if(!d || e.pointerId!==d.id) return;
    const dx=e.clientX-d.x,dy=e.clientY-d.y;
    if (!d.moved && Math.hypot(dx,dy)<4)return;
    d.moved=true;
    card.classList.add('dragging');
    document.body.classList.add('moving');
    card.style.transform=`translate(${dx}px,${dy}px) rotate(${reduced()?0:1.2}deg)`;
    const distances=d.boxes.map(box=>Math.hypot(e.clientX-box.x-box.width/2,Math.max(box.top-e.clientY,e.clientY-box.bottom,0)));
    d.index=distances.indexOf(Math.min(...distances));
    cards.forEach(c=>c.classList.toggle('target',order[d.index]===c.id && c!==card));
  };
  head.onpointerup=head.onlostpointercapture=e=>{if(e.pointerId===moving?.id) drop(e.type!=='pointerup');};
  const grip=card.querySelector('.grip');
  grip.onkeydown=e=>{
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(!step && e.key!=='Home') return;
    e.preventDefault();
    placeCard(card,step?order.indexOf(card.id)+step:original.indexOf(card.id));
    grip.focus({preventScroll:true});
  };
}
layout(false);
$('reset-layout').onclick=()=>{order=original.slice();layout(true);toast('Layout reset');};
addEventListener('keydown',e=>{
  if (e.key!=='Escape')return;
  if (!activePanel && !$('hotel-picker').hidden) {openStayPicker(false);return;}
  if(moving) drop(true);
  else if(pulling) {
    const d=pulling;pulling=null;
    document.body.classList.remove('moving');
    $(d.name).classList.remove('pulling');
    curtains[d.name].settle(d.open);
  } else if(activePanel) showPanel(null,true);
  else {
    $('weather-details').hidden=true;
    $('weather-toggle').setAttribute('aria-expanded','false');
  }
});

// The pointer keeps its tip on the hit target even while ink follows the mouse.
const pointer=$('pointer');
function hideCursor(){document.documentElement.classList.remove('pointing');}
addEventListener('pointermove',e=>{
  if (e.pointerType==='touch' || !finePointer.matches) {hideCursor();return;}
  pointer.style.transform=`translate3d(${e.clientX}px,${e.clientY}px,0)`;
  const kind=e.target.closest('input:not([type=checkbox])')?'text':
    e.target.closest('.grip,.day-head,.pull,.edge')?'grab':e.target.closest('button,select,a,summary,label')?'link':'normal';
  if(pointer.dataset.kind!==kind) pointer.dataset.kind=kind;
  if(!document.documentElement.classList.contains('pointing')) document.documentElement.classList.add('pointing');
},{passive:true});
document.documentElement.addEventListener('pointerleave',hideCursor);
addEventListener('blur',hideCursor);
finePointer.addEventListener('change',hideCursor);
addEventListener('keydown',e=>{if(e.key==='Tab')hideCursor();});

function editBudget(key) {
  showPanel('savings');
  const frame=$('savings').querySelector('.drawer-body');
  const field=document.querySelector('[data-cost="'+key+'"]');
  const anchor=key?field:$('budget-view');
  frame.scrollTop=anchor.getBoundingClientRect().top-frame.getBoundingClientRect().top-30;
  if (field) {
    field.focus({preventScroll:true});
    field.select();
  } else {
    $('cost-fields').focus({preventScroll:true});
  }
}
$('edit-budget').onclick=()=>editBudget('');
$('breakdown').onclick=e=>{
  const row=e.target.closest('[data-category]');
  if (row) editBudget(row.dataset.category);
};

// A single short celebration on demand. Nothing animates continuously.
$('cake').onclick=()=>{
  if (reduced()) {toast('Cheers to Chapter 26!'); return;}
  const cake=$('cake');
  if (document.querySelector('.confetti')) return;
  cake.animate([{transform:'scale(1)'},{transform:'translateY(-7px) rotate(7deg) scale(1.07)'},{transform:'scale(1)'}],{duration:520,easing:'ease-out'});
  const box=cake.getBoundingClientRect();
  for(let i=0;i<32;i++){
    const bit=document.createElement('i');
    bit.className='confetti';
    bit.style.cssText=`left:${box.left+box.width/2}px;top:${box.top+box.height/2}px;background:${spending[i%5][2]}`;
    document.body.append(bit);
    const x=Math.random()*480-240;
    const fly=bit.animate([
      {transform:'translate(0,0)'},
      {transform:`translate(${x*.62}px,${-55-Math.random()*125}px) rotate(200deg)`,offset:.32},
      {transform:`translate(${x}px,${180+Math.random()*110}px) rotate(620deg)`,opacity:0}
    ],{duration:950+Math.random()*450,easing:'ease-out'});
    fly.onfinish=()=>bit.remove();
  }
};

function fitItinerary() {
 const glass=document.querySelector('.itinerary-glass');
 if(innerWidth<1080){glass.style.removeProperty('--agenda-height');return;}
 const top=glass.getBoundingClientRect().top+scrollY;
 const gutter=parseFloat(getComputedStyle(document.querySelector('.page-shell')).paddingBottom)||20;
 glass.style.setProperty('--agenda-height',Math.max(270,Math.floor(innerHeight-top-gutter-2))+'px');
}
new ResizeObserver(fitItinerary).observe(document.querySelector('.birthday'));
addEventListener('resize',fitItinerary);
document.fonts.ready.then(fitItinerary);
fitItinerary();

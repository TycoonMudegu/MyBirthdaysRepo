// The fallback image is a still from this model, so both modes share the same artwork.
import * as T from './assets/vendor/three.module.min.js';

const button = document.getElementById('pig');
const canvas = button.querySelector('canvas');
const gl = canvas.getContext('webgl2', {alpha:true,antialias:true});
if (gl) buildPig();

function buildPig() {
  const renderer = new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setSize(590,500,false);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.91,1.91,1.97,-1.27,.1,30);
  camera.position.z = 10;

  // Soft boxes reflected in the enamel and the coin.
  const studio = document.createElement('canvas');
  studio.width = 512; studio.height = 256;
  const ctx = studio.getContext('2d');
  const gradient = ctx.createLinearGradient(0,0,0,256);
  ['#fff5e1','#ffd6d1','#754950','#ff9189','#ffdae0'].forEach((c,i)=>gradient.addColorStop([0,.35,.55,.72,1][i],c));
  ctx.fillStyle = gradient; ctx.fillRect(0,0,512,256);
  ctx.fillStyle = '#fff';
  for (const x of [22,158,313,415]) ctx.fillRect(x,36,42,73);
  ctx.fillRect(0,134,512,6);
  const env = new T.CanvasTexture(studio);
  env.colorSpace = T.SRGBColorSpace;
  env.mapping = T.EquirectangularReflectionMapping;
  scene.environment = env;
  scene.add(new T.HemisphereLight(0xfff5f2,0xfba3b1,1.05));
  function light(x,y,z,color,intensity) {
    const lamp = new T.DirectionalLight(color,intensity);
    lamp.position.set(x,y,z); scene.add(lamp);
  }
  light(-4,6,3,0xfff6e3,2.0);
  light(3,3,-4,0xfffada,2.65);
  light(2,-1,4,0xffc8e0,.35);

  const mat = (color,roughness=.28,metalness=.08) => new T.MeshStandardMaterial({color,roughness,metalness,envMapIntensity:.85});
  const pink=mat(0xff8c9d),rose=mat(0xff6681),inner=mat(0xdc3c66),dark=mat(0x821b3d,.55);
  const black=mat(0x251521,.15,.2),shiny=mat(0xffbc24,.22,.72),edge=mat(0xffdf5d,.2,.6);
  const white = new T.MeshBasicMaterial({color:0xfff8e2});
  function place(parent,node,x,y,z) {
    node.position.set(x,y,z); parent.add(node); return node;
  }
  const group = (parent,...pos) => place(parent,new T.Group(),...pos);
  const sphere = new T.SphereGeometry(1,48,32);
  function shape(parent,geo,material,x,y,z) {
    return place(parent,new T.Mesh(geo,material),x,y,z);
  }
  function oval(parent,material,x,y,z,a,b,c) {
    const obj = shape(parent,sphere,material,x,y,z);
    obj.scale.set(a,b,c);
    return obj;
  }
  function curve(parent,material,points,width) {
    const path = new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)));
    return shape(parent,new T.TubeGeometry(path,48,width,12),material,0,0,0);
  }
  const shade = document.createElement('canvas');
  shade.width = shade.height = 128;
  const sc = shade.getContext('2d'), grad = sc.createRadialGradient(64,64,1,64,64,64);
  grad.addColorStop(0,'#70142a90');grad.addColorStop(.48,'#82143953');grad.addColorStop(1,'#82143900');
  sc.fillStyle=grad;sc.fillRect(0,0,128,128);
  const shadow = shape(scene,new T.PlaneGeometry(3.25,.53),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,depthWrite:false}),0,-1.01,-2);

  const pig = group(scene,0,0,0);
  oval(pig,pink,0,0,0,1.11,.92,1.29);
  oval(pig,dark,0,.906,-.12,.065,.022,.38);
  const face = group(pig,0,-.06,1.245);
  oval(face,rose,0,0,0,.445,.32,.205);
  oval(face,pink,0,.012,.118,.41,.286,.15);
  const ears = [], eyes = [];
  const ear = new T.Shape();
  ear.moveTo(-.235,-.07);
  ear.quadraticCurveTo(-.16,.24,.11,.39);
  ear.bezierCurveTo(.26,.51,.265,.03,.195,-.15);
  ear.quadraticCurveTo(.125,-.3,-.235,-.07);
  const earShell = new T.ExtrudeGeometry(ear,{depth:.035,bevelThickness:.09,bevelSize:.06,bevelSegments:7,curveSegments:18});
  for (const side of [-1,1]) {
    for (const front of [-1,1]) {
      const foot = oval(pig,rose,.54*side,-.796,.60*front,.22,.295,.22);
      foot.rotation.z = side*.15;
    }
    const flap = group(pig,.545*side,.675,.48);
    flap.scale.x = side;
    flap.rotation.set(.04,side*.32,-.085*side);
    shape(flap,earShell,pink,0,0,0);
    const cup = shape(flap,earShell,inner,.015,0,.087);
    cup.scale.set(.65,.71,.45);
    ears.push(flap);
    const eye = group(pig,side*.536,.155,1.096);
    oval(eye,black,0,0,0,.106,.143,.092);
    oval(eye,white,-.026,.047,.079,.026,.029,.019);
    eyes.push(eye);
    oval(face,dark,side*.158,.015,.24,.058,.106,.032).rotation.y=side*.32;
    oval(pig,rose,side*.706,-.087,.989,.15,.072,.027).rotation.y=side*.8;
  }
  curve(pig,dark,[[-.158,-.4,1.148],[0,-.466,1.125],[.158,-.4,1.148]],.021);
  curve(pig,rose,[[.64,0,-.91],[.97,-.01,-1.07],[1.09,.21,-1.08],[.949,.27,-1.07],[.917,.145,-1.1],[1.139,.115,-1.1],[1.271,.273,-1.12]],.049);
  const coin = group(pig,0,1.462,-.12);
  shape(coin,new T.CylinderGeometry(.344,.344,.102,56),shiny,0,0,0).rotation.x=Math.PI/2;
  for(const side of [-1,1]) {
    shape(coin,new T.TorusGeometry(.31,.036,12,52),edge,0,0,.037*side);
    const star = new T.Shape();
    for(let i=0;i<10;i++){
      const angle=Math.PI*.5 + i*Math.PI/5, radius=i%2?.092:.195;
      star[i?'lineTo':'moveTo'](radius*Math.cos(angle),radius*Math.sin(angle));
    }
    star.closePath();
    shape(coin,new T.ExtrudeGeometry(star,{depth:.014,bevelSize:.009,bevelThickness:.01,bevelSegments:3}),edge,0,0,side*.061);
  }

  let frame, start, action, yaw=0, pitch=0, hovering=false;
  const still = () => document.body.classList.contains('reduced-motion');
  function draw(t) {
    frame=0;
    if (document.hidden) return;
    const p = still()||!action ? 1 : Math.min(1,(t-start)/1050);
    const wave = Math.sin(Math.PI*p);
    const hop = Math.abs(Math.sin(Math.PI*2*p))*wave;
    const feed = action==='deposit' && p<1;
    pig.rotation.set(.18+pitch*.12+hop*.09,-.56+yaw*.38+wave*.38,-.045+wave*Math.sin(4*Math.PI*p)*.12);
    pig.position.y=hop*.158;
    shadow.scale.x = 1-hop*.2;
    eyes.forEach((eye,i) => eye.scale.y = 1 - .97*Math.exp(-(((p-(i?.29:.25))/.055)**2)));
    ears.forEach((ear,i) => ear.rotation.z=(i?1:-1)*(-.085-hop*.31));
    coin.rotation.set(.02,.03+p*Math.PI*2,.38);
    coin.position.y=feed ? (p<.66 ? 1.462-Math.pow(p/.66,2)*1.03 : .48+(p-.66)*2.89) : 1.462;
    coin.scale.setScalar(feed ? Math.max(0,Math.min(1,(.61-p)*6,(1-p)*8)+Math.max(0,(p-.67)*3.03)) : 1);
    renderer.render(scene,camera);
    if (p<1) frame = requestAnimationFrame(draw);
  }
  function render() { if (!frame) frame=requestAnimationFrame(draw); }
  function greet(kind) {
    if(still() || (kind==='hello' && action==='deposit' && performance.now()-start<1050)) return;
    start=performance.now(); action=kind; render();
  }
  const tile = document.getElementById('savings');
  tile.addEventListener('pointerenter',()=>{hovering=true;greet('hello');});
  tile.addEventListener('pointermove',e=>{
    if (still() || !hovering || e.pointerType==='touch' || e.buttons) return;
    const r=tile.getBoundingClientRect();
    yaw=(e.clientX-r.left)/r.width*2-1;
    pitch=(e.clientY-r.top)/r.height*2-1;
    render();
  });
  tile.addEventListener('pointerleave',()=>{hovering=false;yaw=pitch=0;render();});
  button.addEventListener('click',()=>greet('hello'));
  button.addEventListener('deposit',()=>greet('deposit'));
  document.addEventListener('motionchange',()=>{yaw=pitch=0;render();});
  canvas.addEventListener('webglcontextlost',()=>button.classList.remove('live'));
  canvas.addEventListener('webglcontextrestored',()=>{button.classList.add('live');render();});
  draw(0);
  button.classList.add('live');
}

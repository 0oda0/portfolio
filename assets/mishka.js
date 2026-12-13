import * as T from './vendor/three.js';

// Analytic studio lights reflected in lacquer, chrome and tinted glass.
// Coordinates are in view space, so highlights travel as the head turns.
const vertexShader = `
varying vec3 N, P;
void main(){
  N = normalMatrix * normal;
  P = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;
const fragmentShader = `
varying vec3 N, P;
uniform float kind;
float band(float x, float w, float blur) {
  return 1.-smoothstep(w,w+blur,abs(x));
}
void main() {
  vec3 n=normalize(N);
  vec3 r=reflect(vec3(0.,0.,-1.),n);
  float rim=1.-max(0.,n.z);
  float h=r.y+.14*r.x+.1*sin(4.*r.x+2.*r.z);
  vec3 lilac=vec3(.66,.53,1.);
  vec3 sky=vec3(.45,.72,1.);
  vec3 pink=vec3(1.,.72,.94);
  vec3 metal=mix(sky,pink,.5+.5*sin(r.x*4.+r.y*2.+r.z*2.));
  metal=mix(metal,lilac,.48+.4*sin(5.*r.z-2.*r.x));
  vec3 env=mix(.22*metal,vec3(.97,.95,1.),smoothstep(-.02,.92,h));
  env=mix(env,metal*.66+.27,smoothstep(.03,.46,-h));
  env*=1.-.72*band(h+.13,.045,.18)*smoothstep(-.65,.35,r.x);
  env=mix(env,vec3(.16,.11,.32),band(r.z+.5,.03,.13)*.75);
  env+=metal*.5*band(h+.53,.02,.22);
  env+=.55*band(r.x-.78+.12*r.y,.045,.14)*smoothstep(-.7,.3,r.z);
  env+=.38*band(r.z+.72,.01,.14);
  float key=band(r.x+.50-.3*r.y,.26,.055)*band(r.y-.60+.14*r.x,.12,.08)*smoothstep(-.1,.4,r.z);
  float strip=band(r.x-.48+.34*r.y,.038,.045)*band(r.y-.57,.28,.05)*smoothstep(.0,.45,r.z);
  float edge=band(r.z+.85,.018,.065);
  float light=key+strip+edge;
  vec3 col=env+.71*light;
  if(kind==1.) { // head: soft contact shadows around the muzzle and glasses
    float d=length((P.xy-vec2(0.,-.30))*vec2(.82,1.));
    float ao=.53*band(d,.29,.15)+.43*band(P.y-.03,.19,.15);
    col*=1.-min(.74,ao)*smoothstep(.0,.38,P.z);
  }
  if(kind==2.) col=col*vec3(.59,.35,1.)+.33*light;
  if(kind==3.) col=vec3(.037,.03,.067)+.055*env+.28*light+.21*rim;
  if(kind==4.) {
    float x=r.x-.52*r.y;
    x-=floor(x+.5);
    col=mix(vec3(.026,.02,.052),vec3(.22,.19,.32),smoothstep(-.12,.28,r.y));
    col+=.12*band(x+.15,.048,.021)+.085*band(x+.06,.012,.012);
    col+=.24*light+.27*rim;
  }
  if(kind==5.) col=mix(col,vec3(.89,.84,.99),.56)+.24*light;
  col=mix(col,vec3(.82,.77,1.),pow(rim,5.)*.65);
  gl_FragColor=vec4(col,1.);
}`;

const canvas = document.querySelector('#bear');
const stage = canvas.parentElement;
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-3,3,2.7,-2.7,.1,30);
camera.position.z = 10;
const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true});
const head = new T.Group();
scene.add(head);
const materials = Array.from({length:6}, (_, kind) => new T.ShaderMaterial({
  uniforms:{kind:{value:kind}}, vertexShader, fragmentShader
}));
function mesh(parent, geometry, material, x,y,z) {
  const part = new T.Mesh(geometry, materials[material]);
  parent.add(part);
  part.position.set(x,y,z);
  return part;
}
const sphere = new T.SphereGeometry(1,72,48);
function oval(parent, material, x,y,z, a,b=a,c=a, geometry=sphere) {
  const part = mesh(parent,geometry,material,x,y,z);
  part.scale.set(a,b,c);
  return part;
}
function curve(points, radius, material=3) {
  const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  return mesh(head,new T.TubeGeometry(path,32,radius,12,false),material,0,0,0);
}
// Rounded rectangular frames and convex lenses with a continuous bevel.
function rounded(power) {
  const g = sphere.clone();
  const p = g.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const k=1/Math.pow(Math.abs(x)**(2/power)+Math.abs(y)**(2/power)+Math.abs(z)**(2/power),power/2);
    p.setXYZ(i,x*k*(1+y*.082),y*k,z*k);
  }
  g.computeVertexNormals();
  return g;
}
oval(head,1,0,-.17,0,1.89,1.58,1.52);
const frame=rounded(.48);
for (const side of [-1,1]) {
  const ear = oval(head,0,side*1.38,1.13,-.14,.71,.735,.46);
  ear.rotation.y=side*.29;
  oval(head,2,side*1.43,1.18,.117,.489,.51,.254).rotation.y=side*.29;
  curve([[side*1.48,.21,.97],[side*1.86,.19,.37],[side*1.88,.11,-.26]],.087);
  const glasses=new T.Group();
  head.add(glasses);
  glasses.position.set(side*.849,.123,1.355);
  glasses.rotation.y=side*.39;
  glasses.rotation.z=side*.048;
  oval(glasses,3,0,0,0,.853,.547,.164,frame);
  oval(glasses,4,0,.005,.107,.743,.44,.103,frame);
}
curve([[-.22,.23,1.58],[0,.275,1.6],[.22,.23,1.58]],.109);
oval(head,5,0,-.70,1.397,.81,.596,.421);
oval(head,3,0,-.545,1.78,.292,.195,.148);
curve([[0,-.65,1.817],[0,-.81,1.82],[0,-.84,1.811]],.029);
for(const s of [-1,1]) {
  curve([[0,-.83,1.81],[.14*s,-.938,1.787],[.29*s,-.92,1.743],[.35*s,-.857,1.744]],.031);
  oval(head,3,.35*s,-.857,1.744,.031);
}

function sparkle() {
  const geo=sphere.clone(), p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const k=1-.65*Math.pow(Math.abs(2*x*y),.71);
    p.setXYZ(i,x*k,y*k,z*.31*k);
  }
  geo.computeVertexNormals();
  return geo;
}
const star=sparkle();
const satellites=[
  oval(scene,2,2.41,1.77,1,.40,.48,.40,star),
  oval(scene,2,-2.18,-.97,1,.43,.50,.42,star),
  oval(scene,0,-2.39,.83,1,.175),
  oval(scene,2,1.96,-1.34,1,.249),
  oval(scene,0,2.44,-.92,1,.089)
];
satellites.forEach(o=>o.userData.y=o.position.y);

const motion=matchMedia('(prefers-reduced-motion: reduce)');
let visible=true, paused=motion.matches, frameId, last=0, t=0;
let mx=0,my=0,yaw=0,pitch=0,spin=0,drag=null,turn=0;
function draw() {
  head.position.y=.075*Math.sin(t*1.6);
  head.rotation.set(.052+pitch+.04*Math.sin(t),-.275+yaw+turn+.06*Math.sin(t*.83),-.159+.044*Math.cos(t*1.28),'YXZ');
  satellites.forEach((s,i)=>{
    s.position.y=s.userData.y+.082*Math.sin(t*1.4+i*2);
    s.rotation.z=(i%2?-.23:.22)+.19*Math.sin(t+i);
    s.rotation.y=.4*Math.sin(t*.7+i);
  });
  renderer.render(scene,camera);
  stage.classList.add('ready');
}
function resize() {
  const w=Math.min(1200, Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)));
  renderer.setSize(w,Math.round(w*.9),false);
  draw();
}
function animate(now) {
  const dt=Math.min(.05,(now-last)/1000);
  last=now; t+=dt;
  const k=1-Math.exp(-dt*6);
  yaw+=(mx-yaw)*k;
  pitch+=(my-pitch)*k;
  turn+=(spin-turn)*k;
  draw();
  frameId=requestAnimationFrame(animate);
}
function resume() {
  cancelAnimationFrame(frameId);
  if (!visible || document.hidden || paused) return;
  last=performance.now();
  frameId=requestAnimationFrame(animate);
}
const pause=document.querySelector('#pause');
function toggle(stop) {
  paused=stop;
  pause.setAttribute('aria-label', paused?'Включить анимацию':'Приостановить анимацию');
  pause.classList.toggle('paused',paused);
  resume();
}
motion.addEventListener('change',()=>toggle(motion.matches));
pause.onclick=()=>toggle(!paused);
document.addEventListener('visibilitychange',resume);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(stage);
new ResizeObserver(resize).observe(canvas);
window.addEventListener('pointermove',e=>{
  if(!visible || paused || e.pointerType==='touch' || drag) return;
  mx=(e.clientX/innerWidth-.5)*.84;
  my=(e.clientY/innerHeight-.43)*.49;
});
function twirl() {
  if(paused) { turn=spin+=Math.PI/4;draw();return; }
  spin+=2*Math.PI;
}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary) return;
  canvas.setPointerCapture(e.pointerId);
  drag={x:e.clientX, start:turn};
});
canvas.addEventListener('pointermove',e=>{
  if(!drag||!e.isPrimary) return;
  turn=spin=drag.start+(e.clientX-drag.x)*7/canvas.clientWidth;
  draw();
});
canvas.addEventListener('pointercancel',()=>{drag=null;spin=0});
canvas.addEventListener('pointerup',e=>{
  if(!drag||!e.isPrimary) return;
  if(Math.abs(turn-drag.start)<.06) twirl();
  else if(!paused) spin=Math.round(turn/(Math.PI*2))*Math.PI*2;
  drag=null;
});
canvas.addEventListener('click',e=>{if(!e.detail)twirl()});
canvas.addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();twirl()}
});
canvas.addEventListener('webglcontextlost',()=>{stage.classList.remove('ready');toggle(true)});
canvas.addEventListener('webglcontextrestored',()=>{resize();toggle(motion.matches)});
resize();
toggle(paused);

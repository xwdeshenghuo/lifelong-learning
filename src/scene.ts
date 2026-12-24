import * as THREE from 'three';
import { OFFICE_ITEMS, sceneWordId, type SceneItem } from './officeData';
import { type State, applyReview, newCardState, normalize } from './engine';
export interface SceneCtx{ state:State; speak:(t:string,manual?:boolean)=>void; persist:()=>Promise<void> }
const esc=(s:string)=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!));
const M=(c:number,r=0.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
function box(w:number,h:number,d:number,mat:THREE.Material,x=0,y=0,z=0){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function cyl(rt:number,rb:number,h:number,mat:THREE.Material,x=0,y=0,z=0,seg=24){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;}
function woodTexture(){const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d')!;
  g.fillStyle='#b98a5e';g.fillRect(0,0,512,512);
  for(let i=0;i<8;i++){g.fillStyle=i%2?'#c29468':'#b08155';g.fillRect(0,i*64,512,64);
    g.strokeStyle='rgba(90,60,35,.35)';g.beginPath();g.moveTo(0,i*64);g.lineTo(512,i*64);g.stroke();
    for(let j=0;j<14;j++){g.strokeStyle='rgba(120,80,45,.18)';g.beginPath();const y=i*64+Math.random()*64;g.moveTo(0,y);g.bezierCurveTo(170,y+4,340,y-4,512,y);g.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);t.colorSpace=THREE.SRGBColorSpace;return t;}
function paperTexture(lines:boolean){const c=document.createElement('canvas');c.width=256;c.height=192;const g=c.getContext('2d')!;
  g.fillStyle='#f7f9fc';g.fillRect(0,0,256,192);g.strokeStyle=lines?'#7aa7d9':'#c9d4e2';
  if(lines){g.strokeRect(14,14,228,164);g.beginPath();g.moveTo(14,96);g.lineTo(242,96);g.moveTo(128,14);g.lineTo(128,178);g.stroke();
    g.beginPath();g.arc(70,55,26,0,7);g.stroke();g.strokeRect(150,30,70,50);}
  else for(let i=0;i<9;i++){g.beginPath();g.moveTo(20,26+i*18);g.lineTo(236-Math.random()*60,26+i*18);g.stroke();}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
export function renderScene(app:HTMLElement,ctx:SceneCtx){
  app.innerHTML=`<h1 class="page">3D 办公室</h1><p class="sub">物品位置固定，靠空间位置记词。拖动旋转、滚轮/双指缩放。结果自动进 FSRS 复习。</p>
  <div class="modes">${[['explore','探索'],['find','找物品'],['listen','听音找物'],['recall','回忆名称']].map(([v,n],i)=>`<button class="mode${i===0?' on':''}" data-mode="${v}">${n}</button>`).join('')}</div>
  <div id="stage" class="stage"></div><section class="card" id="panel"><p class="note">点任意物品，看印尼语、中文、例句并听发音。</p></section>`;
  const stage=document.getElementById('stage')!; const panel=document.getElementById('panel')!;
  let renderer:THREE.WebGLRenderer;
  try{ renderer=new THREE.WebGLRenderer({antialias:true}); }catch{ fallback(); return; }
  if(!renderer.getContext()){ fallback(); return; }
  function fallback(){ stage.innerHTML=`<div class="fallback">${OFFICE_ITEMS.map(i=>`<button class="opt" data-k="${i.key}"><b>${esc(i.idn)}</b><br><span class="note">${esc(i.zh)}</span></button>`).join('')}</div>`;
    stage.querySelectorAll('[data-k]').forEach(b=>{(b as HTMLElement).onclick=()=>showInfo(OFFICE_ITEMS.find(i=>i.key===(b as HTMLElement).dataset.k)!);}); }
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  stage.appendChild(renderer.domElement);
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0xdfe9f2);
  const camera=new THREE.PerspectiveCamera(46,1,0.1,100);
  scene.add(new THREE.HemisphereLight(0xffffff,0x8a97a5,0.95));
  const sun=new THREE.DirectionalLight(0xfff2dd,2.2); sun.position.set(6,8,4); sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-9;sun.shadow.camera.right=9;sun.shadow.camera.top=9;sun.shadow.camera.bottom=-9;
  scene.add(sun);
  const fill=new THREE.PointLight(0xffffff,12,20); fill.position.set(0,3.6,2); scene.add(fill);
  // 房间
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(13,10),new THREE.MeshStandardMaterial({map:woodTexture(),roughness:.8}));
  floor.rotation.x=-Math.PI/2; floor.receiveShadow=true; scene.add(floor);
  const wallM=M(0xeef1f4,.95), accentM=M(0xd7e3ee,.95);
  const back=box(13,4.4,.2,wallM,0,2.2,-5); scene.add(back);
  const left=box(.2,4.4,10,accentM,-6.5,2.2,0); scene.add(left);
  const rug=cyl(2.1,2.1,.03,M(0x9db8cc,.95),.4,.02,1.6,40); scene.add(rug);
  const pickables:THREE.Object3D[]=[];
  function item(key:string,g:THREE.Group){ g.userData.key=key; g.traverse(o=>{o.userData.key=key; if((o as THREE.Mesh).isMesh)pickables.push(o);}); scene.add(g); return g; }
  const white=M(0xf7f8fa,.6), dark=M(0x2b3138,.55), metal=M(0xb9c2cc,.35,.7), wood=M(0x9a6b45,.7), woodL=M(0xc79a6b,.7), blue=M(0x2f6fb2,.6), green=M(0x3d8b5f,.8);
  // 办公桌+电脑套装
  const desk=new THREE.Group(); desk.position.set(-2.4,0,.6);
  desk.add(box(3.2,.12,1.5,woodL,0,1.05,0)); [[-1.45,-.6],[1.45,-.6],[-1.45,.6],[1.45,.6]].forEach(([x,z])=>desk.add(box(.1,1.05,.1,dark,x,.52,z)));
  desk.add(box(1.1,.75,.06,dark,-.4,1.62,-.35)); const scr=box(1.0,.65,.02,new THREE.MeshStandardMaterial({color:0x9fd0f5,emissive:0x3a7ca8,emissiveIntensity:.55,roughness:.3}),-.4,1.62,-.31); desk.add(scr);
  desk.add(box(.12,.5,.12,dark,-.4,1.25,-.35)); item('meja',desk);
  const layar=new THREE.Group(); layar.position.set(-2.8,0,.25); layar.add(box(1.12,.77,.04,new THREE.MeshStandardMaterial({color:0x222,transparent:true,opacity:0}))); layar.children[0].position.y=1.62; item('layar',layar);
  const kb=new THREE.Group(); kb.position.set(-2.8,1.13,1.05); kb.add(box(1.05,.05,.38,dark)); for(let r=0;r<3;r++)for(let c=0;c<10;c++)kb.add(box(.08,.02,.08,white,-.45+c*.1,.04,-.11+r*.11)); item('keyboard',kb);
  const ms=new THREE.Group(); ms.position.set(-1.95,1.15,1.05); const msb=new THREE.Mesh(new THREE.SphereGeometry(.11,20,14),dark); msb.scale.set(1,.55,1.5); msb.castShadow=true; ms.add(msb); item('mouse',ms);
  const pc=new THREE.Group(); pc.position.set(-4.15,.45,.6); pc.add(box(.5,.9,1.1,dark)); pc.add(box(.52,.08,.9,blue,0,.2,0)); item('komputer',pc);
  const chair=new THREE.Group(); chair.position.set(-2.6,0,2.1); chair.rotation.y=Math.PI;
  chair.add(box(.85,.1,.8,M(0x3c4652,.8),0,.72,0)); chair.add(box(.85,1.05,.1,M(0x3c4652,.8),0,1.35,-.38));
  chair.add(cyl(.05,.05,.65,metal,0,.38,0)); for(let i=0;i<5;i++){const a=i/5*Math.PI*2;chair.add(box(.5,.05,.08,metal,Math.cos(a)*.25,.06,Math.sin(a)*.25));} item('kursi',chair);
  const lamp=new THREE.Group(); lamp.position.set(-3.85,1.11,.15);
  lamp.add(cyl(.16,.19,.05,dark,0,.03,0)); const arm=cyl(.03,.03,.85,dark,.12,.45,0); arm.rotation.z=-.35; lamp.add(arm);
  const shade=cyl(.1,.2,.28,M(0xf2c14e,.5),.3,.88,0); shade.rotation.z=.5; lamp.add(shade);
  const bulb=new THREE.PointLight(0xffd98a,4,4); bulb.position.set(.35,.8,.1); lamp.add(bulb); item('lampu',lamp);
  const docs=new THREE.Group(); docs.position.set(-1.55,1.12,.35); docs.rotation.y=.25;
  for(let i=0;i<4;i++)docs.add(box(.62,.015,.85,white,0,i*.018,0));
  const top=new THREE.Mesh(new THREE.PlaneGeometry(.6,.83),new THREE.MeshStandardMaterial({map:paperTexture(false),roughness:.9}));
  top.rotation.x=-Math.PI/2; top.position.y=.075; docs.add(top); item('dokumen',docs);
  const pen=new THREE.Group(); pen.position.set(-1.45,1.14,.95); pen.rotation.z=Math.PI/2; pen.rotation.y=.6;
  pen.add(cyl(.025,.025,.5,blue)); pen.add(cyl(.001,.025,.1,metal,0,.3,0)); item('pulpen',pen);
  const phone=new THREE.Group(); phone.position.set(-3.3,1.13,1.15); phone.rotation.y=-.4;
  phone.add(box(.24,.03,.48,dark)); phone.add(box(.21,.012,.44,new THREE.MeshStandardMaterial({color:0xbfe0f7,emissive:0x4a90c2,emissiveIntensity:.4}),0,.02,0)); item('telepon',phone);
  const helm=new THREE.Group(); helm.position.set(-1.15,1.11,.05);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(.3,28,16,0,Math.PI*2,0,Math.PI/2),M(0xf5b921,.45)); dome.castShadow=true; helm.add(dome);
  helm.add(cyl(.36,.36,.045,M(0xf5b921,.45),0,.01,0,32)); helm.add(box(.12,.09,.5,M(0xe8a90c,.45),0,.27,0)); item('helm',helm);
  const bag=new THREE.Group(); bag.position.set(-3.6,.32,1.7); bag.add(box(.55,.65,.3,M(0x44586e,.85))); bag.add(box(.4,.3,.06,M(0x36485c,.85),0,-.05,.18)); item('tas',bag);
  // 打印机+文件柜
  const pr=new THREE.Group(); pr.position.set(1.2,.62,-3.6); pr.add(box(1.15,.62,.95,white)); pr.add(box(.95,.08,.7,dark,0,.35,0));
  const pp=new THREE.Mesh(new THREE.PlaneGeometry(.6,.8),new THREE.MeshStandardMaterial({map:paperTexture(false),side:THREE.DoubleSide}));
  pp.rotation.x=-.5; pp.position.set(0,.55,.25); pr.add(pp); pr.add(box(1.3,.62,1.1,woodL,0,-.62,0)); item('printer',pr);
  const cab=new THREE.Group(); cab.position.set(-.6,1.05,-4.55); cab.add(box(1.5,2.1,.7,M(0x8fa3b5,.5,.4)));
  for(let i=0;i<4;i++){cab.add(box(1.3,.42,.04,M(0xa9bccb,.5,.4),0,-.75+i*.5,.37)); cab.add(box(.4,.05,.05,dark,0,-.75+i*.5,.41));} item('lemari',cab);
  // 图纸桌
  const bt=new THREE.Group(); bt.position.set(3.1,0,-1.4); bt.rotation.y=-.35;
  bt.add(box(2.6,.1,1.6,white,0,1.15,0)); [[-1.15,-.65],[1.15,-.65],[-1.15,.65],[1.15,.65]].forEach(([x,z])=>bt.add(box(.09,1.15,.09,metal,x,.57,z)));
  const bp=new THREE.Mesh(new THREE.PlaneGeometry(2.2,1.3),new THREE.MeshStandardMaterial({map:paperTexture(true),roughness:.9}));
  bp.rotation.x=-Math.PI/2; bp.position.y=1.215; (bp.material as THREE.MeshStandardMaterial).color.set(0xdcecfb); bt.add(bp); item('gambar',bt);
  // 会议桌
  const mt=new THREE.Group(); mt.position.set(2.6,0,2.3);
  mt.add(box(3.0,.12,1.5,wood,0,1.02,0)); [[-1.35,-.6],[1.35,-.6],[-1.35,.6],[1.35,.6]].forEach(([x,z])=>mt.add(box(.1,1,.1,dark,x,.5,z)));
  for(let i=-1;i<=1;i++){const ch=new THREE.Group();ch.position.set(i*1.05,0,1.25);ch.rotation.y=Math.PI;
    ch.add(box(.7,.09,.65,M(0x5a6b7a,.8),0,.68,0));ch.add(box(.7,.85,.09,M(0x5a6b7a,.8),0,1.2,-.3));mt.add(ch);} item('rapat',mt);
  // 墙面：窗/空调/挂钟/白板/门
  const win=new THREE.Group(); win.position.set(3.4,2.5,-4.85);
  win.add(box(3.2,2.1,.1,white));
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(2.95,1.85),new THREE.MeshStandardMaterial({color:0xbfe2f7,emissive:0x8fc7e8,emissiveIntensity:.7,roughness:.15}));
  glass.position.z=.06; win.add(glass); win.add(box(.07,1.85,.05,white,0,0,.08)); win.add(box(2.95,.07,.05,white,0,0,.08));
  win.add(box(1.1,.5,.02,M(0xffffff,.9),-.8,.45,.07)); item('jendela',win);
  const ac=new THREE.Group(); ac.position.set(3.4,3.85,-4.7); ac.add(box(1.9,.42,.35,white)); ac.add(box(1.7,.07,.05,dark,0,-.1,.19)); item('ac',ac);
  const clock=new THREE.Group(); clock.position.set(-.6,3.5,-4.85);
  clock.add(cyl(.42,.42,.07,dark,0,0,0,36)); clock.children[0].rotation.x=Math.PI/2;
  const face=cyl(.37,.37,.03,white,0,0,.04,36); face.rotation.x=Math.PI/2; clock.add(face);
  const h1=box(.045,.22,.02,dark,0,.08,.07); clock.add(h1); const h2=box(.035,.3,.02,blue,.1,.02,.07); h2.rotation.z=-1.2; clock.add(h2); item('jamdinding',clock);
  const wb=new THREE.Group(); wb.position.set(-3.6,2.3,-4.85); wb.add(box(3.0,1.8,.08,metal));
  const wbp=new THREE.Mesh(new THREE.PlaneGeometry(2.85,1.65),new THREE.MeshStandardMaterial({map:paperTexture(true),roughness:.6}));
  wbp.position.z=.05; wb.add(wbp); item('papan',wb);
  const door=new THREE.Group(); door.position.set(-5.6,1.45,-4.85); door.add(box(1.25,2.9,.12,M(0x7d5a3c,.7)));
  door.add(box(1.0,1.1,.04,M(0x8d6845,.7),0,.6,.07)); const knob=new THREE.Mesh(new THREE.SphereGeometry(.06,16,12),metal); knob.position.set(.45,0,.12); door.add(knob); item('pintu',door);
  // 书架/绿植/饮水机/垃圾桶
  const shelf=new THREE.Group(); shelf.position.set(-6.05,1.35,-1.6); shelf.rotation.y=Math.PI/2;
  shelf.add(box(2.2,2.7,.45,wood)); const cols=[0xc25e4e,0x2f6fb2,0x3d8b5f,0xf2c14e,0x7a5fa8];
  for(let s=0;s<3;s++){shelf.add(box(2.0,.06,.4,woodL,0,-.75+s*.8,.05));
    for(let i=0;i<8;i++)shelf.add(box(.16,.52,.3,M(cols[(s*8+i)%5],.8),-.85+i*.22,-.45+s*.8,.08));} item('rak',shelf);
  const plant=new THREE.Group(); plant.position.set(5.6,0,-4.1);
  plant.add(cyl(.34,.26,.6,M(0xb56545,.85),0,.3,0,20)); plant.add(cyl(.05,.07,.8,M(0x5a4632,.9),0,.95,0));
  for(let i=0;i<9;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.34,14,10),green);
    const a=i/9*Math.PI*2; leaf.position.set(Math.cos(a)*.42,1.55+Math.sin(i*2.3)*.22,Math.sin(a)*.42); leaf.scale.set(1,.55,1); leaf.castShadow=true; plant.add(leaf);} item('tanaman',plant);
  const disp=new THREE.Group(); disp.position.set(5.7,.75,-2.2); disp.add(box(.62,1.5,.62,white));
  const bottle=cyl(.24,.24,.55,new THREE.MeshStandardMaterial({color:0x9fd0f5,transparent:true,opacity:.75,roughness:.2}),0,1.05,0,20); disp.add(bottle);
  disp.add(box(.1,.08,.06,M(0xc23b2e,.6),-.13,.45,.33)); disp.add(box(.1,.08,.06,blue,.13,.45,.33)); item('dispenser',disp);
  const bin=new THREE.Group(); bin.position.set(-.7,.32,2.2); bin.add(cyl(.3,.24,.64,M(0x6b7a88,.6,.3),0,0,0,20));
  const crumple=new THREE.Mesh(new THREE.SphereGeometry(.13,10,8),white); crumple.position.set(.45,-.2,.2); bin.add(crumple); item('sampah',bin);
  // 吊灯与踢脚线
  for(const x of [-2.5,2.5]){const pend=new THREE.Group();pend.position.set(x,4.35,-.5);
    pend.add(cyl(.02,.02,.7,dark,0,-.35,0));pend.add(cyl(.12,.3,.32,M(0x33404d,.5),0,-.85,0,28));
    const pl=new THREE.PointLight(0xffe6bb,6,9);pl.position.y=-1.05;pend.add(pl);scene.add(pend);}
  scene.add(box(13,.18,.06,M(0xd8dee5,.9),0,.09,-4.87));
  // 窗外建筑剪影
  for(let i=0;i<5;i++)scene.add(box(.7,1.2+i%3*.5,.05,M(0xa9c6de,.9),2.2+i*.62,1.9,-4.93));
  // 相机轨道
  let yaw=0,pitch=.38,dist=10.8;
  function cam(){camera.position.set(Math.sin(yaw)*dist*Math.cos(pitch),Math.sin(pitch)*dist,Math.cos(yaw)*dist*Math.cos(pitch));
    camera.lookAt(0,1.1,-.6);}
  function resize(){const w=stage.clientWidth,h=Math.max(340,Math.min(560,stage.clientWidth*.72));
    renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix();}
  resize(); addEventListener('resize',resize); cam();
  let frames=0,t0=performance.now();
  (function loop(){ if(!stage.isConnected){renderer.dispose();return;} requestAnimationFrame(loop);
    renderer.render(scene,camera); frames++;
    if(frames===90){const fps=90000/(performance.now()-t0); if(fps<28)renderer.setPixelRatio(1);} })();
  // 交互
  let mode='explore'; let quiz:SceneItem[]=[]; let qi=0; let score=0; 
  const ray=new THREE.Raycaster(); const ptr=new THREE.Vector2();
  let downAt=0,downX=0,downY=0,dragging=false;
  const el=renderer.domElement; el.style.touchAction='none';
  el.addEventListener('pointerdown',e=>{downAt=Date.now();downX=e.clientX;downY=e.clientY;dragging=true;el.setPointerCapture(e.pointerId);});
  el.addEventListener('pointermove',e=>{ if(!dragging)return; const dx=e.clientX-downX,dy=e.clientY-downY;
    if(Math.abs(dx)+Math.abs(dy)>4){yaw=THREE.MathUtils.clamp(yaw-dx*.004,-.85,.85);pitch=THREE.MathUtils.clamp(pitch+dy*.003,.18,.85);downX=e.clientX;downY=e.clientY;cam();} });
  el.addEventListener('pointerup',e=>{dragging=false; if(Date.now()-downAt<350&&Math.hypot(e.clientX-downX,e.clientY-downY)<8)pick(e);});
  el.addEventListener('wheel',e=>{e.preventDefault();dist=THREE.MathUtils.clamp(dist+e.deltaY*.01,7.5,15);cam();},{passive:false});
  function pick(e:PointerEvent){const r=el.getBoundingClientRect();
    ptr.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
    ray.setFromCamera(ptr,camera); const hit=ray.intersectObjects(pickables,false)[0];
    if(!hit)return; const it=OFFICE_ITEMS.find(i=>i.key===hit.object.userData.key)!; onPick(it,hit.object);}
  function flash(obj:THREE.Object3D,ok:boolean){const mesh=obj as THREE.Mesh; const mat=(mesh.material as THREE.MeshStandardMaterial);
    if(!mat||!('emissive' in mat))return; const old=mat.emissive.getHex();
    mat.emissive.setHex(ok?0x1d7a3a:0xa11d1d); setTimeout(()=>mat.emissive.setHex(old),650);}
  async function record(it:SceneItem,ok:boolean){const id=sceneWordId(it.key);
    const cs=ctx.state.cards[id]||await newCardState();
    ctx.state.cards[id]=await applyReview(cs,ok?3:1,'image',ok,false); await ctx.persist();}
  function showInfo(it:SceneItem){panel.innerHTML=`<h2 class="mid">${esc(it.idn)} <button class="spk" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg></button></h2>
    <p class="sub">${esc(it.zh)} · 固定位置：3D办公室</p><p class="example">${esc(it.example)}<br><span class="note">${esc(it.exampleZh)}</span></p>`;
    document.getElementById('sp')!.onclick=()=>ctx.speak(it.idn,true); ctx.speak(it.idn);}
  function promptQuiz(){const it=quiz[qi];
    if(!it){panel.innerHTML=`<h2 class="mid">本轮 ${score}/${quiz.length}</h2><p class="sub">答错的已自动强化复习，答对的按 FSRS 推后。</p>
      <button class="primary" id="again">再来一轮</button>`;document.getElementById('again')!.onclick=startQuiz;return;}
    if(mode==='find')panel.innerHTML=`<p class="sub">第 ${qi+1}/${quiz.length} 题 · 找到这个物品：</p><h2 class="mid">${esc(it.idn)}</h2><p class="note">提示：${esc(it.zh)}（掌握后可关提示，用听音模式）</p>`;
    else{panel.innerHTML=`<p class="sub">第 ${qi+1}/${quiz.length} 题 · 听发音，点出物品</p><button class="primary" id="sp"><svg class="spkicon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg> 再听一次</button>`;
      document.getElementById('sp')!.onclick=()=>ctx.speak(it.idn,true); ctx.speak(it.idn);}}
  function startQuiz(){quiz=[...OFFICE_ITEMS].sort(()=>Math.random()-.5).slice(0,5);qi=0;score=0;promptQuiz();}
  function onPick(it:SceneItem,obj:THREE.Object3D){
    if(mode==='explore'){showInfo(it);return;}
    if(mode==='recall'){
      panel.innerHTML=`<p class="sub">你点了「${esc(it.zh)}」，它的印尼语是？</p>
      <input id="ans" autocomplete="off" autocapitalize="none" placeholder="输入印尼语"><button class="primary" id="check">检查</button><div id="fb"></div>`;
      const input=document.getElementById('ans') as HTMLInputElement; input.focus();
      document.getElementById('check')!.onclick=async()=>{const ok=normalize(input.value)===normalize(it.idn);
        await record(it,ok); flash(obj,ok);
        document.getElementById('fb')!.innerHTML=`<p class="${ok?'right':'wrong'}">${ok?'✓ 记住了':'✗ 是 '+esc(it.idn)}</p><p class="note">再点下一个物品继续回忆。</p>`;
        ctx.speak(it.idn);};
      return;}
    const target=quiz[qi]; if(!target)return; const ok=it.key===target.key; flash(obj,ok);
    void record(target,ok); if(ok)score++; qi++;
    panel.innerHTML=`<p class="${ok?'right':'wrong'}">${ok?'✓ 对了':'✗ 是 '+esc(target.idn)+'（'+esc(target.zh)+'）'}</p>`;
    ctx.speak(target.idn); setTimeout(promptQuiz,900);
  }
  app.querySelectorAll('[data-mode]').forEach(b=>{const el2=b as HTMLElement; el2.onclick=()=>{
    app.querySelectorAll('.mode').forEach(x=>x.classList.remove('on')); el2.classList.add('on');
    mode=el2.dataset.mode!;
    if(mode==='explore')panel.innerHTML='<p class="note">点任意物品，看印尼语、中文、例句并听发音。</p>';
    else if(mode==='recall')panel.innerHTML='<p class="note">隐藏名称：点一个物品，输入它的印尼语。想不起来就是没记住，系统会自动强化。</p>';
    else startQuiz();};});
}

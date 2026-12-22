// 3D-modell av skulen med ekte omriss, terreng og fjell. Blir opna frå src/pages/om-skulen.astro.
// Bygg, vegar og vatn: OpenStreetMap via Overture Maps. Høgder: Mapzen Terrain Tiles/Kartverket. Fjell: satellittbilete frå Copernicus Sentinel-2. Detaljar på skulebygga er modellerte etter bilete.
import * as T from './three.module.min.js';
import {OrbitControls} from './OrbitControls.js';
import himmel from './himmel.js';
const fil=f=>new URL(f,import.meta.url).href;
const CSS=`
:host{position:fixed;inset:0;z-index:10;background:#a9d3ea;color:#10241f;font:16px/1.5 "Schibsted Grotesk Variable","Schibsted Grotesk",system-ui,sans-serif}
*{box-sizing:border-box}
#v{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}#v:active{cursor:grabbing}
.topp{position:fixed;left:24px;top:20px;pointer-events:none;max-width:60vw}
#ov{margin:0;font-size:clamp(21px,2vw,28px);line-height:1.05;font-weight:800}
.topp p{margin:6px 0 0;font-weight:600}
.topp{color:#0d2620;background:#fff;border-radius:12px;padding:9px 15px 10px}.topp,.val,.stad,#kort{z-index:2}
button{font:inherit;font-weight:600;color:#10241f;background:#fff;border:0;border-radius:8px;min-height:44px;padding:8px 16px;cursor:pointer}
button:focus-visible{outline:3px solid #ffd43b;outline-offset:2px;box-shadow:0 0 0 2px #10241f}
button[aria-pressed=true]{background:#ffd43b}
.val{position:fixed;right:24px;top:20px;display:flex;gap:8px}
.stad{position:fixed;left:24px;bottom:22px;display:flex;flex-wrap:wrap;gap:8px;max-width:calc(100% - 420px)}
#kort{position:fixed;right:24px;bottom:22px;width:350px;background:#fff;border-radius:12px;overflow:hidden}
#kort img{width:100%;height:190px;object-fit:cover;display:block}#kort div{padding:16px 18px 18px}
#kort h2{margin:0 44px 6px 0;font-size:22px;line-height:1.15;font-weight:800}#kort p{margin:0 0 8px}#kort .m{color:#8a2f12;font-weight:600;margin:0}
#lukk{position:absolute;right:8px;top:8px;width:44px;padding:0;font-size:22px}
.pin{position:fixed;left:0;top:0;min-height:36px;padding:5px 13px;font-size:14px;background:#153e35;color:#fff;border-radius:18px;will-change:transform;white-space:nowrap}
.pin[aria-pressed=true]{background:#ffd43b;color:#10241f}
.kj{position:fixed;right:0;bottom:0;margin:0;background:#ffffffd0;padding:1px 8px;font-size:12px;color:#33443f;z-index:1}@media(max-width:640px){.kj{bottom:auto;top:0;font-size:10px}}[hidden]{display:none!important}
#feil{position:fixed;inset:0;display:grid;place-items:center;padding:30px;text-align:center;background:#e9f1ee}#feil img{max-width:100%;border-radius:12px}
@media(max-width:760px){.topp{left:16px;top:70px;max-width:92vw;padding:9px 14px 10px}.val{left:16px;right:16px;top:14px}.val button{flex:1}.stad{left:0;right:0;bottom:0;max-width:none;flex-wrap:nowrap;overflow-x:auto;padding:12px 16px 16px}.stad button{flex:none}#kort{left:16px;right:16px;width:auto;bottom:80px}#kort img{height:120px}.pin{font-size:13px;padding:4px 10px}}
`,HTML=`<canvas id="v" aria-label="3D-modell av skulen. Dra for å snu, rull for å zoome. Vel stad med knappane."></canvas>
<div class="topp"><h2 id="ov">Møre folkehøgskule</h2><p id="hint">Dra for å snu. Klikk på eit bygg.</p></div>
<div class="val"><button id="vinter" aria-pressed="false">Vinter</button><button id="kveld" aria-pressed="false">Kveld</button><button id="ut">Lukk</button></div>
<div class="stad" id="stad"></div>
<section id="kort" hidden aria-live="polite"><button id="lukk" aria-label="Lukk">×</button><img id="ki" alt=""><div><h2 id="kt"></h2><p id="kp"></p><p id="km" class="m"></p></div></section>
<p class="kj">© OpenStreetMap, Overture Maps, Mapzen, Kartverket, Copernicus Sentinel</p><div id="feil" hidden><div><img src="${fil('skulebygget.webp')}" alt="Det raude hovudbygget på skulen"><p>Nettlesaren kan ikkje vise 3D. Her er skulen på bilete.</p></div></div>
`;
// lukk går tilbake til nettsida
export default async function(vert,{lukk}){
const rot=vert.attachShadow({mode:'open'});rot.innerHTML=`<style>${CSS}</style>${HTML}`;
const $=i=>rot.getElementById(i),ro=matchMedia('(prefers-reduced-motion: reduce)').matches,smal=Math.min(innerWidth,innerHeight)<600;
let R;try{R=new T.WebGLRenderer({canvas:$('v'),antialias:true,powerPreference:'high-performance'})}catch{$('feil').hidden=false;throw new Error('Ingen WebGL')}
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(36,1,1.5,16000);sc.fog=new T.Fog(0xbdd3e2,500,9500);
let fr=7;const rnd=()=>(fr=(fr*16807)%2147483647)/2147483647,E=Math.PI/2;
// L er skulen sitt eige koordinatsystem: x langs hovudfasaden, z ut mot plenen. Verda har x mot aust og z mot sør.
const L=new T.Group();L.rotation.y=-29*Math.PI/180;sc.add(L);L.updateMatrixWorld();
const lv=(x,y,z)=>L.localToWorld(new T.Vector3(x,y,z));
const sol=new T.DirectionalLight(0xffe9cc,3.4),solP=lv(-75,72,62);sol.castShadow=true;sol.position.copy(solP).add(lv(26,0,2));sol.target.position.copy(lv(26,0,2));sc.add(sol,sol.target);
sol.shadow.mapSize.setScalar(smal?2048:4096);sol.shadow.bias=-.0003;sol.shadow.normalBias=.12;sol.shadow.radius=3;Object.assign(sol.shadow.camera,{left:-82,right:82,top:62,bottom:-62,near:10,far:260});
const him=new T.HemisphereLight(0xf1ece2,0x7b7560,.55);sc.add(him);
// Himmel med skyer. Same himmel gir òg speglinga i vindauga.
const HU={kv:{value:0},sno:{value:0},sol:{value:solP.clone().normalize()}},dome=himmel(T,HU);sc.add(dome);
const pm=new T.PMREMGenerator(R),mil=()=>{const s=new T.Scene(),o=dome.clone();o.scale.setScalar(50);s.add(o);const m=new T.Mesh(new T.CircleGeometry(49,24),new T.MeshBasicMaterial({color:kveld?0x0c0f12:0x6c7462}));m.rotation.x=-E;m.position.y=-2;s.add(m);const t=pm.fromScene(s,0,.1,100);sc.environment?.dispose();sc.environment=t.texture};
// Snø: alt grønt blir kvitt, vegar blir berre litt lysare
const SU={value:0};
const snofar=(m,k='smoothstep(-.005,.05,c.g-max(c.r,c.b))',l='.3')=>{m.onBeforeCompile=s=>{s.uniforms.uS=SU;s.fragmentShader='uniform float uS;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec3 c=diffuseColor.rgb;diffuseColor.rgb=mix(c,vec3(.86,.89,.94)*(.82+.5*min(dot(c,vec3(.6)),.36)),uS*max(${k},${l}));}`)};return m};
const teikn=(w,h,f,rx,ry)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rx){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry)}return t};
const mat=(c,o)=>new T.MeshStandardMaterial({color:c,roughness:.85,envMapIntensity:.55,...o});
const korn=(b,s)=>(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);for(let i=0;i<w*h/7;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*s})`;g.fillRect(rnd()*w,rnd()*h,1.6,1.6)}};
const bordT=teikn(64,256,(g,w,h)=>{for(let y=0;y<h;y+=16){const v=236+rnd()*19|0;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(0,y,w,16);g.fillStyle='rgba(60,20,20,.42)';g.fillRect(0,y+13,w,3);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(0,y,w,1)}},1,1);
const skifer=teikn(256,256,(g,w,h)=>{for(let y=0,r=0;y<h;y+=16,r++)for(let x=-16;x<w;x+=16){const v=116+rnd()*54|0;g.fillStyle=`rgb(${v-3},${v+4},${v+5})`;g.fillRect(x+(r%2)*8,y,15,15);g.fillStyle='rgba(20,28,30,.5)';g.fillRect(x+(r%2)*8,y+14,16,2)}},1,1);
const M={raud:mat(0xa11d1a),raudP:mat(0xa8201b,{map:bordT}),mur:mat(0xe9e6de,{map:teikn(256,256,korn('#fbfaf7',.05),1,1)}),kvit:mat(0xf3f1ec),brun:mat(0x7f6358),mork:mat(0x6d1917),skifer:mat(0xb9c1c2,{map:skifer,roughness:.62,side:T.DoubleSide}),flat:mat(0x57554f,{map:teikn(256,256,korn('#d6d6da',.16),6,6)}),metall:mat(0xb9bec2,{metalness:.7,roughness:.35}),stein:mat(0x96928a,{map:teikn(256,128,(g,w,h)=>{korn('#cfcbc4',.12)(g,w,h);g.strokeStyle='rgba(50,48,45,.5)';for(let y=0,r=0;y<h;y+=32,r++)for(let x=-20;x<w;x+=52)g.strokeRect(x+(r%2)*26,y,52,32)},1,1)}),glas:mat(0x34454f,{roughness:.08,metalness:.55,envMapIntensity:1.5,emissive:0xffb45c,emissiveIntensity:0}),hekk:mat(0x2f4a20,{flatShading:true})};
const takS=[M.skifer,M.flat];const takF=takS.map(m=>m.color.clone());
const legg=(ge,m,x,y,z,p=L)=>{const o=new T.Mesh(ge,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o};
// Boks med UV i meter, så bord og mur får rett storleik
const boks=(m,x0,x1,y0,y1,z0,z1,p,sk=1.6)=>{const ge=new T.BoxGeometry(x1-x0,y1-y0,z1-z0),u=ge.attributes.uv,n=ge.attributes.normal;for(let i=0;i<u.count;i++){const a=Math.abs(n.getX(i))>.5?z1-z0:x1-x0,b=Math.abs(n.getY(i))>.5?z1-z0:y1-y0;u.setXY(i,u.getX(i)*a/sk,u.getY(i)*b/sk)}return legg(ge,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p)};
// Vindauge: karm som stikk ut, og glas med sprosser
const rute=(n,m)=>g=>{g.fillStyle='#f4f2ec';g.fillRect(0,0,128,160);const w=112/n,h=144/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const q=g.createLinearGradient(0,8+j*h,0,8+j*h+h);q.addColorStop(0,'#5e7786');q.addColorStop(1,'#25343d');g.fillStyle=q;g.fillRect(8+i*w+2,8+j*h+2,w-4,h-4)}};
const maske=(n,m,f)=>g=>{g.fillStyle=f[0];g.fillRect(0,0,128,160);const w=112/n,h=144/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++){g.fillStyle=f[1];g.fillRect(8+i*w+2,8+j*h+2,w-4,h-4)}};
const VT=[[3,4],[4,3],[2,1],[1,1]],vm=VT.flatMap(([a,b])=>[1,0].map(l=>{const r=teikn(128,160,maske(a,b,['#00d000','#001800']));r.colorSpace=T.NoColorSpace;return new T.MeshStandardMaterial({map:teikn(128,160,rute(a,b)),roughnessMap:r,roughness:1,metalness:.25,envMapIntensity:1.6,emissiveMap:teikn(128,160,maske(a,b,['#000','#ffc06a'])),emissive:0xffffff,emissiveIntensity:0,userData:{l}})})),vl=vm.map(()=>[]),karm=[],H=new T.Object3D();
const vin=(x,y,z,w,h,ret=0,typ=0,p=L,kar=true)=>{const sett=(d,sx,sy,sz)=>{H.position.set(x+Math.sin(ret)*d,y,z+Math.cos(ret)*d);H.rotation.set(0,ret,0);H.scale.set(sx,sy,sz);H.updateMatrix();return p===sc?H.matrix.clone():p.matrixWorld.clone().multiply(H.matrix)};vl[typ*2+(rnd()<.6?0:1)].push(sett(kar?.09:.03,w,h,1));if(kar)karm.push(sett(.02,w+.26,h+.26,.12))};
const geo=(v,ix,uv)=>{const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(ix.flatMap(i=>v[i]),3));if(uv)ge.setAttribute('uv',new T.Float32BufferAttribute(ix.flatMap(i=>uv(v[i])),2));ge.computeVertexNormals();return ge};
// Tak: kvar flate får UV langs møne og fall
const takflate=(pts,ix,p=L,m=M.skifer)=>{for(const f of ix){const v=f.map(i=>pts[i]),a=new T.Vector3(...v[0]),b=new T.Vector3(...v[1]).sub(a).normalize(),n=b.clone().cross(new T.Vector3(...v[2]).sub(a)).normalize(),c=n.clone().cross(b),q=new T.Vector3();const tri=[];for(let i=1;i<v.length-1;i++)tri.push(0,i,i+1);legg(geo(v,tri,w=>{q.set(...w).sub(a);return[q.dot(b)/3.2,q.dot(c)/3.2]}),m,0,0,0,p)}};
const flat=(x0,x1,z0,z1,y,k=.5)=>{boks(M.raud,x0-k,x1+k,y,y+.75,z0-k,z1+k);boks(M.kvit,x0-k-.03,x1+k+.03,y+.72,y+.8,z0-k-.03,z1+k+.03);legg(new T.PlaneGeometry(x1-x0+2*k-.5,z1-z0+2*k-.5),M.flat,(x0+x1)/2,y+.815,(z0+z1)/2).rotation.x=-E};

// ---- Hovudbygget: tre ledd, kvit murt sokkel og raud panel
const ledd=[[6.9,16.4,.5],[16.4,24,-1.1],[24,34,.3]];
for(const [a,b,f]of ledd){boks(M.mur,a,b,-1,3.5,-12.6,f+.08);boks(M.raudP,a,b,3.5,10.7,-12.6,f);boks(M.kvit,a-.04,b+.04,3.42,3.6,-12.64,f+.14)}
boks(M.mur,7,20.5,-1,3.5,-16.8,-12);boks(M.raudP,7,20.5,3.5,10.7,-16.8,-12);
boks(M.kvit,6.2,34.7,10.55,10.8,-13.3,1.1);boks(M.kvit,6.4,21.1,10.55,10.8,-17.4,-12);
{const x0=6,x1=34.9,z0=-13.5,z1=1.3,y=10.8,h=4.6,zm=(z0+z1)/2,i=6.6;takflate([[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],[x0+i,y+h,zm],[x1-i,y+h,zm]],[[0,1,5,4],[1,2,5],[2,3,4,5],[3,0,4]]);
takflate([[21.2,y,-17.5],[6.2,y,-17.5],[10.5,y+3,-14.6],[18.6,y+3,-14.6],[18.6,y+3,-8.4],[10.5,y+3,-8.4],[21.2,y,-12],[6.2,y,-12]],[[0,1,2,3],[2,5,4,3],[6,0,3,4],[1,7,5,2]]);
// Arken med låg gavl over høgre ledd
takflate([[23.6,9.75,1],[29,11.3,1],[29,11.3,-5],[23.6,9.75,-5],[34.4,9.75,1],[34.4,9.75,-5]],[[0,1,2,3],[1,4,5,2]].map(f=>f));
legg(geo([[24,9.7,.34],[34,9.7,.34],[29,11.15,.34]],[0,1,2],v=>[v[0]/1.6,v[1]/1.6]),M.raudP,0,0,0);
for(const s of[-1,1]){const o=boks(M.kvit,-2.85,2.85,-.16,.16,-.12,.12);o.position.set(29+s*2.72,10.5,1.02);o.rotation.z=-s*.279}}
for(const x of[15.2,21.6]){boks(M.mur,x-.6,x+.6,14,17,-6.8,-5.6);boks(M.flat,x-.75,x+.75,17,17.2,-6.95,-5.45)}
for(const x of[6.75,34.15])boks(M.kvit,x-.09,x+.09,0,10.6,.35,.5);
for(const y of[1.75,5.5,8.9])for(const c of[8.6,11.65,14.7])vin(c,y,.5+(y<3?.08:0),2.35,y<3?2:2.35);
for(const y of[5.5,8.9])for(const c of[17.9,20.2,22.5])vin(c,y,-1.1,1.45,2.35,0,0);for(const c of[17.9,20.2,22.5])vin(c,1.75,-1.02,1.9,1.9,0,1);
for(const y of[5.25,8.05])for(const c of[26.5,31.4])vin(c,y,.3,2.5,1.75,0,1);
vin(25.9,1.8,.38,1.7,1.9,0,1);vin(32.3,1.8,.38,1.7,1.9,0,1);boks(M.kvit,28.1,29.9,-.6,2.6,.3,.5);boks(M.glas,28.3,29.7,.6,2.35,.4,.54);boks(M.stein,27.2,30.8,-.6,.12,.3,2.2);
for(const y of[1.75,5.5,8.9])for(let z=-10.6;z<-.8;z+=3.1)vin(34,y,z,1.6,2,E);for(const y of[1.75,5.5,8.9])for(let z=-15;z<-1;z+=3.3)vin(6.95,y,z,1.5,2,-E);
for(const y of[5.5,8.9]){for(let x=8.6;x<20;x+=3)vin(x,y,-16.8,1.6,2,Math.PI);for(let x=23;x<33;x+=3.2)vin(x,y,-12.6,1.6,2,Math.PI)}
// ---- Høgblokka
boks(M.mur,-15.2,-2.2,-1.5,12.6,-28,4.4);flat(-15.2,-2.2,-28,4.4,12.6);boks(M.kvit,-10,-7,13.4,14.8,-14,-9);
for(let e=0;e<4;e++){const y=.7+e*3.05;for(const s of[-1,1]){const x=s<0?-15.2:-2.2;boks(M.brun,x-.1,x+.1,y,y+1.1,-27.6,2.2);boks(M.raud,x-.06,x+.06,y+1.1,y+2.75,-27.6,2.2);for(let z=-26;z<2;z+=2.35)if(s<0||z<-13.5||e>2)vin(x+s*.04,y+1.92,z,1.75,1.4,s*E,2)}}
// ---- Mellombygg, matsal og rund paviljong
boks(M.mork,-2.2,7,-1,7,-12.4,1.4);flat(-2.2,7,-12.4,1.4,7,.3);for(const x of[-.4,2.2,4.8])vin(x,5.3,1.4,2,1.6,0,2);
boks(M.mur,-12.1,5.6,-1.5,3.4,1,10.6);flat(-12.1,5.6,1,10.6,3.4);for(let x=-10.8;x<-6;x+=2.2)vin(x,1.8,10.6,1.8,2.1,0,2);for(let z=2.6;z<9.5;z+=2.2)vin(5.6,1.8,z,1.8,2.2,E,2);
for(let x=3;x<5.4;x+=1.1)boks(M.raud,x-.05,x+.05,.6,3.2,10.6,10.75);
boks(M.mur,-5.4,3.6,-1.8,.7,10.4,16.4);const okt=(r,y,h,m)=>{const o=legg(new T.CylinderGeometry(r,r,h,8),m,-.9,y+h/2,14.6);o.rotation.y=Math.PI/8;return o};okt(4.9,-1.8,2.5,M.mur);okt(4.75,.7,2.8,M.glas);okt(5.3,3.4,.75,M.raud);okt(5.33,4.1,.08,M.kvit);okt(5,4.12,.08,M.flat);
for(let i=0;i<8;i++){const a=(i+.5)/8*Math.PI*2+Math.PI/8-Math.PI/8,b=(i+1.5)/8*Math.PI*2;for(let k=0;k<4;k++){const t=k/4,x=T.MathUtils.lerp(Math.sin(a),Math.sin(b),t)*4.82,z=T.MathUtils.lerp(Math.cos(a),Math.cos(b),t)*4.82;boks(M.raud,-.9+x-.09,-.9+x+.09,.7,3.4,14.6+z-.09,14.6+z+.09)}}
// ---- Kvitt undervisningsbygg og hallen
boks(M.mur,41,49.4,-1,6.3,-15.6,-6.5);flat(41,49.4,-15.6,-6.5,6.3,.35);for(const y of[1.7,4.8]){for(let x=42.3;x<49;x+=2)vin(x,y,-6.5,1.65,1.55,0,2);for(let z=-14;z<-7;z+=2.3)vin(41,y,z,1.6,1.5,-E,2)}
boks(M.mur,48.6,70.2,-2,6.9,-15.2,23.8);flat(48.6,70.2,-15.2,23.8,6.9,.45);for(const [x,z]of[[53,2],[55,-6],[52,-11],[63,-2],[66,-12],[59,15],[52,17]]){boks(M.metall,x,x+1.4,7.7,8.7,z,z+1.2)}
for(let x=51;x<69;x+=3.4)vin(x,5.2,23.8,2.6,1.1,0,2);for(let z=-1;z<22;z+=4.2)vin(48.6,5.3,z,3,1,-E,2);boks(M.raud,48.3,48.65,-.2,2.4,6,9);
// ---- Uteområde: trapper, murar, benker, lyktestolpar, hekk
for(let i=0;i<9;i++)boks(M.stein,36,40.6,-.1,.2+i*.3,-14-i*.45,-13.6-i*.45);
{const m=boks(M.stein,20,72,-.5,2.7,-20.6,-20,L,3);boks(M.kvit,19.9,72.1,2.65,2.85,-20.75,-19.9)}
for(const x of[10,17.5,24.5,31])legg(new T.CylinderGeometry(.05,.1,11.5,10),M.kvit,x,5.6,6.3),legg(new T.SphereGeometry(.13,10,8),M.metall,x,11.4,6.3);
for(const x of[9.5,13,20,22.8]){boks(M.brun,x-.9,x+.9,.42,.5,1.6,2.05);boks(M.metall,x-.8,x-.7,-.1,.42,1.65,2);boks(M.metall,x+.7,x+.8,-.1,.42,1.65,2)}
const flagg=new T.Group();L.add(flagg);const duk=new T.PlaneGeometry(2.75,2,22,10);duk.translate(1.375,1,0);const flaggT=teikn(440,320,g=>{g.fillStyle='#ba0c2f';g.fillRect(0,0,440,320);g.fillStyle='#fff';g.fillRect(120,0,80,320);g.fillRect(0,120,440,80);g.fillStyle='#00205b';g.fillRect(140,0,40,320);g.fillRect(0,140,440,40)});const dukO=new T.Mesh(duk,mat(0xffffff,{map:flaggT,side:T.DoubleSide}));dukO.castShadow=true;flagg.add(dukO);flagg.position.set(24.55,9.1,6.3);
const lyktP=[];

// ---- Terreng og fjell frå ekte høgdedata
const bilete=u=>new Promise((g,f)=>{const i=new Image();i.onload=()=>g(i);i.onerror=f;i.src=fil(u)});
const les=(b,f)=>{const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const d=g.getImageData(0,0,b.width,b.height).data,o=new Float32Array(b.width*b.height);for(let i=0;i<o.length;i++)o[i]=f(d[i*4]*256+d[i*4+1]);return o};
const tekst=b=>{const t=new T.Texture(b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();t.needsUpdate=true;return t};
const [nb,hb,b1,b2,fj]=await Promise.all(['naer.png','hogde.webp','bakke1.webp','bakke2.webp',smal?'sommar-liten.webp':'sommar.webp'].map(bilete));
const NN=226,RR=450,NH=les(nb,v=>v/50-20-12),hg=(x,z)=>{const a=Math.min(NN-1.001,Math.max(0,(x+RR)/900*(NN-1))),b=Math.min(NN-1.001,Math.max(0,(z+RR)/900*(NN-1))),i=a|0,j=b|0,u=a-i,v=b-j,k=j*NN+i;return(NH[k]*(1-u)+NH[k+1]*u)*(1-v)+(NH[k+NN]*(1-u)+NH[k+NN+1]*u)*v};
const mark=(r,n,m,y,dyp)=>{const ge=new T.PlaneGeometry(2*r,2*r,n,n);ge.rotateX(-E);const p=ge.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hg(x,z)+y-(dyp&&Math.max(Math.abs(x),Math.abs(z))<dyp?2.5:0))}ge.computeVertexNormals();const o=new T.Mesh(ge,m);o.receiveShadow=true;sc.add(o);return o};
mark(150,150,snofar(mat(0xffffff,{map:tekst(b1),roughness:.95,envMapIntensity:.35})),.02);mark(RR,225,snofar(mat(0xffffff,{map:tekst(b2),roughness:.95,envMapIntensity:.35})),0,140);
const FJ=[tekst(fj),null],fjM=new T.MeshBasicMaterial({map:FJ[0]});fjM.onBeforeCompile=s=>{s.uniforms.uV=SU;s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');s.fragmentShader='varying vec3 vW;uniform float uV;\nfloat hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1)),nr=1.-smoothstep(1500.,6000.,length(vW.xz-cameraPosition.xz));float k=nn(vW.xz/9.)*.5+nn(vW.xz/23.)*.3+nn(vW.xz/70.)*.35;float gr2=smoothstep(.0,.03,c.g-c.b);c=mix(c,vec3(l)*vec3(.98,1.,.86),mix(.35,.3,uV));c=mix(c,mix(vec3(.05,.078,.032),vec3(.13,.165,.062),smoothstep(.35,.85,k)),nr*gr2*.72*(1.-uV));c*=mix(1.,.6+.65*k,nr*.7);float lav=1.-smoothstep(260.,480.,vW.y);c=mix(c,vec3(.84,.88,.94)*(.72+.5*k),uV*lav*.72);diffuseColor.rgb=c;}`)};{const HH=les(hb,v=>v-12),ge=new T.PlaneGeometry(43000,34000,430,340);ge.rotateX(-E);ge.translate(13500,0,0);const p=ge.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=Math.max(Math.abs(x),Math.abs(z));p.setY(i,HH[(i/431|0)*2*861+i%431*2]-(d<RR-60?60:d<RR+90?5:0))}const o=new T.Mesh(ge,fjM);sc.add(o)}

// ---- Naboane, med ekte omriss
const {BYGG,TRE}=await import('./omrade.js');
{const P=[],C=[],N=[],c=new T.Color(),VF=[0xeceae4,0xeceae4,0xf3f1ec,0xe2ddd2,0x84352c,0x6b5340,0xa8946c,0x87908f,0xd8d2c4],TF=[0x3a3c40,0x44403e,0x5b3a33,0x55595c],a=new T.Vector3(),b=new T.Vector3(),e=new T.Vector3();
const tri=(p,q,r,f)=>{a.set(...q).sub(b.set(...p));e.set(...r).sub(b);a.cross(e).normalize();for(const v of[p,q,r]){P.push(...v);N.push(a.x,a.y,a.z);C.push(f.r,f.g,f.b)}};
const opp=(p,q,r,f)=>{(q[2]-p[2])*(r[0]-p[0])-(q[0]-p[0])*(r[2]-p[2])>0?tri(p,q,r,f):tri(p,r,q,f)},tak4=(p,q,r,s,f)=>{opp(p,q,r,f);opp(p,r,s,f)};
const fire=(p,q,r,s,f)=>{tri(p,q,r,f);tri(p,r,s,f)};
for(const [o,y0,h,tak,bx]of BYGG){const n=o.length/2,pt=i=>[o[(i%n)*2]/10,o[(i%n)*2+1]/10],b0=y0/10,b1=b0+h/10,stor=tak!==1,v=c.set(stor?[0xd9d6cf,0xc9c4ba,0xb9b4ab,0xe6e3dc][rnd()*4|0]:VF[rnd()*VF.length|0]).clone(),t=c.set(TF[rnd()*4|0]).clone(),mid=pt(0),naer=Math.hypot(...mid)<260;
for(let i=0;i<n;i++){const A=pt(i),B=pt(i+1),l=Math.hypot(B[0]-A[0],B[1]-A[1]);fire([A[0],b0,A[1]],[B[0],b0,B[1]],[B[0],b1,B[1]],[A[0],b1,A[1]],v);
if(l>3.2&&h>30&&naer&&tak<2){const nv=Math.max(1,Math.floor(l/(stor?3.4:3))),ry=Math.atan2(-(B[1]-A[1]),B[0]-A[0]);for(let y=b1-1.35;y>b0+1.7;y-=2.75)for(let k=0;k<nv;k++){const u=(k+.5)/nv;vin(A[0]+(B[0]-A[0])*u,y,A[1]+(B[1]-A[1])*u,stor?2.2:1.35,stor?1.5:1.25,ry,stor?2:3,sc,!stor&&Math.hypot(...mid)<150)}}}
const fl=T.ShapeUtils.triangulateShape([...Array(n).keys()].map(i=>new T.Vector2(...pt(i))),[]);
if(tak!==1){const f=c.set(tak===2?0x9b9d9e:0x4a4b4f).clone();for(const q of fl){const w=q.map(i=>[pt(i)[0],b1,pt(i)[1]]);opp(w[0],w[1],w[2],f)}}
else{const q=[0,1,2,3].map(i=>[bx[i*2]/10,bx[i*2+1]/10]),le=Math.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]),br=Math.hypot(q[2][0]-q[1][0],q[2][1]-q[1][1]),u=[(q[1][0]-q[0][0])/le,(q[1][1]-q[0][1])/le],w=[(q[2][0]-q[1][0])/br,(q[2][1]-q[1][1])/br],ov=h<30?.2:.55,yh=br*.5*.62,pk=(x,y,z)=>[q[0][0]+u[0]*x+w[0]*z,y,q[0][1]+u[1]*x+w[1]*z],m=br/2,d=ov*.62;
const A=pk(-ov,b1-d,-ov),B=pk(le+ov,b1-d,-ov),Cc=pk(le+ov,b1-d,br+ov),D=pk(-ov,b1-d,br+ov),X=pk(-ov,b1+yh,m),Y=pk(le+ov,b1+yh,m);for(const [a1,a2,a3,a4]of[[A,B,Y,X],[Cc,D,X,Y]]){tak4(a1,a2,a3,a4,t);}
const g0=pk(0,b1,0),g1=pk(0,b1,br),g2=pk(0,b1+yh-.05,m),k0=pk(le,b1,0),k1=pk(le,b1,br),k2=pk(le,b1+yh-.05,m);tri(g0,g1,g2,v);tri(k1,k0,k2,v)}}
const ge=new T.BufferGeometry();for(const [k,d]of[['position',P],['normal',N],['color',C]])ge.setAttribute(k,new T.Float32BufferAttribute(d,3));const m=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,envMapIntensity:.4});
m.onBeforeCompile=s=>{s.uniforms.uS=SU;s.vertexShader='varying float vO;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nvO=abs(normal.y);');s.fragmentShader='uniform float uS;varying float vO;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.95),uS*smoothstep(.4,.6,vO)*.92);')};
const o=new T.Mesh(ge,m);o.castShadow=o.receiveShadow=true;sc.add(o)}
// Parkeringsdekket framfor skulen
const dekk=hg(...(p=>[p.x,p.z])(lv(5,0,40)))+.3;{for(let x=-14;x<28;x+=2.6)for(const z of[47,58,69]){const o=legg(new T.PlaneGeometry(.12,4.8),M.kvit,x,dekk+.33,z);o.rotation.x=-E;o.castShadow=false}
const kar=new T.Shape();[[-2.15,.35],[-2.2,.8],[-1.35,.95],[-.75,1.45],[.75,1.47],[1.5,.98],[2.15,.85],[2.2,.35]].forEach(([x,y],i)=>i?kar.lineTo(x,y):kar.moveTo(x,y));const kg=new T.ExtrudeGeometry(kar,{depth:1.6,bevelSize:.1,bevelThickness:.1,bevelSegments:2});kg.translate(0,0,-.8);const gs=new T.Shape();[[-1.2,.98],[-.72,1.38],[.72,1.4],[1.32,1]].forEach(([x,y],i)=>i?gs.lineTo(x,y):gs.moveTo(x,y));const gg=new T.ExtrudeGeometry(gs,{depth:1.84,bevelEnabled:false});gg.translate(0,0,-.92);const hj=new T.CylinderGeometry(.33,.33,1.86,16);hj.rotateX(E);const rute2=mat(0x11181d,{roughness:.1,metalness:.6,envMapIntensity:1.4}),dk=mat(0x17181a);
for(let i=0;i<17;i++){const b=new T.Group(),lm=mat([0xe8eaec,0x1c1f24,0x8b9298,0x5d1719,0x24405c,0xc9ccce][rnd()*6|0],{roughness:.28,metalness:.35,envMapIntensity:1});legg(kg,lm,0,0,0,b);legg(gg,rute2,0,0,0,b);for(const x of[-1.4,1.4])legg(hj,dk,x,.33,0,b);b.rotation.y=E+(rnd()<.5?Math.PI:0);b.position.set(-12.7+Math.floor(rnd()*16)*2.6,dekk+.3,[47,58,69][i%3]);L.add(b)}}
for(const x of[-10,8.5,23,40]){const p=lv(x,0,32),y=hg(p.x,p.z);legg(new T.CylinderGeometry(.06,.1,6.4,10),M.metall,x,y+3.2,32);boks(M.metall,x-.06,x+.06,y+6.3,y+6.4,30.6,32);const l=boks(M.glas,x-.15,x+.15,y+6.2,y+6.3,30.3,31);l.castShadow=false;lyktP.push([x,y+6,30.6])}
vl.forEach((l,i)=>{const o=new T.InstancedMesh(new T.PlaneGeometry(1,1),vm[i],l.length);l.forEach((m,j)=>o.setMatrixAt(j,m));o.receiveShadow=true;o.frustumCulled=false;sc.add(o)});
{const o=new T.InstancedMesh(new T.BoxGeometry(1,1,1),M.kvit,karm.length);karm.forEach((m,j)=>o.setMatrixAt(j,m));o.castShadow=o.receiveShadow=true;o.frustumCulled=false;sc.add(o)}

// ---- Tre med bladverk: mange små blad-dottar der lyset følgjer forma på krona
const blad=teikn(128,128,g=>{for(let i=0;i<46;i++){const a=rnd()*6.283,r=Math.sqrt(rnd())*48,v=150+rnd()*105|0;g.save();g.translate(64+Math.cos(a)*r,64+Math.sin(a)*r);g.rotate(rnd()*6.283);g.fillStyle=`rgb(${v},${v},${v*.86|0})`;g.beginPath();g.ellipse(0,0,10+rnd()*5,5+rnd()*2,0,0,6.283);g.fill();g.restore()}});
const lauv=[];{const FA=[0x4c6b25,0x7d9130,0x4b211d],c=new T.Color(),sett=(liste,tett,sk)=>{const P=[],N=[],U=[],C=[],I=[],n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),q=new T.Vector3();
for(const [x,z,y,h,r,t]of liste){const cy=y+h*.6,ry=h*.43,ant=tett(r),lob=[...Array(7)].map(()=>{const a=rnd()*6.283,k=.35+rnd()*.3;return[Math.cos(a)*k,(rnd()-.35)*.9,Math.sin(a)*k,.5+rnd()*.18]});
for(let i=0;i<ant;i++){const l=lob[i%7];n.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize();const k=l[3]*(.75+.3*rnd());q.set((l[0]+n.x*k)*r,(l[1]*.7+n.y*k)*ry,(l[2]+n.z*k)*r);const px=x+q.x,py=cy+q.y,pz=z+q.z,s=sk*(r<4?.75:1)*(.7+rnd()*.6);
n.multiplyScalar(.6).add(q.set(q.x/r,q.y/ry+.25,q.z/r)).normalize();a.set(rnd()-.5,rnd()-.5,rnd()-.5).normalize();b.set(rnd()-.5,rnd()-.5,rnd()-.5).cross(a).normalize();
const ind=P.length/3,djup=Math.min(1,Math.hypot((px-x)/r,(py-cy)/ry,(pz-z)/r)),ly=(.42+.62*djup)*(.82+.3*rnd())*(.86+.18*(py-cy)/ry);c.set(FA[t]).multiplyScalar(ly);
for(const [u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(px+(a.x*u+b.x*v)*s,py+(a.y*u+b.y*v)*s,pz+(a.z*u+b.z*v)*s);N.push(n.x,n.y,n.z);U.push((u+1)/2,(v+1)/2);C.push(c.r,c.g,c.b)}I.push(ind,ind+1,ind+2,ind,ind+2,ind+3)}
if(h>3)legg(new T.CylinderGeometry(r*.045,r*.085,h*.62,7),stamme,x,y+h*.3-.3,z,sc)}
const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('normal',new T.Float32BufferAttribute(N,3));ge.setAttribute('uv',new T.Float32BufferAttribute(U,2));ge.setAttribute('color',new T.Float32BufferAttribute(C,3));// Blanda rekkjefølgje, så alle trea blir like glisne når vinteren teiknar færre blad
const Q=I.length/6,bl=new Uint32Array(Q).map((_,i)=>i),J=new Uint32Array(I.length);for(let i=Q-1;i>0;i--){const j=rnd()*(i+1)|0,x=bl[i];bl[i]=bl[j];bl[j]=x}bl.forEach((q,i)=>{for(let e=0;e<6;e++)J[i*6+e]=I[q*6+e]});ge.setIndex(new T.BufferAttribute(J,1));
const m=new T.MeshStandardMaterial({map:blad,alphaTest:.5,vertexColors:true,side:T.DoubleSide,roughness:.9,envMapIntensity:.5});m.onBeforeCompile=s=>{s.uniforms.uS=SU;s.fragmentShader='uniform float uS;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.90),uS*.82);').replace('#include <normal_fragment_begin>','float faceDirection=1.0;vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};
const o=new T.Mesh(ge,m);o.castShadow=o.receiveShadow=true;sc.add(o);lauv.push([ge,I.length])};
const stamme=mat(0x4a3b2e);sett(TRE.slice(0,8),r=>(smal?170:260)*r*.75|0,.48);sett(TRE.slice(8),r=>smal?46:80,1.05);
// buskar ved fasaden
const bu=[];for(const [x,z,s]of[[7.5,3.2,1.5],[17.3,1.4,.9],[27,9,1.6],[-14,12,1.7],[-10,13.5,1.4],[37.5,9.5,1]]){const p=lv(x,0,z);bu.push([p.x,p.z,-s*.75,s*1.9,s,0])}sett(bu,()=>150,.32)}
const pkt=(n,f,s,c)=>{const a=new Float32Array(n*3);for(let i=0;i<n;i++)f(a,i*3);const ge=new T.BufferGeometry();ge.setAttribute('position',new T.BufferAttribute(a,3));const o=new T.Points(ge,new T.PointsMaterial({color:c,size:s,transparent:true,opacity:.85,depthWrite:false,fog:false,map:teikn(32,32,g=>{const q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,32,32)})}));o.visible=false;sc.add(o);return o};
const snoe=pkt(2200,(a,i)=>{a[i]=(rnd()-.5)*190;a[i+1]=rnd()*60;a[i+2]=(rnd()-.5)*190},.42,0xffffff);
const lampe=[[29,3.2,3],[2,2.6,13],[45,4,-3],...lyktP].map(([x,y,z])=>{const l=new T.PointLight(0xffb468,0,34,1.7);l.position.copy(lv(x,y,z));sc.add(l);return l});
let vinter=false,kveld=false;
const stil=()=>{SU.value=vinter?1:0;HU.sno.value=vinter?1:0;HU.kv.value=kveld?1:0;takS.forEach((m,i)=>{m.color.copy(takF[i]);m.map&&(m.userData.k??=m.map);m.map=vinter?null:m.userData.k;if(vinter)m.color.set(0xe9eef4);m.needsUpdate=true});snoe.visible=vinter&&!ro;lauv.forEach(([ge,n])=>ge.setDrawRange(0,vinter?Math.floor(n/6*.55)*6:n));
sc.fog.color.set(kveld?0x141b2c:vinter?0xc3d0dc:0xb4cbdc);sc.fog.near=kveld?150:500;sc.fog.far=kveld?7000:vinter?8000:11000;sol.color.set(kveld?0x7d9be8:vinter?0xffe6cc:0xffe6c4);sol.intensity=kveld?.35:vinter?2.6:3.3;him.intensity=kveld?.16:vinter?.4:.5;sc.environmentIntensity=kveld?.5:1;R.toneMappingExposure=kveld?1.15:vinter?.86:1;
fjM.color.set(kveld?0x1b2438:0xffffff);if(!kveld)fjM.color.setScalar(vinter?1.15:1.3);vm.forEach(m=>m.emissiveIntensity=kveld&&m.userData.l?1.25:0);M.glas.emissiveIntensity=kveld?.9:0;lampe.forEach(l=>l.intensity=kveld?42:0);if(vinter&&!FJ[1])bilete(smal?'vinter-liten.webp':'vinter.webp').then(b=>{FJ[1]=tekst(b);if(vinter)fjM.map=FJ[1]});fjM.map=vinter&&FJ[1]||FJ[0];mil();$('vinter').setAttribute('aria-pressed',vinter);$('kveld').setAttribute('aria-pressed',kveld)};
$('vinter').onclick=()=>{vinter=!vinter;stil()};$('kveld').onclick=()=>{kveld=!kveld;stil()};

const O=new OrbitControls(cam,R.domElement);Object.assign(O,{enableDamping:true,dampingFactor:.07,minDistance:22,maxDistance:260,maxPolarAngle:1.5,enablePan:false,autoRotateSpeed:.35,autoRotate:!ro});
const start={p:[-12,33,100],t:[28,13,-6]};
const ST=[
{n:'Hovudbygget',at:[20,17.5,-6],p:[13.5,6,29],t:[20.5,7.2,-2],b:'skulebygget.webp',a:'Det raude hovudbygget sett frå plenen',x:'Det raude trebygget er hjartet på skulen, midt i Ørsta sentrum.'},
{n:'Internatet',at:[-8.7,16,-12],p:[13,31,37],t:[-5,5,-9],b:'elevrom.webp',a:'Dobbeltrom med to senger og vindauge',x:'Dei fleste bur på dobbeltrom, gjerne med ein frå ei anna linje.',m:'Plasseringa må stadfestast av skulen.'},
{n:'Gymsalen',at:[59.5,10.5,4],p:[24,21,33],t:[56,3,-1],b:'volleyball.webp',a:'Elevar spelar volleyball i gymsalen',x:'Skulen har gymsal, klatrevegg og treningssenter.'},
{n:'Tunet',at:[17,2.5,15],p:[43,7,24],t:[15,4,3],b:'solnedgang-gjeng.webp',a:'Ein stor gjeng elevar samla i solnedgang',x:'Rundt hundre elevar bur og går på skule rundt det same tunet.'}];
$('ut').onclick=lukk;
let fly=null,vald=-1;const pins=[],knp=[];
const til=(p,t)=>{O.autoRotate=false;const sm=innerWidth<760?1.35:1,P=lv(...p),Q=lv(...t);P.sub(Q).multiplyScalar(sm).add(Q);if(ro){cam.position.copy(P);O.target.copy(Q);return}fly={a:cam.position.clone(),b:P,c:O.target.clone(),d:Q,s:performance.now()}};
const vel=i=>{vald=i;heile.setAttribute('aria-pressed',i<0);[pins,knp].forEach(l=>l.forEach((b,j)=>b.setAttribute('aria-pressed',i===j)));$('kort').hidden=i<0;$('hint').hidden=true;if(i<0)return;const s=ST[i];$('ki').src=fil(s.b);$('ki').alt=s.a;$('kt').textContent=s.n;$('kp').textContent=s.x;$('km').textContent=s.m||'';$('km').hidden=!s.m;til(s.p,s.t)};
const heile=document.createElement('button');heile.textContent='Heile skulen';heile.setAttribute('aria-pressed',true);heile.onclick=()=>{vel(-1);til(start.p,start.t)};$('stad').append(heile);
ST.forEach((s,i)=>{for(const [l,c]of[[pins,'pin'],[knp,'']]){const b=document.createElement('button');b.textContent=s.n;b.className=c;b.setAttribute('aria-pressed',false);b.onclick=()=>vel(i);l.push(b);if(c){b.tabIndex=-1;b.setAttribute('aria-hidden',true);rot.append(b)}else $('stad').append(b)}s.v=lv(...s.at)});
$('lukk').onclick=()=>heile.click();
for(const e of['pointerdown','wheel'])R.domElement.addEventListener(e,()=>{fly=null;O.autoRotate=false;$('hint').hidden=true},{passive:true});
const str=()=>{const w=innerWidth,h=innerHeight;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?50:36;cam.updateProjectionMatrix()};addEventListener('resize',str);
str();cam.position.copy(lv(...start.p));O.target.copy(lv(...start.t));stil();
const q=new T.Vector3();let sist=0;
const loop=t=>{const dt=Math.min(50,t-sist)/1000;sist=t;
if(fly){const k=Math.min(1,(performance.now()-fly.s)/1300),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cam.position.lerpVectors(fly.a,fly.b,e);cam.position.y+=Math.sin(e*Math.PI)*7;O.target.lerpVectors(fly.c,fly.d,e);if(k===1)fly=null}
O.update();{const m=hg(cam.position.x,cam.position.z)+1.7;if(cam.position.y<m)cam.position.y=m}if(!ro){flagg.rotation.y=Math.sin(t/1700)*.18;const p=duk.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,Math.sin(x*2.6-t/210+p.getY(i)*.7)*.16*Math.min(1,x))}p.needsUpdate=true;duk.computeVertexNormals()}
if(snoe.visible){const p=snoe.geometry.attributes.position;for(let i=0;i<p.count;i++){let y=p.getY(i)-dt*4.5;p.setY(i,y<0?70:y)}p.needsUpdate=true}
R.render(sc,cam);
ST.forEach((s,i)=>{q.copy(s.v).project(cam);const ok=q.z<1&&Math.abs(q.x)<.97&&Math.abs(q.y)<.95;pins[i].style.visibility=ok&&i!==vald?'visible':'hidden';pins[i].style.transform=`translate(${(q.x+1)/2*innerWidth}px,${(1-q.y)/2*innerHeight}px) translate(-50%,-50%)`})};
return{start(){str();R.setAnimationLoop(loop);$('ut').focus({preventScroll:true})},stopp(){R.setAnimationLoop(null)}};
}

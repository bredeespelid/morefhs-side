// 3D-kart over fjella rundt skulen. Blir lasta av src/pages/fjella.astro når nokon opnar kartet.
// Toppane kjem frå src/data/toppar.json. Terrenget (hogde*.webp) er Mapzen Terrain Tiles. Bileta (sommar*.webp, vinter*.webp)
// er skyfrie satellittbilete frå Copernicus Sentinel-2, 26. juli 2018 og 8. mars 2024.
import * as T from './three.module.min.js';
import {OrbitControls} from './OrbitControls.js';
import himmelen from './himmel.js';
const fil=f=>new URL(f,import.meta.url).href;
const CSS=`:host{color-scheme:light;--m:#10241f;--g:#153e35;--gul:#ffd43b;--d:#52655f;--l:#d5dfdb}
*{box-sizing:border-box}
:host{position:fixed;inset:0;color:var(--m);background:#fff;font:16px/1.5 "Schibsted Grotesk Variable","Schibsted Grotesk",system-ui,sans-serif;display:grid;grid-template-columns:392px minmax(0,1fr);overflow:hidden}
#kart{position:relative;overflow:hidden;background:#bcd9e8;grid-column:2;grid-row:1;min-height:0}
canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}
aside{grid-column:1;grid-row:1;overflow-y:auto;padding:24px 24px 28px;min-height:0}
h1{font-size:34px;line-height:1.05;font-weight:800;margin:0 0 6px}h2{font-size:26px;line-height:1.1;font-weight:800;margin:0 0 4px}p{margin:0 0 12px}
.d{color:var(--d);font-size:14.5px}
button{font:inherit;font-weight:600;color:var(--m);background:#fff;border:1px solid #8da39b;border-radius:8px;min-height:44px;padding:7px 14px;cursor:pointer}
button:hover{border-color:var(--g)}
button:focus-visible,a:focus-visible{outline:3px solid #1f7ae0;outline-offset:2px}
button[aria-pressed=true]{background:var(--g);border-color:var(--g);color:#fff}
.hov{background:var(--gul);border-color:var(--gul)}
.rad{display:flex;gap:8px;flex-wrap:wrap}.rad>*{flex:1}
ul{list-style:none;margin:12px 0;padding:0}li{display:flex;align-items:stretch;border-bottom:1px solid var(--l)}
li .v{flex:1;display:grid;grid-template-columns:1fr auto;gap:0 12px;text-align:left;border:0;border-radius:6px;padding:9px 4px;min-width:0}li .v:hover{background:#eaf1ee}
li .v span{font-weight:400;font-size:14.5px;color:var(--d)}li .v .k{font-weight:600;color:var(--m);font-size:16px;grid-row:span 2;align-self:center}
figure{margin:16px 0 0}figure img{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:10px}figcaption{font-size:12.5px;color:var(--d);margin-top:4px}
dl{display:grid;grid-template-columns:repeat(3,1fr);margin:16px 0;gap:12px 8px}dt{font-size:14px;color:var(--d)}dd{margin:0;font-weight:800;font-size:19px;line-height:1.2}
#pro{width:100%;height:auto;display:block;margin:4px 0 2px}
.pin{position:absolute;left:0;top:0;min-height:30px;padding:2px 10px;font-size:14px;border:0;border-radius:15px;background:#fff;white-space:nowrap;will-change:transform}
.pin small{font-size:13px;font-weight:400}.pin[aria-pressed=true]{background:var(--g);color:#fff;z-index:2}
.pin:not(.prikk)::after,.mk.skule::after{content:'';position:absolute;left:50%;top:100%;width:2px;height:16px;margin-left:-1px;background:inherit}
.pin.prikk{min-height:0;width:14px;height:14px;padding:0;font-size:0;border:2px solid var(--g)}.pin.prikk small{display:none}
.mk{position:absolute;left:0;top:0;pointer-events:none;font-weight:600;font-size:14px;white-space:nowrap}
.mk.ring{color:#fff;background:#10241fcc;border-radius:4px;padding:0 6px}.mk.skule{min-height:32px;z-index:2;background:#b3241f;color:#fff;border-radius:6px;padding:3px 10px}.mk.vatn{color:#d9eef8;font-style:italic}
.kn{position:absolute;right:16px;top:16px;display:flex;gap:8px;z-index:3}.kn button{border-color:#fff}.kn button[aria-pressed=true]{border-color:var(--g)}
.kj{position:absolute;right:0;bottom:0;margin:0;background:#ffffffd9;padding:2px 8px;font-size:12px;color:#33443f;z-index:3}
#utsyn{position:absolute;left:16px;top:16px;z-index:3;background:#fff;border-radius:8px;padding:8px 14px;font-weight:600;max-width:calc(100% - 210px)}
[hidden]{display:none!important}
@media(max-width:820px){:host{grid-template-columns:none;grid-template-rows:50dvh minmax(0,1fr)}#kart{grid-column:1}aside{grid-column:1;grid-row:2;padding:16px 16px 24px}h1{font-size:27px}.kn{right:10px;top:10px}#utsyn{top:auto;bottom:32px;left:10px;font-size:14.5px;max-width:calc(100% - 20px)}}.til{margin:20px 0 0;padding:16px;background:#153e35;color:#fff;border-radius:10px}.til p{margin:0 0 10px}.til a{display:inline-flex;align-items:center;min-height:44px;padding:6px 16px;border-radius:8px;background:var(--gul);color:#0d2b25;font-weight:700;text-decoration:none}
@media(max-width:820px){.kn button{padding:7px 11px}.kj{font-size:10px}}`,HTML=`<aside>
<div id="liste">
 <h2 style="font-size:34px">Fjella rundt skulen</h2>
 <p>Vel ein topp for å sjå kor høg han er, kor langt unna han ligg og utsynet derfrå.</p>
 <div class="rad" id="filter" role="group" aria-label="Avstand frå skulen" style="margin-top:18px"></div>
 <ul id="ul"></ul>
 <p class="d">Avstandane er i luftlinje frå skulen, ikkje rutelengd. Mange av toppane krev erfaring og utstyr. Sjekk alltid ruta på UT.no og skredfaren på Varsom før du går.</p>
 <p class="d">Fjella er ekte satellittbilete (inneheld modifiserte Copernicus Sentinel-data 2018 og 2024) på ekte høgdedata frå Mapzen Terrain Tiles og Kartverket, vist 1,4 gonger høgare enn i røynda. Namn, høgder og plassering kjem frå OpenStreetMap-bidragsytarar via Overture Maps. Stiane kjem frå OpenStreetMap, og turfakta frå UT.no og turrapportar.</p>
</div>
<div id="kort" hidden>
 <button id="att">Alle toppar</button>
 <figure id="kb" hidden><img id="ki" alt=""><figcaption id="kc"></figcaption></figure>
 <h2 id="kn" tabindex="-1" style="margin-top:18px"></h2><p id="kt"></p>
 <dl id="kf"></dl>
 <div id="pw"><p class="d" style="margin:0" id="pt"></p><svg id="pro" viewBox="0 0 340 150" role="img"></svg></div><p class="d" id="pi"></p>
 <div class="rad" style="margin-top:18px"><button id="sjaa" class="hov">Sjå frå toppen</button><button id="neste">Neste topp</button></div>
 <div class="til"><p>Vil du opp hit? På Surf & Summit lærer du å ferdast trygt i vinterfjellet.</p><a data-linje>Sjå Surf & Summit</a></div>
</div>
</aside>
<main id="kart"><canvas id="v" aria-label="3D-kart over fjella rundt skulen. Dra for å snu, rull for å zoome. Alle toppane finst også i lista."></canvas>
<div id="utsyn" hidden></div><div class="kn"><button id="ov" aria-label="Vis heile kartet">Oversyn</button><button id="vi" aria-pressed="false">Vinter</button><button id="lukk">Lukk</button></div>
<p class="kj">© OpenStreetMap, Overture Maps, Mapzen, Kartverket, Copernicus Sentinel</p></main>
`;
// ferdig(true) når brukaren følgjer lenkja til linja, ferdig(false) når kartet blir lukka
export default async function(vert,{toppar:V,linje:adresse,ferdig}){
const rot=vert.attachShadow({mode:'open'});rot.innerHTML=`<style>${CSS}</style>${HTML}`;
const $=i=>rot.getElementById(i),ro=matchMedia('(prefers-reduced-motion: reduce)').matches;
const nf=x=>String(x).replace(/\B(?=(\d{3})+$)/g,'\u00a0'),km=x=>x.toFixed(1).replace('.',',')+' km',HI=['nord','nordaust','aust','søraust','sør','sørvest','vest','nordvest'],ret=r=>HI[Math.round(r/45)%8];
// Kart: 1 eining = 1 km, aust = x, nord = -z
const NX=861,NY=681,W=-8,N=17,F=1.4/1000,H=new Float32Array(NX*NY);
const hg=(x,z)=>{const a=Math.min(NX-1.001,Math.max(0,(x-W)*20)),b=Math.min(NY-1.001,Math.max(0,(z+N)*20)),i=a|0,j=b|0,u=a-i,v=b-j,k=j*NX+i;return((H[k]*(1-u)+H[k+1]*u)*(1-v)+(H[k+NX]*(1-u)+H[k+NX+1]*u)*v)*F};
const smal=Math.min(innerWidth,innerHeight)<600,sfx=smal?'-liten.webp':'.webp';
let R;try{R=new T.WebGLRenderer({canvas:$('v'),antialias:true})}catch{}
const sc=new T.Scene(),cam=new T.PerspectiveCamera(40,1,.02,220),P3=(x,y,z)=>new T.Vector3(x,y,z);
let O,loop=null,fly=null,vald=-1,modus='kart',filter=0,land,tek={},linje;const ringar=[],pins=[],mk=[];
const bilete=u=>new Promise((g,f)=>{const i=new Image();i.onload=()=>g(i);i.onerror=f;i.src=fil(u)});
const flate=b=>{const t=new T.Texture(b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=R.capabilities.getMaxAnisotropy();t.needsUpdate=true;return t};
const start=()=>{const s=$('kart').clientWidth<$('kart').clientHeight*1.1;return s?[P3(-13,17,24),P3(7.5,0,1)]:[P3(-13,12,23),P3(10,0,1)]};
const til=(p,t,ms=1500)=>{if(!O)return;if(ro){cam.position.copy(p);O.target.copy(t);O.update();return}fly={a:cam.position.clone(),b:p,c:O.target.clone(),d:t,s:performance.now(),ms}};
const topp=i=>P3(V[i].x,Math.max(V[i].h*F,hg(V[i].x,-V[i].y))+.02,-V[i].y);
const strek=(pts,c,r)=>{const o=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.min(900,pts.length*2),r,5),new T.MeshBasicMaterial({color:c,fog:false,transparent:true,opacity:c===0xffffff?.6:1}));sc.add(o);return o};
const startM={t:'Start',c:'ring',v:null};
const visLinje=i=>{if(linje){sc.remove(linje);linje.geometry.dispose();linje=null}if(i<0||!O){startM.v=null;return}const R0=V[i].rute;startM.v=null;if(!R0)return;const p=[];for(let k=1;k<R0.length;k++){const[a,b]=[R0[k-1],R0[k]],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05));for(let j=0;j<n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=-(a[1]+(b[1]-a[1])*j/n);p.push(P3(x,hg(x,z)+.035,z))}}p.push(topp(i));startM.v=p[0].clone();linje=strek(p,0xffd43b,.022)};
const utsyn=i=>{modus=i<0?'kart':'topp';$('utsyn').hidden=i<0;if(!O)return;O.enableZoom=i<0;O.rotateSpeed=i<0?1:-.35;O.maxPolarAngle=i<0?1.42:2.4;O.minDistance=i<0?2.5:.01;if(linje)linje.visible=i<0;ringar.forEach(r=>r.visible=i<0&&vald<0);cam.fov=i<0?40:58;cam.updateProjectionMatrix()};

// Skuleringar og kart
if(R)try{

 const les=(b,a)=>{const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);const px=g.getImageData(0,0,b.width,b.height).data;for(let i=0;i<a.length;i++)a[i]=px[i*4]*256+px[i*4+1];return a};
 const [d,s,d2,s2]=await Promise.all(['hogde.webp','sommar'+sfx,'hogde-fjern.webp','sommar-fjern.webp'].map(bilete));les(d,H);
 tek.s=[flate(s),flate(s2)];
 // Satellittbilete, med finare korn tett på, himmel i fjorden og dis mot kanten av kartet
 const mat=(m,fjern)=>{const o=new T.MeshBasicMaterial({map:m});o.color.setScalar(1.25);o.onBeforeCompile=s=>{s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
 s.fragmentShader=`varying vec3 vW;float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{vec3 v=cameraPosition-vW;float a=length(v),n=1.-smoothstep(2.,11.,a);diffuseColor.rgb*=mix(1.,.72+.56*(nn(vW.xz*120.)*.5+nn(vW.xz*45.)*.5),n*.75);
if(vW.y<.0004){float k=pow(1.-clamp(normalize(v).y,0.,1.),4.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.58,.70),k*.75);}}`).replace('#include <fog_fragment>',`#include <fog_fragment>
${fjern?'gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(fogColor,1.)).rgb,smoothstep(34.,45.,max(abs(vW.x-5.),abs(vW.z))));':''}`)};return o};
 const flat=(w,h,nx,ny,cx,y,m)=>{const ge=new T.PlaneGeometry(w,h,nx,ny);ge.rotateX(-Math.PI/2);ge.translate(cx,0,0);const p=ge.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,y(p.getX(i),p.getZ(i),i));ge.computeBoundingSphere();const o=new T.Mesh(ge,m);sc.add(o);return o};
 const st=smal?2:1;land=[flat(43,34,860/st,680/st,W+21.5,(x,z)=>hg(x,z),mat(tek.s[0]))];
 const H2=les(d2,new Float32Array(341*321));land.push(flat(102,96,340,320,5,(x,z,i)=>H2[i]*F-(x>W+.7&&x<34.3&&Math.abs(z)<16.3?.9:.012),mat(tek.s[1],true)));
  for(const r of[10,20,30]){let q=[];const slutt=()=>{if(q.length>3)ringar.push(strek(q,0xffffff,.02));q=[]};for(let a=0;a<=360;a+=1){const x=Math.sin(a*Math.PI/180)*r,z=-Math.cos(a*Math.PI/180)*r;if(x>W+.1&&x<34.9&&Math.abs(z)<16.9)q.push(P3(x,hg(x,z)+.06,z));else slutt()}slutt();const a=(r===10?150:r===20?128:113)*Math.PI/180,x=Math.sin(a)*r,z=-Math.cos(a)*r;mk.push({t:r+' km',c:'ring',v:P3(x,hg(x,z)+.1,z),ring:1})}
 mk.push(startM,{t:'Skulen',c:'skule',v:P3(0,hg(0,0)+.05,0)},{t:'Hjørundfjorden',c:'vatn',v:P3(16.2,.25,-8.2)});
 mk.forEach(m=>{m.e=document.createElement('span');m.e.className='mk '+m.c;m.e.textContent=m.t;m.e.setAttribute('aria-hidden',true);$('kart').append(m.e)});
 O=new OrbitControls(cam,R.domElement);Object.assign(O,{enableDamping:true,dampingFactor:.08,maxDistance:38,enablePan:true,screenSpacePanning:false});
 const [a,b]=start();cam.position.copy(a);O.target.copy(b);utsyn(-1);
 for(const e of['pointerdown','wheel'])R.domElement.addEventListener(e,()=>fly=null,{passive:true});
}catch(e){O=null;console.error(e)}
if(!O){$('utsyn').hidden=false;$('utsyn').textContent='3D-kartet kan ikkje visast her. Lista verkar likevel.';$('ov').hidden=$('vi').hidden=true}

V.forEach((t,i)=>{const b=document.createElement('button');b.className='pin';b.tabIndex=-1;b.setAttribute('aria-hidden',true);b.onclick=()=>vel(i);b.innerHTML=t.n+' <small></small>';b.style.visibility='hidden';$('kart').append(b);pins.push(b)});
const FL=[['Alle',0,99],['Under 10 km',0,10],['10–20 km',10,20],['Over 20 km',20,99]];
FL.forEach((f,i)=>{const b=document.createElement('button');b.textContent=f[0];b.onclick=()=>{filter=i;teikn()};$('filter').append(b)});
V.forEach((t,i)=>{const l=document.createElement('li');l.innerHTML=`<button class="v">${t.n}<span class="k">${km(t.d)}</span><span>${nf(t.h)} moh., ${ret(t.r)}</span></button>`;l.querySelector('.v').onclick=()=>vel(i);$('ul').append(l)});
const teikn=()=>{[...$('filter').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===filter));
V.forEach((t,i)=>{$('ul').children[i].hidden=!synleg(i);pins[i].setAttribute('aria-pressed',i===vald);pins[i].firstElementChild.textContent=km(t.d)});};
const synleg=i=>V[i].d>=FL[filter][1]&&V[i].d<FL[filter][2];
const side=s=>{for(const x of['liste','kort'])$(x).hidden=x!==s;rot.querySelector('aside').scrollTop=0};
// Fakta og stigning langs stien frå start til topp. Toppar utan sti i kartdata får berre fakta.
const fakta=t=>{$('kf').innerHTML=[['Høgd',nf(t.h)+' m'],['Stigning',t.stig&&nf(t.stig)+' m'],['Lengd ein veg',t.km&&km(t.km)],[/ski/.test(t.tid)?'Tid':'Tid tur-retur',t.tid],['Vanskegrad',t.g],['Sesong',t.ses]].filter(f=>f[1]).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
$('pi').textContent=(t.p?'':'Toppen har ingen samanhengande sti i kartdata, så her er inga rute teikna. ')+`${km(t.d)} ${ret(t.r)} for skulen i luftlinje.`;$('pw').hidden=!t.p;if(!t.p)return;
const m=t.h*1.08,x=i=>8+i/(t.p.length-1)*324,y=h=>126-h/m*108,l=t.p.map((h,i)=>`${x(i).toFixed(1)},${y(h).toFixed(1)}`).join(' ');$('pt').textContent=`Stigninga opp frå ${t.st.replace(/^Parkeringa/,'parkeringa').replace(/^Vassverket/,'vassverket')}`;
$('pro').setAttribute('aria-label',`Høgdeprofil langs stien til ${t.n}: frå ${t.s0} til ${t.h} meter over havet på ${km(t.km)}.`);
$('pro').innerHTML=`<polygon points="8,126 ${l} 332,126" fill="#bfd3cb"/><polyline points="${l}" fill="none" stroke="#153e35" stroke-width="2.5" stroke-linejoin="round"/><circle cx="332" cy="${y(t.h)}" r="4.5" fill="#b3241f"/><g font-size="13" fill="#52655f"><text x="8" y="144">Start, ${t.s0} moh.</text><text x="332" y="144" text-anchor="end">${km(t.km)}</text><text x="322" y="${Math.max(12,y(t.h)+2)}" text-anchor="end">${nf(t.h)} moh.</text></g>`};
const kjorTil=i=>{const t=V[i],b=topp(i),s=t.rute?t.rute[0]:[0,0],vx=s[0]-t.x,vz=-(s[1]-t.y),u=Math.hypot(vx,vz)||1,dx=vx/u,dz=vz/u,L=t.rute?Math.max(2.2,u):3,sm=innerWidth<760,a=(L*1.55+1.6)*(sm?1.25:1),mx=b.x+dx*L*.45,mz=b.z+dz*L*.45;til(P3(mx+dx*a*.8-dz*a*.42,b.y+a*.42,mz+dz*a*.8+dx*a*.42),P3(mx,b.y*(sm?.8:.55),mz))};
const vel=i=>{vald=i;utsyn(-1);if(i<0){side('liste');visLinje(-1);til(...start());teikn();return}const t=V[i];$('kn').textContent=t.n;$('kt').textContent=t.o;$('kb').hidden=!t.b;if(t.b){$('ki').src=fil('toppar/'+t.b.f);$('ki').alt=t.b.a;$('kc').textContent=t.b.k}$('sjaa').textContent='Sjå frå toppen';$('sjaa').disabled=!O;fakta(t);visLinje(i);side('kort');teikn();kjorTil(i);$('kn').focus({preventScroll:true})};
$('att').onclick=()=>vel(-1);$('neste').onclick=()=>vel((vald+1)%16);
$('sjaa').onclick=()=>{if(modus==='topp'){utsyn(-1);$('sjaa').textContent='Sjå frå toppen';visLinje(vald);kjorTil(vald);return}const b=topp(vald);b.y+=.06;const d=P3(-b.x,0,-b.z).normalize();utsyn(vald);$('utsyn').textContent=`Utsyn frå ${V[vald].n} mot skulen. Dra for å sjå rundt.`;$('sjaa').textContent='Tilbake til kartet';til(b.clone(),b.clone().add(P3(d.x*.05,-.008,d.z*.05)),2200)};
$('ov').onclick=()=>{if(modus==='topp')$('sjaa').click();til(...start())};
$('vi').onclick=async()=>{const v=$('vi').getAttribute('aria-pressed')!=='true';$('vi').setAttribute('aria-pressed',v);if(v&&!tek.v)try{tek.v=(await Promise.all(['vinter'+sfx,'vinter-fjern.webp'].map(bilete))).map(flate)}catch{$('vi').setAttribute('aria-pressed',false);return}const p=$('vi').getAttribute('aria-pressed')==='true';himmel(p);land.forEach((l,i)=>{l.material.map=tek[p?'v':'s'][i];l.material.color.setScalar(p?1:1.25)})};
const HU={kv:{value:0},sno:{value:0},sol:{value:P3(.25,.62,.75).normalize()}};if(O)sc.add(himmelen(T,HU));
const himmel=v=>{HU.sno.value=v?1:0;sc.fog=new T.Fog(new T.Color().setRGB(...(v?[.609,.722,.819]:[.60,.74,.85])),16,92)};himmel(false);

teikn();

if(O){const str=()=>{const k=$('kart'),w=k.clientWidth,h=k.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio,2));R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};new ResizeObserver(str).observe($('kart'));str();
const PR=V.map(t=>({Saudehornet:9e3,Slogen:8e3,'Kolåstinden':7e3,Kvitegga:6e3}[t.n]||t.h));const q=P3(),fri=(a,b)=>{for(let k=2;k<46;k++){const t=k/48;if(hg(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)>a.y+(b.y-a.y)*t+.03)return false}return true};
const TP=V.map((_,i)=>{const p=topp(i);p.y+=.12;return p});let br=V.map((_,i)=>pins[i].offsetWidth),syn=V.map(()=>true),n=0;document.fonts?.ready.then(()=>n=0);
const plass=(e,v)=>{q.copy(v).project(cam);const w=$('kart').clientWidth,h=$('kart').clientHeight;return[(q.x+1)/2*w,(1-q.y)/2*h,q.z<1&&Math.abs(q.x)<.99&&Math.abs(q.y)<.98]};
loop=()=>{if(fly){const k=Math.min(1,(performance.now()-fly.s)/fly.ms),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;cam.position.lerpVectors(fly.a,fly.b,e);O.target.lerpVectors(fly.c,fly.d,e);cam.position.y+=Math.sin(e*Math.PI)*1.2;if(k===1)fly=null}
O.update();if(modus==='kart'){const m=hg(cam.position.x,cam.position.z)+.3;if(cam.position.y<m)cam.position.y=m}
R.render(sc,cam);
if(n++%12===0)TP.forEach((p,i)=>syn[i]=fri(cam.position,p));
const W0=$('kart').clientWidth,opp=[[W0-(W0<700?270:300),0,W0,66]];mk.forEach(m=>{if(!m.v){m.e.style.visibility='hidden';return}const[x,y,ok]=plass(m.e,m.v);const s=ok&&!(m.ring&&(modus==='topp'||vald>=0))&&(m.c!=='vatn'||(modus==='kart'&&W0>600&&fri(cam.position,m.v)));m.e.style.visibility=s?'visible':'hidden';m.e.style.transform=`translate(${x}px,${y}px) translate(-50%,${m.c==='skule'?'calc(-100% - 16px)':'-50%'})`;if(s){const w=m.c==='vatn'?60:34;m.c==='skule'?opp.push([x-w-4,y-50,x+w+4,y]):opp.push([x-w,y-14,x+w,y+14])}});
[...V.keys()].sort((a,b)=>(b===vald)-(a===vald)||(PR[b]-PR[a])).forEach(i=>{const e=pins[i],[x,y,ok]=plass(e,TP[i]);let vis=ok&&(i===vald||syn[i])&&synleg(i)&&!(modus==='topp'&&i===vald);if(!vis){e.style.visibility='hidden';return}
const w=(V[i].n.length*8+76)/2,b=[x-w,y-48,x+w,y],kr=i!==vald&&(b[0]<0||b[2]>W0||opp.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]));if(kr&&opp.some(o=>x>o[0]-8&&x<o[2]+8&&y>o[1]-8&&y<o[3]+8)){e.style.visibility='hidden';return}e.classList.toggle('prikk',kr);opp.push(kr?[x-7,y-7,x+7,y+7]:b);e.style.visibility='visible';e.style.transform=`translate(${x}px,${y}px) translate(-50%,${kr?'-50%':'calc(-100% - 16px)'})`})}}
for(const a of rot.querySelectorAll('[data-linje]')){a.href=adresse;a.onclick=()=>ferdig(true)}$('lukk').onclick=()=>ferdig(false);
return{start(){R?.setAnimationLoop(loop);$('lukk').focus({preventScroll:true})},stopp(){R?.setAnimationLoop(null)}};
}

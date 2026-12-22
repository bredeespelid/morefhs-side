// Himmel med skyer, delt av fjellkartet og skulemodellen. HU: kv = kveld, sno = vinter, sol = retning mot sola.
export default (T,HU)=>{const d=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:HU,vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',fragmentShader:`varying vec3 d;uniform float kv,sno;uniform vec3 sol;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(vec3(.60,.74,.85),vec3(.17,.33,.58),pow(y,.55));c=mix(c,vec3(.62,.70,.78),sno*.45);
vec2 q=v.xz/(y+.16);float s=smoothstep(.50,.82,fb(q*1.15+3.));c=mix(c,vec3(.93,.95,.97),s*smoothstep(.0,.16,y)*.8);
float g=max(dot(v,sol),0.);c+=vec3(1.,.8,.5)*(pow(g,8.)*.12+pow(g,300.)*.8);
vec3 k=mix(vec3(.17,.16,.24),vec3(.012,.025,.075),pow(y,.45));k+=vec3(.75,.32,.12)*pow(max(1.-y*4.5,0.),2.)*pow(max(dot(normalize(v.xz+1e-4),normalize(sol.xz)),0.),2.)*.55;vec2 st=floor(v.xz/(y+.5)*190.);k+=vec3(step(.9972,h(st)))*smoothstep(.1,.45,y)*.7;
gl_FragColor=vec4(mix(c,k,kv),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));d.frustumCulled=false;d.renderOrder=-10;return d};

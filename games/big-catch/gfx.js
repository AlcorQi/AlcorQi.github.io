// 渲染（WebGL2，无外部库）：镜头在水面往下看。鱼在 z=0 附近，海底在 z=-DEEP。
// 海底和珊瑚只烘一次；每帧画影子、水光、鱼、光效。
import { meshes, paint, LAYERS } from './fish.js'
import { FISH } from './data.js'

export const DEEP = 260
const ROUGH = `if(uFloor>0.&&vC.x<.5){ vec2 b=vP.xy*.045+vP.z*.03; float e=.35; float h0=fbm(b*3.); N=normalize(N+vec3(h0-fbm(b*3.+vec2(e,0)),h0-fbm(b*3.+vec2(0,e)),0.)*1.5); c*=.62+.75*fbm(b*2.+9.); c=mix(c,c*vec3(.55,.85,.7),smoothstep(.5,.75,noise(b*.9+3.))*.5); c*=mix(.42,1.12,smoothstep(0.,100.,vP.z+${DEEP}.)); }`

const CAM = 1800, SUN = [-.3, .38, .875], IN = 20
const layer = Object.fromEntries(LAYERS.map((k, i) => [k, i]))
const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }

const H = `#version 300 es
precision highp float; precision highp int;`
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.26+noise(p*4.1+3.)*.15+noise(p*8.3+1.)*.09;}`
const VS = H + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec2 uv; layout(location=3) in vec2 fx;
layout(location=4) in vec4 A; layout(location=5) in vec4 B; layout(location=6) in vec4 C; layout(location=7) in vec4 D; layout(location=8) in vec4 E;
uniform mat4 uVP; uniform int uKind; uniform vec4 uCast; uniform vec3 uSun;
out vec3 vP; out vec3 vN; out vec2 vU; out vec2 vL; flat out vec4 vC; flat out vec4 vD; flat out vec3 vT;
vec3 arm(float s,float i,float ph,float o){ float d=mod(i,2.)*2.-1.,a=(i-1.)*.7854+.39,L=mix(.44,.62,o),c=mix(1.15,.3,o)*d; float w=(.13+.12*s)*s*sin(ph*1.15-s*6.5+i*1.9);
 float al=.08+L*s*(1.-.6*(1.-o)*s),pp=L*(c*s*s+w); vec2 f=vec2(cos(a),sin(a)),g=vec2(-f.y,f.x); return vec3(f*al+g*pp,-.02+.05*s*sin(ph*.9-s*4.+i*2.3)); }
void main(){ vec3 q=p,m=n; float ph=B.z,am=B.w;
 if(uKind==0){ float w=max(0.,.36-p.x)/.86,k=ph+p.x*5.5; q.y+=am*(w*w*sin(k)+.12*sin(k)); m.x-=am*(-2.3*w*sin(k)+w*w*5.5*cos(k))*m.y; q.z+=fx.y*.06*sin(ph*.6); q.x+=fx.y*.035*cos(ph*.6); q.yz*=1.+D.z*.32; }
 else if(uKind==1){ float k=fx.y,s=ph*.42-k*1.7; q.z+=.2*k*k*sin(s); q.x+=.04*k*k*cos(s); m.y-=.4*(2.*k*sin(s)-k*k*1.7*cos(s))*sign(p.y)*m.z; }
 else if(uKind==2){ float k=fx.y,s=ph*.5; q.z+=k*k*.14*sin(s); q.x+=k*.09*cos(s); m.y-=k*.5*sin(s)*sign(p.y)*m.z; }
 else if(uKind==3){ float c=sin(ph*.55-p.x*1.6); q.yz*=1.+.13*c*fx.y*step(fx.x,.001); q.x+=.03*c; if(fx.x>0.){ q.y+=.085*fx.x*sin(ph*.4-fx.x*5.+p.z*9.); q.z+=.06*fx.x*cos(ph*.36-fx.x*4.+p.y*9.); } }
 else if(uKind==4){ if(fx.y>.5){ vec3 c=arm(fx.x,fx.y,ph,D.z),t=normalize(arm(fx.x+.02,fx.y,ph,D.z)-arm(fx.x-.02,fx.y,ph,D.z)),s=normalize(vec3(-t.y,t.x,0.)); vec3 u=cross(t,s); q=c+s*p.y+u*p.z; m=s*n.y+u*n.z+t*n.x; } else { float b=1.+.035*sin(ph*1.3); q*=b; } }
 float l=E.w; if(l!=0.){ float c=cos(l),s=sin(l); q=vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s); m=vec3(m.x*c+m.z*s,m.y,m.z*c-m.x*s); }
 float c=cos(B.y),s=sin(B.y); q=vec3(q.x,q.y*c+q.z*s,q.z*c-q.y*s); m=vec3(m.x,m.y*c+m.z*s,m.z*c-m.y*s);
 c=cos(B.x);s=sin(B.x); q=vec3(q.x*c-q.y*s,q.x*s+q.y*c,q.z); m=vec3(m.x*c-m.y*s,m.x*s+m.y*c,m.z);
 vec3 P=A.xyz+q*A.w; if(uCast.w>0.) P-=uSun*(P.z-uCast.z)/uSun.z;
 vP=P; vN=m; vU=uv; vL=p.xy; vC=C; vD=D; vT=E.rgb; gl_Position=uVP*vec4(P,1.); }`
const LIT = `uniform vec3 uSun; uniform vec3 uSky; uniform vec3 uWater; uniform vec3 uKey; uniform float uTime; uniform float uMetal; uniform sampler2D uCaus;
float caus(vec2 w){ return min(texture(uCaus,w*.0021+vec2(uTime*.013,uTime*.009)).r,texture(uCaus,w*.0026+vec2(-uTime*.011,uTime*.015)+.37).r); }
vec3 env(vec3 r){ float k=r.y*.6+r.x*-.35+r.z*.55; vec3 e=mix(uWater*.35,uSky*1.5,smoothstep(-.5,.9,k)); e+=vec3(1.5,1.45,1.25)*smoothstep(.93,.985,dot(r,normalize(uSun+vec3(0,0,.3)))); return e+.35*smoothstep(.1,.0,abs(r.y+.25)); }
vec3 light(vec3 c,vec3 N,vec3 P,float gloss,float ca){ vec3 V=vec3(0,0,1),L=normalize(uSun); float d=max(0.,(dot(N,L)+.25)/1.25); vec3 o=c*(uSky*(.42+.3*N.y+.12*N.z)+uKey*d*(1.+ca*1.1)); vec3 h=normalize(L+V); o+=uKey*pow(max(0.,dot(N,h)),mix(16.,70.,gloss))*gloss*.8; o+=uSky*pow(1.-max(0.,N.z),2.6)*.42*(.35+c); return o; }`
const FS = H + `precision mediump sampler2DArray;
in vec3 vP; in vec3 vN; in vec2 vU; in vec2 vL; flat in vec4 vC; flat in vec4 vD; flat in vec3 vT; out vec4 o; uniform sampler2DArray uTex; uniform float uFloor;
${LIT}${NOISE}
void main(){ vec3 N=normalize(vN); if(N.z<0.) N=-N; vec3 c=texture(uTex,vec3(vU,vC.x)).rgb; c*=c; c*=vT;
 ${ROUGH}
 float ca=uFloor>0.?0.:caus(vP.xy), gl=.45+uMetal*.3;
 if(vC.w>0.){ float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(.42,.17,.01),vec3(1.,.74,.16),smoothstep(.0,.55,l)); gl=1.; }
 float hot=vC.y; if(hot>0.){ float k=.55+.45*smoothstep(.3,.7,noise(vL*17.)); c=mix(c,vec3(.85,.05,.03),hot*k*.8); }
 if(vD.x>0.){ c=mix(c,vec3(.42,.78,1.),.62*vD.x); gl=1.; }
 vec3 k=light(c,N,vP,gl,ca); if(uMetal>0.||vC.w>0.){ vec3 e=env(reflect(vec3(0,0,-1),N)); float m=max(uMetal,vC.w*.7); k=mix(k,k*.5+e*mix(vec3(1),c*1.6,.75)*.75,m*.75); }
 if(vD.x>0.) k+=vec3(.5,.8,1.)*pow(1.-N.z,2.)*.5*vD.x;
 k+=c*vD.w; if(vC.w>0.) k+=vec3(1.,.8,.3)*pow(max(0.,sin(vP.x*.03+vP.y*.02-uTime*3.)),24.)*.8;
 k=mix(k,vec3(1.2,1.15,1.),vC.z*.55);
 float dp=clamp(-vP.z/${DEEP}.,0.,1.); if(uFloor>0.) k=mix(k,uWater*.75,.2+.3*dp)*.92;
 o=vec4(k/(1.+max(max(k.r,k.g),k.b)*.22),1.); o.rgb=sqrt(max(o.rgb,0.)); o*=vD.y; }`
const CAST = H + `out vec4 o; void main(){ o=vec4(1); }`
const QVS = H + `out vec2 u; void main(){ u=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(u*2.-1.,0,1); }`
// 烘沙底：沙纹、坑洼、珊瑚的影子
const SAND = H + `in vec2 u; out vec4 o; uniform vec2 uHalf; uniform sampler2D uMask; uniform vec3 uA; uniform vec3 uB; uniform float uSeed; ${LIT}${NOISE}
float ht(vec2 p){ p+=uSeed; float w=fbm(p*.004)*9.; return fbm(p*.0045)*46.+sin(p.x*.05+p.y*.085+w)*2.6*smoothstep(.3,.6,noise(p*.006))+fbm(p*.045)*5.; }
void main(){ vec2 p=(u*2.-1.)*uHalf; float e=2.,h=ht(p); vec3 N=normalize(vec3(h-ht(p+vec2(e,0)),h-ht(p+vec2(0,e)),e*1.5));
 float k=smoothstep(.32,.7,fbm((p+uSeed)*.0026)); vec3 c=mix(uB,uA,k)*(.86+.28*noise(p*.6)); c=mix(c,c*vec3(1.25,1.15,1.),step(.965,hash(floor(p*.35))));
 float s=0.; for(int i=0;i<16;i++){ float a=float(i)*2.4,r=sqrt(float(i)/16.)*.011; s+=texture(uMask,u+vec2(cos(a),sin(a)*1.7)*r).r; } s/=16.;
 vec3 l=light(c,N,vec3(p,0),.04,0.); l*=1.-.62*s; l=mix(l,uWater*.7,.42+.2*(1.-k)); l*=1.-.3*length((u-.5)*vec2(1.,.7)); o=vec4(sqrt(l/(1.+max(max(l.r,l.g),l.b)*.22)),1); }`
const FLOOR = H + `in vec2 u; out vec4 o; uniform sampler2D uBake; uniform sampler2D uMask; uniform vec2 uHalf; uniform float uWide; uniform sampler2D uNext; uniform vec2 uCut; ${LIT}
void main(){ vec2 w=vec2(sin(u.y*19.+uTime*1.1)+sin(u.y*41.-uTime*1.7+u.x*9.),cos(u.x*23.+uTime*1.3)+cos(u.x*37.-uTime*.9))*.0011; vec2 v=.5+(u+w-.5)*uWide; float cx=u.x*uCut.y+(1.-uCut.y)*.5; float cut=smoothstep(uCut.x-.02,uCut.x-.24,cx); vec3 c=mix(texture(uBake,v).rgb,texture(uNext,v).rgb,cut);
 float s=0.; for(int i=0;i<12;i++){ float a=float(i)*2.4,r=sqrt((float(i)+.5)/12.)*.012; s+=texture(uMask,u+w+vec2(cos(a),sin(a)*1.7)*r).r; } s/=12.;
 float k=caus((u*2.-1.)*uHalf); k=k*k; c*=.82+k*.36*(1.-s); c+=uKey*vec3(.6,.9,1.)*k*.035*(1.-s); c=mix(c,c*(uWater*.9+.12),.62*s); o=vec4(c,1); }`
const SVS = H + `
layout(location=0) in vec2 p; layout(location=4) in vec4 A; layout(location=5) in vec4 B; layout(location=6) in vec4 C; uniform mat4 uVP; out vec2 u; flat out vec4 c; flat out float ad;
void main(){ float k=cos(B.y),s=sin(B.y); vec2 q=p*vec2(A.w,B.x); q=vec2(q.x*k-q.y*s,q.x*s+q.y*k); gl_Position=uVP*vec4(A.xyz+vec3(q,0),1.); float i=B.z; u=(vec2(mod(i,8.),floor(i/8.))+vec2(p.x+.5,.5-p.y)*.98+.01)/8.; c=C; ad=B.w; }`
const SFS = H + `in vec2 u; flat in vec4 c; flat in float ad; uniform sampler2D uAt; out vec4 o; void main(){ vec4 t=texture(uAt,u); o=vec4(t.rgb*c.rgb*c.a,t.a*c.a*(1.-ad)); }`
// 最上面一层：光束、暗角、鱼潮的浪、冰霜、墨汁、警报
const OVER = H + `in vec2 u; out vec4 o; uniform float uTime; uniform float uAsp; uniform vec4 uFx; uniform vec3 uSky; uniform float uWave; uniform vec2 uInk; ${NOISE}
void main(){ vec2 p=vec2(u.x*uAsp,u.y); vec3 a=vec3(0); float d=0.; float r=p.x+p.y*-.42+.25; float ray=noise(vec2(r*5.,uTime*.13))*noise(vec2(r*13.+4.,uTime*.21+3.)); a+=uSky*pow(ray,1.6)*.55*smoothstep(-.1,1.1,u.y);
 vec2 q=(u-.5)*vec2(1.,1.); float v=dot(q,q); d=smoothstep(.16,.62,v)*.5;
 float ed=smoothstep(.12,.5,v); if(uFx.x>0.){ float f=fbm(p*14.)*.6+fbm(p*39.)*.4; float k=smoothstep(.62-.4*ed,1.-.35*ed,f+ed*.65)*uFx.x; a+=vec3(.75,.92,1.)*k*.75; d=max(d,k*.6); }
 if(uFx.y>0.){ float k=smoothstep(.1,.5,v)*uFx.y*(.6+.4*sin(uTime*7.)); a+=vec3(.75,.05,.03)*k; d=max(d,k*.6); }
 if(uInk.x>0.){ float n=fbm(p*3.2+vec2(uTime*.05,-uTime*.03))+.45*fbm(p*8.-uTime*.06); float k=smoothstep(1.02-uInk.x*.55,1.2-uInk.x*.35,n+.12*sin(p.x*3.+uInk.y)); a=mix(a,vec3(.018,.012,.035),k); d=mix(d,1.,k*.93); }
 if(uWave>-1.){ float x=u.x*(uFx.z)+(1.-uFx.z)*.5; float n=noise(vec2(p.y*6.,uTime*1.4))*.09+noise(vec2(p.y*21.,uTime*3.))*.03; float e=x-uWave+n; float f=smoothstep(.0,-.02,e)*smoothstep(-.4,-.02,e); float g=f*(.45+.55*noise(vec2(e*60.,p.y*26.-uTime*2.)))+smoothstep(.03,0.,abs(e+.012)); a=a*(1.-g)+vec3(.86,.97,1.)*g; d=max(d,g*.92); }
 a+=vec3(1.)*uFx.w; o=vec4(a,d); }`

/** 小图：光晕、环、网、泡、星、烟、光柱、雪花、数字 */
export const CELL = { glow: 0, ring: 1, net: 2, bubble: 3, star: 4, smoke: 5, beam: 6, snow: 7, bolt: 8, cross: 9, lock: 10, streak: 11 }
const digits = '0123456789+×'
export const DIGIT = Object.fromEntries([...digits].map((c, i) => [c, 16 + i]))
function atlas(make) {
  const c = make(1024, 1024), g = c.getContext('2d'), S = 128, TAU = Math.PI * 2
  const cell = (i, f) => { g.save(); g.translate(i % 8 * S + 64, (i >> 3) * S + 64); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round'; f(); g.restore() }
  const soft = (r, stops) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([t, a]) => q.addColorStop(t, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-62, -62, 124, 124) }
  cell(0, () => soft(61, [[0, 1], [.12, .75], [.35, .28], [.7, .06], [1, 0]]))
  cell(1, () => soft(61, [[0, 0], [.7, 0], [.86, .9], [.93, .5], [1, 0]]))
  cell(2, () => { // 网：放射线 + 一圈圈下坠的弧
    const n = 12; g.lineWidth = 1.8; for (let i = 0; i < n; i++) { const a = i / n * TAU; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); g.stroke() }
    for (let k = 1; k <= 5; k++) { const r = k * 11.2; g.lineWidth = k === 5 ? 3 : 1.6; g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, b = (i - .5) / n * TAU, q = r * .87; i ? g.quadraticCurveTo(Math.cos(b) * q, Math.sin(b) * q, Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(r, 0) } g.stroke() }
    for (let i = 0; i < n; i++) { const a = i / n * TAU; g.beginPath(); g.arc(Math.cos(a) * 57, Math.sin(a) * 57, 3.6, 0, TAU); g.fill() } })
  cell(3, () => { soft(52, [[0, .06], [.75, .16], [.92, .7], [1, 0]]); g.beginPath(); g.ellipse(-17, -20, 10, 6, -.7, 0, TAU); g.fillStyle = '#fff'; g.fill() })
  cell(4, () => { soft(30, [[0, .9], [.4, .25], [1, 0]]); g.fillStyle = '#fff'; for (const [r, w, o] of [[60, 5, 0], [30, 4, .785]]) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + o; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a + 1.57) * w, Math.sin(a + 1.57) * w); g.lineTo(Math.cos(a - 1.57) * w, Math.sin(a - 1.57) * w); g.fill() } })
  cell(5, () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 24 : 0; g.save(); g.translate(Math.cos(a) * r, Math.sin(a) * r); const q = g.createRadialGradient(0, 0, 0, 0, 0, 34); q.addColorStop(0, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 34, 0, TAU); g.fill(); g.restore() } })
  cell(6, () => { const q = g.createLinearGradient(0, -60, 0, 60); [[0, 0], [.3, .22], [.42, .9], [.5, 1], [.58, .9], [.7, .22], [1, 0]].forEach(([t, a]) => q.addColorStop(t, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-64, -60, 128, 120) })
  cell(7, () => { g.lineWidth = 5; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 54); g.moveTo(-13, 46); g.lineTo(0, 33); g.lineTo(13, 46); g.moveTo(-10, 28); g.lineTo(0, 18); g.lineTo(10, 28); g.stroke() } })
  cell(8, () => { const q = g.createLinearGradient(0, -60, 0, 60); [[0, 0], [.42, .16], [.485, 1], [.515, 1], [.58, .16], [1, 0]].forEach(([t, a]) => q.addColorStop(t, `rgba(255,255,255,${a})`)); g.fillStyle = q; g.fillRect(-64, -60, 128, 120) })
  cell(9, () => { g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 36, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(0, 26); g.lineTo(0, 54); g.stroke() } g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill() })
  cell(11, () => { const q = g.createLinearGradient(-60, 0, 60, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.beginPath(); g.moveTo(-60, 0); g.quadraticCurveTo(20, -17, 50, -15); g.arc(48, 0, 15, -1.57, 1.57); g.quadraticCurveTo(20, 17, -60, 0); g.fill() })
  g.font = '900 96px "Arial Rounded MT Bold","Trebuchet MS",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  ;[...digits].forEach((ch, i) => cell(16 + i, () => { g.lineJoin = 'round'; g.lineWidth = 19; g.strokeStyle = '#4a2402'; g.strokeText(ch, 0, 6); g.fillStyle = '#fff'; g.fillText(ch, 0, 6) }))
  return c
}
/** 水光纹：能首尾相接的格子图 */
function caustic(n = 256) {
  let s = 77; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, P = Array.from({ length: 34 }, () => [r(), r()]), d = new Uint8Array(n * n)
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n + .014 * Math.sin(y / n * 12.566), v = y / n + .014 * Math.sin(x / n * 18.85); let a = 9, b = 9
    for (const [p, q] of P) { let i = Math.abs(u - p) % 1, j = Math.abs(v - q) % 1; i = Math.min(i, 1 - i); j = Math.min(j, 1 - j); const e = Math.sqrt(i * i + j * j); if (e < a) { b = a; a = e } else if (e < b) b = e }
    const k = Math.max(0, 1 - (b - a) * 15); d[y * n + x] = 255 * Math.min(1, k * k * .85 + .12 + .3 * a)
  }
  return d
}
// 三片海的颜色：沙亮处、沙暗处、水、天光、阳光、珊瑚
const PAL = [
  { a: [.76, .72, .5], b: [.05, .4, .56], water: [.01, .36, .62], sky: [.52, .92, 1.18], key: [1.05, 1, .84], coral: [[1, .36, .3], [1, .62, .2], [.95, .35, .62], [.98, .82, .35], [.55, .42, .95], [.3, .8, .66]] },
  { a: [.62, .42, .5], b: [.2, .15, .38], water: [.17, .1, .4], sky: [.8, .66, 1.15], key: [1.08, .82, .72], coral: [[1, .42, .5], [.62, .36, 1], [1, .6, .36], [.36, .62, 1], [1, .42, .85], [.98, .8, .55]] },
  { a: [.52, .58, .34], b: [.06, .27, .24], water: [.01, .24, .23], sky: [.5, 1, .85], key: [.98, 1.05, .74], coral: [[.98, .75, .2], [.2, .75, .5], [1, .45, .3], [.6, .9, .35], [.25, .65, .85], [.92, .92, .7]] },
]
const KIND = { manta: 1, turtle: 2, jelly: 3, kraken: 4 }

export class Gfx {
  constructor(canvas, make = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('webgl2')
    this.canvas = canvas; this.make = make
    this.p = { main: this.program(VS, FS), cast: this.program(VS, CAST), sand: this.program(QVS, SAND), floor: this.program(QVS, FLOOR), sprite: this.program(SVS, SFS), over: this.program(QVS, OVER) }
    this.mesh = {}; this.inst = gl.createBuffer(); const all = meshes()
    for (const k in all) {
      const vao = gl.createVertexArray(), { v, ix } = all[k]; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW)
      ;[[3, 0], [3, 12], [2, 24], [2, 32]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o) })
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); for (let i = 4; i < 9; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, IN * 4, (i - 4) * 16); gl.vertexAttribDivisor(i, 1) }
      this.mesh[k] = { vao, n: ix.length, a: new Float32Array(IN * 16), c: 0 }
    }
    // 贴图
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGBA8, 256, 256, LAYERS.length)
    paint(make).forEach((c, i) => gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, 256, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, c)); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    for (const a of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, a, gl.CLAMP_TO_EDGE)
    this.at = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas(make)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    this.ca = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.ca); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, caustic()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    // 小图用的方片
    this.sp = { vao: gl.createVertexArray(), b: gl.createBuffer(), a: new Float32Array(12 * 1500), n: 0 }; gl.bindVertexArray(this.sp.vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, this.sp.b); for (let i = 4; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, (i - 4) * 16); gl.vertexAttribDivisor(i, 1) }
    this.none = gl.createVertexArray(); this.sea = 0; this.size = [0, 0, 0, 0]
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name) } return { p, u }
  }
  target(w, h, fmt, old) {
    const gl = this.gl; if (old) { gl.deleteTexture(old.t); gl.deleteFramebuffer(old.f) } const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }
  }
  /** pw ph 像素；w h 游戏里的宽高 */
  resize(pw, ph, w, h) {
    if (this.size.join() === [pw, ph, w, h].join()) return
    this.size = [pw, ph, w, h]; this.canvas.width = pw; this.canvas.height = ph; const gl = this.gl
    this.mask = this.target(Math.max(1, pw >> 2), Math.max(1, ph >> 2), gl.RGBA8, this.mask); this.bakeT = this.target(pw, ph, gl.RGBA8, this.bakeT); this.bakeN = this.target(pw, ph, gl.RGBA8, this.bakeN); this.view(); this.bake()
  }
  /** 镜头正对 w×h 的画面；wide 放大一圈（烘海底时留边） */
  view(sx = 0, sy = 0, wide = 1) {
    const [, , w, h] = this.size, n = 200, f = 3200, k = 1 / wide, P = new Float32Array([2 * CAM / w * k, 0, 0, 0, 0, 2 * CAM / h * k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]), V = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -sx, -sy, -CAM, 1])
    return this.VP = mul4(P, V)
  }
  /** 放一个模型：游戏坐标 x y（y 向下），z 往上，a 游戏里的朝向 */
  put(k, x, y, z, s, o = {}) {
    const m = this.mesh[k], [, , w, h] = this.size; if ((m.c + 1) * IN > m.a.length) { const b = new Float32Array(m.a.length * 2); b.set(m.a); m.a = b }
    m.a.set([x - w / 2, h / 2 - y, z, s, -(o.a ?? 0), o.roll ?? 0, o.phase ?? 0, o.bend ?? 0, o.layer ?? layer[k] ?? 0, o.hurt ?? 0, o.flash ?? 0, o.gold ?? 0, o.ice ?? 0, o.alpha ?? 1, o.puff ?? 0, o.glow ?? 0, ...(o.tint ?? [1, 1, 1]), o.lean ?? 0], m.c++ * IN)
  }
  sprite(cell, x, y, sx, sy, rot, col, alpha = 1, add = 1, z = 90) {
    const s = this.sp, [, , w, h] = this.size; if (s.n < 1500) s.a.set([x - w / 2, h / 2 - y, z, sx, sy, -rot, cell, add, col[0], col[1], col[2], alpha], s.n++ * 12)
  }
  draw(prog, list, set) {
    const gl = this.gl; gl.useProgram(prog.p); gl.uniformMatrix4fv(prog.u.uVP, false, this.VP); set(prog.u)
    for (const k of list) { const m = this.mesh[k]; if (!m.c) continue; gl.uniform1i(prog.u.uKind, KIND[k] ?? (FISH[k] ? 0 : 5)); if (prog.u.uMetal) gl.uniform1f(prog.u.uMetal, /gun|base|coin|bullet/.test(k) ? 1 : 0); gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.bufferData(gl.ARRAY_BUFFER, m.a.subarray(0, m.c * IN), gl.DYNAMIC_DRAW); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, m.c) }
  }
  bind(i, t, u, kind) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(kind ?? gl.TEXTURE_2D, t); gl.uniform1i(u, i) }
  look(u, t) { const gl = this.gl, c = PAL[this.sea]; gl.uniform3fv(u.uSun, SUN); if (u.uSky) gl.uniform3fv(u.uSky, c.sky); if (u.uWater) gl.uniform3fv(u.uWater, c.water); if (u.uKey) gl.uniform3fv(u.uKey, c.key); if (u.uTime) gl.uniform1f(u.uTime, t); if (u.uCaus) this.bind(3, this.ca, u.uCaus) }
  quad(p, set) { const gl = this.gl; gl.useProgram(p.p); set(p.u); gl.bindVertexArray(this.none); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  shadows(list) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.mask.f); gl.viewport(0, 0, this.mask.w, this.mask.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); this.draw(this.p.cast, list, u => { gl.uniform4f(u.uCast, 0, 0, -DEEP, 1); gl.uniform3fv(u.uSun, SUN) }) }
  /** 换一片海：摆珊瑚，烘成一张图 */
  bake(sea = this.sea, into = this.bakeT) {
    const was = this.sea; this.sea = sea; const gl = this.gl, [pw, ph, w, h] = this.size, c = PAL[sea], decor = ['rock', 'brain', 'stag', 'tubes', 'table', 'anem', 'grass', 'star', 'shell'], wide = 1.06
    let s = 4321 + sea * 999; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(r() * a.length)]
    for (const k in this.mesh) this.mesh[k].c = 0
    const F = 1 + DEEP / CAM, W = w * F, Hh = h * F, at = (x, y) => [w / 2 + (x - .5) * W, h / 2 + (y - .5) * Hh], tint = (c, k) => c.map(v => v * k)
    // 一丛一丛沿着边上长，中间留空给鱼
    const spots = [[.03, .1], [.16, .0], [.36, .02], [.6, -.01], [.82, .03], [.98, .12], [1., .42], [.97, .72], [.84, .97], [.66, 1.01], [.31, 1.0], [.13, .95], [.02, .74], [0, .4]]
    for (const [u, v] of spots) {
      const [cx, cy] = at(u + (r() - .5) * .05, v + (r() - .5) * .05), big = .8 + r() * .5, n = 9 + Math.floor(r() * 5), base = pick(c.coral)
      for (let i = 0; i < n; i++) {
        const a = r() * 6.283, d = Math.sqrt(r()) * 165 * big, x = cx + Math.cos(a) * d * 1.3, y = cy + Math.sin(a) * d, out = Math.atan2(y - h / 2, x - w / 2), k = i < 3 ? 'rock' : pick(['brain', 'stag', 'stag', 'tubes', 'table', 'anem', 'anem', 'grass', 'grass', 'rock'])
        const size = { rock: 110 + r() * 130, brain: 80 + r() * 70, stag: 120 + r() * 70, tubes: 95 + r() * 60, table: 130 + r() * 80, anem: 90 + r() * 50, grass: 110 + r() * 70 }[k] * (.75 + .35 * big)
        this.put(k, x, y, -DEEP + (k === 'rock' ? 4 : 10), size, { a: k === 'rock' ? r() * 6 : out + (r() - .5) * .8, lean: k === 'rock' ? 0 : .25 + r() * .3, layer: 0, tint: k === 'rock' ? tint(c.b.map((v, i) => v * .6 + c.a[i] * .35), 1.1 + r() * .5) : k === 'grass' ? tint(sea === 1 ? [.5, .3, .6] : [.25, .62, .2], .9 + r() * .5) : tint(r() < .45 ? base : pick(c.coral), 1.15) })
      }
    }
    for (let i = 0; i < 26; i++) { const [x, y] = at(.1 + r() * .8, .12 + r() * .74), k = pick(['star', 'shell', 'shell', 'rock', 'rock', 'grass']); this.put(k, x, y, -DEEP + 1, { star: 46, shell: 26, rock: 24, grass: 46 }[k] * (.7 + r() * .7), { a: r() * 6.283, lean: k === 'grass' ? .3 : 0, layer: 0, tint: k === 'rock' ? tint(c.b, 1.3) : k === 'grass' ? [.25, .5, .25] : tint(pick(c.coral), 1.1) }) }
    this.view(0, 0, wide); this.shadows(decor); gl.disable(gl.CULL_FACE)
    // 用多重采样烘，珊瑚边缘才干净
    const ms = gl.createFramebuffer(), rb = [gl.createRenderbuffer(), gl.createRenderbuffer()], sm = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, ms)
    ;[[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([f, a], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, rb[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, f, pw, ph); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, rb[i]) })
    gl.viewport(0, 0, pw, ph); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST)
    this.quad(this.p.sand, u => { this.look(u, 0); this.bind(1, this.mask.t, u.uMask); gl.uniform2f(u.uHalf, W / 2 * wide, Hh / 2 * wide); gl.uniform3fv(u.uA, c.a); gl.uniform3fv(u.uB, c.b); gl.uniform1f(u.uSeed, sea * 777) })
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); this.draw(this.p.main, decor, u => { this.look(u, 0); gl.uniform4f(u.uCast, 0, 0, 0, 0); gl.uniform1f(u.uFloor, 1); this.bind(0, this.tex, u.uTex, gl.TEXTURE_2D_ARRAY) })
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, into.f); gl.blitFramebuffer(0, 0, pw, ph, 0, 0, pw, ph, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.deleteFramebuffer(ms); rb.forEach(b => gl.deleteRenderbuffer(b)); this.wide = 1 / wide
    for (const k in this.mesh) this.mesh[k].c = 0
    if (into !== this.bakeT) this.sea = was
  }
  /** 浪过去了，正式换成新的海 */
  turn(sea) { if (this.sea === sea) return; [this.bakeT, this.bakeN] = [this.bakeN, this.bakeT]; this.sea = sea }
  /** 把一条鱼放进这一帧 */
  fish(f, o = {}) {
    const K = FISH[f.k], gone = o.fade ?? 0, z = f.boss ? -20 : (170 - f.len) * .16 + (f.id % 7) * 3
    this.put(f.k, f.x, f.y, z + gone * 60, f.len * (1 - gone * .75) * (o.scale ?? 1), { a: f.a + (o.spin ?? 0), roll: K.roll * Math.cos(f.a) + (o.twist ?? 0), phase: f.phase, bend: K.bend * (o.wag ?? 1), hurt: f.boss ? 0 : Math.max(0, 1 - f.hp / f.max) * .72, flash: f.flash * (f.boss ? .28 : .68), gold: f.gold ? 1 : 0, ice: o.ice ?? 0, puff: f.boss ? f.open : /puffer|bomb/.test(f.k) ? f.puff : 0, glow: f.boss ? .12 + f.open * .25 : f.k === 'jelly' ? .5 : f.k === 'eel' ? .25 : f.k === 'frost' ? .25 : f.k === 'neon' ? .4 : f.k === 'squid' ? .15 : f.k === 'spark' ? .5 : 0, alpha: f.k === 'jelly' ? .82 : 1 })
  }
  /** 给模型拍张照（透明底），界面上的图都从这里来。两倍大小画完再缩，边缘才干净 */
  portrait(k, o = {}) {
    const gl = this.gl, keep = this.size, w = 440, h = 280, W = w * 2, Hh = h * 2, t = this.target(W, Hh, gl.RGBA8), rb = gl.createRenderbuffer(), px = new Uint8Array(W * Hh * 4), big = this.make(W, Hh), x = big.getContext('2d'), img = x.createImageData(W, Hh), K = FISH[k]
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, Hh); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb)
    this.size = [W, Hh, w, h]; this.view(); const tall = { angel: .8, tang: .62, manta: 1.05, turtle: 1, lion: .76, jelly: .62, kraken: 1.4, bomb: .78, puffer: .74, frost: .74, angler: .74, clown: .6, seahorse: 1.05, mola: 1.22, flying: .95, chest: .72, parrot: .62, whale: .66, squid: .62, shrimp: .62, butter: .76, crab: .98, nautilus: .76, lobster: .62, dragon: .78, sawfish: .52, coel: .66, jaws: .66, plesio: .66, spark: 1 }[k] ?? .5, s = o.size ?? Math.min(405, 256 / tall)
    gl.viewport(0, 0, W, Hh); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND)
    this.put(k, w / 2 + (o.x ?? 0), h / 2 + (o.y ?? 0), 0, s, { roll: K?.roll ?? 0, phase: 1.2, bend: (K?.bend ?? 0) * .7, puff: k === 'kraken' ? 1 : 0, glow: .12, ...o }); this.draw(this.p.main, [k], u => { this.look(u, 0); gl.uniform4f(u.uCast, 0, 0, 0, 0); gl.uniform1f(u.uFloor, 0); this.bind(0, this.tex, u.uTex, gl.TEXTURE_2D_ARRAY) }); this.mesh[k].c = 0
    gl.readPixels(0, 0, W, Hh, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let y = 0; y < Hh; y++) img.data.set(px.subarray((Hh - 1 - y) * W * 4, (Hh - y) * W * 4), y * W * 4); x.putImageData(img, 0, 0)
    gl.deleteFramebuffer(t.f); gl.deleteTexture(t.t); gl.deleteRenderbuffer(rb); this.size = keep; const c = this.make(w, h), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(big, 0, 0, w, h); return c
  }
  render(o) {
    const gl = this.gl, [pw, ph, w, h] = this.size, all = Object.keys(this.mesh), swim = Object.keys(FISH), solid = all.filter(k => k !== 'jelly')
    this.view(o.shake?.[0] ?? 0, o.shake?.[1] ?? 0); this.shadows(swim)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, pw, ph); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT)
    const F = 1 + DEEP / CAM; this.quad(this.p.floor, u => { this.look(u, o.time); this.bind(0, this.bakeT.t, u.uBake); this.bind(1, this.mask.t, u.uMask); this.bind(2, this.bakeN.t, u.uNext); gl.uniform2f(u.uCut, o.wave ?? -9, o.dir ?? 1); gl.uniform2f(u.uHalf, w / 2 * F, h / 2 * F); gl.uniform1f(u.uWide, this.wide) })
    gl.enable(gl.DEPTH_TEST); const set = u => { this.look(u, o.time); gl.uniform4f(u.uCast, 0, 0, 0, 0); gl.uniform1f(u.uFloor, 0); this.bind(0, this.tex, u.uTex, gl.TEXTURE_2D_ARRAY) }
    this.draw(this.p.main, solid, set); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.draw(this.p.main, ['jelly'], set)
    gl.disable(gl.DEPTH_TEST)
    this.quad(this.p.over, u => { gl.uniform1f(u.uTime, o.time); gl.uniform1f(u.uAsp, w / h); gl.uniform3fv(u.uSky, PAL[this.sea].sky); gl.uniform4f(u.uFx, o.ice ?? 0, o.alarm ?? 0, o.dir ?? 1, o.white ?? 0); gl.uniform1f(u.uWave, o.wave ?? -9); gl.uniform2f(u.uInk, o.ink ?? 0, 0) })
    const s = this.sp; if (s.n) { gl.useProgram(this.p.sprite.p); gl.uniformMatrix4fv(this.p.sprite.u.uVP, false, this.VP); this.bind(0, this.at, this.p.sprite.u.uAt); gl.bindVertexArray(s.vao); gl.bindBuffer(gl.ARRAY_BUFFER, s.b); gl.bufferData(gl.ARRAY_BUFFER, s.a.subarray(0, s.n * 12), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.n); s.n = 0 }
    gl.disable(gl.BLEND); for (const k of all) this.mesh[k].c = 0
  }
}

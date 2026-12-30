// 小型 3D 渲染器（WebGL2，无外部库）：实例化的几何体、一盏投影子的顶灯、若干点光、雾、辉光。
const V3 = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }, mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
}
export { V3 }

// —— 矩阵（列主序 4×4） ——
const mul4 = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s } return o }
const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]) }
const ortho = (s, n, f) => new Float32Array([1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1])
const lookAt = (e, t, up = [0, 1, 0]) => { const z = V3.norm(V3.sub(e, t)), x = V3.norm(V3.cross(up, z)), y = V3.cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V3.dot(x, e), -V3.dot(y, e), -V3.dot(z, e), 1]) }

// —— 几何体：每个都是单位大小，靠实例矩阵拉伸 ——
function lathe(profile, seg = 20) {
  const v = [], ix = [], n = profile.length
  for (let j = 0; j < n; j++) {
    const p = profile[Math.max(0, j - 1)], q = profile[Math.min(n - 1, j + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); v.push(profile[j][0] * c, profile[j][1], profile[j][0] * s, dy / l * c, -dx / l, dy / l * s) }
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
  return { v, ix }
}
const flat = pts => pts.flatMap((p, i) => i ? [[p[0], p[1]], [p[0], p[1]]] : [p]) // 留出硬边
function box() {
  const v = [], ix = []
  for (const [n, u, w] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) {
    const o = v.length / 6
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) v.push(...[0, 1, 2].map(i => (n[i] + u[i] * a + w[i] * b) / 2), ...n)
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3)
  }
  return { v, ix }
}
const sphere = (seg, rows, from = -.5, to = .5) => lathe(Array.from({ length: rows + 1 }, (_, i) => { const a = (from + (to - from) * i / rows) * Math.PI; return [Math.max(1e-4, Math.cos(a)), Math.sin(a)] }), seg)
const SHAPES = {
  box: box(), ball: sphere(18, 12),
  // 圆柱、圆台：y 从 0 到 1
  rod: lathe([[1e-4, 0], [1, 0], [1, 0], [1, 1], [1, 1], [1e-4, 1]], 14),
  taper: lathe([[1e-4, 0], [1, 0], [1, 0], [.62, 1], [.62, 1], [1e-4, 1]], 16),
  // 坐着的身子：肚子鼓，肩膀圆
  torso: lathe([[1e-4, 0], [.86, .01], [1, .16], [1.02, .34], [.95, .55], [.84, .74], [.66, .88], [.36, .97], [1e-4, 1]], 20),
  bowl: lathe([[1e-4, 0], [.4, 0], [.46, .08], [.8, .42], [1, 1], [.94, 1], [.72, .46], [1e-4, .2]], 20),
  plate: lathe([[1e-4, 0], [.6, 0], [1, 1], [.95, 1], [.6, .4], [1e-4, .4]], 24),
  bottle: lathe([[1e-4, 0], [1, 0], [1, .03], [1, .55], [.85, .64], [.36, .74], [.33, .95], [.42, .96], [.42, 1], [1e-4, 1]], 14),
  glass: lathe([[1e-4, 0], [.62, 0], [.66, .05], [1, 1], [.9, 1], [.56, .1], [1e-4, .1]], 14),
  lantern: lathe([[.3, 0], [.34, .05], [.72, .14], [.96, .32], [1, .5], [.96, .68], [.72, .86], [.34, .95], [.3, 1]], 18),
  canopy: lathe([[1, 0], [.93, .3], [.72, .66], [.4, .9], [1e-4, 1]], 8),
  quad: { v: [-.5, -.5, 0, 0, 0, 1, .5, -.5, 0, 0, 0, 1, .5, .5, 0, 0, 0, 1, -.5, .5, 0, 0, 0, 1], ix: [0, 1, 2, 0, 2, 3] },
}
export const MAT = { plain: 0, cloth: 1, floor: 2, wall: 3, wood: 4, skin: 5, knit: 6, gloss: 7, text: 8, tile: 9, metal: 10 }
const STRIDE = 20 // 每个实例 20 个数：3×4 矩阵、颜色+材质、附加

/** 一堆要画的东西 */
export class Batch {
  constructor() { this.lists = {}; for (const k in SHAPES) this.lists[k] = { a: new Float32Array(STRIDE * 64), n: 0 } }
  clear() { for (const k in this.lists) this.lists[k].n = 0 }
  /** X Y Z 是三根带长度的轴，o 是原点；e = [自发光, 光泽, …] */
  put(shape, X, Y, Z, o, col, mat = 0, e = [0, .2, 0, 0]) {
    const l = this.lists[shape]
    if ((l.n + 1) * STRIDE > l.a.length) { const b = new Float32Array(l.a.length * 2); b.set(l.a); l.a = b }
    l.a.set([X[0], Y[0], Z[0], o[0], X[1], Y[1], Z[1], o[1], X[2], Y[2], Z[2], o[2], col[0], col[1], col[2], mat, e[0], e[1], e[2] ?? 0, e[3] ?? 0], l.n++ * STRIDE)
  }
  box(x, y, z, w, h, d, col, mat, e) { this.put('box', [w, 0, 0], [0, h, 0], [0, 0, d], [x, y, z], col, mat, e) }
  ball(p, r, col, mat, e, ry = r, rz = r) { this.put('ball', [r, 0, 0], [0, ry, 0], [0, 0, rz], p, col, mat, e) }
  up(shape, p, r, h, col, mat, e, rz = r) { this.put(shape, [r, 0, 0], [0, h, 0], [0, 0, rz], p, col, mat, e) }
  /** 两点之间的一段 */
  seg(a, b, r, col, mat, e, shape = 'rod') {
    const d = V3.sub(b, a), n = V3.norm(d), s = V3.norm(V3.cross(Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0], n)), t = V3.cross(n, s)
    this.put(shape, V3.mul(s, r), d, V3.mul(t, r), a, col, mat, e)
  }
  limb(a, b, r, col, mat, e, r2 = r) { this.seg(a, b, r, col, mat, e); this.ball(a, r, col, mat, e); this.ball(b, r2, col, mat, e) }
}

const COMMON = `#version 300 es
precision highp float; precision highp int;`
const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.1+7.)*.28+noise(p*4.3+3.)*.17;}`
const VS = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n;
layout(location=2) in vec4 a; layout(location=3) in vec4 b; layout(location=4) in vec4 c; layout(location=5) in vec4 col; layout(location=6) in vec4 ext;
uniform mat4 uVP; out vec3 vP; out vec3 vN; out vec3 vL; flat out vec4 vC; flat out vec4 vE;
void main(){ vec4 q=vec4(p,1.); vP=vec3(dot(a,q),dot(b,q),dot(c,q));
 vec3 s=vec3(a.x*a.x+b.x*b.x+c.x*c.x,a.y*a.y+b.y*b.y+c.y*c.y,a.z*a.z+b.z*b.z+c.z*c.z); vec3 m=n/max(s,vec3(1e-6));
 vN=vec3(dot(a.xyz,m),dot(b.xyz,m),dot(c.xyz,m)); vL=p; vC=col; vE=ext; gl_Position=uVP*vec4(vP,1.); }`
const FS = COMMON + `precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec3 vL; flat in vec4 vC; flat in vec4 vE; out vec4 o;
uniform vec3 uEye; uniform vec4 uLp[14]; uniform vec4 uLc[14]; uniform vec4 uLk[14]; uniform vec4 uUnder; uniform vec4 uRing; uniform int uLn; uniform mat4 uSM; uniform sampler2DShadow uS; uniform sampler2D uT;
uniform vec3 uFog; uniform float uFogD; uniform float uDark; uniform float uTime; uniform vec3 uAmb;
${NOISE}
float shade(vec3 P,vec3 N){ vec4 q=uSM*vec4(P+N*(3.+7.*(1.-abs(N.y))),1.); vec3 s=q.xyz*.5+.5; if(s.x<.0||s.x>1.||s.y<0.||s.y>1.||s.z>1.) return 1.; float r=0.; for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) r+=texture(uS,vec3(s.xy+vec2(x,y)*.0011,s.z-.0016)); return r/9.; }
void main(){
 int m=int(vC.w+.5); vec3 N=normalize(vN),V=normalize(uEye-vP); if(dot(N,V)<0.) N=-N;
 vec3 c=vC.rgb; float glow=vE.x,gloss=vE.y; vec3 an=abs(N);
 vec2 uv=an.y>.6?vP.xz:an.x>.6?vP.zy:vP.xy;
 if(m==1){ float w=an.y>.6?0.:1.; float f=sin(uv.x*.16+noise(uv*.03)*5.); N=normalize(N+w*vec3(an.z>.6?f*.5:0.,0.,an.x>.6?f*.5:0.)); c*=.8+.2*fbm(uv*.05)+.12*f*w; c*=.94+.06*noise(uv*vec2(1.6,1.6)); if(w>.5&&vL.y<-.42) c=mix(c,vec3(.72,.5,.2),.7); }
 else if(m==2){ vec2 g=vP.xz/46.; vec2 k=floor(g),e=abs(fract(g)-.5); float ch=mod(k.x+k.y,2.); c=mix(c,c*.52,ch); c*=.78+.4*fbm(vP.xz*.021)+.1*hash(k); float gr=smoothstep(.485,.497,max(e.x,e.y)); c=mix(c,vec3(.05,.035,.03),gr*.8); gloss=.55*(1.-gr)*(.35+.65*noise(vP.xz*.03)); }
 else if(m==3){ float h=vP.y; c=h<150.?vec3(.17,.075,.055):vec3(.44,.34,.23); c*=.72+.45*fbm(uv*.012); c*=1.-.35*smoothstep(.55,.8,noise(vec2(uv.x*.02,h*.004))); if(abs(h-150.)<4.) c=vec3(.42,.28,.1); gloss=h<150.?.3:.05; }
 else if(m==4){ float g=fbm(vec2(uv.x*.02,uv.y*.35)); c*=.62+.6*g; gloss=.32; }
 else if(m==5){ float w=fbm(vL.xy*5.+vP.xz*.01); c*=.9+.16*w; }
 else if(m==6){ c*=.72+.3*step(.5,fract(vL.y*9.))+.12*sin(vL.x*40.); }
 else if(m==8){ vec4 t=texture(uT,mix(vE.xy,vE.zw,vec2(vL.x+.5,.5-vL.y))); if(t.a<.35) discard; c*=t.rgb; glow=.14; gloss=.05; }
 else if(m==9){ vec2 g=uv/22.; vec2 e=abs(fract(g)-.5); float gr=smoothstep(.45,.48,max(e.x,e.y)); c*=.8+.3*fbm(uv*.03)+.08*hash(floor(g)); c=mix(c,vec3(.12,.12,.1),gr*.7); gloss=.5; }
 float sh=shade(vP,normalize(vN)*sign(dot(vN,V)));
 vec3 L=uAmb*(.55+.45*N.y); vec3 S=vec3(0.);
 for(int i=0;i<uLn;i++){ vec3 d=uLp[i].xyz-vP; float r=length(d); float a=clamp(1.-r/uLp[i].w,0.,1.); a*=a; if(a<=0.) continue;
  // 形状：x 方向不穿墙；z>0 是电视那样的光束，z<0 是吊灯照出的一圈
  vec4 k=uLk[i]; if(k.x>-1e5){ a*=smoothstep(k.x-3.,k.x+3.,vP.x)*(1.-smoothstep(k.y-3.,k.y+3.,vP.x));
   if(k.z>0.){ float w=k.w+(uLp[i].x-vP.x)*k.z; a*=1.-smoothstep(w-12.,w+12.,abs(d.z)); if(vP.y<84.&&vP.x>uUnder.x&&vP.x<uUnder.y&&vP.z>uUnder.z&&vP.z<uUnder.w) a*=.04; }
   else if(k.z<0.){ float q=length(d.xz)*uLp[i].y/max(1.,uLp[i].y-vP.y); a*=mix(1.,.05,smoothstep(-k.z-14.,-k.z+14.,q)); } }
  d/=r; float nd=dot(N,d); float w=m==5?.45:m==1?.3:.12; nd=max(0.,(nd+w)/(1.+w)); float s=mix(1.,mix(.1,1.,sh),uLc[i].w); L+=uLc[i].rgb*nd*a*s; vec3 H=normalize(d+V); S+=uLc[i].rgb*pow(max(0.,dot(N,H)),mix(9.,70.,gloss))*gloss*a*s*(m==10?1.4:.7); }
 float rim=pow(1.-max(0.,dot(N,V)),3.); vec3 col=c*L+S*(m==10?c*1.6:vec3(.8))+c*rim*uAmb*1.2; if(glow>1.) col=c*glow; else col+=c*glow;
 float dk=smoothstep(uDark-70.,uDark+260.,vP.x); col*=dk;
 float D=length(uEye-vP); float fg=1.-exp(-pow(D/uFogD,1.7)); fg*=mix(1.,.72,smoothstep(0.,500.,vP.y)); col=mix(col,uFog*dk,fg);
 // 顶楼：黑暗从四周往饭桌收
 if(uRing.w>0.){ float q=length(vP.xz-uRing.xy)+44.*(noise(vP.xz*.017+uTime*.22)-.5); col*=1.-smoothstep(uRing.z-70.,uRing.z+120.,q); }
 o=vec4(col,1.); }`
const DEPTH_FS = COMMON + `void main(){}`
// 烟、蒸汽、光晕：总朝着镜头的软片
const PVS = COMMON + `
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 a; layout(location=3) in vec4 b;
uniform mat4 uVP; uniform vec3 uR; uniform vec3 uU; out vec2 q; out vec4 c; out float X;
void main(){ q=p.xy*2.; c=b; vec3 w=a.xyz+(uR*p.x+uU*p.y)*a.w; X=w.x; gl_Position=uVP*vec4(w,1.); }`
const PFS = COMMON + `in vec2 q; in vec4 c; in float X; uniform float uDark; out vec4 o; void main(){ float r=1.-dot(q,q); if(r<=0.) discard; r*=r; r*=smoothstep(uDark-70.,uDark+260.,X); o=vec4(c.rgb*r,c.a*r); }`
const QVS = COMMON + `out vec2 u; void main(){ u=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(u*2.-1.,0,1); }`
const BRIGHT = COMMON + `in vec2 u; uniform sampler2D t; out vec4 o; void main(){ vec3 c=texture(t,u).rgb; float l=max(c.r,max(c.g,c.b)); o=vec4(c*smoothstep(.75,1.6,l),1); }`
const BLUR = COMMON + `in vec2 u; uniform sampler2D t; uniform vec2 d; out vec4 o; void main(){ vec3 c=texture(t,u).rgb*.227; c+=(texture(t,u+d*1.38).rgb+texture(t,u-d*1.38).rgb)*.316; c+=(texture(t,u+d*3.23).rgb+texture(t,u-d*3.23).rgb)*.0703; o=vec4(c,1); }`
const FINAL = COMMON + `in vec2 u; uniform sampler2D t; uniform sampler2D g; uniform float uTime; uniform vec4 uFx; uniform float uAsp; out vec4 o; ${NOISE}
void main(){ vec3 c=texture(t,u).rgb+texture(g,u).rgb*.85; c*=1.5; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); c=pow(clamp(c,0.,1.),vec3(1./2.05));
 vec2 q=(u-.5)*vec2(min(1.4,uAsp)/1.2,1.); float v=smoothstep(.36-.14*uFx.x,.86,length(q)); c*=1.-v*(.72+.2*uFx.x); c.r+=v*uFx.x*.09;
 c+=(hash(u*vec2(913.,717.)+floor(uTime*uFx.z))-.5)*.035; c*=1.-uFx.y; o=vec4(c,1); }`

export class Stage3 {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('webgl2')
    this.canvas = canvas
    this.half = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float')
    gl.getExtension('OES_texture_float_linear')
    this.p = { main: this.program(VS, FS), depth: this.program(VS, DEPTH_FS), puff: this.program(PVS, PFS), bright: this.program(QVS, BRIGHT), blur: this.program(QVS, BLUR), last: this.program(QVS, FINAL) }
    this.mesh = {}
    for (const k in SHAPES) {
      const { v, ix } = SHAPES[k], vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer()
      gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW)
      for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12) }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW)
      for (let i = 2; i < 7; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1) }
      this.mesh[k] = { vao, n: ix.length, dyn: gl.createBuffer() }
    }
    this.puffs = { a: new Float32Array(8 * 512), n: 0, b: gl.createBuffer() }
    this.empty = gl.createVertexArray()
    // 影子
    this.sm = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.sm); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.sm, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE)
    this.size = [0, 0]
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p))
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = gl.getUniformLocation(p, name) }
    return { p, u }
  }
  texture(canvas) {
    const gl = this.gl; this.atlas = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.atlas)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  }
  /** 每层楼烤一份，换楼时换过来 */
  scene(batch, sheet) { this.bake(batch); this.texture(sheet); return { fixed: this.fixed, atlas: this.atlas } }
  use(s) { this.fixed = s.fixed; this.atlas = s.atlas }
  /** 不动的东西按 x 排好序，只画镜头附近的一段 */
  bake(batch) {
    const gl = this.gl; this.fixed = {}
    for (const k in batch.lists) {
      const { a, n } = batch.lists[k]; if (!n) continue
      const rows = Array.from({ length: n }, (_, i) => a.subarray(i * STRIDE, (i + 1) * STRIDE)), reach = r => Math.abs(r[0]) + Math.abs(r[1]) + Math.abs(r[2])
      // 特别长的（地面、墙）永远画
      rows.sort((p, q) => (reach(p) > 600 ? -1e9 : p[3]) - (reach(q) > 600 ? -1e9 : q[3]))
      const data = new Float32Array(n * STRIDE); rows.forEach((r, i) => data.set(r, i * STRIDE))
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
      this.fixed[k] = { b, xs: rows.map(r => r[3]), big: rows.filter(r => reach(r) > 600).length }
    }
  }
  puff(p, size, col, alpha = 0) { const s = this.puffs; if (s.n < 512) s.a.set([p[0], p[1], p[2], size, col[0], col[1], col[2], alpha], s.n++ * 8) }
  attrs(from) { for (let i = 0; i < 5; i++) this.gl.vertexAttribPointer(2 + i, 4, this.gl.FLOAT, false, STRIDE * 4, (from * STRIDE + i * 4) * 4) }
  geometry(batch, lo, hi, first) {
    const gl = this.gl
    for (const k in this.mesh) {
      const m = this.mesh[k], f = this.fixed?.[k], d = batch.lists[k]
      gl.bindVertexArray(m.vao)
      const run = (from, n) => { if (n > 0) { this.attrs(from); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n) } }
      if (f) {
        gl.bindBuffer(gl.ARRAY_BUFFER, f.b); run(0, f.big)
        let a = f.big, b = f.xs.length; while (a < b && f.xs[a] < lo) a++; while (b > a && f.xs[b - 1] > hi) b--
        run(a, b - a)
      }
      if (d.n) { gl.bindBuffer(gl.ARRAY_BUFFER, m.dyn); if (first) gl.bufferData(gl.ARRAY_BUFFER, d.a.subarray(0, d.n * STRIDE), gl.DYNAMIC_DRAW); run(0, d.n) }
    }
  }
  resize(w, h) {
    if (this.size[0] === w && this.size[1] === h) return
    const gl = this.gl, F = this.half ? gl.RGBA16F : gl.RGBA8; this.size = [w, h]; this.canvas.width = w; this.canvas.height = h
    for (const t of this.tex ?? []) gl.deleteTexture(t); for (const f of this.fbo ?? []) gl.deleteFramebuffer(f); for (const r of this.rb ?? []) gl.deleteRenderbuffer(r)
    this.tex = []; this.fbo = []; this.rb = []
    const target = (tw, th) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, tw, th); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); this.tex.push(t); this.fbo.push(f); return { t, f, w: tw, h: th } }
    this.main = target(w, h); this.b1 = target(w >> 2 || 1, h >> 2 || 1); this.b2 = target(w >> 2 || 1, h >> 2 || 1)
    const f = gl.createFramebuffer(), s = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); gl.bindFramebuffer(gl.FRAMEBUFFER, f); this.fbo.push(f); this.ms = f
    for (const [fmt, at] of [[F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); this.rb.push(r) }
  }
  /** cam {eye, at, fov, near, far}；o {lights, sun, fog, fogD, dark, amb, doubt, black, time, still} */
  render(batch, cam, o) {
    const gl = this.gl, [w, h] = this.size, { p } = this, lo = Math.min(cam.eye[0], cam.at[0]) - 900, hi = Math.max(cam.eye[0], cam.at[0]) + 2300
    const VP = mul4(persp(cam.fov, w / h, cam.near, cam.far), lookAt(cam.eye, cam.at))
    // 顶灯的影子：跟着孩子走，对齐到格子避免闪
    const S = o.span, c = [Math.round(o.focus[0] / 4) * 4, 0, 0], SM = mul4(ortho(S, 10, 1500), lookAt([c[0] - 90, 900, 70], [c[0], 0, 0], [1, 0, 0]))
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p.depth.p); gl.uniformMatrix4fv(p.depth.u.uVP, false, SM); this.geometry(batch, c[0] - S - 200, c[0] + S + 200, true)
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.ms); gl.viewport(0, 0, w, h); gl.clearColor(...o.fog, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    const u = p.main.u; gl.useProgram(p.main.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uSM, false, SM); gl.uniform3fv(u.uEye, cam.eye)
    const L = o.lights.slice().sort((a, b) => V3.len(V3.sub(a.p, o.focus)) - a.r * .4 - V3.len(V3.sub(b.p, o.focus)) + b.r * .4).slice(0, 14), lp = new Float32Array(56), lc = new Float32Array(56), lk = new Float32Array(56)
    L.forEach((l, i) => { lp.set([...l.p, l.r], i * 4); lc.set([...l.c, l.s ?? 1], i * 4); lk.set(l.k ?? [-1e6, 0, 0, 0], i * 4) })
    gl.uniform4fv(u.uLk, lk); gl.uniform4fv(u.uUnder, o.under ?? [0, 0, 0, 0]); gl.uniform4fv(u.uRing, o.ring ?? [0, 0, 0, 0])
    gl.uniform4fv(u.uLp, lp); gl.uniform4fv(u.uLc, lc); gl.uniform1i(u.uLn, L.length); gl.uniform3fv(u.uFog, o.fog); gl.uniform1f(u.uFogD, o.fogD); gl.uniform1f(u.uDark, Math.max(-1e5, o.dark)); gl.uniform3fv(u.uAmb, o.amb); if (u.uTime) gl.uniform1f(u.uTime, o.time)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.sm); gl.uniform1i(u.uS, 0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.atlas); gl.uniform1i(u.uT, 1)
    this.geometry(batch, lo, hi, false)
    if (this.puffs.n) {
      const q = p.puff.u, F = V3.norm(V3.sub(cam.at, cam.eye)), R = V3.norm(V3.cross(F, [0, 1, 0])), U = V3.cross(R, F), m = this.mesh.quad
      gl.useProgram(p.puff.p); gl.uniformMatrix4fv(q.uVP, false, VP); gl.uniform3fv(q.uR, R); gl.uniform3fv(q.uU, U); gl.uniform1f(q.uDark, Math.max(-1e5, o.dark))
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false)
      gl.bindVertexArray(m.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.puffs.b); gl.bufferData(gl.ARRAY_BUFFER, this.puffs.a.subarray(0, this.puffs.n * 8), gl.DYNAMIC_DRAW)
      for (let i = 0; i < 5; i++) gl.vertexAttribPointer(2 + i, 4, gl.FLOAT, false, 32, i === 1 ? 16 : 0)
      gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, this.puffs.n); gl.depthMask(true); gl.disable(gl.BLEND); this.puffs.n = 0
    }
    // 辉光和冲洗
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.main.f); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(this.empty); gl.activeTexture(gl.TEXTURE0)
    const pass = (prog, from, to, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? w, to?.h ?? h); gl.useProgram(prog.p); gl.bindTexture(gl.TEXTURE_2D, from.t); gl.uniform1i(prog.u.t, 0); set?.(prog.u); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    pass(p.bright, this.main, this.b1)
    for (const s of [1, 2.2]) { pass(p.blur, this.b1, this.b2, u => gl.uniform2f(u.d, s / this.b1.w, 0)); pass(p.blur, this.b2, this.b1, u => gl.uniform2f(u.d, 0, s / this.b1.h)) }
    pass(p.last, this.main, null, u => { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.b1.t); gl.uniform1i(u.g, 1); gl.activeTexture(gl.TEXTURE0); gl.uniform1f(u.uTime, o.time); gl.uniform4f(u.uFx, o.doubt, o.black, o.still ? 0 : 14, 0); gl.uniform1f(u.uAsp, w / h) })
  }
}

let one
/** 一块画布只开一个渲染器，三楼往上共用 */
export const shared = canvas => (one ??= new Stage3(canvas))

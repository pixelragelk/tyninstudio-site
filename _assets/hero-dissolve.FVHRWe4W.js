import{M as e,Q as t,St as n,Tt as r,V as i,bt as ee,d as a,dt as o,ft as s,j as c,l as te,n as ne,tt as re,u as l}from"./three.module.B3lWnTBW.js";var ie={slides:[],interval:6e3,duration:2200,autoplay:!0,maxDPR:2,maxDPRMobile:1.5,maxPixels:42e5,maxPixelsMobile:2e6,maxTextureSize:4096,maxTextureSizeMobile:2560,adaptiveQuality:!0,edge:.16,flow:.14,chromatic:.012,noiseScale:1.35,kenBurns:.05,grain:.022,background:`#0a0a0b`,idleFps:30,insertBefore:void 0,className:``,respectReducedMotion:!0,onChange:null,onReady:null},ae=`
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`,oe=`
uniform sampler2D uTex0;
uniform sampler2D uTex1;
uniform float uProgress;
uniform float uTime;
uniform float uAspect;
uniform float uAspect0;
uniform float uAspect1;
uniform float uScale0;
uniform float uScale1;
uniform float uSeed;
uniform float uEdge;
uniform float uFlow;
uniform float uChroma;
uniform float uGrain;
uniform float uNoiseScale;
uniform vec2 uDir;
varying vec2 vUv;

// --- Simplex noise 3D (Ashima Arts / Stefan Gustavson, MIT) ---
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float sum = 0.0;
  float amp = 0.5;
  for (int i = 0; i < NOISE_OCTAVES; i++) {
    sum += amp * snoise(p);
    p = p * 2.03 + vec3(17.1, 9.2, 3.7);
    amp *= 0.5;
  }
  return sum / (1.0 - exp2(-float(NOISE_OCTAVES)));
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// object-fit: cover, plus an optional slow zoom about the centre
vec2 cover(vec2 uv, float texAspect, float zoom) {
  float r = uAspect / texAspect;
  vec2 s = r > 1.0 ? vec2(1.0, 1.0 / r) : vec2(r, 1.0);
  return (uv - 0.5) * s / zoom + 0.5;
}

void main() {
  vec2 uv = vUv;
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 61.7) - 0.5) * uGrain;

  // Idle: a single texture fetch.
  if (uProgress < 0.0005) {
    gl_FragColor = vec4(texture2D(uTex0, cover(uv, uAspect0, uScale0)).rgb + grain, 1.0);
    return;
  }

  vec2 p = (uv - 0.5) * vec2(uAspect, 1.0) * uNoiseScale;
  float t = uTime * 0.12;

  // Liquid reveal field: fbm blobs blended with a directional sweep.
  float n = fbm(vec3(p + uSeed, t));
  float field = clamp(n * 0.85 + 0.5, 0.0, 1.0);
  float sweep = clamp(dot(uv - 0.5, uDir) + 0.5, 0.0, 1.0);
  field = mix(field, sweep, 0.35);

  // Flow vector used to push the two images around while they trade places.
  vec2 flow = vec2(
    snoise(vec3(p * 0.8 + 3.1 - uSeed, t * 1.4 + 7.0)),
    snoise(vec3(p * 0.8 - 5.7 + uSeed, t * 1.4 + 19.0))
  );

  float w  = uEdge;
  float ch = uChroma * 2.0;
  float tt = mix(-w - ch, 1.0 + w + ch, uProgress);

  // One mask per channel -> a thin coloured fringe riding the dissolve front.
  float revR = smoothstep(field - w, field + w, tt + ch);
  float revG = smoothstep(field - w, field + w, tt);
  float revB = smoothstep(field - w, field + w, tt - ch);

  float e = 4.0 * revG * (1.0 - revG);          // 0 at both ends, 1 on the front

  vec2 disp = flow * uFlow * (1.0 + e * 0.6);
  vec2 uvA = uv + disp * revG;                  // outgoing image drifts away
  vec2 uvB = uv - disp * (1.0 - revG);          // incoming image settles in
  vec2 off = flow * uChroma * e * 0.5;          // RGB split along the flow

  vec3 a = vec3(
    texture2D(uTex0, cover(uvA + off, uAspect0, uScale0)).r,
    texture2D(uTex0, cover(uvA,       uAspect0, uScale0)).g,
    texture2D(uTex0, cover(uvA - off, uAspect0, uScale0)).b
  );
  vec3 b = vec3(
    texture2D(uTex1, cover(uvB + off, uAspect1, uScale1)).r,
    texture2D(uTex1, cover(uvB,       uAspect1, uScale1)).g,
    texture2D(uTex1, cover(uvB - off, uAspect1, uScale1)).b
  );

  vec3 col = mix(a, b, vec3(revR, revG, revB));
  col *= 1.0 - 0.07 * e;                        // faint depth shading on the front

  gl_FragColor = vec4(col + grain, 1.0);
}`,u=(e,t,n)=>Math.min(n,Math.max(t,e)),se=e=>e<.5?4*e*e*e:1-(-2*e+2)**3/2,ce=e=>1-(1-e)*(1-e),le=2.399963229728653;function ue(e){return typeof e==`string`?document.querySelector(e):e instanceof Element?e:null}function d(e){return e.type?e.type:/\.(mp4|webm|mov|m4v|ogv)(\?.*)?$/i.test(e.src||``)?`video`:`image`}function f(e){try{return new URL(e,location.href).origin===location.origin}catch{return!1}}function de(e){return new Promise((t,n)=>{let r=new Image;f(e)||(r.crossOrigin=`anonymous`),r.decoding=`async`,r.onload=()=>{(r.decode?r.decode():Promise.resolve()).catch(()=>{}).then(()=>t(r))},r.onerror=()=>n(Error(`Failed to load image: `+e)),r.src=e})}function fe(e){return new Promise((t,n)=>{let r=document.createElement(`video`);r.muted=!0,r.defaultMuted=!0,r.loop=!0,r.playsInline=!0,r.autoplay=!1,r.preload=`auto`,f(e)||(r.crossOrigin=`anonymous`),r.disablePictureInPicture=!0,r.setAttribute(`muted`,``),r.setAttribute(`playsinline`,``),r.setAttribute(`webkit-playsinline`,``),r.addEventListener(`loadedmetadata`,()=>{r.play().catch(()=>{})},{once:!0}),r.addEventListener(`loadeddata`,()=>t(r),{once:!0}),r.addEventListener(`error`,()=>n(Error(`Failed to load video: `+e)),{once:!0}),r.src=e,r.load()})}function pe(e){let t=document.createElement(`canvas`);t.width=t.height=1;let n=t.getContext(`2d`);return n.fillStyle=e,n.fillRect(0,0,1,1),new te(t)}function p(te,f={}){let p=ue(te),m={...ie,...f},h=(m.slides||[]).filter(e=>e&&e.src),g={next(){},prev(){},goTo(){},play(){},pause(){},resize(){},getIndex:()=>0,destroy(){}};if(!p||h.length===0)return console.warn(`[hero-dissolve] Missing container or slides.`),g;let _=window.matchMedia(`(pointer: coarse)`).matches,v=m.respectReducedMotion&&window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,y;try{y=new ne({antialias:!1,alpha:!1,depth:!1,stencil:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!1})}catch(e){console.warn(`[hero-dissolve] WebGL unavailable, using static fallback.`,e);let t=h[0],n=d(t)===`video`?t.poster:t.src;return n&&(p.style.backgroundImage=`url(${JSON.stringify(String(n))})`,p.style.backgroundSize=`cover`,p.style.backgroundPosition=`center`),g}y.setClearColor(new a(m.background),1);let b=y.domElement;b.setAttribute(`aria-hidden`,`true`),Object.assign(b.style,{position:`absolute`,inset:`0`,width:`100%`,height:`100%`,display:`block`,opacity:`0`,transition:`opacity 900ms ease`}),getComputedStyle(p).position===`static`&&(p.style.position=`relative`),p.style.overflow=`hidden`,p.style.background=m.background,m.className&&(b.className=m.className),p.insertBefore(b,m.insertBefore===void 0?p.firstChild:m.insertBefore);let me=Math.min(_?m.maxTextureSizeMobile:m.maxTextureSize,y.capabilities.maxTextureSize),he=Math.min(4,y.capabilities.getMaxAnisotropy()),ge=new o,_e=new t(-1,1,1,-1,0,1),x=pe(m.background),S={uTex0:{value:x},uTex1:{value:x},uProgress:{value:0},uTime:{value:0},uAspect:{value:1},uAspect0:{value:16/9},uAspect1:{value:16/9},uScale0:{value:1},uScale1:{value:1},uSeed:{value:0},uEdge:{value:u(m.edge,.03,.5)},uFlow:{value:v?0:m.flow},uChroma:{value:v?0:m.chromatic},uGrain:{value:m.grain},uNoiseScale:{value:m.noiseScale},uDir:{value:new n(1,0)}},ve=new s({vertexShader:ae,fragmentShader:oe,uniforms:S,defines:{NOISE_OCTAVES:_?3:4},depthTest:!1,depthWrite:!1}),ye=new re(2,2),be=new i(ye,ve);be.frustumCulled=!1,ge.add(be);let C=h.map(e=>({def:e,type:d(e),texture:null,aspect:16/9,video:null,ready:!1,failed:!1,promise:null,playPending:!1}));function xe(t,n){if(t.video)return;let r=n.naturalWidth||n.width,i=n.naturalHeight||n.height,a=n,o=Math.min(1,me/Math.max(r,i));if(o<1){let e=document.createElement(`canvas`);e.width=Math.max(1,Math.round(r*o)),e.height=Math.max(1,Math.round(i*o)),e.getContext(`2d`).drawImage(n,0,0,e.width,e.height),a=e}let s=new ee(a);s.generateMipmaps=!0,s.minFilter=e,s.magFilter=c,s.wrapS=s.wrapT=l,s.anisotropy=he,s.needsUpdate=!0,y.initTexture&&y.initTexture(s),t.texture&&t.texture.dispose(),t.texture=s,t.aspect=r/i,t.ready=!0}function Se(e,t){let n=new r(t);n.minFilter=c,n.magFilter=c,n.generateMipmaps=!1,n.wrapS=n.wrapT=l,e.texture&&e.texture.dispose(),e.texture=n,e.video=t,e.aspect=t.videoWidth&&t.videoHeight?t.videoWidth/t.videoHeight:e.aspect,e.ready=!0,X()}function w(e){return e.promise||=(async()=>{try{if(e.type===`video`){let t=fe(e.def.src).then(t=>Se(e,t));if(t.catch(()=>{}),e.def.poster)try{xe(e,await de(e.def.poster))}catch{}e.ready||await t}else xe(e,await de(e.def.src))}catch(t){e.failed=!0,console.warn(`[hero-dissolve]`,t.message)}return e})(),e.promise}function T(e){for(let t=1;t<C.length;t++){let n=(e+t)%C.length;if(!C[n].failed)return n}return-1}let Ce=e=>e>=0&&C[e].texture||x,E=e=>{if(e<0)return 16/9;let t=C[e];return t.video&&t.video.videoWidth&&t.video.videoHeight?t.video.videoWidth/t.video.videoHeight:t.aspect},D=0,O=-1,k=null,A=null,j=!1,M=0,N=0,P=0,F=0,I=0,L=0,R=0,z=!!m.autoplay&&C.length>1,we=!0,Te=!document.hidden,B=!1,V=!1,H=!1,U=0,W=0,G=1e9,K=1,q=0,J=0;function Y(){let e=Math.floor(p.clientWidth),t=Math.floor(p.clientHeight);if(e<2||t<2)return;let n=_?m.maxDPRMobile:m.maxDPR,r=_?m.maxPixelsMobile:m.maxPixels,i=Math.sqrt(r/(e*t)),ee=u(Math.min(window.devicePixelRatio||1,n,i)*K,Math.min(.75,i),n);y.setPixelRatio(ee),y.setSize(e,t,!1),S.uAspect.value=e/t,H&&Q()}function X(){for(let e=0;e<C.length;e++){let t=C[e],n=t.video;if(!n)continue;let r=H&&(e===D||j&&e===O);r&&n.paused?t.playPending||(t.playPending=!0,n.play().catch(()=>{}).then(()=>{t.playPending=!1})):!r&&!n.paused&&n.pause(),r&&t.texture&&!(`requestVideoFrameCallback`in n)&&n.readyState>=2&&(t.texture.needsUpdate=!0)}}function Ee(e){if(j||e===D||e<0||!C[e].ready)return;let t=D;O=e,j=!0,M=0,N=0,P=0,L=0,R++,b.style.opacity=`1`;let n=R*le;S.uDir.value.set(Math.cos(n),Math.sin(n)),S.uSeed.value=R*13.37;let r=C[e].video;if(r)try{r.currentTime=0}catch{}typeof m.onChange==`function`&&m.onChange(e,t),p.dispatchEvent(new CustomEvent(`hero:change`,{bubbles:!0,detail:{index:e,from:t}}))}function De(){D=O,O=-1,j=!1,N=0,I=L,P=0,S.uProgress.value=0;let e=T(D);if(e!==-1&&w(C[e]),k!==null){let e=k;k=null,Z(e)}}function Z(e){if(V)return;let t=(e%C.length+C.length)%C.length;j?k=t:t!==D&&(A=t,w(C[t]).then(()=>{!V&&A===t&&!j&&C[t].ready&&Ee(t)}))}function Q(){let e=v?0:m.kenBurns,t=m.interval+m.duration;S.uTex0.value=Ce(D),S.uTex1.value=Ce(j?O:D),S.uAspect0.value=E(D),S.uAspect1.value=E(j?O:D),S.uScale0.value=1+e*ce(u(I/t,0,1)),S.uScale1.value=1+e*ce(u(L/t,0,1)),S.uProgress.value=j?se(N):0,S.uTime.value=F,y.render(ge,_e)}function Oe(e){if(U=0,!H)return;U=requestAnimationFrame(Oe);let t=Math.min(e-W,100);if(W=e,F+=t/1e3,I+=t,j)L+=t,M+=t,N=Math.min(M/m.duration,1),m.adaptiveQuality&&K>.6&&(q+=t,++J>=40&&(q/J>26&&(K*=.85,Y()),q=0,J=0));else if(z&&(P+=t,P>=m.interval)){let e=T(D);e===-1?P=0:C[e].ready?Ee(e):w(C[e])}X(),!j&&(G+=t,G<1e3/m.idleFps-2)||(G=0,Q(),j&&N>=1&&De())}function $(){let e=we&&Te&&!B&&!V;e!==H&&(H=e,H?(W=performance.now(),G=1e9,q=0,J=0,U=requestAnimationFrame(Oe)):(cancelAnimationFrame(U),U=0),X())}let ke=new IntersectionObserver(e=>{we=e[e.length-1].isIntersecting,$()},{threshold:0});ke.observe(p);let Ae=new ResizeObserver(Y);Ae.observe(p);let je=()=>{Te=!document.hidden,$()};document.addEventListener(`visibilitychange`,je);let Me=e=>{e.preventDefault(),B=!0,$()},Ne=()=>{B=!1,Y(),$()};b.addEventListener(`webglcontextlost`,Me),b.addEventListener(`webglcontextrestored`,Ne),Y(),$(),w(C[0]).then(()=>{if(!V){if(C[0].ready&&(G=1e9,Q()),b.style.opacity=C[0].ready?`1`:`0`,typeof m.onReady==`function`&&m.onReady(),C[0].failed){let e=T(0);e!==-1&&Z(e)}else{let e=T(0);e!==-1&&w(C[e])}}});function Pe(){if(!V){V=!0,H=!1,cancelAnimationFrame(U),ke.disconnect(),Ae.disconnect(),document.removeEventListener(`visibilitychange`,je),b.removeEventListener(`webglcontextlost`,Me),b.removeEventListener(`webglcontextrestored`,Ne);for(let e of C)e.texture&&e.texture.dispose(),e.video&&(e.video.pause(),e.video.removeAttribute(`src`),e.video.load());x.dispose(),ye.dispose(),ve.dispose(),y.dispose(),y.forceContextLoss(),b.remove()}}return{next:()=>Z(D+1),prev:()=>Z(D-1),goTo:Z,play(){z=C.length>1,P=0},pause(){z=!1},resize:Y,getIndex:()=>j?O:D,destroy:Pe}}export{p as default,p as init};
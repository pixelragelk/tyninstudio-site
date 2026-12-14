import{$ as e,Ct as t,c as n,d as r,dt as i,ft as a,gt as o,n as s,rt as c,s as l,z as u}from"./three.module.B3lWnTBW.js";var d={count:16e3,countMobile:7e3,shape:`house`,width:7.2,depth:.9,color:`#f1e9dc`,accent:`#d9a566`,size:2.2,opacity:.92,duration:3600,radius:1.6,push:1,parallax:1,gyro:!0,burst:!0,autoStart:!0,threshold:.3,background:null,maxDPR:2,maxDPRMobile:1.5,seed:11,respectReducedMotion:!0},f=`
uniform float uTime;
uniform float uProgress;
uniform float uPixelRatio;
uniform float uSize;
uniform float uRef;
uniform float uRadius;
uniform float uPush;
uniform float uBurst;
uniform vec3  uSpread;
uniform vec3  uMouse;      // xy = world position, z = strength 0..1

attribute vec3 aDust;      // scattered position in -1..1 space
attribute vec4 aRand;

varying float vAlpha;
varying float vAccent;

void main() {
  // per-particle staggered formation
  float delay = aRand.w * 0.45;
  float t = clamp((uProgress - delay) / 0.55, 0.0, 1.0);
  t = t * t * (3.0 - 2.0 * t);

  float ph = uTime * (0.35 + aRand.z * 0.5);
  vec3 drift = vec3(
    sin(ph + aRand.y * 6.2831),
    cos(ph * 0.83 + aRand.x * 6.2831),
    sin(ph * 0.61 + aRand.z * 6.2831)
  );

  vec3 dust = aDust * uSpread + drift * 0.32;
  vec3 pos = mix(dust, position + drift * 0.012, t);

  // curved flight path so particles arc in rather than travel in straight lines
  vec3 swirl = vec3(sin(aRand.x * 6.2831), cos(aRand.y * 6.2831), sin(aRand.z * 6.2831)) * 1.1;
  pos += swirl * (t * (1.0 - t));

  // cursor: push away, with a little tangential swirl and depth scatter
  vec2 dm = pos.xy - uMouse.xy;
  float d = length(dm);
  float f = (1.0 - smoothstep(0.0, uRadius, d)) * uMouse.z;
  vec2 n = dm / (d + 0.001);
  pos.xy += n * f * uPush * (0.35 + aRand.x * 0.65) * 0.55;
  pos.xy += vec2(-n.y, n.x) * f * uPush * 0.18 * (aRand.y - 0.5);
  pos.z  += f * uPush * (aRand.y - 0.35) * 0.9;

  // press-to-burst
  vec3 dir = normalize(vec3(position.xy * 0.35, 0.0) + (aRand.xyz - 0.5) * 2.0 + vec3(0.0, 0.0, 0.001));
  pos += dir * uBurst * (0.6 + aRand.x * 2.0) * 1.8;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  float sz = uSize * (0.6 + aRand.x * 0.9) * mix(0.75, 1.0, t);
  gl_PointSize = clamp(sz * uPixelRatio * (uRef / -mv.z), 1.0, 48.0);

  vAlpha = mix(0.3, 1.0, t) * (0.5 + aRand.y * 0.5);
  vAccent = step(0.9, aRand.z);
}`,ee=`
uniform vec3  uColor;
uniform vec3  uAccent;
uniform float uOpacity;
varying float vAlpha;
varying float vAccent;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float a = 1.0 - smoothstep(0.0, 0.5, length(c));
  a *= a;
  if (a < 0.01) discard;
  vec3 col = mix(uColor, uAccent, vAccent);
  gl_FragColor = vec4(col, a * vAlpha * uOpacity);
}`;function te(e,t,n){let r=t/1e3,i=n/600,a=e=>`rgb(${e},${e},${e})`;e.fillStyle=`#000`,e.fillRect(0,0,t,n),e.lineJoin=`miter`,e.lineWidth=4.6*r;let o=(t,n,o,s,c,l)=>{c!=null&&(e.fillStyle=a(c),e.fillRect(t*r,n*i,o*r,s*i)),l!=null&&(e.strokeStyle=a(l),e.strokeRect(t*r,n*i,o*r,s*i))};o(30,530,940,6,255,null),o(100,506,700,24,78,255),o(150,380,540,126,78,255),((t,n,o)=>{e.beginPath(),t.forEach(([t,n],a)=>a?e.lineTo(t*r,n*i):e.moveTo(t*r,n*i)),e.closePath(),e.fillStyle=a(n),e.fill(),e.strokeStyle=a(o),e.stroke()})([[110,506],[110,290],[340,226],[340,506]],78,255),o(340,262,520,118,78,255),o(322,240,570,16,255,null),o(838,380,10,126,255,null),o(372,296,440,52,20,170),o(380,410,270,82,20,170),o(150,330,26,150,20,170);for(let e=1;e<5;e++)o(380+e*54,410,4,82,255,null);for(let e=1;e<8;e++)o(372+e*55,296,3,52,190,null)}function ne(e,t,n){let r=t/1e3,i=n/600,a=e=>`rgb(${e},${e},${e})`;e.fillStyle=`#000`,e.fillRect(0,0,t,n),e.lineJoin=`miter`,e.lineWidth=4*r;let o=(t,n,o)=>{e.beginPath(),t.forEach(([t,n],a)=>a?e.lineTo(t*r,n*i):e.moveTo(t*r,n*i)),e.closePath(),n!=null&&(e.fillStyle=a(n),e.fill()),o!=null&&(e.strokeStyle=a(o),e.stroke())},s=(e,t,n,r,i,a)=>o([[e,t],[e+n,t],[e+n,t+r],[e,t+r]],i,a);s(40,522,920,5,255,null),o([[232,292],[398,178],[602,178],[768,292]],64,255);for(let e=1;e<6;e++){let t=178+e*19,n=(t-178)/114;s(398-166*n,t,204+332*n,1.6,150,null)}o([[452,236],[500,136],[548,236]],34,255),s(458,182,84,54,34,255),s(484,192,32,40,8,200),s(226,290,548,14,255,null),s(268,304,464,136,34,255),[[330,326],[400,326],[568,326],[638,326]].forEach(([e,t])=>{s(e,t,34,74,8,210),s(e+15.5,t,3,74,180,null)}),s(484,318,32,122,8,210),[292,420,566,694].forEach(e=>s(e,304,14,136,235,255)),s(250,440,500,10,255,null);for(let[e,t]of[[306,420],[434,470],[530,566],[580,694]]){s(e,408,t-e,4,220,null);for(let n=e+8;n<t-4;n+=11)s(n,412,2,28,150,null)}for(let e=0;e<4;e++)s(462-e*6,450+e*18,76+e*12,3,230,null);let c=(e,t,n)=>o([[e,t],[e+n*.55,t+90],[e+n*.5,470],[e+n*.2,518],[e-n*.2,518],[e-n*.5,470],[e-n*.55,t+90]],95,230);c(180,250,54),c(852,250,54),c(372,330,40),c(628,330,40)}function re(e){let t=e>>>0;return()=>{t=t+1831565813>>>0;let e=t;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}}function p(e,t,n,r,i){let a=document.createElement(`canvas`);a.width=640,a.height=384;let o=a.getContext(`2d`,{willReadFrequently:!0});(typeof e==`function`?e:e===`modern`?te:ne)(o,640,384);let s=o.getImageData(0,0,640,384).data,c=re(n),l=r*384/640,u=new Float32Array(t*3),d=0,f=0,ee=t*600;for(;d<t&&f<ee;){f++;let e=c()*640|0,t=c()*384|0;c()*255>s[(t*640+e)*4]||(u[d*3]=((e+c())/640-.5)*r,u[d*3+1]=(.5-(t+c())/384)*l,u[d*3+2]=(c()-.5)*i,d++)}if(d===0)return{positions:u,w:r,h:l*.5};for(let e=d;e<t;e++){let t=c()*d|0;u[e*3]=u[t*3]+(c()-.5)*.02,u[e*3+1]=u[t*3+1]+(c()-.5)*.02,u[e*3+2]=u[t*3+2]}let p=1/0,m=-1/0,h=1/0,g=-1/0;for(let e=0;e<t;e++){let t=u[e*3],n=u[e*3+1];t<p&&(p=t),t>m&&(m=t),n<h&&(h=n),n>g&&(g=n)}let _=(p+m)/2,v=(h+g)/2;for(let e=0;e<t;e++)u[e*3]-=_,u[e*3+1]-=v;return{positions:u,w:m-p,h:g-h}}var m=(e,t,n)=>Math.min(n,Math.max(t,e));function h(e){return typeof e==`string`?document.querySelector(e):e instanceof Element?e:null}function g(te,ne={}){let g=h(te),_={...d,...ne},v={form(){},scatter(){},burst(){},resize(){},destroy(){}};if(!g)return console.warn(`[dust-house] Container not found.`),v;let y=window.matchMedia(`(pointer: coarse)`).matches,b=_.respectReducedMotion&&window.matchMedia(`(prefers-reduced-motion: reduce)`).matches,x=y?_.countMobile:_.count,S;try{S=new s({antialias:!1,alpha:_.background===null,depth:!1,stencil:!1,powerPreference:y?`default`:`high-performance`})}catch(e){return console.warn(`[dust-house] WebGL unavailable.`,e),v}_.background===null?S.setClearColor(0,0):S.setClearColor(new r(_.background),1);let C=S.domElement;C.setAttribute(`aria-hidden`,`true`),Object.assign(C.style,{position:`absolute`,inset:`0`,width:`100%`,height:`100%`,display:`block`,pointerEvents:`none`}),getComputedStyle(g).position===`static`&&(g.style.position=`relative`),g.insertBefore(C,g.firstChild);let w=p(_.shape,x,_.seed,_.width,_.depth),T=re(_.seed*7919+13),E=new Float32Array(x*3),D=new Float32Array(x*4);for(let e=0;e<x;e++){let t=T()*2-1,n=T()*Math.PI*2,r=Math.cbrt(T()),i=Math.sqrt(1-t*t);E[e*3]=r*i*Math.cos(n),E[e*3+1]=r*i*Math.sin(n),E[e*3+2]=r*t,D[e*4]=T(),D[e*4+1]=T(),D[e*4+2]=T(),D[e*4+3]=T()}let O=new n;O.setAttribute(`position`,new l(w.positions,3)),O.setAttribute(`aDust`,new l(E,3)),O.setAttribute(`aRand`,new l(D,4)),O.boundingSphere=new o(new t,100);let k={uTime:{value:0},uProgress:{value:+!!b},uPixelRatio:{value:1},uSize:{value:_.size},uRef:{value:10},uRadius:{value:_.radius},uPush:{value:_.push},uBurst:{value:0},uSpread:{value:new t(4,3,3)},uMouse:{value:new t(0,0,0)},uColor:{value:new r(_.color)},uAccent:{value:new r(_.accent)},uOpacity:{value:_.opacity}},A=new a({vertexShader:f,fragmentShader:ee,uniforms:k,transparent:!0,depthTest:!1,depthWrite:!1}),j=new c(O,A);j.frustumCulled=!1;let ie=new i;ie.add(j);let M=new e(35,1,.1,100),N=4,P=3,F=+!!b,I=null,L=0,R=!1,ae=!document.hidden,z=!1,B=!1,V=!1,oe=!1,H=0,U=0,W={nx:.5,ny:.5,inside:!1},G={x:0,y:0,s:0},K={x:0,y:0},q={x:0,y:0,live:!1},J=0,Y=0;function X(){let e=Math.floor(g.clientWidth),t=Math.floor(g.clientHeight);if(e<2||t<2)return;let n=Math.min(window.devicePixelRatio||1,y?_.maxDPRMobile:_.maxDPR);S.setPixelRatio(n),S.setSize(e,t,!1);let r=e/t;M.aspect=r;let i=Math.tan(u.degToRad(M.fov/2)),a=1.3,o=Math.max(w.w*a*.5/(i*r),w.h*a*.5/i);M.position.set(0,0,o),M.near=o*.1,M.far=o*4,M.updateProjectionMatrix(),P=o*i,N=P*r,k.uRef.value=o,k.uPixelRatio.value=n,k.uSpread.value.set(N*1.02,P*1.02,o*.3),V||Z()}function Z(){k.uTime.value=L,k.uProgress.value=F,k.uBurst.value=J,k.uMouse.value.set(G.x,G.y,G.s),j.rotation.y=K.x*.32*_.parallax,j.rotation.x=-K.y*.18*_.parallax,j.position.x=K.x*.22*_.parallax,S.render(ie,M)}function se(e){if(H=0,!V||(H=requestAnimationFrame(se),y&&e-U<30))return;let t=Math.min((e-U)/1e3,.05);if(U=e,L+=t,I){let t=m((e-I.t0)/I.ms,0,1);F=I.from+(I.to-I.from)*t,t>=1&&(I=null)}let n=0,r=0;q.live?(n=q.x,r=q.y):W.inside&&(n=m(W.nx*2-1,-1,1),r=m(1-W.ny*2,-1,1)),n+=Math.sin(L*.23)*.22,r+=Math.cos(L*.17)*.14;let i=1-Math.exp(-t*3.2);K.x+=(n-K.x)*i,K.y+=(r-K.y)*i;let a=(W.nx*2-1)*N,o=(1-W.ny*2)*P,s=1-Math.exp(-t*9);G.x+=(a-G.x)*s,G.y+=(o-G.y)*s,G.s+=(+!!W.inside-G.s)*(1-Math.exp(-t*6));let c=Y>J?12:2.4;J+=(Y-J)*(1-Math.exp(-t*c)),Y===1&&J>.96&&(Y=0),Z()}function Q(){let e=!b&&R&&ae&&!z&&!B;e!==V&&(V=e,V?(U=performance.now(),H=requestAnimationFrame(se)):(cancelAnimationFrame(H),H=0))}function ce(e,t){b?(F=e,Z()):I={from:F,to:e,ms:Math.max(1,t),t0:performance.now()}}let le=(e=_.duration)=>ce(1,e),ue=(e=1600)=>ce(0,e),de=()=>{b||(Y=1)};function fe(e){if(e.pointerType===`touch`||!V)return;let t=g.getBoundingClientRect();t.width<1||t.height<1||(W.nx=(e.clientX-t.left)/t.width,W.ny=(e.clientY-t.top)/t.height,W.inside=W.nx>=0&&W.nx<=1&&W.ny>=0&&W.ny<=1)}function pe(e){_.burst&&!b&&(e.target instanceof Element&&e.target.closest(`a, button, input, select, textarea, [data-no-burst]`)||de())}function me(e){if(e.gamma==null||e.beta==null)return;let t=screen.orientation&&screen.orientation.angle||window.orientation||0,n=e.gamma,r=e.beta-50;t===90?(n=e.beta-50,r=-e.gamma):(t===270||t===-90)&&(n=-(e.beta-50),r=e.gamma),q.x=m(n/25,-1,1),q.y=m(-r/25,-1,1),q.live=!0}let he=!1;function $(){he||(he=!0,window.addEventListener(`deviceorientation`,me,{passive:!0}))}function ge(){let e=window.DeviceOrientationEvent;e&&typeof e.requestPermission==`function`?e.requestPermission().then(e=>{e===`granted`&&$()}).catch(()=>{}):$()}let _e=new IntersectionObserver(e=>{let t=e[e.length-1];R=t.isIntersecting,R&&!oe&&_.autoStart&&t.intersectionRatio>=Math.min(_.threshold,.99)&&(oe=!0,le()),Q()},{threshold:[0,Math.min(_.threshold,.99)],rootMargin:`120px 0px`});_e.observe(g);let ve=new ResizeObserver(X);ve.observe(g);let ye=()=>{ae=!document.hidden,Q()},be=e=>{e.preventDefault(),z=!0,Q()},xe=()=>{z=!1,X(),Q()};document.addEventListener(`visibilitychange`,ye),C.addEventListener(`webglcontextlost`,be),C.addEventListener(`webglcontextrestored`,xe),b||(window.addEventListener(`pointermove`,fe,{passive:!0}),g.addEventListener(`pointerdown`,pe,{passive:!0}),_.gyro&&y&&`DeviceOrientationEvent`in window&&_.parallax>0&&typeof window.DeviceOrientationEvent.requestPermission!=`function`&&$()),X(),b&&Z();function Se(){B||(B=!0,V=!1,cancelAnimationFrame(H),_e.disconnect(),ve.disconnect(),document.removeEventListener(`visibilitychange`,ye),window.removeEventListener(`pointermove`,fe),window.removeEventListener(`deviceorientation`,me),g.removeEventListener(`pointerdown`,pe),g.removeEventListener(`pointerup`,ge),C.removeEventListener(`webglcontextlost`,be),C.removeEventListener(`webglcontextrestored`,xe),O.dispose(),A.dispose(),S.dispose(),S.forceContextLoss(),C.remove())}return{form:le,scatter:ue,burst:de,resize:X,destroy:Se}}export{g as default,g as init};
function e(e,t={}){let n={intensity:.55,scale:.25,src:[.16,1.08],...t},r=matchMedia(`(pointer: coarse)`).matches,i=matchMedia(`(prefers-reduced-motion: reduce)`).matches,a=e.getContext(`webgl`,{alpha:!1,antialias:!1,depth:!1,stencil:!1,premultipliedAlpha:!1,powerPreference:`low-power`});if(!a)return e.hidden=!0,()=>{};let o=(e,t)=>{let n=a.createShader(e);return a.shaderSource(n,t),a.compileShader(n),n},s=a.createProgram();if(a.attachShader(s,o(a.VERTEX_SHADER,`attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`)),a.attachShader(s,o(a.FRAGMENT_SHADER,`
precision mediump float;
uniform vec2 uRes;
uniform float uT;
uniform float uI;
uniform vec2 uSrc;
float h(float n){ return fract(sin(n) * 43758.5453); }
float vnoise(float x){ float i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(h(i), h(i+1.0), f); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = vec2(uv.x * asp, uv.y);
  vec2 s = vec2(uSrc.x * asp, uSrc.y);
  vec2 d = p - s;
  float r = length(d);
  float a = atan(d.y, d.x);
  // god rays: angular value-noise shafts that slowly breathe
  float rays = vnoise(a * 9.0 + uT * 0.05) * 0.6 + vnoise(a * 23.0 - uT * 0.08) * 0.4;
  rays = pow(rays, 2.6);
  float fall = exp(-r * 1.25) * smoothstep(0.0, 0.18, r);
  vec3 col = vec3(1.0, 0.86, 0.66) * rays * fall * 0.9;
  // soft glow at the source
  col += vec3(1.0, 0.78, 0.52) * exp(-r * 5.0) * 0.35;
  // light leaks: two warm blobs drifting along the frame edges
  vec2 l1 = vec2(asp * (0.92 + 0.06 * sin(uT * 0.07)), 0.18 + 0.10 * sin(uT * 0.05 + 1.3));
  vec2 l2 = vec2(asp * (0.05 + 0.04 * sin(uT * 0.06 + 2.0)), 0.06);
  col += vec3(1.0, 0.45, 0.18) * exp(-pow(length(p - l1) * 2.2, 2.0)) * (0.45 + 0.25 * sin(uT * 0.11));
  col += vec3(1.0, 0.66, 0.42) * exp(-pow(length(p - l2) * 2.8, 2.0)) * 0.30;
  gl_FragColor = vec4(col * uI, 1.0);
}`)),a.linkProgram(s),!a.getProgramParameter(s,a.LINK_STATUS))return e.hidden=!0,()=>{};a.useProgram(s);let c=a.createBuffer();a.bindBuffer(a.ARRAY_BUFFER,c),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW);let l=a.getAttribLocation(s,`p`);a.enableVertexAttribArray(l),a.vertexAttribPointer(l,2,a.FLOAT,!1,0,0);let u=e=>a.getUniformLocation(s,e),d=u(`uRes`),f=u(`uT`),p=u(`uI`),m=u(`uSrc`);a.uniform1f(p,n.intensity),a.uniform2f(m,n.src[0],n.src[1]);let h=0,g=0,_=0,v=!1,y=!1,b=0,x=performance.now()-Math.random()*4e4,S=1e3/(r?20:24),C=()=>{let t=e.getBoundingClientRect(),r=Math.max(16,Math.round(t.width*n.scale)),i=Math.max(16,Math.round(t.height*n.scale));(r!==h||i!==g)&&(h=e.width=r,g=e.height=i,a.viewport(0,0,h,g),a.uniform2f(d,h,g))},w=e=>{a.uniform1f(f,i?12:(e-x)/1e3),a.drawArrays(a.TRIANGLES,0,3)},T=e=>{_=0,!v||y||document.hidden||i||(_=requestAnimationFrame(T),e-b<S||(b=e,w(e)))},E=()=>{_||!v||y||document.hidden||i||(_=requestAnimationFrame(T))};C(),w(performance.now()),e.classList.add(`on`);let D=new ResizeObserver(()=>{C(),(i||!_)&&w(performance.now())});D.observe(e);let O=new IntersectionObserver(([e])=>{v=e.isIntersecting,E()},{rootMargin:`100px`});O.observe(e);let k=()=>E();return document.addEventListener(`visibilitychange`,k),e.addEventListener(`webglcontextlost`,t=>{t.preventDefault(),y=!0,e.hidden=!0}),()=>{cancelAnimationFrame(_),D.disconnect(),O.disconnect(),document.removeEventListener(`visibilitychange`,k),a.getExtension(`WEBGL_lose_context`)?.loseContext()}}export{e as default,e as initLightLeak};
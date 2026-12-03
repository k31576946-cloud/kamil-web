const header = document.querySelector('.header');
const menuButton = document.querySelector('.menu-button');
const nav = document.querySelector('.nav');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 24);
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

const progress = document.querySelector('.scroll-progress');
const heroSection = document.querySelector('.hero');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let scrollFrame = 0;
const updateProgress = () => {
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0})`;
  if (!motionPreference.matches && window.innerWidth > 620) {
    const amount = Math.min(1, window.scrollY / Math.max(1, heroSection.offsetHeight));
    heroSection.style.setProperty('--scroll-depth', `${Math.round(amount * 90)}px`);
    heroSection.style.setProperty('--scroll-rotation', `${Math.round(amount * 16)}deg`);
  } else {
    heroSection.style.removeProperty('--scroll-depth');
    heroSection.style.removeProperty('--scroll-rotation');
  }
  scrollFrame = 0;
};
window.addEventListener('scroll', () => {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress);
}, { passive: true });
updateProgress();
motionPreference.addEventListener?.('change', updateProgress);

menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!open));
  menuButton.setAttribute('aria-label', open ? 'Открыть меню' : 'Закрыть меню');
  nav.classList.toggle('open', !open);
  document.body.classList.toggle('menu-open', !open);
});

nav.addEventListener('click', (event) => {
  if (!event.target.closest('a')) return;
  nav.classList.remove('open');
  document.body.classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Открыть меню');
});

window.addEventListener('resize', () => {
  if (window.innerWidth <= 900) return;
  nav.classList.remove('open');
  document.body.classList.remove('menu-open');
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', 'Открыть меню');
});

if ('IntersectionObserver' in window && !reducedMotion) {
  document.documentElement.classList.add('motion-ready');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px' });
  document.querySelectorAll('.reveal').forEach((element) => {
    const siblings = Array.from(element.parentElement.children).filter((child) => child.classList.contains('reveal'));
    element.style.transitionDelay = `${Math.min(siblings.indexOf(element), 3) * 90}ms`;
    observer.observe(element);
  });
} else {
  document.querySelectorAll('.reveal').forEach((element) => element.classList.add('visible'));
}

if (!reducedMotion && window.matchMedia('(hover: hover)').matches) {
  const hero = document.querySelector('.hero');
  hero.addEventListener('pointermove', (event) => {
    if (motionPreference.matches) return;
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--scene-x', `${((event.clientX - bounds.left) / bounds.width - .5) * 18}px`);
    hero.style.setProperty('--scene-y', `${((event.clientY - bounds.top) / bounds.height - .5) * 18}px`);
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--scene-x');
    hero.style.removeProperty('--scene-y');
  });
  document.querySelectorAll('.project-card').forEach((card) => {
    const visual = card.querySelector('.project-visual');
    card.addEventListener('pointermove', (event) => {
      if (motionPreference.matches) return;
      const rect = visual.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
      visual.style.setProperty('--tilt-x', `${(0.5 - y) * 8}deg`);
      visual.style.setProperty('--tilt-y', `${(x - 0.5) * 8}deg`);
      visual.style.setProperty('--light-x', `${x * 100}%`);
      visual.style.setProperty('--light-y', `${y * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      ['--tilt-x', '--tilt-y', '--light-x', '--light-y'].forEach((property) => visual.style.removeProperty(property));
    });
  });
  document.querySelectorAll('.magnetic').forEach((button) => {
    button.addEventListener('pointermove', (event) => {
      if (motionPreference.matches) return;
      const bounds = button.getBoundingClientRect();
      const x = (event.clientX - bounds.left - bounds.width / 2) * 0.09;
      const y = (event.clientY - bounds.top - bounds.height / 2) * 0.12;
      button.style.transform = `translate(${x}px, ${y}px)`;
    });
    button.addEventListener('pointerleave', () => { button.style.transform = ''; });
  });
}

// The hero uses CSS-only 2D motion to stay smooth on every device.
const useWebGLHero = false;
if (useWebGLHero) (() => {
  const host = document.querySelector('.hero-3d');
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!gl) { host.dataset.renderer = 'css-fallback'; return; }
  const vertex = `precision mediump float; attribute vec3 position; attribute vec3 normal;
    uniform float time; uniform float layer; uniform vec2 pointer;
    varying vec3 N; varying vec3 P;
    mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
    mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
    void main(){
      mat3 model=rx(.48+pointer.y)*ry(time*.22+pointer.x)*rx(layer*1.57);
      vec3 p=position; p.x+=layer*.48-.24;
      P=model*p; N=model*normal;
      float depth=4.8-P.z;
      gl_Position=vec4(P.xy*2.7/depth, -P.z*.18, 1.);
    }`;
  const fragment = `precision mediump float; varying vec3 N; varying vec3 P; uniform float layer;
    void main(){
      vec3 n=normalize(N),v=normalize(vec3(0.,0.,5.)-P);
      vec3 l=normalize(vec3(-2.,3.,4.));
      float diffuse=max(dot(n,l),0.);
      float rim=pow(1.-max(dot(n,v),0.),3.);
      float shine=pow(max(dot(n,normalize(l+v)),0.),65.);
      float strip=pow(max(dot(n,normalize(vec3(3.,1.,2.))),0.),24.);
      vec3 base=mix(vec3(.82,.16,.025),vec3(.16,.18,.22),layer);
      vec3 color=base*(.18+diffuse*.95)+vec3(1.,.83,.64)*shine*1.5;
      color+=vec3(1.,.35,.08)*(rim*.8+strip*.7);
      gl_FragColor=vec4(pow(color,vec3(.82)),1.);
    }`;
  function shader(type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source); gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result));
    return result;
  }
  let program;
  try {
    program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, vertex));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  } catch (error) { console.warn('3D fallback:', error.message); return; }
  gl.useProgram(program);
  const vertices = [], normals = [], indices = [];
  const segments = 96, sides = 24;
  for (let i=0;i<=segments;i++) {
    const u=i/segments*Math.PI*2;
    for (let j=0;j<=sides;j++) {
      const v=j/sides*Math.PI*2, r=1+.29*Math.cos(v);
      vertices.push(r*Math.cos(u),r*Math.sin(u),.29*Math.sin(v));
      normals.push(Math.cos(v)*Math.cos(u),Math.cos(v)*Math.sin(u),Math.sin(v));
      if(i<segments && j<sides) {
        const a=i*(sides+1)+j,b=a+sides+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  for (const [name,data] of [['position',vertices],['normal',normals]]) {
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
    const location=gl.getAttribLocation(program,name);
    gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  const uniforms=Object.fromEntries(['time','layer','pointer'].map(name=>[name,gl.getUniformLocation(program,name)]));
  host.append(canvas); host.classList.add('webgl-ready');
  let visible=true, frame=0, last=0, elapsed=0, x=0,y=0,tx=0,ty=0;
  const mobile=window.matchMedia('(max-width: 620px)');
  function draw(now) {
    frame=0;
    if(!visible || document.hidden) { last=0; return; }
    const still=motionPreference.matches;
    const interval=mobile.matches ? 1000/30 : 1000/60;
    if(still || now-last>=interval) {
      if(!still && last) elapsed+=Math.min(now-last,60)/1000;
      last=now;
      x+=(tx-x)*.07; y+=(ty-y)*.07;
      const size=Math.round(host.clientWidth*Math.min(devicePixelRatio,mobile.matches?1.25:1.75));
      if(canvas.width!==size) { canvas.width=canvas.height=size; gl.viewport(0,0,size,size); }
      gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform1f(uniforms.time,still?1:elapsed);
      gl.uniform2f(uniforms.pointer,still?0:x,still?0:y);
      for(let layer=0;layer<2;layer++) {
        gl.uniform1f(uniforms.layer,layer);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      }
    }
    if(!still) frame=requestAnimationFrame(draw);
  }
  function restart() { if(!frame) frame=requestAnimationFrame(draw); }
  heroSection.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse'||motionPreference.matches) return;
    const rect=heroSection.getBoundingClientRect();
    tx=(event.clientX/rect.width-.5)*.65;
    ty=(event.clientY-rect.top)/rect.height*.4-.2;
  });
  heroSection.addEventListener('pointerleave',()=>{tx=ty=0;});
  new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;
    heroSection.classList.toggle('scene-paused',!visible);
    restart();
  }).observe(heroSection);
  document.addEventListener('visibilitychange',restart);
  window.addEventListener('resize',restart);
  motionPreference.addEventListener('change',restart);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault(); visible=false; cancelAnimationFrame(frame);
    host.classList.remove('webgl-ready'); canvas.remove();
  });
  restart();
})();

// One tilt system for service and pricing cards; touch devices stay static.
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.service, .price-card').forEach(card=>{
    let frame=0;
    card.addEventListener('pointermove',event=>{
      if(motionPreference.matches) return;
      const rect=card.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width, y=(event.clientY-rect.top)/rect.height;
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        card.style.setProperty('--card-x',`${(x-.5)*7}deg`);
        card.style.setProperty('--card-y',`${(.5-y)*7}deg`);
        card.style.setProperty('--light-x',`${x*100}%`);
        card.style.setProperty('--light-y',`${y*100}%`);
      });
    });
    card.addEventListener('pointerleave',()=>{
      cancelAnimationFrame(frame);
      ['--card-x','--card-y','--light-x','--light-y'].forEach(name=>card.style.removeProperty(name));
    });
  });
}
menuButton.addEventListener('keydown', event => {
  if(event.key==='Escape' && nav.classList.contains('open')) menuButton.click();
});
nav.addEventListener('keydown', event => {
  if(event.key==='Escape') { menuButton.click(); menuButton.focus(); }
});

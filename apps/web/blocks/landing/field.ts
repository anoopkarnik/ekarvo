// One indexed lattice, five projections. Every particle retains its coordinates
// (u along a strand, v across strands) while the story changes around it.
const vertex = `#version 300 es
precision highp float;
uniform vec2 size, pointer;
uniform float phase, clockTime, intro, decision, columns, pixel;
out vec4 tint;
const float tau=6.2831853;
float noise1(float x){return fract(sin(x)*43758.5453);}
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}

vec3 shape(float stage,float u,float v,float w){
 float t=u*tau, a=v*tau;
 if(stage<.5){
   float twist=2.*t+.23*clockTime;
   float r=.545+.092*sin(2.*t-.6)+.25*cos(a+twist)+.035*sin(3.*a-twist);
   vec3 p=vec3(r*cos(t),r*sin(t),.31*sin(a+twist)+.13*cos(3.*t));
   p.yz=turn(.64)*p.yz;
   p.xy=turn(.54)*p.xy;
   return p;
 }
 if(stage<1.5){
   // Three queues. Separate the last sixth of the work above capacity.
   float band=floor(v*3.);
   float row=fract(v*3.);
   float peak=exp(-pow(abs(u-.62)*6.,2.));
   return vec3(1.82*(u-.5),.26*(band-1.)+.14*row+.37*peak-.12+.12*sin(t*1.6+row*2.+w)+step(.83333,u)*.19,(row-.5)*.74);
 }
 if(stage<2.5){
   float gate=step(.5,v)*2.-1.;
   float radius=.49+.15*cos(a*2.);
   return vec3(radius*cos(t)*(.63+.37*decision)+gate*(.235+.29*(1.-decision)),radius*sin(t),.21*sin(a*2.)+gate*.12);
 }
 if(stage<3.5){
   float stream=step(.5,v)*2.-1.;
   float theta=t*1.55-w*2.+.66*sin(a*2.);
   vec3 p=vec3((u-.5)*1.92,stream*.36*sin(theta)+.075*cos(a*2.),stream*.38*cos(theta));
   p.xy=turn(.4)*p.xy;
   return p;
 }
 float radius=.33+.38*floor(v*5.)/5.+.028*sin(5.*a);
 return vec3(radius*cos(t),radius*sin(t),.27*sin(a*5.));
}

void main(){
 float id=float(gl_VertexID), seed=noise1(id+.3);
 float v=floor(id/columns)/160.;
 float u=fract((mod(id,columns)+.42*noise1(v*921.))/columns);
 float w=.38*clockTime;
 float base=floor(phase);
 float progress=smoothstep(.1,.9,fract(phase));
 float spread=sin(progress*3.14159);
 float blend=smoothstep(.08,.92,progress+.38*sin(v*tau)*spread);
 vec3 p=mix(shape(base,u,v,w),shape(base+1.,u,v,w),blend);
 float held=(1.-decision)*smoothstep(2.,2.95,phase);
 p=mix(p,shape(2.,u,v,w),held);
 vec3 scatter=vec3(noise1(id+14.),noise1(id+20.),seed)-.5;
 float stray=pow(seed,24.);
 p+=scatter*(.30*spread+2.1*(1.-intro)+stray*.94);
 p.xy+=stray*.06*vec2(sin(w+seed+u*35.),cos(w+v*63.));
 p.xz=turn(pointer.x*.25+.1*sin(w))*p.xz;
 p.yz=turn(-pointer.y*.22)*p.yz;
 vec2 pos=p.xy/(1.-p.z*.30)*mix(.89,.78,smoothstep(0.,1.,phase));
 gl_Position=vec4(pos*min(size.x,size.y)/size,0.,1.);
 float light=.75+.38*sin(11.*v+5.*u+w)+.44*p.z;
 float glint=pow(max(0.,cos(tau*(u*2.-w*.48+v*.22))),18.);
 float amber=mix(smoothstep(.70,.85,v),step(.83333,u),smoothstep(0.,1.,phase));
 amber=mix(amber,1.-decision,smoothstep(1.,2.,phase));
 vec3 hue=mix(mix(vec3(.06,.56,.48),vec3(.63,1.,.71),smoothstep(.1,1.25,light)),vec3(1.,.52,.17),amber);
 float spark=step(.987,seed);
 float strength=(.32+.29*glint+.63*step(.95,fract(v*17.)))*light;
 tint=vec4(hue,max(.035,strength)*(1.-stray*.78)+spark*.26);
 gl_PointSize=pixel*(1.8+.78*seed+.55*p.z+spark*1.7);
}`;
const fragment = `#version 300 es
precision mediump float;
in vec4 tint;
out vec4 color;
void main(){
 float d=length(gl_PointCoord-.5);
 color=vec4(tint.rgb,tint.a*(1.-smoothstep(.16,.5,d)));
}`;

function makeProgram(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  if (!program) return null;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return null;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  return program;
}

export function mountField(
  root: HTMLElement,
  canvas: HTMLCanvasElement,
  onChapter: (index: number) => void,
  onReady: (ready: boolean) => void,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const sections = Array.from(root.querySelectorAll("section"));
  let gl: WebGL2RenderingContext | null = null,
    program: WebGLProgram | null = null;
  let staticMode = reduced.matches;
  let painted = false,
    paused = false,
    approved = true,
    visible = true,
    dirty = true;
  let frame = 0,
    last = 0,
    elapsed = 0,
    phase = 0,
    selected = -1;
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0,
    choice = 1;
  let offsets: number[] = [];
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  function location(name: string) {
    if (!uniforms.has(name))
      uniforms.set(name, gl!.getUniformLocation(program!, name));
    return uniforms.get(name)!;
  }
  function draw(now: number) {
    frame = 0;
    if (dirty) {
      dirty = false;
      const top =
        sections[0]!.getBoundingClientRect().top -
        parseFloat(getComputedStyle(root.firstElementChild!).top);
      const distance = Math.max(0, sections[0]!.offsetTop - top);
      const end = offsets.findIndex((value) => value > distance);
      phase =
        end < 1
          ? sections.length - 1
          : end -
            1 +
            (distance - offsets[end - 1]!) /
              (offsets[end]! - offsets[end - 1]!);
      if (selected !== Math.round(phase)) {
        selected = Math.round(phase);
        onChapter(selected);
      }
    }
    if (!gl || !program || staticMode || !visible || document.hidden) return;
    const delta = Math.min(65, now - last);
    if (!paused && delta < 30) {
      request();
      return;
    }
    last = now;
    if (!paused) elapsed += delta * 0.001;
    const ease = paused ? 1 : 1 - Math.exp(-delta * 0.009);
    x += (tx - x) * ease;
    y += (ty - y) * ease;
    choice += (Number(approved) - choice) * ease;
    const small = canvas.clientWidth < 560;
    const columns = small ? 320 : 640;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(location("size"), canvas.width, canvas.height);
    gl.uniform2f(location("pointer"), x, y);
    gl.uniform1f(location("phase"), paused ? selected : phase);
    gl.uniform1f(location("clockTime"), elapsed);
    gl.uniform1f(
      location("intro"),
      paused ? 1 : 1 - Math.pow(Math.max(0, 1 - elapsed / 1.55), 4),
    );
    gl.uniform1f(location("decision"), choice);
    gl.uniform1f(location("columns"), columns);
    gl.uniform1f(
      location("pixel"),
      Math.max(
        0.78,
        Math.min(canvas.width, canvas.height) / (small ? 530 : 785),
      ),
    );
    gl.drawArrays(gl.POINTS, 0, columns * 160);
    if (!painted) {
      painted = true;
      onReady(true);
    }
    if (!paused) request();
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function scroll() {
    dirty = true;
    request();
  }
  function resize() {
    offsets = sections.map((el) => el.offsetTop - sections[0]!.offsetTop);
    const ratio = Math.min(
      devicePixelRatio,
      1.6,
      1440 / Math.max(1, canvas.clientWidth),
    );
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    gl?.viewport(0, 0, canvas.width, canvas.height);
    scroll();
  }
  function changeMotion(event: MediaQueryListEvent) {
    staticMode = event.matches;
    initialize();
  }
  function initialize() {
    if (staticMode) {
      painted = false;
      onReady(false);
      scroll();
      return;
    }
    try {
      gl = canvas.getContext("webgl2", {
        alpha: true,
        antialias: false,
        depth: false,
        powerPreference: "low-power",
      });
      if (gl && !program) program = makeProgram(gl);
    } catch {
      program = null;
    }
    resize();
  }
  function lost(event: Event) {
    event.preventDefault();
    program = null;
    uniforms.clear();
    painted = false;
    onReady(false);
  }
  function move(event: PointerEvent) {
    if (!program || staticMode || paused || event.pointerType !== "mouse")
      return;
    tx = (event.clientX / innerWidth) * 2 - 1;
    ty = (event.clientY / innerHeight) * 2 - 1;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  sections.forEach((el) => observer.observe(el));
  const viewport = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible) scroll();
  });
  viewport.observe(canvas);
  root.addEventListener("pointermove", move);
  document.addEventListener("visibilitychange", scroll);
  window.addEventListener("scroll", scroll, { passive: true });
  reduced.addEventListener("change", changeMotion);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", initialize);
  resize();
  initialize();
  return {
    configure(stop: boolean, approve: boolean) {
      paused = stop;
      approved = approve;
      request();
    },
    dispose() {
      observer.disconnect();
      viewport.disconnect();
      cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", scroll);
      window.removeEventListener("scroll", scroll);
      reduced.removeEventListener("change", changeMotion);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", initialize);
      if (program) gl?.deleteProgram(program);
    },
  };
}

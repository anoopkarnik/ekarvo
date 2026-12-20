import { vertex, fragment } from "./weave";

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
  // Role, Pulse view, procedure step and evidence policy.
  let target = [1, 0, 0, 1];
  const story = new Float32Array(target);
  let painted = false,
    paused = false,
    visible = true,
    dirty = true;
  let frame = 0,
    last = 0,
    elapsed = 0,
    phase = 0,
    renderedPhase = 0,
    selected = -1;
  let x = 0,
    y = 0,
    tx = 0,
    ty = 0;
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
        parseFloat(getComputedStyle(root).getPropertyValue("--header-height"));
      const distance = Math.max(0, -top);
      const next = offsets.findIndex((value) => value > distance);
      const height = Math.max(1, canvas.clientHeight);
      phase =
        next < 1
          ? sections.length - 1
          : next - Math.min(1, (offsets[next]! - distance) / height);
      // Let a chart scroll out with its labels on phones, including extra
      // copy height on small screens. Rejoin the weave between chapters.
      const leaving = next >= 2 && next <= 5 && canvas.clientWidth <= 800;
      const progress = phase - (next - 1);
      const lift = leaving
        ? Math.min(height * 0.35, distance - offsets[next - 1]!) *
          Math.min(1, Math.max(0, (0.34 - progress) / 0.18))
        : 0;
      canvas.parentElement!.style.setProperty("--lift", -lift + "px");
      const transition = Math.abs(phase - Math.round(phase));
      canvas.parentElement!.style.setProperty(
        "--dawn",
        String(Math.max(0, 1 - phase * 1.8)),
      );
      root.style.setProperty(
        "--annotation",
        String(Math.max(0, 1 - transition * 4.5)),
      );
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
    for (let i = 0; i < story.length; i++)
      story[i] =
        story[i]! +
        (target[i]! - story[i]!) * (paused ? 1 : 1 - Math.exp(-delta * 0.0036));
    const small = canvas.clientWidth <= 800;
    const columns = small ? 96 : 160;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(location("size"), canvas.width, canvas.height);
    gl.uniform2f(location("pointer"), x, y);
    // A wheel flick or a chapter link can cross an entire viewport in one frame.
    // Ease the same strands through intermediate poses without delaying the text.
    renderedPhase = paused
      ? selected
      : !painted
        ? phase
        : renderedPhase +
          (phase - renderedPhase) * (1 - Math.exp(-delta * 0.014));
    gl.uniform1f(location("phase"), renderedPhase);
    gl.uniform1f(location("clockTime"), elapsed);
    gl.uniform1f(
      location("intro"),
      paused ? 1 : 1 - Math.pow(Math.max(0, 1 - elapsed / 1.55), 4),
    );
    gl.uniform4fv(location("story"), story);
    gl.uniform1f(location("columns"), columns);
    gl.uniform1f(location("pixel"), canvas.width / canvas.clientWidth);

    gl.uniform1i(location("mobile"), Number(small));
    gl.uniform1i(location("particles"), 0);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (columns + 1) * 2, 144);
    gl.uniform1i(location("particles"), 1);
    gl.drawArraysInstanced(gl.POINTS, 0, columns, 144);
    // A single shuttle picks out the thread being followed.
    gl.uniform1i(location("shuttle"), 1);
    gl.drawArrays(gl.POINTS, 0, 1);
    gl.uniform1i(location("shuttle"), 0);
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
  viewport.observe(root);
  root.addEventListener("pointermove", move);
  document.addEventListener("visibilitychange", scroll);
  window.addEventListener("scroll", scroll, { passive: true });
  reduced.addEventListener("change", changeMotion);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", initialize);
  resize();
  initialize();
  return {
    configure(
      stop: boolean,
      method: number,
      lens: number,
      step: number,
      proof: boolean,
    ) {
      paused = stop;
      target = [method, lens, step, Number(proof)];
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

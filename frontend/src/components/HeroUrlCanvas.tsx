import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface UrlAnatomyDemo {
  id: string;
  label: string;
  scheme: string;
  decoy: string;
  host: string;
  tail: string;
  verdict: string;
}

const URL_DEMOS: UrlAnatomyDemo[] = [
  {
    id: 'subdomain-spoof',
    label: 'Subdomain Spoof',
    scheme: 'https://',
    decoy: 'sbi-kyc.alerts.',
    host: 'verify-help.top',
    tail: '/login?otp=1',
    verdict: 'Decoy brand prepended ahead of unknown root host',
  },
  {
    id: 'typosquat',
    label: 'Lookalike Domain',
    scheme: 'http://',
    decoy: 'portal.',
    host: 'indiap0st-fee.xyz',
    tail: '/pay',
    verdict: 'Digit substitution on claimed courier host',
  },
  {
    id: 'upi-trap',
    label: 'UPI Collect Pull',
    scheme: 'upi://pay?',
    decoy: 'tn=Cashback&',
    host: 'pa=desk@okicici',
    tail: '&am=2500',
    verdict: 'Authorizes Rs. 2,500 outgoing debit upon PIN entry',
  },
];

const VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute float a_role;
  attribute float a_layer;
  uniform vec2 u_resolution;
  uniform vec2 u_pointer;
  uniform float u_time;
  uniform float u_expose;
  varying float v_role;
  varying float v_alpha;

  void main() {
    float wave = sin(u_time * 1.15 + a_position.x * 5.0 + a_layer * 1.7) * 0.012;
    float spread = mix(1.0, 1.0 - a_layer * 0.14, u_expose * 0.55);
    vec2 pos = a_position;
    pos.y = pos.y * spread + wave;
    pos.x += u_pointer.x * (0.025 + a_layer * 0.015);
    pos.y += u_pointer.y * (0.025 + a_layer * 0.015);

    vec2 clip = pos;
    gl_Position = vec4(clip, 0.0, 1.0);
    gl_PointSize = (a_role > 0.5 ? 7.5 : 4.2) * (min(u_resolution.x, u_resolution.y) / 420.0);
    v_role = a_role;
    v_alpha = 0.85;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec3 u_kon;
  uniform vec3 u_crimson;
  uniform vec3 u_muted;
  varying float v_role;
  varying float v_alpha;

  void main() {
    vec2 cxy = 2.0 * gl_PointCoord - 1.0;
    float r = dot(cxy, cxy);
    if (r > 1.0) discard;
    float edge = 1.0 - smoothstep(0.62, 1.0, r);
    vec3 col = v_role > 0.75 ? u_crimson : (v_role > 0.25 ? u_kon : u_muted);
    gl_FragColor = vec4(col, edge * v_alpha);
  }
`;

const LINE_VERTEX_SHADER = `
  attribute vec2 a_position;
  attribute float a_role;
  uniform vec2 u_pointer;
  uniform float u_time;
  uniform float u_expose;
  varying float v_role;

  void main() {
    float wave = sin(u_time * 1.15 + a_position.x * 5.0) * 0.008;
    vec2 pos = a_position;
    pos.y = pos.y * mix(1.0, 0.92, u_expose * 0.5) + wave;
    pos += u_pointer * 0.02;
    gl_Position = vec4(pos, 0.0, 1.0);
    v_role = a_role;
  }
`;

const LINE_FRAGMENT_SHADER = `
  precision mediump float;
  uniform vec3 u_kon;
  uniform vec3 u_crimson;
  varying float v_role;

  void main() {
    vec3 col = v_role > 0.5 ? u_crimson : u_kon;
    float alpha = v_role > 0.5 ? 0.58 : 0.16;
    gl_FragColor = vec4(col, alpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function StaticUrlDiagram({ demo }: { demo: UrlAnatomyDemo }) {
  return (
    <svg viewBox="0 0 520 260" fill="none" className="ca-hero-svg-fallback" aria-hidden="true">
      {/* Structured URL strata */}
      <line x1="28" y1="68" x2="492" y2="68" stroke="var(--ui-border-strong)" strokeWidth="1" />
      <line x1="28" y1="130" x2="492" y2="130" stroke="var(--ca-crimson)" strokeWidth="1.25" strokeOpacity="0.65" />
      <line x1="28" y1="192" x2="492" y2="192" stroke="var(--ui-border-strong)" strokeWidth="1" />

      {/* Diagonal dissection rays */}
      <line x1="96" y1="68" x2="188" y2="130" stroke="var(--ca-kon)" strokeOpacity="0.35" strokeWidth="1" />
      <line x1="256" y1="68" x2="312" y2="130" stroke="var(--ca-crimson)" strokeOpacity="0.7" strokeWidth="1.2" />
      <line x1="312" y1="130" x2="384" y2="192" stroke="var(--ca-crimson)" strokeOpacity="0.55" strokeWidth="1.2" />
      <line x1="188" y1="130" x2="146" y2="192" stroke="var(--ca-kon)" strokeOpacity="0.28" strokeWidth="1" />

      {/* Token anchor nodes */}
      <circle cx="96" cy="68" r="4" fill="var(--ca-kon)" />
      <circle cx="256" cy="68" r="5" fill="var(--ca-crimson)" />
      <circle cx="188" cy="130" r="4.5" fill="var(--ca-kon)" />
      <circle cx="312" cy="130" r="6" fill="var(--ca-crimson)" />
      <circle cx="384" cy="192" r="4.5" fill="var(--ca-kon)" />
      <circle cx="146" cy="192" r="3.5" fill="var(--ca-nezumi)" />

      {/* Embedded labels */}
      <text x="28" y="54" fill="var(--ca-nezumi)" fontSize="11" fontFamily="var(--ui-font-mono)">
        01 SCHEME + CLAIMED PREFIX: {demo.scheme}{demo.decoy}
      </text>
      <text x="28" y="116" fill="var(--ca-crimson)" fontSize="11.5" fontWeight="600" fontFamily="var(--ui-font-mono)">
        02 EXPOSED TRUE DESTINATION: {demo.host}
      </text>
      <text x="28" y="178" fill="var(--ca-kon)" fontSize="11" fontFamily="var(--ui-font-mono)">
        03 QUERY / PAYLOAD PARAMETERS: {demo.tail}
      </text>
    </svg>
  );
}

export function HeroUrlCanvas() {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const exposeRef = useRef<number>(0);

  const [demoIndex, setDemoIndex] = useState(0);
  const [webglReady, setWebglReady] = useState(true);
  const [isDark, setIsDark] = useState(false);

  const activeDemo = URL_DEMOS[demoIndex] || URL_DEMOS[0];

  // Track dark vs light mode so WebGL shaders match document ground crisply
  useEffect(() => {
    const resolveDark = () => {
      const attr = document.documentElement.getAttribute('data-color-scheme');
      if (attr === 'dark') return true;
      if (attr === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    };
    setIsDark(resolveDark());
    const observer = new MutationObserver(() => setIsDark(resolveDark()));
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-color-scheme'],
    });
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMq = () => setIsDark(resolveDark());
    mq?.addEventListener?.('change', onMq);
    return () => {
      observer.disconnect();
      mq?.removeEventListener?.('change', onMq);
    };
  }, []);

  useEffect(() => {
    if (reduced) {
      setWebglReady(false);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: true });
    if (!gl) {
      setWebglReady(false);
      return;
    }

    const pointProgram = createProgram(gl, VERTEX_SHADER, FRAGMENT_SHADER);
    const lineProgram = createProgram(gl, LINE_VERTEX_SHADER, LINE_FRAGMENT_SHADER);
    if (!pointProgram || !lineProgram) {
      setWebglReady(false);
      return;
    }

    // Build structured 4-strata URL parsing graph (32 nodes + filtration rays)
    const nodes: number[] = [];
    const roles: number[] = [];
    const layers: number[] = [];

    const yLevels = [0.58, 0.2, -0.2, -0.58];
    const perRow = 7;
    for (let r = 0; r < yLevels.length; r++) {
      for (let c = 0; c < perRow; c++) {
        const x = -0.14 + (c / (perRow - 1)) * 1.02;
        const y = yLevels[r];
        nodes.push(x, y);
        const isCrimsonNode =
          (r === 1 && (c === 1 || c === 2 || c === 3 || c === 4)) ||
          (r === 2 && (c === 3 || c === 4));
        roles.push(isCrimsonNode ? 1.0 : r === 0 || r === 3 ? 0.15 : 0.5);
        layers.push(r * 0.45);
      }
    }

    const linePositions: number[] = [];
    const lineRoles: number[] = [];
    // Horizontal lattice rails
    for (let r = 0; r < yLevels.length; r++) {
      linePositions.push(-0.22, yLevels[r], 0.9, yLevels[r]);
      lineRoles.push(r === 1 ? 1.0 : 0.0, r === 1 ? 1.0 : 0.0);
    }
    // Diagonal scrutiny rays linking decoy prefix -> true host -> payload
    for (let c = 0; c < perRow - 1; c++) {
      const idxA = c * 2;
      const idxB = (perRow + Math.min(perRow - 1, c + 1)) * 2;
      linePositions.push(nodes[idxA], nodes[idxA + 1], nodes[idxB], nodes[idxB + 1]);
      const hot = c === 1 || c === 2 || c === 3;
      lineRoles.push(hot ? 1.0 : 0.0, hot ? 1.0 : 0.0);

      const idxC = (perRow + c) * 2;
      const idxD = (perRow * 2 + Math.max(0, c)) * 2;
      linePositions.push(nodes[idxC], nodes[idxC + 1], nodes[idxD], nodes[idxD + 1]);
      lineRoles.push(hot ? 1.0 : 0.0, hot ? 1.0 : 0.0);

      const idxE = (perRow * 2 + c) * 2;
      const idxF = (perRow * 3 + Math.min(perRow - 1, c + 1)) * 2;
      linePositions.push(nodes[idxE], nodes[idxE + 1], nodes[idxF], nodes[idxF + 1]);
      lineRoles.push(c === 4 ? 1.0 : 0.0, c === 4 ? 1.0 : 0.0);
    }

    const nodePosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, nodePosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(nodes), gl.STATIC_DRAW);

    const roleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, roleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(roles), gl.STATIC_DRAW);

    const layerBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, layerBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(layers), gl.STATIC_DRAW);

    const linePosBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(linePositions), gl.STATIC_DRAW);

    const lineRoleBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lineRoleBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lineRoles), gl.STATIC_DRAW);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglReady(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);

    let rafId = 0;
    const start = performance.now();

    const resize = () => {
      const stage = canvas.parentElement;
      if (!stage) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.floor(stage.clientWidth * dpr));
      const h = Math.max(1, Math.floor(stage.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const render = (now: number) => {
      resize();
      const t = (now - start) * 0.001 + demoIndex * 0.8;

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const kon = isDark ? [0.92, 0.94, 0.96] : [0.075, 0.169, 0.298];
      const crimson = isDark ? [0.89, 0.22, 0.36] : [0.718, 0.098, 0.235];
      const muted = isDark ? [0.58, 0.62, 0.68] : [0.467, 0.475, 0.51];

      // Draw structural lines
      gl.useProgram(lineProgram);
      const lpPos = gl.getAttribLocation(lineProgram, 'a_position');
      const lpRole = gl.getAttribLocation(lineProgram, 'a_role');
      gl.bindBuffer(gl.ARRAY_BUFFER, linePosBuf);
      gl.enableVertexAttribArray(lpPos);
      gl.vertexAttribPointer(lpPos, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineRoleBuf);
      gl.enableVertexAttribArray(lpRole);
      gl.vertexAttribPointer(lpRole, 1, gl.FLOAT, false, 0, 0);

      gl.uniform2f(gl.getUniformLocation(lineProgram, 'u_pointer'), pointerRef.current.x, pointerRef.current.y);
      gl.uniform1f(gl.getUniformLocation(lineProgram, 'u_time'), t);
      gl.uniform1f(gl.getUniformLocation(lineProgram, 'u_expose'), exposeRef.current);
      gl.uniform3fv(gl.getUniformLocation(lineProgram, 'u_kon'), kon);
      gl.uniform3fv(gl.getUniformLocation(lineProgram, 'u_crimson'), crimson);
      gl.drawArrays(gl.LINES, 0, linePositions.length / 2);

      // Draw token nodes
      gl.useProgram(pointProgram);
      const ppPos = gl.getAttribLocation(pointProgram, 'a_position');
      const ppRole = gl.getAttribLocation(pointProgram, 'a_role');
      const ppLayer = gl.getAttribLocation(pointProgram, 'a_layer');
      gl.bindBuffer(gl.ARRAY_BUFFER, nodePosBuf);
      gl.enableVertexAttribArray(ppPos);
      gl.vertexAttribPointer(ppPos, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, roleBuf);
      gl.enableVertexAttribArray(ppRole);
      gl.vertexAttribPointer(ppRole, 1, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, layerBuf);
      gl.enableVertexAttribArray(ppLayer);
      gl.vertexAttribPointer(ppLayer, 1, gl.FLOAT, false, 0, 0);

      gl.uniform2f(gl.getUniformLocation(pointProgram, 'u_resolution'), canvas.width, canvas.height);
      gl.uniform2f(gl.getUniformLocation(pointProgram, 'u_pointer'), pointerRef.current.x, pointerRef.current.y);
      gl.uniform1f(gl.getUniformLocation(pointProgram, 'u_time'), t);
      gl.uniform1f(gl.getUniformLocation(pointProgram, 'u_expose'), exposeRef.current);
      gl.uniform3fv(gl.getUniformLocation(pointProgram, 'u_kon'), kon);
      gl.uniform3fv(gl.getUniformLocation(pointProgram, 'u_crimson'), crimson);
      gl.uniform3fv(gl.getUniformLocation(pointProgram, 'u_muted'), muted);
      gl.drawArrays(gl.POINTS, 0, nodes.length / 2);

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
    };
  }, [reduced, isDark, demoIndex]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    pointerRef.current = { x: nx, y: ny };
    exposeRef.current = 1;
  };

  const handlePointerLeave = () => {
    pointerRef.current = { x: 0, y: 0 };
    exposeRef.current = 0;
  };

  return (
    <div
      ref={containerRef}
      className="ca-hero-webgl-wrap"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="ca-hero-webgl-stage">
        {webglReady ? (
          <>
            <div className="ca-hero-strata-labels ui-mono" aria-hidden="true">
              <span className="ca-stratum-label ca-stratum-label--muted">01 PREFIX</span>
              <span className="ca-stratum-label ca-stratum-label--crimson">02 TRUE HOST</span>
              <span className="ca-stratum-label ca-stratum-label--kon">03 SUBDOMAIN</span>
              <span className="ca-stratum-label ca-stratum-label--muted">04 QUERY</span>
            </div>
            <canvas
              ref={canvasRef}
              className="ca-hero-canvas"
              aria-label="Interactive URL structure exposure visualization"
            />
          </>
        ) : (
          <StaticUrlDiagram demo={activeDemo} />
        )}
      </div>

      {/* Discreet Structural URL Dissection Readout + Interactive Target Switcher */}
      <div className="ca-hero-readout">
        <div className="ca-hero-readout-url ui-mono">
          <span className="ca-token-muted">{activeDemo.scheme}</span>
          <span className="ca-token-kon">{activeDemo.decoy}</span>
          <span className="ca-token-crimson">{activeDemo.host}</span>
          <span className="ca-token-muted">{activeDemo.tail}</span>
        </div>
        <div className="ca-hero-readout-bar">
          <span className="ui-small ui-muted">{activeDemo.verdict}</span>
          <div className="ca-demo-dots" role="group" aria-label="Cycle inspected URL pattern">
            {URL_DEMOS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`ca-demo-switch ${idx === demoIndex ? 'ca-demo-switch--active' : ''}`}
                onClick={() => setDemoIndex(idx)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

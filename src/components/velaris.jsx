import { useEffect, useRef } from "react";

// Helper to convert hex colors (e.g. "#E8EFE8") to normalized RGB [r, g, b] (0.0 to 1.0)
function hexToRgb(hex, defaultColor = [0.9686, 0.9686, 0.949]) {
  if (!hex || typeof hex !== "string") return defaultColor;
  let cleanHex = hex.replace("#", "").trim();
  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (cleanHex.length !== 6) return defaultColor;
  const num = parseInt(cleanHex, 16);
  if (isNaN(num)) return defaultColor;
  return [
    ((num >> 16) & 255) / 255,
    ((num >> 8) & 255) / 255,
    (num & 255) / 255,
  ];
}

const VERTEX_SHADER_SRC = `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;
varying vec2 vUv;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec3 u_color_bg;
uniform vec3 u_color_1;
uniform vec3 u_color_2;
uniform vec3 u_color_3;
uniform vec3 u_color_4;

// Simplex Noise 2D by Stefan Gustavson / Ashima Arts
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187,
                      0.366025403784439,
                     -0.577350269189626,
                      0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0))
    + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  float aspect = u_resolution.x / u_resolution.y;
  vec2 p = uv;
  p.x *= aspect;

  // Slow, smooth animated flow
  float t = u_time * 0.08;

  // Multi-layered simplex noise motion
  float n1 = snoise(p * 0.95 + vec2(t * 0.18, t * 0.12));
  float n2 = snoise(p * 1.5 - vec2(t * 0.14, -t * 0.16) + n1 * 0.35);
  float n3 = snoise(p * 2.2 + vec2(-t * 0.1, t * 0.2) + n2 * 0.25);

  // Smooth blending transitions
  float b1 = smoothstep(-0.6, 0.6, n1);
  float b2 = smoothstep(-0.5, 0.5, n2);
  float b3 = smoothstep(-0.4, 0.7, n3);

  // Base background (warm off-white cream #F7F7F2)
  vec3 col = u_color_bg;

  // Blend Primary gradient: #E8EFE8
  col = mix(col, u_color_1, b1 * 0.75);

  // Blend Secondary gradient: #DCE8DE
  col = mix(col, u_color_2, b2 * 0.65);

  // Blend Third gradient: #F0EBDD
  col = mix(col, u_color_3, b3 * 0.55);

  // Blend Fourth gradient: #E5EAE2
  col = mix(col, u_color_4, (1.0 - b1) * b2 * 0.45);

  // Soft edge vignette blending out to the exact page background #F7F7F2
  float dist = distance(uv, vec2(0.5, 0.5));
  float edgeVignette = smoothstep(0.25, 0.9, dist);
  col = mix(col, u_color_bg, edgeVignette * 0.5);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function createShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("Shader compilation error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function Velaris({
  className = "",
  style = {},
  backgroundColor = "#F7F7F2",
  primaryGradient = "#E8EFE8",
  secondaryGradient = "#DCE8DE",
  thirdGradient = "#F0EBDD",
  fourthGradient = "#E5EAE2",
  // Backward compatibility aliases if passed
  primaryColor,
  secondaryColor,
  accentColor,
  lightColor,
  opacity = 0.18,
  speed = 1.0,
}) {
  const canvasRef = useRef(null);

  // Resolve color values with fallback to the user-specified light tints
  const colorBg = backgroundColor || "#F7F7F2";
  const color1 = primaryGradient || primaryColor || "#E8EFE8";
  const color2 = secondaryGradient || secondaryColor || "#DCE8DE";
  const color3 = thirdGradient || accentColor || "#F0EBDD";
  const color4 = fourthGradient || lightColor || "#E5EAE2";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Use alpha: true so the canvas never renders an opaque black buffer
    const gl =
      canvas.getContext("webgl", {
        alpha: true,
        antialias: false,
        depth: false,
        preserveDrawingBuffer: false,
      }) ||
      canvas.getContext("experimental-webgl", {
        alpha: true,
      });

    if (!gl) {
      // Graceful fallback: WebGL unsupported
      return;
    }

    const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);

    if (!vertexShader || !fragmentShader) {
      return;
    }

    const program = gl.createProgram();
    if (!program) return;

    gl.attachShader(program, vertexShader);
    gl.attachShader(program, fragmentShader);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Program link error:", gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Quad geometry: 2 triangles covering full clip space
    const quadVertices = new Float32Array([
      -1.0, -1.0,
       1.0, -1.0,
      -1.0,  1.0,
      -1.0,  1.0,
       1.0, -1.0,
       1.0,  1.0,
    ]);

    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    // Uniform locations
    const uTimeLocation = gl.getUniformLocation(program, "u_time");
    const uResolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const uColorBgLoc = gl.getUniformLocation(program, "u_color_bg");
    const uColor1Loc = gl.getUniformLocation(program, "u_color_1");
    const uColor2Loc = gl.getUniformLocation(program, "u_color_2");
    const uColor3Loc = gl.getUniformLocation(program, "u_color_3");
    const uColor4Loc = gl.getUniformLocation(program, "u_color_4");

    // Convert colors to RGB floats
    const bgRgb = hexToRgb(colorBg, [0.9686, 0.9686, 0.949]);
    const c1Rgb = hexToRgb(color1, [0.9098, 0.9373, 0.9098]);
    const c2Rgb = hexToRgb(color2, [0.8627, 0.9098, 0.8706]);
    const c3Rgb = hexToRgb(color3, [0.9412, 0.9216, 0.8667]);
    const c4Rgb = hexToRgb(color4, [0.8980, 0.9176, 0.8863]);

    gl.uniform3f(uColorBgLoc, bgRgb[0], bgRgb[1], bgRgb[2]);
    gl.uniform3f(uColor1Loc, c1Rgb[0], c1Rgb[1], c1Rgb[2]);
    gl.uniform3f(uColor2Loc, c2Rgb[0], c2Rgb[1], c2Rgb[2]);
    gl.uniform3f(uColor3Loc, c3Rgb[0], c3Rgb[1], c3Rgb[2]);
    gl.uniform3f(uColor4Loc, c4Rgb[0], c4Rgb[1], c4Rgb[2]);

    // Initial clear with warm off-white background color
    gl.clearColor(bgRgb[0], bgRgb[1], bgRgb[2], 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    let animationFrameId = null;
    let startTime = performance.now();
    let isDestroyed = false;

    const resize = () => {
      if (isDestroyed || !canvas) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const displayWidth = Math.max(1, Math.floor(rect.width * dpr));
      const displayHeight = Math.max(1, Math.floor(rect.height * dpr));

      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
        gl.viewport(0, 0, displayWidth, displayHeight);
        gl.uniform2f(uResolutionLocation, displayWidth, displayHeight);
      }
    };

    const resizeObserver = new ResizeObserver(() => {
      resize();
    });

    resizeObserver.observe(canvas);
    resize();

    const render = (currentTime) => {
      if (isDestroyed) return;
      const elapsedTime = ((currentTime - startTime) / 1000.0) * speed;
      gl.uniform1f(uTimeLocation, elapsedTime);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      isDestroyed = true;
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
      resizeObserver.disconnect();
      if (positionBuffer) gl.deleteBuffer(positionBuffer);
      if (program) {
        if (vertexShader) gl.deleteShader(vertexShader);
        if (fragmentShader) gl.deleteShader(fragmentShader);
        gl.deleteProgram(program);
      }
    };
  }, [
    colorBg,
    color1,
    color2,
    color3,
    color4,
    speed,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className={`velaris-canvas ${className}`.trim()}
      style={{
        display: "block",
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        opacity: opacity,
        pointerEvents: "none",
        ...style,
      }}
      aria-hidden="true"
    />
  );
}

export default Velaris;

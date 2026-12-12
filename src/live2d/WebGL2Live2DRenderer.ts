import { Physics3ChainOutput, ThorLive2DParams, ThorRigConfig } from './types';

const VERTEX_SHADER_SRC = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_uv;
uniform vec2 u_ctrlPts[16];
uniform float u_scale;
uniform vec2 u_shake;

out vec2 v_uv;

// Cubic Bernstein basis polynomials for 4x4 Cubic Bézier Surface FFD
float bernstein(int i, float t) {
  float omt = 1.0 - t;
  if (i == 0) return omt * omt * omt;
  if (i == 1) return 3.0 * t * omt * omt;
  if (i == 2) return 3.0 * t * t * omt;
  return t * t * t;
}

void main() {
  v_uv = a_uv;

  vec2 pos = vec2(0.0);
  for (int j = 0; j < 4; j++) {
    float bj = bernstein(j, a_uv.y);
    for (int i = 0; i < 4; i++) {
      float bi = bernstein(i, a_uv.x);
      pos += (bi * bj) * u_ctrlPts[j * 4 + i];
    }
  }

  pos = pos * u_scale + u_shake;
  gl_Position = vec4(pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 fragColor;

uniform sampler2D u_texDrunk;
uniform sampler2D u_texDemonIdle;
uniform sampler2D u_texDemonRoar;

uniform float u_time;
uniform float u_showDemon;     // 0 = Normal Drunk Thor (Dialogue), 1 = Storm Demon (Combat)
uniform float u_skillWeight;   // 0..1 smooth crossfade idle -> roar during skills/rage
uniform float u_rageMode;      // 0..1 permanent <50% HP rage aura
uniform float u_eyeGlow;
uniform float u_runeFreq;
uniform float u_drinkRipple;
uniform float u_drinkRippleMode;
uniform float u_hitInvert;

// Textures are pre-keyed via exterior parchment flood-fill on CPU before WebGL2 upload,
// so c.a is already 100% crisp transparent outside the black comic ink outline!
vec4 sampleKeyedPaper(sampler2D tex, vec2 uv) {
  return texture(tex, clamp(uv, 0.001, 0.999));
}

void main() {
  vec2 uv = v_uv;

  vec4 col;
  if (u_showDemon < 0.5) {
    // Opening Dialogue: Normal Drunk Thor seated behind the bar
    col = sampleKeyedPaper(u_texDrunk, uv);
  } else {
    // Combat: Pure Pseudo-Live2D Storm Demon Entity (full 100% Rage Form switch at <=50% HP!)
    vec4 dIdle = sampleKeyedPaper(u_texDemonIdle, uv);
    vec4 dRoar = sampleKeyedPaper(u_texDemonRoar, uv);
    float roarBlend = clamp(max(u_skillWeight, u_rageMode), 0.0, 1.0);
    col = mix(dIdle, dRoar, roarBlend);
  }

  if (col.a < 0.04) discard;

  // 1. Electric-Cyan & Abyssal-Purple Core / Rune Pulse
  float cyanMask = smoothstep(0.16, 0.50, (col.b + col.g * 0.65) - col.r * 1.35);
  float purpleMask = smoothstep(0.14, 0.45, (col.r * 0.7 + col.b) - col.g * 1.4);
  float coreZone = 1.0 - smoothstep(0.06, 0.28, length(uv - vec2(0.5, 0.36)));

  float pulse = 0.55 + 0.45 * sin(u_time * 3.8 * u_runeFreq + uv.y * 8.0);
  vec3 glowColor = mix(
    vec3(0.0, 0.92, 1.0),
    mix(vec3(0.0, 0.92, 1.0), vec3(0.74, 0.20, 1.0), 0.5 + 0.5 * sin(u_time * 12.0)),
    u_rageMode
  );
  col.rgb += glowColor * cyanMask * (0.28 + (u_eyeGlow - 1.0) * 0.55) * pulse;
  col.rgb += vec3(0.65, 0.16, 1.0) * purpleMask * (0.22 + u_rageMode * 0.45) * pulse;
  col.rgb += glowColor * coreZone * u_skillWeight * 0.25;

  // 2. Drink/Serve Impact Ripple (subtle cyan/flame wave rising across torso)
  if (u_drinkRipple > 0.001 && u_drinkRipple < 0.999) {
    float waveY = mix(0.86, 0.20, u_drinkRipple);
    float band = exp(-pow((uv.y - waveY) * 10.0, 2.0));
    float centerMask = 1.0 - smoothstep(0.18, 0.44, abs(uv.x - 0.5));
    vec3 rippleCol = mix(vec3(0.0, 0.95, 1.0), vec3(1.0, 0.44, 0.05), u_drinkRippleMode);
    col.rgb += rippleCol * band * centerMask * 0.9;
  }

  // 3. Punchy Dark-Tavern Contrast & Subtle Waist Shadow (solid, vivid presence)
  col.rgb *= vec3(0.96, 0.94, 0.98);
  col.rgb = clamp((col.rgb - 0.5) * 1.08 + 0.5, 0.0, 1.0);
  float sideRim = smoothstep(0.30, 0.50, abs(uv.x - 0.5)) * (1.0 - smoothstep(0.80, 0.98, uv.y));
  col.rgb += vec3(0.18, 0.09, 0.04) * sideRim * 0.45;
  // Gentle bottom shadow only at the very waist edge behind the bar
  float waistOcclusion = smoothstep(0.86, 1.0, uv.y);
  col.rgb *= mix(1.0, 0.62, waistOcclusion);

  // Rage transform subtle violet aura
  if (u_rageMode > 0.05 && u_showDemon > 0.5) {
    float edgeAura = smoothstep(0.26, 0.54, length(uv - vec2(0.5, 0.46)));
    col.rgb += vec3(0.50, 0.08, 0.88) * edgeAura * u_rageMode * (0.20 + 0.08 * sin(u_time * 6.0));
  }

  // 4. Hit Impact Flash (0.0s ~ 0.10s): High-contrast B&W invert
  if (u_hitInvert > 0.5) {
    float gray = dot(col.rgb, vec3(0.299, 0.587, 0.114));
    float inv = 1.0 - gray;
    float contrasted = clamp((inv - 0.5) * 2.3 + 0.5, 0.0, 1.0);
    col.rgb = vec3(contrasted);
  }

  fragColor = col;
}
`;

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Unable to create WebGL2 shader');
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`WebGL2 shader compile error: ${log}`);
  }
  return shader;
}

/**
 * Exterior Parchment Flood-Fill Keying:
 * Removes 100% of the textured warm parchment/white studio background starting from the
 * image borders, stopping cleanly at Thor's thick black ink outlines so interior highlights,
 * glowing cyan core, and armor stay 100% solid opaque!
 */
function createParchmentKeyedCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const maxW = 1024;
  const scale = Math.min(1, maxW / img.width);
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Sample average paper tone from the 4 corners
  const visited = new Uint8Array(w * h);
  const isBg = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isPaperPixel = (p: number) => {
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    // Matches textured warm beige/cream parchment paper while stopping dead at dark ink or vivid cyan/purple
    return luma > 168 && sat < 0.24;
  };

  const trySeed = (x: number, y: number) => {
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isPaperPixel(idx * 4)) {
      visited[idx] = 1;
      isBg[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    trySeed(x, 0);
    trySeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    trySeed(0, y);
    trySeed(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const cx = idx % w;
    const cy = (idx - cx) / w;
    if (cx > 0) trySeed(cx - 1, cy);
    if (cx < w - 1) trySeed(cx + 1, cy);
    if (cy > 0) trySeed(cx, cy - 1);
    if (cy < h - 1) trySeed(cx, cy + 1);
  }

  // ONLY remove exterior flood-filled background pixels (`isBg[i]`) — NEVER punch holes inside the character!
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (isBg[i]) {
      data[p + 3] = 0;
    } else {
      // 1px soft anti-alias defringe ONLY on outer silhouette edge directly touching exterior background
      const cx = i % w;
      const cy = (i - cx) / w;
      const touchesBg =
        (cx > 0 && isBg[i - 1]) ||
        (cx < w - 1 && isBg[i + 1]) ||
        (cy > 0 && isBg[i - w]) ||
        (cy < h - 1 && isBg[i + w]);
      if (touchesBg) {
        const luma = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
        const maxC = Math.max(data[p], data[p + 1], data[p + 2]);
        const minC = Math.min(data[p], data[p + 1], data[p + 2]);
        const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
        if (luma > 155 && sat < 0.22) {
          data[p + 3] = 0;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Restrained Pseudo-Live2D WebGL2 Renderer:
 * Keeps the 4x4 Cubic Bézier FFD subtle and organic (gentle breathing, soft floating sway,
 * clean skill/rage crossfade, crisp hit flash — ZERO grotesque warping!).
 */
export class WebGL2Live2DRenderer {
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject | null = null;
  private indexCount = 0;
  private textures: Record<string, WebGLTexture | null> = {};
  private ctrlPts = new Float32Array(32);
  private uniforms: Record<string, WebGLUniformLocation | null> = {};
  public isReady = false;

  constructor(private canvas: HTMLCanvasElement) {
    this.initWebGL2();
  }

  private initWebGL2() {
    const gl = this.canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
    });
    if (!gl) return;
    this.gl = gl;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    const program = gl.createProgram()!;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('WebGL2 link error:', gl.getProgramInfoLog(program));
      return;
    }
    this.program = program;
    gl.useProgram(program);

    const segs = 20;
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let y = 0; y <= segs; y++) {
      for (let x = 0; x <= segs; x++) {
        uvs.push(x / segs, y / segs);
      }
    }
    for (let y = 0; y < segs; y++) {
      for (let x = 0; x < segs; x++) {
        const i0 = y * (segs + 1) + x;
        const i1 = i0 + 1;
        const i2 = i0 + (segs + 1);
        const i3 = i2 + 1;
        indices.push(i0, i1, i2, i1, i3, i2);
      }
    }
    this.indexCount = indices.length;

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    this.vao = vao;

    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uvs), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const ebo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    const uniformNames = [
      'u_ctrlPts',
      'u_scale',
      'u_shake',
      'u_texDrunk',
      'u_texDemonIdle',
      'u_texDemonRoar',
      'u_time',
      'u_showDemon',
      'u_skillWeight',
      'u_rageMode',
      'u_eyeGlow',
      'u_runeFreq',
      'u_drinkRipple',
      'u_drinkRippleMode',
      'u_hitInvert',
    ];
    for (const name of uniformNames) {
      this.uniforms[name] = gl.getUniformLocation(program, name);
    }

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  public async loadRigTextures(rig: ThorRigConfig): Promise<void> {
    const gl = this.gl;
    if (!gl) return;

    const entries: Array<[string, string]> = [
      ['drunk', rig.textures.idle_drunk],
      ['demonIdle', rig.textures.Body_Rage_Overlay],
      ['demonRoar', rig.textures.FX_Chains_Lightning],
    ];

    await Promise.all(
      entries.map(
        ([key, url]) =>
          new Promise<void>((resolve) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              const keyedCanvas = createParchmentKeyedCanvas(img);
              const tex = gl.createTexture();
              gl.bindTexture(gl.TEXTURE_2D, tex);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
              gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, keyedCanvas);
              this.textures[key] = tex;
              resolve();
            };
            img.onerror = () => resolve();
            img.src = url;
          })
      )
    );

    this.isReady = true;
  }

  /**
   * Restrained 4x4 Cubic Bézier FFD lattice:
   * Preserves crisp illustration proportions with natural breathing, subtle floating sway,
   * and gentle hit recoil — ZERO distorted stretching!
   */
  private updateControlPoints(p: ThorLive2DParams, phys: Physics3ChainOutput) {
    // Gentle, restrained amplitudes (30%~35% of previous aggressive values)
    const breathY = p.ParamBodyAngleY * 0.032; // subtle chest rise & fall
    const gentleSwayX = p.ParamBodyAngleZ * 0.025 + p.ParamAngleX * 0.018;
    const headPitchY = p.ParamAngleY * 0.024;
    const subtleTilt = p.ParamAngleZ * 0.035;

    for (let j = 0; j < 4; j++) {
      const vNorm = j / 3;
      const baseY = 1.0 - vNorm * 2.0;
      const upperWeight = 1.0 - vNorm; // anchored at bottom waist, breathing upward

      for (let i = 0; i < 4; i++) {
        const uNorm = i / 3;
        const baseX = -1.0 + uNorm * 2.0;

        let x = baseX;
        let y = baseY;

        // Gentle chest/shoulder breathing expansion
        const chestBreathExpand = j === 1 || j === 2 ? p.ParamBodyAngleY * 0.014 * Math.sign(baseX) : 0;
        x += gentleSwayX * upperWeight + chestBreathExpand;
        y += breathY * (0.25 + upperWeight * 0.85);

        // Very subtle top-row head tilt & pitch
        if (j === 0) {
          x += subtleTilt * 0.65 + phys.hairFrontX * 0.012;
          y += headPitchY;
        }

        // Subtle floating shoulder armor & chain drift on outer edges
        if ((j === 1 || j === 2) && (i === 0 || i === 3)) {
          y += phys.shoulderFurY * 0.014;
          x += phys.chainsLightningX * 0.012;
        }

        const idx = (j * 4 + i) * 2;
        this.ctrlPts[idx] = x;
        this.ctrlPts[idx + 1] = y;
      }
    }
  }

  public render(
    p: ThorLive2DParams,
    phys: Physics3ChainOutput,
    timeSec: number,
    showDemon: boolean
  ) {
    const gl = this.gl;
    if (!gl || !this.program || !this.vao || !this.isReady) return;

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    this.updateControlPoints(p, phys);

    const bindTex = (unit: number, key: string, uniformName: string) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[key] ?? null);
      gl.uniform1i(this.uniforms[uniformName], unit);
    };
    bindTex(0, 'drunk', 'u_texDrunk');
    bindTex(1, 'demonIdle', 'u_texDemonIdle');
    bindTex(2, 'demonRoar', 'u_texDemonRoar');

    // Bring Boss closer with 1.16x base presence scale
    const clampedScale = Math.max(1.08, Math.min(1.24, p.ParamModelScale * 1.16));

    gl.uniform2fv(this.uniforms.u_ctrlPts, this.ctrlPts);
    gl.uniform1f(this.uniforms.u_scale, clampedScale);
    gl.uniform2f(this.uniforms.u_shake, p.MicroShakeX * 0.6, p.MicroShakeY * 0.6);
    gl.uniform1f(this.uniforms.u_time, timeSec);
    gl.uniform1f(this.uniforms.u_showDemon, showDemon ? 1.0 : 0.0);
    gl.uniform1f(this.uniforms.u_skillWeight, p.PoseRoarWeight);
    gl.uniform1f(this.uniforms.u_rageMode, p.ParamRageMode);
    gl.uniform1f(this.uniforms.u_eyeGlow, p.ParamEyeGlowIntensity);
    gl.uniform1f(this.uniforms.u_runeFreq, p.ParamRuneFlickerFreq);
    gl.uniform1f(this.uniforms.u_drinkRipple, p.ParamDrinkRipple);
    gl.uniform1f(this.uniforms.u_drinkRippleMode, p.ParamDrinkRippleMode);
    gl.uniform1f(this.uniforms.u_hitInvert, p.ParamHitInvert);

    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  public dispose() {
    const gl = this.gl;
    if (!gl) return;
    Object.values(this.textures).forEach((tex) => {
      if (tex) gl.deleteTexture(tex);
    });
    if (this.program) gl.deleteProgram(this.program);
    if (this.vao) gl.deleteVertexArray(this.vao);
  }
}

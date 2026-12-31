var Jr = Object.defineProperty;
var es = (n, e, t) => e in n ? Jr(n, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : n[e] = t;
var m = (n, e, t) => es(n, typeof e != "symbol" ? e + "" : e, t);
function ts(n, e) {
  return n.channels === e.channels;
}
const _e = 8;
class Ct {
  constructor(e, t, i) {
    m(this, "autoUpdateOutputBuffer", !0);
    m(this, "_label");
    m(this, "_device");
    m(this, "_outputBuffers", {});
    m(this, "_pipeline");
    m(this, "_bindGroups", []);
    m(this, "_needsUpdatePipeline", !0);
    m(this, "_needsResizeBuffer", !0);
    m(this, "_inputs", []);
    m(this, "_outputs", []);
    m(this, "_uniforms", []);
    m(this, "_uniformBuffers", {});
    m(this, "_width", 10);
    m(this, "_height", 10);
    m(this, "_execWidth");
    m(this, "_execHeight");
    m(this, "_csCode", "");
    m(this, "_csMain");
    m(this, "_csDefine");
    m(this, "_groupOffsets", {
      inputs: 0,
      uniforms: 1,
      outputs: 2
    });
    this._label = e, this._device = t, this._csMain = i.csMain, this._csDefine = i.csDefine, this._inputs = i.inputs, this._outputs = i.outputs, this._uniforms = i.uniforms, this.autoUpdateOutputBuffer = i.autoUpdateOutputBuffer ?? !0, i.uniforms.forEach((r) => {
      this._uniformBuffers[r.label] = t.createBuffer({
        label: this._label,
        size: r.data.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
      }), this._device.queue.writeBuffer(
        this._uniformBuffers[r.label],
        0,
        r.data
      );
    });
  }
  setCSCode({ csDefine: e, csMain: t }) {
    this._csDefine = e, this._csMain = t, this._needsUpdatePipeline = !0;
  }
  setSize(e, t) {
    e = Math.ceil(e), t = Math.ceil(t);
    const i = e !== this._width || t !== this._height;
    this._width = e, this._height = t, i && (this._needsResizeBuffer = !0, this._needsUpdatePipeline = !0);
  }
  setExecuteSize(e, t) {
    e = Math.ceil(e), t = Math.ceil(t), this._execWidth = e, this._execHeight = t;
  }
  setOutputParams(e) {
    this.autoUpdateOutputBuffer && this._updateOutputBuffers(e), this._needsUpdatePipeline = !0;
  }
  setOutputBuffers(e) {
    this._outputBuffers = Object.keys(e).reduce((t, i) => (t[i] = {
      buffer: e[i],
      params: { channels: 4 }
    }, t), {});
  }
  setUniform(e, t) {
    const i = this._uniformBuffers[e];
    this._device.queue.writeBuffer(i, 0, t);
  }
  getOutput(e) {
    return this._needsResizeBuffer && this.autoUpdateOutputBuffer && (this._resizeOutputBuffers(), this._needsResizeBuffer = !1), this._outputBuffers[e].buffer;
  }
  bufferBytes(e = !0) {
    let t = 0;
    for (const i of Object.values(this._uniformBuffers)) t += i.size;
    if (e)
      for (const i of Object.values(this._outputBuffers)) t += i.buffer.size;
    return t;
  }
  dispose(e = !0) {
    Object.keys(this._uniformBuffers).forEach((t) => {
      this._uniformBuffers[t].destroy();
    }), e && Object.keys(this._outputBuffers).forEach((t) => {
      this._outputBuffers[t].buffer.destroy();
    });
  }
  _createBuffer(e) {
    const t = this._width * this._height * 4 * 4;
    return this._device.createBuffer({
      label: this._label,
      // webgpu needs buffer at least 80 bytes.
      size: Math.max(t, 80),
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
    });
  }
  _resizeOutputBuffers() {
    const e = this._outputBuffers;
    for (const t in e) {
      const { buffer: i, params: r } = e[t];
      i.destroy(), e[t].buffer = this._createBuffer(r);
    }
  }
  _updateOutputBuffers(e) {
    var i, r;
    const t = this._outputBuffers;
    for (const s in e) {
      const o = e[s];
      if (!ts(
        o,
        ((i = t[s]) == null ? void 0 : i.params) || {}
      )) {
        (r = t[s]) == null || r.buffer.destroy();
        const a = this._createBuffer(o);
        t[s] = {
          buffer: a,
          params: o
        };
      }
    }
  }
  _updatePipeline(e, t) {
    if (!this._needsUpdatePipeline)
      return;
    this._needsUpdatePipeline = !1;
    const i = this._device, r = this._getFullCs(e, t);
    r !== this._csCode && (this._csCode = r, this._pipeline = i.createComputePipeline({
      label: this._label,
      layout: "auto",
      compute: {
        module: i.createShaderModule({
          label: this._label,
          code: r
        }),
        entryPoint: "main"
      }
    }), this._updateBindGroups());
  }
  _getFullCs(e, t) {
    const i = this._inputs, r = this._uniforms;
    let s = 0;
    const o = this._groupOffsets = {
      inputs: 0,
      uniforms: 0,
      outputs: 0
    };
    return i.length > 0 && s++, r.length > 0 && (o.uniforms = s, s++), o.outputs = s, `
${i.sort().map((u, c) => {
      const p = `@group(${o.inputs}) @binding(${c}) `, l = `in_${u}`;
      return t[u] === "texture" ? `${p} var ${l}: texture_2d<f32>;` : `${p} var<storage, read> ${l}: array<vec${e[u].channels}f>;`;
    }).join(`
`)}
${this._uniforms.map(
      (u, c) => `@group(${o.uniforms}) @binding(${c}) var<uniform> ${u.label}: ${u.type};`
    ).join(`
`)}

${this._outputs.map(
      (u, c) => `@group(${o.outputs}) @binding(${c}) var<storage, read_write> out_${u}: array<vec${this._outputBuffers[u].params.channels}f>;`
    ).join(`
`)}
${this._csDefine ?? ""}
@compute @workgroup_size(${_e}, ${_e}, 1)
fn main(@builtin(global_invocation_id) globalId: vec3u) {
${this._csMain}
}
`;
  }
  _updateBindGroups() {
    const e = [], t = this._device, i = this._groupOffsets;
    this._uniforms.length > 0 && (e[i.uniforms] = t.createBindGroup({
      label: this._label,
      layout: this._pipeline.getBindGroupLayout(i.uniforms),
      entries: this._uniforms.map(
        (r, s) => ({
          binding: s,
          resource: {
            buffer: this._uniformBuffers[r.label]
          }
        })
      )
    })), this._bindGroups = e;
  }
  createPass(e, t) {
    this._needsResizeBuffer && this.autoUpdateOutputBuffer && (this._resizeOutputBuffers(), this._needsResizeBuffer = !1);
    const i = this._inputs.reduce((o, a) => (o[a] = t[a].buffer ? "buffer" : "texture", o), {});
    this._updatePipeline(t, i);
    const r = this._groupOffsets;
    this._inputs.length > 0 && (this._bindGroups[r.inputs] = this._device.createBindGroup({
      label: this._label,
      layout: this._pipeline.getBindGroupLayout(r.inputs),
      entries: this._inputs.map((o, a) => ({
        binding: a,
        // TODO
        resource: t[o].buffer ? {
          buffer: t[o].buffer
        } : t[o].texture.createView()
      }))
    })), this._bindGroups[r.outputs] = this._device.createBindGroup({
      label: this._label,
      layout: this._pipeline.getBindGroupLayout(r.outputs),
      entries: this._outputs.map((o, a) => ({
        binding: a,
        resource: {
          buffer: this._outputBuffers[o].buffer
        }
      }))
    });
    const s = e.beginComputePass();
    s.setPipeline(this._pipeline), this._bindGroups.forEach((o, a) => {
      s.setBindGroup(a, o);
    }), s.dispatchWorkgroups(
      Math.ceil((this._execWidth ?? this._width) / _e),
      Math.ceil((this._execHeight ?? this._height) / _e),
      1
    ), s.end();
  }
}
const wt = 34028234663852886e22;
function vt(n, e, t) {
  return Number.isNaN(n) ? 0 : Math.min(Math.max(n, e), t);
}
const Dt = (
  /* wgsl */
  `
const FLT_MAX = 3.4028234663852886e38;
fn sanitize(v: vec3f, lo: f32, hi: f32) -> vec3f {
  let bits = bitcast<vec3u>(v);
  let magnitude = bits & vec3u(0x7fffffffu);
  let negative = (bits & vec3u(0x80000000u)) != vec3u(0u);
  let infinite = select(vec3f(hi), vec3f(lo), negative);
  let clamped = select(clamp(v, vec3f(lo), vec3f(hi)), infinite, magnitude == vec3u(0x7f800000u));
  return select(clamped, vec3f(0.0), magnitude > vec3u(0x7f800000u));
}
`
), ki = 1412.83765, Pi = 1.64593172, Si = 0.431384981, Bi = -0.00294139609, Ti = 0.192653254, Ii = 0.00626026094, Mi = 0.998620152, Rn = 15794576e-13, Nn = 0.0322087631, Xn = 0.00223151711, Yn = 0.370974749, Gn = 65504, Fn = qn(Gn), Hn = 1 / Fn, jn = Fn, Vt = Math.log(Gn + 1), Vn = 1 / Vt;
function qn(n) {
  return n <= Rn ? ki * n : n <= Nn ? Pi * Math.pow(n, Si) + Bi : Ti * Math.log(n + Ii) + Mi;
}
function is(n) {
  return n <= Xn ? n / ki : n <= Yn ? Math.pow((n - Bi) / Pi, 1 / Si) : Math.exp((n - Mi) / Ti) - Ii;
}
function ns(n, e) {
  return e === "log" ? Math.log(n + 1) * Vn : qn(n) * Hn;
}
function rs(n, e) {
  return e === "log" ? Math.exp(n * Vt) - 1 : is(n * jn);
}
function ss({
  data: n,
  channels: e,
  inputScale: t,
  transfer: i = "pu"
}) {
  const r = new Float32Array(n);
  for (let s = 0; s < r.length; s += e)
    for (let o = 0; o < 3; o++)
      r[s + o] = ns(
        vt(r[s + o] * t, 0, wt),
        i
      );
  return r;
}
function os({
  data: n,
  channels: e,
  inputScale: t,
  transfer: i = "pu"
}) {
  const r = new Float32Array(n), s = 1 / t;
  for (let o = 0; o < r.length; o += e)
    for (let a = 0; a < 3; a++)
      r[o + a] = rs(vt(r[o + a], 0, wt), i) * s;
  return r;
}
function as({
  data: n,
  channels: e
}) {
  let t = 0;
  for (let o = 0; o < n.length; o += e) {
    const a = vt(n[o], 0, wt), u = vt(n[o + 1], 0, wt), c = vt(n[o + 2], 0, wt), p = 0.212671 * a + 0.71516 * u + 0.072169 * c;
    t += Math.log2(p + 1e-4);
  }
  const i = n.length / e, r = t / i;
  return 0.18 / Math.pow(2, r);
}
const Kn = `
const a = ${ki};
const b = ${Pi};
const c = ${Si};
const d = ${Bi};
const e = ${Ti};
const f = ${Ii};
const g = ${Mi};
const y0 =${Rn};
const y1 =${Nn};
const x0 =${Xn};
const x1 =${Yn};

const normScale = ${Hn};
const rcpNormScale = ${jn};
`;
function Qn(n) {
  return (
    /* wgsl */
    `
${Kn}
const logXMax = ${Vt};
const logNormScale = ${Vn};
${n === "log" ? "fn HDRForward(y: f32) -> f32 { return log(y + 1.0) * logNormScale; }" : `fn HDRForward(y: f32) -> f32 {
  if (y <= y0) { return a * y * normScale; }
  else if (y <= y1) { return (b * pow(y, c) + d) * normScale; }
  else { return (e * log(y + f) + g) * normScale; }
}`}`
  );
}
function Zn(n) {
  return (
    /* wgsl */
    `
${Kn}
const logXMax = ${Vt};
${n === "log" ? "fn HDRInverse(x: f32) -> f32 { return exp(x * logXMax) - 1.0; }" : `fn HDRInverse(x: f32) -> f32 {
  let y = x * rcpNormScale;
  if (y <= x0) { return y / a; }
  else if (y <= x1) { return pow((y - d) / b, 1 / c); }
  else { return exp((y - g) / e) - f; }
}`}
`
  );
}
class hi {
  constructor(e, t, i, r) {
    this.x = e, this.y = t, this.width = i, this.height = r;
  }
}
function Jn(n, e, t) {
  return e ? "let color = sanitize(vec3f(1.0 - col.a), 0.0, 1.0);" : n ? `let scaled = sanitize(col.rgb * ${t}, 0.0, FLT_MAX);
let color = vec3f(HDRForward(scaled.r), HDRForward(scaled.g), HDRForward(scaled.b));` : "let color = sanitize(col.rgb, 0.0, 1.0);";
}
function er(n, e) {
  return (
    /* wgsl */
    `
// The network output may contain negative values or NaNs.
let denoised = sanitize(col.rgb, 0.0, ${n && !e ? "FLT_MAX" : "1.0"});
if (${e}) {
  out_color[outIdx] = vec4f(raw.rgb, 1.0 - denoised.r);
}
else if (${n}) {
  out_color[outIdx] = vec4f(
    vec3f(HDRInverse(denoised.r), HDRInverse(denoised.g), HDRInverse(denoised.b)) / inputScale,
    // Pick the alpha
    raw.a
  );
}
else {
  out_color[outIdx] = vec4f(denoised, raw.a);
}
`
  );
}
function Vi(n, e, t = !1) {
  return (
    /* wgsl */
    `
${Zn(e)}
${Dt}
struct Params {
  width: u32, networkWidth: u32, firstRow: u32, rows: u32, sourceRow: u32, inputScale: f32,
  outputX: u32, sourceX: u32, outputWidth: u32,
}
@group(0) @binding(0) var<storage, read> in_color: array<vec4f>;
@group(0) @binding(1) var<storage, read> in_raw: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> out_color: array<vec4f>;
@group(0) @binding(3) var<uniform> params: Params;

@compute @workgroup_size(${_e}, ${_e})
fn main(@builtin(global_invocation_id) gid: vec3u) {
  if (gid.x >= params.outputWidth || gid.y >= params.rows) { return; }
  let row = gid.y + params.firstRow;
  let x = gid.x + params.outputX;
  let inIdx = (row - params.sourceRow) * params.networkWidth + x - params.sourceX;
  let outIdx = row * params.width + x;
  let col = in_color[inIdx];
  let raw = in_raw[outIdx];
  let inputScale = params.inputScale;
  ${er(n, t)}
}
`
  );
}
function fi(n, e, t, i, r = !1) {
  const s = ["color", "albedo", "normal"].slice(0, e), o = s.flatMap((c) => ["r", "g", "b"].map((p) => `${c}.${p}`)), a = Math.ceil(o.length / 4), u = n === "fp16" ? "vec4<f16>" : "vec4f";
  return (
    /* wgsl */
    `
${n === "fp16" ? "enable f16;" : ""}
${Qn(i)}
${Dt}
struct Params {
  imageSize: vec2i,
  tileSize: vec2i,
  tileOffset: vec2i,
  inputScale: f32,
}
${s.map(
      (c, p) => `@group(0) @binding(${p}) var<storage, read> in_${c}: array<vec4f>;`
    ).join(`
`)}
@group(0) @binding(${s.length}) var<storage, read_write> outData: array<${u}>;
@group(0) @binding(${s.length + 1}) var<uniform> params: Params;

@compute @workgroup_size(${_e}, ${_e})
fn main(@builtin(global_invocation_id) gid: vec3u) {
  let xy = vec2i(gid.xy);
  if (any(xy >= params.tileSize)) { return; }
  let outIdx = (xy.y * params.tileSize.x + xy.x) * ${a};
  let position = xy + params.tileOffset;
  if (any(position < vec2i(0)) || any(position >= params.imageSize)) {
${Array.from({ length: a }, (c, p) => `outData[outIdx + ${p}] = ${u}(0.0);`).join(`
    `)}
return;
  }
  let inIdx = position.y * params.imageSize.x + position.x;
  let col = in_color[inIdx];
  ${Jn(t, r, "params.inputScale")}
  ${s.slice(1).map((c) => `let ${c} = sanitize(in_${c}[inIdx].rgb, 0.0, 1.0);`).join(`
  `)}
  ${Array.from({ length: a }, (c, p) => {
      const l = [0, 1, 2, 3].map((d) => o[p * 4 + d] ?? "0.0");
      return `outData[outIdx + ${p}] = ${u}(vec4f(${l.join(", ")}));`;
    }).join(`
  `)}
}`
  );
}
const qi = 32;
class us {
  constructor(e, t, i = "pu") {
    m(this, "_inputPassAux");
    m(this, "_inputPassColor");
    m(this, "_outputPass");
    m(this, "_copyPass");
    m(this, "_packedInputPipelines", /* @__PURE__ */ new Map());
    m(this, "_packedInputUniform");
    m(this, "_inputScale", 1);
    m(this, "_isInputTexture");
    m(this, "_denoiseAlpha");
    this._device = e, this._isHDR = t, this._hdrTransfer = i;
    const r = [
      {
        label: "inputScale",
        type: "f32",
        data: new Float32Array([1])
      },
      {
        label: "inputSize",
        type: "vec2i",
        data: new Int32Array(2)
      },
      {
        label: "outputSize",
        type: "vec2i",
        data: new Int32Array(2)
      },
      {
        label: "inputOffset",
        type: "vec2i",
        data: new Int32Array(2)
      }
    ];
    this._inputPassAux = new Ct("inputPassAux", this._device, {
      inputs: ["color", "albedo", "normal"],
      outputs: ["color", "albedo", "normal"],
      uniforms: r,
      csDefine: "",
      csMain: ""
    }), this._inputPassColor = new Ct("inputPassColor", this._device, {
      inputs: ["color"],
      outputs: ["color"],
      uniforms: r,
      csDefine: "",
      csMain: ""
    }), this._outputPass = new Ct("outputPass", this._device, {
      inputs: ["color", "raw"],
      outputs: ["color"],
      uniforms: [
        {
          label: "inputScale",
          type: "f32",
          data: new Float32Array([1])
        },
        {
          label: "inputSize",
          type: "vec2i",
          data: new Int32Array(2)
        },
        {
          label: "outputSize",
          type: "vec2i",
          data: new Int32Array(2)
        },
        {
          label: "imageSize",
          type: "vec2i",
          data: new Int32Array(2)
        },
        {
          label: "inputOffset",
          type: "vec2i",
          data: new Int32Array(2)
        },
        {
          label: "outputOffset",
          type: "vec2i",
          data: new Int32Array(2)
        }
      ],
      csDefine: "",
      csMain: ""
    }), this._copyPass = new Ct("copyPass", this._device, {
      inputs: ["color"],
      outputs: ["color"],
      autoUpdateOutputBuffer: !1,
      uniforms: [
        {
          label: "size",
          type: "vec2i",
          data: new Int32Array(2)
        }
      ],
      csMain: (
        /*wgsl*/
        `
if (any(globalId.xy >= vec2u(size))) {
  return;
}
let outIdx = i32(globalId.x + globalId.y * u32(size.x));
out_color[outIdx] = textureLoad(in_color, globalId.xy, 0);
`
      )
    }), this._inputPassAux.setOutputParams({
      color: { channels: 3 },
      albedo: { channels: 3 },
      normal: { channels: 3 }
    }), this._inputPassColor.setOutputParams({
      color: { channels: 3 }
    }), this._outputPass.setOutputParams({
      color: { channels: 4 }
    });
  }
  _updatePasses(e, t = !1) {
    if (this._isInputTexture === e && this._denoiseAlpha === t)
      return;
    this._isInputTexture = e, this._denoiseAlpha = t;
    const i = this._isHDR, r = Qn(this._hdrTransfer) + Dt;
    function s(u) {
      return e ? `textureLoad(in_${u}, vec2u(inputPosition), 0)` : `in_${u}[inIdx]`;
    }
    function o(u) {
      return (
        /* wgsl */
        `
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let outIdx = y * outputSize.x + x;
let inputPosition = vec2i(x, y) + inputOffset;
// Padding is zero in network space, including when denoising inverted alpha.
if (any(inputPosition < vec2i(0)) || any(inputPosition >= inputSize)) {
  ${u.map((p) => `out_${p}[outIdx] = vec3f(0.0);`).join(`
  `)}
  return;
}
`
      );
    }
    const a = (
      /* wgsl */
      `
let inIdx = inputPosition.y * inputSize.x + inputPosition.x;
let col = ${s("color")};

${Jn(i, t, "inputScale")}
out_color[outIdx] = color;
`
    );
    this._inputPassAux.setCSCode({
      csDefine: r,
      csMain: (
        /* wgsl */
        `
${o(["color", "albedo", "normal"])}
${a}
let alb = ${s("albedo")};
let nor = ${s("normal")};
// Normals arrive [0, 1]-encoded, so OIDN's [-1, 1] clamp becomes [0, 1].
out_normal[outIdx] = sanitize(nor.rgb, 0.0, 1.0);
out_albedo[outIdx] = sanitize(alb.rgb, 0.0, 1.0);
  `
      )
    }), this._inputPassColor.setCSCode({
      csDefine: r,
      csMain: (
        /* wgsl */
        `
${o(["color"])}
${a}
`
      )
    }), this._outputPass.setCSCode({
      csDefine: Zn(this._hdrTransfer) + Dt,
      csMain: (
        /* wgsl */
        `
let x = i32(globalId.x);
let y = i32(globalId.y);
if (x >= outputSize.x || y >= outputSize.y) {
  return;
}
let inIdx = (y + inputOffset.y) * inputSize.x + x + inputOffset.x;
let outIdx = (y + outputOffset.y) * imageSize.x + x + outputOffset.x;
let col = in_color[inIdx];
let raw = ${e ? "textureLoad(in_raw, globalId.xy + vec2u(outputOffset), 0)" : "in_raw[outIdx]"};

${er(i, t)}
`
      )
    });
  }
  /** HDR color scale applied before the transfer function and undone on output. */
  setInputScale(e) {
    if (e === this._inputScale) return;
    this._inputScale = e;
    const t = new Float32Array([e]);
    this._inputPassAux.setUniform("inputScale", t), this._inputPassColor.setUniform("inputScale", t), this._outputPass.setUniform("inputScale", t);
  }
  setImageSize(e, t) {
    this._outputPass.setUniform("imageSize", new Int32Array([e, t])), this._outputPass.setSize(e, t), this._copyPass.setSize(e, t), this._copyPass.setUniform("size", new Int32Array([e, t]));
  }
  setInputTile(e) {
    const t = new Int32Array([e.width, e.height]);
    this._outputPass.setUniform("inputSize", t);
  }
  setOutputTile(e, t) {
    const i = this._outputPass, r = new Int32Array([e.width, e.height]), s = e.x - t.x, o = e.y - t.y;
    i.setUniform("outputSize", r), i.setUniform("inputOffset", new Int32Array([s, o])), i.setUniform(
      "outputOffset",
      new Int32Array([e.x, e.y])
    ), i.setExecuteSize(r[0], r[1]);
  }
  forward(e, t, i, r, s, o, a, u) {
    const c = r instanceof GPUTexture;
    this._updatePasses(c, a);
    const p = s && o ? this._inputPassAux : this._inputPassColor;
    p.setUniform("inputSize", new Int32Array([e, t])), p.setUniform("inputOffset", new Int32Array([i.x, i.y])), p.setUniform("outputSize", new Int32Array([i.width, i.height])), p.setSize(i.width, i.height);
    const l = u ?? this._device.createCommandEncoder();
    function d(h) {
      return h instanceof GPUTexture ? {
        texture: h,
        channels: 4
      } : {
        buffer: h,
        channels: 4
      };
    }
    return s && o ? this._inputPassAux.createPass(l, {
      color: d(r),
      albedo: d(s),
      normal: d(o)
    }) : this._inputPassColor.createPass(l, {
      color: d(r)
    }), u || this._device.queue.submit([l.finish()]), s && o ? {
      color: this._inputPassAux.getOutput("color"),
      albedo: this._inputPassAux.getOutput("albedo"),
      normal: this._inputPassAux.getOutput("normal")
    } : {
      color: this._inputPassColor.getOutput("color")
    };
  }
  forwardPacked(e, t, i, r, s, o, a, u = !1) {
    const c = this._device;
    this._updatePasses(!1, u);
    const p = `${r}/${t.length}/${u}`;
    let l = this._packedInputPipelines.get(p);
    if (!l) {
      const _ = fi(
        r,
        t.length,
        this._isHDR,
        this._hdrTransfer,
        u
      );
      l = c.createComputePipeline({
        label: "oidn/forward-packed",
        layout: "auto",
        compute: { module: c.createShaderModule({ code: _ }), entryPoint: "main" }
      }), this._packedInputPipelines.set(p, l);
    }
    const d = this._packedInputUniform ?? (this._packedInputUniform = c.createBuffer({
      label: "oidn/forward-packed/params",
      size: qi,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    })), h = new ArrayBuffer(qi);
    new Int32Array(h, 0, 6).set([s, o, a.width, a.height, a.x, a.y]), new Float32Array(h, 24, 1)[0] = this._inputScale, c.queue.writeBuffer(d, 0, h);
    const f = c.createBindGroup({
      layout: l.getBindGroupLayout(0),
      entries: [...t, i, d].map((_, v) => ({
        binding: v,
        resource: { buffer: _ }
      }))
    }), g = e.beginComputePass({ label: "oidn/forward-packed" });
    g.setPipeline(l), g.setBindGroup(0, f), g.dispatchWorkgroups(
      Math.ceil(a.width / _e),
      Math.ceil(a.height / _e)
    ), g.end();
  }
  inverse(e, t, i) {
    const r = this._device, s = i ?? r.createCommandEncoder(), o = this._outputPass;
    return o.createPass(s, {
      color: { buffer: e, channels: 4 },
      raw: t instanceof GPUBuffer ? { buffer: t, channels: 4 } : { texture: t, channels: 4 }
    }), i || this._device.queue.submit([s.finish()]), o.getOutput("color");
  }
  copyInputDataToOutput(e, t) {
    const i = t ?? this._device.createCommandEncoder(), s = this._outputPass.getOutput("color"), o = this._copyPass;
    e instanceof GPUTexture ? (o.setOutputBuffers({
      color: s
    }), o.createPass(i, {
      color: { texture: e, channels: 4 }
    })) : i.copyBufferToBuffer(
      e,
      0,
      s,
      0,
      s.size
    ), t || this._device.queue.submit([i.finish()]);
  }
  bufferBytes() {
    var e;
    return this._inputPassAux.bufferBytes() + this._inputPassColor.bufferBytes() + this._outputPass.bufferBytes() + this._copyPass.bufferBytes(!1) + (((e = this._packedInputUniform) == null ? void 0 : e.size) ?? 0);
  }
  dispose() {
    var e;
    (e = this._packedInputUniform) == null || e.destroy(), this._packedInputPipelines.clear(), this._outputPass.dispose(), this._inputPassAux.dispose(), this._inputPassColor.dispose(), this._copyPass.dispose(!1);
  }
}
const cs = 256, ls = 432, ps = 16, ds = 16, J = 16;
function Oe(n, e) {
  return Math.ceil(n / e) * e;
}
function Ci(n, e) {
  return Math.floor(n / e) * e;
}
function gi(n, e, t) {
  const i = Math.round(t * n / e), r = Math.round((t + 1) * n / e);
  return { start: i, end: r };
}
function Ke(n, e, t, i = 0) {
  const r = Ci(n, J), s = Oe(e, J), o = Oe(t, J), a = Math.max(i, s - r), u = Math.min(r, o - a);
  return { start: u, end: u + a };
}
function Ki(n) {
  n.sort((r, s) => r - s);
  const e = n[n.length - 1];
  let t = e, i = e * n.length;
  for (let r = 1; r < n.length; r++) {
    const s = n[r - 1], o = s * r + e * (n.length - r);
    o < i && (t = s, i = o);
  }
  return { smaller: t, largest: e, total: i };
}
function qt(n, e, t, i) {
  if (!Number.isInteger(n) || n <= 0 || !Number.isInteger(e) || e <= 0)
    throw new Error("Tile grid dimensions must be positive integers");
  if (!Number.isFinite(t) || t <= 0)
    throw new Error("Maximum tile size must be positive");
  if (!Number.isFinite(i) || i < 0)
    throw new Error("Tile overlap must be non-negative");
  const r = Math.max(
    J,
    Ci(t, J)
  ), s = Oe(i, J), o = Math.max(1, Math.ceil(n / r)), a = Math.max(1, Math.ceil(e / r)), u = [];
  let c = 0, p = 0;
  for (let f = 0; f < a; f++) {
    const g = gi(e, a, f);
    for (let _ = 0; _ < o; _++) {
      const v = gi(n, o, _), y = {
        start: _ === 0 ? v.start : Math.max(0, v.start - s),
        end: _ === o - 1 ? v.end : Math.min(n, v.end + s)
      }, x = {
        start: f === 0 ? g.start : Math.max(0, g.start - s),
        end: f === a - 1 ? g.end : Math.min(e, g.end + s)
      }, w = Ke(
        y.start,
        y.end,
        n
      ), b = Ke(
        x.start,
        x.end,
        e
      ), $ = {
        x: v.start,
        y: g.start,
        width: v.end - v.start,
        height: g.end - g.start
      }, k = {
        x: w.start,
        y: b.start,
        width: w.end - w.start,
        height: b.end - b.start
      };
      c = Math.max(c, $.width), p = Math.max(p, $.height), u.push({ column: _, row: f, input: k, output: $ });
    }
  }
  const l = () => new Set(
    u.map(({ input: f }) => `${f.width}x${f.height}`)
  );
  if (l().size > 2) {
    const f = Ki(u.slice(0, o).map(({ input: x }) => x.width)), g = Ki(u.filter(({ column: x }) => x === 0).map(({ input: x }) => x.height)), _ = f.largest * o * g.total, v = g.largest * a * f.total, y = _ <= v;
    for (const { input: x } of u) {
      const w = y || x.width > f.smaller ? f.largest : f.smaller, b = !y || x.height > g.smaller ? g.largest : g.smaller, $ = Ke(x.x, x.x + x.width, n, w), k = Ke(x.y, x.y + x.height, e, b);
      x.x = $.start, x.width = $.end - $.start, x.y = k.start, x.height = k.end - k.start;
    }
  }
  const d = l(), h = u.reduce(
    (f, { input: g }) => f + g.width * g.height,
    0
  );
  return {
    columns: o,
    rows: a,
    overlap: s,
    maxOutputWidth: c,
    maxOutputHeight: p,
    inputPixelCount: h,
    inputShapeCount: d.size,
    tiles: u
  };
}
function tr(n) {
  return Oe(n / 2, J);
}
function hs(n, e, t) {
  const i = Oe(t, J), r = Array.from({ length: e }, (a, u) => {
    const c = gi(n, e, u), p = u === 0 ? c.start : Math.max(0, c.start - i), l = u === e - 1 ? c.end : Math.min(n, c.end + i);
    return { output: c, input: Ke(p, l, n) };
  }), s = Math.max(...r.map(({ input: a }) => a.end - a.start)), o = r.map(({ output: a, input: u }) => ({
    inputX: Ke(u.start, u.end, n, s).start,
    outputX: a.start,
    outputWidth: a.end - a.start
  }));
  return { inputWidth: s, overlap: e > 1 ? i : 0, windows: o };
}
function ri(n, e, t) {
  return Math.min(Math.max(n, e), t);
}
function fs(n, e) {
  const t = [...n].sort((i, r) => i - r);
  return t[Math.ceil(t.length * e) - 1];
}
class Qi {
  constructor(e, t = !0) {
    m(this, "enabled");
    m(this, "maxTileSize");
    m(this, "minTileSize");
    m(this, "targetTileTimeMs");
    m(this, "_tileSize");
    m(this, "_adjustmentStep");
    m(this, "_smoothedTileTimeMs");
    m(this, "_completeExecutionsSinceChange", 0);
    const i = typeof t == "object" ? t : {};
    this.enabled = t !== !1, this.maxTileSize = Math.max(
      J,
      Ci(e, J)
    ), this.minTileSize = ri(
      Oe(i.minTileSize ?? cs, J),
      J,
      this.maxTileSize
    ), this.targetTileTimeMs = Math.max(
      1,
      i.targetTileTimeMs ?? ps
    ), this._adjustmentStep = Math.max(
      J,
      Oe(
        i.adjustmentStep ?? ds,
        J
      )
    ), this._tileSize = this.enabled ? ri(
      Oe(
        i.initialTileSize ?? ls,
        J
      ),
      this.minTileSize,
      this.maxTileSize
    ) : this.maxTileSize;
  }
  get tileSize() {
    return this._tileSize;
  }
  /** Returns true when the next execution should use a different tile size. */
  observe(e) {
    if (!this.enabled || e.length === 0) return !1;
    const t = e.filter(
      (o) => Number.isFinite(o) && o >= 0
    );
    if (t.length === 0) return !1;
    const i = t.length >= 3 ? t.slice(1) : t, r = fs(i, 0.75);
    if (this._smoothedTileTimeMs = this._smoothedTileTimeMs === void 0 ? r : this._smoothedTileTimeMs * 0.65 + r * 0.35, this._completeExecutionsSinceChange++, this._completeExecutionsSinceChange < 2) return !1;
    let s = this._tileSize;
    return this._smoothedTileTimeMs > this.targetTileTimeMs * 1.25 ? s -= this._adjustmentStep : this._smoothedTileTimeMs < this.targetTileTimeMs * 0.65 && (s += this._adjustmentStep), s = ri(
      Oe(s, J),
      this.minTileSize,
      this.maxTileSize
    ), s === this._tileSize ? !1 : (this._tileSize = s, this._smoothedTileTimeMs = void 0, this._completeExecutionsSinceChange = 0, !0);
  }
}
const Zi = 256 * 1024 * 1024, gs = 16 * 1024, ms = 1.2;
function Kt(n) {
  return [...new Map(n.tiles.map(
    ({ input: e }) => [`${e.width}x${e.height}`, { width: e.width, height: e.height }]
  )).values()];
}
function Ji(n) {
  return Math.max(...Kt(n).map(({ width: e, height: t }) => e * t));
}
class _s {
  constructor(e, t) {
    m(this, "_tileTimePerPixel");
    m(this, "_recentRates", []);
    m(this, "_active");
    m(this, "_candidates");
    m(this, "_allocationPixelLimit", 1 / 0);
    m(this, "_ranWholeTile", !1);
    this.width = e, this.height = t;
  }
  get hasWarmTimings() {
    return this._recentRates.length >= 2;
  }
  observe(e, t, i = !1) {
    var u;
    e.tiles.length === 1 && (this._ranWholeTile = !0);
    const r = (u = this._candidates) == null ? void 0 : u.find((c) => c.plan === e);
    if ((r !== this._active || i) && (this._active = r, this._recentRates.length = 0), i) {
      this._tileTimePerPixel = void 0;
      return;
    }
    const s = t.length >= 3 ? 1 : 0, o = t.slice(s).map((c, p) => {
      const { input: l } = e.tiles[s + p];
      return c / (l.width * l.height);
    }).filter((c) => Number.isFinite(c) && c > 0).sort((c, p) => c - p);
    if (!o.length) return;
    const a = o[Math.ceil(o.length * 0.75) - 1];
    this._recentRates.push(a), this._recentRates.length > 3 && this._recentRates.shift(), this._tileTimePerPixel = this._tileTimePerPixel === void 0 ? a : this._tileTimePerPixel * 0.65 + a * 0.35;
  }
  rejectAllocation(e) {
    this._allocationPixelLimit = Math.min(this._allocationPixelLimit, Ji(e) - 1);
  }
  select(e, t, i, r, s, o, a = !1) {
    const u = this._tileTimePerPixel;
    if (e.tiles.length <= 1) return;
    const { _recentRates: c, _active: p } = this, l = ({ plan: _, largestPixels: v }) => v <= this._allocationPixelLimit && _.tiles.length < e.tiles.length && _.inputPixelCount < e.inputPixelCount, d = p && l(p);
    if (u === void 0 || !this.hasWarmTimings) return d ? p.plan : void 0;
    const h = this._candidates ?? (this._candidates = this._buildCandidates(e.overlap, t, r, s, o)), f = Math.max(u, ...c.slice(-2)), g = h.find((_) => {
      const v = a && !this._ranWholeTile && _.plan.tiles.length === 1;
      return l(_) && _.largestPixels * f * (v ? 1 : ms) <= i;
    });
    return d && (c.length < 3 || u * p.largestPixels <= i || c.some((_) => _ * p.largestPixels <= i)) ? g && h.indexOf(g) < h.indexOf(p) ? g.plan : p.plan : g == null ? void 0 : g.plan;
  }
  _buildCandidates(e, t, i, r, s) {
    const { width: o, height: a } = this, u = Math.min(i.maxStorageBufferBindingSize, i.maxBufferSize), c = i.maxComputeWorkgroupsPerDimension, p = Math.max(80, o * a * 16), l = p + r + gs, d = [];
    if (p > u || l >= Zi) return d;
    const h = (_) => Math.ceil(_ / J) * J, f = /* @__PURE__ */ new Map();
    let g = h(Math.max(o, a));
    for (; g > t; ) {
      const _ = qt(o, a, g, e);
      if (g = h(Math.max(o / _.columns, a / _.rows)) - J, Math.ceil(Math.max(_.maxOutputWidth, _.maxOutputHeight) / _e) > c) continue;
      let y = l, x = !0;
      for (const w of Kt(_)) {
        const b = `${w.width}x${w.height}`;
        f.has(b) || f.set(b, s(w.width, w.height));
        const $ = f.get(b);
        if (!$ || $.largestStorageBuffer > u || $.maxWorkgroups > c || Math.ceil(Math.max(w.width, w.height) / _e) > c) {
          x = !1;
          break;
        }
        y += $.bytes;
      }
      x && y <= Zi && d.push({ plan: _, largestPixels: Ji(_), bytes: y });
    }
    return d.sort((_, v) => _.plan.inputPixelCount - v.plan.inputPixelCount || _.plan.tiles.length - v.plan.tiles.length || _.bytes - v.bytes);
  }
}
function L(n, e) {
  return {
    op: "conv2d",
    id: n,
    input: e,
    weight: `${n}.weight`,
    bias: `${n}.bias`,
    activation: "relu",
    padding: "same"
  };
}
function Le(n, e) {
  return {
    op: "maxPool2d",
    id: n,
    input: e,
    size: 2,
    stride: 2,
    padding: "same"
  };
}
function We(n, e) {
  return {
    op: "upsample2d",
    id: n,
    input: e,
    scale: 2,
    mode: "nearest"
  };
}
function De(n, e, t) {
  return {
    op: "concat",
    id: n,
    inputs: [e, t],
    axis: "channels"
  };
}
const Ai = {
  schemaVersion: 1,
  id: "oidn-unet-small-v1",
  family: "oidn-unet-small",
  input: "input",
  output: "dec_conv0",
  receptiveField: 174,
  nodes: [
    L("enc_conv0", "input"),
    L("enc_conv1", "enc_conv0"),
    Le("pool1", "enc_conv1"),
    L("enc_conv2", "pool1"),
    Le("pool2", "enc_conv2"),
    L("enc_conv3", "pool2"),
    Le("pool3", "enc_conv3"),
    L("enc_conv4", "pool3"),
    Le("pool4", "enc_conv4"),
    L("enc_conv5a", "pool4"),
    L("enc_conv5b", "enc_conv5a"),
    We("up4", "enc_conv5b"),
    De("concat4", "up4", "pool3"),
    L("dec_conv4a", "concat4"),
    L("dec_conv4b", "dec_conv4a"),
    We("up3", "dec_conv4b"),
    De("concat3", "up3", "pool2"),
    L("dec_conv3a", "concat3"),
    L("dec_conv3b", "dec_conv3a"),
    We("up2", "dec_conv3b"),
    De("concat2", "up2", "pool1"),
    L("dec_conv2a", "concat2"),
    L("dec_conv2b", "dec_conv2a"),
    We("up1", "dec_conv2b"),
    De("concat1", "up1", "input"),
    L("dec_conv1a", "concat1"),
    L("dec_conv1b", "dec_conv1a"),
    L("dec_conv0", "dec_conv1b")
  ]
}, Qt = {
  schemaVersion: 1,
  id: "oidn-unet-large-v1",
  family: "oidn-unet-large",
  input: "input",
  output: "dec_conv1c",
  receptiveField: 202,
  nodes: [
    L("enc_conv1a", "input"),
    L("enc_conv1b", "enc_conv1a"),
    Le("pool1", "enc_conv1b"),
    L("enc_conv2a", "pool1"),
    L("enc_conv2b", "enc_conv2a"),
    Le("pool2", "enc_conv2b"),
    L("enc_conv3a", "pool2"),
    L("enc_conv3b", "enc_conv3a"),
    Le("pool3", "enc_conv3b"),
    L("enc_conv4a", "pool3"),
    L("enc_conv4b", "enc_conv4a"),
    Le("pool4", "enc_conv4b"),
    L("enc_conv5a", "pool4"),
    L("enc_conv5b", "enc_conv5a"),
    We("up4", "enc_conv5b"),
    De("concat4", "up4", "pool3"),
    L("dec_conv4a", "concat4"),
    L("dec_conv4b", "dec_conv4a"),
    We("up3", "dec_conv4b"),
    De("concat3", "up3", "pool2"),
    L("dec_conv3a", "concat3"),
    L("dec_conv3b", "dec_conv3a"),
    We("up2", "dec_conv3b"),
    De("concat2", "up2", "pool1"),
    L("dec_conv2a", "concat2"),
    L("dec_conv2b", "dec_conv2a"),
    We("up1", "dec_conv2b"),
    De("concat1", "up1", "input"),
    L("dec_conv1a", "concat1"),
    L("dec_conv1b", "dec_conv1a"),
    L("dec_conv1c", "dec_conv1b")
  ]
}, $s = [
  Ai,
  Qt
];
function ir(n) {
  const e = /* @__PURE__ */ new Set();
  for (const t of n.nodes)
    t.op === "conv2d" && (e.add(t.weight), e.add(t.bias));
  return e;
}
function en(n) {
  return n.desc.getByteSize();
}
function nr(n) {
  return [...n].sort().join(", ");
}
function Ei(n, e = $s) {
  const t = e.filter((i) => {
    const r = ir(i);
    return [...r].some((s) => !n.has(s)) ? !1 : i.allowAdditionalTensors === !0 || [...n.keys()].every((s) => r.has(s));
  });
  if (t.length === 1) return t[0];
  throw t.length > 1 ? new Error(
    `Ambiguous OIDN model topology: ${t.map((i) => i.id).join(", ")}`
  ) : new Error(
    `Unsupported OIDN model topology. TZA tensors: ${nr([...n.keys()])}`
  );
}
function tn(n, e, t) {
  const i = n.get(e);
  if (!i)
    throw new Error(`Model ${t} is missing tensor ${e}`);
  if (i.data.byteLength !== en(i))
    throw new Error(
      `Tensor ${e} has ${i.data.byteLength} bytes, expected ${en(i)}`
    );
  return i;
}
function rr(n, e = Ei(n)) {
  if (e.schemaVersion !== 1)
    throw new Error(`Unsupported model descriptor schema ${e.schemaVersion}`);
  const t = ir(e);
  if (!e.allowAdditionalTensors) {
    const l = [...n.keys()].filter((d) => !t.has(d));
    if (l.length > 0)
      throw new Error(
        `Model ${e.id} has unexpected tensors: ${nr(l)}`
      );
  }
  const i = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Set([e.input]);
  let a, u;
  const c = (l, d) => {
    const h = i.get(l);
    if (h === void 0)
      throw new Error(
        `Model ${e.id} node ${d} reads unknown or forward value ${l}`
      );
    return h;
  };
  for (const l of e.nodes) {
    if (o.has(l.id))
      throw new Error(`Model ${e.id} produces duplicate value ${l.id}`);
    if (l.op === "conv2d") {
      const d = tn(n, l.weight, e.id), h = tn(n, l.bias, e.id), f = d.desc.dims;
      if (d.desc.layout !== "oihw" || f.length !== 4)
        throw new Error(`Tensor ${l.weight} must use OIHW layout`);
      if (f[2] !== 3 || f[3] !== 3)
        throw new Error(`Tensor ${l.weight} must use a 3x3 kernel`);
      if (h.desc.layout !== "x" || h.desc.dims.length !== 1)
        throw new Error(`Tensor ${l.bias} must be a one-dimensional bias`);
      if (h.desc.dims[0] !== f[0])
        throw new Error(
          `Tensor ${l.bias} has ${h.desc.dims[0]} channels, expected ${f[0]}`
        );
      if (d.desc.dataType !== h.desc.dataType)
        throw new Error(`Weight and bias dtype differ for ${l.id}`);
      if (u && u !== d.desc.dataType)
        throw new Error(`Mixed tensor dtypes are not supported by model ${e.id}`);
      u = d.desc.dataType, l.input === e.input && a === void 0 && (a = f[1], i.set(e.input, a));
      const g = c(l.input, l.id);
      if (g !== f[1])
        throw new Error(
          `Tensor ${l.weight} expects ${f[1]} input channels, but ${l.input} provides ${g}`
        );
      i.set(l.id, f[0]), r.set(l.id, {
        weight: d,
        bias: h,
        inputChannels: f[1],
        outputChannels: f[0],
        kernelHeight: f[2],
        kernelWidth: f[3]
      }), s.set(l.id, {
        inputChannels: f[1],
        outputChannels: f[0]
      });
    } else if (l.op === "concat") {
      if (l.inputs.length < 2)
        throw new Error(`Concat ${l.id} requires at least two inputs`);
      const d = l.inputs.reduce(
        (h, f) => h + c(f, l.id),
        0
      );
      i.set(l.id, d);
    } else
      i.set(l.id, c(l.input, l.id));
    o.add(l.id);
  }
  if (a === void 0 || u === void 0)
    throw new Error(`Model ${e.id} has no convolution reading its input`);
  const p = i.get(e.output);
  if (p === void 0)
    throw new Error(`Model ${e.id} output ${e.output} is not produced`);
  if (p !== 3)
    throw new Error(`Model ${e.id} must produce 3 channels, got ${p}`);
  return {
    spec: e,
    inputChannels: a,
    outputChannels: p,
    tensorDataType: u,
    channelsByValue: i,
    convChannels: s,
    convTensors: r
  };
}
function ws(n) {
  return n.op === "concat" ? n.inputs : [n.input];
}
function vs(n) {
  const e = /* @__PURE__ */ new Map();
  for (const t of n.nodes)
    for (const i of ws(t)) {
      const r = e.get(i) ?? [];
      r.push(t), e.set(i, r);
    }
  return e;
}
function si(n, e, t) {
  const i = n.get(e);
  if (!(i === void 0 || i.length !== 1 || i[0].op !== t))
    return i[0];
}
function bt(n, e = {}) {
  var p;
  const t = n.spec, i = vs(t), r = new Map(t.nodes.map((l) => [l.id, l])), s = /* @__PURE__ */ new Set(), o = /* @__PURE__ */ new Map();
  let a = 0, u = 0;
  if (e.fuseConvPool !== !1)
    for (const l of t.nodes) {
      if (l.op !== "conv2d" || l.activation !== "relu") continue;
      const d = si(i, l.id, "maxPool2d");
      !d || d.op !== "maxPool2d" || d.size !== 2 || d.stride !== 2 || e.fuseConvPoolLayers && !e.fuseConvPoolLayers.has(l.id) || (s.add(l.id), o.set(d.id, {
        op: "fusedConvReluMaxPool2d",
        id: d.id,
        input: l.input,
        conv: l,
        pool: d
      }), a++);
    }
  if (e.fuseUpsampleConcatConv !== !1)
    for (const l of t.nodes) {
      if (l.op !== "conv2d") continue;
      const d = r.get(l.input);
      if ((d == null ? void 0 : d.op) !== "concat" || d.inputs.length !== 2 || ((p = si(i, d.id, "conv2d")) == null ? void 0 : p.id) !== l.id) continue;
      const h = n.channelsByValue.get(d.inputs[0]);
      if (h === void 0 || h % 4 !== 0)
        continue;
      const f = d.inputs.map((_) => {
        var y;
        const v = r.get(_);
        return (v == null ? void 0 : v.op) === "upsample2d" && v.scale === 2 && v.mode === "nearest" && ((y = si(i, v.id, "concat")) == null ? void 0 : y.id) === d.id ? { value: v.input, upsample: v } : { value: _ };
      });
      if (f.filter((_) => _.upsample).length === 1) {
        s.add(d.id);
        for (const _ of d.inputs) {
          const v = r.get(_);
          (v == null ? void 0 : v.op) === "upsample2d" && s.add(v.id);
        }
        o.set(l.id, {
          op: "fusedUpsampleConcatConv2d",
          id: l.id,
          inputs: f,
          conv: l
        }), u++;
      }
    }
  const c = [];
  for (const l of t.nodes) {
    const d = o.get(l.id);
    d ? c.push(d) : s.has(l.id) || c.push(l);
  }
  return {
    spec: t,
    nodes: c,
    fusions: { convPool: a, upsampleConcatConv: u }
  };
}
function ys(n) {
  return n.op === "concat" ? n.inputs : n.op === "fusedUpsampleConcatConv2d" ? n.inputs.map((e) => e.value) : [n.input];
}
function nn(n, e) {
  return n.width === e.width && n.height === e.height;
}
function Rt(n, e, t, i) {
  if (!Number.isInteger(e) || e <= 0 || !Number.isInteger(t) || t <= 0)
    throw new Error(`Invalid model input size ${e}x${t}`);
  const r = bt(n, i), s = { width: e, height: t, channels: n.inputChannels }, o = /* @__PURE__ */ new Map([
    [n.spec.input, s]
  ]), a = [], u = (l, d) => {
    const h = o.get(l);
    if (!h) throw new Error(`Planned node ${d} reads missing value ${l}`);
    return h;
  };
  for (const l of r.nodes) {
    let d;
    if (l.op === "conv2d") {
      const h = u(l.input, l.id);
      d = {
        width: h.width,
        height: h.height,
        channels: n.convChannels.get(l.id).outputChannels
      };
    } else if (l.op === "maxPool2d") {
      const h = u(l.input, l.id);
      d = {
        width: Math.ceil(h.width / 2),
        height: Math.ceil(h.height / 2),
        channels: h.channels
      };
    } else if (l.op === "upsample2d") {
      const h = u(l.input, l.id);
      d = {
        width: h.width * 2,
        height: h.height * 2,
        channels: h.channels
      };
    } else if (l.op === "concat") {
      const h = l.inputs.map((f) => u(f, l.id));
      if (h.some((f) => !nn(f, h[0])))
        throw new Error(`Concat ${l.id} has mismatched spatial shapes`);
      d = {
        width: h[0].width,
        height: h[0].height,
        channels: h.reduce((f, g) => f + g.channels, 0)
      };
    } else if (l.op === "fusedConvReluMaxPool2d") {
      const h = u(l.input, l.id);
      d = {
        width: Math.ceil(h.width / 2),
        height: Math.ceil(h.height / 2),
        channels: n.convChannels.get(l.conv.id).outputChannels
      };
    } else {
      const h = l.inputs.map((f) => {
        const g = u(f.value, l.id);
        return f.upsample ? { ...g, width: g.width * 2, height: g.height * 2 } : g;
      });
      if (h.some((f) => !nn(f, h[0])))
        throw new Error(`Fused decoder ${l.id} has mismatched spatial shapes`);
      d = {
        width: h[0].width,
        height: h[0].height,
        channels: n.convChannels.get(l.conv.id).outputChannels
      };
    }
    o.set(l.id, d), a.push(d);
  }
  const c = /* @__PURE__ */ new Map();
  r.nodes.forEach((l, d) => {
    for (const h of ys(l)) c.set(h, d);
  }), c.set(n.spec.output, r.nodes.length);
  const p = r.nodes.map((l, d) => ({
    node: l,
    outputShape: a[d],
    lastUse: c.get(l.id) ?? d
  }));
  return { ...r, inputShape: s, valueShapes: o, plannedNodes: p };
}
const rn = [256, 128, 64, 32, 16, 8, 4, 1], oi = 448 * 1024 * 1024, sn = 256 * 1024, xs = 4, on = 64;
function sr(n, e) {
  const t = e.rows.end - e.rows.start;
  if (!e.node) return 25e6 + t * n.image.inputShape.width * 32;
  const { node: i, outputShape: r } = e.node, s = (c) => Math.ceil(n.image.valueShapes.get(c).channels / 4) * 4, o = Math.ceil(r.channels / 4) * 4;
  let a;
  i.op === "fusedUpsampleConcatConv2d" ? a = i.inputs.reduce((c, { value: p, upsample: l }) => c + s(p) * (l ? 4 : 9), 0) : a = s(Bt(i)[0]) * (i.op === "maxPool2d" ? 1 : 9);
  const u = i.op === "fusedConvReluMaxPool2d" ? i.pool.stride ** 2 : 1;
  return 25e6 + t * r.width * o * a * u;
}
function bs(n, e) {
  const t = n.jobs.flatMap((i) => {
    if (!i.node) return [i];
    const { start: r, end: s } = i.rows, o = s - r, a = sr(n, i), u = Math.max(1, Math.floor(o * 3e9 / a)), p = e && i.stage >= 1 && i.stage <= 3 ? Math.min(u, Math.ceil(i.node.outputShape.height / 2)) : u;
    if (p >= o) return [i];
    const l = Math.max(1, p - p % 2), d = [];
    for (let h = r; h < s; h += l)
      d.push({ ...i, rows: { start: h, end: Math.min(s, h + l) } });
    return d;
  });
  return { ...n, jobs: t };
}
function Bt(n) {
  switch (n.op) {
    case "fusedUpsampleConcatConv2d":
      return n.inputs.map(({ value: e }) => e);
    case "conv2d":
    case "fusedConvReluMaxPool2d":
    case "maxPool2d":
      return [n.input];
    default:
      throw new Error(`Unsupported layered operator ${n.op}`);
  }
}
function ks(n, e) {
  const t = (i, r) => ({ start: i - 1, end: r + 1 });
  switch (n.op) {
    case "conv2d":
      return [t(e.start, e.end)];
    case "maxPool2d":
      return [{ start: e.start * n.stride, end: (e.end - 1) * n.stride + n.size }];
    case "fusedConvReluMaxPool2d":
      return [t(e.start * n.pool.stride, (e.end - 1) * n.pool.stride + n.pool.size)];
    case "fusedUpsampleConcatConv2d": {
      const { start: i, end: r } = t(e.start, e.end);
      return n.inputs.map(({ upsample: s }) => s ? { start: Math.floor(i / s.scale), end: Math.ceil(r / s.scale) } : { start: i, end: r });
    }
    default:
      throw new Error(`Unsupported layered operator ${n.op}`);
  }
}
function Ps(n, e, t) {
  const i = /* @__PURE__ */ new Map([[e.at(-1).node.id, t]]);
  for (const { node: r } of e.toReversed()) {
    const s = ks(r, i.get(r.id));
    Bt(r).forEach((o, a) => {
      const { start: u, end: c } = s[a], p = i.get(o);
      i.set(o, {
        start: Math.max(0, Math.min(u, (p == null ? void 0 : p.start) ?? u)),
        end: Math.min(n.valueShapes.get(o).height, Math.max(c, (p == null ? void 0 : p.end) ?? c))
      });
    });
  }
  return i;
}
function or(n) {
  const e = n.plannedNodes, t = n.inputShape.width, i = (d) => e.findIndex(({ outputShape: h }) => h.width * d === t), r = (d) => e.findLastIndex(({ outputShape: h }) => h.width * d === t), s = i(2), o = i(4), a = r(4), u = r(2);
  if (!(0 < s && s < o && o < a && a < u && u < e.length - 1)) return;
  const c = [
    e.slice(0, s + 1),
    e.slice(s + 1, o + 1),
    e.slice(o + 1, a + 1),
    e.slice(a + 1, u + 1),
    e.slice(u + 1)
  ], p = c.map((d) => d.at(-1).node.id), l = [[], [p[0]], [p[1]], [p[0], p[2]], [p[3]]];
  for (const [d, h] of c.entries()) {
    const f = /* @__PURE__ */ new Set([...l[d], ...d === 0 || d === 4 ? [n.spec.input] : []]);
    for (const { node: g } of h) {
      if (!Bt(g).every((_) => f.has(_))) return;
      f.add(g.id);
    }
  }
  return c;
}
function ar(n, e, t, i) {
  const r = n.width * e * Math.ceil(n.channels / 4) * 4 * t;
  return Math.ceil(r / i) * i;
}
function Ss(n, e) {
  const t = or(n);
  if (t)
    return [0, 2, 3].reduce((i, r) => {
      const { outputShape: s } = t[r].at(-1);
      return i + ar(s, s.height, 2, e);
    }, 0);
}
function an(n, e, t, i) {
  const r = [...t].sort((o, a) => a[1] - o[1]), s = /* @__PURE__ */ new Map();
  i && s.set(i, { offset: 0, size: t.get(i) });
  for (const [o, a] of r) {
    if (o === i) continue;
    const u = e.get(o), c = [...s].filter(([l]) => {
      const d = e.get(l);
      return d.first <= u.last && d.last >= u.first;
    }).map(([, l]) => l).sort((l, d) => l.offset - d.offset);
    let p = 0;
    for (const l of c) {
      if (p + a <= l.offset) break;
      p = Math.max(p, l.offset + l.size);
    }
    s.set(o, { offset: p, size: a });
  }
  for (const [o, a] of s) n.set(o, a);
  return Math.max(0, ...[...s.values()].map(({ offset: o, size: a }) => o + a));
}
function Bs(n, e, t, i, r, s = [{ inputX: 0, outputX: 0, outputWidth: e }], o = 0) {
  const a = or(n);
  if (!a) return;
  const u = a.map((T) => T.at(-1).node.id), c = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Map(), l = Array.from({ length: a.length }, () => /* @__PURE__ */ new Map()), d = /* @__PURE__ */ new Map(), h = [];
  let f = 0;
  const g = (T, A) => {
    const ne = n.valueShapes.get(T);
    return ar(ne, A ?? ne.height, T === n.spec.output ? 4 : 2, r);
  }, _ = new Set(u.slice(0, -1));
  for (const T of _) c.set(T, g(T));
  const v = (T) => {
    const A = p.get(T);
    A ? A.last = h.length : p.set(T, { first: h.length, last: h.length });
  }, y = (T) => {
    for (const A of T.inputs) v(A.surface);
    T.output && v(T.output.surface), h.push(T);
  };
  for (const [T, A] of a.entries()) {
    const ne = T !== 2, se = T === 1 || T === 3, ye = T === 0 || T === 4, G = A.at(-1).outputShape.height, xe = ne ? Math.max(1, Math.floor(i * G / n.inputShape.height)) : G, Se = [];
    for (let ce = 0; ce < G; ce += xe)
      Se.push(Ps(n, A, { start: ce, end: Math.min(ce + xe, G) }));
    const le = /* @__PURE__ */ new Map();
    if (se)
      for (const { node: ce } of A.slice(0, -1)) {
        const z = Math.max(...Se.map((D) => {
          const { start: W, end: F } = D.get(ce.id);
          return F - W;
        })) + 2;
        le.set(ce.id, z), l[T].set(ce.id, g(ce.id, z));
      }
    const Ne = /* @__PURE__ */ new Map();
    for (const [ce, z] of Se.entries()) {
      const D = (W) => {
        if (_.has(W)) return { surface: W, origin: 0, ring: 0 };
        const F = le.get(W);
        if (F) return { surface: W, origin: 0, ring: F };
        const $e = z.get(W), ze = `${T}/${ce}/${W}`;
        return l[T].set(ze, g(W, $e.end - $e.start)), { surface: ze, origin: $e.start, ring: 0 };
      };
      if (ye) {
        const W = z.get(n.spec.input);
        y({ kind: "pack", column: 0, stage: T, rows: W, inputs: [], output: D(n.spec.input) }), f += (W.end - W.start) * n.inputShape.width;
      }
      for (const W of A) {
        const { node: F } = W, { start: $e, end: ze } = z.get(F.id), pt = se ? Math.max($e, Ne.get(F.id) ?? 0) : $e;
        pt !== ze && (y({
          kind: "network",
          column: 0,
          stage: T,
          node: W,
          rows: { start: pt, end: ze },
          inputs: Bt(F).map(D),
          output: D(F.id)
        }), Ne.set(F.id, ze));
      }
      if (T === 4) {
        const { start: W, end: F } = z.get(n.spec.output);
        W < t && y({
          kind: "output",
          column: 0,
          stage: T,
          rows: { start: W, end: Math.min(F, t) },
          inputs: [D(n.spec.output)]
        });
      }
    }
  }
  const [x, w, b, $] = u, k = c.get(x), I = c.get(b), B = c.get($), M = c.get(w);
  l[1].set(w, M), l[2].set(w, M);
  const S = l.map((T, A) => {
    if (A === 1 || A === 3) return [...T.values()].reduce((se, ye) => se + ye, 0);
    if (A === 2) return an(d, p, T, w);
    const ne = /* @__PURE__ */ new Map();
    for (const [se, ye] of T) {
      const U = se.split("/", 2).join("/");
      let G = ne.get(U);
      G || ne.set(U, G = /* @__PURE__ */ new Map()), G.set(se, ye);
    }
    return Math.max(...[...ne.values()].map((se) => an(d, p, se)));
  }), P = Math.max(k + S[0], k + S[1], k + I + S[2], k + I + B + S[3], B + S[4]);
  d.set(x, { size: k, offset: P - k }), d.set(b, { size: I, offset: P - k - I }), d.set($, { size: B, offset: 0 });
  let C = M;
  for (const [T, A] of l[1])
    T !== w && (d.set(T, { size: A, offset: C }), C += A);
  C = B;
  for (const [T, A] of l[3])
    d.set(T, { size: A, offset: C }), C += A;
  for (const T of l[4].keys()) d.get(T).offset += B;
  const E = Math.max(80, e * t * 16), Y = Math.max(E, ...[...d.values()].map(({ size: T }) => T));
  return {
    image: n,
    columns: s,
    overlap: o,
    surfaces: d,
    arenaBytes: P,
    outputBytes: E,
    largestBinding: Y,
    band: i,
    jobs: s.flatMap((T, A) => h.map((ne) => ({ ...ne, column: A }))),
    inputPixelCount: f * s.length
  };
}
const Ts = 1e-9, Is = 1.2, Ms = 8;
class Cs {
  constructor() {
    m(this, "_rates", /* @__PURE__ */ new Map());
  }
  _rate(e) {
    const t = this._rates.get(e);
    if (!(t != null && t.length)) return Ts;
    const i = t.toSorted((r, s) => r - s);
    return i[Math.ceil(i.length * 0.75) - 1];
  }
  next(e, t, i) {
    let r = t, s = 0;
    const o = /* @__PURE__ */ new Map();
    for (; r < e.length; ) {
      const { stage: a, work: u } = e[r], c = o.get(a) ?? this._rate(a), p = c * u;
      if (r > t && (s + p) * Is > i) break;
      s += p, o.set(a, c), r++;
    }
    return { end: r, expected: s, stageRates: o };
  }
  observe(e, t) {
    if (!(t > 0 && Number.isFinite(t))) return;
    const i = Math.max(0.25, Math.min(4, t / e.expected));
    for (const [r, s] of e.stageRates) {
      const o = s * i;
      let a = this._rates.get(r);
      a || this._rates.set(r, a = []), a.push(o), a.length > Ms && a.shift();
    }
  }
}
function te(n) {
  return n != null && n.arena ? "read_write" : "read";
}
function ot(n) {
  return n != null && n.rows ? `
  firstRow: u32, endRow: u32, inputOrigin0: u32, inputOrigin1: u32,
  outputOrigin: u32, inputRing0: u32, inputRing1: u32, outputRing: u32,` : "";
}
function ur(n, e, t, i) {
  switch (e) {
    case "image":
      return n;
    case "window":
      return `(${n} - params.${t})`;
    case "ring":
      return `(${n} % params.${i})`;
  }
}
function at(n, e, t = 0) {
  const i = n == null ? void 0 : n.rows;
  return i ? ur(e, i.inputs[t], `inputOrigin${t}`, `inputRing${t}`) : e;
}
function He(n, e) {
  const t = n == null ? void 0 : n.rows;
  return t ? ur(e, t.output, "outputOrigin", "outputRing") : e;
}
function cr(n) {
  const e = n == null ? void 0 : n.rows;
  return (n != null && n.arena ? "arena/" : "") + (e ? `rows/${e.inputs.join("+")}/${e.output}/` : "");
}
const As = { arena: !0 };
function un({ origin: n, ring: e }) {
  return e ? "ring" : n ? "window" : "image";
}
function Es(n, e) {
  const { start: t, end: i } = n.rows;
  return t === 0 && i === e && n.inputs.every(({ origin: r, ring: s }) => !r && !s) && n.output.origin === 0 && n.output.ring === 0;
}
function Os(n) {
  return { arena: !0, rows: { inputs: n.inputs.map(un), output: un(n.output) } };
}
function Us(n, e, t, i) {
  const { start: r, end: s } = t.rows, o = s - r;
  switch (n.kind) {
    case "gemm":
      return [Math.ceil(i.width * o / n.width), e[1], e[2]];
    case "subpixel": {
      const a = Math.ceil(s / 2) - Math.floor(r / 2);
      return [Math.ceil(Math.ceil(i.width / 2) * a / n.width), e[1], e[2]];
    }
    case "quad-decoder":
    case "quad":
      return [e[0], Math.ceil((o + r % 2) / n.height), 1];
    case "quad-pool":
      return [e[0], Math.ceil(o * 2 / n.height), 1];
    case "pool":
    case "rgb":
      return [e[0], Math.ceil(o / 8), e[2]];
  }
}
const ht = (n) => Math.ceil(n.channels / 4), cn = (n, e) => [Math.ceil(n / 8), Math.ceil(e / 8), 1], ft = 4096;
class zs {
  constructor(e, t, i) {
    m(this, "_queries", []);
    m(this, "_resolve");
    m(this, "_readback");
    m(this, "_indices", /* @__PURE__ */ new Map());
    var s;
    this._resources = t;
    for (const [o, a] of i.entries()) {
      const u = (s = a.node) == null ? void 0 : s.node;
      if (!u) continue;
      const c = u.op === "fusedConvReluMaxPool2d" ? `${u.conv.id}+${u.id}` : u.id;
      this._indices.set(o, { index: this._indices.size * 2, id: c });
    }
    const r = this._indices.size * 2;
    try {
      for (let o = 0; o < r; o += ft)
        this._queries.push(t.track("gpu-query-set", e.createQuerySet({
          type: "timestamp",
          count: Math.min(ft, r - o)
        })));
      this._resolve = t.track("gpu-buffer", e.createBuffer({
        size: r * 8,
        usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
      })), this._readback = t.track("gpu-buffer", e.createBuffer({
        size: r * 8,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
      }));
    } catch (o) {
      throw this.dispose(), o;
    }
  }
  writes(e) {
    const t = this._indices.get(e);
    if (!t) return;
    const i = t.index % ft;
    return {
      querySet: this._queries[Math.floor(t.index / ft)],
      beginningOfPassWriteIndex: i,
      endOfPassWriteIndex: i + 1
    };
  }
  resolve(e) {
    for (const [t, i] of this._queries.entries())
      e.resolveQuerySet(i, 0, i.count, this._resolve, t * ft * 8);
    e.copyBufferToBuffer(this._resolve, 0, this._readback, 0, this._readback.size);
  }
  async read() {
    await this._readback.mapAsync(GPUMapMode.READ);
    const e = new BigUint64Array(this._readback.getMappedRange()), t = /* @__PURE__ */ new Map();
    for (const { index: r, id: s } of this._indices.values()) {
      const o = Number(e[r + 1] - e[r]) / 1e6;
      t.set(s, (t.get(s) ?? 0) + o);
    }
    const i = [...t].map(([r, s]) => ({ id: r, durationMs: s }));
    return { totalMs: i.reduce((r, s) => r + s.durationMs, 0), layers: i };
  }
  /** Also releases what a constructor that threw had created. */
  dispose() {
    const { _resolve: e, _readback: t } = this;
    (t == null ? void 0 : t.mapState) === "mapped" && t.unmap();
    for (const i of this._queries) this._resources.release("gpu-query-set", i, () => i.destroy());
    e && this._resources.release("gpu-buffer", e, () => e.destroy()), t && this._resources.release("gpu-buffer", t, () => t.destroy());
  }
}
class Ze {
  constructor(e, t, i, r, s, o, a, u) {
    m(this, "_jobs");
    m(this, "_arena");
    m(this, "_params");
    m(this, "_pacing", new Cs());
    m(this, "_work");
    m(this, "_lastBindings");
    m(this, "_lastAlpha", !1);
    m(this, "_inputScale", 1);
    m(this, "_disposed", !1);
    this._device = e, this._resources = t, this.plan = i, this.width = r, this.height = s, this.output = o, this._work = i.jobs.map((l) => ({ stage: l.stage, work: sr(i, l) })), this._arena = t.track(
      "gpu-buffer",
      e.createBuffer({ label: "oidn/rows/activations", size: i.arenaBytes, usage: GPUBufferUsage.STORAGE })
    );
    const c = Ze.uniformStride(e.limits);
    let p;
    try {
      this._params = p = t.track("gpu-buffer", e.createBuffer({
        label: "oidn/rows/params",
        size: c * a.length,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        mappedAtCreation: !0
      }));
      const l = p.getMappedRange(), d = new Uint32Array(l), h = new Float32Array(l);
      for (const [f, g] of a.entries())
        d.set(g.params, f * c / 4), g.scaleWord !== void 0 && (h[f * c / 4 + g.scaleWord] = this._inputScale);
      p.unmap(), this._jobs = a.map((f, g) => {
        var $;
        const { job: _ } = f, v = _.inputs.map(({ surface: k }) => this._binding(k));
        ($ = f.node) != null && $.weights && f.node.bias && v.push({ buffer: f.node.weights }, { buffer: f.node.bias }), _.output && v.push(this._binding(_.output.surface)), v.push({
          buffer: this._params,
          offset: g * c,
          size: Math.ceil(f.params.length / 4) * 16
        });
        const y = u.get(f.pipeline.key), x = f.alpha && u.get(f.alpha.key), w = v.map((k, I) => ({ resource: k, binding: I })), b = _.kind === "network" ? this._bindings(y, w) : void 0;
        return { spec: f, pipeline: y, alphaPipeline: x, inputs: w, group: b };
      });
    } catch (l) {
      throw t.release("gpu-buffer", p, () => p.destroy()), t.release("gpu-buffer", this._arena, () => this._arena.destroy()), l;
    }
  }
  static describe(e, t, i, r, s, o, a) {
    var v, y;
    const u = e.image.inputShape.channels / 3, c = { key: `rows/pack/${u}/${r}/${s}`, code: fi("fp16", u, r, s) }, p = { key: `${c.key}/alpha`, code: fi("fp16", u, r, s, !0) }, l = { key: `rows/output/${r}/${s}`, code: Vi(r, s) }, d = { key: `${l.key}/alpha`, code: Vi(r, s, !0) }, h = /* @__PURE__ */ new Map(), f = /* @__PURE__ */ new Map(), g = (x, w, b) => {
      const $ = `${cr(b)}${w.spec.key}`;
      let k = f.get($);
      return k || (k = a(x, b), f.set($, k)), k;
    }, _ = [];
    for (const x of e.jobs) {
      const { rows: { start: w, end: b } } = x, $ = e.image.inputShape.width, { inputX: k, outputX: I, outputWidth: B } = e.columns[x.column];
      if (x.kind === "pack") {
        _.push({
          job: x,
          pipeline: c,
          alpha: p,
          groups: cn($, b - w),
          params: [t, i, $, b - w, k, w, 0],
          scaleWord: 6
        });
        continue;
      }
      if (x.kind === "output") {
        _.push({
          job: x,
          pipeline: l,
          alpha: d,
          groups: cn(B, b - w),
          params: [t, $, w, b - w, x.inputs[0].origin, 0, I, k, B],
          scaleWord: 5
        });
        continue;
      }
      const { node: M, outputShape: S } = x.node;
      let P = h.get(M.id);
      P || (P = o(M, S), h.set(M.id, P));
      const [C, E] = Bt(M).map((A) => e.image.valueShapes.get(A));
      let Y;
      if (E ? Y = [
        S.width,
        S.height,
        ht(S),
        ht(C) + ht(E),
        C.width,
        C.height,
        E.width,
        E.height
      ] : (Y = [C.width, C.height, S.width, S.height], M.op !== "maxPool2d" && !P.spec.quad && Y.push(ht(C)), P.spec.quad || Y.push(ht(S))), Es(x, S.height)) {
        _.push({ job: x, pipeline: g(M, P, As), groups: P.dispatch, params: Y, node: P });
        continue;
      }
      const T = g(M, P, Os(x));
      _.push({
        job: x,
        pipeline: T,
        groups: Us(T.rowTile, P.dispatch, x, S),
        params: [
          w,
          b,
          x.inputs[0].origin,
          ((v = x.inputs[1]) == null ? void 0 : v.origin) ?? 0,
          x.output.origin,
          x.inputs[0].ring,
          ((y = x.inputs[1]) == null ? void 0 : y.ring) ?? 0,
          x.output.ring,
          ...Y
        ],
        node: P
      });
    }
    return _;
  }
  static uniformStride(e) {
    return Math.ceil(64 / e.minUniformBufferOffsetAlignment) * e.minUniformBufferOffsetAlignment;
  }
  _binding(e) {
    return { buffer: this._arena, ...this.plan.surfaces.get(e) };
  }
  _bindings(e, t) {
    return this._device.createBindGroup({ layout: e.getBindGroupLayout(0), entries: t });
  }
  createProfile() {
    return new zs(this._device, this._resources, this.plan.jobs);
  }
  /** HDR color scale of the conversion jobs; 1 for LDR. */
  setInputScale(e) {
    if (e === this._inputScale) return;
    this._inputScale = e;
    const t = Ze.uniformStride(this._device.limits), i = new Float32Array([e]);
    for (const [r, { spec: s }] of this._jobs.entries())
      s.scaleWord !== void 0 && this._device.queue.writeBuffer(this._params, r * t + s.scaleWord * 4, i);
  }
  nextBatch(e, t) {
    return this._pacing.next(this._work, e, t);
  }
  observeBatch(e, t) {
    this._pacing.observe(e, t);
  }
  /** Pipeline of a job; conversion jobs pick the alpha variant for alpha runs. */
  _pipeline(e, t) {
    return t ? e.alphaPipeline ?? e.pipeline : e.pipeline;
  }
  submit(e, t, i, r, s, o) {
    var u;
    if (this._disposed) throw new Error("Layered OIDN workspace is disposed");
    if (!this._lastBindings || s !== this._lastAlpha || e.some((c, p) => this._lastBindings[p] !== c)) {
      for (const c of this._jobs) {
        if (c.spec.job.kind === "network") continue;
        const p = c.spec.job.kind === "pack" ? [...e.map((l) => ({ buffer: l })), ...c.inputs.map(({ resource: l }) => l)] : [c.inputs[0].resource, { buffer: e[0] }, { buffer: this.output }, c.inputs[1].resource];
        c.group = this._bindings(this._pipeline(c, s), p.map((l, d) => ({ resource: l, binding: d })));
      }
      this._lastBindings = [...e], this._lastAlpha = s;
    }
    const a = this._device.createCommandEncoder({ label: "oidn/rows" });
    r && a.copyBufferToBuffer(e[0], 0, this.output, 0, this.width * this.height * 16);
    for (let c = t; c < i; c++) {
      const p = this._jobs[c], { spec: l, group: d } = p, h = this._pipeline(p, s), f = ((u = l.job.node) == null ? void 0 : u.node.id) ?? l.job.kind, g = a.beginComputePass({ label: `oidn/rows/${f}`, timestampWrites: o == null ? void 0 : o.writes(c) });
      g.setPipeline(h), g.setBindGroup(0, d), g.dispatchWorkgroups(...l.groups), g.end();
    }
    i === this._jobs.length && (o == null || o.resolve(a)), this._device.queue.submit([a.finish()]);
  }
  /** Bytes of the buffers this workspace owns. */
  get bytes() {
    return this._params.size + this._arena.size + this.output.size;
  }
  dispose() {
    this._disposed = !0;
    for (const e of [this._params, this._arena, this.output])
      this._resources.release("gpu-buffer", e, () => e.destroy());
    this._lastBindings = void 0;
  }
}
const ue = {
  MAP_READ: 1,
  MAP_WRITE: 2,
  COPY_SRC: 4,
  COPY_DST: 8,
  INDEX: 16,
  VERTEX: 32,
  UNIFORM: 64,
  STORAGE: 128,
  INDIRECT: 256,
  QUERY_RESOLVE: 512
}, ln = {
  READ: 1,
  WRITE: 2
};
class lr {
  constructor() {
    m(this, "_stats", /* @__PURE__ */ new Map());
  }
  track(e, t) {
    let i = this._stats.get(e);
    return i || (i = {
      created: 0,
      destroyed: 0,
      live: 0,
      peakLive: 0,
      resources: /* @__PURE__ */ new Set()
    }, this._stats.set(e, i)), i.resources.has(t) || (i.resources.add(t), i.created++, i.live++, i.peakLive = Math.max(i.peakLive, i.live)), t;
  }
  release(e, t, i) {
    if (!t) return !1;
    const r = this._stats.get(e);
    if (!(r != null && r.resources.delete(t))) return !1;
    try {
      i();
    } finally {
      r.destroyed++, r.live--;
    }
    return !0;
  }
  snapshot(e = 0) {
    let t = 0, i = 0, r = 0, s = 0;
    const o = {};
    for (const [a, u] of this._stats) {
      const c = {
        created: u.created,
        destroyed: u.destroyed,
        live: u.live,
        peakLive: u.peakLive
      };
      o[a] = c, t += c.live, i += c.created, r += c.destroyed, s += c.peakLive;
    }
    return { live: t, created: i, destroyed: r, peakLive: s, pending: e, byKind: o };
  }
}
const Te = 8, Ye = Te + 2, pr = 3 * 3;
function pn(n, e, t = !1) {
  const i = n === "fp16" ? 2 : 4, r = Ye * Ye * e, s = t ? pr * e * 4 : 0;
  return (r + s) * 4 * i;
}
function Ls(n) {
  return n === "fp16" ? "vec4<f16>" : "vec4<f32>";
}
function Ws(n) {
  return n === "fp16" ? `enable f16;
` : "";
}
function Ds(n, e, t) {
  const i = (r) => `${t}[weightBase + ${r}u]`;
  return n === "fp16" ? (
    /* wgsl */
    `
        let inputValue = vec4<f16>(${e});
        var partial = vec4<f16>(0.0h);
        partial = fma(${i(0)}, vec4<f16>(inputValue.x), partial);
        partial = fma(${i(1)}, vec4<f16>(inputValue.y), partial);
        partial = fma(${i(2)}, vec4<f16>(inputValue.z), partial);
        partial = fma(${i(3)}, vec4<f16>(inputValue.w), partial);
        acc += vec4<f32>(partial);
`
  ) : (
    /* wgsl */
    `
        let inputValue = vec4<f32>(${e});
        acc = fma(vec4<f32>(${i(0)}), vec4<f32>(inputValue.x), acc);
        acc = fma(vec4<f32>(${i(1)}), vec4<f32>(inputValue.y), acc);
        acc = fma(vec4<f32>(${i(2)}), vec4<f32>(inputValue.z), acc);
        acc = fma(vec4<f32>(${i(3)}), vec4<f32>(inputValue.w), acc);
`
  );
}
function Rs(n, e, t, i = !1, r) {
  if (!Number.isInteger(t) || t < 1)
    throw new Error(`Final RGB shader requires positive input blocks, got ${t}`);
  const s = Ls(n), o = "vec4<f32>", a = Ye * Ye * t, u = pr * t * 4, c = e === "relu" ? "max(acc, vec4<f32>(0.0))" : "acc", p = Ds(
    n,
    "inputTile[patchBase + inputBlock]",
    i ? "weightTile" : "weights"
  ), l = (r == null ? void 0 : r.rows) !== void 0, d = l ? "(gid.y + params.firstRow)" : "gid.y";
  return (
    /* wgsl */
    `${Ws(n)}
struct Params {${ot(r)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, ${te(r)}> inputData: array<${s}>;
@group(0) @binding(1) var<storage, read> weights: array<${s}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${o}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${s}, ${a}>;
${i ? `var<workgroup> weightTile: array<${s}, ${u}>;` : ""}

@compute @workgroup_size(${Te}, ${Te}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear = localId.y * ${Te}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${a}u;
    loadIndex += ${Te * Te}u
  ) {
    let tilePixel = loadIndex / ${t}u;
    let inputBlock = loadIndex % ${t}u;
    let tileX = tilePixel % ${Ye}u;
    let tileY = tilePixel / ${Ye}u;
    let inputX = i32(workgroupId.x * ${Te}u + tileX) - 1;
    let inputY = i32(workgroupId.y * ${Te}u + tileY${l ? " + params.firstRow" : ""}) - 1;
    var value = ${s}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (${at(r, "u32(inputY)")} * params.inputWidth + u32(inputX)) *
        ${t}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputTile[loadIndex] = value;
  }

${i ? `  for (
    var loadIndex = localLinear;
    loadIndex < ${u}u;
    loadIndex += ${Te * Te}u
  ) {
    weightTile[loadIndex] = weights[loadIndex];
  }

` : ""}  // Out-of-range invocations must reach this barrier before returning.
  workgroupBarrier();

  let outputInBounds =
    gid.x < params.outputWidth &&
    ${d} < params.${l ? "endRow" : "outputHeight"} &&
    gid.z < params.outputBlocks;
  if (!outputInBounds) {
    return;
  }

  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(${d}) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) {
      continue;
    }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) {
        continue;
      }
      let patchBase =
        ((localId.y + ky) * ${Ye}u + localId.x + kx) *
        ${t}u;
      for (var inputBlock = 0u; inputBlock < ${t}u; inputBlock++) {
        let weightBase =
          ((ky * 3u + kx) * ${t}u + inputBlock) * 4u;
        ${p}
      }
    }
  }

  let outputIndex =
    (${He(r, d)} * params.outputWidth + gid.x) * 1u + gid.z;
  outputData[outputIndex] = ${c};
}
`
  );
}
const re = 8, kt = 8, ee = 8, we = ee + 2;
function Oi(n, e) {
  return Math.ceil(n / e) * e;
}
function V(n) {
  return Math.ceil(n / 4);
}
function K(n) {
  return n === "fp16" ? "vec4<f16>" : "vec4<f32>";
}
function Pe(n) {
  return n === "fp16" ? `enable f16;
` : "";
}
function fe(n, e) {
  return e === "fp16" ? `vec4<f16>(${n})` : n;
}
function ve(n, e) {
  return e === "relu" ? `max(${n}, vec4<f32>(0.0))` : n;
}
function Tt(n, e, t) {
  return t === "fp32" ? (
    /* wgsl */
    `
let inputValue = vec4<f32>(${n});
let weightBase = ${e};
acc = fma(vec4<f32>(weights[weightBase]), vec4<f32>(inputValue.x), acc);
acc = fma(vec4<f32>(weights[weightBase + 1u]), vec4<f32>(inputValue.y), acc);
acc = fma(vec4<f32>(weights[weightBase + 2u]), vec4<f32>(inputValue.z), acc);
acc = fma(vec4<f32>(weights[weightBase + 3u]), vec4<f32>(inputValue.w), acc);
`
  ) : (
    /* wgsl */
    `
let inputValue = vec4<f16>(${n});
let weightBase = ${e};
var partial = vec4<f16>(0.0h);
partial = fma(weights[weightBase], vec4<f16>(inputValue.x), partial);
partial = fma(weights[weightBase + 1u], vec4<f16>(inputValue.y), partial);
partial = fma(weights[weightBase + 2u], vec4<f16>(inputValue.z), partial);
partial = fma(weights[weightBase + 3u], vec4<f16>(inputValue.w), partial);
acc += vec4<f32>(partial);
`
  );
}
function Ns(n, e, t) {
  const i = t === "fp16" ? "vec4<f16>" : "vec4<f32>", r = t === "fp16" ? `var partial = vec4<f16>(0.0h);
partial = fma(subgroupBroadcast(weights[weightBase], 0u), ${i}(inputValue.x), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), ${i}(inputValue.y), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), ${i}(inputValue.z), partial);
partial = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), ${i}(inputValue.w), partial);
acc += vec4<f32>(partial);` : `acc = fma(subgroupBroadcast(weights[weightBase], 0u), vec4<f32>(inputValue.x), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 1u], 0u), vec4<f32>(inputValue.y), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 2u], 0u), vec4<f32>(inputValue.z), acc);
acc = fma(subgroupBroadcast(weights[weightBase + 3u], 0u), vec4<f32>(inputValue.w), acc);`;
  return (
    /* wgsl */
    `
let inputValue = ${i}(${n});
let weightBase = ${e};
${r}
`
  );
}
const At = [[-1, 0], [0, 1]], dn = [[[0], [1, 2]], [[0, 1], [2]]], Je = 16;
function Xs(n, e, t, i, r, s) {
  const o = K(n), a = K(n), u = K(e), c = fe(
    ve("acc", t),
    e
  );
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}

@group(0) @binding(0) var<storage, ${te(s)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read> weights: array<${a}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(${re}, ${re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${r}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
      let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${i}u;
      for (var inputBlock = 0u; inputBlock < ${i}u; inputBlock++) {
        ${Tt(
      "inputData[pixelBase + inputBlock]",
      `((((gid.z * 3u + ky) * 3u + kx) * ${i}u + inputBlock) * 4u)`,
      n
    )}
      }
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${r}u + gid.z;
  outputData[outputIndex] = ${c};
}
`
  );
}
function Ys(n, e, t, i, r, s) {
  const o = K(n), a = K(n), u = K(e), c = fe(
    ve("acc", t),
    e
  );
  return (
    /* wgsl */
    `${Pe(n)}
enable subgroups;
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${te(s)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read> weights: array<${a}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(${re}, ${re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  let outputInBounds =
    gid.x < params.outputWidth && gid.y < params.outputHeight;
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    let clampedY = u32(clamp(inputY, 0, i32(params.inputHeight) - 1));
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      let clampedX = u32(clamp(inputX, 0, i32(params.inputWidth) - 1));
      let inputInBounds =
        outputInBounds && inputX >= 0 && inputY >= 0 &&
        inputX < i32(params.inputWidth) && inputY < i32(params.inputHeight);
      let pixelBase =
        (clampedY * params.inputWidth + clampedX) * ${i}u;
      for (var inputBlock = 0u; inputBlock < ${i}u; inputBlock++) {
        ${Ns(
      `select(${o}(0.0), inputData[pixelBase + inputBlock], inputInBounds)`,
      `((((gid.z * 3u + ky) * 3u + kx) * ${i}u + inputBlock) * 4u)`,
      n
    )}
      }
    }
  }
  if (outputInBounds) {
    let outputIndex =
      (gid.y * params.outputWidth + gid.x) * ${r}u + gid.z;
    outputData[outputIndex] = ${c};
  }
}
`
  );
}
function Gs(n, e, t, i, r, s) {
  const o = K(n), a = K(e), u = fe(
    ve("acc", t),
    e
  ), c = we * we * i, p = ee * ee;
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${te(s)}> inputData: array<${o}>;
@group(0) @binding(1) var<storage, read> weights: array<${o}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${a}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputPatch: array<${o}, ${c}>;

@compute @workgroup_size(${ee}, ${ee}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * ${ee}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${c}u;
    loadIndex += ${p}u
  ) {
    let patchPixel = loadIndex / ${i}u;
    let inputBlock = loadIndex % ${i}u;
    let patchX = patchPixel % ${we}u;
    let patchY = patchPixel / ${we}u;
    let inputX =
      i32(workgroupId.x * ${ee}u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * ${ee}u + patchY) - 1;
    var value = ${o}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.inputWidth) &&
      inputY >= 0 && inputY < i32(params.inputHeight)
    ) {
      let inputIndex =
        (u32(inputY) * params.inputWidth + u32(inputX)) *
        ${i}u + inputBlock;
      value = inputData[inputIndex];
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * ${ee}u + localId.x;
  let outputY =
    workgroupId.y * ${ee}u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${r}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * ${we}u + localId.x + kx) *
        ${i}u;
      for (var inputBlock = 0u; inputBlock < ${i}u; inputBlock++) {
        ${Tt(
      "inputPatch[patchBase + inputBlock]",
      `((((outputBlock * 3u + ky) * 3u + kx) * ${i}u + inputBlock) * 4u)`,
      n
    )}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${r}u + outputBlock;
  outputData[outputIndex] = ${u};
}
`
  );
}
function Fs(n, e, t, i, r) {
  const s = K(n), o = ve("acc", e);
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${te(r)}> inputData: array<${s}>;
@group(0) @binding(1) var<storage, read> weights: array<${s}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${s}>;
@group(0) @binding(4) var<uniform> params: Params;

@compute @workgroup_size(${re}, ${re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${i}u) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let centerY = gid.y * 2u + py;
    if (centerY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let centerX = gid.x * 2u + px;
      if (centerX >= params.inputWidth) { continue; }
      var acc = bias[gid.z];
      for (var ky = 0u; ky < 3u; ky++) {
        let inputY = i32(centerY) + i32(ky) - 1;
        if (inputY < 0 || inputY >= i32(params.inputHeight)) { continue; }
        for (var kx = 0u; kx < 3u; kx++) {
          let inputX = i32(centerX) + i32(kx) - 1;
          if (inputX < 0 || inputX >= i32(params.inputWidth)) { continue; }
          let pixelBase = (u32(inputY) * params.inputWidth + u32(inputX)) * ${t}u;
          for (var inputBlock = 0u; inputBlock < ${t}u; inputBlock++) {
            ${Tt(
      "inputData[pixelBase + inputBlock]",
      `((((gid.z * 3u + ky) * 3u + kx) * ${t}u + inputBlock) * 4u)`,
      n
    )}
          }
        }
      }
      pooled = max(pooled, ${o});
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${i}u + gid.z;
  outputData[outputIndex] = ${fe("pooled", n)};
}
`
  );
}
function Hs(n, e, t, i) {
  const r = K(n), s = (i == null ? void 0 : i.rows) !== void 0, o = s ? "(gid.y + params.firstRow)" : "gid.y";
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {${ot(i)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${te(i)}> inputData: array<${r}>;
@group(0) @binding(1) var<storage, read_write> outputData: array<${r}>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(${re}, ${re}, 1)
fn main(
  @builtin(global_invocation_id) gid: vec3<u32>${t ? `,
  @builtin(num_workgroups) groupCount: vec3<u32>` : ""}
) {
  ${t ? `let linearX = gid.x + gid.z * groupCount.x * ${re}u;
  let outputBlock = linearX % ${e}u;
  let outputX = linearX / ${e}u;` : `let outputBlock = gid.z;
  let outputX = gid.x;`}
  if (
    outputX >= params.outputWidth ||
    ${o} >= params.${s ? "endRow" : "outputHeight"} ||
    outputBlock >= ${e}u
  ) {
    return;
  }
  var pooled = vec4<f32>(-3.402823466e+38);
  for (var py = 0u; py < 2u; py++) {
    let inputY = ${o} * 2u + py;
    if (inputY >= params.inputHeight) { continue; }
    for (var px = 0u; px < 2u; px++) {
      let inputX = outputX * 2u + px;
      if (inputX >= params.inputWidth) { continue; }
      let inputIndex =
        (${at(i, "inputY")} * params.inputWidth + inputX) * ${e}u + outputBlock;
      pooled = max(pooled, vec4<f32>(inputData[inputIndex]));
    }
  }
  let outputIndex =
    (${He(i, o)} * params.outputWidth + outputX) * ${e}u + outputBlock;
  outputData[outputIndex] = ${fe("pooled", n)};
}
`
  );
}
function he(n) {
  const [e, t] = n.workgroupSize;
  return {
    workgroupX: e,
    workgroupY: t,
    rowsPerThread: n.rowsPerThread,
    tileM: t * n.rowsPerThread,
    tileNBlocks: e,
    // Keep the half partial accumulation grouping independent of tile tuning.
    tileKBlocks: kt
  };
}
function Ue(n) {
  const e = he(n), t = n.sharedLayout === "padded" || n.sharedLayout === "padded-input", i = n.sharedLayout === "padded" || n.sharedLayout === "padded-weights";
  return {
    input: e.tileM * e.tileKBlocks + (t ? e.workgroupY : 0),
    weights: e.tileKBlocks * e.tileNBlocks * (i ? 5 : 4)
  };
}
function ut(n, e) {
  return e.sharedLayout === "padded" || e.sharedLayout === "padded-input" ? `(${n}) + (${n}) / ${e.rowsPerThread * kt}u` : n;
}
function Ui(n, e) {
  return e.sharedLayout === "padded" || e.sharedLayout === "padded-weights" ? `(${n}) + (${n}) / 4u` : n;
}
function et(n, e, t) {
  return n === "fp16" && (e.loadMode === "packed-all" || t && e.loadMode === "packed-weights");
}
function Fe(n, e) {
  return e ? `bitcast<vec4<f16>>(${n})` : n;
}
function zi(n, e) {
  const { rowsPerThread: t, tileNBlocks: i, tileKBlocks: r } = he(e);
  if (!e.unrollRows || e.accumulationOrder === "row-major")
    return js(n, e);
  const s = `(tileK * ${i}u + localId.x) * ${e.sharedLayout === "padded" || e.sharedLayout === "padded-weights" ? 5 : 4}u`, o = Array.from({ length: t }, (u, c) => c), a = K(n);
  return (
    /* wgsl */
    `
    ${n === "fp16" ? o.map((u) => `var partial${u} = vec4<f16>(0.0h);`).join(`
    `) : ""}
    for (var tileK = 0u; tileK < ${r}u; tileK++) {
      let weightBase = ${s};
      let w0 = weightTile[weightBase];
      let w1 = weightTile[weightBase + 1u];
      let w2 = weightTile[weightBase + 2u];
      let w3 = weightTile[weightBase + 3u];
      ${o.map((u) => {
      const c = ut(`(localId.y * ${t}u + ${u}u) * ${r}u + tileK`, e), p = n === "fp16" ? `partial${u}` : `acc[${u}]`;
      return `let v${u} = inputTile[${c}];
      ` + ["x", "y", "z", "w"].map((l, d) => `${p} = fma(w${d}, ${a}(v${u}.${l}), ${p});`).join(`
      `);
    }).join(`
      `)}
    }
    ${n === "fp16" ? o.map((u) => `acc[${u}] += vec4<f32>(partial${u});`).join(`
    `) : ""}
`
  );
}
function js(n, e) {
  const { rowsPerThread: t, tileNBlocks: i, tileKBlocks: r } = he(e), s = ut(`tileSpatial * ${r}u + tileK`, e), o = `(tileK * ${i}u + localId.x) * ${e.sharedLayout === "padded" || e.sharedLayout === "padded-weights" ? 5 : 4}u`;
  if (e.accumulationOrder === "row-major") {
    const a = K(n), u = n === "fp16" ? "partial" : "acc[row]";
    return (
      /* wgsl */
      `
    for (var row = 0u; row < ${t}u; row++) {
      ${n === "fp16" ? "var partial = vec4<f16>(0.0h);" : ""}
      let tileSpatial = localId.y * ${t}u + row;
      for (var tileK = 0u; tileK < ${r}u; tileK++) {
        let weightBase = ${o};
        let inputValue = inputTile[${s}];
        ${u} = fma(weightTile[weightBase], ${a}(inputValue.x), ${u});
        ${u} = fma(weightTile[weightBase + 1u], ${a}(inputValue.y), ${u});
        ${u} = fma(weightTile[weightBase + 2u], ${a}(inputValue.z), ${u});
        ${u} = fma(weightTile[weightBase + 3u], ${a}(inputValue.w), ${u});
      }
      ${n === "fp16" ? "acc[row] += vec4<f32>(partial);" : ""}
    }
`
    );
  }
  return n === "fp16" ? (
    /* wgsl */
    `
    var partial: array<vec4<f16>, ${t}>;
    for (var row = 0u; row < ${t}u; row++) {
      partial[row] = vec4<f16>(0.0h);
    }
    for (var tileK = 0u; tileK < ${r}u; tileK++) {
      let weightBase =
        ${o};
      for (var row = 0u; row < ${t}u; row++) {
        let tileSpatial =
          localId.y * ${t}u + row;
        let inputValue =
          inputTile[${s}];
        partial[row] = fma(
          weightTile[weightBase],
          vec4<f16>(inputValue.x),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f16>(inputValue.y),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f16>(inputValue.z),
          partial[row]
        );
        partial[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f16>(inputValue.w),
          partial[row]
        );
      }
    }
    for (var row = 0u; row < ${t}u; row++) {
      acc[row] += vec4<f32>(partial[row]);
    }
`
  ) : (
    /* wgsl */
    `
    for (var tileK = 0u; tileK < ${r}u; tileK++) {
      let weightBase =
        ${o};
      for (var row = 0u; row < ${t}u; row++) {
        let tileSpatial =
          localId.y * ${t}u + row;
        let inputValue =
          inputTile[${s}];
        acc[row] = fma(
          weightTile[weightBase],
          vec4<f32>(inputValue.x),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 1u],
          vec4<f32>(inputValue.y),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 2u],
          vec4<f32>(inputValue.z),
          acc[row]
        );
        acc[row] = fma(
          weightTile[weightBase + 3u],
          vec4<f32>(inputValue.w),
          acc[row]
        );
      }
    }
`
  );
}
function dr(n, e, t, i, r = "") {
  const { workgroupX: s, workgroupY: o, tileM: a, tileKBlocks: u } = he(t), c = e ? "params.outputWidth" : "params.inputWidth", p = e ? "params.outputHeight" : "params.inputHeight", l = t.addressMode === "base-offset", d = i ? i.blocks.map(
    (f, g) => `cachedBase${g}[load] = (${g === i.upsampled ? "y / 2u" : "y"} * params.source${g}Width + ${g === i.upsampled ? "x / 2u" : "x"}) * ${f}u;`
  ).join(`
    `) : `cachedBase0[load] = (y * params.inputWidth + x) * ${n}u;`, h = a * u / (s * o);
  return (
    /* wgsl */
    `
  ${l ? `var cachedBase0: array<u32, ${h}>;
  ${i ? `var cachedBase1: array<u32, ${h}>;` : ""}` : `var cachedX: array<u32, ${h}>;
  var cachedY: array<u32, ${h}>;`}
  var cachedMask: array<u32, ${h}>;
  for (var load = 0u; load < ${h}u; load++) {
    let loadIndex = localLinear + load * ${s * o}u;
    let spatial = workgroupId.x * ${a}u + ${r}loadIndex / ${u}u;
    let x = spatial % params.outputWidth;
    let y = spatial / params.outputWidth;
    ${l ? d : `cachedX[load] = x;
    cachedY[load] = y;`}
    let columns =
      select(0u, 0x049u, x > 0u && x - 1u < ${c}) |
      select(0u, 0x092u, x < ${c}) |
      select(0u, 0x124u, x + 1u < ${c});
    let rows =
      select(0u, 0x007u, y > 0u && y - 1u < ${p}) |
      select(0u, 0x038u, y < ${p}) |
      select(0u, 0x1c0u, y + 1u < ${p});
    cachedMask[load] = select(0u, columns & rows, spatial < spatialCount)${l && i ? " | ((x & 1u) << 9u) | ((y & 1u) << 10u)" : ""};
  }
  var channelBlock = (localLinear % ${u}u) % ${n}u;
  var filterPosition = (localLinear % ${u}u) / ${n}u;
`
  );
}
function hr(n, e) {
  const { tileKBlocks: t } = he(e);
  return (
    /* wgsl */
    `
    channelBlock += ${t % n}u;
    let carry = channelBlock >= ${n}u;
    channelBlock -= select(0u, ${n}u, carry);
    filterPosition += ${Math.floor(t / n)}u + select(0u, 1u, carry);
`
  );
}
function Wt(n, e, t) {
  const { workgroupX: i, workgroupY: r, tileM: s, tileKBlocks: o } = he(t);
  return (
    /* wgsl */
    `
    let inputBlock = channelBlock;
    let kernelY = filterPosition / 3u;
    let kernelX = filterPosition % 3u;
    for (var load = 0u; load < ${s * o / (i * r)}u; load++) {
      let loadIndex = localLinear + load * ${i * r}u;
      var value = ${n}(0.0);
      if (filterPosition < 9u && (cachedMask[load] & (1u << filterPosition)) != 0u) {
        ${t.addressMode === "base-offset" ? "" : `let inputX = i32(cachedX[load]) + i32(kernelX) - 1;
        let inputY = i32(cachedY[load]) + i32(kernelY) - 1;`}
        ${e}
      }
      inputTile[${ut("loadIndex", t)}] = value;
    }
`
  );
}
function Vs(n, e, t, i, r, s, o) {
  const { workgroupX: a, workgroupY: u, rowsPerThread: c, tileM: p, tileNBlocks: l, tileKBlocks: d } = he(s), { addressMode: h, weightLayout: f } = s, g = K(n), _ = K(e), v = et(n, s, !1), y = et(n, s, !0), x = v ? "vec2<u32>" : g, w = y ? "vec2<u32>" : g, b = fe(
    ve("acc[row]", t),
    e
  ), $ = a * u, k = p * d, I = d * l * 4, B = o == null ? void 0 : o.rows;
  if (B && h !== "incremental")
    throw new Error(`Row kernels need incremental GEMM addressing, got ${h}`);
  const M = B ? "params.firstRow * params.outputWidth + " : "", S = B && B.output !== "image" ? `(${He(o, "spatialIndex / params.outputWidth")} * params.outputWidth + spatialIndex % params.outputWidth)` : "spatialIndex";
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {${ot(o)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${te(o)}> inputData: array<${x}>;
@group(0) @binding(1) var<storage, read> weights: array<${w}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${_}>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> inputTile: array<${g}, ${Ue(s).input}>;
var<workgroup> weightTile: array<${g}, ${Ue(s).weights}>;

@compute @workgroup_size(${a}, ${u}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${p}u +${B ? " params.firstRow * params.outputWidth +" : ""}
    localId.y * ${c}u;
  let outputBlock =
    workgroupId.y * ${l}u + localId.x;
  let spatialCount = params.outputWidth * params.${B ? "endRow" : "outputHeight"};
  var acc: array<vec4<f32>, ${c}>;
  if (outputBlock < ${r}u) {
    for (var row = 0u; row < ${c}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${a}u + localId.x;
  ${h !== "analytic" ? dr(i, !1, s, void 0, M) : ""}
  let totalK = ${i * 9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${d}u) {
    ${h !== "analytic" ? Wt(g, `
        ${h === "base-offset" ? `let offset = (i32(kernelY) - 1) * i32(params.inputWidth) + i32(kernelX) - 1;
        let inputIndex = cachedBase0[load] + u32(offset * ${i}) + inputBlock;` : `let inputIndex = (${at(o, "u32(inputY)")} * params.inputWidth + u32(inputX)) *
          ${i}u + inputBlock;`}
        value = ${Fe("inputData[inputIndex]", v)};
    `, s) : (
      /* wgsl */
      `
    for (
      var loadIndex = localLinear;
      loadIndex < ${k}u;
      loadIndex += ${$}u
    ) {
      let tileSpatial = loadIndex / ${d}u;
      let tileK = loadIndex % ${d}u;
      let inputSpatialIndex =
        workgroupId.x * ${p}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${g}(0.0);
      if (inputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = inputSpatialIndex / params.outputWidth;
        let outputX = inputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${i}u;
        let kernelIndex = kIndex / ${i}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.inputHeight) &&
          inputX >= 0 && inputX < i32(params.inputWidth)
        ) {
          let inputIndex =
            (u32(inputY) * params.inputWidth + u32(inputX)) *
            ${i}u + inputBlock;
          value = ${Fe("inputData[inputIndex]", v)};
        }
      }
      inputTile[${ut("loadIndex", s)}] = value;
    }
    `
    )}

    for (
      var loadIndex = localLinear;
      loadIndex < ${I}u;
      loadIndex += ${$}u
    ) {
      let tileK = loadIndex / ${l * 4}u;
      let outputRemainder = loadIndex % ${l * 4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${l}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${g}(0.0);
      if (loadedOutputBlock < ${r}u && kIndex < totalK) {
        ${f === "k-major" ? (
      /* wgsl */
      `
        let weightIndex = (kIndex * ${r}u + loadedOutputBlock) * 4u + outputLane;
        `
    ) : h !== "analytic" ? (
      /* wgsl */
      `
        let weightIndex = (loadedOutputBlock * ${i * 9}u + kIndex) * 4u + outputLane;
        `
    ) : (
      /* wgsl */
      `
        let inputBlock = kIndex % ${i}u;
        let kernelIndex = kIndex / ${i}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${i}u + inputBlock) * 4u + outputLane);
        `
    )}
        value = ${Fe("weights[weightIndex]", y)};
      }
      weightTile[${Ui("loadIndex", s)}] = value;
    }

    workgroupBarrier();
    ${zi(n, s)}
    workgroupBarrier();
    ${h !== "analytic" ? hr(i, s) : ""}
  }

  if (outputBlock < ${r}u) {
    for (var row = 0u; row < ${c}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = ${S} * ${r}u + outputBlock;
        outputData[outputIndex] = ${b};
      }
    }
  }
}
`
  );
}
function qs(n, e, t, i, r, s, o, a) {
  const { workgroupX: u, workgroupY: c, rowsPerThread: p, tileM: l, tileNBlocks: d, tileKBlocks: h } = he(o), { addressMode: f, weightLayout: g } = o, _ = K(n), v = K(e), y = et(n, o, !1), x = et(n, o, !0), w = y ? "vec2<u32>" : _, b = x ? "vec2<u32>" : _, $ = i[0] + i[1], k = fe(
    ve("acc[row]", t),
    e
  ), I = u * c, B = l * h, M = h * d * 4, S = (P, C) => (
    /* wgsl */
    `
          {
            let sourceBlock = ${C};
            ${f === "base-offset" ? `let dx = ${P === r ? "(i32((cachedMask[load] >> 9u) & 1u) + i32(kernelX) - 1) >> 1u" : "i32(kernelX) - 1"};
            let dy = ${P === r ? "(i32((cachedMask[load] >> 10u) & 1u) + i32(kernelY) - 1) >> 1u" : "i32(kernelY) - 1"};
            let offset = (dy * i32(params.source${P}Width) + dx) * ${i[P]};
            let sourceIndex = cachedBase${P}[load] + u32(offset) + sourceBlock;` : `let sourceX = ${P === r ? "u32(inputX) / 2u" : "u32(inputX)"};
            let sourceY = ${P === r ? "u32(inputY) / 2u" : "u32(inputY)"};
            let sourceIndex =
              (sourceY * params.source${P}Width + sourceX) *
              ${i[P]}u + sourceBlock;`}
            value = ${Fe(`input${P}[sourceIndex]`, y)};
          }`
  );
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${te(a)}> input0: array<${w}>;
@group(0) @binding(1) var<storage, ${te(a)}> input1: array<${w}>;
@group(0) @binding(2) var<storage, read> weights: array<${b}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${v}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${_}, ${Ue(o).input}>;
var<workgroup> weightTile: array<${_}, ${Ue(o).weights}>;

@compute @workgroup_size(${u}, ${c}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let spatialBase =
    workgroupId.x * ${l}u +
    localId.y * ${p}u;
  let outputBlock =
    workgroupId.y * ${d}u + localId.x;
  let spatialCount = params.outputWidth * params.outputHeight;
  var acc: array<vec4<f32>, ${p}>;
  if (outputBlock < ${s}u) {
    for (var row = 0u; row < ${p}u; row++) {
      acc[row] = bias[outputBlock];
    }
  }

  let localLinear =
    localId.y * ${u}u + localId.x;
  ${f !== "analytic" ? dr($, !0, o, { blocks: i, upsampled: r }) : ""}
  let totalK = ${$ * 9}u;
  for (var kBase = 0u; kBase < totalK; kBase += ${h}u) {
    ${f !== "analytic" ? o.decoderLoad === "source-first" ? `
    if (channelBlock < ${i[0]}u) {
      ${Wt(_, S(0, "inputBlock"), o)}
    } else {
      ${Wt(_, S(1, `inputBlock - ${i[0]}u`), o)}
    }
    ` : Wt(_, `
        if (inputBlock < ${i[0]}u) {
          ${S(0, "inputBlock")}
        } else {
          ${S(1, `inputBlock - ${i[0]}u`)}
        }
    `, o) : (
      /* wgsl */
      `
    for (
      var loadIndex = localLinear;
      loadIndex < ${B}u;
      loadIndex += ${I}u
    ) {
      let tileSpatial = loadIndex / ${h}u;
      let tileK = loadIndex % ${h}u;
      let outputSpatialIndex =
        workgroupId.x * ${l}u + tileSpatial;
      let kIndex = kBase + tileK;
      var value = ${_}(0.0);
      if (outputSpatialIndex < spatialCount && kIndex < totalK) {
        let outputY = outputSpatialIndex / params.outputWidth;
        let outputX = outputSpatialIndex % params.outputWidth;
        let inputBlock = kIndex % ${$}u;
        let kernelIndex = kIndex / ${$}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let inputY = i32(outputY) + i32(kernelY) - 1;
        let inputX = i32(outputX) + i32(kernelX) - 1;
        if (
          inputY >= 0 && inputY < i32(params.outputHeight) &&
          inputX >= 0 && inputX < i32(params.outputWidth)
        ) {
          if (inputBlock < ${i[0]}u) {
            ${S(0, "inputBlock")}
          } else {
            ${S(1, `inputBlock - ${i[0]}u`)}
          }
        }
      }
      inputTile[${ut("loadIndex", o)}] = value;
    }
    `
    )}

    for (
      var loadIndex = localLinear;
      loadIndex < ${M}u;
      loadIndex += ${I}u
    ) {
      let tileK = loadIndex / ${d * 4}u;
      let outputRemainder = loadIndex % ${d * 4}u;
      let tileOutputBlock = outputRemainder / 4u;
      let outputLane = outputRemainder % 4u;
      let loadedOutputBlock =
        workgroupId.y * ${d}u + tileOutputBlock;
      let kIndex = kBase + tileK;
      var value = ${_}(0.0);
      if (loadedOutputBlock < ${s}u && kIndex < totalK) {
        ${g === "k-major" ? (
      /* wgsl */
      `
        let weightIndex = (kIndex * ${s}u + loadedOutputBlock) * 4u + outputLane;
        `
    ) : f !== "analytic" ? (
      /* wgsl */
      `
        let weightIndex = (loadedOutputBlock * ${$ * 9}u + kIndex) * 4u + outputLane;
        `
    ) : (
      /* wgsl */
      `
        let inputBlock = kIndex % ${$}u;
        let kernelIndex = kIndex / ${$}u;
        let kernelY = kernelIndex / 3u;
        let kernelX = kernelIndex % 3u;
        let weightIndex =
          ((((loadedOutputBlock * 3u + kernelY) * 3u + kernelX) *
            ${$}u + inputBlock) * 4u + outputLane);
        `
    )}
        value = ${Fe("weights[weightIndex]", x)};
      }
      weightTile[${Ui("loadIndex", o)}] = value;
    }

    workgroupBarrier();
    ${zi(n, o)}
    workgroupBarrier();
    ${f !== "analytic" ? hr($, o) : ""}
  }

  if (outputBlock < ${s}u) {
    for (var row = 0u; row < ${p}u; row++) {
      let spatialIndex = spatialBase + row;
      if (spatialIndex < spatialCount) {
        let outputIndex = spatialIndex * ${s}u + outputBlock;
        outputData[outputIndex] = ${k};
      }
    }
  }
}
`
  );
}
function Ks(n, e, t, i, r, s, o, a) {
  const u = he(o), { workgroupX: c, workgroupY: p, rowsPerThread: l, tileM: d, tileNBlocks: h, tileKBlocks: f } = u, g = c * p, _ = d * f / g, v = K(n), y = et(n, o, !1), x = et(n, o, !0), w = i[r], b = 1 - r;
  i[b];
  const $ = a == null ? void 0 : a.rows, k = $ ? " (params.firstRow / 2u) * phaseWidth +" : "", I = (P) => $ !== void 0 && $.inputs[P] !== "image";
  let B = "";
  for (const P of [0, 1])
    I(P) && (B += `
fn inputPixel${P}(globalPixel: u32) -> u32 {
  let w = params.source${P}Width;
  return ${at(a, "globalPixel / w", P)} * w + globalPixel % w;
}
`);
  const M = (P, C) => {
    const E = i[P], Y = C ? 4 : 9, T = C ? `phase * ${4 * w * s * 4}u` : `${Je * w * s * 4}u`, A = C ? `(i32(tap / 2u) + i32(phaseY) - 1) * i32(params.source${P}Width) + i32(tap % 2u) + i32(phaseX) - 1` : `(i32(tap / 3u) - 1) * i32(params.source${P}Width) + i32(tap % 3u) - 1`;
    return (
      /* wgsl */
      `
  for (var kBase = 0u; kBase < ${Y * E}u; kBase += ${f}u) {
    let inputK = kBase + localLinear % ${f}u;
    let tap = inputK / ${E}u;
    let channel = inputK % ${E}u;
    for (var load = 0u; load < ${_}u; load++) {
      let i = localLinear + load * ${g}u;
      var value = ${v}(0.0);
      if (tap < ${Y}u && (mask${P}[load] & (1u << tap)) != 0u) {
        let offset = ${A};
        let index = ${I(P) ? `inputPixel${P}(u32(base${P}[load] + offset))` : `u32(base${P}[load] + offset)`} * ${E}u + channel;
        value = ${Fe(`input${P}[index]`, y)};
      }
      inputTile[${ut("i", o)}] = value;
    }
    for (var i = localLinear; i < ${f * h * 4}u; i += ${g}u) {
      let k = kBase + i / ${h * 4}u;
      let outputBlock = workgroupId.y * ${h}u + (i % ${h * 4}u) / 4u;
      var value = ${v}(0.0);
      if (k < ${Y * E}u && outputBlock < ${s}u) {
        let index = ${T} + (k * ${s}u + outputBlock) * 4u + i % 4u;
        value = ${Fe("weights[index]", x)};
      }
      weightTile[${Ui("i", o)}] = value;
    }
    workgroupBarrier();
    ${zi(n, o)}
    workgroupBarrier();
  }`
    );
  }, S = (P, C) => {
    const E = C ? 4 : 9, Y = C ? 2 : 3;
    return (
      /* wgsl */
      `
    let x${P} = i32(${C ? "x" : "x * 2u + phaseX"});
    let y${P} = i32(${C ? "y" : "y * 2u + phaseY"});
    base${P}[load] = y${P} * i32(params.source${P}Width) + x${P};
    var bits${P} = 0u;
    for (var tap = 0u; tap < ${E}u; tap++) {
      let sx = x${P} + i32(tap % ${Y}u) ${C ? "+ i32(phaseX)" : ""} - 1;
      let sy = y${P} + i32(tap / ${Y}u) ${C ? "+ i32(phaseY)" : ""} - 1;
      if (valid && sx >= 0 && sy >= 0 && sx < i32(params.source${P}Width) && sy < i32(params.source${P}Height)) {
        bits${P} |= 1u << tap;
      }
    }
    mask${P}[load] = bits${P};`
    );
  };
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {${ot(a)}
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  source0Width: u32, source0Height: u32, source1Width: u32, source1Height: u32,
}
@group(0) @binding(0) var<storage, ${te(a)}> input0: array<${y ? "vec2<u32>" : v}>;
@group(0) @binding(1) var<storage, ${te(a)}> input1: array<${y ? "vec2<u32>" : v}>;
@group(0) @binding(2) var<storage, read> weights: array<${x ? "vec2<u32>" : v}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${K(e)}>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> inputTile: array<${v}, ${Ue(o).input}>;
var<workgroup> weightTile: array<${v}, ${Ue(o).weights}>;

@compute @workgroup_size(${c}, ${p}, 1)
fn main(@builtin(local_invocation_id) localId: vec3<u32>, @builtin(workgroup_id) workgroupId: vec3<u32>) {
  let phase = workgroupId.z;
  let phaseX = phase & 1u;
  let phaseY = phase >> 1u;
  let phaseWidth = (params.outputWidth + 1u) / 2u;
  let localLinear = localId.y * ${c}u + localId.x;
  let outputBlock = workgroupId.y * ${h}u + localId.x;
  var acc: array<vec4<f32>, ${l}>;
  if (outputBlock < ${s}u) {
    for (var row = 0u; row < ${l}u; row++) { acc[row] = bias[outputBlock]; }
  }
  var base0: array<i32, ${_}>;
  var base1: array<i32, ${_}>;
  var mask0: array<u32, ${_}>;
  var mask1: array<u32, ${_}>;
  for (var load = 0u; load < ${_}u; load++) {
    let spatial = workgroupId.x * ${d}u +${k} (localLinear + load * ${g}u) / ${f}u;
    let x = spatial % phaseWidth;
    let y = spatial / phaseWidth;
    let valid = x * 2u + phaseX < params.outputWidth && y * 2u + phaseY < params.${$ ? "endRow" : "outputHeight"};
    ${S(r, !0)}
    ${S(b, !1)}
  }
  ${M(r, !0)}
  ${M(b, !1)}
  if (outputBlock < ${s}u) {
    for (var row = 0u; row < ${l}u; row++) {
      let spatial = workgroupId.x * ${d}u +${k} localId.y * ${l}u + row;
      let x = (spatial % phaseWidth) * 2u + phaseX;
      let y = (spatial / phaseWidth) * 2u + phaseY;
      if (x < params.outputWidth && ${$ ? "y >= params.firstRow && y < params.endRow" : "y < params.outputHeight"}) {
        outputData[(${He(a, "y")} * params.outputWidth + x) * ${s}u + outputBlock] = ${fe(ve("acc[row]", t), e)};
      }
    }
  }
}
${B}`
  );
}
function Qs(n, e, t, i, r, s, o) {
  const a = K(n), u = K(e), c = i[0] + i[1], p = (d, h) => {
    const f = d === r;
    return (
      /* wgsl */
      `
      {
        let sourceX = ${f ? "u32(inputX) / 2u" : "u32(inputX)"};
        let sourceY = ${f ? "u32(inputY) / 2u" : "u32(inputY)"};
        let sourcePixelBase = (sourceY * params.source${d}Width + sourceX) * ${i[d]}u;
        for (var sourceBlock = 0u; sourceBlock < ${i[d]}u; sourceBlock++) {
          let inputBlock = ${h}u + sourceBlock;
          ${Tt(
        `input${d}[sourcePixelBase + sourceBlock]`,
        `((((gid.z * 3u + ky) * 3u + kx) * ${c}u + inputBlock) * 4u)`,
        n
      )}
        }
      }
`
    );
  }, l = fe(
    ve("acc", t),
    e
  );
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${te(o)}> input0: array<${a}>;
@group(0) @binding(1) var<storage, ${te(o)}> input1: array<${a}>;
@group(0) @binding(2) var<storage, read> weights: array<${a}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(5) var<uniform> params: Params;

@compute @workgroup_size(${re}, ${re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.outputWidth || gid.y >= params.outputHeight || gid.z >= ${s}u) {
    return;
  }
  var acc = bias[gid.z];
  for (var ky = 0u; ky < 3u; ky++) {
    let inputY = i32(gid.y) + i32(ky) - 1;
    if (inputY < 0 || inputY >= i32(params.outputHeight)) { continue; }
    for (var kx = 0u; kx < 3u; kx++) {
      let inputX = i32(gid.x) + i32(kx) - 1;
      if (inputX < 0 || inputX >= i32(params.outputWidth)) { continue; }
      ${p(0, 0)}
      ${p(1, i[0])}
    }
  }
  let outputIndex = (gid.y * params.outputWidth + gid.x) * ${s}u + gid.z;
  outputData[outputIndex] = ${l};
}
`
  );
}
function Zs(n, e, t, i, r, s, o) {
  const a = K(n), u = K(e), c = i[0] + i[1], p = we * we * c, l = ee * ee, d = fe(
    ve("acc", t),
    e
  ), h = (f, g) => (
    /* wgsl */
    `
      let sourceBlock = ${g};
      let sourceIndex =
        (${f === r ? "u32(inputY) / 2u" : "u32(inputY)"} * params.source${f}Width + ${f === r ? "u32(inputX) / 2u" : "u32(inputX)"}) *
        ${i[f]}u + sourceBlock;
      value = input${f}[sourceIndex];`
  );
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${te(o)}> input0: array<${a}>;
@group(0) @binding(1) var<storage, ${te(o)}> input1: array<${a}>;
@group(0) @binding(2) var<storage, read> weights: array<${a}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${u}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputPatch: array<${a}, ${p}>;

@compute @workgroup_size(${ee}, ${ee}, 1)
fn main(
  @builtin(local_invocation_id) localId: vec3<u32>,
  @builtin(workgroup_id) workgroupId: vec3<u32>
) {
  let localLinear =
    localId.y * ${ee}u + localId.x;
  for (
    var loadIndex = localLinear;
    loadIndex < ${p}u;
    loadIndex += ${l}u
  ) {
    let patchPixel = loadIndex / ${c}u;
    let inputBlock = loadIndex % ${c}u;
    let patchX = patchPixel % ${we}u;
    let patchY = patchPixel / ${we}u;
    let inputX =
      i32(workgroupId.x * ${ee}u + patchX) - 1;
    let inputY =
      i32(workgroupId.y * ${ee}u + patchY) - 1;
    var value = ${a}(0.0);
    if (
      inputX >= 0 && inputX < i32(params.outputWidth) &&
      inputY >= 0 && inputY < i32(params.outputHeight)
    ) {
      if (inputBlock < ${i[0]}u) {
        ${h(0, "inputBlock")}
      } else {
        ${h(1, `inputBlock - ${i[0]}u`)}
      }
    }
    inputPatch[loadIndex] = value;
  }
  workgroupBarrier();

  let outputX =
    workgroupId.x * ${ee}u + localId.x;
  let outputY =
    workgroupId.y * ${ee}u + localId.y;
  let outputBlock = workgroupId.z;
  if (
    outputX >= params.outputWidth || outputY >= params.outputHeight ||
    outputBlock >= ${s}u
  ) {
    return;
  }

  var acc = bias[outputBlock];
  for (var ky = 0u; ky < 3u; ky++) {
    for (var kx = 0u; kx < 3u; kx++) {
      let patchBase =
        ((localId.y + ky) * ${we}u + localId.x + kx) *
        ${c}u;
      for (var inputBlock = 0u; inputBlock < ${c}u; inputBlock++) {
        ${Tt(
      "inputPatch[patchBase + inputBlock]",
      `((((outputBlock * 3u + ky) * 3u + kx) * ${c}u + inputBlock) * 4u)`,
      n
    )}
      }
    }
  }
  let outputIndex =
    (outputY * params.outputWidth + outputX) * ${s}u + outputBlock;
  outputData[outputIndex] = ${d};
}
`
  );
}
const me = 16, de = 8, Ge = me + 2, _t = kt, Pt = 8, Li = Pt / 2;
function ai(n, e) {
  return Ge * (e + 2) * (n + 1) * 8;
}
function Js(n, e, t, i) {
  const r = Pt, s = Li, o = me * t / 4 * s, a = Ge * (t + 2), u = n + 1, c = n / _t, p = [0, 1, 2, 3], l = [0, 1], d = ["x", "y", "z", "w"], h = l.flatMap(($) => p.map(
    (k) => `var acc${$}${k} = bias[outputBlock + ${$}u];`
  )).join(`
  `), f = l.flatMap(($) => p.map(
    (k) => `var partial${$}${k} = vec4<f16>(0.0h);`
  )).join(`
      `), g = p.map(
    ($) => `let v${$} = halo[patchBase + ${($ % 2 + Math.floor($ / 2) * Ge) * u}u];`
  ).join(`
        `), _ = l.map(
    ($) => `let weightBase${$} = ((outputBlock + ${$}u) * ${9 * n}u + tap * ${n}u + chunk * ${_t}u + b) * 4u;
        ` + d.map(
      (k, I) => `let w${$}${I} = weights[weightBase${$} + ${I}u];
        ` + p.map(
        (B) => `partial${$}${B} = fma(w${$}${I}, vec4<f16>(v${B}.${k}), partial${$}${B});`
      ).join(`
        `)
    ).join(`
        `)
  ).join(`
        `), v = l.flatMap(($) => p.map(
    (k) => `acc${$}${k} += vec4f(partial${$}${k});`
  )).join(`
      `), y = (i == null ? void 0 : i.rows) !== void 0, x = ($) => y ? `${$}.y >= params.firstRow && ${$}.y < params.endRow` : `${$}.y < params.outputHeight`, w = y ? ` + vec2u(0u, ${e ? "params.firstRow * 2u" : "(params.firstRow & ~1u)"})` : "", b = e ? (
    /* wgsl */
    `
  let position = origin / 2u;
  if (position.x < params.outputWidth && ${x("position")}) {
    let index = (${He(i, "position.y")} * params.outputWidth + position.x) * ${r}u + outputBlock;
    let right = origin.x + 1u < params.inputWidth;
    let bottom = origin.y + 1u < params.inputHeight;
    ${l.map(($) => `outputData[index + ${$}u] = vec4<f16>(max(max(max(acc${$}0, vec4f(0.0)),
      select(vec4f(0.0), acc${$}1, right)), max(select(vec4f(0.0), acc${$}2, bottom),
      select(vec4f(0.0), acc${$}3, right && bottom))));`).join(`
    `)}
  }`
  ) : p.map(($) => (
    /* wgsl */
    `
  let position${$} = origin + vec2u(${$ % 2}u, ${Math.floor($ / 2)}u);
  if (position${$}.x < params.outputWidth && ${x(`position${$}`)}) {
    let index = (${He(i, `position${$}.y`)} * params.outputWidth + position${$}.x) * ${r}u + outputBlock;
    ${l.map((k) => `outputData[index + ${k}u] = vec4<f16>(max(acc${k}${$}, vec4f(0.0)));`).join(`
    `)}
  }`
  )).join("");
  return (
    /* wgsl */
    `enable f16;
struct Params {${ot(i)}
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
}
@group(0) @binding(0) var<storage, ${te(i)}> inputData: array<vec4<f16>>;
@group(0) @binding(1) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> bias: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> outputData: array<vec4<f16>>;
@group(0) @binding(4) var<uniform> params: Params;

var<workgroup> halo: array<vec4<f16>, ${a * u}>;

@compute @workgroup_size(${me / 2}, ${t / 2}, ${s})
fn main(
  @builtin(local_invocation_id) localId: vec3u,
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) groupId: vec3u,
) {
  let tile = groupId.xy * vec2u(${me}u, ${t}u)${w};
  let localOrigin = localId.xy * 2u;
  let origin = tile + localOrigin;
  let outputBlock = localId.z * 2u;
  ${h}
  for (var i = localIndex; i < ${a * n}u; i += ${o}u) {
    let pixel = i / ${n}u;
    let channel = i % ${n}u;
    let xy = vec2i(tile + vec2u(pixel % ${Ge}u, pixel / ${Ge}u)) - vec2i(1);
    var value = vec4<f16>(0.0h);
    if (all(xy >= vec2i(0)) && xy.x < i32(params.inputWidth) && xy.y < i32(params.inputHeight)) {
      let offset = (${at(i, "u32(xy.y)")} * params.inputWidth + u32(xy.x)) * ${n}u;
      value = inputData[offset + channel];
    }
    halo[pixel * ${u}u + channel] = value;
  }
  workgroupBarrier();
  for (var tap = 0u; tap < 9u; tap++) {
    let tapPosition = localOrigin + vec2u(tap % 3u, tap / 3u);
    let patchStart = (tapPosition.y * ${Ge}u + tapPosition.x) * ${u}u;
    for (var chunk = 0u; chunk < ${c}u; chunk++) {
      ${f}
      for (var b = 0u; b < ${_t}u; b++) {
        let patchBase = patchStart + chunk * ${_t}u + b;
        ${g}
        ${_}
      }
      ${v}
    }
  }
  ${b}
}
`
  );
}
function eo(n, e, t) {
  const i = Pt, r = me / 2 + 2, s = de / 2 + 2, o = Ge, a = de + 2, u = me * de / 4 * Li, c = [0, 1, 2, 3], p = [0, 1], l = ["x", "y", "z", "w"], d = n + 1, h = e + 1, f = (y) => {
    const x = y ? r : o, w = y ? s : a, b = y ? e : n, $ = y ? h : d, k = y ? "up" : "skip", I = y ? "upHalo" : "skipHalo";
    return `
      for (var i = localIndex; i < ${x * w * b}u; i += ${u}u) {
        let pixel = i / ${b}u;
        let block = i % ${b}u;
        let xy = vec2i(tile${y ? " / 2u" : ""} + vec2u(pixel % ${x}u, pixel / ${x}u)) - vec2i(1);
        var v = vec4<f16>(0.0h);
        if (all(xy >= vec2i(0)) && xy.x < i32(params.${k}Width) && xy.y < i32(params.${k}Height)) {
          v = ${k}Input[(${at(t, "u32(xy.y)", y ? 0 : 1)} * params.${k}Width + u32(xy.x)) * ${b}u + block];
        }
        ${I}[pixel * ${$}u + block] = v;
      }`;
  }, g = (y) => {
    const x = y ? e : n, w = (y ? 4 : 9) * x, b = 4 * e * i * 4, $ = y ? 0 : Je * e * i * 4, k = c.map((B) => {
      const M = B % 2, S = Math.floor(B / 2);
      return y ? `let v${B} = upHalo[((localId.y + tap / 2u + ${S}u) * ${r}u + localId.x + tap % 2u + ${M}u) * ${h}u + channel];` : `let v${B} = skipHalo[((localId.y * 2u + tap / 3u + ${S}u) * ${o}u + localId.x * 2u + tap % 3u + ${M}u) * ${d}u + channel];`;
    }).join(`
        `), I = p.map((B) => l.map((M, S) => {
      const P = `weightBase${B}`, C = c.map((E) => {
        const Y = y ? `weights[${P} + ${S + E * b}u]` : `w${B}${S}`;
        return `partial${B}${E} = fma(${Y}, vec4<f16>(v${E}.${M}), partial${B}${E});`;
      }).join(`
        `);
      return y ? C : `let w${B}${S} = weights[${P} + ${S}u];
        ${C}`;
    }).join(`
        `)).join(`
        `);
    return `
      for (var kBase = 0u; kBase < ${w}u; kBase += ${kt}u) {
        ${p.flatMap((B) => c.map((M) => `var partial${B}${M} = vec4<f16>(0.0h);`)).join(`
        `)}
        for (var k = kBase; k < min(kBase + ${kt}u, ${w}u); k++) {
          let tap = k / ${x}u;
          let channel = k % ${x}u;
          ${k}
          let weightBase0 = (k * ${i}u + outputBlock) * 4u + ${$}u;
          let weightBase1 = weightBase0 + 4u;
          ${I}
        }
        ${p.flatMap((B) => c.map((M) => `acc${B}${M} += vec4f(partial${B}${M});`)).join(`
        `)}
      }`;
  }, _ = (t == null ? void 0 : t.rows) !== void 0, v = c.map((y) => `
    let p${y} = xy + vec2u(${y % 2}u, ${Math.floor(y / 2)}u);
    if (p${y}.x < params.outputWidth && ${_ ? `p${y}.y >= params.firstRow && p${y}.y < params.endRow` : `p${y}.y < params.outputHeight`}) {
      let dst = (${He(t, `p${y}.y`)} * params.outputWidth + p${y}.x) * ${i}u + outputBlock;
      ${p.map((x) => `outData[dst + ${x}u] = vec4<f16>(max(acc${x}${y}, vec4f(0.0)));`).join(`
      `)}
    }`).join("");
  return (
    /* wgsl */
    `enable f16;
struct Params {${ot(t)}
  outputWidth: u32, outputHeight: u32, outputBlocks: u32, inputBlocks: u32,
  upWidth: u32, upHeight: u32, skipWidth: u32, skipHeight: u32,
}
@group(0) @binding(0) var<storage, ${te(t)}> upInput: array<vec4<f16>>;
@group(0) @binding(1) var<storage, ${te(t)}> skipInput: array<vec4<f16>>;
@group(0) @binding(2) var<storage, read> weights: array<vec4<f16>>;
@group(0) @binding(3) var<storage, read> bias: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> outData: array<vec4<f16>>;
@group(0) @binding(5) var<uniform> params: Params;
var<workgroup> upHalo: array<vec4<f16>, ${r * s * h}>;
var<workgroup> skipHalo: array<vec4<f16>, ${o * a * d}>;
@compute @workgroup_size(${me / 2}, ${de / 2}, ${i / 2})
fn main(@builtin(local_invocation_id) localId: vec3u, @builtin(local_invocation_index) localIndex: u32,
        @builtin(workgroup_id) groupId: vec3u) {
  let tile = groupId.xy * vec2u(${me}u, ${de}u)${_ ? " + vec2u(0u, (params.firstRow & ~1u))" : ""};
  let xy = tile + localId.xy * 2u;
  let outputBlock = 2u * localId.z;
  ${f(!0)}
  ${f(!1)}
  workgroupBarrier();
  ${p.flatMap((y) => c.map((x) => `var acc${y}${x} = bias[outputBlock + ${y}u];`)).join(`
  `)}
  ${g(!0)}
  ${g(!1)}
  ${v}
}`
  );
}
const to = "chromium-experimental-subgroup-matrix", io = "wgpu-cooperative-matrix", tt = 32, it = 8, je = 4, no = 1024;
function fr(n, e = "f32") {
  var a;
  const t = n.features.has(to) ? "tint" : n.features.has(io) ? "naga" : void 0;
  if (!t || !n.features.has("subgroups")) return;
  const i = n.adapterInfo, r = (i == null ? void 0 : i.subgroupMaxSize) ?? 0;
  if (!i || !r || i.subgroupMinSize !== r) return;
  const s = e === "f16" ? [["f16", "f16"], ["f16", "f32"], ["f32", "f32"]] : [["f16", "f32"], ["f32", "f32"], ["f16", "f16"]], o = n.features.has("shader-f16");
  for (const [u, c] of s)
    if (!(!o && (u === "f16" || c === "f16"))) {
      for (const p of [8, 16])
        if ((a = i.subgroupMatrixConfigs) == null ? void 0 : a.find((d) => d.componentType === u && d.resultComponentType === c && d.M === p && d.N === p && d.K === p))
          return {
            componentType: u,
            resultType: c,
            size: p,
            subgroupSize: r,
            dialect: t
          };
    }
}
function ro(n, e) {
  return e.outputFragments ?? 2;
}
function so(n, e, t, i) {
  const r = n.componentType === "f16" ? 2 : 4, s = n.resultType === "f16" ? 2 : 4, o = n.size, a = (it + 2) * (tt + 2) * o, u = t ? 16 : 9;
  return r * (i ? 2 : 1) * (a + u * o * o * e) + s * je * tt * o;
}
function gr(n) {
  const e = n.size, t = n.dialect === "naga", i = (s, o, a) => t ? `coop_mat${e}x${e}<${s}, ${a}>` : `subgroup_matrix_${o}<${s}, ${e}, ${e}>`, r = i(n.resultType, "result", "C");
  return {
    left: i(n.componentType, "left", "A"),
    right: i(n.componentType, "right", "B"),
    result: r,
    load: (s, o, a, u) => t ? `coopLoadT<${s}>(&${o}[${a}], ${u})` : `subgroupMatrixLoad<${s}, row_major>(&${o}, ${a}, ${u})`,
    store: (s, o, a, u) => t ? `coopStoreT(${a}, &${s}[${o}], ${u});` : `subgroupMatrixStore<row_major>(&${s}, ${o}, ${a}, ${u});`,
    multiplyAdd: t ? "coopMultiplyAdd" : "subgroupMatrixMultiplyAccumulate",
    declare: (s) => t ? `var ${s}: ${r};` : `var ${s} = ${r}();`,
    // Naga provides subgroups without (and rejects) `enable subgroups`.
    extensions: t ? "enable wgpu_cooperative_matrix;" : `enable subgroups;
enable chromium_experimental_subgroup_matrix;
diagnostic(off, chromium_experimental.subgroup_matrix_uniformity);`
  };
}
function mi(n, e, t, i, r, s, o) {
  const a = (f, g, _) => `{
        let staged = vec4<${s}>(${g});
        let base = ${_} + i * 4u;
        ${f.array}[base] = staged.x;
        ${f.array}[base + 1u] = staged.y;
        ${f.array}[base + 2u] = staged.z;
        ${f.array}[base + 3u] = staged.w;
      }`, u = (f) => e.map((g) => `
    for (var batch = 0u; batch < ${Math.ceil(g.vectors / i)}u; batch++) {
      let i = localIndex + batch * ${i}u;
      if (i < ${g.vectors}u) {
        var value = ${r}(0.0);
        ${g.read}
        ${a(g, "value", f(g))}
      }
    }`).join(""), c = (f) => e.map((g) => `let ${g.array}Base = ${f} * ${(g.stride ?? g.vectors) * 4}u;`).join(`
    `);
  if (!o || n < 2)
    return (
      /* wgsl */
      `
  for (var chunk = 0u; chunk < ${n}u; chunk++) {
    let stageChunk = chunk;
    ${c("0u")}
    ${u((f) => `${f.array}Base`)}
    workgroupBarrier();
    ${t}
    workgroupBarrier();
  }`
    );
  const p = e.map((f) => Math.ceil(f.vectors / i)), l = e.map((f, g) => Array.from({ length: p[g] }, (_, v) => `
      {
        let i = localIndex + ${v * i}u;
        var value = ${r}(0.0);
        if (i < ${f.vectors}u) {
          ${f.read}
        }
        prefetch${g}_${v} = value;
      }`).join("")).join(""), d = e.map((f, g) => Array.from({ length: p[g] }, (_, v) => `var prefetch${g}_${v} = ${r}(0.0);`).join(`
    `)).join(`
    `), h = e.map((f, g) => Array.from({ length: p[g] }, (_, v) => `
      {
        let i = localIndex + ${v * i}u;
        if (i < ${f.vectors}u) ${a(f, `prefetch${g}_${v}`, `next * ${(f.stride ?? f.vectors) * 4}u`)}
      }`).join("")).join("");
  return (
    /* wgsl */
    `
  {
    let stageChunk = 0u;
    ${u(() => "0u")}
  }
  workgroupBarrier();
  for (var chunk = 0u; chunk < ${n}u; chunk++) {
    let buffer = chunk & 1u;
    let next = 1u - buffer;
    ${c("buffer")}
    ${d}
    if (chunk + 1u < ${n}u) {
      let stageChunk = chunk + 1u;
      ${l}
    }
    ${t}
    if (chunk + 1u < ${n}u) {
      ${h}
    }
    workgroupBarrier();
  }`
  );
}
function mr(n, e) {
  return n.dialect === "naga" ? Array.from({ length: 9 }, (t, i) => `{ let tap = ${i}u; ${e} }`).join(`
`) : `for (var tap = 0u; tap < 9u; tap++) { ${e} }`;
}
function oo(n, e, t, i, r, s, o, a, u, c = !1, p) {
  const l = s.size, d = s.componentType, h = s.resultType, f = tt, g = f + 2, _ = it + 2, v = a ? 2 : 1, y = l / 4, x = Math.ceil(i / y), w = o * l, b = f / l, $ = je * s.subgroupSize, k = K(n), I = K(e), { left: B, right: M, load: S, store: P, multiplyAdd: C, declare: E, extensions: Y } = gr(s), T = [];
  for (let z = 0; z < 2; z++)
    for (let D = 0; D < b; D++)
      for (let W = 0; W < o; W++)
        T.push(`acc${z}_${D}_${W}`);
  const A = T.map(E).join(`
  `), ne = Array.from(
    { length: o },
    (z, D) => `let b${D} = ${S(M, "weightTile", `weightTileBase + tap * ${l * w}u + ${D * l}u`, `${w}u`)};`
  ).join(`
      `), se = [];
  for (let z = 0; z < 2; z++)
    for (let D = 0; D < b; D++)
      se.push(
        `{
        let a = ${S(B, "inputTile", `inputTileBase + ((rowBase + ${z}u + ky) * ${g}u + ${D * l}u + kx) * ${l}u`, `${l}u`)};
        ${Array.from(
          { length: o },
          (W, F) => `acc${z}_${D}_${F} = ${C}(a, b${F}, acc${z}_${D}_${F});`
        ).join(`
        `)}
      }`
      );
  const ye = `let ky = tap / 3u;
      let kx = tap % 3u;
      ${ne}
      ${se.join(`
      `)}`, U = mr(s, ye), G = [];
  if (c)
    for (let z = 0; z < o; z++)
      G.push(`{
    var pooled = vec4<f32>(-3.402823e38);
    let pixel = lane / ${y}u;
    let outputBlock = blockBase + ${z * y}u + lane % ${y}u;
    ${Array.from({ length: 2 }, (D, W) => `
    ${Array.from(
        { length: b },
        (F, $e) => P("resultTile", `resultBase + ${$e * l * l}u`, `acc${W}_${$e}_${z}`, `${l}u`)
      ).join(`
    `)}
    workgroupBarrier();
    {
      let base = resultBase + pixel * ${l * 2}u + (lane % ${y}u) * 4u;
      let first = vec4<f32>(resultTile[base], resultTile[base + 1u], resultTile[base + 2u], resultTile[base + 3u]);
      let second = vec4<f32>(resultTile[base + ${l}u], resultTile[base + ${l + 1}u], resultTile[base + ${l + 2}u], resultTile[base + ${l + 3}u]);
      if (tileY + rowBase + ${W}u < params.inputHeight) {
        pooled = max(pooled, first);
        if (tileX + pixel * 2u + 1u < params.inputWidth) { pooled = max(pooled, second); }
      }
    }
    workgroupBarrier();`).join(`
    `)}
    let outputX = tileX / 2u + pixel;
    let outputY = (tileY + rowBase) / 2u;
    if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${r}u) {
      let acc = pooled + bias[outputBlock];
      outputData[(outputY * params.outputWidth + outputX) * ${r}u + outputBlock] = ${fe(ve("acc", t), e)};
    }
  }`);
  else
    for (let z = 0; z < 2; z++)
      for (let D = 0; D < o; D++)
        G.push(`{
    ${Array.from(
          { length: b },
          (W, F) => P("resultTile", `resultBase + ${F * l * l}u`, `acc${z}_${F}_${D}`, `${l}u`)
        ).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + rowBase + ${z}u;
    for (var e = lane; e < ${f * y}u; e += ${s.subgroupSize}u) {
      let pixel = e / ${y}u;
      let outputX = tileX + pixel;
      let outputBlock = blockBase + ${D * y}u + e % ${y}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${r}u) {
        let base = resultBase + pixel * ${l}u + (e % ${y}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${r}u + outputBlock] = ${fe(ve("acc", t), e)};
      }
    }
    workgroupBarrier();
  }`);
  const xe = u ? (() => {
    const [z, D] = u.sourceBlocks, W = (F) => F === u.upsampledSource ? `min(u32(inputY) / 2u, params.source${F}Height - 1u) * params.source${F}Width + min(u32(inputX) / 2u, params.source${F}Width - 1u)` : `u32(inputY) * params.source${F}Width + u32(inputX)`;
    return (
      /* wgsl */
      `if (block < ${z}u) {
          value = input0[(${W(0)}) * ${z}u + block];
        } else {
          value = input1[(${W(1)}) * ${D}u + block - ${z}u];
        }`
    );
  })() : `value = inputData[(u32(inputY) * params.inputWidth + u32(inputX)) * ${i}u + block];`, Se = u ? `struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${te(p)}> input0: array<${k}>;
@group(0) @binding(1) var<storage, ${te(p)}> input1: array<${k}>;
@group(0) @binding(2) var<storage, read> weights: array<${k}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${I}>;
@group(0) @binding(5) var<uniform> params: Params;` : `struct Params {
  inputWidth: u32,
  inputHeight: u32,
  outputWidth: u32,
  outputHeight: u32,
  inputBlocks: u32,
  outputBlocks: u32,
}
@group(0) @binding(0) var<storage, ${te(p)}> inputData: array<${k}>;
@group(0) @binding(1) var<storage, read> weights: array<${k}>;
@group(0) @binding(2) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> outputData: array<${I}>;
@group(0) @binding(4) var<uniform> params: Params;`, le = u ? "params.outputWidth" : "params.inputWidth", Ne = u ? "params.outputHeight" : "params.inputHeight";
  return (
    /* wgsl */
    `${n === "fp16" || e === "fp16" || d === "f16" || h === "f16" ? `enable f16;
` : ""}${Y}
${Se}

var<workgroup> inputTile: array<${d}, ${v * _ * g * l}>;
var<workgroup> weightTile: array<${d}, ${v * 9 * l * w}>;
var<workgroup> resultTile: array<${h}, ${je * f * l}>;

@compute @workgroup_size(${$})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * ${f}u;
  let tileY = workgroupId.y * ${it}u;
  let blockBase = workgroupId.z * ${w / 4}u;
  let rowBase = subgroup * 2u;
  let resultBase = subgroup * ${f * l}u;
  ${A}

  ${mi(x, [
      {
        array: "inputTile",
        vectors: _ * g * y,
        read: (
          /* wgsl */
          `let pixel = i / ${y}u;
      let block = stageChunk * ${y}u + i % ${y}u;
      let inputX = i32(tileX + pixel % ${g}u) - 1;
      let inputY = i32(tileY + pixel / ${g}u) - 1;
      if (block < ${i}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(${le}) && inputY < i32(${Ne})) {
        ${xe}
      }`
        )
      },
      {
        array: "weightTile",
        vectors: 9 * l * w / 4,
        read: (
          /* wgsl */
          `let quad = i % ${w / 4}u;
      let row = i / ${w / 4}u;
      let tap = row / ${l}u;
      let inputChannel = stageChunk * ${l}u + row % ${l}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${i * 4}u && outputBlock < ${r}u) {
        value = weights[((tap * ${i}u + inputChannel / 4u) * ${r}u + outputBlock) * 4u + inputChannel % 4u];
      }`
        )
      }
    ], U, $, k, d, a)}

  ${G.join(`
  `)}
}
`
  );
}
function ao(n, e, t, i, r, s, o, a, u, c) {
  const p = r.size, l = u ? 2 : 1, d = r.componentType, h = r.resultType, f = tt, g = it, _ = f + 2, v = g + 2, y = f / 2 + 2, x = g / 2 + 2, w = p / 4, b = o[a], $ = o[1 - a], k = Math.ceil(b / w), I = Math.ceil($ / w), B = s * p, M = g / 2, S = f / 2 / p, P = je * r.subgroupSize, C = K(n), E = K(e), { left: Y, right: T, load: A, store: ne, multiplyAdd: se, declare: ye, extensions: U } = gr(r), G = (X, H, ie) => `acc${X}_${H}_${ie}`, xe = [];
  for (let X = 0; X < M; X++)
    for (let H = 0; H < S; H++)
      for (let ie = 0; ie < s; ie++)
        xe.push(ye(G(X, H, ie)));
  const Se = (X, H) => {
    const ie = [];
    for (let Be = 0; Be < M; Be++)
      for (let dt = 0; dt < S; dt++)
        ie.push(`{
        let a = ${A(Y, "inputTile", `inputTileBase + ${X(Be, dt)}`, H)};
        ${Array.from(
          { length: s },
          (ja, ni) => `${G(Be, dt, ni)} = ${se}(a, b${ni}, ${G(Be, dt, ni)});`
        ).join(`
        `)}
      }`);
    return ie.join(`
      `);
  }, le = (X) => Array.from(
    { length: s },
    (H, ie) => `let b${ie} = ${A(T, "weightTile", `weightTileBase + ${X} * ${p * B}u + ${ie * p}u`, `${B}u`)};`
  ).join(`
      `), Ne = (X, H, ie) => `(${ie} * params.source${X}Width + ${H}) * ${o[X]}u`, ce = Math.max(v * _, x * y) * w, z = Je * p * B / 4, D = (X, H, ie) => ({
    array: "weightTile",
    vectors: X * p * B / 4,
    stride: z,
    read: (
      /* wgsl */
      `let quad = i % ${B / 4}u;
      let row = i / ${B / 4}u;
      let matrix = row / ${p}u;
      let inputChannel = stageChunk * ${p}u + row % ${p}u;
      let outputBlock = blockBase + quad;
      if (inputChannel < ${H * 4}u && outputBlock < ${i}u) {
        value = weights[${ie}u + ((matrix * ${H}u + inputChannel / 4u) * ${i}u + outputBlock) * 4u + inputChannel % 4u];
      }`
    )
  }), W = (X, H, ie) => ({
    array: "inputTile",
    vectors: X * H * w,
    stride: ce,
    read: (
      /* wgsl */
      `let pixel = i / ${w}u;
      let block = stageChunk * ${w}u + i % ${w}u;
      ${ie}`
    )
  }), F = (
    /* wgsl */
    `let inputX = i32(tileX / 2u + pixel % ${y}u) - 1;
      let inputY = i32(tileY / 2u + pixel / ${y}u) - 1;
      if (block < ${b}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.source${a}Width) && inputY < i32(params.source${a}Height)) {
        value = input${a}[${Ne(a, "u32(inputX)", "u32(inputY)")} + block];
      }`
  ), $e = 1 - a, ze = (
    /* wgsl */
    `let inputX = i32(tileX + pixel % ${_}u) - 1;
      let inputY = i32(tileY + pixel / ${_}u) - 1;
      if (block < ${$}u && inputX >= 0 && inputY >= 0 &&
          inputX < i32(params.outputWidth) && inputY < i32(params.outputHeight)) {
        value = input${$e}[${Ne($e, "u32(inputX)", "u32(inputY)")} + block];
      }`
  ), pt = [];
  for (let X = 0; X < 2; X++)
    for (let H = 0; H < 2; H++)
      pt.push(`{
      let matrix = phase * 4u + ${X * 2 + H}u;
      let offsetY = select(${At[0][X] + 1}u, ${At[1][X] + 1}u, phaseY == 1u);
      let offsetX = select(${At[0][H] + 1}u, ${At[1][H] + 1}u, phaseX == 1u);
      ${le("matrix")}
      ${Se((ie, Be) => `((${ie}u + offsetY) * ${y}u + ${Be * p}u + offsetX) * ${p}u`, `${p}u`)}
    }`);
  const Qr = `let ky = tap / 3u;
      let kx = tap % 3u;
      ${le("tap")}
      ${Se((X, H) => `((phaseY + ${X * 2}u + ky) * ${_}u + phaseX + kx + ${H * p * 2}u) * ${p}u`, `${p * 2}u`)}`, Zr = mr(r, Qr), ji = [];
  for (let X = 0; X < M; X++)
    for (let H = 0; H < s; H++)
      ji.push(`{
    ${Array.from(
        { length: S },
        (ie, Be) => ne("resultTile", `resultBase + ${Be * p * p}u`, G(X, Be, H), `${p}u`)
      ).join(`
    `)}
    workgroupBarrier();
    let outputY = tileY + phaseY + ${X * 2}u;
    for (var e = lane; e < ${f / 2 * w}u; e += ${r.subgroupSize}u) {
      let pixel = e / ${w}u;
      let outputX = tileX + phaseX + pixel * 2u;
      let outputBlock = blockBase + ${H * w}u + e % ${w}u;
      if (outputX < params.outputWidth && outputY < params.outputHeight && outputBlock < ${i}u) {
        let base = resultBase + pixel * ${p}u + (e % ${w}u) * 4u;
        let acc = vec4<f32>(f32(resultTile[base]), f32(resultTile[base + 1u]),
          f32(resultTile[base + 2u]), f32(resultTile[base + 3u])) + bias[outputBlock];
        outputData[(outputY * params.outputWidth + outputX) * ${i}u + outputBlock] = ${fe(ve("acc", t), e)};
      }
    }
    workgroupBarrier();
  }`);
  return (
    /* wgsl */
    `${n === "fp16" || e === "fp16" || d === "f16" || h === "f16" ? `enable f16;
` : ""}${U}
struct Params {
  outputWidth: u32,
  outputHeight: u32,
  outputBlocks: u32,
  inputBlocks: u32,
  source0Width: u32,
  source0Height: u32,
  source1Width: u32,
  source1Height: u32,
}
@group(0) @binding(0) var<storage, ${te(c)}> input0: array<${C}>;
@group(0) @binding(1) var<storage, ${te(c)}> input1: array<${C}>;
@group(0) @binding(2) var<storage, read> weights: array<${C}>;
@group(0) @binding(3) var<storage, read> bias: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> outputData: array<${E}>;
@group(0) @binding(5) var<uniform> params: Params;

var<workgroup> inputTile: array<${d}, ${l * ce * 4}>;
var<workgroup> weightTile: array<${d}, ${l * z * 4}>;
var<workgroup> resultTile: array<${h}, ${je * (f / 2) * p}>;

@compute @workgroup_size(${P})
fn main(
  @builtin(local_invocation_index) localIndex: u32,
  @builtin(workgroup_id) workgroupId: vec3<u32>,
  @builtin(subgroup_id) subgroup: u32,
  @builtin(subgroup_invocation_id) lane: u32
) {
  let tileX = workgroupId.x * ${f}u;
  let tileY = workgroupId.y * ${g}u;
  let blockBase = workgroupId.z * ${B / 4}u;
  let phase = subgroup;
  let phaseY = subgroup >> 1u;
  let phaseX = subgroup & 1u;
  let resultBase = subgroup * ${f / 2 * p}u;
  ${xe.join(`
  `)}

  ${mi(
      k,
      [W(x, y, F), D(Je, b, 0)],
      pt.join(`
    `),
      P,
      C,
      d,
      u
    )}

  ${mi(I, [
      W(v, _, ze),
      D(9, $, Je * b * i * 4)
    ], Zr, P, C, d, u)}

  ${ji.join(`
  `)}
}
`
  );
}
function _r(n, e = "auto") {
  const t = n.features.has("shader-f16");
  if (e === "fp16" && !t)
    throw new Error(
      "OIDN FP16 was requested but the OIDNGPUDevice does not have shader-f16 enabled"
    );
  return e === "auto" ? t ? "fp16" : "fp32" : e;
}
class uo {
  constructor(e, t, i, r) {
    m(this, "precision");
    m(this, "kernelSetting");
    m(this, "gemm");
    m(this, "maxSpatialInputBlocks");
    m(this, "subgroupsAvailable");
    /** Selected configuration when the `subgroup-matrix` kernel can run. */
    m(this, "subgroupMatrix");
    m(this, "subgroupMatrixOutputFragments");
    m(this, "subgroupMatrixSubPixel");
    m(this, "subgroupMatrixDoubleBuffer");
    /** Copy of the validated model graph without tensors. */
    m(this, "model");
    /** Decoders whose weights are packed for the sub-pixel decomposition, by convolution id. */
    m(this, "subPixelDecoders", /* @__PURE__ */ new Map());
    m(this, "_subgroupMatrixFixedFragments");
    m(this, "_quadConvEnabled");
    m(this, "_quadConvLayers", /* @__PURE__ */ new Set());
    m(this, "_gemmByOutputBlocks", /* @__PURE__ */ new Map());
    var h, f, g, _, v, y, x, w, b, $, k, I, B, M;
    this._device = e, this.precision = _r(
      e,
      i.precision ?? "auto"
    ), this.kernelSetting = i.kernel ?? "auto";
    const s = ((h = i.gemm) == null ? void 0 : h.workgroupSize) ?? [8, 8];
    if (this.gemm = Object.freeze({
      tilePolicy: ((f = i.gemm) == null ? void 0 : f.tilePolicy) ?? ((g = i.gemm) != null && g.workgroupSize ? "fixed" : "output-aligned"),
      decoderLoad: ((_ = i.gemm) == null ? void 0 : _.decoderLoad) ?? "per-load",
      decoderSubPixel: ((v = i.gemm) == null ? void 0 : v.decoderSubPixel) ?? this.precision === "fp16",
      unrollRows: ((y = i.gemm) == null ? void 0 : y.unrollRows) ?? !1,
      poolLayout: ((x = i.gemm) == null ? void 0 : x.poolLayout) ?? "channels",
      sharedLayout: ((w = i.gemm) == null ? void 0 : w.sharedLayout) ?? (this.precision === "fp16" ? "padded-input" : "padded"),
      accumulationOrder: ((b = i.gemm) == null ? void 0 : b.accumulationOrder) ?? "k-major",
      finalLayer: (($ = i.gemm) == null ? void 0 : $.finalLayer) ?? "shared-auto",
      loadMode: ((k = i.gemm) == null ? void 0 : k.loadMode) ?? "native",
      addressMode: ((I = i.gemm) == null ? void 0 : I.addressMode) ?? "incremental",
      weightLayout: ((B = i.gemm) == null ? void 0 : B.weightLayout) ?? "k-major",
      rowsPerThread: ((M = i.gemm) == null ? void 0 : M.rowsPerThread) ?? 8,
      workgroupSize: Object.freeze([s[0], s[1]])
    }), !["fixed", "output-aligned"].includes(this.gemm.tilePolicy))
      throw new Error(`Unsupported GEMM tile policy: ${this.gemm.tilePolicy}`);
    if (!["per-load", "source-first"].includes(this.gemm.decoderLoad))
      throw new Error(`Unsupported GEMM decoder load: ${this.gemm.decoderLoad}`);
    if (!["spatial", "channels"].includes(this.gemm.poolLayout))
      throw new Error(`Unsupported GEMM pool layout: ${this.gemm.poolLayout}`);
    if (!["linear", "padded", "padded-input", "padded-weights"].includes(this.gemm.sharedLayout))
      throw new Error(`Unsupported GEMM shared layout: ${this.gemm.sharedLayout}`);
    if (!["k-major", "row-major"].includes(this.gemm.accumulationOrder))
      throw new Error(`Unsupported GEMM accumulation order: ${this.gemm.accumulationOrder}`);
    if (!["direct", "shared-input", "shared-input-weights", "shared-auto"].includes(this.gemm.finalLayer))
      throw new Error(`Unsupported GEMM final layer: ${this.gemm.finalLayer}`);
    if (!["native", "packed-weights", "packed-all"].includes(this.gemm.loadMode))
      throw new Error(`Unsupported GEMM load mode: ${this.gemm.loadMode}`);
    if (!["analytic", "incremental", "base-offset"].includes(this.gemm.addressMode))
      throw new Error(`Unsupported GEMM address mode: ${this.gemm.addressMode}`);
    if (!["output-major", "k-major"].includes(this.gemm.weightLayout))
      throw new Error(`Unsupported GEMM weight layout: ${this.gemm.weightLayout}`);
    const o = he(this.gemm), a = (Ue(this.gemm).input + Ue(this.gemm).weights) * 4 * (this.precision === "fp16" ? 2 : 4);
    if (![2, 4, 8].includes(o.rowsPerThread) || ![4, 8, 16].includes(o.workgroupX) || ![4, 8].includes(o.workgroupY) || s.length !== 2 || o.workgroupX > e.limits.maxComputeWorkgroupSizeX || o.workgroupY > e.limits.maxComputeWorkgroupSizeY || o.workgroupX * o.workgroupY > e.limits.maxComputeInvocationsPerWorkgroup || a > e.limits.maxComputeWorkgroupStorageSize)
      throw new Error("Unsupported GEMM tile configuration for this OIDNGPUDevice");
    this.subgroupsAvailable = e.features.has(
      "subgroups"
    );
    const u = e.limits;
    this._quadConvEnabled = r && this.kernelSetting === "auto" && !i.gemm && this.precision === "fp16" && this.subgroupsAvailable && t.spec.family === "oidn-unet-small" && u.maxComputeWorkgroupSizeX >= me / 2 && u.maxComputeWorkgroupSizeY >= de / 2 && u.maxComputeInvocationsPerWorkgroup >= me * de / 4 * Li && u.maxComputeWorkgroupStorageSize >= ai(_t, de);
    const c = i.subgroupMatrix ?? {}, p = this.kernelSetting === "subgroup-matrix" ? fr(e, c.accumulation) : void 0;
    this.subgroupMatrixOutputFragments = p ? ro(p, c) : 0, this.subgroupMatrixSubPixel = c.subPixel ?? !0, this._subgroupMatrixFixedFragments = c.outputFragments !== void 0;
    const l = (S) => p !== void 0 && so(
      p,
      this.subgroupMatrixOutputFragments,
      this.subgroupMatrixSubPixel,
      S
    ) <= e.limits.maxComputeWorkgroupStorageSize;
    if (p && c.outputFragments === void 0 && !l(!1) && (this.subgroupMatrixOutputFragments = 1), this.subgroupMatrixDoubleBuffer = (c.doubleBuffer ?? !1) && l(!0), p && je * p.subgroupSize <= e.limits.maxComputeInvocationsPerWorkgroup && je * p.subgroupSize <= e.limits.maxComputeWorkgroupSizeX && l(this.subgroupMatrixDoubleBuffer) && (this.subgroupMatrix = p), this.maxSpatialInputBlocks = this.precision === "fp16" && e.limits.maxComputeInvocationsPerWorkgroup >= ee * ee && e.limits.maxComputeWorkgroupSizeX >= ee && e.limits.maxComputeWorkgroupSizeY >= ee ? Math.floor(
      e.limits.maxComputeWorkgroupStorageSize / (we * we * 4 * 2)
    ) : 0, t.inputChannels % 3 !== 0 || t.inputChannels < 3 || t.inputChannels > 9)
      throw new Error(
        `Native OIDN expects 3, 6, or 9 input channels, got ${t.inputChannels}`
      );
    this.model = {
      spec: t.spec,
      inputChannels: t.inputChannels,
      outputChannels: t.outputChannels,
      channelsByValue: new Map(t.channelsByValue),
      convChannels: new Map(t.convChannels)
    };
    const d = bt(this.model, { fuseConvPool: !1 });
    if (this._quadConvEnabled)
      for (const S of d.nodes) {
        if (S.op !== "conv2d" || S.activation !== "relu" || S.id === this.model.spec.output) continue;
        const { inputChannels: P, outputChannels: C } = this.model.convChannels.get(S.id);
        if (C !== Pt * 4 || u.maxComputeWorkgroupStorageSize < ai(V(P), de / 2)) continue;
        ((S.id === "enc_conv1" || S.id === "enc_conv2" || S.id === "enc_conv3" || S.id === "enc_conv4") && P === 32 || S.id === "dec_conv1b" && (P === 32 || P === 64) || S.id === "dec_conv2b" && P === 64) && this._quadConvLayers.add(S.id);
      }
    for (const S of d.nodes) {
      if (S.op === "fusedUpsampleConcatConv2d") {
        const P = this.subPixelDecoder(S);
        P && this.subPixelDecoders.set(S.conv.id, P);
      }
      if (S.op !== "conv2d" && S.op !== "maxPool2d" && S.op !== "fusedUpsampleConcatConv2d")
        throw new Error(
          `Native OIDN descriptor ${t.spec.id} leaves unsupported ${S.op} node ${S.id} after graph optimization`
        );
    }
  }
  /** The convolution runs on the browser-only quad kernel. */
  isQuadLayer(e) {
    return this._quadConvLayers.has(e);
  }
  /**
   * The kernel of a node. A layout selects arena bindings or row-strip
   * addressing; kernels without row support throw for a row layout.
   */
  pipelineSpec(e, t, i = this.subgroupMatrixOutputFragments, r) {
    const s = this._kernelSpec(e, t, i, r);
    if (r != null && r.rows && !s.rowTile) throw new Error(`Unsupported layered kernel ${s.key}`);
    return r ? { ...s, key: cr(r) + s.key } : s;
  }
  _kernelSpec(e, t, i, r) {
    const s = (r == null ? void 0 : r.rows) !== void 0;
    if (e.op === "conv2d") {
      const o = t ? "fp32" : this.precision, a = V(
        this.model.convChannels.get(e.id).inputChannels
      ), u = V(
        this.model.convChannels.get(e.id).outputChannels
      ), c = this._gemmForOutput(u), p = this.selectConvKernel(a, t, e.id), l = c.finalLayer === "shared-input-weights" || c.finalLayer === "shared-auto" && pn(this.precision, a, !0) <= this._device.limits.maxComputeWorkgroupStorageSize;
      return p !== "subgroup-matrix" && t && this.model.convChannels.get(e.id).outputChannels === 3 && (this.kernelSetting === "auto" || this.kernelSetting === "implicit-gemm" || this.kernelSetting === "subgroup-matrix") && c.finalLayer !== "direct" && this._device.limits.maxComputeWorkgroupSizeX >= 8 && this._device.limits.maxComputeWorkgroupSizeY >= 8 && this._device.limits.maxComputeInvocationsPerWorkgroup >= 64 && pn(this.precision, a, l) <= this._device.limits.maxComputeWorkgroupStorageSize ? {
        key: `conv-final-rgb/${this.precision}/${e.activation}/in${a}/weights-${l ? "shared" : "storage"}`,
        kernel: "direct",
        code: Rs(this.precision, e.activation, a, l, r),
        rowTile: s ? { kind: "rgb", width: 8, height: 8 } : void 0
      } : this._quadConvLayers.has(e.id) ? this._quadPipelineSpec(a, !1, r) : p === "subgroup-matrix" ? this._subgroupMatrixSpec(
        `conv/${e.activation}/in${a}/out${u}`,
        o,
        e.activation,
        a,
        u,
        i,
        void 0,
        !1,
        r
      ) : {
        key: `conv-${p}/${this.precision}/${o}/${e.activation}/in${a}/out${u}` + (p === "implicit-gemm" ? `/address-${c.addressMode}/weights-${c.weightLayout}-v1/tile-${c.workgroupSize.join("x")}-r${c.rowsPerThread}/loads-${c.loadMode}/shared-${c.sharedLayout}/acc-${c.accumulationOrder}/unroll-${Number(c.unrollRows)}` : ""),
        kernel: p,
        code: p === "implicit-gemm" ? Vs(
          this.precision,
          o,
          e.activation,
          a,
          u,
          c,
          r
        ) : p === "spatial" ? Gs(
          this.precision,
          o,
          e.activation,
          a,
          u,
          r
        ) : p === "subgroup" ? Ys(
          this.precision,
          o,
          e.activation,
          a,
          u,
          r
        ) : Xs(
          this.precision,
          o,
          e.activation,
          a,
          u,
          r
        ),
        rowTile: s && p === "implicit-gemm" ? { kind: "gemm", width: he(c).tileM, height: 1 } : void 0
      };
    }
    if (e.op === "maxPool2d") {
      const o = V(
        this.model.channelsByValue.get(e.id)
      ), a = this._coalescedPool();
      return {
        key: `max-pool/${this.precision}/out${o}/${a ? "channels" : "spatial"}`,
        kernel: "direct",
        code: Hs(this.precision, o, a, r),
        rowTile: s ? { kind: "pool", width: 8, height: 8 } : void 0
      };
    }
    if (e.op === "fusedConvReluMaxPool2d") {
      const o = V(
        this.model.convChannels.get(e.conv.id).inputChannels
      ), a = V(
        this.model.convChannels.get(e.conv.id).outputChannels
      );
      return this._quadConvLayers.has(e.conv.id) ? this._quadPipelineSpec(o, !0, r) : this._matrixPool() ? this._subgroupMatrixSpec(
        `conv-pool/${e.conv.activation}/in${o}/out${a}`,
        this.precision,
        e.conv.activation,
        o,
        a,
        i,
        void 0,
        !0,
        r
      ) : {
        key: `conv-pool/${this.precision}/${e.conv.activation}/in${o}/out${a}`,
        kernel: "direct",
        code: Fs(
          this.precision,
          e.conv.activation,
          o,
          a,
          r
        )
      };
    }
    if (e.op === "fusedUpsampleConcatConv2d") {
      if (e.inputs.length !== 2)
        throw new Error(`Native fused decoder ${e.id} requires two inputs`);
      const o = e.inputs.map(
        (_) => V(this.model.channelsByValue.get(_.value))
      ), a = e.inputs.findIndex((_) => _.upsample);
      if (a !== 0 && a !== 1)
        throw new Error(`Native fused decoder ${e.id} has no upsample input`);
      const u = o[0] + o[1], c = t ? "fp32" : this.precision, p = this.selectConvKernel(u, t), l = p === "subgroup" ? "direct" : p, d = V(
        this.model.convChannels.get(e.conv.id).outputChannels
      );
      if (this._quadConvEnabled && e.id === "dec_conv1a" && e.conv.activation === "relu" && a === 0 && o[0] === 8 && o[1] <= 3 && d === Pt && this.subPixelDecoder(e))
        return {
          key: `decoder-spatial-quad/in${o.join("+")}`,
          kernel: "spatial",
          quad: !0,
          code: eo(o[1], o[0], r),
          rowTile: s ? { kind: "quad-decoder", width: me, height: de } : void 0
        };
      if (l === "subgroup-matrix" && this.subPixelDecoder(e)) {
        const _ = this.subgroupMatrix;
        return {
          key: `subgroup-matrix-subpixel/${this.precision}/${c}/${_.dialect}/${_.componentType}-${_.resultType}-${_.size}-sg${_.subgroupSize}/n${i}${this.subgroupMatrixDoubleBuffer ? "-db" : ""}/${e.conv.activation}/${o.join("+")}/out${d}/up${a}`,
          kernel: "subgroup-matrix",
          code: ao(
            this.precision,
            c,
            e.conv.activation,
            d,
            _,
            i,
            o,
            a,
            this.subgroupMatrixDoubleBuffer,
            r
          )
        };
      }
      if (l === "subgroup-matrix")
        return this._subgroupMatrixSpec(
          `decoder/${e.conv.activation}/${o.join("+")}/out${d}/up${a}`,
          c,
          e.conv.activation,
          u,
          d,
          i,
          { sourceBlocks: o, upsampledSource: a },
          !1,
          r
        );
      const h = this._gemmForOutput(d), f = l === "implicit-gemm" && this.subPixelDecoder(e) !== void 0;
      return {
        key: `decoder-${l}${f ? "-subpixel" : ""}/${this.precision}/${c}/${e.conv.activation}/${o.join("+")}/out${d}/up${a}` + (l === "implicit-gemm" ? `/address-${h.addressMode}/weights-${h.weightLayout}-v1/tile-${h.workgroupSize.join("x")}-r${h.rowsPerThread}/loads-${h.loadMode}/shared-${h.sharedLayout}/acc-${h.accumulationOrder}/unroll-${Number(h.unrollRows)}/decoder-${h.decoderLoad}` : ""),
        kernel: l,
        code: l === "implicit-gemm" ? (f ? Ks : qs)(
          this.precision,
          c,
          e.conv.activation,
          o,
          a,
          d,
          h,
          r
        ) : l === "spatial" ? Zs(
          this.precision,
          c,
          e.conv.activation,
          o,
          a,
          d,
          r
        ) : Qs(
          this.precision,
          c,
          e.conv.activation,
          o,
          a,
          d,
          r
        ),
        rowTile: s && f ? { kind: "subpixel", width: he(h).tileM, height: 1 } : void 0
      };
    }
    throw new Error(
      `Native OIDN does not implement unfused ${e.op} node ${e.id}`
    );
  }
  /** The decoder's sources when it runs with the sub-pixel decomposition. */
  subPixelDecoder(e) {
    if (e.id === this.model.spec.output || e.inputs.length !== 2)
      return;
    const t = this.selectConvKernel(
      V(this.model.convChannels.get(e.conv.id).inputChannels),
      !1
    );
    if (!(t === "subgroup-matrix" && this.subgroupMatrixSubPixel) && !(t === "implicit-gemm" && this.gemm.decoderSubPixel && this.gemm.weightLayout === "k-major"))
      return;
    const i = e.inputs[0].upsample ? 0 : e.inputs[1].upsample ? 1 : -1;
    if (i !== -1)
      return {
        sourceBlocks: e.inputs.map(
          (r) => V(this.model.channelsByValue.get(r.value))
        ),
        upsampledSource: i
      };
  }
  _subgroupMatrixSpec(e, t, i, r, s, o, a, u = !1, c) {
    const p = this.subgroupMatrix;
    return {
      key: `subgroup-matrix/${this.precision}/${t}/${p.dialect}/${p.componentType}-${p.resultType}-${p.size}-sg${p.subgroupSize}/n${o}${this.subgroupMatrixDoubleBuffer ? "-db" : ""}/${e}`,
      kernel: "subgroup-matrix",
      code: oo(
        this.precision,
        t,
        i,
        r,
        s,
        p,
        o,
        this.subgroupMatrixDoubleBuffer,
        a,
        u,
        c
      )
    };
  }
  /**
   * Output fragments per workgroup for a subgroup-matrix layer: the default
   * unless that leaves fewer than SUBGROUP_MATRIX_MIN_WORKGROUPS workgroups,
   * where one fragment keeps more of the GPU busy (low-resolution layers).
   * Never more fragments than the output channels fill (the final RGB layer).
   */
  fragmentsFor(e) {
    const t = Math.min(
      this.subgroupMatrixOutputFragments,
      Math.ceil(V(e.channels) * 4 / this.subgroupMatrix.size)
    );
    return this._subgroupMatrixFixedFragments || t === 1 ? t : Math.ceil(e.width / tt) * Math.ceil(e.height / it) * Math.ceil(V(e.channels) * 4 / (t * this.subgroupMatrix.size)) < no ? 1 : t;
  }
  // Wider output tiles reuse each input load across twice as many channels.
  // Require full output blocks and keep the validated base tile as fallback.
  _gemmForOutput(e) {
    if (this.gemm.tilePolicy !== "output-aligned" || this.gemm.workgroupSize[0] !== 8 || e <= 0 || e % 16 !== 0)
      return this.gemm;
    const t = this._gemmByOutputBlocks.get(e);
    if (t) return t;
    const i = Object.freeze({
      ...this.gemm,
      workgroupSize: Object.freeze([16, this.gemm.workgroupSize[1]])
    }), r = he(i), s = Ue(i), o = this._device.limits, u = r.workgroupX <= o.maxComputeWorkgroupSizeX && r.workgroupY <= o.maxComputeWorkgroupSizeY && r.workgroupX * r.workgroupY <= o.maxComputeInvocationsPerWorkgroup && (s.input + s.weights) * 4 * (this.precision === "fp16" ? 2 : 4) <= o.maxComputeWorkgroupStorageSize ? i : this.gemm;
    return this._gemmByOutputBlocks.set(e, u), u;
  }
  // Keep fusion on the Large native 8x8 mixed-precision configuration measured
  // on Metal. Other matrix shapes retain separate pooling.
  _matrixPool() {
    const e = this.subgroupMatrix;
    return this.model.spec.family === "oidn-unet-large" && this.precision === "fp16" && (e == null ? void 0 : e.dialect) === "naga" && e.size === 8 && e.subgroupSize === 32 && e.componentType === "f16" && e.resultType === "f32";
  }
  convPoolOptions() {
    return this._matrixPool() ? { fuseConvPool: !0 } : { fuseConvPool: this._quadConvLayers.size > 0, fuseConvPoolLayers: this._quadConvLayers };
  }
  _quadTileHeight(e) {
    return this._device.limits.maxComputeWorkgroupStorageSize >= ai(e, de) ? de : de / 2;
  }
  _quadPipelineSpec(e, t, i) {
    const r = this._quadTileHeight(e);
    return {
      key: `conv-spatial-quad/in${e}/${t ? "pool" : "relu"}/h${r}`,
      kernel: "spatial",
      quad: !0,
      code: Js(e, t, r, i),
      rowTile: i != null && i.rows ? { kind: t ? "quad-pool" : "quad", width: me, height: r } : void 0
    };
  }
  _coalescedPool() {
    return this.gemm.poolLayout === "channels" && (this.kernelSetting === "auto" || this.kernelSetting === "implicit-gemm" || this.kernelSetting === "subgroup-matrix");
  }
  selectConvKernel(e, t, i) {
    var s;
    const r = this.precision === "fp16" && e <= this.maxSpatialInputBlocks;
    return this.kernelSetting === "direct" ? "direct" : this.kernelSetting === "spatial" ? r ? "spatial" : "direct" : this.kernelSetting === "implicit-gemm" ? t ? "direct" : "implicit-gemm" : this.kernelSetting === "subgroup" ? this.subgroupsAvailable ? "subgroup" : "direct" : this.kernelSetting === "subgroup-matrix" ? t ? ((s = this.subgroupMatrix) == null ? void 0 : s.dialect) === "naga" ? "subgroup-matrix" : "direct" : this.subgroupMatrix ? "subgroup-matrix" : "implicit-gemm" : t ? "direct" : i && this._quadConvLayers.has(i) ? "spatial" : "implicit-gemm";
  }
  dispatchGroups(e, t, i, r, s) {
    const o = V(t.channels);
    if (e.op === "maxPool2d" && this._coalescedPool()) {
      const a = Math.ceil(t.width * o / re), u = this._device.limits.maxComputeWorkgroupsPerDimension;
      return [
        Math.min(a, u),
        Math.ceil(t.height / re),
        Math.ceil(a / u)
      ];
    }
    if (i === "subgroup-matrix") {
      const a = e.op === "fusedConvReluMaxPool2d" ? 2 : 1;
      return [
        Math.ceil(t.width * a / tt),
        Math.ceil(t.height * a / it),
        Math.ceil(o / (s * this.subgroupMatrix.size / 4))
      ];
    }
    if (r) {
      const a = e.op === "fusedConvReluMaxPool2d", u = a ? e.conv.id : e.id, c = V(this.model.convChannels.get(u).inputChannels), p = a ? 2 : 1, l = e.op === "fusedUpsampleConcatConv2d" ? de : this._quadTileHeight(c);
      return [
        Math.ceil(t.width * p / me),
        Math.ceil(t.height * p / l),
        1
      ];
    }
    if (i === "implicit-gemm") {
      const a = he(this._gemmForOutput(o)), u = e.op === "fusedUpsampleConcatConv2d" && this.subPixelDecoder(e) !== void 0, c = u ? Math.ceil(t.width / 2) * Math.ceil(t.height / 2) : t.width * t.height;
      return [Math.ceil(c / a.tileM), Math.ceil(o / a.tileNBlocks), u ? 4 : 1];
    }
    return [Math.ceil(t.width / re), Math.ceil(t.height / re), o];
  }
}
function co(n, e) {
  return n.width * n.height * V(n.channels) * 4 * e;
}
function lo(n) {
  return n.op === "concat" ? n.inputs : n.op === "fusedUpsampleConcatConv2d" ? n.inputs.map((e) => e.value) : [n.input];
}
function po(n, e) {
  const t = n.nodes.some((a) => a.op === "fusedConvReluMaxPool2d"), i = [], r = /* @__PURE__ */ new Map();
  n.nodes.forEach((a, u) => {
    for (const c of lo(a)) r.set(c, u);
  }), r.set(n.spec.output, n.nodes.length);
  const s = (a, u, c, p) => {
    const l = co(u, c), d = i.filter((f) => f.lastUse < p);
    let h = d.filter((f) => f.capacity >= l).sort((f, g) => f.capacity - g.capacity)[0];
    !h && t && (h = d.sort((f, g) => g.capacity - f.capacity)[0]), h || (h = { capacity: 0, lastUse: -2, values: [] }, i.push(h)), h.capacity = Math.max(h.capacity, l), h.lastUse = r.get(a) ?? -1, h.values.push(a);
  }, o = e === "fp16" ? 2 : 4;
  return s(n.spec.input, n.inputShape, o, -1), n.plannedNodes.forEach(({ node: a, outputShape: u }, c) => {
    s(a.id, u, a.id === n.spec.output ? 4 : o, c);
  }), i;
}
function $r(n, e) {
  const t = K(n), i = Array.from(
    { length: e },
    (a, u) => `@group(0) @binding(${u}) var<storage, read> input${u}: array<vec4<f32>>;`
  ).join(`
`), r = Array.from({ length: e }, (a, u) => {
    const c = u * 3;
    return `if (channel < ${c + 3}u) { return input${u}[pixel][channel - ${c}u]; }`;
  }).join(`
  `), s = e, o = e + 1;
  return (
    /* wgsl */
    `${Pe(n)}
struct Params {
  width: u32,
  height: u32,
  outputBlocks: u32,
  inputChannels: u32,
}
${i}
@group(0) @binding(${s}) var<storage, read_write> outputData: array<${t}>;
@group(0) @binding(${o}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${r}
  return 0.0;
}

@compute @workgroup_size(${re}, ${re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.outputBlocks) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let firstChannel = gid.z * 4u;
  let value = vec4<f32>(
    readChannel(pixel, firstChannel),
    readChannel(pixel, firstChannel + 1u),
    readChannel(pixel, firstChannel + 2u),
    readChannel(pixel, firstChannel + 3u)
  );
  outputData[pixel * params.outputBlocks + gid.z] = ${fe("value", n)};
}
`
  );
}
let gt;
function wr(n) {
  const e = n & 32768 ? -1 : 1, t = n >>> 10 & 31, i = n & 1023;
  return t === 0 ? e * i * 2 ** -24 : t === 31 ? i === 0 ? e * (1 / 0) : NaN : e * (1 + i / 1024) * 2 ** (t - 15);
}
const hn = new DataView(new ArrayBuffer(4));
function vr(n) {
  hn.setFloat32(0, n);
  const e = hn.getUint32(0), t = e >>> 16 & 32768, i = e >>> 23 & 255, r = e & 8388607;
  if (i === 255)
    return t | 31744 | (r ? 512 : 0);
  const s = i - 127 + 15;
  if (s >= 31) return t | 31744;
  if (s <= 0) {
    if (s < -10) return t;
    const u = r | 8388608, c = 14 - s, p = u >>> c, l = u & (1 << c) - 1, d = 1 << c - 1, h = l > d || l === d && p & 1 ? p + 1 : p;
    return t | h;
  }
  const o = s << 10 | r >>> 13, a = r & 8191;
  return t | (a > 4096 || a === 4096 && o & 1 ? o + 1 : o);
}
function ho() {
  if (!gt) {
    gt = new Float32Array(65536);
    for (let n = 0; n < gt.length; n++)
      gt[n] = wr(n);
  }
  return gt;
}
function Nt(n) {
  if (n.desc.dataType === "Float32")
    return new Float32Array(
      n.data.buffer,
      n.data.byteOffset,
      n.data.byteLength / 4
    );
  const e = new Uint16Array(
    n.data.buffer,
    n.data.byteOffset,
    n.data.byteLength / 2
  ), t = new Float32Array(e.length);
  if (e.length < 4096)
    for (let i = 0; i < e.length; i++)
      t[i] = wr(e[i]);
  else {
    const i = ho();
    for (let r = 0; r < e.length; r++)
      t[r] = i[e[r]];
  }
  return t;
}
function St(n, e, t, i) {
  const r = Oi(t.byteLength, 4), s = n.createBuffer({
    label: e,
    size: r,
    usage: i,
    mappedAtCreation: !0
  });
  return new Uint8Array(s.getMappedRange()).set(t), s.unmap(), s;
}
function fn(n, e, t) {
  const i = new Uint32Array(Oi(t.length, 4));
  return i.set(t), St(
    n,
    e,
    new Uint8Array(i.buffer, i.byteOffset, i.byteLength),
    ue.UNIFORM
  );
}
function fo(n, e, t, i, r) {
  const s = V(t.inputChannels), o = V(t.outputChannels), a = o * t.kernelHeight * t.kernelWidth * s * 4 * 4, u = i === "fp16" && t.weight.desc.dataType === "Float16", c = i === "fp16" ? new Uint16Array(a) : void 0, p = c ? void 0 : new Float32Array(a), l = u ? new Uint16Array(
    t.weight.data.buffer,
    t.weight.data.byteOffset,
    t.weight.data.byteLength / 2
  ) : void 0, d = l ? void 0 : Nt(t.weight);
  for (let g = 0; g < o; g++)
    for (let _ = 0; _ < t.kernelHeight; _++)
      for (let v = 0; v < t.kernelWidth; v++)
        for (let y = 0; y < s; y++)
          for (let x = 0; x < 4; x++) {
            const w = g * 4 + x;
            for (let b = 0; b < 4; b++) {
              const $ = y * 4 + b, I = (r === "k-major" ? (((_ * t.kernelWidth + v) * s + y) * o + g) * 16 : (((g * t.kernelHeight + _) * t.kernelWidth + v) * s + y) * 16) + b * 4 + x;
              if (w < t.outputChannels && $ < t.inputChannels) {
                const B = ((w * t.inputChannels + $) * t.kernelHeight + _) * t.kernelWidth + v;
                c ? c[I] = l ? l[B] : vr(d[B]) : p[I] = d[B];
              }
            }
          }
  const h = new Float32Array(o * 4);
  h.set(Nt(t.bias));
  const f = St(
    n,
    `oidn/${e}/weights/${i}/${r}`,
    c ? new Uint8Array(c.buffer) : new Uint8Array(p.buffer),
    ue.STORAGE
  );
  try {
    return {
      weights: f,
      weightLayout: r,
      bias: St(
        n,
        `oidn/${e}/bias`,
        new Uint8Array(h.buffer),
        ue.STORAGE
      )
    };
  } catch (g) {
    throw f.destroy(), g;
  }
}
function go(n, e, t, i, r, s) {
  const o = V(t.outputChannels), a = r[s], u = r[1 - s], c = s === 0 ? 0 : r[0] * 4, p = s === 0 ? r[0] * 4 : 0, l = Je * a * o * 16, d = new Float32Array(l + 9 * u * o * 16), h = Nt(t.weight), f = (y, x, w, b) => y < t.outputChannels && x < t.inputChannels ? h[((y * t.inputChannels + x) * 3 + w) * 3 + b] : 0;
  for (let y = 0; y < o * 4; y++) {
    const x = y >> 2, w = y & 3;
    for (let b = 0; b < a * 4; b++)
      for (let $ = 0; $ < 4; $++)
        for (let k = 0; k < 4; k++) {
          let I = 0;
          for (const M of dn[$ >> 1][k >> 1])
            for (const S of dn[$ & 1][k & 1])
              I += f(y, c + b, M, S);
          const B = (($ * 4 + k) * a + (b >> 2)) * o + x;
          d[B * 16 + (b & 3) * 4 + w] = I;
        }
    for (let b = 0; b < u * 4; b++)
      for (let $ = 0; $ < 9; $++) {
        const k = ($ * u + (b >> 2)) * o + x;
        d[l + k * 16 + (b & 3) * 4 + w] = f(y, p + b, $ / 3 | 0, $ % 3);
      }
  }
  let g;
  if (i === "fp16") {
    const y = new Uint16Array(d.length);
    for (let x = 0; x < d.length; x++) y[x] = vr(d[x]);
    g = new Uint8Array(y.buffer);
  } else
    g = new Uint8Array(d.buffer);
  const _ = new Float32Array(o * 4);
  _.set(Nt(t.bias));
  const v = St(n, `oidn/${e}/weights/${i}/subpixel`, g, ue.STORAGE);
  try {
    return {
      weights: v,
      weightLayout: "k-major",
      bias: St(n, `oidn/${e}/bias`, new Uint8Array(_.buffer), ue.STORAGE)
    };
  } catch (y) {
    throw v.destroy(), y;
  }
}
const gn = /* @__PURE__ */ new WeakMap();
function mo(n) {
  let e = gn.get(n);
  return e || (e = /* @__PURE__ */ new Map(), gn.set(n, e)), e;
}
class _o {
  constructor(e, t, i = {}, r = !1) {
    m(this, "usedKernels", /* @__PURE__ */ new Set());
    m(this, "precision");
    m(this, "kernelSetting");
    m(this, "gemm");
    m(this, "maxSpatialInputBlocks");
    m(this, "subgroupsAvailable");
    /** Selected configuration when the `subgroup-matrix` kernel can run. */
    m(this, "subgroupMatrix");
    m(this, "subgroupMatrixOutputFragments");
    m(this, "subgroupMatrixSubPixel");
    m(this, "subgroupMatrixDoubleBuffer");
    m(this, "_model");
    /** Kernel choice for each node. */
    m(this, "_kernels");
    m(this, "_packedConvs", /* @__PURE__ */ new Map());
    m(this, "_pipelineCache");
    m(this, "_executionCache", /* @__PURE__ */ new Map());
    m(this, "_retiredExecutions", /* @__PURE__ */ new Set());
    m(this, "_clock", 0);
    m(this, "_shapeCacheSize");
    m(this, "_profileNextExecution", !1);
    m(this, "_profileOperations", 0);
    m(this, "_resources", new lr());
    m(this, "_disposed", !1);
    this._device = e, this._pipelineCache = mo(e);
    const s = new uo(e, t, i, r);
    this._kernels = s, this.precision = s.precision, this.kernelSetting = s.kernelSetting, this.gemm = s.gemm, this.maxSpatialInputBlocks = s.maxSpatialInputBlocks, this.subgroupsAvailable = s.subgroupsAvailable, this.subgroupMatrix = s.subgroupMatrix, this.subgroupMatrixOutputFragments = s.subgroupMatrixOutputFragments, this.subgroupMatrixSubPixel = s.subgroupMatrixSubPixel, this.subgroupMatrixDoubleBuffer = s.subgroupMatrixDoubleBuffer, this._model = s.model, this._shapeCacheSize = Math.max(1, i.shapeCacheSize ?? 2);
    try {
      for (const [o, a] of t.convTensors) {
        const u = this._kernels.selectConvKernel(
          V(a.inputChannels),
          o === t.spec.output,
          o
        ), c = u === "implicit-gemm" ? this.gemm.weightLayout : u === "subgroup-matrix" ? "k-major" : "output-major", p = s.subPixelDecoders.get(o), l = p ? go(
          e,
          o,
          a,
          this.precision,
          p.sourceBlocks,
          p.upsampledSource
        ) : fo(
          e,
          o,
          a,
          this.precision,
          c
        );
        this._resources.track("gpu-buffer", l.weights), this._resources.track("gpu-buffer", l.bias), this._packedConvs.set(o, l);
      }
    } catch (o) {
      for (const a of this._packedConvs.values())
        this._releaseBuffer(a.weights), this._releaseBuffer(a.bias);
      throw this._packedConvs.clear(), o;
    }
  }
  /** Immutable packed weights and biases, for native resource sharing. */
  get weightBuffers() {
    return [...this._packedConvs.values()].flatMap((e) => [e.weights, e.bias]);
  }
  _pipeline(e, t) {
    let i = this._pipelineCache.get(e);
    return i || (i = this._device.createComputePipeline({
      label: `oidn/${e}`,
      layout: "auto",
      compute: {
        module: this._device.createShaderModule({
          label: `oidn/${e}`,
          code: t
        }),
        entryPoint: "main"
      }
    }), this._pipelineCache.set(e, i)), i;
  }
  /**
   * The kernel of a node. A layout selects arena bindings or row-strip
   * addressing; kernels without row support throw for a row layout.
   */
  _nodePipelineSpec(e, t, i, r) {
    return this._kernels.pipelineSpec(e, t, i, r);
  }
  _convPoolOptions() {
    return this._kernels.convPoolOptions();
  }
  _nodePipeline(e, t) {
    const { key: i, code: r } = this._nodePipelineSpec(e, t);
    return this._pipeline(i, r);
  }
  _planActivationSlots(e) {
    return po(e, this.precision);
  }
  _createExecution(e, t) {
    const i = Rt(this._model, e, t, this._convPoolOptions()), r = /* @__PURE__ */ new Map(), s = [], o = this._planActivationSlots(i), a = [], u = (c) => (a.push(c), this._resources.track("gpu-buffer", c));
    try {
      o.forEach((w, b) => {
        const $ = u(this._device.createBuffer({
          label: `oidn/activation/${e}x${t}/${b}`,
          size: Oi(w.capacity, 4),
          usage: ue.STORAGE | ue.COPY_SRC | ue.COPY_DST
        }));
        s.push({ buffer: $, capacity: w.capacity });
        for (const k of w.values) r.set(k, $);
      });
      const c = this._model.inputChannels / 3, p = `pack/${this.precision}/${c}`, l = this._pipeline(
        p,
        $r(this.precision, c)
      ), d = [], h = [], f = [], g = [], _ = [], v = [], y = [];
      i.plannedNodes.forEach(({ node: w, outputShape: b }, $) => {
        const k = w.id === i.spec.output, I = this.subgroupMatrix ? this._kernels.fragmentsFor(b) : 0, B = this._nodePipelineSpec(w, k, I);
        B.kernel && this.usedKernels.add(B.kernel);
        const M = this._pipeline(B.key, B.code);
        d.push(M), h.push(B.kernel ?? "direct"), f.push(B.quad ?? !1), g.push(B.kernel === "subgroup-matrix" ? I : 0), _.push(this._nodeDispatchGroups(
          w,
          b,
          h[$],
          f[$],
          g[$]
        ));
        const S = r.get(w.id);
        let P, C, E;
        if (w.op === "conv2d") {
          const T = i.valueShapes.get(w.input);
          E = w.id, C = [
            T.width,
            T.height,
            b.width,
            b.height,
            V(T.channels),
            V(b.channels)
          ];
          const A = this._packedConvs.get(E);
          P = [
            { binding: 0, resource: { buffer: r.get(w.input) } },
            { binding: 1, resource: { buffer: A.weights } },
            { binding: 2, resource: { buffer: A.bias } },
            { binding: 3, resource: { buffer: S } }
          ];
        } else if (w.op === "maxPool2d") {
          const T = i.valueShapes.get(w.input);
          C = [
            T.width,
            T.height,
            b.width,
            b.height,
            V(b.channels)
          ], P = [
            { binding: 0, resource: { buffer: r.get(w.input) } },
            { binding: 1, resource: { buffer: S } }
          ];
        } else if (w.op === "fusedConvReluMaxPool2d") {
          const T = i.valueShapes.get(w.input);
          E = w.conv.id, C = [
            T.width,
            T.height,
            b.width,
            b.height,
            V(T.channels),
            V(b.channels)
          ];
          const A = this._packedConvs.get(E);
          P = [
            { binding: 0, resource: { buffer: r.get(w.input) } },
            { binding: 1, resource: { buffer: A.weights } },
            { binding: 2, resource: { buffer: A.bias } },
            { binding: 3, resource: { buffer: S } }
          ];
        } else if (w.op === "fusedUpsampleConcatConv2d") {
          E = w.conv.id;
          const T = i.valueShapes.get(w.inputs[0].value), A = i.valueShapes.get(w.inputs[1].value);
          C = [
            b.width,
            b.height,
            V(b.channels),
            V(this._model.convChannels.get(E).inputChannels),
            T.width,
            T.height,
            A.width,
            A.height
          ];
          const ne = this._packedConvs.get(E);
          P = [
            {
              binding: 0,
              resource: { buffer: r.get(w.inputs[0].value) }
            },
            {
              binding: 1,
              resource: { buffer: r.get(w.inputs[1].value) }
            },
            { binding: 2, resource: { buffer: ne.weights } },
            { binding: 3, resource: { buffer: ne.bias } },
            { binding: 4, resource: { buffer: S } }
          ];
        } else
          throw new Error(`Unexpected native node ${w.op}`);
        const Y = u(
          fn(
            this._device,
            `oidn/${w.id}/params/${e}x${t}`,
            C
          )
        );
        y.push(Y), P.push({ binding: P.length, resource: { buffer: Y } }), v.push(
          this._device.createBindGroup({
            label: `oidn/${w.id}/bindings`,
            layout: M.getBindGroupLayout(0),
            entries: P
          })
        );
      });
      const x = u(
        fn(
          this._device,
          `oidn/input/params/${e}x${t}`,
          [
            e,
            t,
            V(this._model.inputChannels),
            this._model.inputChannels
          ]
        )
      );
      return y.push(x), {
        plan: i,
        valueBuffers: r,
        slots: s,
        nodeBindings: v,
        nodePipelines: d,
        nodeKernels: h,
        nodeQuads: f,
        nodeFragments: g,
        nodeDispatches: _,
        inputPipeline: l,
        inputUniform: x,
        ownedBuffers: y,
        lastUsed: ++this._clock
      };
    } catch (c) {
      for (const p of a) this._releaseBuffer(p);
      throw c;
    }
  }
  _execution(e, t) {
    if (this._disposed) throw new Error("Native OIDN executor is disposed");
    const i = `${e}x${t}`;
    let r = this._executionCache.get(i);
    if (!r && (r = this._createExecution(e, t), this._executionCache.set(i, r), this._executionCache.size > this._shapeCacheSize)) {
      const s = [...this._executionCache.entries()].filter(([o]) => o !== i).sort((o, a) => o[1].lastUsed - a[1].lastUsed)[0];
      s && (this._executionCache.delete(s[0]), this._retireExecution(s[1]));
    }
    return r.lastUsed = ++this._clock, r;
  }
  /**
   * Releases an evicted plan. The synchronous core destroys it at once; the
   * browser executor waits for the queue first.
   */
  _retireExecution(e) {
    this._destroyExecution(e);
  }
  /** Allocates shape-dependent execution resources before interactive use. */
  prewarm(e) {
    for (const t of e)
      this._execution(t.width, t.height);
  }
  /** Captures per-pass GPU timestamps for the next execute call when supported. */
  profileNextExecution() {
    return this._device.features.has("timestamp-query") ? (this._profileNextExecution = !0, !0) : !1;
  }
  /** Shape-owned packed input; external preprocessing must write all lanes. */
  packedInputBuffer(e, t) {
    const i = this._execution(e, t);
    return i.valueBuffers.get(i.plan.spec.input);
  }
  /** Executes after a preprocessing pass has filled packedInputBuffer. */
  executePacked(e, t) {
    return this._execute([], e, t, !0);
  }
  execute(e, t, i) {
    return this._execute(e, t, i, !1);
  }
  _nodeDispatchGroups(e, t, i, r, s) {
    return this._kernels.dispatchGroups(e, t, i, r, s);
  }
  _execute(e, t, i, r, s, o) {
    const a = this._model.inputChannels / 3;
    if (!r && e.length !== a)
      throw new Error(
        `Native OIDN expected ${a} input buffers, got ${e.length}`
      );
    const u = this._execution(t, i), c = u.valueBuffers.get(u.plan.spec.output), p = [
      ...r ? [] : ["input-pack"],
      ...u.plan.nodes.map(
        (x) => x.op === "fusedConvReluMaxPool2d" && this._kernels.isQuadLayer(x.conv.id) ? `${x.conv.id}+${x.id}` : x.id
      )
    ], l = this._profileNextExecution && this._device.features.has("timestamp-query");
    this._profileNextExecution = !1;
    const d = p.length * 2, h = l ? this._resources.track(
      "gpu-query-set",
      this._device.createQuerySet({ type: "timestamp", count: d })
    ) : void 0, f = d * 8;
    let g, _;
    try {
      g = l ? this._resources.track(
        "gpu-buffer",
        this._device.createBuffer({
          label: `oidn/profile/resolve/${t}x${i}`,
          size: f,
          usage: ue.QUERY_RESOLVE | ue.COPY_SRC
        })
      ) : void 0, _ = l ? this._resources.track(
        "gpu-buffer",
        this._device.createBuffer({
          label: `oidn/profile/readback/${t}x${i}`,
          size: f,
          usage: ue.COPY_DST | ue.MAP_READ
        })
      ) : void 0;
    } catch (x) {
      throw this._releaseBuffer(_), this._releaseBuffer(g), this._releaseQuerySet(h), x;
    }
    const v = (x, w) => ({
      label: x,
      ...h ? {
        timestampWrites: {
          querySet: h,
          beginningOfPassWriteIndex: w * 2,
          endOfPassWriteIndex: w * 2 + 1
        }
      } : {}
    });
    let y = c;
    try {
      const x = s ?? this._device.createCommandEncoder({
        label: `oidn/native/${t}x${i}`
      });
      if (!r) {
        const w = e.map(
          (k, I) => ({ binding: I, resource: { buffer: k } })
        );
        w.push({
          binding: a,
          resource: { buffer: u.valueBuffers.get(u.plan.spec.input) }
        }), w.push({
          binding: a + 1,
          resource: { buffer: u.inputUniform }
        });
        const b = this._device.createBindGroup({
          label: "oidn/input/bindings",
          layout: u.inputPipeline.getBindGroupLayout(0),
          entries: w
        }), $ = x.beginComputePass(
          v("oidn/input-pack", 0)
        );
        $.setPipeline(u.inputPipeline), $.setBindGroup(0, b), $.dispatchWorkgroups(
          Math.ceil(t / re),
          Math.ceil(i / re),
          V(this._model.inputChannels)
        ), $.end();
      }
      u.plan.plannedNodes.forEach(({ node: w }, b) => {
        const $ = x.beginComputePass(
          v(`oidn/${w.id}`, b + (r ? 0 : 1))
        );
        $.setPipeline(u.nodePipelines[b]), $.setBindGroup(0, u.nodeBindings[b]);
        const k = u.nodeDispatches[b];
        $.dispatchWorkgroups(k[0], k[1], k[2]), $.end();
      }), h && (x.resolveQuerySet(
        h,
        0,
        d,
        g,
        0
      ), x.copyBufferToBuffer(
        g,
        0,
        _,
        0,
        f
      )), o && (y = o(c)), this._device.queue.submit([x.finish()]);
    } catch (x) {
      throw this._releaseBuffer(_), this._releaseBuffer(g), this._releaseQuerySet(h), x;
    }
    return h && (this._profileOperations++, this._readProfile(h, g, _, p)), y;
  }
  /**
   * Receives the timestamp queries of a profiled execution. The synchronous
   * core cannot read them back, so it releases them.
   */
  _readProfile(e, t, i, r) {
    this._releaseQuerySet(e), this._releaseBuffer(t), this._releaseBuffer(i), this._profileOperations--;
  }
  _releaseBuffer(e) {
    this._resources.release("gpu-buffer", e, () => e.destroy());
  }
  _releaseQuerySet(e) {
    this._resources.release(
      "gpu-query-set",
      e,
      () => e.destroy()
    );
  }
  _destroyExecution(e) {
    e.slots.forEach((t) => this._releaseBuffer(t.buffer)), e.ownedBuffers.forEach((t) => this._releaseBuffer(t));
  }
  getResourceInfo() {
    return this._resources.snapshot(
      this._retiredExecutions.size + this._profileOperations
    );
  }
  dispose() {
    if (!this._disposed) {
      this._disposed = !0;
      for (const e of this._packedConvs.values())
        this._releaseBuffer(e.weights), this._releaseBuffer(e.bias);
      this._packedConvs.clear();
      for (const e of this._executionCache.values())
        this._destroyExecution(e);
      this._executionCache.clear();
      for (const e of this._retiredExecutions)
        this._destroyExecution(e);
      this._retiredExecutions.clear();
    }
  }
}
function $o(n, e) {
  return _r(n, e);
}
function wo(n, e) {
  return fr(n, e);
}
const mn = /* @__PURE__ */ new WeakMap();
let yr = class extends _o {
  constructor(t, i, r) {
    super(t, i, r, !0);
    m(this, "_lastExecutionProfile");
    m(this, "_tileKernels");
    m(this, "_layered");
    m(this, "_layeredMiss");
    m(this, "_tileWorkspaceVersion", 0);
    /** The latest CPU run; an aborted run can leave its readback map in flight. */
    m(this, "_cpuRun");
  }
  /** @internal Increases when a tile shape allocates its execution buffers. */
  get tileWorkspaceVersion() {
    return this._tileWorkspaceVersion;
  }
  _execution(t, i) {
    const r = this._executionCache.has(`${t}x${i}`), s = super._execution(t, i);
    return r || this._tileWorkspaceVersion++, s;
  }
  // Inputs and outputs are buffers of the browser device, so they are GPUBuffers.
  execute(t, i, r) {
    return super.execute(t, i, r);
  }
  /** Appends the network and output conversion, then submits the whole tile. */
  executeTile(t, i, r, s, o) {
    return this._execute(
      i ?? [],
      r,
      s,
      i === void 0,
      t,
      (a) => o(a)
    );
  }
  get _asyncDevice() {
    return this._device;
  }
  get _pipelinePromises() {
    let t = mn.get(this._device);
    return t || (t = /* @__PURE__ */ new Map(), mn.set(this._device, t)), t;
  }
  getLastExecutionProfile() {
    return this._lastExecutionProfile;
  }
  _pipelineAsync(t, i) {
    const r = this._pipelineCache.get(t);
    if (r) return Promise.resolve(r);
    const s = this._pipelinePromises.get(t);
    if (s) return s;
    const o = this._asyncDevice.createComputePipelineAsync({
      label: `oidn/${t}`,
      layout: "auto",
      compute: {
        module: this._device.createShaderModule({
          label: `oidn/${t}`,
          code: i
        }),
        entryPoint: "main"
      }
    }).then((a) => (this._pipelineCache.set(t, a), this._pipelinePromises.delete(t), a), (a) => {
      throw this._pipelinePromises.delete(t), a;
    });
    return this._pipelinePromises.set(t, o), o;
  }
  _retireExecution(t) {
    this._retiredExecutions.add(t), this._asyncDevice.queue.onSubmittedWorkDone().catch(() => {
    }).then(() => {
      this._retiredExecutions.delete(t), this._destroyExecution(t);
    });
  }
  /** @internal Calculates the workspace and dispatches without GPU allocations. */
  tileFootprint(t, i) {
    const r = this._tileKernels;
    if (!r) return;
    const s = Rt(this._model, t, i, this._convPoolOptions()), o = this._planActivationSlots(s);
    let a = 16 + 32 * s.plannedNodes.length, u = 0, c = 0;
    for (const { capacity: p } of o)
      a += p, u = Math.max(u, p);
    for (const { node: p, outputShape: l } of s.plannedNodes) {
      const d = r.get(p.id);
      if (!d) return;
      const { kernel: h, quad: f } = d, g = h === "subgroup-matrix" ? this._kernels.fragmentsFor(l) : 0, [_, v, y] = this._nodeDispatchGroups(p, l, h, f, g);
      c = Math.max(c, _, v, y);
    }
    return { bytes: a, largestStorageBuffer: u, maxWorkgroups: c };
  }
  /** @internal Returns the resident strip workspace for the requested image. */
  currentLayered(t, i) {
    const r = this._layered;
    return (r == null ? void 0 : r.width) === t && r.height === i ? r : void 0;
  }
  _tileWorkspaceBytes(t) {
    var r;
    let i = 0;
    for (const s of [...this._executionCache.values(), ...this._retiredExecutions]) {
      for (const o of s.slots) i += o.buffer.size;
      for (const o of s.ownedBuffers) i += o.size;
    }
    for (const { width: s, height: o } of t)
      this._executionCache.has(`${s}x${o}`) || (i += ((r = this.tileFootprint(s, o)) == null ? void 0 : r.bytes) ?? 1 / 0);
    return i;
  }
  /** @internal Compiles a strip layout and stages its buffers when both paths fit. */
  prepareLayered(t, i, r, s, o, a, u, c) {
    const p = this._device, { limits: l } = p, d = this._layeredMiss;
    if ((d == null ? void 0 : d.width) === t && d.height === i && d.band === c) return;
    const h = this.weightBuffers.reduce((_, v) => _ + v.size, 0), f = Math.max(80, t * i * 16), g = f > Math.min(l.maxStorageBufferBindingSize, l.maxBufferSize) ? [] : this._layeredWindows(t, i, h + f);
    if (!g.length) {
      this._layeredMiss = { width: t, height: i, band: c };
      return;
    }
    return this._compileLayered(g, t, i, h, r, s, o, a, u, c);
  }
  /**
   * Column counts, fewest first, whose window can hold its saved features
   * within the strip budget. More slices recompute their seams.
   */
  _layeredWindows(t, i, r) {
    const { limits: s } = this._device, o = tr(this._model.spec.receptiveField), a = [];
    let u = 1 / 0;
    for (let c = 1; c <= xs; c++) {
      const p = hs(t, c, o);
      if (p.inputWidth >= u) continue;
      u = p.inputWidth;
      const l = Rt(
        this._model,
        p.inputWidth,
        Math.ceil(i / 16) * 16,
        this._convPoolOptions()
      ), d = Ss(l, s.minStorageBufferOffsetAlignment);
      if (d === void 0) break;
      d <= s.maxBufferSize && d + r + sn <= oi && a.push({ image: l, windows: p.windows, overlap: p.overlap });
    }
    return a;
  }
  async _compileLayered(t, i, r, s, o, a, u, c, p, l) {
    var b;
    const d = this._device, { limits: h } = d, f = Ze.uniformStride(h), g = [], _ = this._model.spec.family === "oidn-unet-large", v = _ && i * r >= 1920 * 1080, y = _ && i === 1920 && r === 1080 ? rn.slice(1) : rn, x = l === void 0 ? [
      y.filter(($) => $ >= on),
      y.filter(($) => $ < on)
    ] : [[l]];
    let w = 0;
    for (const $ of x) for (const [k, { image: I, windows: B, overlap: M }] of t.entries()) {
      if (k < w) continue;
      const S = g.length;
      for (const P of $) {
        if (!u() || this._disposed) return;
        const C = Bs(I, i, r, P, h.minStorageBufferOffsetAlignment, B, M);
        if (!C) return;
        const E = bs(C, v), Y = s + E.arenaBytes + E.outputBytes + Math.max(sn, f * E.jobs.length);
        if (Y > oi || E.arenaBytes > h.maxBufferSize || E.largestBinding > Math.min(h.maxStorageBufferBindingSize, h.maxBufferSize) || f * E.jobs.length > h.maxBufferSize) continue;
        const T = Ze.describe(E, i, r, o, a, (U, G) => {
          const xe = this._nodePipelineSpec(U, U.id === I.spec.output), Se = U.op === "fusedConvReluMaxPool2d" || U.op === "fusedUpsampleConcatConv2d" ? U.conv.id : U.id, le = this._packedConvs.get(Se);
          return {
            spec: xe,
            dispatch: this._nodeDispatchGroups(U, G, xe.kernel ?? "direct", xe.quad ?? !1, 0),
            weights: le == null ? void 0 : le.weights,
            bias: le == null ? void 0 : le.bias
          };
        }, (U, G) => this._nodePipelineSpec(U, U.id === I.spec.output, void 0, G));
        if (T.some(({ groups: U }) => U.some((G) => G > h.maxComputeWorkgroupsPerDimension))) continue;
        const A = new Map(T.flatMap(({ pipeline: U, alpha: G }) => G ? [U, G] : [U]).map((U) => [U.key, U])), ne = new Map(await Promise.all([...A.values()].map(
          async ({ key: U, code: G }) => [U, await this._pipelineAsync(U, G)]
        )));
        if (!u() || this._disposed) return;
        const se = { plan: E, width: i, height: r, jobs: T, pipelines: ne }, ye = ((b = this._layered) == null ? void 0 : b.bytes) ?? 0;
        if (!g.length && Y + ye + this._tileWorkspaceBytes(c) + p() <= oi) {
          const U = await this._allocateLayered(se);
          if (!u() || this._disposed) {
            U == null || U.dispose();
            return;
          }
          if (U) return { workspace: U, bands: [se] };
        }
        g.push(se);
      }
      if (g.length > S) {
        w = k;
        break;
      }
    }
    if (g.length) return { bands: g };
    this._layeredMiss = { width: i, height: r, band: l };
  }
  async _allocateLayered({ plan: t, width: i, height: r, jobs: s, pipelines: o }) {
    const a = this._device;
    a.pushErrorScope("validation"), a.pushErrorScope("out-of-memory");
    let u, c, p;
    try {
      u = this._resources.track("gpu-buffer", a.createBuffer({
        label: "oidn/rows/output",
        size: t.outputBytes,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
      })), c = new Ze(a, this._resources, t, i, r, u, s, o);
    } catch (h) {
      p = h;
    }
    const [l, d] = await Promise.all([a.popErrorScope(), a.popErrorScope()]);
    if (c && !l && !d) return c;
    if (c ? c.dispose() : this._releaseBuffer(u), !l && (p || d)) throw p ?? d;
  }
  /** @internal Transfers a prepared workspace to the strip path at a frame boundary. */
  async activateLayered(t, i, r) {
    let s = t.workspace;
    try {
      if (await this._asyncDevice.queue.onSubmittedWorkDone(), !i() || this._disposed) return;
      if (this._destroyLayered(), this._retainTileShapes([]), r(), !s) {
        for (const o of t.bands)
          if (s = await this._allocateLayered(o), s || !i() || this._disposed) break;
      }
      return !i() || this._disposed ? void 0 : (this._layered = s, s = void 0, this._layered);
    } finally {
      s == null || s.dispose();
    }
  }
  /** @internal Retires the other path's workspace before allocating tiles. */
  retireLayered() {
    if (this._layered) return this._asyncDevice.queue.onSubmittedWorkDone().then(() => this._destroyLayered());
  }
  _destroyLayered() {
    var t;
    (t = this._layered) == null || t.dispose(), this._layered = void 0;
  }
  dispose() {
    this._destroyLayered(), super.dispose();
  }
  /** @internal Prepares an expanded layout before any of its tiles are submitted. */
  prepareLargerTileShapes(t, i) {
    if (!(this._retiredExecutions.size === 0 && this._executionCache.size === t.length && t.every(({ width: r, height: s }) => this._executionCache.has(`${r}x${s}`))))
      return this._allocateTileShapes(t, i);
  }
  async _allocateTileShapes(t, i) {
    const r = this._device;
    if (await r.queue.onSubmittedWorkDone(), !i()) return !1;
    this._retainTileShapes(t);
    try {
      r.pushErrorScope("validation"), r.pushErrorScope("out-of-memory");
      let s;
      try {
        this.prewarm(t);
      } catch (u) {
        s = u;
      }
      const [o, a] = await Promise.all([
        r.popErrorScope(),
        r.popErrorScope()
      ]);
      if (o)
        return this._retainTileShapes([]), !1;
      if (s || a) throw s ?? a;
      return !0;
    } catch (s) {
      throw this._retainTileShapes([]), s;
    }
  }
  /** The caller drains the queue before replacing the resident tile shapes. */
  _retainTileShapes(t) {
    const i = new Set(t.map(({ width: r, height: s }) => `${r}x${s}`));
    for (const [r, s] of this._executionCache)
      i.has(r) || (this._executionCache.delete(r), this._destroyExecution(s));
  }
  /** Compiles all shape-independent kernels before the model reports ready. */
  async prepare() {
    if (this._disposed) throw new Error("Native OIDN executor is disposed");
    const t = bt(this._model, this.subgroupMatrix ? { fuseConvPool: !1 } : this._convPoolOptions()), i = this._model.inputChannels / 3, r = t.nodes.map((u) => this._nodePipelineSpec(u, u.id === t.spec.output)), s = [
      {
        key: `pack/${this.precision}/${i}`,
        code: $r(this.precision, i)
      },
      ...r
    ];
    await Promise.all(
      s.map(({ key: u, code: c }) => this._pipelineAsync(u, c))
    );
    const o = this.subgroupMatrix ? bt(this._model, this._convPoolOptions()) : t, a = o === t ? r : o.nodes.map((u) => this._nodePipelineSpec(u, u.id === o.spec.output));
    this._tileKernels = new Map(o.nodes.map(({ id: u }, c) => {
      const { kernel: p, quad: l } = a[c];
      return [u, { kernel: p ?? "direct", quad: l ?? !1 }];
    }));
  }
  _readProfile(t, i, r, s) {
    this._lastExecutionProfile = (async () => {
      try {
        await r.mapAsync(ln.READ);
        const o = new Uint32Array(r.getMappedRange()), a = (c) => o[c * 2 + 1] * 4294967296 + o[c * 2], u = s.map((c, p) => ({
          id: c,
          durationMs: (a(p * 2 + 1) - a(p * 2)) / 1e6
        }));
        return {
          totalMs: u.reduce(
            (c, p) => c + p.durationMs,
            0
          ),
          layers: u
        };
      } finally {
        r.mapState === "mapped" && r.unmap(), this._releaseQuerySet(t), this._releaseBuffer(i), this._releaseBuffer(r), this._profileOperations--;
      }
    })();
  }
  /**
   * Runs one CPU image. Runs are serialized: the shared readback buffer of
   * a shape cannot be copied into or mapped while a previous map is pending.
   * A queued run submits only after that wait, so `control.scoped` wraps
   * the submission itself.
   */
  async executeCPU(t, i, r, s) {
    const o = this._cpuRun;
    let a;
    const u = new Promise((c) => {
      a = c;
    });
    this._cpuRun = u;
    try {
      if (o && await o, s && !s.isActive()) throw new DOMException("The CPU run was cancelled", "AbortError");
      const p = ((s == null ? void 0 : s.scoped) ?? ((l) => l()))(() => this._submitCPU(t, i, r));
      return await this._readCPU(p, i * r);
    } finally {
      this._cpuRun === u && (this._cpuRun = void 0), a();
    }
  }
  /** Uploads, executes and copies one CPU image; returns its readback buffer. */
  _submitCPU(t, i, r) {
    const s = i * r * this._model.inputChannels;
    if (t.length !== s)
      throw new Error(
        `Native OIDN CPU input has ${t.length} values, expected ${s}`
      );
    const o = this._execution(i, r), a = this._model.inputChannels / 3, u = i * r;
    o.cpuInputBuffers || (o.cpuInputBuffers = Array.from({ length: a }, (l, d) => {
      const h = this._device.createBuffer({
        label: `oidn/cpu-input/${i}x${r}/${d}`,
        size: u * 16,
        usage: ue.STORAGE | ue.COPY_DST
      });
      return this._resources.track("gpu-buffer", h), o.ownedBuffers.push(h), h;
    }), o.cpuReadbackBuffer = this._device.createBuffer({
      label: `oidn/cpu-readback/${i}x${r}`,
      size: u * 16,
      usage: ue.COPY_DST | ue.MAP_READ
    }), this._resources.track("gpu-buffer", o.cpuReadbackBuffer), o.ownedBuffers.push(o.cpuReadbackBuffer));
    for (let l = 0; l < a; l++) {
      const d = new Float32Array(u * 4);
      for (let h = 0; h < u; h++) {
        const f = h * this._model.inputChannels + l * 3, g = h * 4;
        d[g] = t[f], d[g + 1] = t[f + 1], d[g + 2] = t[f + 2];
      }
      this._device.queue.writeBuffer(
        o.cpuInputBuffers[l],
        0,
        new Uint8Array(d.buffer, d.byteOffset, d.byteLength)
      );
    }
    const c = super.execute(o.cpuInputBuffers, i, r), p = this._device.createCommandEncoder({
      label: `oidn/cpu-readback/${i}x${r}`
    });
    return p.copyBufferToBuffer(
      c,
      0,
      o.cpuReadbackBuffer,
      0,
      u * 16
    ), this._device.queue.submit([p.finish()]), o.cpuReadbackBuffer;
  }
  async _readCPU(t, i) {
    await t.mapAsync(ln.READ);
    const r = new Float32Array(t.getMappedRange()), s = new Float32Array(i * 3);
    for (let o = 0; o < i; o++)
      s[o * 3] = r[o * 4], s[o * 3 + 1] = r[o * 4 + 1], s[o * 3 + 2] = r[o * 4 + 2];
    return t.unmap(), s;
  }
};
const vo = "This is not an object", yo = "This is not a Float16Array object", _n = "This constructor is not a subclass of Float16Array", xr = "The constructor property value is not an object", xo = "Species constructor didn't return TypedArray object", bo = "Derived constructor created TypedArray object which was too small length", yt = "Attempting to access detached ArrayBuffer", _i = "Cannot convert undefined or null to object", $i = "Cannot mix BigInt and other types, use explicit conversions", $n = "@@iterator property is not callable", wn = "Reduce of empty array with no initial value", ko = "The comparison function must be either a function or undefined", ui = "Offset is out of bounds";
function Q(n) {
  return (e, ...t) => pe(n, e, t);
}
function ct(n, e) {
  return Q(
    nt(
      n,
      e
    ).get
  );
}
const {
  apply: pe,
  construct: $t,
  defineProperty: vn,
  get: ci,
  getOwnPropertyDescriptor: nt,
  getPrototypeOf: It,
  has: wi,
  ownKeys: br,
  set: yn,
  setPrototypeOf: kr
} = Reflect, Po = Proxy, {
  EPSILON: So,
  MAX_SAFE_INTEGER: xn,
  isFinite: Pr,
  isNaN: rt
} = Number, {
  iterator: Ce,
  species: Bo,
  toStringTag: Wi,
  for: To
} = Symbol, st = Object, {
  create: Zt,
  defineProperty: Mt,
  freeze: Io,
  is: bn
} = st, vi = st.prototype, Mo = (
  /** @type {any} */
  vi.__lookupGetter__ ? Q(
    /** @type {any} */
    vi.__lookupGetter__
  ) : (n, e) => {
    if (n == null)
      throw Z(
        _i
      );
    let t = st(n);
    do {
      const i = nt(t, e);
      if (i !== void 0)
        return Ee(i, "get") ? i.get : void 0;
    } while ((t = It(t)) !== null);
  }
), Ee = (
  /** @type {any} */
  st.hasOwn || Q(vi.hasOwnProperty)
), Sr = Array, Br = Sr.isArray, Jt = Sr.prototype, Co = Q(Jt.join), Ao = Q(Jt.push), Eo = Q(
  Jt.toLocaleString
), Di = Jt[Ce], Oo = Q(Di), {
  abs: Uo,
  trunc: Tr
} = Math, ei = ArrayBuffer, zo = ei.isView, Ir = ei.prototype, Lo = Q(Ir.slice), Wo = ct(Ir, "byteLength"), yi = typeof SharedArrayBuffer < "u" ? SharedArrayBuffer : null, Do = yi && ct(yi.prototype, "byteLength"), Ri = It(Uint8Array), Ro = Ri.from, ae = Ri.prototype, No = ae[Ce], Xo = Q(ae.keys), Yo = Q(
  ae.values
), Go = Q(
  ae.entries
), Fo = Q(ae.set), kn = Q(
  ae.reverse
), Ho = Q(ae.fill), jo = Q(
  ae.copyWithin
), Pn = Q(ae.sort), mt = Q(ae.slice), Vo = Q(
  ae.subarray
), oe = ct(
  ae,
  "buffer"
), Xe = ct(
  ae,
  "byteOffset"
), N = ct(
  ae,
  "length"
), Mr = ct(
  ae,
  Wi
), qo = Uint8Array, ge = Uint16Array, Sn = (...n) => pe(Ro, ge, n), Ni = Uint32Array, Ko = Float32Array, Ve = It([][Ce]()), ti = Q(Ve.next), Qo = Q(function* () {
}().next), Zo = It(Ve), Z = TypeError, li = RangeError, Cr = WeakSet, Ar = Cr.prototype, Jo = Q(Ar.add), ea = Q(Ar.has), ii = WeakMap, Xi = ii.prototype, Xt = Q(Xi.get), ta = Q(Xi.has), Yi = Q(Xi.set), Er = new ii(), ia = Zt(null, {
  next: {
    value: function() {
      const e = Xt(Er, this);
      return ti(e);
    }
  },
  [Ce]: {
    value: function() {
      return this;
    }
  }
});
function Et(n) {
  if (n[Ce] === Di && Ve.next === ti)
    return n;
  const e = Zt(ia);
  return Yi(Er, e, Oo(n)), e;
}
const Or = new ii(), Ur = Zt(Zo, {
  next: {
    value: function() {
      const e = Xt(Or, this);
      return Qo(e);
    },
    writable: !0,
    configurable: !0
  }
});
for (const n of br(Ve))
  n !== "next" && Mt(Ur, n, nt(Ve, n));
function Bn(n) {
  const e = Zt(Ur);
  return Yi(Or, e, n), e;
}
function Yt(n) {
  return n !== null && typeof n == "object" || typeof n == "function";
}
function Tn(n) {
  return n !== null && typeof n == "object";
}
function Gt(n) {
  return Mr(n) !== void 0;
}
function xi(n) {
  const e = Mr(n);
  return e === "BigInt64Array" || e === "BigUint64Array";
}
function na(n) {
  try {
    return Br(n) ? !1 : (Wo(
      /** @type {any} */
      n
    ), !0);
  } catch {
    return !1;
  }
}
function zr(n) {
  if (yi === null)
    return !1;
  try {
    return Do(
      /** @type {any} */
      n
    ), !0;
  } catch {
    return !1;
  }
}
function ra(n) {
  return na(n) || zr(n);
}
function In(n) {
  return Br(n) ? n[Ce] === Di && Ve.next === ti : !1;
}
function sa(n) {
  return Gt(n) ? n[Ce] === No && Ve.next === ti : !1;
}
function Ot(n) {
  if (typeof n != "string")
    return !1;
  const e = +n;
  return n !== e + "" || !Pr(e) ? !1 : e === Tr(e);
}
const Ft = To("__Float16Array__");
function oa(n) {
  if (!Tn(n))
    return !1;
  const e = It(n);
  if (!Tn(e))
    return !1;
  const t = e.constructor;
  if (t === void 0)
    return !1;
  if (!Yt(t))
    throw Z(xr);
  return wi(t, Ft);
}
const bi = 1 / So;
function aa(n) {
  return n + bi - bi;
}
const Lr = 6103515625e-14, ua = 65504, Wr = 9765625e-10, Mn = Wr * Lr, ca = Wr * bi;
function la(n) {
  const e = +n;
  if (!Pr(e) || e === 0)
    return e;
  const t = e > 0 ? 1 : -1, i = Uo(e);
  if (i < Lr)
    return t * aa(i / Mn) * Mn;
  const r = (1 + ca) * i, s = r - (r - i);
  return s > ua || rt(s) ? t * (1 / 0) : t * s;
}
const Dr = new ei(4), Rr = new Ko(Dr), Nr = new Ni(Dr), be = new ge(512), ke = new qo(512);
for (let n = 0; n < 256; ++n) {
  const e = n - 127;
  e < -24 ? (be[n] = 0, be[n | 256] = 32768, ke[n] = 24, ke[n | 256] = 24) : e < -14 ? (be[n] = 1024 >> -e - 14, be[n | 256] = 1024 >> -e - 14 | 32768, ke[n] = -e - 1, ke[n | 256] = -e - 1) : e <= 15 ? (be[n] = e + 15 << 10, be[n | 256] = e + 15 << 10 | 32768, ke[n] = 13, ke[n | 256] = 13) : e < 128 ? (be[n] = 31744, be[n | 256] = 64512, ke[n] = 24, ke[n | 256] = 24) : (be[n] = 31744, be[n | 256] = 64512, ke[n] = 13, ke[n | 256] = 13);
}
function Ie(n) {
  Rr[0] = la(n);
  const e = Nr[0], t = e >> 23 & 511;
  return be[t] + ((e & 8388607) >> ke[t]);
}
const Gi = new Ni(2048);
for (let n = 1; n < 1024; ++n) {
  let e = n << 13, t = 0;
  for (; !(e & 8388608); )
    e <<= 1, t -= 8388608;
  e &= -8388609, t += 947912704, Gi[n] = e | t;
}
for (let n = 1024; n < 2048; ++n)
  Gi[n] = 939524096 + (n - 1024 << 13);
const lt = new Ni(64);
for (let n = 1; n < 31; ++n)
  lt[n] = n << 23;
lt[31] = 1199570944;
lt[32] = 2147483648;
for (let n = 33; n < 63; ++n)
  lt[n] = 2147483648 + (n - 32 << 23);
lt[63] = 3347054592;
const Xr = new ge(64);
for (let n = 1; n < 64; ++n)
  n !== 32 && (Xr[n] = 1024);
function j(n) {
  const e = n >> 10;
  return Nr[0] = Gi[Xr[e] + (n & 1023)] + lt[e], Rr[0];
}
function Ae(n) {
  const e = +n;
  return rt(e) || e === 0 ? 0 : Tr(e);
}
function pi(n) {
  const e = Ae(n);
  return e < 0 ? 0 : e < xn ? e : xn;
}
function Ut(n, e) {
  if (!Yt(n))
    throw Z(vo);
  const t = n.constructor;
  if (t === void 0)
    return e;
  if (!Yt(t))
    throw Z(xr);
  const i = t[Bo];
  return i ?? e;
}
function xt(n) {
  if (zr(n))
    return !1;
  try {
    return Lo(n, 0, 0), !1;
  } catch {
  }
  return !0;
}
function Cn(n, e) {
  const t = rt(n), i = rt(e);
  if (t && i)
    return 0;
  if (t)
    return 1;
  if (i || n < e)
    return -1;
  if (n > e)
    return 1;
  if (n === 0 && e === 0) {
    const r = bn(n, 0), s = bn(e, 0);
    if (!r && s)
      return -1;
    if (r && !s)
      return 1;
  }
  return 0;
}
const Fi = 2, Ht = new ii();
function Qe(n) {
  return ta(Ht, n) || !zo(n) && oa(n);
}
function R(n) {
  if (!Qe(n))
    throw Z(yo);
}
function zt(n, e) {
  const t = Qe(n), i = Gt(n);
  if (!t && !i)
    throw Z(xo);
  if (typeof e == "number") {
    let r;
    if (t) {
      const s = O(n);
      r = N(s);
    } else
      r = N(n);
    if (r < e)
      throw Z(
        bo
      );
  }
  if (xi(n))
    throw Z($i);
}
function O(n) {
  const e = Xt(Ht, n);
  if (e !== void 0) {
    const r = oe(e);
    if (xt(r))
      throw Z(yt);
    return e;
  }
  const t = (
    /** @type {any} */
    n.buffer
  );
  if (xt(t))
    throw Z(yt);
  const i = $t(q, [
    t,
    /** @type {any} */
    n.byteOffset,
    /** @type {any} */
    n.length
  ], n.constructor);
  return Xt(Ht, i);
}
function An(n) {
  const e = N(n), t = [];
  for (let i = 0; i < e; ++i)
    t[i] = j(n[i]);
  return t;
}
const Yr = new Cr();
for (const n of br(ae)) {
  if (n === Wi)
    continue;
  const e = nt(ae, n);
  Ee(e, "get") && typeof e.get == "function" && Jo(Yr, e.get);
}
const pa = Io(
  /** @type {ProxyHandler<Float16BitsArray>} */
  {
    get(n, e, t) {
      return Ot(e) && Ee(n, e) ? j(ci(n, e)) : ea(Yr, Mo(n, e)) ? ci(n, e) : ci(n, e, t);
    },
    set(n, e, t, i) {
      return Ot(e) && Ee(n, e) ? yn(n, e, Ie(t)) : yn(n, e, t, i);
    },
    getOwnPropertyDescriptor(n, e) {
      if (Ot(e) && Ee(n, e)) {
        const t = nt(n, e);
        return t.value = j(t.value), t;
      }
      return nt(n, e);
    },
    defineProperty(n, e, t) {
      return Ot(e) && Ee(n, e) && Ee(t, "value") && (t.value = Ie(t.value)), vn(n, e, t);
    }
  }
);
class q {
  /** @see https://tc39.es/ecma262/#sec-typedarray */
  constructor(e, t, i) {
    let r;
    if (Qe(e))
      r = $t(ge, [O(e)], new.target);
    else if (Yt(e) && !ra(e)) {
      let o, a;
      if (Gt(e)) {
        o = e, a = N(e);
        const u = oe(e);
        if (xt(u))
          throw Z(yt);
        if (xi(e))
          throw Z($i);
        const c = new ei(
          a * Fi
        );
        r = $t(ge, [c], new.target);
      } else {
        const u = e[Ce];
        if (u != null && typeof u != "function")
          throw Z($n);
        u != null ? In(e) ? (o = e, a = e.length) : (o = [.../** @type {Iterable<unknown>} */
        e], a = o.length) : (o = /** @type {ArrayLike<unknown>} */
        e, a = pi(o.length)), r = $t(ge, [a], new.target);
      }
      for (let u = 0; u < a; ++u)
        r[u] = Ie(o[u]);
    } else
      r = $t(ge, arguments, new.target);
    const s = (
      /** @type {any} */
      new Po(r, pa)
    );
    return Yi(Ht, s, r), s;
  }
  /**
   * limitation: `Object.getOwnPropertyNames(Float16Array)` or `Reflect.ownKeys(Float16Array)` include this key
   * @see https://tc39.es/ecma262/#sec-%typedarray%.from
   */
  static from(e, ...t) {
    const i = this;
    if (!wi(i, Ft))
      throw Z(
        _n
      );
    if (i === q) {
      if (Qe(e) && t.length === 0) {
        const p = O(e), l = new ge(
          oe(p),
          Xe(p),
          N(p)
        );
        return new q(
          oe(mt(l))
        );
      }
      if (t.length === 0)
        return new q(
          oe(
            Sn(e, Ie)
          )
        );
      const u = t[0], c = t[1];
      return new q(
        oe(
          Sn(e, function(p, ...l) {
            return Ie(
              pe(u, this, [p, ...Et(l)])
            );
          }, c)
        )
      );
    }
    let r, s;
    const o = e[Ce];
    if (o != null && typeof o != "function")
      throw Z($n);
    if (o != null)
      In(e) ? (r = e, s = e.length) : sa(e) ? (r = e, s = N(e)) : (r = [...e], s = r.length);
    else {
      if (e == null)
        throw Z(
          _i
        );
      r = st(e), s = pi(r.length);
    }
    const a = new i(s);
    if (t.length === 0)
      for (let u = 0; u < s; ++u)
        a[u] = /** @type {number} */
        r[u];
    else {
      const u = t[0], c = t[1];
      for (let p = 0; p < s; ++p)
        a[p] = pe(u, c, [r[p], p]);
    }
    return a;
  }
  /**
   * limitation: `Object.getOwnPropertyNames(Float16Array)` or `Reflect.ownKeys(Float16Array)` include this key
   * @see https://tc39.es/ecma262/#sec-%typedarray%.of
   */
  static of(...e) {
    const t = this;
    if (!wi(t, Ft))
      throw Z(
        _n
      );
    const i = e.length;
    if (t === q) {
      const s = new q(i), o = O(s);
      for (let a = 0; a < i; ++a)
        o[a] = Ie(e[a]);
      return s;
    }
    const r = new t(i);
    for (let s = 0; s < i; ++s)
      r[s] = e[s];
    return r;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.keys */
  keys() {
    R(this);
    const e = O(this);
    return Xo(e);
  }
  /**
   * limitation: returns a object whose prototype is not `%ArrayIteratorPrototype%`
   * @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.values
   */
  values() {
    R(this);
    const e = O(this);
    return Bn(function* () {
      for (const t of Yo(e))
        yield j(t);
    }());
  }
  /**
   * limitation: returns a object whose prototype is not `%ArrayIteratorPrototype%`
   * @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.entries
   */
  entries() {
    R(this);
    const e = O(this);
    return Bn(function* () {
      for (const [t, i] of Go(e))
        yield (
          /** @type {[number, number]} */
          [t, j(i)]
        );
    }());
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.at */
  at(e) {
    R(this);
    const t = O(this), i = N(t), r = Ae(e), s = r >= 0 ? r : i + r;
    if (!(s < 0 || s >= i))
      return j(t[s]);
  }
  /** @see https://tc39.es/proposal-change-array-by-copy/#sec-%typedarray%.prototype.with */
  with(e, t) {
    R(this);
    const i = O(this), r = N(i), s = Ae(e), o = s >= 0 ? s : r + s, a = +t;
    if (o < 0 || o >= r)
      throw li(ui);
    const u = new ge(
      oe(i),
      Xe(i),
      N(i)
    ), c = new q(
      oe(
        mt(u)
      )
    ), p = O(c);
    return p[o] = Ie(a), c;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.map */
  map(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0], o = Ut(i, q);
    if (o === q) {
      const u = new q(r), c = O(u);
      for (let p = 0; p < r; ++p) {
        const l = j(i[p]);
        c[p] = Ie(
          pe(e, s, [l, p, this])
        );
      }
      return u;
    }
    const a = new o(r);
    zt(a, r);
    for (let u = 0; u < r; ++u) {
      const c = j(i[u]);
      a[u] = pe(e, s, [c, u, this]);
    }
    return (
      /** @type {any} */
      a
    );
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.filter */
  filter(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0], o = [];
    for (let c = 0; c < r; ++c) {
      const p = j(i[c]);
      pe(e, s, [p, c, this]) && Ao(o, p);
    }
    const a = Ut(i, q), u = new a(o);
    return zt(u), /** @type {any} */
    u;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.reduce */
  reduce(e, ...t) {
    R(this);
    const i = O(this), r = N(i);
    if (r === 0 && t.length === 0)
      throw Z(wn);
    let s, o;
    t.length === 0 ? (s = j(i[0]), o = 1) : (s = t[0], o = 0);
    for (let a = o; a < r; ++a)
      s = e(
        s,
        j(i[a]),
        a,
        this
      );
    return s;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.reduceright */
  reduceRight(e, ...t) {
    R(this);
    const i = O(this), r = N(i);
    if (r === 0 && t.length === 0)
      throw Z(wn);
    let s, o;
    t.length === 0 ? (s = j(i[r - 1]), o = r - 2) : (s = t[0], o = r - 1);
    for (let a = o; a >= 0; --a)
      s = e(
        s,
        j(i[a]),
        a,
        this
      );
    return s;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.foreach */
  forEach(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = 0; o < r; ++o)
      pe(e, s, [
        j(i[o]),
        o,
        this
      ]);
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.find */
  find(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = 0; o < r; ++o) {
      const a = j(i[o]);
      if (pe(e, s, [a, o, this]))
        return a;
    }
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.findindex */
  findIndex(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = 0; o < r; ++o) {
      const a = j(i[o]);
      if (pe(e, s, [a, o, this]))
        return o;
    }
    return -1;
  }
  /** @see https://tc39.es/proposal-array-find-from-last/index.html#sec-%typedarray%.prototype.findlast */
  findLast(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = r - 1; o >= 0; --o) {
      const a = j(i[o]);
      if (pe(e, s, [a, o, this]))
        return a;
    }
  }
  /** @see https://tc39.es/proposal-array-find-from-last/index.html#sec-%typedarray%.prototype.findlastindex */
  findLastIndex(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = r - 1; o >= 0; --o) {
      const a = j(i[o]);
      if (pe(e, s, [a, o, this]))
        return o;
    }
    return -1;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.every */
  every(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = 0; o < r; ++o)
      if (!pe(e, s, [
        j(i[o]),
        o,
        this
      ]))
        return !1;
    return !0;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.some */
  some(e, ...t) {
    R(this);
    const i = O(this), r = N(i), s = t[0];
    for (let o = 0; o < r; ++o)
      if (pe(e, s, [
        j(i[o]),
        o,
        this
      ]))
        return !0;
    return !1;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.set */
  set(e, ...t) {
    R(this);
    const i = O(this), r = Ae(t[0]);
    if (r < 0)
      throw li(ui);
    if (e == null)
      throw Z(
        _i
      );
    if (xi(e))
      throw Z(
        $i
      );
    if (Qe(e))
      return Fo(
        O(this),
        O(e),
        r
      );
    if (Gt(e)) {
      const u = oe(e);
      if (xt(u))
        throw Z(yt);
    }
    const s = N(i), o = st(e), a = pi(o.length);
    if (r === 1 / 0 || a + r > s)
      throw li(ui);
    for (let u = 0; u < a; ++u)
      i[u + r] = Ie(o[u]);
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.reverse */
  reverse() {
    R(this);
    const e = O(this);
    return kn(e), this;
  }
  /** @see https://tc39.es/proposal-change-array-by-copy/#sec-%typedarray%.prototype.toReversed */
  toReversed() {
    R(this);
    const e = O(this), t = new ge(
      oe(e),
      Xe(e),
      N(e)
    ), i = new q(
      oe(
        mt(t)
      )
    ), r = O(i);
    return kn(r), i;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.fill */
  fill(e, ...t) {
    R(this);
    const i = O(this);
    return Ho(
      i,
      Ie(e),
      ...Et(t)
    ), this;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.copywithin */
  copyWithin(e, t, ...i) {
    R(this);
    const r = O(this);
    return jo(r, e, t, ...Et(i)), this;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.sort */
  sort(e) {
    R(this);
    const t = O(this), i = e !== void 0 ? e : Cn;
    return Pn(t, (r, s) => i(j(r), j(s))), this;
  }
  /** @see https://tc39.es/proposal-change-array-by-copy/#sec-%typedarray%.prototype.toSorted */
  toSorted(e) {
    R(this);
    const t = O(this);
    if (e !== void 0 && typeof e != "function")
      throw new Z(ko);
    const i = e !== void 0 ? e : Cn, r = new ge(
      oe(t),
      Xe(t),
      N(t)
    ), s = new q(
      oe(
        mt(r)
      )
    ), o = O(s);
    return Pn(o, (a, u) => i(j(a), j(u))), s;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.slice */
  slice(e, t) {
    R(this);
    const i = O(this), r = Ut(i, q);
    if (r === q) {
      const f = new ge(
        oe(i),
        Xe(i),
        N(i)
      );
      return new q(
        oe(
          mt(f, e, t)
        )
      );
    }
    const s = N(i), o = Ae(e), a = t === void 0 ? s : Ae(t);
    let u;
    o === -1 / 0 ? u = 0 : o < 0 ? u = s + o > 0 ? s + o : 0 : u = s < o ? s : o;
    let c;
    a === -1 / 0 ? c = 0 : a < 0 ? c = s + a > 0 ? s + a : 0 : c = s < a ? s : a;
    const p = c - u > 0 ? c - u : 0, l = new r(p);
    if (zt(l, p), p === 0)
      return l;
    const d = oe(i);
    if (xt(d))
      throw Z(yt);
    let h = 0;
    for (; u < c; )
      l[h] = j(i[u]), ++u, ++h;
    return (
      /** @type {any} */
      l
    );
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.subarray */
  subarray(e, t) {
    R(this);
    const i = O(this), r = Ut(i, q), s = new ge(
      oe(i),
      Xe(i),
      N(i)
    ), o = Vo(s, e, t), a = new r(
      oe(o),
      Xe(o),
      N(o)
    );
    return zt(a), /** @type {any} */
    a;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.indexof */
  indexOf(e, ...t) {
    R(this);
    const i = O(this), r = N(i);
    let s = Ae(t[0]);
    if (s === 1 / 0)
      return -1;
    s < 0 && (s += r, s < 0 && (s = 0));
    for (let o = s; o < r; ++o)
      if (Ee(i, o) && j(i[o]) === e)
        return o;
    return -1;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.lastindexof */
  lastIndexOf(e, ...t) {
    R(this);
    const i = O(this), r = N(i);
    let s = t.length >= 1 ? Ae(t[0]) : r - 1;
    if (s === -1 / 0)
      return -1;
    s >= 0 ? s = s < r - 1 ? s : r - 1 : s += r;
    for (let o = s; o >= 0; --o)
      if (Ee(i, o) && j(i[o]) === e)
        return o;
    return -1;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.includes */
  includes(e, ...t) {
    R(this);
    const i = O(this), r = N(i);
    let s = Ae(t[0]);
    if (s === 1 / 0)
      return !1;
    s < 0 && (s += r, s < 0 && (s = 0));
    const o = rt(e);
    for (let a = s; a < r; ++a) {
      const u = j(i[a]);
      if (o && rt(u) || u === e)
        return !0;
    }
    return !1;
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.join */
  join(e) {
    R(this);
    const t = O(this), i = An(t);
    return Co(i, e);
  }
  /** @see https://tc39.es/ecma262/#sec-%typedarray%.prototype.tolocalestring */
  toLocaleString(...e) {
    R(this);
    const t = O(this), i = An(t);
    return Eo(i, ...Et(e));
  }
  /** @see https://tc39.es/ecma262/#sec-get-%typedarray%.prototype-@@tostringtag */
  get [Wi]() {
    if (Qe(this))
      return (
        /** @type {any} */
        "Float16Array"
      );
  }
}
Mt(q, "BYTES_PER_ELEMENT", {
  value: Fi
});
Mt(q, Ft, {});
kr(q, Ri);
const jt = q.prototype;
Mt(jt, "BYTES_PER_ELEMENT", {
  value: Fi
});
Mt(jt, Ce, {
  value: jt.values,
  writable: !0,
  configurable: !0
});
kr(jt, ae);
const En = /* @__PURE__ */ new WeakMap();
function da(n, e) {
  let t = En.get(n);
  t || (t = /* @__PURE__ */ new Map(), En.set(n, t));
  let i = t.get(e);
  if (!i) {
    const r = n.createShaderModule({
      label: `oidn/webnn/input-pack/${e}`,
      code: ga(e)
    }), s = n.createShaderModule({
      label: "oidn/webnn/output-unpack",
      code: ma()
    });
    i = {
      input: n.createComputePipeline({
        label: `oidn/webnn/input-pack/${e}`,
        layout: "auto",
        compute: { module: r, entryPoint: "main" }
      }),
      output: n.createComputePipeline({
        label: "oidn/webnn/output-unpack",
        layout: "auto",
        compute: { module: s, entryPoint: "main" }
      })
    }, t.set(e, i);
  }
  return i;
}
const Re = 8;
function Gr(n, e) {
  return Math.ceil(n / e) * e;
}
function ha(n, e, t, i) {
  const r = n.createBuffer({
    label: e,
    size: Gr(t.byteLength, 4),
    usage: i,
    mappedAtCreation: !0
  });
  return new Uint8Array(r.getMappedRange()).set(
    new Uint8Array(t.buffer, t.byteOffset, t.byteLength)
  ), r.unmap(), r;
}
function On(n, e, t) {
  const i = new Uint32Array(Gr(t.length, 4));
  return i.set(t), ha(n, e, i, GPUBufferUsage.UNIFORM);
}
function di(n, e, t, i) {
  var r, s, o, a;
  return !!((a = (o = (s = (r = n == null ? void 0 : n[e]) == null ? void 0 : r[t]) == null ? void 0 : s.dataTypes) == null ? void 0 : o.includes) != null && a.call(o, i));
}
function fa(n, e) {
  if (e === "fp16" && n.desc.dataType === "Float16")
    return new Uint8Array(
      n.data.buffer,
      n.data.byteOffset,
      n.data.byteLength
    );
  if (e === "fp32" && n.desc.dataType === "Float32")
    return new Uint8Array(
      n.data.buffer,
      n.data.byteOffset,
      n.data.byteLength
    );
  const t = n.desc.dataType === "Float32" ? new Float32Array(
    n.data.buffer,
    n.data.byteOffset,
    n.data.byteLength / 4
  ) : new q(
    n.data.buffer,
    n.data.byteOffset,
    n.data.byteLength / 2
  ), i = e === "fp16" ? new q(t) : new Float32Array(t);
  return new Uint8Array(
    i.buffer,
    i.byteOffset,
    i.byteLength
  );
}
function ga(n) {
  const e = Array.from(
    { length: n },
    (i, r) => `@group(0) @binding(${r}) var<storage, read> input${r}: array<vec4<f32>>;`
  ).join(`
`), t = Array.from({ length: n }, (i, r) => {
    const s = r * 3;
    return `if (channel < ${s + 3}u) {
      return input${r}[pixel][channel - ${s}u];
    }`;
  }).join(`
  `);
  return (
    /* wgsl */
    `enable f16;
struct Params { width: u32, height: u32, channels: u32, padding: u32 }
${e}
@group(0) @binding(${n}) var<storage, read_write> outputData: array<f16>;
@group(0) @binding(${n + 1}) var<uniform> params: Params;

fn readChannel(pixel: u32, channel: u32) -> f32 {
  ${t}
  return 0.0;
}

@compute @workgroup_size(${Re}, ${Re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height || gid.z >= params.channels) {
    return;
  }
  let pixel = gid.y * params.width + gid.x;
  let outputIndex = (gid.z * params.height + gid.y) * params.width + gid.x;
  outputData[outputIndex] = f16(readChannel(pixel, gid.z));
}
`
  );
}
function ma() {
  return (
    /* wgsl */
    `enable f16;
struct Params { width: u32, height: u32, padding0: u32, padding1: u32 }
@group(0) @binding(0) var<storage, read> inputData: array<f16>;
@group(0) @binding(1) var<storage, read_write> outputData: array<vec4<f32>>;
@group(0) @binding(2) var<uniform> params: Params;

@compute @workgroup_size(${Re}, ${Re}, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= params.width || gid.y >= params.height) { return; }
  let pixel = gid.y * params.width + gid.x;
  let plane = params.width * params.height;
  outputData[pixel] = vec4<f32>(
    f32(inputData[pixel]),
    f32(inputData[plane + pixel]),
    f32(inputData[plane * 2u + pixel]),
    0.0
  );
}
`
  );
}
function _a(n, e) {
  if (e === "fp32")
    throw new Error(
      "OIDN WebNN GPU interop currently requires FP16 exportable tensors"
    );
  if (!n.features.has("shader-f16"))
    throw new Error("OIDN WebNN requires shader-f16 on the shared GPUDevice");
  return "fp16";
}
function $a(n, e, t) {
  return t === "relu" ? n.relu(e) : e;
}
let Fr = class {
  constructor(e, t, i = {}) {
    m(this, "precision");
    m(this, "support");
    m(this, "_context");
    m(this, "_builderConstructor");
    m(this, "_shapeCache", /* @__PURE__ */ new Map());
    m(this, "_shapePromises", /* @__PURE__ */ new Map());
    m(this, "_retiredExecutions", /* @__PURE__ */ new Set());
    m(this, "_pendingCreationCount", 0);
    m(this, "_shapeCacheSize");
    m(this, "_clock", 0);
    m(this, "_inputPipeline");
    m(this, "_outputPipeline");
    m(this, "_resources", new lr());
    m(this, "_disposed", !1);
    this._device = e, this._model = t, this.precision = _a(
      e,
      i.precision ?? "auto"
    ), this._shapeCacheSize = Math.max(1, i.shapeCacheSize ?? 2), this.support = {
      available: !1,
      fp16Conv: !1,
      gpuInterop: !1
    };
    const r = da(
      e,
      t.inputChannels / 3
    );
    this._inputPipeline = r.input, this._outputPipeline = r.output;
  }
  async prepare() {
    var i, r, s;
    if (this._disposed) throw new Error("OIDN WebNN executor is disposed");
    const e = (i = globalThis.navigator) == null ? void 0 : i.ml, t = globalThis.MLGraphBuilder;
    if (!(e != null && e.createContext) || typeof t != "function")
      throw this.support.reason = "WebNN is not exposed by this browser", new Error(this.support.reason);
    this._builderConstructor = t;
    try {
      try {
        this._context = await e.createContext({
          deviceType: "gpu",
          powerPreference: "high-performance"
        });
      } catch {
        this._context = await e.createContext({ deviceType: "gpu" });
      }
      if (this._resources.track("ml-context", this._context), this._disposed) throw new Error("OIDN WebNN executor is disposed");
      if (typeof this._context.createExportableTensor != "function" || typeof this._context.exportToGPU != "function")
        throw this.support.reason = "WebNN WebGPU tensor interop is unavailable", new Error(this.support.reason);
      const o = ((s = (r = this._context).opSupportLimits) == null ? void 0 : s.call(r)) ?? {};
      if (this.support.fp16Conv = di(o, "conv2d", "input", "float16") && di(o, "conv2d", "filter", "float16") && di(o, "conv2d", "output", "float16"), !this.support.fp16Conv)
        throw this.support.reason = "WebNN does not support FP16 conv2d", new Error(this.support.reason);
      let a, u;
      try {
        a = this._resources.track(
          "ml-tensor",
          await this._context.createExportableTensor(
            { dataType: "float16", shape: [4] },
            this._device
          )
        ), u = this._resources.track(
          "gpu-buffer",
          await this._context.exportToGPU(a)
        ), this.support.gpuInterop = !0;
      } catch (c) {
        throw this.support.reason = `WebNN FP16 WebGPU interop failed: ${String(c)}`, new Error(this.support.reason);
      } finally {
        this._releaseBuffer(u), this._releaseTensor(a);
      }
      this.support.available = !0;
    } catch (o) {
      throw this._releaseContext(), o;
    }
  }
  _constant(e, t) {
    return e.constant(
      {
        dataType: "float16",
        shape: [...t.desc.dims]
      },
      fa(t, this.precision)
    );
  }
  async _createExecution(e, t) {
    if (this._disposed) throw new Error("OIDN WebNN executor is disposed");
    const i = new this._builderConstructor(this._context), r = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
    r.set(
      this._model.spec.input,
      i.input("input", {
        dataType: "float16",
        shape: [1, this._model.inputChannels, t, e]
      })
    ), s.set(this._model.spec.input, [this._model.inputChannels, t, e]);
    for (const d of this._model.spec.nodes) {
      let h, f;
      if (d.op === "conv2d") {
        const g = s.get(d.input), _ = this._model.convTensors.get(d.id), v = i.conv2d(
          r.get(d.input),
          this._constant(i, _.weight),
          {
            bias: this._constant(i, _.bias),
            padding: [1, 1, 1, 1],
            inputLayout: "nchw",
            filterLayout: "oihw"
          }
        );
        h = $a(i, v, d.activation), f = [_.outputChannels, g[1], g[2]];
      } else if (d.op === "maxPool2d") {
        const g = s.get(d.input);
        h = i.maxPool2d(r.get(d.input), {
          windowDimensions: [2, 2],
          strides: [2, 2],
          padding: [0, g[1] % 2, 0, g[2] % 2],
          layout: "nchw"
        }), f = [
          g[0],
          Math.ceil(g[1] / 2),
          Math.ceil(g[2] / 2)
        ];
      } else if (d.op === "upsample2d") {
        const g = s.get(d.input);
        h = i.resample2d(r.get(d.input), {
          mode: "nearest-neighbor",
          axes: [2, 3],
          scales: [2, 2]
        }), f = [g[0], g[1] * 2, g[2] * 2];
      } else {
        const g = d.inputs.map((_) => s.get(_));
        if (g.some(
          (_) => _[1] !== g[0][1] || _[2] !== g[0][2]
        ))
          throw new Error(
            `WebNN concat ${d.id} has mismatched spatial shapes`
          );
        h = i.concat(
          d.inputs.map((_) => r.get(_)),
          1
        ), f = [
          g.reduce((_, v) => _ + v[0], 0),
          g[0][1],
          g[0][2]
        ];
      }
      r.set(d.id, h), s.set(d.id, f);
    }
    let o, a, u, c, p, l;
    try {
      return o = this._resources.track(
        "ml-graph",
        await i.build({
          output: r.get(this._model.spec.output)
        })
      ), a = this._resources.track(
        "ml-tensor",
        await this._context.createExportableTensor(
          {
            dataType: "float16",
            shape: [1, this._model.inputChannels, t, e],
            writable: !0
          },
          this._device
        )
      ), u = this._resources.track(
        "ml-tensor",
        await this._context.createExportableTensor(
          {
            dataType: "float16",
            shape: [1, this._model.outputChannels, t, e],
            readable: !0
          },
          this._device
        )
      ), c = this._resources.track(
        "gpu-buffer",
        this._device.createBuffer({
          label: `oidn/webnn/output/${e}x${t}`,
          size: e * t * 4 * 4,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
        })
      ), p = this._resources.track(
        "gpu-buffer",
        On(
          this._device,
          `oidn/webnn/input/${e}x${t}`,
          [e, t, this._model.inputChannels]
        )
      ), l = this._resources.track(
        "gpu-buffer",
        On(
          this._device,
          `oidn/webnn/output/${e}x${t}`,
          [e, t]
        )
      ), {
        graph: o,
        inputTensor: a,
        outputTensor: u,
        outputBuffer: c,
        inputUniform: p,
        outputUniform: l,
        width: e,
        height: t,
        lastUsed: ++this._clock
      };
    } catch (d) {
      throw this._releaseBuffer(l), this._releaseBuffer(p), this._releaseBuffer(c), this._releaseTensor(u), this._releaseTensor(a), this._releaseGraph(o), d;
    }
  }
  async _execution(e, t) {
    const i = `${e}x${t}`;
    let r = this._shapeCache.get(i);
    if (!r) {
      let s = this._shapePromises.get(i);
      s || (s = (async () => {
        this._pendingCreationCount++;
        try {
          return await this._createExecution(e, t);
        } finally {
          this._pendingCreationCount--;
        }
      })(), this._shapePromises.set(i, s));
      try {
        if (r = await s, this._disposed)
          throw this._destroyExecution(r), new Error("OIDN WebNN executor is disposed");
        this._shapeCache.set(i, r);
      } finally {
        this._shapePromises.get(i) === s && this._shapePromises.delete(i);
      }
      if (this._shapeCache.size > this._shapeCacheSize) {
        const o = [...this._shapeCache.entries()].filter(([a]) => a !== i).sort((a, u) => a[1].lastUsed - u[1].lastUsed)[0];
        o && (this._shapeCache.delete(o[0]), this._retireExecution(o[1]));
      }
    }
    return r.lastUsed = ++this._clock, r;
  }
  /** Compiles common tile shapes while the host still reports model loading. */
  async prewarm(e) {
    for (const t of e)
      await this._execution(t.width, t.height);
  }
  async execute(e, t, i) {
    const r = this._model.inputChannels / 3;
    if (e.length !== r)
      throw new Error(
        `OIDN WebNN expected ${r} input buffers, got ${e.length}`
      );
    const s = await this._execution(t, i), o = this._resources.track(
      "gpu-buffer",
      await this._context.exportToGPU(s.inputTensor)
    );
    try {
      const u = e.map(
        (d, h) => ({ binding: h, resource: { buffer: d } })
      );
      u.push({
        binding: r,
        resource: { buffer: o }
      }), u.push({
        binding: r + 1,
        resource: { buffer: s.inputUniform }
      });
      const c = this._device.createBindGroup({
        label: "oidn/webnn/input-bindings",
        layout: this._inputPipeline.getBindGroupLayout(0),
        entries: u
      }), p = this._device.createCommandEncoder({
        label: "oidn/webnn/input-pack"
      }), l = p.beginComputePass();
      l.setPipeline(this._inputPipeline), l.setBindGroup(0, c), l.dispatchWorkgroups(
        Math.ceil(t / Re),
        Math.ceil(i / Re),
        this._model.inputChannels
      ), l.end(), this._device.queue.submit([p.finish()]);
    } finally {
      this._releaseBuffer(o);
    }
    this._context.dispatch(
      s.graph,
      { input: s.inputTensor },
      { output: s.outputTensor }
    );
    const a = this._resources.track(
      "gpu-buffer",
      await this._context.exportToGPU(s.outputTensor)
    );
    try {
      const u = this._device.createBindGroup({
        label: "oidn/webnn/output-bindings",
        layout: this._outputPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: a } },
          { binding: 1, resource: { buffer: s.outputBuffer } },
          { binding: 2, resource: { buffer: s.outputUniform } }
        ]
      }), c = this._device.createCommandEncoder({
        label: "oidn/webnn/output-unpack"
      }), p = c.beginComputePass();
      p.setPipeline(this._outputPipeline), p.setBindGroup(0, u), p.dispatchWorkgroups(
        Math.ceil(t / Re),
        Math.ceil(i / Re)
      ), p.end(), this._device.queue.submit([c.finish()]);
    } finally {
      this._releaseBuffer(a);
    }
    return s.outputBuffer;
  }
  async executeCPU(e, t, i) {
    const r = await this._execution(t, i), s = t * i, o = new q(s * this._model.inputChannels);
    for (let c = 0; c < s; c++)
      for (let p = 0; p < this._model.inputChannels; p++)
        o[p * s + c] = e[c * this._model.inputChannels + p];
    this._context.writeTensor(r.inputTensor, o), this._context.dispatch(
      r.graph,
      { input: r.inputTensor },
      { output: r.outputTensor }
    );
    const a = new q(
      await this._context.readTensor(r.outputTensor)
    ), u = new Float32Array(s * this._model.outputChannels);
    for (let c = 0; c < s; c++)
      for (let p = 0; p < this._model.outputChannels; p++)
        u[c * this._model.outputChannels + p] = a[p * s + c];
    return u;
  }
  _destroyExecution(e) {
    this._releaseGraph(e.graph), this._releaseTensor(e.inputTensor), this._releaseTensor(e.outputTensor), this._releaseBuffer(e.outputBuffer), this._releaseBuffer(e.inputUniform), this._releaseBuffer(e.outputUniform);
  }
  _retireExecution(e) {
    this._retiredExecutions.add(e), this._device.queue.onSubmittedWorkDone().catch(() => {
    }).then(() => {
      this._retiredExecutions.delete(e), this._destroyExecution(e);
    });
  }
  _releaseBuffer(e) {
    this._resources.release("gpu-buffer", e, () => e.destroy());
  }
  _releaseTensor(e) {
    this._resources.release("ml-tensor", e, () => e.destroy());
  }
  _releaseGraph(e) {
    this._resources.release("ml-graph", e, () => {
      var t;
      return (t = e.destroy) == null ? void 0 : t.call(e);
    });
  }
  _releaseContext() {
    this._resources.release(
      "ml-context",
      this._context,
      () => {
        var e, t;
        return (t = (e = this._context).destroy) == null ? void 0 : t.call(e);
      }
    );
  }
  getResourceInfo() {
    return this._resources.snapshot(
      this._pendingCreationCount + this._retiredExecutions.size
    );
  }
  dispose() {
    if (!this._disposed) {
      this._disposed = !0;
      for (const e of this._shapeCache.values())
        this._destroyExecution(e);
      this._shapeCache.clear();
      for (const e of this._retiredExecutions)
        this._destroyExecution(e);
      this._retiredExecutions.clear(), this._shapePromises.clear(), this._releaseContext();
    }
  }
};
const wa = "https://github.com/pissang/oidn-webgpu/blob/main/docs/migration-0.7.md", va = {
  maxTileSize: "`maxTileSize` is deprecated and has no effect. Remove it.",
  dynamicTile: "`dynamicTile` is deprecated and has no effect. Remove it; `targetSubmitMs` sets the GPU time per submission.",
  tileOverlap: "`tileOverlap` is deprecated and has no effect; tiles always use the default overlap. Remove it.",
  tiling: "`tiling` was removed and has no effect, except that `'none'` still selects `priority: 'throughput'`. Pass `priority: 'throughput'` to `denoise` instead of `tiling: 'none'`, and remove other values.",
  quality: "`quality` was removed and has no effect. Remove it.",
  wholeImage: "`wholeImage` is deprecated. Pass `priority: 'throughput'` instead of `wholeImage: true`, and remove `wholeImage: false` (`priority: 'responsive'` is the default).",
  tileExecute: "`tileExecute` is deprecated. Use `denoise`, which returns a promise and takes an AbortSignal.",
  initUNetFromURL: "`initUNetFromURL` is deprecated. Use `loadDenoiser(url, { device, ...options })`.",
  initUNetFromBuffer: "`initUNetFromBuffer` is deprecated. Use `loadDenoiser(buffer, { device, ...options })`.",
  engine: "The top-level `engine` option is deprecated. Use `experimental.engine`.",
  kernel: "The top-level `kernel` option is deprecated. Use `experimental.kernel`.",
  gemm: "The top-level `gemm` option is deprecated. Use `experimental.gemm`.",
  subgroupMatrix: "The top-level `subgroupMatrix` option is deprecated. Use `experimental.subgroupMatrix`.",
  aux: "`aux` is deprecated; it is inferred from the weights. Remove it.",
  profileNextExecution: "`profileNextExecution` is deprecated. Pass `profile: true` to `denoise`; the profile is in its result.",
  getLastExecutionProfile: "`getLastExecutionProfile` is deprecated. Pass `profile: true` to `denoise`; the profile is in its result."
}, ya = (n) => console.warn(n);
let xa = ya;
const Un = /* @__PURE__ */ new Set();
function ba(n) {
  return `oidn-webgpu: ${va[n]} See ${wa}`;
}
function Me(n) {
  Un.has(n) || (Un.add(n), xa(ba(n)));
}
const ka = 512;
function Hr(n) {
  n.tiling !== void 0 && Me("tiling"), n.quality !== void 0 && Me("quality");
}
function Pa(n) {
  if (n !== void 0 && n !== "responsive" && n !== "throughput")
    throw new Error(`Unsupported priority: ${JSON.stringify(n)}`);
}
function Sa(n) {
  const e = n.experimental ?? {};
  for (const t of ["engine", "kernel", "gemm", "subgroupMatrix", "aux", "maxTileSize", "dynamicTile"])
    n[t] !== void 0 && Me(t);
  return Hr(n), {
    aux: n.aux,
    hdr: n.hdr || !1,
    hdrTransfer: n.hdrTransfer ?? "pu",
    precision: n.precision,
    modelSpec: n.modelSpec,
    engine: e.engine ?? n.engine ?? "auto",
    kernel: e.kernel ?? n.kernel,
    gemm: e.gemm ?? n.gemm,
    subgroupMatrix: e.subgroupMatrix ?? n.subgroupMatrix,
    targetSubmitMs: n.targetSubmitMs,
    defaultPriority: n.tiling === "none" ? "throughput" : "responsive"
  };
}
function jr(n, e) {
  return Pa(n.priority), Hr(n), n.wholeImage !== void 0 && Me("wholeImage"), n.tileOverlap !== void 0 && Me("tileOverlap"), n.priority ? n.priority : n.wholeImage !== void 0 ? n.wholeImage ? "throughput" : "responsive" : n.tiling === "none" ? "throughput" : e;
}
function zn(n, e) {
  return { priority: jr(n, e), inputScale: Ia(n.inputScale) };
}
const Ba = 2 ** -126, Ta = 2 ** 126;
function Ia(n) {
  if (n === void 0) return;
  const e = Math.fround(n);
  if (!(e >= Ba && e <= Ta))
    throw new Error(`inputScale must be between 2^-126 and 2^126, got ${n}`);
  return e;
}
class Ma {
  /**
   * @param automaticKernels The kernels support row strips and larger
   * tiles; undefined without the WGSL engine.
   * @param fixedTileSize Internal: forces rectangular tiles of this output
   * edge on responsive runs.
   */
  constructor(e, t, i) {
    m(this, "controller");
    this.automaticKernels = t, this.fixedTileSize = i, this.controller = i === void 0 ? new Qi(ka, e === void 0 ? {} : { targetTileTimeMs: e }) : new Qi(i, !1);
  }
  /** `'throughput'` runs one tile when the whole image fits the device limits. */
  resolve(e, t) {
    return {
      whole: e === "throughput" && t(),
      controller: this.controller,
      automatic: (this.automaticKernels ?? !1) && this.fixedTileSize === void 0
    };
  }
}
const Ca = 100;
function Aa(n, e) {
  return Math.ceil(n / e) * e;
}
function Lt(n) {
  return n.data instanceof GPUBuffer || n.data instanceof GPUTexture;
}
const qe = () => typeof performance > "u" ? Date.now() : performance.now();
function Ea(n) {
  const e = [...n].sort((i, r) => i - r), t = Math.floor(e.length / 2);
  return {
    min: e[0],
    median: e.length % 2 ? e[t] : (e[t - 1] + e[t]) / 2,
    mean: e.reduce((i, r) => i + r, 0) / e.length,
    max: e[e.length - 1]
  };
}
class Oa {
  constructor(e, t, i, r) {
    m(this, "_state", "active");
    m(this, "_scheduledTimer");
    m(this, "_scheduledAnimationFrame");
    m(this, "_resumeLayered");
    m(this, "_unregisterDeviceLoss", () => !1);
    /** Pending error scopes of this run's submissions. */
    m(this, "_gpuErrors", []);
    /** Lets a queued CPU execution scope its deferred submission to this run. */
    m(this, "_cpuControl", {
      isActive: () => this._active,
      scoped: (e) => this._scoped(e)
    });
    m(this, "_width");
    m(this, "_height");
    m(this, "_imageSize");
    m(this, "_route");
    m(this, "_fallbackPlan");
    m(this, "_plan");
    m(this, "_defaultPlanner");
    m(this, "_hdr");
    m(this, "_rawData");
    m(this, "_inputScale", 1);
    m(this, "_outputImageData");
    m(this, "_scheduling");
    m(this, "_executionStartTime");
    m(this, "_tileTimesMs", []);
    m(this, "_profileImage");
    m(this, "_layerTimes", /* @__PURE__ */ new Map());
    m(this, "_imageProfile");
    /**
     * Stops the run without calling any further callback. Callable before
     * `start`, so a listener can be attached before user callbacks run.
     */
    m(this, "abort", () => {
      this._state === "active" && (this._state = "aborted", this._cancelScheduledTile(), this._unregisterDeviceLoss());
    });
    // Settlement
    m(this, "_settleError", (e) => {
      if (this._state !== "active") return;
      this._state = "settled", this._cancelScheduledTile(), this._unregisterDeviceLoss();
      const { error: t } = this._params;
      if (t)
        try {
          Promise.resolve(t(e)).catch(Ln);
        } catch (i) {
          Ln(i);
        }
      else
        console.error("OIDN execution failed", e);
    });
    this._session = e, this._params = t, this._done = r;
    const s = e, { color: o, albedo: a, normal: u } = t;
    if (this._scheduling = t.scheduling ?? "event-loop", s.aux && (!a || !u))
      throw new Error("Normal map and albedo map are both required");
    if (!s.aux && (a || u))
      throw new Error("Normal map and albedo map are not required");
    const c = this._width = o.width, p = this._height = o.height;
    this._imageSize = `${c}x${p}`;
    const l = this._route = s.resolveRoute(c, p, t.priority), d = l.whole ? Aa(Math.max(c, p), J) : l.controller.tileSize;
    this._fallbackPlan = qt(c, p, d, s.defaultTileOverlap), this._plan = this._fallbackPlan;
    let h;
    if (l.automatic && !l.whole) {
      const g = s.device.limits, _ = Math.min(g.maxStorageBufferBindingSize, g.maxBufferSize);
      if ([o, a, u].every(
        (v) => v === void 0 || v.data instanceof GPUBuffer && v.data.size <= _
      )) {
        const v = s.defaultGPUTilePlanner;
        h = (v == null ? void 0 : v.width) === c && v.height === p ? v : s.createTilePlanner(c, p);
      }
    }
    this._defaultPlanner = h, s.defaultGPUTilePlanner = h;
    const f = this._hdr = s.hdr;
    if (Lt(o))
      f && t.inputScale !== void 0 && (this._inputScale = t.inputScale);
    else {
      const g = this._rawData = s.tiles.processImageData(
        o,
        a,
        u,
        f
      );
      if (f) {
        const _ = s.aux ? 9 : 3;
        this._inputScale = t.inputScale ?? as({ data: g.subarray(0, c * p * _), channels: _ });
      }
    }
    this._outputImageData = Lt(o) ? void 0 : this._makeImageData(c, p), this._executionStartTime = qe(), this._profileImage = s.profileNextImage === !0 || i && s.canProfile(), s.profileNextImage = !1;
  }
  /** Starts the run and returns `abort`. */
  start() {
    return this._unregisterDeviceLoss = this._session.deviceLoss.register(this._settleError), this._startExecution().catch(this._settleError), this.abort;
  }
  get _active() {
    return this._state === "active";
  }
  _makeImageData(e, t) {
    return this._hdr ? {
      data: new Float32Array(e * t * 4),
      width: e,
      height: t
    } : new ImageData(e, t);
  }
  // Scheduling
  _cancelScheduledTile() {
    var e;
    this._scheduledTimer !== void 0 && (clearTimeout(this._scheduledTimer), this._scheduledTimer = void 0), this._scheduledAnimationFrame !== void 0 && typeof cancelAnimationFrame < "u" && (cancelAnimationFrame(this._scheduledAnimationFrame), this._scheduledAnimationFrame = void 0), (e = this._resumeLayered) == null || e.call(this), this._resumeLayered = void 0;
  }
  _scheduleNextTile(e) {
    if (this._scheduling === "event-loop" || typeof requestAnimationFrame > "u")
      this._scheduledTimer = setTimeout(() => {
        this._scheduledTimer = void 0, e();
      }, 0);
    else {
      const t = () => {
        this._cancelScheduledTile(), e();
      };
      this._scheduledAnimationFrame = requestAnimationFrame(t), this._scheduledTimer = setTimeout(t, Ca);
    }
  }
  /**
   * Runs one synchronous submission inside validation and out-of-memory
   * error scopes. Scopes open and close without an intervening await, so
   * concurrent work on the device cannot pop them.
   */
  _scoped(e) {
    const t = this._session.device;
    t.pushErrorScope("out-of-memory"), t.pushErrorScope("validation");
    try {
      return e();
    } finally {
      const i = t.popErrorScope(), r = t.popErrorScope();
      this._gpuErrors.push(i.catch(() => null), r.catch(() => null));
    }
  }
  /**
   * Reads the error scopes of the submissions so far and rejects the run
   * on the first GPU error. Returns whether the run can go on. Stats,
   * profiles and adaptive state change only after this succeeds.
   */
  async _submissionsSucceeded() {
    const e = await Promise.all(this._gpuErrors.splice(0));
    if (!this._active) return !1;
    const t = e.find((i) => i !== null);
    return t && this._settleError(t), !t;
  }
  /** Records the execution details and settles with the stats. */
  async _complete(e, t) {
    this._session.lastExecution = t;
    const { route: i, parts: r, durationMs: s, submitMs: o } = t, a = { route: i, parts: r, durationMs: s, submitMs: o };
    await this._done(e, a, this._imageProfile), this._state === "active" && (this._state = "settled");
  }
  // Route selection
  async _prepare(e) {
    const t = this._session;
    t.automaticTilePreparation = e;
    try {
      return await e;
    } finally {
      t.automaticTilePreparation === e && (t.automaticTilePreparation = void 0);
    }
  }
  /**
   * Selects the route and runs it. Strips cost little more than one whole
   * tile, while several tiles recompute their overlap, so strips are chosen
   * from the geometry alone and the first frame of an image size already
   * uses them. Otherwise the plan expands to the largest candidate whose
   * workspace allocates. Warm routes submit their first work synchronously.
   */
  async _startExecution() {
    var r, s, o;
    const e = this._session;
    for (; this._active && e.automaticTilePreparation; )
      await e.automaticTilePreparation.catch(() => {
      });
    if (!this._active) return;
    const t = e.native, i = this._defaultPlanner;
    if (i && t) {
      const { minTileSize: a, targetTileTimeMs: u } = this._route.controller, c = e.device.limits, p = e.layeredRoutes.get(this._imageSize);
      let l = e.layeredInUse || p === "tiles" || (r = t.currentLayered) == null ? void 0 : r.call(t, this._width, this._height);
      if (!l && !e.layeredInUse && !this._profileImage && e.layeredKernels(t) && p !== "tiles" && this._fallbackPlan.tiles.length > 1) {
        if (l = await this._prepare(e.activateLayeredNow(
          t,
          this._width,
          this._height,
          this._hdr,
          () => this._active
        )), !this._active) return;
        e.layeredRoutes.set(this._imageSize, l ? "strips" : "tiles");
      }
      if (l) {
        await this._runLayered(l);
        return;
      }
      const d = e.releaseStagedBuffers();
      if (d && await this._prepare(d), !this._active) return;
      const h = e.layeredInUse || (s = t.retireLayered) == null ? void 0 : s.call(t);
      if (h && await this._prepare(h), !this._active) return;
      if (this._params.denoiseAlpha) {
        this._defaultPlanner = e.defaultGPUTilePlanner = void 0, await this._executeTile(0);
        return;
      }
      const f = () => {
        const _ = t.weightBuffers.reduce((v, y) => v + y.size, 0);
        return i.select(
          this._fallbackPlan,
          a,
          u,
          c,
          _,
          (v, y) => t.tileFootprint(v, y)
        );
      };
      let g = f();
      for (; g; ) {
        const _ = Kt(g), v = t.prepareLargerTileShapes(_, () => this._active);
        if (!v || await this._prepare(v)) {
          this._plan = g;
          break;
        }
        if (!this._active) return;
        i.rejectAllocation(g), g = f();
      }
    } else {
      const a = e.releaseStagedBuffers();
      if (a && await this._prepare(a), !this._active) return;
      const u = e.layeredInUse || (o = t == null ? void 0 : t.retireLayered) == null ? void 0 : o.call(t);
      u && await this._prepare(u);
    }
    await this._executeTile(0);
  }
  // Rectangular tiles
  async _executeTile(e) {
    if (!this._active)
      return;
    const t = this._session, i = this._plan, { color: r, albedo: s, normal: o, progress: a } = this._params, u = this._width, c = this._height, p = i.tiles[e], l = Lt(r) ? void 0 : this._makeImageData(p.output.width, p.output.height), d = qe();
    this._profileImage && t.native.profileNextExecution();
    const h = Lt(r) ? {
      color: r.data,
      albedo: s == null ? void 0 : s.data,
      normal: o == null ? void 0 : o.data
    } : this._rawData, f = await this._scoped(() => t.executeTile(
      h,
      l,
      this._outputImageData,
      p,
      e === 0 && i.tiles.length > 1,
      u,
      c,
      this._hdr,
      this._params.denoiseAlpha,
      this._inputScale,
      this._cpuControl
    ));
    if (!this._active) return;
    const g = t.device.queue.onSubmittedWorkDone().then(qe);
    if (g.catch(() => {
    }), this._profileImage) {
      const x = await t.native.getLastExecutionProfile();
      for (const w of (x == null ? void 0 : x.layers) ?? [])
        this._layerTimes.set(w.id, (this._layerTimes.get(w.id) ?? 0) + w.durationMs);
    }
    if (!this._active) return;
    const _ = this._outputImageData || {
      data: f,
      width: u,
      height: c
    };
    if (a && await a({
      output: _,
      region: { ...p.output },
      // Undefined for GPU input.
      data: l,
      index: e,
      count: i.tiles.length
    }), !this._active) return;
    const v = e + 1 < i.tiles.length, y = await g;
    this._tileTimesMs.push(y - d), this._active && (v ? this._scheduleNextTile(() => {
      this._active && this._executeTile(e + 1).catch(this._settleError);
    }) : await this._finishTiles(_));
  }
  async _finishTiles(e) {
    if (!await this._submissionsSucceeded()) return;
    const t = this._session, i = this._plan, r = this._tileTimesMs, s = this._executionInfo(i.tiles.length === 1 ? "whole" : "tiles", i);
    let o = !1;
    const a = this._defaultPlanner;
    if (a && a === t.defaultGPUTilePlanner) {
      const c = t.native.tileWorkspaceVersion, p = t.tiles.conversion;
      o = !t.isWarmGPUTileWorkspace(this._imageSize, c), t.defaultGPUWorkspace = { size: this._imageSize, version: c, conversion: p }, (o || !this._profileImage) && a.observe(i, r, o);
    } else
      t.defaultGPUWorkspace = void 0;
    const u = this._route.controller;
    if (!o && !this._profileImage && i === this._fallbackPlan && i.tiles.length > 1 && u.enabled && u.observe(r), this._unregisterDeviceLoss(), this._profileImage) {
      const c = [...this._layerTimes].map(([p, l]) => ({ id: p, durationMs: l }));
      this._imageProfile = t.lastImageProfile = {
        totalMs: c.reduce((p, l) => p + l.durationMs, 0),
        layers: c
      };
    }
    await this._complete(e, s);
  }
  _executionInfo(e, t) {
    const i = t.columns * t.rows, r = Ea(this._tileTimesMs);
    return {
      route: e,
      parts: i,
      durationMs: qe() - this._executionStartTime,
      submitMs: r,
      width: this._width,
      height: this._height,
      columns: t.columns,
      rows: t.rows,
      overlap: t.overlap,
      inputPixelCount: t.inputPixelCount,
      inputShapeCount: t.inputShapeCount,
      tileCount: i,
      tileTimeMs: r,
      tileColumns: t.columns,
      tileRows: t.rows,
      tileOverlap: t.overlap
    };
  }
  // Row strips
  async _runLayered(e) {
    const t = this._session, { color: i, albedo: r, normal: s, progress: o } = this._params, a = this._width, u = this._height, c = [i.data, r == null ? void 0 : r.data, s == null ? void 0 : s.data].filter(
      (h) => h instanceof GPUBuffer
    );
    t.layeredInUse = !0;
    const p = { data: e.output, width: a, height: u };
    let l, d;
    try {
      e.setInputScale(this._hdr ? this._inputScale : 1), this._profileImage && (l = e.createProfile());
      const h = e.plan.jobs, f = h.filter(({ kind: v }) => v === "output").length;
      let g = 0;
      for (let v = 0; v < h.length; ) {
        if (!this._active) return;
        const y = e.nextBatch(v, this._route.controller.targetTileTimeMs), x = qe();
        this._scoped(() => e.submit(
          c,
          v,
          y.end,
          v === 0 && !!o,
          !!this._params.denoiseAlpha,
          l
        ));
        const w = t.device.queue.onSubmittedWorkDone().then(qe);
        if (w.catch(() => {
        }), o) for (const $ of h.slice(v, y.end)) {
          if (!this._active) return;
          if ($.kind !== "output") continue;
          const { start: k, end: I } = $.rows, { outputX: B, outputWidth: M } = e.plan.columns[$.column];
          await o({
            output: p,
            region: { x: B, y: k, width: M, height: I - k },
            data: void 0,
            index: g++,
            count: f
          });
        }
        const b = await w - x;
        if (!await this._submissionsSucceeded()) return;
        this._tileTimesMs.push(b), !this._profileImage && this._active && e.observeBatch(y, b), v = y.end, v < h.length && this._active && await new Promise(($) => {
          this._resumeLayered = $, this._scheduleNextTile(() => {
            this._resumeLayered = void 0, $();
          });
        });
      }
      if (!this._active || (l && (this._imageProfile = t.lastImageProfile = await l.read()), !this._active)) return;
      const _ = e.plan.columns.length;
      d = this._executionInfo("strips", {
        columns: _,
        rows: f / _,
        overlap: e.plan.overlap,
        inputPixelCount: e.plan.inputPixelCount,
        inputShapeCount: 1
      }), this._unregisterDeviceLoss();
    } finally {
      l == null || l.dispose(), t.layeredInUse = !1;
    }
    await this._complete(p, d);
  }
}
function Ln(n) {
  console.error("OIDN error callback failed", n);
}
class Ua {
  constructor(e, t, i, r, s) {
    m(this, "_conversion");
    m(this, "executeTile", async (e, t, i, r, s, o, a, u, c, p, l) => {
      const d = this._aux ? 9 : 3, h = new hi(
        r.input.x,
        r.input.y,
        r.input.width,
        r.input.height
      ), f = new hi(
        r.output.x,
        r.output.y,
        r.output.width,
        r.output.height
      ), g = h.width, _ = h.height, v = this._device;
      if (!(e instanceof Float32Array)) {
        const w = this._conversion ?? (this._conversion = new us(
          v,
          u,
          this._hdrTransfer
        )), b = this._native, $ = b ? v.createCommandEncoder({ label: "oidn/tile" }) : void 0, { color: k, albedo: I, normal: B } = e;
        w.setImageSize(o, a), w.setInputScale(u ? p : 1), w.setInputTile(h), s && w.copyInputDataToOutput(k, $);
        let M;
        if (b && $ && k instanceof GPUBuffer && (!this._aux || I instanceof GPUBuffer && B instanceof GPUBuffer))
          w.forwardPacked(
            $,
            this._aux ? [k, I, B] : [k],
            b.packedInputBuffer(g, _),
            b.precision,
            o,
            a,
            h,
            c
          );
        else {
          const P = w.forward(
            o,
            a,
            h,
            k,
            this._aux ? I : void 0,
            this._aux ? B : void 0,
            c,
            $
          );
          M = this._aux ? [P.color, P.albedo, P.normal] : [P.color];
        }
        if (b && $)
          return w.setOutputTile(f, h), b.executeTile(
            $,
            M,
            g,
            _,
            (P) => w.inverse(P, k, $)
          );
        const S = await this._webnn.execute(M, g, _);
        return w.setOutputTile(f, h), w.inverse(S, k);
      }
      const y = this._processCPUTile(e, d, h, o, a, u, p);
      let x = await (this._webnn ? this._webnn.executeCPU(y, g, _) : this._native.executeCPU(y, g, _, l));
      u && (x = os({
        data: x,
        channels: 3,
        inputScale: p,
        transfer: this._hdrTransfer
      })), this._writeTile(
        i,
        h,
        f,
        x,
        h.width,
        u
      );
      for (let w = 0; w < f.height; w++)
        for (let b = 0; b < f.width; b++) {
          const $ = (w * f.width + b) * 4, k = ((w + f.y) * o + (b + f.x)) * 4;
          for (let I = 0; I < 4; I++)
            t.data[$ + I] = i.data[k + I];
        }
    });
    this._device = e, this._aux = t, this._hdrTransfer = i, this._native = r, this._webnn = s;
  }
  /** GPU input and output conversion passes, created by the first GPU tile. */
  get conversion() {
    return this._conversion;
  }
  releaseConversion() {
    var e;
    (e = this._conversion) == null || e.dispose(), this._conversion = void 0;
  }
  /** Interleaves CPU color and auxiliary images into network channels. */
  processImageData(e, t, i, r) {
    const s = e.data, o = s.length / 4, a = this._aux ? 9 : 3, u = new Float32Array(o * a);
    if (t && !i || i && !t)
      throw new Error("Normal map and albedo map are both required");
    if (t && i && (t.width !== i.width || t.height !== i.height || e.width !== t.width || e.height !== t.height))
      throw new Error("Image size mismatch");
    const c = t == null ? void 0 : t.data, p = i == null ? void 0 : i.data, l = c instanceof Float32Array ? 1 : 255, d = p instanceof Float32Array ? 1 : 255;
    for (let h = 0; h < s.length; h += 4) {
      const f = h / 4 * a;
      for (let g = 0; g < 3; g++)
        r ? u[f + g] = s[h + g] : u[f + g] = s[h + g] / 255, c && (u[f + g + 3] = c[h + g] / l), p && (u[f + g + 6] = p[h + g] / d);
    }
    return u;
  }
  _processCPUTile(e, t, i, r, s, o, a) {
    const u = Math.min(i.width, r - i.x), c = Math.min(i.height, s - i.y), p = u * t;
    let l = new Float32Array(p * c);
    for (let d = 0; d < c; d++) {
      const h = ((d + i.y) * r + i.x) * t;
      l.set(e.subarray(h, h + p), d * p);
    }
    if (o && (l = ss({
      data: l,
      channels: t,
      inputScale: a,
      transfer: this._hdrTransfer
    })), u !== i.width || c !== i.height) {
      const d = i.width * t, h = new Float32Array(d * i.height);
      for (let f = 0; f < c; f++) {
        const g = f * p;
        h.set(l.subarray(g, g + p), f * d);
      }
      l = h;
    }
    return l;
  }
  _writeTile(e, t, i, r, s, o) {
    const { data: a, width: u } = e, c = i.x - t.x, p = i.y - t.y;
    for (let l = 0; l < i.height; l++)
      for (let d = 0; d < i.width; d++) {
        const h = ((l + p) * s + d + c) * 3, f = ((l + i.y) * u + (d + i.x)) * 4;
        for (let g = 0; g < 3; g++)
          o ? a[f + g] = r[h + g] : a[f + g] = Math.min(
            Math.max(r[h + g] * 255, 0),
            255
          );
        e.data[f + 3] = o ? 1 : 255;
      }
  }
  dispose() {
    this.releaseConversion();
  }
}
function Wn(n, e) {
  return Math.ceil(n / e) * e;
}
class za {
  constructor(e) {
    m(this, "_active", /* @__PURE__ */ new Set());
    m(this, "_settled", !1);
    m(this, "_reason");
    const t = e.lost;
    if (!t) return;
    const i = (r) => {
      if (this._settled) return;
      this._settled = !0, this._reason = r;
      const s = [...this._active];
      this._active.clear();
      for (const o of s) o(r);
    };
    t.then(
      (r) => i(new Error(`WebGPU device lost: ${r.message}`)),
      i
    );
  }
  get lost() {
    return this._settled;
  }
  get activeCount() {
    return this._active.size;
  }
  /** Registers a run; returns its deregistration. */
  register(e) {
    return this._active.add(e), this._settled && (this._active.delete(e), queueMicrotask(() => e(this._reason))), () => this._active.delete(e);
  }
}
class La {
  constructor(e, t, i, r, s, o, a, u, c) {
    m(this, "aux");
    m(this, "hdr");
    m(this, "hdrTransfer");
    m(this, "tiling");
    m(this, "defaultPriority");
    m(this, "tiles");
    m(this, "native");
    m(this, "webnn");
    m(this, "executeTile");
    m(this, "createTilePlanner");
    /** Route chosen by the first automatic run of an image size. */
    m(this, "layeredRoutes", /* @__PURE__ */ new Map());
    /** Strips prepared by prepareForImage, activated by the next run of that size. */
    m(this, "_staged");
    /**
     * Strip preparations run one at a time: each allocation's budget check
     * counts the resident and staged workspaces, not other allocations in flight.
     */
    m(this, "_layeredQueue", Promise.resolve());
    m(this, "_layeredPending", 0);
    m(this, "defaultGPUTilePlanner");
    m(this, "defaultGPUWorkspace");
    /** Workspace preparation that later runs wait for. */
    m(this, "automaticTilePreparation");
    m(this, "layeredInUse", !1);
    m(this, "lastExecution");
    m(this, "profileNextImage", !1);
    m(this, "lastImageProfile");
    this.device = e, this.modelSpec = t, this.inputChannels = i, this.deviceLoss = u, this.aux = r, this.hdr = s.hdr, this.hdrTransfer = s.hdrTransfer, this.native = o.native, this.webnn = o.webnn, this.defaultPriority = s.defaultPriority, this.tiling = new Ma(s.targetSubmitMs, a, c), this.tiles = new Ua(e, r, s.hdrTransfer, o.native, o.webnn), this.executeTile = o.executeTile ?? this.tiles.executeTile, this.createTilePlanner = o.createTilePlanner ?? ((p, l) => new _s(p, l));
  }
  /** Half of the receptive field, rounded up to the tile alignment. */
  get defaultTileOverlap() {
    return tr(this.modelSpec.receptiveField);
  }
  resolveRoute(e, t, i) {
    return this.tiling.resolve(i, () => this.wholeImageFits(e, t));
  }
  /** Checks one whole-image tile against the device's buffer and dispatch limits. */
  wholeImageFits(e, t) {
    const i = this.native;
    if (!i) return !0;
    const r = this.device.limits, s = Math.min(r.maxStorageBufferBindingSize, r.maxBufferSize), o = r.maxComputeWorkgroupsPerDimension;
    if (e * t * 16 > s) return !1;
    const a = Wn(e, J), u = Wn(t, J);
    if (Math.ceil(Math.max(a, u) / _e) > o) return !1;
    const c = i.tileFootprint(a, u);
    return c !== void 0 && c.largestStorageBuffer <= s && c.maxWorkgroups <= o;
  }
  /** Row strips need subgroups, except for Large. */
  layeredKernels(e) {
    return e.subgroupsAvailable || this.modelSpec === Qt;
  }
  isWarmGPUTileWorkspace(e, t) {
    const i = this.defaultGPUWorkspace;
    return (i == null ? void 0 : i.size) === e && i.version === t && i.conversion === this.tiles.conversion;
  }
  /**
   * Prepares strips for a size without touching the resident workspace,
   * whose output a running or returned execution may still use. The next
   * run of that size activates the staged preparation.
   */
  stageLayered(e, t, i, r) {
    return this._serializeLayered(() => this._stageLayered(e, t, i, r));
  }
  async _stageLayered(e, t, i, r) {
    var u;
    const s = `${t}x${i}`;
    if (((u = this._staged) == null ? void 0 : u.size) === s) return !0;
    this._discardStaged();
    const o = () => !this.deviceLoss.lost, a = await this._prepareLayered(e, t, i, r, o);
    return a ? (this._discardStaged(), this._staged = { size: s, prepared: a }, !0) : !1;
  }
  /** Activates strips for a run, which takes ownership of the strip and tile outputs. */
  activateLayeredNow(e, t, i, r, s) {
    return this._serializeLayered(() => this._activateLayered(e, t, i, r, s));
  }
  _serializeLayered(e) {
    this._layeredPending++;
    const t = this._layeredQueue.then(e, e).finally(() => {
      this._layeredPending--;
    });
    return this._layeredQueue = t.catch(() => {
    }), t;
  }
  async _activateLayered(e, t, i, r, s) {
    var c;
    const o = () => s() && !this.deviceLoss.lost, a = this._staged;
    let u;
    if ((a == null ? void 0 : a.size) === `${t}x${i}` ? (this._staged = void 0, u = a.prepared) : (this._discardStaged(), u = await this._prepareLayered(e, t, i, r, o)), !!u) {
      if (!o()) {
        (c = u.workspace) == null || c.dispose();
        return;
      }
      return this.defaultGPUWorkspace = void 0, e.activateLayered(u, o, () => this.tiles.releaseConversion());
    }
  }
  async _prepareLayered(e, t, i, r, s) {
    var a;
    let o;
    try {
      o = await e.prepareLayered(
        t,
        i,
        r,
        this.hdrTransfer,
        s,
        [],
        () => {
          var u;
          return ((u = this.tiles.conversion) == null ? void 0 : u.bufferBytes()) ?? 0;
        }
      );
    } catch {
      return;
    }
    if (o && !s()) {
      (a = o.workspace) == null || a.dispose();
      return;
    }
    return o;
  }
  /** The staged strip preparation's size, if any. */
  get stagedLayeredSize() {
    var e;
    return (e = this._staged) == null ? void 0 : e.size;
  }
  _discardStaged() {
    var t;
    const e = this._staged;
    this._staged = void 0, (t = e == null ? void 0 : e.prepared.workspace) == null || t.dispose();
  }
  /**
   * Releases the buffers of staged strips when a run takes rectangular
   * tiles, which allocate their own workspace. The compiled bands stay
   * staged and allocate when a run of their size activates them. Queued
   * behind any strip preparation in flight, so a workspace that is still
   * being staged is released before the tiles allocate.
   */
  releaseStagedBuffers() {
    var e;
    if (!(!this._layeredPending && !((e = this._staged) != null && e.prepared.workspace)))
      return this._serializeLayered(async () => {
        const t = this._staged;
        t != null && t.prepared.workspace && (t.prepared.workspace.dispose(), this._staged = { size: t.size, prepared: { bands: t.prepared.bands } });
      });
  }
  canProfile() {
    var e;
    return !!this.native && !!((e = this.device.features) != null && e.has("timestamp-query"));
  }
  dispose() {
    var e, t;
    this._discardStaged(), this.layeredRoutes.clear(), this.tiles.dispose(), (e = this.native) == null || e.dispose(), (t = this.webnn) == null || t.dispose();
  }
}
function Dn() {
  return new DOMException("The denoise operation was aborted.", "AbortError");
}
function Wa(n, e, t) {
  return t.engine === "webnn" ? { webnn: new Fr(n, e, { precision: t.precision }) } : {
    native: new yr(n, e, {
      precision: t.precision,
      kernel: t.kernel,
      gemm: t.gemm,
      subgroupMatrix: t.subgroupMatrix
    })
  };
}
function Da(n) {
  const { enabled: e, tileSize: t, minTileSize: i, maxTileSize: r, targetTileTimeMs: s } = n.tiling.controller;
  return { enabled: e, currentTileSize: t, minTileSize: i, maxTileSize: r, targetTileTimeMs: s };
}
function Ra(n) {
  return {
    configured: n.kernelSetting,
    gemm: n.gemm,
    maxSpatialInputBlocks: n.maxSpatialInputBlocks,
    subgroupsAvailable: n.subgroupsAvailable,
    subgroupMatrix: n.subgroupMatrix
  };
}
class Vr {
  /**
   * Prefer `loadDenoiser`, which also parses the weights and compiles the
   * shaders. Call `prepare()` before the first denoise.
   * @param internals Internal; not covered by semver.
   */
  constructor(e, t, i = {}, r = {}) {
    m(this, "_device");
    m(this, "_engine");
    m(this, "_session");
    const s = Sa(i);
    this._engine = s.engine;
    const o = s.modelSpec ?? Ei(e), a = rr(e, o), u = s.aux ?? a.inputChannels === 9, c = u ? 9 : 3;
    if (a.inputChannels !== c)
      throw new Error(
        `OIDN model expects ${a.inputChannels} input channels, but aux=${u} provides ${c}`
      );
    this._device = t;
    const p = new za(t), l = (r.backend ?? Wa)(t, a, s), d = l.native, h = d ? (o === Ai || o === Qt) && d.precision === "fp16" && d.kernelSetting === "auto" && s.gemm === void 0 && s.subgroupMatrix === void 0 : void 0;
    this._session = new La(
      t,
      a.spec,
      a.inputChannels,
      u,
      s,
      l,
      h,
      p,
      r.tileSize
    );
  }
  getDevice() {
    return this._device;
  }
  /** Completes backend compilation before first interactive use. */
  async prepare() {
    const e = this._session;
    if (e.webnn) {
      await e.webnn.prepare();
      const t = e.defaultTileOverlap, { tileSize: i, minTileSize: r } = e.tiling.controller;
      await e.webnn.prewarm(
        [.../* @__PURE__ */ new Set([i, r])].map((s) => ({
          width: s + 2 * t,
          height: s + 2 * t
        }))
      );
      return;
    }
    await e.native.prepare();
  }
  /**
   * Prepares the input shapes selected for an image before its first denoise.
   * Hosts can call this while they still display their model-loading state.
   * Pass the `priority` of the `denoise` calls that follow.
   */
  async prepareForImage(e, t, i = {}) {
    var h, f;
    const r = this._session, s = jr(i, r.defaultPriority), o = r.resolveRoute(e, t, s), a = qt(
      e,
      t,
      o.whole ? Math.ceil(Math.max(e, t) / J) * J : o.controller.tileSize,
      r.defaultTileOverlap
    ), u = Kt(a), c = r.automaticTilePreparation;
    c && await c.catch(() => {
    });
    const p = `${e}x${t}`, l = r.native, d = r.layeredRoutes.get(p);
    if (!o.whole && l && o.automatic && d !== "tiles" && r.layeredKernels(l) && a.tiles.length > 1) {
      if (l.currentLayered(e, t)) return;
      const g = await r.stageLayered(l, e, t, r.hdr);
      if (r.layeredRoutes.set(p, g ? "strips" : "tiles"), g) return;
    }
    await ((h = r.webnn) == null ? void 0 : h.prewarm(u)), (f = r.native) == null || f.prewarm(u);
  }
  /**
   * The resolved configuration, the latest completed call and GPU resources.
   * `debug` holds diagnostics that may change in any release.
   */
  getRuntimeInfo() {
    var s;
    const e = this._session, t = e.native, i = e.webnn ?? t, r = {
      kernel: t ? Ra(t) : void 0,
      webnn: (s = e.webnn) == null ? void 0 : s.support,
      tileController: Da(e)
    };
    return {
      configuredEngine: this._engine,
      gpuEngine: e.webnn ? "webnn" : "wgsl",
      precision: i.precision,
      aux: e.aux,
      hdr: e.hdr,
      hdrTransfer: e.hdrTransfer,
      model: e.modelSpec.id,
      modelFamily: e.modelSpec.family,
      inputChannels: e.inputChannels,
      targetSubmitMs: e.tiling.controller.targetTileTimeMs,
      resources: i.getResourceInfo(),
      lastExecution: e.lastExecution,
      activeExecutionCount: e.deviceLoss.activeCount,
      debug: r,
      kernel: r.kernel,
      webnn: r.webnn,
      dynamicTile: r.tileController
    };
  }
  /**
   * Captures network GPU timestamps across every tile of the next image.
   * @deprecated Pass `profile: true` to `denoise`; the profile is in its result.
   */
  profileNextExecution() {
    return Me("profileNextExecution"), this._session.canProfile() ? (this._session.profileNextImage = !0, !0) : !1;
  }
  /** @deprecated Pass `profile: true` to `denoise`; the profile is in its result. */
  getLastExecutionProfile() {
    Me("getLastExecutionProfile");
    const e = this._session.lastImageProfile;
    return e ? Promise.resolve(e) : void 0;
  }
  /**
   * Denoises one image. Resolves with the output, the execution statistics
   * and, with `profile: true`, per-layer GPU timings. Input validation errors,
   * GPU errors, device loss and exceptions thrown by `progress` reject the
   * promise. Aborting `signal` rejects with a DOMException named `AbortError`;
   * an already-aborted signal rejects without submitting work.
   */
  denoise(e, t = {}) {
    const { signal: i, profile: r, progress: s, scheduling: o, denoiseAlpha: a } = t;
    return new Promise((u, c) => {
      if (i != null && i.aborted) {
        c(Dn());
        return;
      }
      let p = !1;
      const l = () => {
        p = !0, i == null || i.removeEventListener("abort", d);
      }, d = () => {
        p || (l(), h.abort(), c(Dn()));
      }, h = this._createRun(
        {
          color: e.color,
          albedo: e.albedo,
          normal: e.normal,
          ...zn(t, this._session.defaultPriority),
          progress: s,
          scheduling: o,
          denoiseAlpha: a,
          error: (f) => {
            p || (l(), c(f));
          }
        },
        r === !0,
        (f, g, _) => {
          p || (l(), u(r === !0 && _ ? { output: f, stats: g, profile: _ } : { output: f, stats: g }));
        }
      );
      i == null || i.addEventListener("abort", d, { once: !0 }), h.start();
    });
  }
  /**
   * @deprecated Use `denoise`, which returns a promise and takes an
   * AbortSignal. `tileExecute` keeps its 0.6 callback contract.
   */
  tileExecute(e) {
    Me("tileExecute");
    const { color: t, albedo: i, normal: r, denoiseAlpha: s, scheduling: o, progress: a, done: u, error: c } = e;
    return this._createRun({
      color: t,
      albedo: i,
      normal: r,
      denoiseAlpha: s,
      scheduling: o,
      error: c,
      ...zn(e, this._session.defaultPriority),
      progress: a && (({ output: p, data: l, region: d, index: h, count: f }) => a(p, l, new hi(d.x, d.y, d.width, d.height), h, f))
    }, !1, (p) => u(p)).start();
  }
  _createRun(e, t, i) {
    return new Oa(this._session, e, t, i);
  }
  dispose() {
    this._session.dispose();
  }
}
async function Na() {
  if (!navigator.gpu) throw new Error("WebGPU is not available");
  const n = {
    powerPreference: "high-performance"
  }, e = await navigator.gpu.requestAdapter(n);
  if (!e) throw new Error("No WebGPU adapter is available");
  const t = {}, i = [];
  e.features.has("timestamp-query") && i.push("timestamp-query"), e.features.has("bgra8unorm-storage") && i.push("bgra8unorm-storage"), e.features.has("shader-f16") && i.push("shader-f16");
  for (const s of ["subgroups", "chromium-experimental-subgroup-matrix"])
    e.features.has(s) && i.push(s);
  t.requiredFeatures = i;
  const r = e.limits;
  return t.requiredLimits = {
    maxComputeWorkgroupStorageSize: r.maxComputeWorkgroupStorageSize,
    maxComputeWorkgroupsPerDimension: r.maxComputeWorkgroupsPerDimension,
    maxStorageBufferBindingSize: r.maxStorageBufferBindingSize,
    maxBufferSize: r.maxBufferSize,
    maxComputeWorkgroupSizeX: r.maxComputeWorkgroupSizeX,
    maxComputeInvocationsPerWorkgroup: r.maxComputeInvocationsPerWorkgroup
  }, e.requestDevice(t);
}
class Xa {
  constructor() {
    m(this, "dims", []);
    m(this, "paddedDims", []);
    m(this, "layout", "x");
    m(this, "dataType", "Float32");
  }
  getByteSize() {
    let e = 1;
    for (const t of this.paddedDims)
      e *= t;
    return this.dataType === "Float32" ? e *= 4 : this.dataType === "Float16" && (e *= 2), e;
  }
}
class Ya {
  constructor(e, t) {
    this.desc = e, this.data = t;
  }
}
class Ga {
  constructor(e) {
    m(this, "offset", 0);
    this._view = e;
  }
  read(e) {
    const t = this._view, i = this.offset;
    switch (this.offset += e, e) {
      case 1:
        return t.getUint8(i);
      case 2:
        return t.getUint16(i, !0);
      case 4:
        return t.getUint32(i, !0);
      case 8:
        return Number(t.getBigUint64(i, !0));
      default:
        throw new Error("unsupported read size");
    }
  }
}
function qr(n) {
  const e = new Uint8Array(n), t = new Ga(new DataView(n));
  if (t.read(2) !== 16855)
    throw new Error("invalid or corrupted weights blob");
  const r = t.read(1);
  if (t.read(1), r !== 2)
    throw new Error("unsupported weights blob version");
  const s = t.read(8);
  t.offset = s;
  const o = t.read(4), a = /* @__PURE__ */ new Map();
  for (let u = 0; u < o; ++u) {
    const c = new Xa(), p = t.read(2), l = new TextDecoder().decode(
      e.subarray(t.offset, t.offset + p)
    );
    t.offset += p;
    const d = t.read(1);
    for (let v = 0; v < d; ++v)
      c.dims.push(t.read(4));
    c.paddedDims = [...c.dims], new TextDecoder().decode(
      e.subarray(t.offset, t.offset + d)
    ) === "oihw" && (c.layout = "oihw"), t.offset += d;
    const f = String.fromCharCode(t.read(1));
    if (f === "f")
      c.dataType = "Float32";
    else if (f === "h")
      c.dataType = "Float16";
    else
      throw new Error("invalid tensor data type");
    const g = t.read(8), _ = e.slice(
      g,
      g + c.getByteSize()
    );
    a.set(l, new Ya(c, _));
  }
  return a;
}
const Qa = Vr;
async function Hi(n, e = {}) {
  const { device: t, ...i } = e, r = t ?? await Na(), s = qr(n), o = new Vr(s, r, i);
  return await o.prepare(), o;
}
function Fa(n) {
  return n.buffer instanceof ArrayBuffer && n.byteOffset === 0 && n.byteLength === n.buffer.byteLength ? n.buffer : new Uint8Array(n).buffer;
}
async function Za(n, e) {
  let t;
  if (typeof n == "string" || n instanceof URL) {
    const i = await fetch(n);
    if (!i.ok)
      throw new Error(`Failed to load denoiser weights from ${String(n)}: HTTP ${i.status}`);
    t = await i.arrayBuffer();
  } else n instanceof Uint8Array ? t = Fa(n) : t = n;
  return Hi(t, e);
}
function Kr(n) {
  var e;
  if (n.length >= 2) {
    const t = (e = n[0]) == null ? void 0 : e.device;
    return { ...n[1], ...t ? { device: t } : {} };
  }
  return n[0] ?? {};
}
async function Ja(n, ...e) {
  return Me("initUNetFromBuffer"), Hi(n, Kr(e));
}
async function eu(n, ...e) {
  Me("initUNetFromURL");
  const t = await fetch(n);
  return Hi(await t.arrayBuffer(), Kr(e));
}
const tu = qr, iu = qt, nu = Ei, ru = rr, su = Ai, ou = Qt, au = bt, uu = Rt, cu = yr, lu = $o, pu = wo, du = Fr;
export {
  Vr as Denoiser,
  cu as NativeUNetExecutor,
  ou as OIDN_UNET_LARGE_SPEC,
  su as OIDN_UNET_SMALL_SPEC,
  Qa as UNet,
  du as WebNNUNetExecutor,
  nu as detectUNetModelSpec,
  Ja as initUNetFromBuffer,
  eu as initUNetFromURL,
  Za as loadDenoiser,
  au as optimizeModelGraph,
  tu as parseTZA,
  uu as planModelExecution,
  iu as planTileGrid,
  lu as resolveNativeUNetPrecision,
  pu as selectSubgroupMatrixConfig,
  ru as validateUNetModel
};

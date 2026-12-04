/* ============================================================
   upscale-gpu-enhancer.js - WebGL2 Shader Enhancer (window.UpscaleGpuEnhancer)
   Menjalankan bilateral denoise (7x7), brightness/contrast, shadows,
   HSL hue/saturation, Laplacian sharpen, dan unsharp mask di GPU WebGL2.
   ============================================================ */
(function () {
  "use strict";

  var VS = [
    "#version 300 es",
    "in vec2 aPos;",
    "out vec2 vUv;",
    "void main(){",
    "  vUv = aPos * 0.5 + 0.5;",
    "  gl_Position = vec4(aPos, 0.0, 1.0);",
    "}"
  ].join("\n");

  var FS_COPY = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 vUv;",
    "uniform sampler2D uTex;",
    "out vec4 o;",
    "void main(){ o = texture(uTex, vUv); }"
  ].join("\n");

  var FS_DENOISE = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 vUv;",
    "uniform sampler2D uTex;",
    "uniform vec2 uTexel;",
    "uniform float uStrength;",
    "out vec4 o;",
    "void main(){",
    "  vec4 center = texture(uTex, vUv);",
    "  if (uStrength <= 0.001) { o = center; return; }",
    "  float sigmaS = max(0.5, uStrength * 0.35);",
    "  float sigmaR = max(0.02, uStrength * 0.045);",
    "  vec3 sum = vec3(0.0);",
    "  float wsum = 0.0;",
    "  for (int y = -3; y <= 3; y++) {",
    "    for (int x = -3; x <= 3; x++) {",
    "      vec2 off = vec2(float(x), float(y)) * uTexel * (1.0 + uStrength * 0.15);",
    "      vec4 s = texture(uTex, vUv + off);",
    "      float ds = float(x * x + y * y);",
    "      float spatial = exp(-ds / (2.0 * sigmaS * sigmaS));",
    "      float cd = length(s.rgb - center.rgb);",
    "      float range = exp(-(cd * cd) / (2.0 * sigmaR * sigmaR));",
    "      float w = spatial * range;",
    "      sum += s.rgb * w;",
    "      wsum += w;",
    "    }",
    "  }",
    "  vec3 filtered = sum / max(wsum, 1e-5);",
    "  float mixAmt = min(1.0, uStrength * 0.12);",
    "  o = vec4(mix(center.rgb, filtered, mixAmt), center.a);",
    "}"
  ].join("\n");

  var FS_ENHANCE = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 vUv;",
    "uniform sampler2D uOrig;",
    "uniform sampler2D uTex;",
    "uniform vec2 uTexel;",
    "uniform float sharpen;",
    "uniform float unsharpAmount;",
    "uniform float unsharpRadius;",
    "uniform float brightness;",
    "uniform float contrast;",
    "uniform float shadowsVal;",
    "uniform float hueShift;",
    "uniform float saturationShift;",
    "out vec4 o;",
    "vec3 rgb2hsl(vec3 color){",
    "  float maxC = max(color.r, max(color.g, color.b));",
    "  float minC = min(color.r, min(color.g, color.b));",
    "  vec3 hsl = vec3(0.0);",
    "  hsl.z = (maxC + minC) * 0.5;",
    "  if (maxC != minC) {",
    "    float d = maxC - minC;",
    "    hsl.y = hsl.z > 0.5 ? d / (2.0 - maxC - minC) : d / (maxC + minC);",
    "    if (maxC == color.r) hsl.x = (color.g - color.b) / d + (color.g < color.b ? 6.0 : 0.0);",
    "    else if (maxC == color.g) hsl.x = (color.b - color.r) / d + 2.0;",
    "    else hsl.x = (color.r - color.g) / d + 4.0;",
    "    hsl.x /= 6.0;",
    "  }",
    "  return hsl;",
    "}",
    "float hue2rgb(float p, float q, float t){",
    "  if (t < 0.0) t += 1.0;",
    "  if (t > 1.0) t -= 1.0;",
    "  if (t < 1.0/6.0) return p + (q - p) * 6.0 * t;",
    "  if (t < 0.5) return q;",
    "  if (t < 2.0/3.0) return p + (q - p) * (2.0/3.0 - t) * 6.0;",
    "  return p;",
    "}",
    "vec3 hsl2rgb(vec3 hsl){",
    "  if (hsl.y == 0.0) return vec3(hsl.z);",
    "  float q = hsl.z < 0.5 ? hsl.z * (1.0 + hsl.y) : hsl.z + hsl.y - hsl.z * hsl.y;",
    "  float p = 2.0 * hsl.z - q;",
    "  return vec3(hue2rgb(p, q, hsl.x + 1.0/3.0), hue2rgb(p, q, hsl.x), hue2rgb(p, q, hsl.x - 1.0/3.0));",
    "}",
    "void main(){",
    "  vec3 color = texture(uTex, vUv).rgb;",
    "  if (brightness != 0.0 || contrast != 0.0) {",
    "    float contrastFactor = (259.0 * (contrast + 255.0)) / (255.0 * (259.0 - contrast));",
    "    color = (color - 0.5) * contrastFactor + 0.5 + (brightness / 255.0);",
    "  }",
    "  if (shadowsVal != 0.0) {",
    "    float l = dot(color, vec3(0.299, 0.587, 0.114));",
    "    if (l < 0.5) {",
    "      float factor = max(0.0, 1.0 - l * 2.0);",
    "      color += (shadowsVal / 255.0) * factor * 0.5;",
    "    }",
    "  }",
    "  if (hueShift != 0.0 || saturationShift != 0.0) {",
    "    vec3 hsl = rgb2hsl(clamp(color, 0.0, 1.0));",
    "    hsl.x = mod(hsl.x + hueShift / 360.0, 1.0);",
    "    hsl.y = clamp(hsl.y + saturationShift / 100.0, 0.0, 1.0);",
    "    color = hsl2rgb(hsl);",
    "  }",
    "  if (sharpen > 0.0) {",
    "    vec3 n = texture(uTex, vUv + vec2(0.0, -uTexel.y)).rgb;",
    "    vec3 s = texture(uTex, vUv + vec2(0.0, uTexel.y)).rgb;",
    "    vec3 w = texture(uTex, vUv + vec2(-uTexel.x, 0.0)).rgb;",
    "    vec3 e = texture(uTex, vUv + vec2(uTexel.x, 0.0)).rgb;",
    "    vec3 laplacian = n + s + w + e - 4.0 * color;",
    "    color = color - (sharpen / 100.0) * laplacian;",
    "  }",
    "  if (unsharpAmount > 0.0) {",
    "    vec2 t = uTexel * max(0.5, unsharpRadius);",
    "    vec3 b = texture(uTex, vUv).rgb * 0.25;",
    "    b += texture(uTex, vUv + vec2(t.x, 0.0)).rgb * 0.1875;",
    "    b += texture(uTex, vUv + vec2(-t.x, 0.0)).rgb * 0.1875;",
    "    b += texture(uTex, vUv + vec2(0.0, t.y)).rgb * 0.1875;",
    "    b += texture(uTex, vUv + vec2(0.0, -t.y)).rgb * 0.1875;",
    "    vec3 diff = color - b;",
    "    color = color + (unsharpAmount / 100.0) * diff;",
    "  }",
    "  o = vec4(clamp(color, 0.0, 1.0), 1.0);",
    "}"
  ].join("\n");

  function compileShader(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(s) || "Shader compile error");
    }
    return s;
  }

  function linkProgram(gl, vs, fs) {
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(p) || "Program link error");
    }
    return p;
  }

  function Fbo(gl, w, h) {
    this.gl = gl;
    this.w = w;
    this.h = h;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tex, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  Fbo.prototype.resize = function (w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    var gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  };

  Fbo.prototype.destroy = function () {
    var gl = this.gl;
    gl.deleteFramebuffer(this.fbo);
    gl.deleteTexture(this.tex);
  };

  function GpuEnhancer() {
    this.ready = false;
    this.gl = null;
    this.canvas = null;
    this.progs = {};
    this.vao = null;
    this.vbo = null;
    this.fbos = [];
    this.srcTex = null;
    this.w = 0;
    this.h = 0;
  }

  GpuEnhancer.prototype.init = function () {
    if (this.ready && this.gl && !(typeof this.gl.isContextLost === "function" && this.gl.isContextLost())) {
      return true;
    }
    this.ready = false;
    try {
      this.canvas = document.createElement("canvas");
      var gl = this.canvas.getContext("webgl2", { premultipliedAlpha: false, preserveDrawingBuffer: true });
      if (!gl) return false;
      this.gl = gl;
      var mk = function (fs) {
        return linkProgram(gl, compileShader(gl, gl.VERTEX_SHADER, VS), compileShader(gl, gl.FRAGMENT_SHADER, fs));
      };
      this.progs.copy = mk(FS_COPY);
      this.progs.denoise = mk(FS_DENOISE);
      this.progs.enhance = mk(FS_ENHANCE);
      this.vao = gl.createVertexArray();
      this.vbo = gl.createBuffer();
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.srcTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.fbos = [new Fbo(gl, 4, 4), new Fbo(gl, 4, 4)];
      this.w = 0;
      this.h = 0;
      this.ready = true;
      return true;
    } catch (_) {
      this.ready = false;
      this.gl = null;
      return false;
    }
  };

  GpuEnhancer.prototype._upload = function (source) {
    var gl = this.gl;
    var w = Math.floor(source.naturalWidth || source.videoWidth || source.width || 0);
    var h = Math.floor(source.naturalHeight || source.videoHeight || source.height || 0);
    if (w <= 0 || h <= 0) {
      throw new Error("Dimensi sumber media 0x0 saat unggah tekstur WebGL2.");
    }

    var maxTex = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096, 4096);
    var uploadSource = source;
    if (w > maxTex || h > maxTex) {
      var scale = maxTex / Math.max(w, h);
      w = Math.max(1, Math.floor(w * scale));
      h = Math.max(1, Math.floor(h * scale));
      var tmp = document.createElement("canvas");
      tmp.width = w;
      tmp.height = h;
      var tctx = tmp.getContext("2d");
      tctx.imageSmoothingEnabled = true;
      tctx.imageSmoothingQuality = "high";
      tctx.drawImage(source, 0, 0, w, h);
      uploadSource = tmp;
    }

    if (this.w !== w || this.h !== h) {
      this.w = w;
      this.h = h;
      this.fbos[0].resize(w, h);
      this.fbos[1].resize(w, h);
    }
    gl.bindTexture(gl.TEXTURE_2D, this.srcTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, uploadSource);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    return { w: w, h: h };
  };

  GpuEnhancer.prototype._draw = function (prog, uniforms, target) {
    var gl = this.gl;
    gl.useProgram(prog);
    gl.bindVertexArray(this.vao);
    if (target) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo);
      gl.viewport(0, 0, target.w, target.h);
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.w, this.h);
    }
    var keys = Object.keys(uniforms);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var v = uniforms[k];
      var loc = gl.getUniformLocation(prog, k);
      if (!loc || v === undefined || v === null) continue;
      if (typeof v === "object" && v.tex !== undefined) {
        gl.activeTexture(gl.TEXTURE0 + v.unit);
        gl.bindTexture(gl.TEXTURE_2D, v.tex);
        gl.uniform1i(loc, v.unit);
      } else if (Array.isArray(v) && v.length === 2) {
        gl.uniform2fv(loc, v);
      } else {
        gl.uniform1f(loc, Number(v) || 0);
      }
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindVertexArray(null);
  };

  GpuEnhancer.prototype.process = function (source, params, targetCanvas) {
    if (!source || !targetCanvas) {
      throw new Error("Source atau targetCanvas kosong pada UpscaleGpuEnhancer.process.");
    }
    var p = params && typeof params === "object" ? params : {};
    var srcW = Math.floor(source.naturalWidth || source.videoWidth || source.width || 0);
    var srcH = Math.floor(source.naturalHeight || source.videoHeight || source.height || 0);
    if (srcW <= 0 || srcH <= 0) {
      throw new Error("Dimensi sumber media tidak valid (" + srcW + "x" + srcH + ").");
    }

    if (!this.init()) {
      if (targetCanvas.width !== srcW) targetCanvas.width = srcW;
      if (targetCanvas.height !== srcH) targetCanvas.height = srcH;
      var fallbackCtx = targetCanvas.getContext("2d");
      fallbackCtx.drawImage(source, 0, 0, srcW, srcH);
      return false;
    }

    try {
      var dims = this._upload(source);
      var w = dims.w;
      var h = dims.h;
      var f0 = this.fbos[0];
      var f1 = this.fbos[1];
      var raw = this.srcTex;
      var texel = [1 / w, 1 / h];
      var cur = raw;

      if ((Number(p.denoise) || 0) > 0) {
        this._draw(this.progs.denoise, {
          uTex: { tex: cur, unit: 0 },
          uTexel: texel,
          uStrength: Number(p.denoise) || 0
        }, f0);
        cur = f0.tex;
      }

      var outFbo = cur === raw ? f0 : f1;
      this._draw(this.progs.enhance, {
        uOrig: { tex: raw, unit: 0 },
        uTex: { tex: cur, unit: 1 },
        uTexel: texel,
        sharpen: Number(p.sharpen) || 0,
        unsharpAmount: Number(p.unsharpAmount) || 0,
        unsharpRadius: Number(p.unsharpRadius) || 0,
        brightness: Number(p.brightness) || 0,
        contrast: p.contrast !== undefined ? Number(p.contrast) : 1,
        shadowsVal: Number(p.shadows) || 0,
        hueShift: Number(p.hue) || 0,
        saturationShift: p.saturation !== undefined ? Number(p.saturation) : 1
      }, outFbo);
      cur = outFbo.tex;

      if (this.canvas.width !== w) this.canvas.width = w;
      if (this.canvas.height !== h) this.canvas.height = h;
      this._draw(this.progs.copy, { uTex: { tex: cur, unit: 0 } }, null);

      if (targetCanvas.width !== w) targetCanvas.width = w;
      if (targetCanvas.height !== h) targetCanvas.height = h;
      var ctx = targetCanvas.getContext("2d");
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(this.canvas, 0, 0);
      return true;
    } catch (err) {
      console.warn("[UpscaleGpuEnhancer] WebGL processing error, using fallback:", err);
      if (targetCanvas.width !== srcW) targetCanvas.width = srcW;
      if (targetCanvas.height !== srcH) targetCanvas.height = srcH;
      var ctx2 = targetCanvas.getContext("2d");
      ctx2.drawImage(source, 0, 0, srcW, srcH);
      return false;
    }
  };

  window.UpscaleGpuEnhancer = GpuEnhancer;
  window.AwanUpscaleEngine = GpuEnhancer;
})();

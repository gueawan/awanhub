let tfLoadError = null;
try {
  importScripts("./tf.min.js");
} catch (e) {
  tfLoadError = e;
}

class WorkerImage {
  constructor(width, height, data = new Uint8Array(width * height * 4)) {
    this.width = width;
    this.height = height;
    this.data = data;
  }

  getImageCrop(x, y, image, x1, y1, x2, y2) {
    x = Math.round(x);
    y = Math.round(y);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    x2 = Math.round(x2);
    y2 = Math.round(y2);
    const width = x2 - x1;
    const height = y2 - y1;
    for (let j = 0; j < height; j++) {
      const destIndex = (y + j) * this.width * 4 + x * 4;
      const srcIndex = (y1 + j) * image.width * 4 + x1 * 4;
      try {
        this.data.set(
          image.data.subarray(srcIndex, srcIndex + width * 4),
          destIndex
        );
      } catch (err) {
        console.error("getImageCrop error diagnostic:", {
          destImage: { width: this.width, height: this.height, dataLength: this.data.length },
          srcImage: { width: image.width, height: image.height, dataLength: image.data.length },
          params: { x, y, x1, y1, x2, y2, width, j },
          indices: { destIndex, srcIndex, subarrayLength: width * 4 }
        });
        throw err;
      }
    }
  }

  padToTileSize(tileSize) {
    let newWidth = this.width;
    let newHeight = this.height;
    if (this.width < tileSize) {
      newWidth = tileSize;
    }
    if (this.height < tileSize) {
      newHeight = tileSize;
    }
    if (newWidth === this.width && newHeight === this.height) {
      return;
    }
    const newData = new Uint8Array(newWidth * newHeight * 4);
    for (let y = 0; y < this.height; y++) {
      const srcStart = y * this.width * 4;
      const destStart = y * newWidth * 4;
      newData.set(
        this.data.subarray(srcStart, srcStart + this.width * 4),
        destStart
      );
    }
    if (newWidth > this.width) {
      const rightColumnIndex = (this.width - 1) * 4;
      for (let y = 0; y < this.height; y++) {
        const destRowStart = y * newWidth * 4;
        const srcPixelIndex = y * this.width * 4 + rightColumnIndex;
        const padPixel = this.data.subarray(srcPixelIndex, srcPixelIndex + 4);
        for (let x = this.width; x < newWidth; x++) {
          const destPixelIndex = destRowStart + x * 4;
          newData.set(padPixel, destPixelIndex);
        }
      }
    }
    if (newHeight > this.height) {
      const bottomRowStart = (this.height - 1) * newWidth * 4;
      const bottomRow = newData.subarray(
        bottomRowStart,
        bottomRowStart + newWidth * 4
      );
      for (let y = this.height; y < newHeight; y++) {
        const destRowStart = y * newWidth * 4;
        newData.set(bottomRow, destRowStart);
      }
    }
    this.width = newWidth;
    this.height = newHeight;
    this.data = newData;
  }

  cropToOriginalSize(width, height) {
    const newData = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      const srcStart = y * this.width * 4;
      const destStart = y * width * 4;
      newData.set(
        this.data.subarray(srcStart, srcStart + width * 4),
        destStart
      );
    }
    this.width = width;
    this.height = height;
    this.data = newData;
  }
}

function isModelNchw(activeModel) {
  try {
    const inp = activeModel && activeModel.inputs && activeModel.inputs[0];
    const shape = inp && inp.shape;
    if (Array.isArray(shape) && shape.length === 4 && shape[1] === 3 && shape[3] !== 3) {
      return true;
    }
  } catch (_) {}
  return false;
}

function img2tensor(image, activeModel, inputScale255) {
  const rgba = tf.tensor3d(image.data, [image.height, image.width, 4], "int32");
  const rgb = rgba.slice([0, 0, 0], [-1, -1, 3]);
  let floatRgb = rgb.toFloat();
  if (!inputScale255) {
    const scaled = floatRgb.div(255);
    floatRgb.dispose();
    floatRgb = scaled;
  }
  let tensor;
  if (isModelNchw(activeModel)) {
    const nchw = floatRgb.transpose([2, 0, 1]);
    tensor = nchw.expandDims(0);
    nchw.dispose();
  } else {
    tensor = floatRgb.expandDims(0);
  }
  rgba.dispose();
  rgb.dispose();
  floatRgb.dispose();
  return tensor;
}

async function tensor2img(tensor) {
  let working = tensor;
  let shouldDisposeWorking = false;
  if (working.shape && working.shape.length === 4 && working.shape[1] === 3 && working.shape[3] !== 3) {
    working = working.transpose([0, 2, 3, 1]);
    shouldDisposeWorking = true;
  }

  const shape = working.shape;
  const height = shape[1];
  const width = shape[2];

  let maxVal = 1;
  try {
    const maxTensor = working.max();
    const maxArr = await maxTensor.data();
    maxVal = maxArr[0];
    maxTensor.dispose();
  } catch (_) {
    maxVal = 1;
  }
  const needsMul255 = Number.isFinite(maxVal) && maxVal <= 1.5;

  const rgba = tf.tidy(() => {
    let rgb = working.reshape([height, width, 3]);
    if (needsMul255) {
      rgb = rgb.mul(255);
    }
    const rgbInt = rgb.clipByValue(0, 255).cast("int32");
    const alpha = tf.fill([height, width, 1], 255, "int32");
    return tf.concat([rgbInt, alpha], 2);
  });

  if (shouldDisposeWorking) {
    working.dispose();
  }
  tensor.dispose();

  const data = await rgba.data();
  rgba.dispose();

  const uint8Data = new Uint8Array(data);
  const image = new WorkerImage(width, height, uint8Data);
  return image;
}

async function loadTfModelAuto(url) {
  try {
    const graphModel = await tf.loadGraphModel(url);
    return { model: graphModel, kind: "graph" };
  } catch (graphErr) {
    try {
      const layersModel = await tf.loadLayersModel(url);
      return { model: layersModel, kind: "layers" };
    } catch (_) {
      throw graphErr;
    }
  }
}

async function upscale(image, model, alpha = false, inputScale255 = false) {
  const result = tf.tidy(() => {
    const tensor = img2tensor(image, model, inputScale255);
    let predictRes = model.predict(tensor);
    if (Array.isArray(predictRes)) {
      predictRes = predictRes[0];
    }
    if (alpha) {
      predictRes = tf.greater(predictRes, 0.5);
    }
    return predictRes;
  });
  const resultImage = await tensor2img(result);
  return resultImage;
}

let isBackendInitialized = false;
let cachedModel = null;
let cachedModelName = "";
let cachedModelKind = "graph";

self.addEventListener("message", async (e) => {
  const { data } = e;

  if (tfLoadError || typeof tf === "undefined") {
    self.postMessage({
      alertmsg: "Gagal memuat runtime TensorFlow.js untuk AI Upscaler: " + (tfLoadError ? tfLoadError.message : "tf tidak tersedia"),
      info: "Error: TFJS tidak tersedia."
    });
    return;
  }

  const GITHUB_AI_MODELS_BASE = "https://raw.githubusercontent.com/gueawan/ai-models/main/";
  const isEsrgan = data?.model_type === "esrgan" || data?.model === "esrgan_medium_4x";
  const isSpan = !isEsrgan && (data?.model_type === "span" || data?.model === "span4x_128" || data?.model === "nomos_uni");
  const tileSz = data?.tile_size || (isEsrgan ? 64 : 128);

  let model_url = "";
  let model_name = "";
  let model_label = "SPAN 4x";

  if (isEsrgan) {
    model_url = `/assets/models/esrgan_medium_4x/model.json`;
    model_name = `esrgan-medium-4x`;
    model_label = "ESRGAN Medium 4x";
  } else if (isSpan) {
    model_url = `/assets/models/span4x_${tileSz}/model.json`;
    model_name = `span-nomosuni-4x-${tileSz}`;
    model_label = `SPAN 4x (tile ${tileSz})`;
  } else if (data?.model_type === "realesrgan") {
    model_url = `/realesrgan/${data?.model}-${tileSz}/model.json`;
    model_name = `realesrgan-${data?.model}-${tileSz}`;
    model_label = "Real-ESRGAN";
  } else {
    model_url = `/realcugan/${data?.factor}x-${data?.denoise}-${tileSz}/model.json`;
    model_name = `realcugan-${data?.factor}x-${data?.denoise}-${tileSz}`;
    model_label = "Real-CUGAN";
  }

  const absolute_model_url = self.location.origin + model_url;

  if (!isBackendInitialized) {
    self.postMessage({ info: "Menyiapkan backend TensorFlow.js..." });

    try {
      const safeSetFlag = (name, value) => {
        try {
          if (tf.env().flags && name in tf.env().flags) {
            tf.env().set(name, value);
          }
        } catch (err) {
          console.warn(`Could not set TFJS flag ${name}:`, err);
        }
      };

      await tf.ready();

      self.postMessage({ info: `TFJS siap. Mengatur backend ke ${data?.backend || "webgl"}...` });

      safeSetFlag("CHECK_COMPUTATION_FOR_ERRORS", false);
      safeSetFlag("WEBGL_VERSION", 2);
      safeSetFlag("WEBGL_FORCE_F16_TEXTURES", true);
      safeSetFlag("WEBGL_FORCE_F16_OPERATOR", false);
      safeSetFlag("WEBGL_PACK", true);
      safeSetFlag("WEBGL_EXP_CONV", true);
      safeSetFlag("WEBGL_PACK_BINARY_OPERATIONS", true);
      safeSetFlag("WEBGL_PACK_IMAGE_OPERATIONS", true);
      safeSetFlag("WEBGL_LAZILY_UNPACK", true);

      let backendSelected = false;
      const targetBackend = data?.backend || "webgl";
      try {
        backendSelected = await tf.setBackend(targetBackend);
      } catch (beErr) {
        console.warn(`[UpscaleWorker] Failed to set ${targetBackend} backend:`, beErr);
      }

      if (!backendSelected) {
        try {
          console.warn("[UpscaleWorker] Falling back to CPU backend in worker...");
          backendSelected = await tf.setBackend("cpu");
        } catch (cpuErr) {
          console.error("[UpscaleWorker] Failed to set CPU backend fallback:", cpuErr);
        }
      }

      if (!backendSelected) {
        self.postMessage({
          alertmsg: `Backend ${targetBackend} belum didukung oleh browser perangkat ini.`,
          info: `Error: ${targetBackend} tidak didukung.`
        });
        return;
      }

      isBackendInitialized = true;
      self.postMessage({ info: `Backend aktif: ${tf.getBackend()}. Memuat model ${model_label}...` });
    } catch (err) {
      self.postMessage({
        alertmsg: `Gagal menyiapkan backend TFJS: ${err.message}`,
        info: `Error: ${err.message}`
      });
      return;
    }
  }

  let model;
  let modelKind = cachedModelKind;
  if (cachedModel && cachedModelName === model_name) {
    model = cachedModel;
  } else {
    if (cachedModel) {
      try {
        cachedModel.dispose();
      } catch (err) {
        console.warn("Error disposing cached model:", err);
      }
      cachedModel = null;
      cachedModelName = "";
    }

    try {
      const cachedLoaded = await loadTfModelAuto(`indexeddb://${model_name}`);
      model = cachedLoaded.model;
      modelKind = cachedLoaded.kind;
      self.postMessage({ info: `Model ${model_label} dimuat dari cache IndexedDB.` });
    } catch (_) {
      self.postMessage({ info: `Mengunduh bobot model ${model_label}...` });

      const urlsToTry = isEsrgan
        ? [
            `${GITHUB_AI_MODELS_BASE}esrgan_medium_4x/model.json`,
            `${self.location.origin}/assets/models/esrgan_medium_4x/model.json`
          ]
        : isSpan
        ? [
            `${GITHUB_AI_MODELS_BASE}span4x_${tileSz}/model.json`,
            `${self.location.origin}/assets/models/span4x_${tileSz}/model.json`
          ]
        : [
            `${GITHUB_AI_MODELS_BASE}${model_url.replace(/^\/+/, "")}`,
            `${self.location.origin}/assets/models/${model_url.replace(/^\/+/, "")}`,
            absolute_model_url
          ];

      let loadedModel = null;
      let loadedKind = "graph";
      let lastErr = null;

      for (const targetUrl of urlsToTry) {
        try {
          self.postMessage({ info: `Mengunduh model: ${targetUrl}` });
          const loadPromise = loadTfModelAuto(targetUrl);
          const timeoutPromise = new Promise((_, rej) => setTimeout(() => rej(new Error(`Timeout memuat dari ${targetUrl}`)), 45000));
          const res = await Promise.race([loadPromise, timeoutPromise]);
          loadedModel = res.model;
          loadedKind = res.kind;
          try {
            await loadedModel.save(`indexeddb://${model_name}`);
            self.postMessage({ info: `Model ${model_label} disimpan ke cache IndexedDB.` });
          } catch (_) {}
          break;
        } catch (fetchErr) {
          lastErr = fetchErr;
        }
      }

      if (!loadedModel) {
        self.postMessage({
          alertmsg: `Gagal mengunduh bobot model ${model_label}. Detail: ${lastErr ? lastErr.message : "Kesalahan jaringan"}`,
          error: lastErr ? lastErr.message : "Network error"
        });
        return;
      }

      model = loadedModel;
      modelKind = loadedKind;
    }

    cachedModel = model;
    cachedModelName = model_name;
    cachedModelKind = modelKind;
  }

  if (!model) {
    self.postMessage({ alertmsg: "Model AI gagal dimuat." });
    return;
  }

  const inputScale255 = isEsrgan && modelKind === "layers";
  const input = new WorkerImage(data.width, data.height, new Uint8Array(data.input));
  const width_ori = input.width;
  const height_ori = input.height;
  input.padToTileSize(tileSz);

  let withPadding = false;
  if (input.width !== width_ori || input.height !== height_ori) {
    withPadding = true;
  }

  let hasAlpha = Boolean(data.hasAlpha);
  function sendprogress(progress) {
    if (hasAlpha) {
      self.postMessage({
        progress: progress,
        info: `Memproses Alpha ${progress.toFixed(1)}%`
      });
    } else {
      self.postMessage({
        progress: progress,
        info: `Memproses ${model_label} ${progress.toFixed(1)}%`
      });
    }
  }

  async function enlargeImageWithFixedInput(
    activeModel,
    inputImg,
    factor = 4,
    tile_size = 128,
    margin = 8
  ) {
    const width = inputImg.width;
    const height = inputImg.height;
    const output = new WorkerImage(width * factor, height * factor);

    const step = Math.max(8, tile_size - 2 * margin);
    const num_x = Math.ceil(width / step);
    const num_y = Math.ceil(height / step);
    const total = num_x * num_y;
    let current = 0;
    const yieldEvery = tile_size <= 64 ? 1 : 3;

    for (let y = 0; y < height; y += step) {
      const tile_h = Math.min(step, height - y);
      const src_y1 = Math.max(0, y - margin);
      const src_y2 = Math.min(height, y + tile_h + margin);
      const crop_top = (y - src_y1) * factor;

      for (let x = 0; x < width; x += step) {
        const tile_w = Math.min(step, width - x);
        const src_x1 = Math.max(0, x - margin);
        const src_x2 = Math.min(width, x + tile_w + margin);
        const crop_left = (x - src_x1) * factor;

        const tile_src_w = src_x2 - src_x1;
        const tile_src_h = src_y2 - src_y1;

        const tile = new WorkerImage(tile_src_w, tile_src_h);
        tile.getImageCrop(0, 0, inputImg, src_x1, src_y1, src_x2, src_y2);

        tile.padToTileSize(tile_size);

        const scaled = await upscale(tile, activeModel, hasAlpha, inputScale255);

        scaled.cropToOriginalSize(tile_src_w * factor, tile_src_h * factor);

        output.getImageCrop(
          x * factor,
          y * factor,
          scaled,
          crop_left,
          crop_top,
          crop_left + tile_w * factor,
          crop_top + tile_h * factor
        );

        current++;
        const progress = (current / total) * 100;
        sendprogress(progress);

        if (current % yieldEvery === 0) {
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    }

    return output;
  }

  const factor = data?.factor || 4;
  const min_lap = data?.min_lap || 8;

  let output;
  try {
    output = await enlargeImageWithFixedInput(
      model,
      input,
      factor,
      tileSz,
      min_lap
    );
  } catch (err) {
    self.postMessage({ alertmsg: `Upscale runtime error (${model_label}): ${err.toString()}` });
    return;
  }

  if (withPadding) {
    output.cropToOriginalSize(width_ori * factor, height_ori * factor);
  }

  await new Promise((resolve) => setTimeout(resolve, 10));

  self.postMessage(
    {
      progress: 100,
      done: true,
      output: output.data.buffer,
      info: "Processing complete"
    },
    [output.data.buffer]
  );
});

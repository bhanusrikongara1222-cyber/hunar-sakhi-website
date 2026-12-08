// Hunar Sakhi - Interactive Browser Prototype Demo (try.html only)

document.addEventListener("DOMContentLoaded", () => {
  initDemo();
});

function initDemo() {
  const cameraInput = document.getElementById("product-photo-camera");
  const galleryInput = document.getElementById("product-photo-gallery");
  const photoError = document.getElementById("photo-error");
  const previewWrap = document.getElementById("photo-preview-wrap");
  const previewImg = document.getElementById("photo-preview-img");
  const photoFileName = document.getElementById("photo-file-name");

  const langSelect = document.getElementById("caption-language");
  const sampleBtn = document.getElementById("sample-details-btn");
  const voiceSupportNote = document.getElementById("voice-support-note");

  const typeInput = document.getElementById("product-type");
  const materialInput = document.getElementById("product-material");
  const sizeInput = document.getElementById("product-size");
  const priceInput = document.getElementById("product-price");
  const typeError = document.getElementById("product-type-error");
  const priceError = document.getElementById("price-error");

  const generateBtn = document.getElementById("generate-btn");
  const loadingBox = document.getElementById("demo-loading");
  const loadingText = document.getElementById("demo-loading-text");
  const generateError = document.getElementById("generate-error");

  const resultSection = document.getElementById("step-4");
  const resultCanvas = document.getElementById("result-canvas");
  const resultCaption = document.getElementById("result-caption");
  const resultStatus = document.getElementById("result-status");

  const listenBtn = document.getElementById("listen-btn");
  const copyBtn = document.getElementById("copy-btn");
  const downloadBtn = document.getElementById("download-btn");
  const whatsappBtn = document.getElementById("whatsapp-btn");
  const resetBtn = document.getElementById("reset-btn");

  // Photo studio & comparison elements
  const compareStage = document.getElementById("compare-stage");
  const compareTabs = Array.from(document.querySelectorAll(".compare-tab"));
  const compareSlider = document.getElementById("compare-slider");
  const compareDivider = document.getElementById("compare-divider");
  const enhanceEnabledInput = document.getElementById("enhance-enabled");
  const resetPhotoBtn = document.getElementById("reset-photo-btn");
  const aspectButtons = Array.from(document.querySelectorAll("[data-aspect]"));
  const bgButtons = Array.from(document.querySelectorAll("[data-bg]"));
  const zoomInput = document.getElementById("ctrl-zoom");
  const panXInput = document.getElementById("ctrl-pan-x");
  const panYInput = document.getElementById("ctrl-pan-y");
  const brightnessInput = document.getElementById("ctrl-brightness");
  const contrastInput = document.getElementById("ctrl-contrast");
  const sharpnessInput = document.getElementById("ctrl-sharpness");
  const lightingInput = document.getElementById("ctrl-lighting");
  const bgRemoveInput = document.getElementById("ctrl-bg-remove");
  const bgToleranceWrap = document.getElementById("bg-tolerance-wrap");
  const bgToleranceInput = document.getElementById("ctrl-bg-tol");

  const valZoom = document.getElementById("val-zoom");
  const valPanX = document.getElementById("val-pan-x");
  const valPanY = document.getElementById("val-pan-y");
  const valBrightness = document.getElementById("val-brightness");
  const valContrast = document.getElementById("val-contrast");
  const valSharpness = document.getElementById("val-sharpness");
  const valLighting = document.getElementById("val-lighting");
  const valBgTol = document.getElementById("val-bg-tol");

  const micButtons = Array.from(document.querySelectorAll(".mic-btn"));

  let loadedImage = null;
  let cutoutImage = null;
  let cutoutBounds = null;
  let cutoutSourceImg = null;
  let activeRecognition = null;
  let loadingTimers = [];

  const BG_REMOVAL_CDN = "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm";
  const BG_REMOVAL_TIMEOUT_MS = 35000;
  let bgRemovalFnPromise = null;

  const enhancedCanvas = document.createElement("canvas");
  const originalCanvas = document.createElement("canvas");

  const DEFAULT_PHOTO_STATE = {
    enhanceEnabled: true,
    aspect: "1:1",
    zoom: 100,
    panX: 0,
    panY: 0,
    brightness: 8,
    contrast: 12,
    sharpness: 35,
    lighting: 30,
    bgStyle: "beige",
    bgRemove: true,
    bgTolerance: 28,
    viewMode: "after",
    splitPos: 50
  };

  let photoState = { ...DEFAULT_PHOTO_STATE };
  let renderPending = false;

  const langLocaleMap = {
    te: "te-IN",
    en: "en-IN",
    hi: "hi-IN"
  };

  // Step 1: Photo selection (camera or gallery) and instant preview
  function handlePhotoSelect(sourceInput, otherInput) {
    photoError.textContent = "";
    generateError.textContent = "";

    const file = sourceInput.files && sourceInput.files[0];
    if (!file) {
      if (!otherInput.files || !otherInput.files[0]) {
        loadedImage = null;
        cutoutImage = null;
        cutoutBounds = null;
        cutoutSourceImg = null;
        previewWrap.classList.remove("visible");
      }
      return;
    }

    otherInput.value = "";

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        loadedImage = img;
        cutoutImage = null;
        cutoutBounds = null;
        cutoutSourceImg = null;
        previewImg.src = event.target.result;
        photoFileName.textContent = file.name;
        previewWrap.classList.add("visible");
        if (resultSection.classList.contains("visible")) {
          renderStudioComparison();
        }
      };
      img.onerror = () => {
        loadedImage = null;
        cutoutImage = null;
        cutoutBounds = null;
        cutoutSourceImg = null;
        previewWrap.classList.remove("visible");
        photoError.textContent = "Could not read that image file. Please try another photo.";
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  }

  cameraInput.addEventListener("change", () => handlePhotoSelect(cameraInput, galleryInput));
  galleryInput.addEventListener("change", () => handlePhotoSelect(galleryInput, cameraInput));

  // Step 2: Sample details button
  sampleBtn.addEventListener("click", () => {
    typeInput.value = "Handloom cotton saree";
    materialInput.value = "Cotton";
    sizeInput.value = "6.3 metres";
    priceInput.value = "Rs. 1200";
    clearFieldValidation();
    generateError.textContent = "";
  });

  // Step 2: Web Speech API voice input
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    micButtons.forEach((btn) => btn.classList.add("is-hidden"));
    voiceSupportNote.textContent = "Voice input is not supported in this browser, so typing works directly in every box.";
  } else {
    micButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetId = btn.getAttribute("data-target");
        const targetInput = document.getElementById(targetId);
        if (!targetInput) return;

        if (activeRecognition) {
          activeRecognition.stop();
          activeRecognition = null;
          resetMicStates();
          return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = langLocaleMap[langSelect.value] || "en-IN";
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        activeRecognition = recognition;
        btn.classList.add("is-listening");
        btn.setAttribute("aria-pressed", "true");
        btn.textContent = "Listening";
        voiceSupportNote.textContent = "Listening now. Please speak clearly.";

        recognition.onresult = (event) => {
          const transcript = event.results[0][0].transcript.trim();
          if (transcript) {
            targetInput.value = transcript;
            clearFieldValidation();
          }
        };

        recognition.onerror = () => {
          voiceSupportNote.textContent = "Could not capture voice input. Please try again or type your answer.";
        };

        recognition.onend = () => {
          activeRecognition = null;
          resetMicStates();
          voiceSupportNote.textContent = "Tap a Mic button to speak in your selected language, or type directly into any box.";
        };

        recognition.start();
      });
    });
  }

  function resetMicStates() {
    micButtons.forEach((btn) => {
      btn.classList.remove("is-listening");
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "Mic";
    });
  }

  function clearFieldValidation() {
    typeError.textContent = "";
    priceError.textContent = "";
    typeInput.classList.remove("is-invalid");
    priceInput.classList.remove("is-invalid");
  }

  [typeInput, priceInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (input.classList.contains("is-invalid")) {
        validateInputs();
      }
    });
  });

  function validateInputs() {
    let valid = true;
    photoError.textContent = "";
    clearFieldValidation();

    if (!loadedImage) {
      photoError.textContent = "Please add a product photo first.";
      valid = false;
    }

    if (typeInput.value.trim().length < 2) {
      typeError.textContent = "Please enter the product type.";
      typeInput.classList.add("is-invalid");
      valid = false;
    }

    if (priceInput.value.trim().length < 1) {
      priceError.textContent = "Please enter the price.";
      priceInput.classList.add("is-invalid");
      valid = false;
    }

    return valid;
  }

  async function loadBgRemovalFn() {
    if (!bgRemovalFnPromise) {
      bgRemovalFnPromise = import(BG_REMOVAL_CDN)
        .then((mod) => {
          const fn = mod.removeBackground || mod.default;
          if (typeof fn !== "function") {
            throw new Error("removeBackground export not found");
          }
          return fn;
        })
        .catch((err) => {
          bgRemovalFnPromise = null;
          throw err;
        });
    }
    return bgRemovalFnPromise;
  }

  function imageToResizedBlob(img, maxDim = 1600) {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxDim / Math.max(natW, natH));
    const w = Math.max(1, Math.round(natW * scale));
    const h = Math.max(1, Math.round(natH * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(img, 0, 0, w, h);
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Could not encode image blob"));
        },
        "image/png"
      );
    });
  }

  function blobToImage(blob) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Could not decode cutout image"));
      };
      img.src = url;
    });
  }

  function getOpaqueBounds(img) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, w, h);

    let minX = w;
    let minY = h;
    let maxX = -1;
    let maxY = -1;

    for (let y = 0; y < h; y++) {
      const rowOffset = y * w * 4;
      for (let x = 0; x < w; x++) {
        if (data[rowOffset + x * 4 + 3] > 20) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    if (maxX < minX || maxY < minY) {
      return { x: 0, y: 0, w, h };
    }
    return {
      x: minX,
      y: minY,
      w: maxX - minX + 1,
      h: maxY - minY + 1
    };
  }

  async function removeBackgroundInBrowser(img) {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error("Background removal timed out")), BG_REMOVAL_TIMEOUT_MS);
    });

    const workPromise = (async () => {
      const removeBackground = await loadBgRemovalFn();
      const inputBlob = await imageToResizedBlob(img);
      const resultBlob = await removeBackground(inputBlob, {
        output: { format: "image/png" }
      });
      const resultImg = await blobToImage(resultBlob);
      const bounds = getOpaqueBounds(resultImg);
      return { resultImg, bounds };
    })();

    return Promise.race([workPromise, timeoutPromise]);
  }

  // Step 3: Create listing
  generateBtn.addEventListener("click", async () => {
    generateError.textContent = "";
    resultStatus.textContent = "";
    resultStatus.classList.remove("is-error");

    if (!validateInputs()) {
      generateError.textContent = "Please add a photo, product type, and price before creating your listing.";
      if (!loadedImage) {
        cameraInput.focus();
      } else if (typeInput.classList.contains("is-invalid")) {
        typeInput.focus();
      } else {
        priceInput.focus();
      }
      return;
    }

    const currentImg = loadedImage;
    clearLoadingTimers();
    generateBtn.disabled = true;
    loadingBox.classList.add("visible");
    loadingText.textContent = "Cleaning your photo...";

    let usedFallback = false;

    if (photoState.bgRemove && cutoutSourceImg !== currentImg) {
      try {
        const { resultImg, bounds } = await removeBackgroundInBrowser(currentImg);
        if (loadedImage !== currentImg) {
          return;
        }
        cutoutImage = resultImg;
        cutoutBounds = bounds;
        cutoutSourceImg = currentImg;
      } catch (err) {
        console.warn("Background removal failed or timed out, falling back to standard enhancement:", err);
        cutoutImage = null;
        cutoutBounds = null;
        cutoutSourceImg = null;
        usedFallback = true;
      }
    }

    if (loadedImage !== currentImg) {
      return;
    }

    renderStudioComparison();
    resultCaption.value = buildCaption({
      lang: langSelect.value,
      type: typeInput.value.trim(),
      material: materialInput.value.trim(),
      size: sizeInput.value.trim(),
      price: priceInput.value.trim()
    });

    if (usedFallback) {
      resultStatus.textContent = "Background removal was unavailable, so standard studio enhancement was applied.";
    }

    loadingBox.classList.remove("visible");
    generateBtn.disabled = false;
    resultSection.classList.add("visible");
    resultSection.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
  });

  function clearLoadingTimers() {
    loadingTimers.forEach((id) => clearTimeout(id));
    loadingTimers = [];
  }

  function getCanvasDimensions(img, aspect) {
    const natW = img.naturalWidth || img.width || 1080;
    const natH = img.naturalHeight || img.height || 1080;
    if (aspect === "1:1") return { width: 1080, height: 1080 };
    if (aspect === "4:5") return { width: 960, height: 1200 };
    if (aspect === "4:3") return { width: 1080, height: 810 };
    const maxSide = 1080;
    if (natW >= natH) {
      return { width: maxSide, height: Math.max(320, Math.round((natH / natW) * maxSide)) };
    }
    return { width: Math.max(320, Math.round((natW / natH) * maxSide)), height: maxSide };
  }

  function computeImagePlacement(img, frameW, frameH, state) {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const baseScale = Math.max(frameW / natW, frameH / natH);
    const scale = baseScale * (state.zoom / 100);
    const drawW = natW * scale;
    const drawH = natH * scale;
    const maxPanX = Math.max(0, (drawW - frameW) / 2);
    const maxPanY = Math.max(0, (drawH - frameH) / 2);
    const drawX = (frameW - drawW) / 2 + (state.panX / 100) * maxPanX;
    const drawY = (frameH - drawH) / 2 + (state.panY / 100) * maxPanY;
    return { drawX, drawY, drawW, drawH };
  }

  // Client-side plain-background removal (edge-seeded BFS flood fill with 1px alpha feather)
  function removePlainBackground(imageData, tolerance) {
    const { width, height, data } = imageData;
    const total = width * height;
    const visited = new Uint8Array(total);
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    // Sample border pixels to estimate plain background colour
    const borderSamples = [];
    const stepX = Math.max(1, Math.floor(width / 24));
    const stepY = Math.max(1, Math.floor(height / 24));
    for (let x = 0; x < width; x += stepX) {
      borderSamples.push(x, (height - 1) * width + x);
    }
    for (let y = 0; y < height; y += stepY) {
      borderSamples.push(y * width, y * width + (width - 1));
    }

    let seedR = 0;
    let seedG = 0;
    let seedB = 0;
    for (let i = 0; i < borderSamples.length; i++) {
      const idx = borderSamples[i] * 4;
      seedR += data[idx];
      seedG += data[idx + 1];
      seedB += data[idx + 2];
    }
    seedR /= borderSamples.length;
    seedG /= borderSamples.length;
    seedB /= borderSamples.length;

    const tolSq = (tolerance * 2.2) * (tolerance * 2.2);
    const localTolSq = (tolerance * 1.45) * (tolerance * 1.45);
    const maxDriftSq = (tolerance * 2.8) * (tolerance * 2.8);

    function tryEnqueue(pos, refR, refG, refB) {
      if (visited[pos]) return;
      const p4 = pos * 4;
      const drSeed = data[p4] - seedR;
      const dgSeed = data[p4 + 1] - seedG;
      const dbSeed = data[p4 + 2] - seedB;
      const distSeedSq = drSeed * drSeed + dgSeed * dgSeed + dbSeed * dbSeed;

      const drLoc = data[p4] - refR;
      const dgLoc = data[p4 + 1] - refG;
      const dbLoc = data[p4 + 2] - refB;
      const distLocSq = drLoc * drLoc + dgLoc * dgLoc + dbLoc * dbLoc;

      if (distSeedSq <= tolSq || (distLocSq <= localTolSq && distSeedSq <= maxDriftSq)) {
        visited[pos] = 1;
        bgMask[pos] = 1;
        queue[tail++] = pos;
      }
    }

    for (let x = 0; x < width; x++) {
      tryEnqueue(x, seedR, seedG, seedB);
      tryEnqueue((height - 1) * width + x, seedR, seedG, seedB);
    }
    for (let y = 1; y < height - 1; y++) {
      tryEnqueue(y * width, seedR, seedG, seedB);
      tryEnqueue(y * width + (width - 1), seedR, seedG, seedB);
    }

    while (head < tail) {
      const pos = queue[head++];
      const p4 = pos * 4;
      const r = data[p4];
      const g = data[p4 + 1];
      const b = data[p4 + 2];
      const x = pos % width;
      const y = (pos - x) / width;

      if (x > 0) tryEnqueue(pos - 1, r, g, b);
      if (x < width - 1) tryEnqueue(pos + 1, r, g, b);
      if (y > 0) tryEnqueue(pos - width, r, g, b);
      if (y < height - 1) tryEnqueue(pos + width, r, g, b);
    }

    // Apply transparency and 1px soft edge feathering
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pos = y * width + x;
        const p4 = pos * 4;
        if (bgMask[pos]) {
          data[p4 + 3] = 0;
        } else {
          let bgNeighbors = 0;
          if (x > 0 && bgMask[pos - 1]) bgNeighbors++;
          if (x < width - 1 && bgMask[pos + 1]) bgNeighbors++;
          if (y > 0 && bgMask[pos - width]) bgNeighbors++;
          if (y < height - 1 && bgMask[pos + width]) bgNeighbors++;
          if (bgNeighbors > 0) {
            data[p4 + 3] = Math.round(255 * (1 - bgNeighbors * 0.16));
          }
        }
      }
    }
  }

  // Pixel-level tone, lighting, and unsharp-mask enhancement preserving natural product colours
  function applyPixelEnhancements(imageData, state) {
    const { width, height, data } = imageData;
    const total = data.length;

    const brightnessOffset = state.brightness * 1.4;
    const contrastFactor = 1 + state.contrast / 100;
    const lightingAmount = (state.lighting / 100) * 0.48;

    // 1. Luminance-preserving shadow lift + brightness & contrast
    for (let i = 0; i < total; i += 4) {
      if (data[i + 3] === 0) continue;

      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];

      if (lightingAmount > 0) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const lift = 1 + lightingAmount * (1 - lum) * (1 - lum);
        r *= lift;
        g *= lift;
        b *= lift;
      }

      r = (r - 128) * contrastFactor + 128 + brightnessOffset;
      g = (g - 128) * contrastFactor + 128 + brightnessOffset;
      b = (b - 128) * contrastFactor + 128 + brightnessOffset;

      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    // 2. Unsharp-mask 3x3 sharpening convolution
    if (state.sharpness > 0) {
      const amount = (state.sharpness / 100) * 0.75;
      const copy = new Uint8ClampedArray(data);
      const stride = width * 4;

      for (let y = 1; y < height - 1; y++) {
        const row = y * stride;
        for (let x = 1; x < width - 1; x++) {
          const idx = row + x * 4;
          if (copy[idx + 3] === 0) continue;

          for (let c = 0; c < 3; c++) {
            const center = copy[idx + c];
            const neighbors =
              copy[idx - 4 + c] +
              copy[idx + 4 + c] +
              copy[idx - stride + c] +
              copy[idx + stride + c];
            const sharpened = center + amount * (4 * center - neighbors);
            data[idx + c] = sharpened < 0 ? 0 : sharpened > 255 ? 255 : sharpened;
          }
        }
      }
    }
  }

  function drawStudioBackground(ctx, width, height, bgStyle) {
    if (bgStyle === "white" || bgStyle === "none") {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, width, height);
      return;
    }
    const grad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      width * 0.08,
      width * 0.5,
      height * 0.5,
      width * 0.85
    );
    grad.addColorStop(0, "#FCF9F4");
    grad.addColorStop(1, "#EFE5D8");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function renderStudioComparison() {
    if (!loadedImage) return;

    const { width, height } = getCanvasDimensions(loadedImage, photoState.aspect);
    const useAiCutout = Boolean(cutoutImage && cutoutBounds && photoState.bgRemove);
    const hasFrame = !useAiCutout && photoState.bgStyle !== "none";
    const pad = useAiCutout
      ? Math.round(Math.min(width, height) * 0.11)
      : hasFrame
        ? Math.round(Math.min(width, height) * 0.065)
        : 0;
    const frameW = width - pad * 2;
    const frameH = height - pad * 2;
    const cornerRadius = hasFrame ? 24 : 0;

    // 1. Render unenhanced Original Canvas (Before view)
    originalCanvas.width = width;
    originalCanvas.height = height;
    const origCtx = originalCanvas.getContext("2d");
    origCtx.clearRect(0, 0, width, height);
    origCtx.fillStyle = "#EFECE7";
    origCtx.fillRect(0, 0, width, height);

    origCtx.save();
    if (cornerRadius > 0) {
      drawRoundedRect(origCtx, pad, pad, frameW, frameH, cornerRadius);
      origCtx.clip();
    }
    const origPad = useAiCutout ? 0 : pad;
    const origFrameW = useAiCutout ? width : frameW;
    const origFrameH = useAiCutout ? height : frameH;
    const placement = computeImagePlacement(loadedImage, origFrameW, origFrameH, photoState);
    origCtx.drawImage(
      loadedImage,
      origPad + placement.drawX,
      origPad + placement.drawY,
      placement.drawW,
      placement.drawH
    );
    origCtx.restore();

    // 2. Render Enhanced Canvas
    enhancedCanvas.width = width;
    enhancedCanvas.height = height;
    const enhCtx = enhancedCanvas.getContext("2d");
    enhCtx.clearRect(0, 0, width, height);
    drawStudioBackground(enhCtx, width, height, photoState.bgStyle);

    if (useAiCutout) {
      const { x: bx, y: by, w: bw, h: bh } = cutoutBounds;
      const baseScale = Math.min(frameW / bw, frameH / bh);
      const scale = baseScale * (photoState.zoom / 100);
      const drawW = Math.max(1, Math.round(bw * scale));
      const drawH = Math.max(1, Math.round(bh * scale));
      const maxPanX = Math.max(width * 0.25, Math.abs(drawW - frameW) / 2);
      const maxPanY = Math.max(height * 0.25, Math.abs(drawH - frameH) / 2);
      const drawX = Math.round((width - drawW) / 2 + (photoState.panX / 100) * maxPanX);
      const drawY = Math.round((height - drawH) / 2 + (photoState.panY / 100) * maxPanY);

      const productCanvas = document.createElement("canvas");
      productCanvas.width = drawW;
      productCanvas.height = drawH;
      const pCtx = productCanvas.getContext("2d");
      pCtx.drawImage(cutoutImage, bx, by, bw, bh, 0, 0, drawW, drawH);

      if (photoState.enhanceEnabled) {
        try {
          const imgData = pCtx.getImageData(0, 0, drawW, drawH);
          applyPixelEnhancements(imgData, photoState);
          pCtx.putImageData(imgData, 0, 0);
        } catch {
          // Fallback if pixel access is restricted
        }
      }

      // Soft ground shadow beneath the cut-out product
      const shadowCx = drawX + drawW / 2;
      const shadowCy = Math.min(height - pad * 0.35, drawY + drawH - Math.max(6, drawH * 0.02));
      const shadowRx = Math.max(40, drawW * 0.38);
      const shadowRy = Math.max(12, Math.min(36, drawH * 0.055));

      enhCtx.save();
      enhCtx.translate(shadowCx, shadowCy);
      enhCtx.scale(1, shadowRy / shadowRx);
      const shadowGrad = enhCtx.createRadialGradient(0, 0, shadowRx * 0.1, 0, 0, shadowRx);
      shadowGrad.addColorStop(0, "rgba(44, 34, 30, 0.20)");
      shadowGrad.addColorStop(0.55, "rgba(44, 34, 30, 0.09)");
      shadowGrad.addColorStop(1, "rgba(44, 34, 30, 0)");
      enhCtx.fillStyle = shadowGrad;
      enhCtx.beginPath();
      enhCtx.arc(0, 0, shadowRx, 0, Math.PI * 2);
      enhCtx.fill();
      enhCtx.restore();

      // Subtle product drop shadow
      enhCtx.save();
      enhCtx.shadowColor = "rgba(44, 34, 30, 0.14)";
      enhCtx.shadowBlur = 24;
      enhCtx.shadowOffsetX = 0;
      enhCtx.shadowOffsetY = 10;
      enhCtx.drawImage(productCanvas, drawX, drawY);
      enhCtx.restore();

      drawDisplayCanvas();
      return;
    }

    // Fallback enhancement path (when background removal failed, timed out, or is disabled)
    const productCanvas = document.createElement("canvas");
    productCanvas.width = frameW;
    productCanvas.height = frameH;
    const pCtx = productCanvas.getContext("2d");
    pCtx.drawImage(
      loadedImage,
      placement.drawX,
      placement.drawY,
      placement.drawW,
      placement.drawH
    );

    if (photoState.enhanceEnabled) {
      try {
        const imgData = pCtx.getImageData(0, 0, frameW, frameH);
        applyPixelEnhancements(imgData, photoState);
        pCtx.putImageData(imgData, 0, 0);
      } catch {
        // Fallback if pixel access is restricted
      }
    }

    const isWhiteBg = photoState.bgStyle === "white";

    if (hasFrame) {
      enhCtx.save();
      enhCtx.shadowColor = "rgba(44, 34, 30, 0.14)";
      enhCtx.shadowBlur = 30;
      enhCtx.shadowOffsetX = 0;
      enhCtx.shadowOffsetY = 12;
      enhCtx.fillStyle = isWhiteBg ? "#FFFFFF" : "#FAF6F0";
      drawRoundedRect(enhCtx, pad, pad, frameW, frameH, cornerRadius);
      enhCtx.fill();
      enhCtx.restore();
    }

    enhCtx.save();
    if (cornerRadius > 0) {
      drawRoundedRect(enhCtx, pad, pad, frameW, frameH, cornerRadius);
      enhCtx.clip();
    }
    enhCtx.drawImage(productCanvas, pad, pad);
    enhCtx.restore();

    if (hasFrame) {
      enhCtx.save();
      enhCtx.strokeStyle = isWhiteBg ? "#EBE7E2" : "#E4D8CA";
      enhCtx.lineWidth = 2;
      drawRoundedRect(enhCtx, pad, pad, frameW, frameH, cornerRadius);
      enhCtx.stroke();
      enhCtx.restore();
    }

    // 4. Present on visible #result-canvas according to viewMode
    drawDisplayCanvas();
  }

  function drawDisplayCanvas() {
    if (!loadedImage) return;
    const width = enhancedCanvas.width;
    const height = enhancedCanvas.height;

    resultCanvas.width = width;
    resultCanvas.height = height;
    const ctx = resultCanvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);

    if (photoState.viewMode === "before") {
      ctx.drawImage(originalCanvas, 0, 0);
    } else if (photoState.viewMode === "split") {
      const splitX = Math.round((photoState.splitPos / 100) * width);
      ctx.drawImage(enhancedCanvas, 0, 0);
      if (splitX > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, splitX, height);
        ctx.clip();
        ctx.drawImage(originalCanvas, 0, 0);
        ctx.restore();
      }
    } else {
      ctx.drawImage(enhancedCanvas, 0, 0);
    }

    compareStage.classList.remove("is-before", "is-after", "is-split");
    compareStage.classList.add(`is-${photoState.viewMode}`);
    compareDivider.style.left = `${photoState.splitPos}%`;
  }

  function scheduleStudioRender() {
    if (renderPending) return;
    renderPending = true;
    requestAnimationFrame(() => {
      renderPending = false;
      renderStudioComparison();
    });
  }

  function syncStudioControlsUI() {
    enhanceEnabledInput.checked = photoState.enhanceEnabled;
    zoomInput.value = String(photoState.zoom);
    panXInput.value = String(photoState.panX);
    panYInput.value = String(photoState.panY);
    brightnessInput.value = String(photoState.brightness);
    contrastInput.value = String(photoState.contrast);
    sharpnessInput.value = String(photoState.sharpness);
    lightingInput.value = String(photoState.lighting);
    bgRemoveInput.checked = photoState.bgRemove;
    bgToleranceInput.value = String(photoState.bgTolerance);
    bgToleranceWrap.hidden = true;

    valZoom.textContent = `${photoState.zoom}%`;
    valPanX.textContent = `${photoState.panX}%`;
    valPanY.textContent = `${photoState.panY}%`;
    valBrightness.textContent = photoState.brightness >= 0 ? `+${photoState.brightness}` : String(photoState.brightness);
    valContrast.textContent = photoState.contrast >= 0 ? `+${photoState.contrast}` : String(photoState.contrast);
    valSharpness.textContent = `${photoState.sharpness}%`;
    valLighting.textContent = `${photoState.lighting}%`;
    valBgTol.textContent = String(photoState.bgTolerance);

    aspectButtons.forEach((btn) => {
      const active = btn.getAttribute("data-aspect") === photoState.aspect;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    bgButtons.forEach((btn) => {
      const active = btn.getAttribute("data-bg") === photoState.bgStyle;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    compareTabs.forEach((tab) => {
      const active = tab.getAttribute("data-view") === photoState.viewMode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-pressed", String(active));
    });
    compareSlider.value = String(photoState.splitPos);
  }

  // Bind studio controls
  compareTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      photoState.viewMode = tab.getAttribute("data-view") || "after";
      syncStudioControlsUI();
      drawDisplayCanvas();
    });
  });

  compareSlider.addEventListener("input", () => {
    photoState.splitPos = Number(compareSlider.value);
    drawDisplayCanvas();
  });

  enhanceEnabledInput.addEventListener("change", () => {
    photoState.enhanceEnabled = enhanceEnabledInput.checked;
    scheduleStudioRender();
  });

  aspectButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      photoState.aspect = btn.getAttribute("data-aspect") || "1:1";
      syncStudioControlsUI();
      scheduleStudioRender();
    });
  });

  bgButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      photoState.bgStyle = btn.getAttribute("data-bg") || "beige";
      syncStudioControlsUI();
      scheduleStudioRender();
    });
  });

  [
    [zoomInput, "zoom", false],
    [panXInput, "panX", false],
    [panYInput, "panY", false],
    [brightnessInput, "brightness", true],
    [contrastInput, "contrast", true],
    [sharpnessInput, "sharpness", true],
    [lightingInput, "lighting", true],
    [bgToleranceInput, "bgTolerance", false]
  ].forEach(([el, key, autoEnableEnhance]) => {
    el.addEventListener("input", () => {
      photoState[key] = Number(el.value);
      if (autoEnableEnhance && !photoState.enhanceEnabled) {
        photoState.enhanceEnabled = true;
      }
      syncStudioControlsUI();
      scheduleStudioRender();
    });
  });

  bgRemoveInput.addEventListener("change", () => {
    photoState.bgRemove = bgRemoveInput.checked;
    syncStudioControlsUI();
    scheduleStudioRender();
  });

  resetPhotoBtn.addEventListener("click", () => {
    photoState = { ...DEFAULT_PHOTO_STATE };
    syncStudioControlsUI();
    scheduleStudioRender();
    resultStatus.classList.remove("is-error");
    resultStatus.textContent = "Photo adjustments reset to studio defaults.";
  });

  // Drag directly on canvas to reposition product (when not in split slider)
  let dragStart = null;
  resultCanvas.addEventListener("pointerdown", (e) => {
    if (photoState.viewMode === "split") return;
    dragStart = {
      x: e.clientX,
      y: e.clientY,
      panX: photoState.panX,
      panY: photoState.panY
    };
    resultCanvas.setPointerCapture(e.pointerId);
  });

  resultCanvas.addEventListener("pointermove", (e) => {
    if (!dragStart) return;
    const rect = resultCanvas.getBoundingClientRect();
    const dxPct = ((e.clientX - dragStart.x) / rect.width) * 180;
    const dyPct = ((e.clientY - dragStart.y) / rect.height) * 180;
    photoState.panX = Math.max(-100, Math.min(100, Math.round(dragStart.panX + dxPct)));
    photoState.panY = Math.max(-100, Math.min(100, Math.round(dragStart.panY + dyPct)));
    syncStudioControlsUI();
    scheduleStudioRender();
  });

  const endDrag = () => {
    dragStart = null;
  };
  resultCanvas.addEventListener("pointerup", endDrag);
  resultCanvas.addEventListener("pointercancel", endDrag);

  syncStudioControlsUI();

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Build caption strictly from entered details (no invented words)
  function buildCaption({ lang, type, material, size, price }) {
    const lines = [];

    if (lang === "te") {
      lines.push(type);
      if (material) lines.push(`మెటీరియల్: ${material}`);
      if (size) lines.push(`సైజు: ${size}`);
      lines.push(`ధర: ${price}`);
      return lines.join("\n");
    }

    if (lang === "hi") {
      lines.push(type);
      if (material) lines.push(`सामग्री: ${material}`);
      if (size) lines.push(`आकार: ${size}`);
      lines.push(`कीमत: ${price}`);
      return lines.join("\n");
    }

    lines.push(type);
    if (material) lines.push(`Material: ${material}`);
    if (size) lines.push(`Size: ${size}`);
    lines.push(`Price: ${price}`);
    return lines.join("\n");
  }

  // Step 4: Listen to caption
  function speakWithLoadedVoices(text, targetLang, voices) {
    const langPrefix = targetLang.split("-")[0];
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = targetLang;

    const matchingVoice = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));

    if (matchingVoice) {
      utterance.voice = matchingVoice;
      resultStatus.textContent = "Reading your caption aloud.";
    } else if (voices.length > 0 && langPrefix !== "en") {
      const englishVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en"));
      if (englishVoice) {
        utterance.voice = englishVoice;
      }
      utterance.lang = "en-IN";
      resultStatus.textContent = "A voice for the selected language is not available on this device, so the caption will be read in English.";
    } else {
      resultStatus.textContent = "Reading your caption aloud.";
    }

    window.speechSynthesis.speak(utterance);
  }

  listenBtn.addEventListener("click", () => {
    const text = resultCaption.value.trim();
    if (!text) return;

    resultStatus.classList.remove("is-error");

    if (!("speechSynthesis" in window)) {
      resultStatus.classList.add("is-error");
      resultStatus.textContent = "Audio playback is not supported in this browser.";
      return;
    }

    window.speechSynthesis.cancel();

    const targetLang = langLocaleMap[langSelect.value] || "en-IN";
    const voices = window.speechSynthesis.getVoices();

    if (voices.length > 0) {
      speakWithLoadedVoices(text, targetLang, voices);
      return;
    }

    let handled = false;
    const onVoicesReady = () => {
      if (handled) return;
      handled = true;
      window.speechSynthesis.removeEventListener("voiceschanged", onVoicesReady);
      speakWithLoadedVoices(text, targetLang, window.speechSynthesis.getVoices());
    };

    window.speechSynthesis.addEventListener("voiceschanged", onVoicesReady);
    setTimeout(onVoicesReady, 350);
  });

  // Step 4: Copy caption
  copyBtn.addEventListener("click", async () => {
    const text = resultCaption.value;
    if (!text) return;

    resultStatus.classList.remove("is-error");
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        resultCaption.select();
        document.execCommand("copy");
      }
      resultStatus.textContent = "Caption copied to your clipboard.";
    } catch {
      resultStatus.classList.add("is-error");
      resultStatus.textContent = "Could not copy automatically. Please select and copy the caption text.";
    }
  });

  // Step 4: Download enhanced PNG image (always exports enhancedCanvas, never Before/split view)
  downloadBtn.addEventListener("click", () => {
    if (!loadedImage) return;
    resultStatus.classList.remove("is-error");
    renderStudioComparison();
    enhancedCanvas.toBlob((blob) => {
      if (!blob) {
        resultStatus.classList.add("is-error");
        resultStatus.textContent = "Could not prepare the image download.";
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "hunar-sakhi-enhanced.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      resultStatus.textContent = "Enhanced image downloaded.";
    }, "image/png");
  });

  // Step 4: Share on WhatsApp (uses enhancedCanvas image when Web Share files is supported)
  whatsappBtn.addEventListener("click", () => {
    const text = resultCaption.value.trim();
    if (!text) return;
    resultStatus.classList.remove("is-error");

    if (!loadedImage) {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      return;
    }

    renderStudioComparison();
    enhancedCanvas.toBlob(async (blob) => {
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], "hunar-sakhi-enhanced.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              text
            });
            resultStatus.textContent = "Shared enhanced image and caption.";
            return;
          } catch (err) {
            if (err && err.name === "AbortError") {
              return;
            }
          }
        }
      }

      const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
      resultStatus.textContent = "Opened WhatsApp with your caption. Use Download image to attach the enhanced photo.";
    }, "image/png");
  });

  // Step 4: Start over
  resetBtn.addEventListener("click", () => {
    clearLoadingTimers();
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (activeRecognition) {
      activeRecognition.stop();
      activeRecognition = null;
      resetMicStates();
    }

    cameraInput.value = "";
    galleryInput.value = "";
    loadedImage = null;
    cutoutImage = null;
    cutoutBounds = null;
    cutoutSourceImg = null;
    previewImg.src = "";
    previewWrap.classList.remove("visible");

    photoState = { ...DEFAULT_PHOTO_STATE };
    syncStudioControlsUI();

    typeInput.value = "";
    materialInput.value = "";
    sizeInput.value = "";
    priceInput.value = "";
    photoError.textContent = "";
    clearFieldValidation();
    generateError.textContent = "";
    resultStatus.textContent = "";
    resultCaption.value = "";
    loadingBox.classList.remove("visible");
    generateBtn.disabled = false;
    resultSection.classList.remove("visible");

    const step1 = document.getElementById("step-1");
    if (step1) {
      step1.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    }
  });

  function getScrollBehavior() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  }
}

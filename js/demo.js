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

  const micButtons = Array.from(document.querySelectorAll(".mic-btn"));

  let loadedImage = null;
  let activeRecognition = null;
  let loadingTimers = [];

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
        previewImg.src = event.target.result;
        photoFileName.textContent = file.name;
        previewWrap.classList.add("visible");
      };
      img.onerror = () => {
        loadedImage = null;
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

  // Step 3: Create listing
  generateBtn.addEventListener("click", () => {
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

    clearLoadingTimers();
    generateBtn.disabled = true;
    loadingBox.classList.add("visible");
    loadingText.textContent = "Cleaning your photo";

    const t1 = setTimeout(() => {
      loadingText.textContent = "Writing your caption";
    }, 700);

    const t2 = setTimeout(() => {
      renderEnhancedPhoto(loadedImage, resultCanvas);
      resultCaption.value = buildCaption({
        lang: langSelect.value,
        type: typeInput.value.trim(),
        material: materialInput.value.trim(),
        size: sizeInput.value.trim(),
        price: priceInput.value.trim()
      });

      loadingBox.classList.remove("visible");
      generateBtn.disabled = false;
      resultSection.classList.add("visible");
      resultSection.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
    }, 1450);

    loadingTimers.push(t1, t2);
  });

  function clearLoadingTimers() {
    loadingTimers.forEach((id) => clearTimeout(id));
    loadingTimers = [];
  }

  // Canvas photo clean-up: square crop, brightness/contrast/saturation boost, cream card with soft shadow
  function renderEnhancedPhoto(img, canvas) {
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Cream card background
    ctx.fillStyle = "#FAF6F0";
    ctx.fillRect(0, 0, width, height);

    const cardPad = 48;
    const imgSize = width - cardPad * 2;
    const cornerRadius = 24;

    // Soft shadow for the product image card
    ctx.save();
    ctx.shadowColor = "rgba(44, 34, 30, 0.16)";
    ctx.shadowBlur = 28;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#FFFFFF";
    drawRoundedRect(ctx, cardPad, cardPad, imgSize, imgSize, cornerRadius);
    ctx.fill();
    ctx.restore();

    // Clip to rounded square and draw enhanced center-cropped image
    ctx.save();
    drawRoundedRect(ctx, cardPad, cardPad, imgSize, imgSize, cornerRadius);
    ctx.clip();

    const sourceSide = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
    const sx = ((img.naturalWidth || img.width) - sourceSide) / 2;
    const sy = ((img.naturalHeight || img.height) - sourceSide) / 2;

    const hasCtxFilter = "filter" in ctx && (() => {
      ctx.filter = "brightness(1.08) contrast(1.1) saturate(1.12)";
      return ctx.filter !== "none" && ctx.filter !== "";
    })();

    ctx.drawImage(img, sx, sy, sourceSide, sourceSide, cardPad, cardPad, imgSize, imgSize);
    ctx.restore();

    // Manual brightness and contrast boost fallback (e.g. Safari on iPhone)
    if (!hasCtxFilter) {
      try {
        const imageData = ctx.getImageData(cardPad, cardPad, imgSize, imgSize);
        const data = imageData.data;
        const contrastFactor = 1.1;
        const brightnessOffset = 10;
        for (let i = 0; i < data.length; i += 4) {
          data[i] = Math.min(255, Math.max(0, (data[i] - 128) * contrastFactor + 128 + brightnessOffset));
          data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * contrastFactor + 128 + brightnessOffset));
          data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * contrastFactor + 128 + brightnessOffset));
        }
        ctx.putImageData(imageData, cardPad, cardPad);
      } catch {
        // Ignore if pixel access is restricted
      }
    }

    // Subtle border around image
    ctx.save();
    ctx.strokeStyle = "#E4D8CA";
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, cardPad, cardPad, imgSize, imgSize, cornerRadius);
    ctx.stroke();
    ctx.restore();

    // Prototype enhancement label on the cream card
    ctx.save();
    ctx.fillStyle = "#7A6C65";
    ctx.font = "600 22px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Prototype enhancement", width / 2, height - 34);
    ctx.restore();
  }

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

  // Build caption strictly from entered details
  function buildCaption({ lang, type, material, size, price }) {
    const lines = [];

    if (lang === "te") {
      lines.push(`హస్తకళా ఉత్పత్తి: ${type}`);
      if (material) lines.push(`మెటీరియల్: ${material}`);
      if (size) lines.push(`సైజు: ${size}`);
      lines.push(`ధర: ${price}`);
      lines.push("ఆర్డర్ కోసం లేదా వివరాల కోసం సందేశం పంపండి.");
      lines.push("#Handmade #WomenArtisans #HunarSakhi");
      return lines.join("\n");
    }

    if (lang === "hi") {
      lines.push(`हस्तनिर्मित उत्पाद: ${type}`);
      if (material) lines.push(`सामग्री: ${material}`);
      if (size) lines.push(`आकार: ${size}`);
      lines.push(`कीमत: ${price}`);
      lines.push("ऑर्डर करने या अधिक जानकारी के लिए संदेश भेजें।");
      lines.push("#Handmade #WomenArtisans #HunarSakhi");
      return lines.join("\n");
    }

    lines.push(`Handcrafted ${type}`);
    if (material) lines.push(`Material: ${material}`);
    if (size) lines.push(`Size: ${size}`);
    lines.push(`Price: ${price}`);
    lines.push("Message directly to order or ask for details.");
    lines.push("#Handmade #WomenArtisans #HunarSakhi");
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

  // Step 4: Download PNG image
  downloadBtn.addEventListener("click", () => {
    resultStatus.classList.remove("is-error");
    resultCanvas.toBlob((blob) => {
      if (!blob) {
        resultStatus.classList.add("is-error");
        resultStatus.textContent = "Could not prepare the image download.";
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "hunar-sakhi-listing.png";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      resultStatus.textContent = "Enhanced image downloaded.";
    }, "image/png");
  });

  // Step 4: Share on WhatsApp
  whatsappBtn.addEventListener("click", () => {
    const text = resultCaption.value.trim();
    if (!text) return;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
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
    previewImg.src = "";
    previewWrap.classList.remove("visible");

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

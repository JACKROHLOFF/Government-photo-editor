(() => {
  const MM_PER_INCH = 25.4;
  const DPI = 600;

  const PHOTO_WIDTH_MM = 50;
  const PHOTO_HEIGHT_MM = 70;
  const HEAD_MIN_MM = 31;
  const HEAD_MAX_MM = 36;
  const HEAD_MID_MM = 33.5;
  const CHIN_Y_MM = 40.5;

  const PHOTO_WIDTH_PX = Math.round((PHOTO_WIDTH_MM / MM_PER_INCH) * DPI);
  const PHOTO_HEIGHT_PX = Math.round((PHOTO_HEIGHT_MM / MM_PER_INCH) * DPI);

  const SHEET_WIDTH_IN = 6;
  const SHEET_HEIGHT_IN = 4;
  const SHEET_WIDTH_PX = SHEET_WIDTH_IN * DPI;
  const SHEET_HEIGHT_PX = SHEET_HEIGHT_IN * DPI;

  const SCALE_MIN_PCT = 25;
  const SCALE_MAX_PCT = 400;

  const canvas = document.getElementById("photoCanvas");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("overlay");
  const callouts = document.getElementById("callouts");
  const stage = document.getElementById("stage");
  const emptyState = document.getElementById("emptyState");
  const fileInput = document.getElementById("fileInput");

  const scaleSlider = document.getElementById("scaleSlider");
  const rotateSlider = document.getElementById("rotateSlider");
  const opacitySlider = document.getElementById("opacitySlider");
  const overlayToggle = document.getElementById("overlayToggle");
  const scaleValue = document.getElementById("scaleValue");
  const rotateValue = document.getElementById("rotateValue");
  const opacityValue = document.getElementById("opacityValue");
  const fitBtn = document.getElementById("fitBtn");
  const resetBtn = document.getElementById("resetBtn");
  const jpegBtn = document.getElementById("jpegBtn");
  const pngBtn = document.getElementById("pngBtn");
  const sheetBtn = document.getElementById("sheetBtn");

  const editor = {
    image: null,
    offsetX: 0,
    offsetY: 0,
    scale: 1,
    fitScale: 1,
    rotation: 0,
  };

  const drag = {
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
  };

  canvas.width = PHOTO_WIDTH_PX;
  canvas.height = PHOTO_HEIGHT_PX;

  function mmX(mm) {
    return (mm / PHOTO_WIDTH_MM) * PHOTO_WIDTH_PX;
  }

  function mmY(mm) {
    return (mm / PHOTO_HEIGHT_MM) * PHOTO_HEIGHT_PX;
  }

  function buildOverlay() {
    const minCrownY = CHIN_Y_MM - HEAD_MIN_MM;
    const maxCrownY = CHIN_Y_MM - HEAD_MAX_MM;
    const midCrownY = CHIN_Y_MM - HEAD_MID_MM;
    const ovalCy = (midCrownY + CHIN_Y_MM) / 2;
    const ovalRy = HEAD_MID_MM / 2;
    const ovalRx = 12;
    const bandMidY = (maxCrownY + minCrownY) / 2;
    const shoulderY = 61;

    overlay.innerHTML = `
      <rect x="0" y="0" width="50" height="70" fill="none" stroke="#1aa7c4" stroke-width="0.35" />
      <line x1="25" y1="1.5" x2="25" y2="68.5" stroke="#1aa7c4" stroke-width="0.18" stroke-dasharray="0.8 0.7" />
      <rect x="7" y="${maxCrownY}" width="36" height="${HEAD_MAX_MM - HEAD_MIN_MM}" fill="#1aa7c4" fill-opacity="0.14" />
      <line x1="5" y1="${maxCrownY}" x2="45" y2="${maxCrownY}" stroke="#1aa7c4" stroke-width="0.3" />
      <line x1="5" y1="${minCrownY}" x2="45" y2="${minCrownY}" stroke="#1aa7c4" stroke-width="0.3" />
      <line x1="2.2" y1="${maxCrownY}" x2="2.2" y2="${minCrownY}" stroke="#1aa7c4" stroke-width="0.28" />
      <line x1="2.2" y1="${maxCrownY}" x2="3.4" y2="${maxCrownY}" stroke="#1aa7c4" stroke-width="0.28" />
      <line x1="2.2" y1="${minCrownY}" x2="3.4" y2="${minCrownY}" stroke="#1aa7c4" stroke-width="0.28" />
      <line x1="3" y1="${CHIN_Y_MM}" x2="47" y2="${CHIN_Y_MM}" stroke="#c2410c" stroke-width="0.35" />
      <ellipse cx="25" cy="${ovalCy}" rx="${ovalRx}" ry="${ovalRy}" fill="none" stroke="#1aa7c4" stroke-width="0.22" />
      <path d="M8 56 Q25 66 42 56" fill="none" stroke="#1aa7c4" stroke-width="0.22" />
      <g font-family="Avenir Next, Segoe UI, sans-serif" font-size="1.7" font-weight="700">
        <rect x="10.2" y="${bandMidY - 1.7}" width="29.6" height="2.5" rx="0.35" fill="#ffffff" fill-opacity="0.88" />
        <text x="25" y="${bandMidY + 0.25}" fill="#0e6d82" text-anchor="middle">TOP OF SKULL — not the hair</text>
        <rect x="13.4" y="${CHIN_Y_MM + 0.45}" width="23.2" height="2.5" rx="0.35" fill="#ffffff" fill-opacity="0.88" />
        <text x="25" y="${CHIN_Y_MM + 2.4}" fill="#9a3412" text-anchor="middle">BOTTOM OF CHIN</text>
        <rect x="26.4" y="1.15" width="16.6" height="2.4" rx="0.35" fill="#ffffff" fill-opacity="0.88" />
        <text x="27" y="2.95" fill="#0e6d82" text-anchor="start">CENTER OF FACE</text>
        <rect x="13.6" y="63.15" width="22.8" height="2.5" rx="0.35" fill="#ffffff" fill-opacity="0.88" />
        <text x="25" y="65.1" fill="#0e6d82" text-anchor="middle">BOTH SHOULDERS</text>
      </g>
    `;

    const tops = {
      band: `${(bandMidY / PHOTO_HEIGHT_MM) * 100}%`,
      center: `${(ovalCy / PHOTO_HEIGHT_MM) * 100}%`,
      chin: `${(CHIN_Y_MM / PHOTO_HEIGHT_MM) * 100}%`,
      shoulders: `${(shoulderY / PHOTO_HEIGHT_MM) * 100}%`,
    };
    for (const node of callouts.querySelectorAll(".callout")) {
      node.style.top = tops[node.dataset.line];
    }
  }

  function fitScaleFor(image) {
    return Math.min(PHOTO_WIDTH_PX / image.width, PHOTO_HEIGHT_PX / image.height);
  }

  function setControlsEnabled(enabled) {
    scaleSlider.disabled = !enabled;
    rotateSlider.disabled = !enabled;
    fitBtn.disabled = !enabled;
    resetBtn.disabled = !enabled;
    jpegBtn.disabled = !enabled;
    pngBtn.disabled = !enabled;
    sheetBtn.disabled = !enabled;
  }

  function updateScaleUi() {
    const pct = Math.round((editor.scale / editor.fitScale) * 100);
    scaleSlider.value = String(Math.min(SCALE_MAX_PCT, Math.max(SCALE_MIN_PCT, pct)));
    scaleValue.textContent = `${pct}%`;
  }

  function drawPhoto(targetCtx, width, height) {
    targetCtx.save();
    targetCtx.fillStyle = "#ffffff";
    targetCtx.fillRect(0, 0, width, height);
    if (!editor.image) {
      targetCtx.restore();
      return;
    }

    const scaleX = width / PHOTO_WIDTH_PX;
    const scaleY = height / PHOTO_HEIGHT_PX;
    targetCtx.translate(
      width / 2 + editor.offsetX * scaleX,
      height / 2 + editor.offsetY * scaleY
    );
    targetCtx.rotate((editor.rotation * Math.PI) / 180);
    targetCtx.scale(editor.scale * scaleX, editor.scale * scaleY);
    targetCtx.drawImage(
      editor.image,
      -editor.image.width / 2,
      -editor.image.height / 2
    );
    targetCtx.restore();
  }

  function render() {
    drawPhoto(ctx, PHOTO_WIDTH_PX, PHOTO_HEIGHT_PX);
  }

  function resetTransform(keepRotation = false) {
    if (!editor.image) return;
    editor.fitScale = fitScaleFor(editor.image);
    editor.scale = editor.fitScale * 0.92;
    editor.offsetX = 0;
    editor.offsetY = 0;
    if (!keepRotation) {
      editor.rotation = 0;
      rotateSlider.value = "0";
      rotateValue.textContent = "0°";
    }
    updateScaleUi();
    render();
  }

  function fitToFrame() {
    if (!editor.image) return;
    editor.fitScale = fitScaleFor(editor.image);
    editor.scale = editor.fitScale;
    editor.offsetX = 0;
    editor.offsetY = 0;
    updateScaleUi();
    render();
  }

  function loadImageFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      editor.image = image;
      emptyState.classList.add("hidden");
      setControlsEnabled(true);
      resetTransform(false);
      stage.focus();
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
    };
    image.src = url;
  }

  function applyScalePercent(percent) {
    if (!editor.image) return;
    editor.scale = editor.fitScale * (percent / 100);
    updateScaleUi();
    render();
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      crc ^= bytes[i];
      for (let j = 0; j < 8; j += 1) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function writeUint32(view, offset, value) {
    view.setUint32(offset, value);
  }

  async function withJpegDpi(blob, dpi) {
    const buffer = new Uint8Array(await blob.arrayBuffer());
    if (buffer[0] !== 0xff || buffer[1] !== 0xd8) return blob;

    let i = 2;
    while (i + 9 < buffer.length) {
      if (buffer[i] !== 0xff) break;
      const marker = buffer[i + 1];
      if (marker === 0xda || marker === 0xd9) break;
      const length = (buffer[i + 2] << 8) | buffer[i + 3];
      if (marker === 0xe0) {
        const payload = i + 4;
        if (
          buffer[payload] === 0x4a &&
          buffer[payload + 1] === 0x46 &&
          buffer[payload + 2] === 0x49 &&
          buffer[payload + 3] === 0x46 &&
          buffer[payload + 4] === 0x00
        ) {
          const out = new Uint8Array(buffer);
          out[payload + 7] = 1;
          out[payload + 8] = (dpi >> 8) & 0xff;
          out[payload + 9] = dpi & 0xff;
          out[payload + 10] = (dpi >> 8) & 0xff;
          out[payload + 11] = dpi & 0xff;
          return new Blob([out], { type: "image/jpeg" });
        }
      }
      i += 2 + length;
    }
    return blob;
  }

  async function withPngDpi(blob, dpi) {
    const source = new Uint8Array(await blob.arrayBuffer());
    const pngSig = [137, 80, 78, 71, 13, 10, 26, 10];
    for (let i = 0; i < 8; i += 1) {
      if (source[i] !== pngSig[i]) return blob;
    }

    const ppm = Math.round(dpi / 0.0254);
    const physData = new Uint8Array(9);
    const physView = new DataView(physData.buffer);
    physView.setUint32(0, ppm);
    physView.setUint32(4, ppm);
    physData[8] = 1;
    const typeAndData = new Uint8Array(4 + 9);
    typeAndData.set([0x70, 0x48, 0x59, 0x73], 0);
    typeAndData.set(physData, 4);
    const crc = crc32(typeAndData);
    const chunk = new Uint8Array(4 + 13 + 4);
    const chunkView = new DataView(chunk.buffer);
    writeUint32(chunkView, 0, 9);
    chunk.set(typeAndData, 4);
    writeUint32(chunkView, 17, crc);

    let offset = 8;
    const chunks = [];
    let inserted = false;
    while (offset + 12 <= source.length) {
      const length = new DataView(source.buffer, source.byteOffset + offset, 4).getUint32(0);
      const type = String.fromCharCode(
        source[offset + 4],
        source[offset + 5],
        source[offset + 6],
        source[offset + 7]
      );
      const end = offset + 12 + length;
      if (type === "pHYs") {
        offset = end;
        continue;
      }
      chunks.push(source.subarray(offset, end));
      if (type === "IHDR" && !inserted) {
        chunks.push(chunk);
        inserted = true;
      }
      offset = end;
      if (type === "IEND") break;
    }

    const total = 8 + chunks.reduce((sum, part) => sum + part.length, 0);
    const out = new Uint8Array(total);
    out.set(source.subarray(0, 8), 0);
    let cursor = 8;
    for (const part of chunks) {
      out.set(part, cursor);
      cursor += part.length;
    }
    return new Blob([out], { type: "image/png" });
  }

  function canvasToBlob(sourceCanvas, type, quality) {
    return new Promise((resolve, reject) => {
      sourceCanvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not encode image"));
      }, type, quality);
    });
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderPhotoCanvas() {
    const output = document.createElement("canvas");
    output.width = PHOTO_WIDTH_PX;
    output.height = PHOTO_HEIGHT_PX;
    drawPhoto(output.getContext("2d"), PHOTO_WIDTH_PX, PHOTO_HEIGHT_PX);
    return output;
  }

  function mmPx(mm) {
    return Math.round((mm / MM_PER_INCH) * DPI);
  }

  function drawCropMarks(sheetCtx, x, y, w, h) {
    const gap = mmPx(1.6);
    const len = mmPx(5);
    sheetCtx.strokeStyle = "#111111";
    sheetCtx.lineWidth = 2;
    const corners = [
      [x, y, -1, -1],
      [x + w, y, 1, -1],
      [x, y + h, -1, 1],
      [x + w, y + h, 1, 1],
    ];
    sheetCtx.beginPath();
    for (const [cx, cy, dx, dy] of corners) {
      sheetCtx.moveTo(cx + dx * gap, cy);
      sheetCtx.lineTo(cx + dx * (gap + len), cy);
      sheetCtx.moveTo(cx, cy + dy * gap);
      sheetCtx.lineTo(cx, cy + dy * (gap + len));
    }
    sheetCtx.stroke();
  }

  function drawScaleBar(sheetCtx, x, y, lengthPx, label) {
    const tick = mmPx(2.2);
    sheetCtx.strokeStyle = "#222222";
    sheetCtx.fillStyle = "#222222";
    sheetCtx.lineWidth = 2;
    sheetCtx.beginPath();
    sheetCtx.moveTo(x, y - tick);
    sheetCtx.lineTo(x, y + tick);
    sheetCtx.moveTo(x, y);
    sheetCtx.lineTo(x + lengthPx, y);
    sheetCtx.moveTo(x + lengthPx, y - tick);
    sheetCtx.lineTo(x + lengthPx, y + tick);
    sheetCtx.stroke();
    sheetCtx.font = "28px sans-serif";
    sheetCtx.textAlign = "center";
    sheetCtx.textBaseline = "top";
    sheetCtx.fillText(label, x + lengthPx / 2, y + mmPx(1.2));
  }

  function renderSheetCanvas() {
    const photo = renderPhotoCanvas();
    const sheet = document.createElement("canvas");
    sheet.width = SHEET_WIDTH_PX;
    sheet.height = SHEET_HEIGHT_PX;
    const sheetCtx = sheet.getContext("2d");
    sheetCtx.fillStyle = "#ffffff";
    sheetCtx.fillRect(0, 0, sheet.width, sheet.height);

    const gap = mmPx(8);
    const totalWidth = PHOTO_WIDTH_PX * 2 + gap;
    const originX = Math.round((SHEET_WIDTH_PX - totalWidth) / 2);
    const originY = Math.round((SHEET_HEIGHT_PX - PHOTO_HEIGHT_PX) / 2);
    const positions = [originX, originX + PHOTO_WIDTH_PX + gap];

    sheetCtx.fillStyle = "#333333";
    sheetCtx.font = "32px sans-serif";
    sheetCtx.textAlign = "center";
    sheetCtx.textBaseline = "alphabetic";
    sheetCtx.fillText(
      "CVS 4×6  ·  borderless  ·  turn crop / zoom OFF  ·  no auto-enhance",
      SHEET_WIDTH_PX / 2,
      mmPx(8)
    );

    for (const x of positions) {
      sheetCtx.drawImage(photo, x, originY);
      sheetCtx.strokeStyle = "#111111";
      sheetCtx.lineWidth = 2;
      sheetCtx.strokeRect(x - 1, originY - 1, PHOTO_WIDTH_PX + 2, PHOTO_HEIGHT_PX + 2);
      drawCropMarks(sheetCtx, x, originY, PHOTO_WIDTH_PX, PHOTO_HEIGHT_PX);
    }

    const barY = originY + PHOTO_HEIGHT_PX + mmPx(7);
    drawScaleBar(
      sheetCtx,
      originX,
      barY,
      PHOTO_WIDTH_PX,
      "50 mm at CVS 4×6 size  ·  cut on the black boxes"
    );

    return sheet;
  }

  async function exportJpeg(filename, sourceCanvas) {
    const blob = await canvasToBlob(sourceCanvas, "image/jpeg", 0.95);
    downloadBlob(await withJpegDpi(blob, DPI), filename);
  }

  async function exportPng(filename, sourceCanvas) {
    const blob = await canvasToBlob(sourceCanvas, "image/png");
    downloadBlob(await withPngDpi(blob, DPI), filename);
  }

  buildOverlay();
  overlay.style.opacity = String(Number(opacitySlider.value) / 100);
  render();

  stage.addEventListener("dragover", (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  });

  stage.addEventListener("drop", (event) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    loadImageFile(file);
  });

  document.addEventListener("dragover", (event) => event.preventDefault());
  document.addEventListener("drop", (event) => {
    event.preventDefault();
    if (event.target === stage || stage.contains(event.target)) return;
    const file = event.dataTransfer.files[0];
    loadImageFile(file);
  });

  fileInput.addEventListener("change", () => {
    loadImageFile(fileInput.files[0]);
    fileInput.value = "";
  });

  stage.addEventListener("pointerdown", (event) => {
    if (!editor.image || event.target.closest(".empty-state")) return;
    drag.active = true;
    drag.pointerId = event.pointerId;
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    stage.classList.add("is-dragging");
    stage.setPointerCapture(event.pointerId);
  });

  stage.addEventListener("pointermove", (event) => {
    if (!drag.active || event.pointerId !== drag.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    editor.offsetX += (event.clientX - drag.lastX) * (PHOTO_WIDTH_PX / rect.width);
    editor.offsetY += (event.clientY - drag.lastY) * (PHOTO_HEIGHT_PX / rect.height);
    drag.lastX = event.clientX;
    drag.lastY = event.clientY;
    render();
  });

  function endDrag(event) {
    if (!drag.active || (event && event.pointerId !== drag.pointerId)) return;
    drag.active = false;
    drag.pointerId = null;
    stage.classList.remove("is-dragging");
  }

  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  stage.addEventListener(
    "wheel",
    (event) => {
      if (!editor.image) return;
      event.preventDefault();
      const factor = event.deltaY < 0 ? 1.06 : 1 / 1.06;
      const minScale = editor.fitScale * (SCALE_MIN_PCT / 100);
      const maxScale = editor.fitScale * (SCALE_MAX_PCT / 100);
      editor.scale = Math.min(maxScale, Math.max(minScale, editor.scale * factor));
      updateScaleUi();
      render();
    },
    { passive: false }
  );

  stage.addEventListener("keydown", (event) => {
    if (!editor.image) return;
    const step = event.shiftKey ? 10 : 1;
    const keys = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const delta = keys[event.key];
    if (!delta) return;
    event.preventDefault();
    editor.offsetX += delta[0];
    editor.offsetY += delta[1];
    render();
  });

  scaleSlider.addEventListener("input", () => {
    applyScalePercent(Number(scaleSlider.value));
  });

  rotateSlider.addEventListener("input", () => {
    editor.rotation = Number(rotateSlider.value);
    rotateValue.textContent = `${editor.rotation.toFixed(1).replace(/\.0$/, "")}°`;
    render();
  });

  overlayToggle.addEventListener("change", () => {
    const show = overlayToggle.checked;
    overlay.style.display = show ? "block" : "none";
    callouts.classList.toggle("is-hidden", !show);
  });

  opacitySlider.addEventListener("input", () => {
    const opacity = Number(opacitySlider.value);
    overlay.style.opacity = String(opacity / 100);
    opacityValue.textContent = `${opacity}%`;
  });

  fitBtn.addEventListener("click", fitToFrame);
  resetBtn.addEventListener("click", () => resetTransform(false));

  jpegBtn.addEventListener("click", async () => {
    await exportJpeg("citizenship-photo-50x70mm.jpg", renderPhotoCanvas());
  });

  pngBtn.addEventListener("click", async () => {
    await exportPng("citizenship-photo-50x70mm.png", renderPhotoCanvas());
  });

  sheetBtn.addEventListener("click", async () => {
    await exportJpeg("citizenship-cvs-4x6.jpg", renderSheetCanvas());
  });
})();

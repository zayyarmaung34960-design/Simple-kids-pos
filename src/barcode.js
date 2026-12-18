import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

// ============================================================================
// Simple Kids POS v2.0 — Universal Barcode Engine
// Supports:
//   - Wired USB (OTG), 2.4GHz Wireless Dongle, Bluetooth HID Scanners
//     (Xprinter, Sunmi, Newland, Netum, Syble, Eyoyo, Zebra, Honeywell,
//      Datalogic, Symbol, Munbyn, Rongta, Inateck, Tera, etc.)
//   - Phone / Tablet Rear Camera Offline Scanner (Single & Continuous Mode)
//   - Gallery Photo Barcode Scan & Torch / Flashlight Toggle
//   - Myanmar / Shan / Thai / Fullwidth Digit Auto-Normalization
//   - UPC-A (12-digit) <-> EAN-13 (leading-0 13-digit) Cross-Matching
//   - GS1 In-Store EAN-13 (202...) & Code 128B (ORD-... tickets) SVG Labels
//   - Optional Age/Size/Color (variant) & Expiry Date printing on Hang-Tags
// ============================================================================

const SCAN_PREFS_KEY = 'kids_scan_prefs_v2';

const DEFAULT_SCAN_PREFS = {
  soundEnabled: true,
  vibrateEnabled: true,
  speedMode: 'auto',     // 'fast' (55ms) | 'auto' (95ms) | 'slow' (175ms)
  autoFlushNoSuffix: true,
  continuousCamera: true,
  minBarcodeLen: 4
};

export function loadScanPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(SCAN_PREFS_KEY) || '{}');
    return { ...DEFAULT_SCAN_PREFS, ...saved };
  } catch (e) {
    return { ...DEFAULT_SCAN_PREFS };
  }
}

export function saveScanPrefs(patch) {
  const next = { ...loadScanPrefs(), ...patch };
  try {
    localStorage.setItem(SCAN_PREFS_KEY, JSON.stringify(next));
  } catch (e) {
    console.warn('saveScanPrefs:', e);
  }
  return next;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function containsMyanmarDigits(raw) {
  return /[\u1040-\u1049\u1090-\u1099]/.test(String(raw || ''));
}

function normalizeChar(ch) {
  const code = ch.charCodeAt(0);
  if (code >= 0x1040 && code <= 0x1049) return String(code - 0x1040);
  if (code >= 0x1090 && code <= 0x1099) return String(code - 0x1090);
  if (code >= 0x0e50 && code <= 0x0e59) return String(code - 0x0e50);
  if (code >= 0xff10 && code <= 0xff19) return String(code - 0xff10);
  return ch;
}

export function normalizeBarcode(raw) {
  if (raw === null || raw === undefined) return '';
  let s = String(raw);
  s = s.replace(/[\u200B-\u200D\uFEFF\x00-\x1F\x7F]/g, '').trim();
  s = s.replace(/^\][A-Za-z][0-9]/, '');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    out += normalizeChar(s[i]);
  }
  return out.trim();
}

export function looksLikeBarcode(raw) {
  const code = normalizeBarcode(raw);
  if (code.length < 4 || code.length > 48) return false;
  if (/^\d{6,18}$/.test(code)) return true;
  if (/^[A-Za-z0-9\-_.]{6,32}$/.test(code) && /\d/.test(code) && !/\s/.test(code)) return true;
  return false;
}

export function computeEAN13CheckDigit(first12) {
  const s = String(first12 || '');
  if (!/^\d{12}$/.test(s)) return null;
  let total = 0;
  for (let i = 0; i < 12; i++) {
    total += Number(s[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return String((10 - (total % 10)) % 10);
}

export function isValidEAN13(code) {
  const c = normalizeBarcode(code);
  if (!/^\d{13}$/.test(c)) return false;
  return computeEAN13CheckDigit(c.slice(0, 12)) === c[12];
}

export function isValidUPCA(code) {
  const c = normalizeBarcode(code);
  if (!/^\d{12}$/.test(c)) return false;
  let odd = 0;
  let even = 0;
  for (let i = 0; i < 11; i++) {
    if (i % 2 === 0) odd += Number(c[i]);
    else even += Number(c[i]);
  }
  const cd = String((10 - ((odd * 3 + even) % 10)) % 10);
  return cd === c[11];
}

export function isValidEAN8(code) {
  const c = normalizeBarcode(code);
  if (!/^\d{8}$/.test(c)) return false;
  let total = 0;
  for (let i = 0; i < 7; i++) {
    total += Number(c[i]) * (i % 2 === 0 ? 3 : 1);
  }
  const cd = String((10 - (total % 10)) % 10);
  return cd === c[7];
}

export function detectBarcodeFormat(raw) {
  const code = normalizeBarcode(raw);
  if (/^\d{13}$/.test(code)) return { format: 'EAN-13', validCheckDigit: isValidEAN13(code) };
  if (/^\d{12}$/.test(code)) return { format: 'UPC-A', validCheckDigit: isValidUPCA(code) };
  if (/^\d{8}$/.test(code)) return { format: 'EAN-8', validCheckDigit: isValidEAN8(code) };
  if (/^\d+$/.test(code)) return { format: 'Numeric', validCheckDigit: null };
  return { format: 'Code 128 / QR', validCheckDigit: null };
}

export function barcodeMatches(storedRaw, scannedRaw) {
  const a = normalizeBarcode(storedRaw).toUpperCase();
  const b = normalizeBarcode(scannedRaw).toUpperCase();
  if (!a || !b) return false;
  if (a === b) return true;
  if (/^\d{12}$/.test(a) && /^\d{13}$/.test(b) && `0${a}` === b) return true;
  if (/^\d{13}$/.test(a) && /^\d{12}$/.test(b) && a === `0${b}`) return true;
  return false;
}

export function findItemByBarcode(inventory, branchId, rawCode) {
  const clean = normalizeBarcode(rawCode);
  if (!clean) return null;
  const list = Array.isArray(inventory) ? inventory : [];
  return list.find((it) => it.branchId === branchId && it.barcode && barcodeMatches(it.barcode, clean)) || null;
}

// Separate GS1 in-store prefix (202) prevents collision with Grocery (200) & Bag (201)
export function generateInternalBarcode(existingInventory, prefix = '202') {
  const safePrefix = /^\d{3}$/.test(prefix) ? prefix : '202';
  const used = new Set(
    (Array.isArray(existingInventory) ? existingInventory : [])
      .map((i) => normalizeBarcode(i.barcode))
      .filter(Boolean)
  );
  let maxSeq = 0;
  used.forEach((c) => {
    if (c.length === 13 && c.startsWith(safePrefix) && /^\d+$/.test(c)) {
      const seq = Number(c.slice(3, 12));
      if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
    }
  });
  let nextSeq = maxSeq + 1;
  for (let tries = 0; tries < 5000; tries++) {
    const first12 = safePrefix + String(nextSeq).padStart(9, '0');
    const cd = computeEAN13CheckDigit(first12);
    const candidate = first12 + cd;
    if (!used.has(candidate)) return candidate;
    nextSeq += 1;
  }
  const fallback12 = safePrefix + String(Date.now()).slice(-9);
  return fallback12 + computeEAN13CheckDigit(fallback12);
}

let audioCtx = null;

export function unlockScanAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  } catch (e) {}
}

function beepTone(freq, durationMs, delayMs = 0, volume = 0.22, wave = 'sine') {
  try {
    if (!audioCtx) unlockScanAudio();
    if (!audioCtx) return;
    const now = audioCtx.currentTime + delayMs / 1000;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  } catch (e) {}
}

export function playScanSound(type = 'ok') {
  const prefs = loadScanPrefs();
  if (prefs.soundEnabled) {
    if (type === 'ok') {
      beepTone(1850, 75, 0, 0.2, 'sine');
    } else if (type === 'add') {
      beepTone(1200, 65, 0, 0.18, 'sine');
      beepTone(1760, 80, 70, 0.18, 'sine');
    } else if (type === 'warn') {
      beepTone(520, 90, 0, 0.2, 'triangle');
      beepTone(420, 110, 115, 0.2, 'triangle');
    } else {
      beepTone(210, 260, 0, 0.24, 'sawtooth');
    }
  }
  if (prefs.vibrateEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      if (type === 'ok' || type === 'add') navigator.vibrate(35);
      else if (type === 'warn') navigator.vibrate([70, 40, 70]);
      else navigator.vibrate([180, 50, 180]);
    } catch (e) {}
  }
}

function getGapThreshold(speedMode) {
  if (speedMode === 'fast') return 55;
  if (speedMode === 'slow') return 175;
  return 95;
}

function keyFromEvent(e) {
  const k = e.key || '';
  if (k.length === 1) return normalizeChar(k);
  if (k === 'Unidentified' || k === '') {
    const code = e.code || '';
    if (/^Digit[0-9]$/.test(code)) return code.slice(5);
    if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
    if (/^Key[A-Z]$/.test(code)) return e.shiftKey ? code.slice(3) : code.slice(3).toLowerCase();
    if (code === 'Minus') return e.shiftKey ? '_' : '-';
    if (code === 'Period') return '.';
  }
  return '';
}

export function createHardwareScannerListener({ onScan, onRawCapture, getPrefs } = {}) {
  let buffer = '';
  let rawBuffer = '';
  let firstKeyTime = 0;
  let lastKeyTime = 0;
  let keyCount = 0;
  let flushTimer = null;
  let suspended = false;
  let lastEmitCode = '';
  let lastEmitTime = 0;

  const reset = () => {
    buffer = '';
    rawBuffer = '';
    firstKeyTime = 0;
    lastKeyTime = 0;
    keyCount = 0;
    if (flushTimer) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  };

  const emitScan = (suffix, avgGap) => {
    const prefs = getPrefs ? getPrefs() : loadScanPrefs();
    const minLen = Number(prefs.minBarcodeLen || 4);
    const cleaned = normalizeBarcode(buffer);
    const rawText = rawBuffer;
    const hadMyanmar = containsMyanmarDigits(rawText);
    reset();

    if (cleaned.length < minLen) return false;
    const now = Date.now();
    if (cleaned === lastEmitCode && now - lastEmitTime < 260) return true;
    lastEmitCode = cleaned;
    lastEmitTime = now;

    if (typeof onRawCapture === 'function') {
      onRawCapture({ raw: rawText, code: cleaned, suffix, avgGap: Math.round(avgGap), hadMyanmar });
    }
    if (typeof onScan === 'function') {
      onScan(cleaned, { raw: rawText, suffix, avgGap: Math.round(avgGap), hadMyanmar });
    }
    return true;
  };

  const handler = (e) => {
    if (suspended) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const prefs = getPrefs ? getPrefs() : loadScanPrefs();
    const maxGap = getGapThreshold(prefs.speedMode);
    const active = document.activeElement;
    const tag = active ? active.tagName.toLowerCase() : '';
    const isInput = tag === 'input' || tag === 'textarea' || tag === 'select';
    const isBarcodeField = Boolean(active && active.dataset && active.dataset.barcodeInput === '1');
    const isScanSearch = Boolean(active && active.dataset && active.dataset.scanSearch === '1');
    const isIgnoredField = isInput && !isBarcodeField && !isScanSearch;

    if (isBarcodeField) return;

    const now = Date.now();
    const key = e.key || '';

    if (key === 'Enter' || key === 'Tab' || key === 'ArrowDown') {
      if (buffer.length >= Number(prefs.minBarcodeLen || 4)) {
        const span = Math.max(1, lastKeyTime - firstKeyTime);
        const avgGap = keyCount > 1 ? span / (keyCount - 1) : 0;
        const burstConfirmed = avgGap <= maxGap || (!isInput && /^[A-Za-z0-9\-_.]{4,}$/.test(buffer));

        if (burstConfirmed) {
          e.preventDefault();
          e.stopPropagation();
          if (isScanSearch && active) {
            const cleaned = normalizeBarcode(buffer);
            const val = active.value || '';
            if (normalizeBarcode(val) === cleaned || val.endsWith(rawBuffer)) {
              active.value = val.endsWith(rawBuffer) ? val.slice(0, val.length - rawBuffer.length) : '';
              active.dispatchEvent(new Event('input', { bubbles: true }));
            }
          }
          emitScan(key, avgGap);
          return;
        }
      }
      reset();
      return;
    }

    if (key === 'Shift' || key === 'CapsLock' || key === 'Dead' || key === 'Escape') return;

    if (isIgnoredField) {
      reset();
      return;
    }

    const ch = keyFromEvent(e);
    if (!ch) return;

    const gap = lastKeyTime > 0 ? now - lastKeyTime : 0;
    if (buffer.length > 0 && gap > maxGap) {
      reset();
    }

    if (buffer.length === 0) firstKeyTime = now;
    lastKeyTime = now;
    buffer += ch;
    rawBuffer += key.length === 1 ? key : ch;
    keyCount += 1;

    if (flushTimer) clearTimeout(flushTimer);
    if (prefs.autoFlushNoSuffix && !isInput) {
      flushTimer = setTimeout(() => {
        if (buffer.length >= Number(prefs.minBarcodeLen || 4)) {
          const span = Math.max(1, lastKeyTime - firstKeyTime);
          const avgGap = keyCount > 1 ? span / (keyCount - 1) : 0;
          if (avgGap <= maxGap && looksLikeBarcode(buffer)) {
            emitScan('None (Auto)', avgGap);
          } else {
            reset();
          }
        } else {
          reset();
        }
      }, 210);
    }
  };

  window.addEventListener('keydown', handler, true);

  return {
    destroy: () => {
      reset();
      window.removeEventListener('keydown', handler, true);
    },
    setSuspended: (val) => {
      suspended = Boolean(val);
      if (suspended) reset();
    }
  };
}

let activeCamStopper = null;

export async function stopActiveCameraScanner() {
  if (typeof activeCamStopper === 'function') {
    const fn = activeCamStopper;
    activeCamStopper = null;
    await fn();
  }
}

function getSupportedFormats() {
  const F = Html5QrcodeSupportedFormats || {};
  return [
    F.EAN_13, F.EAN_8, F.UPC_A, F.UPC_E,
    F.CODE_128, F.CODE_39, F.CODE_93,
    F.ITF, F.CODABAR, F.QR_CODE, F.DATA_MATRIX
  ].filter((v) => v !== undefined);
}

export async function openCameraScannerModal({
  title = '📷 Barcode / QR Scan ဖတ်ရန်',
  allowContinuous = true,
  onScan,
  toast
} = {}) {
  await stopActiveCameraScanner();
  unlockScanAudio();

  const prefs = loadScanPrefs();
  let continuousMode = allowContinuous ? Boolean(prefs.continuousCamera) : false;
  let scanner = null;
  let isRunning = false;
  let torchOn = false;
  let cameras = [];
  let currentCamIndex = 0;
  let lastCode = '';
  let lastTime = 0;
  let closed = false;
  let scanCount = 0;

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>${escapeHtml(title)}</span>
        <button id="cam-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>

      <div id="cam-msg" style="font-size:12px; color:#475569; margin-bottom:6px;">ကင်မရာ ဖွင့်နေပါသည်...</div>
      <div class="cam-box">
        <div id="cam-reader"></div>
      </div>

      <div id="cam-last" style="display:none; background:#f0f9ff; border:1px solid #7dd3fc; border-radius:9px; padding:7px 10px; font-size:12px; font-weight:700; color:#0369a1; margin-top:6px;"></div>

      <div class="cam-controls">
        ${allowContinuous ? `<button id="cam-cont" class="btn btn-xs ${continuousMode ? 'btn-primary' : 'btn-outline'}">${continuousMode ? '🔁 ဆက်တိုက် Scan: ON' : '1️⃣ တစ်ခုချင်း Scan'}</button>` : ''}
        <button id="cam-torch" class="btn btn-xs btn-outline" style="display:none;">🔦 မီးဖွင့်</button>
        <button id="cam-switch" class="btn btn-xs btn-outline" style="display:none;">🔄 ကင်မရာပြောင်း</button>
        <label class="btn btn-xs btn-gold" style="margin:0; cursor:pointer;">
          🖼️ ပုံမှ Scan ဖတ်
          <input id="cam-file" type="file" accept="image/*" style="display:none;" />
        </label>
      </div>

      <div class="field" style="margin-top:10px;">
        <label>ကင်မရာမဖတ်နိုင်ပါက / Barcode သို့မဟုတ် ORD-... လက်မှတ်ကုဒ် ရိုက်ထည့်ရန်</label>
        <div class="input-with-btn">
          <input id="cam-manual" type="text" data-barcode-input="1" placeholder="ဥပမာ - 2020000000013 သို့ ORD-482910" />
          <button id="cam-manual-ok" class="btn btn-sm btn-primary">ထည့်မည်</button>
        </div>
      </div>

      <div class="cam-hint">
        💡 ကလေးအဝတ်အထည် Hang-Tag သို့မဟုတ် ဒိုင်ပါ/နို့ဘူး Barcode ကို အလင်းပြန်ခြင်းမရှိဘဲ အကွက်အတွင်း ချိန်ထားပါ။ ကင်မရာ ခွင့်ပြုချက် (Camera Permission) မရပါက ဖုန်း <strong>Settings → Apps → Simple Kids POS → Permissions → Camera → Allow</strong> ပြုလုပ်ပေးပါ။
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const msgEl = modal.querySelector('#cam-msg');
  const lastEl = modal.querySelector('#cam-last');
  const torchBtn = modal.querySelector('#cam-torch');
  const switchBtn = modal.querySelector('#cam-switch');

  const safeStop = async () => {
    try {
      if (scanner && isRunning) await scanner.stop();
    } catch (e) {}
    isRunning = false;
    torchOn = false;
    try {
      if (scanner) scanner.clear();
    } catch (e) {}
  };

  const closeModal = async () => {
    if (closed) return;
    closed = true;
    activeCamStopper = null;
    window.removeEventListener('keydown', onEsc);
    await safeStop();
    modal.remove();
  };

  const onEsc = (e) => {
    if (e.key === 'Escape') closeModal();
  };
  window.addEventListener('keydown', onEsc);
  activeCamStopper = closeModal;

  modal.querySelector('#cam-close').onclick = closeModal;
  modal.onclick = (e) => {
    if (e.target === modal) closeModal();
  };

  const handleDecoded = async (rawText) => {
    const clean = normalizeBarcode(rawText);
    if (!clean) return;
    const now = Date.now();
    if (clean === lastCode && now - lastTime < (continuousMode ? 1300 : 800)) return;
    lastCode = clean;
    lastTime = now;
    scanCount += 1;

    lastEl.style.display = 'block';
    lastEl.textContent = `✅ ဖတ်ပြီး (#${scanCount}): ${clean}`;

    if (typeof onScan === 'function') {
      await onScan(clean, { source: 'camera', continuous: continuousMode });
    }
    if (!continuousMode) {
      await closeModal();
    }
  };

  const startCamera = async (cameraConfig) => {
    await safeStop();
    if (closed) return;
    try {
      if (!scanner) {
        scanner = new Html5Qrcode('cam-reader', {
          formatsToSupport: getSupportedFormats(),
          verbose: false
        });
      }
      const config = {
        fps: 12,
        qrbox: (vw, vh) => ({
          width: Math.max(170, Math.floor(vw * 0.84)),
          height: Math.max(100, Math.floor(Math.min(vh * 0.52, 180)))
        })
      };
      await scanner.start(
        cameraConfig,
        config,
        (decodedText) => { handleDecoded(decodedText); },
        () => {}
      );
      isRunning = true;
      msgEl.textContent = continuousMode
        ? '🔁 ဆက်တိုက် Scan Mode — Barcode များကို ဆက်တိုက် ချိန်ဖတ်နိုင်ပါသည်'
        : '📷 Barcode ပေါ်သို့ ကင်မရာကို ချိန်ထားပါ';

      try {
        const caps = scanner.getRunningTrackCapabilities ? scanner.getRunningTrackCapabilities() : null;
        if (caps && caps.torch) {
          torchBtn.style.display = 'inline-flex';
          torchBtn.textContent = '🔦 မီးဖွင့်';
        } else {
          torchBtn.style.display = 'none';
        }
      } catch (e) {
        torchBtn.style.display = 'none';
      }
    } catch (err) {
      isRunning = false;
      const em = String((err && (err.message || err.name || err)) || '');
      if (/NotAllowed|Permission/i.test(em)) {
        msgEl.innerHTML = `<span style="color:#dc2626; font-weight:700;">❌ ကင်မရာ ခွင့်ပြုချက် မရသေးပါ။ ဖုန်း Settings → Apps → Permissions → Camera တွင် Allow ဖွင့်ပေးပါ။</span>`;
      } else if (/NotFound|no camera/i.test(em)) {
        msgEl.innerHTML = `<span style="color:#dc2626; font-weight:700;">❌ ဤစက်တွင် ကင်မရာ မတွေ့ရှိပါ — အောက်က Manual / ပုံမှ Scan ကို သုံးပါ။</span>`;
      } else if (/NotReadable|in use/i.test(em)) {
        msgEl.innerHTML = `<span style="color:#dc2626; font-weight:700;">❌ အခြား App တစ်ခုက ကင်မရာကို သုံးနေပါသည်။ ထို App ကို ပိတ်ပြီး ပြန်ဖွင့်ပါ။</span>`;
      } else {
        msgEl.innerHTML = `<span style="color:#dc2626; font-weight:700;">❌ ကင်မရာဖွင့်မရပါ (${escapeHtml(em.slice(0, 80))}) — အောက်က Manual / ပုံမှ Scan ကို သုံးပါ။</span>`;
      }
    }
  };

  if (modal.querySelector('#cam-cont')) {
    modal.querySelector('#cam-cont').onclick = () => {
      continuousMode = !continuousMode;
      saveScanPrefs({ continuousCamera: continuousMode });
      const btn = modal.querySelector('#cam-cont');
      btn.className = `btn btn-xs ${continuousMode ? 'btn-primary' : 'btn-outline'}`;
      btn.textContent = continuousMode ? '🔁 ဆက်တိုက် Scan: ON' : '1️⃣ တစ်ခုချင်း Scan';
      msgEl.textContent = continuousMode
        ? '🔁 ဆက်တိုက် Scan Mode — Barcode များကို ဆက်တိုက် ချိန်ဖတ်နိုင်ပါသည်'
        : '📷 Barcode ပေါ်သို့ ကင်မရာကို ချိန်ထားပါ';
    };
  }

  torchBtn.onclick = async () => {
    if (!scanner || !isRunning) return;
    try {
      torchOn = !torchOn;
      await scanner.applyVideoConstraints({ advanced: [{ torch: torchOn }] });
      torchBtn.textContent = torchOn ? '💡 မီးပိတ်' : '🔦 မီးဖွင့်';
    } catch (e) {
      if (toast) toast('ဤဖုန်းတွင် Flash မီး တွဲဖက်ဖွင့်မရပါ');
      torchOn = false;
    }
  };

  switchBtn.onclick = async () => {
    if (cameras.length < 2) return;
    currentCamIndex = (currentCamIndex + 1) % cameras.length;
    await startCamera(cameras[currentCamIndex].id);
  };

  modal.querySelector('#cam-file').onchange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    msgEl.textContent = '🖼️ ပုံထဲမှ Barcode ဖတ်နေပါသည်...';
    try {
      await safeStop();
      if (!scanner) {
        scanner = new Html5Qrcode('cam-reader', {
          formatsToSupport: getSupportedFormats(),
          verbose: false
        });
      }
      const decoded = await scanner.scanFile(file, false);
      await handleDecoded(decoded);
      if (continuousMode && !closed) {
        await startCamera(cameras[currentCamIndex]?.id || { facingMode: 'environment' });
      }
    } catch (err) {
      playScanSound('error');
      msgEl.innerHTML = `<span style="color:#dc2626; font-weight:700;">❌ ဤပုံထဲတွင် Barcode ရှင်းရှင်းလင်းလင်း မတွေ့ပါ</span>`;
      if (!closed) {
        setTimeout(() => {
          if (!closed) startCamera(cameras[currentCamIndex]?.id || { facingMode: 'environment' });
        }, 700);
      }
    }
    e.target.value = '';
  };

  const manualInp = modal.querySelector('#cam-manual');
  const submitManual = async () => {
    const val = normalizeBarcode(manualInp.value);
    if (!val) return;
    manualInp.value = '';
    await handleDecoded(val);
  };
  modal.querySelector('#cam-manual-ok').onclick = submitManual;
  manualInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submitManual();
    }
  });

  setTimeout(async () => {
    if (closed) return;
    try {
      const list = await Html5Qrcode.getCameras();
      if (Array.isArray(list) && list.length > 0) {
        cameras = list;
        const backIdx = list.findIndex((c) => /back|rear|environment/i.test(c.label || ''));
        currentCamIndex = backIdx >= 0 ? backIdx : (list.length > 1 ? list.length - 1 : 0);
        if (list.length > 1) switchBtn.style.display = 'inline-flex';
        await startCamera(list[currentCamIndex].id);
        return;
      }
    } catch (e) {}
    await startCamera({ facingMode: 'environment' });
  }, 60);
}

export function openScannerTestModal({ toast, onPrefsChanged } = {}) {
  const prefs = loadScanPrefs();
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box">
      <div class="card-title">
        <span>⚙️ Barcode Scanner စမ်းသပ် &amp; ပြင်ဆင်ရန်</span>
        <button id="st-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>

      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field">
          <label>Scanner အမြန်နှုန်း (Speed Mode)</label>
          <select id="st-speed">
            <option value="auto" ${prefs.speedMode === 'auto' ? 'selected' : ''}>Auto (အကြံပြု — 95ms)</option>
            <option value="fast" ${prefs.speedMode === 'fast' ? 'selected' : ''}>Fast — USB / Laser (55ms)</option>
            <option value="slow" ${prefs.speedMode === 'slow' ? 'selected' : ''}>Slow — Bluetooth ဖုန်းအဟောင်း (175ms)</option>
          </select>
        </div>
        <div class="field">
          <label>အနည်းဆုံး Barcode အရှည်</label>
          <select id="st-minlen">
            <option value="4" ${Number(prefs.minBarcodeLen) === 4 ? 'selected' : ''}>4 လုံးအထက်</option>
            <option value="6" ${Number(prefs.minBarcodeLen) === 6 ? 'selected' : ''}>6 လုံးအထက်</option>
            <option value="8" ${Number(prefs.minBarcodeLen) === 8 ? 'selected' : ''}>8 လုံးအထက် (EAN-8/13)</option>
          </select>
        </div>
      </div>

      <div style="display:flex; flex-direction:column; gap:7px; font-size:12.5px; margin-bottom:11px; background:#f0f9ff; padding:10px; border-radius:10px; border:1px solid #bae6fd;">
        <label style="display:flex; align-items:center; gap:7px; cursor:pointer;"><input id="st-sound" type="checkbox" ${prefs.soundEnabled ? 'checked' : ''} /> 🔊 Scan ဖတ်ပြီးတိုင်း "တီ" အသံမြည်မည်</label>
        <label style="display:flex; align-items:center; gap:7px; cursor:pointer;"><input id="st-vib" type="checkbox" ${prefs.vibrateEnabled ? 'checked' : ''} /> 📳 ဖုန်းတုန်ခါမှု (Vibrate) ဖွင့်မည်</label>
        <label style="display:flex; align-items:center; gap:7px; cursor:pointer;"><input id="st-flush" type="checkbox" ${prefs.autoFlushNoSuffix ? 'checked' : ''} /> ⚡ Enter မပါသော Scanner များ အလိုအလျောက် လက်ခံမည်</label>
      </div>

      <div class="field" style="margin-bottom:8px;">
        <label>🔎 Scanner စမ်းသပ်ရန် အကွက် (အပြင် Scanner ဖြင့် တစ်ချက် Scan ဖတ်ကြည့်ပါ)</label>
        <input id="st-test-inp" type="text" data-barcode-input="1" placeholder="ဤနေရာကို နှိပ်ပြီး Scanner ခလုတ်နှိပ်ပါ..." />
      </div>

      <div id="st-result" style="background:#f1f5f9; border:1px solid #cbd5e1; border-radius:10px; padding:10px; font-size:12px; margin-bottom:10px;">
        စမ်းသပ်မှု ရလဒ် မရှိသေးပါ — Scanner ဖြင့် ကလေးအဝတ်အထည် Hang-Tag သို့မဟုတ် ဒိုင်ပါထုပ်တစ်ခု ဖတ်ကြည့်ပါ။
      </div>

      <div class="cam-hint" style="margin-bottom:10px;">
        <strong>🔧 Bluetooth Scanner ချိတ်ပြီး Keyboard ပျောက်သွားပါက:</strong><br/>
        ဖုန်း <strong>Settings → System / Languages &amp; Input → Physical Keyboard → Show on-screen keyboard</strong> ကို <strong>ON</strong> ဖွင့်ပါ။<br/>
        <strong>Physical Keyboard Language</strong> ကို <strong>English (US)</strong> ထားပါ။
      </div>

      <div style="display:flex; gap:8px;">
        <button id="st-beep" class="btn btn-outline" style="flex:1;">🔊 အသံစမ်းမည်</button>
        <button id="st-save" class="btn btn-primary" style="flex:1;">✅ သိမ်းဆည်းမည်</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const testInp = modal.querySelector('#st-test-inp');
  const resEl = modal.querySelector('#st-result');
  let keyTimes = [];

  testInp.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      const raw = testInp.value;
      const clean = normalizeBarcode(raw);
      const hadMm = containsMyanmarDigits(raw);
      const info = detectBarcodeFormat(clean);
      const avgGap = keyTimes.length > 1
        ? Math.round((keyTimes[keyTimes.length - 1] - keyTimes[0]) / (keyTimes.length - 1))
        : 0;
      const digitNote = info.validCheckDigit === true
        ? '✅ မှန်ကန်'
        : info.validCheckDigit === false
          ? '⚠️ Check Digit မကိုက်ပါ'
          : '-';
      resEl.innerHTML = `
        <div><strong>ဖတ်မိသော မူရင်းစာသား:</strong> <code>${escapeHtml(raw)}</code></div>
        <div><strong>စနစ်က လက်ခံမည့် Barcode:</strong> <strong style="color:#0369a1;">${escapeHtml(clean)}</strong> (${clean.length} လုံး)</div>
        <div><strong>ပုံစံ (Format):</strong> ${info.format} • Check Digit: ${digitNote}</div>
        <div><strong>Suffix:</strong> ${e.key} • <strong>အမြန်နှုန်း:</strong> ${avgGap} ms/char</div>
        ${hadMm ? `<div style="color:#dc2626; font-weight:700; margin-top:4px;">⚠️ မြန်မာဂဏန်း ဝင်လာပါသည် — App က အလိုအလျောက် ပြောင်းပေးထားသော်လည်း Scanner သုံးချိန် Physical Keyboard ကို English (US) ပြောင်းထားရန် အကြံပြုပါသည်။</div>` : ''}
      `;
      playScanSound(clean.length >= 4 ? 'ok' : 'error');
      testInp.value = '';
      keyTimes = [];
    } else if (e.key.length === 1) {
      keyTimes.push(Date.now());
    }
  });

  modal.querySelector('#st-beep').onclick = () => {
    unlockScanAudio();
    playScanSound('add');
  };

  modal.querySelector('#st-close').onclick = () => modal.remove();
  modal.querySelector('#st-save').onclick = () => {
    const next = saveScanPrefs({
      speedMode: modal.querySelector('#st-speed').value,
      minBarcodeLen: Number(modal.querySelector('#st-minlen').value),
      soundEnabled: modal.querySelector('#st-sound').checked,
      vibrateEnabled: modal.querySelector('#st-vib').checked,
      autoFlushNoSuffix: modal.querySelector('#st-flush').checked
    });
    if (typeof onPrefsChanged === 'function') onPrefsChanged(next);
    if (toast) toast('✅ Scanner ဆက်တင်များ သိမ်းဆည်းပြီးပါပြီ');
    modal.remove();
  };

  testInp.focus();
}

const EAN_L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const EAN_G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
const EAN_R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
const EAN_PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];

const CODE128_PATTERNS = [
  '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
  '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
  '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
  '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
  '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
  '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
  '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
  '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
  '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
  '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
  '114131','311141','411131','211412','211214','211232','2331112'
];

function renderEAN13SVG(code) {
  const first = Number(code[0]);
  const parity = EAN_PARITY[first];
  let bits = '101';
  for (let i = 0; i < 6; i++) {
    const dig = Number(code[i + 1]);
    bits += parity[i] === 'L' ? EAN_L[dig] : EAN_G[dig];
  }
  bits += '01010';
  for (let i = 0; i < 6; i++) {
    bits += EAN_R[Number(code[i + 7])];
  }
  bits += '101';

  const quiet = 11;
  const totalW = bits.length + quiet * 2;
  let rects = '';
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') {
      const isGuard = i < 3 || (i >= 45 && i < 50) || i >= 92;
      rects += `<rect x="${quiet + i}" y="0" width="1" height="${isGuard ? 46 : 40}" fill="#000"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 48" preserveAspectRatio="xMidYMid meet"><rect width="${totalW}" height="48" fill="#fff"/>${rects}</svg>`;
}

function renderCode128SVG(rawCode) {
  const text = normalizeBarcode(rawCode);
  const codes = [104];
  let checksum = 104;
  for (let i = 0; i < text.length; i++) {
    const val = text.charCodeAt(i) - 32;
    if (val >= 0 && val <= 94) {
      codes.push(val);
      checksum += val * (codes.length - 1);
    }
  }
  if (codes.length === 1) return '';
  codes.push(checksum % 103);
  codes.push(106);

  let x = 10;
  let rects = '';
  for (let ci = 0; ci < codes.length; ci++) {
    const pat = CODE128_PATTERNS[codes[ci]];
    for (let j = 0; j < pat.length; j++) {
      const w = Number(pat[j]);
      if (j % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="44" fill="#000"/>`;
      x += w;
    }
  }
  const totalW = x + 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 44" preserveAspectRatio="xMidYMid meet"><rect width="${totalW}" height="44" fill="#fff"/>${rects}</svg>`;
}

export function renderBarcodeSVG(rawCode) {
  const code = normalizeBarcode(rawCode);
  if (!code) return '';
  if (isValidEAN13(code)) return renderEAN13SVG(code);
  return renderCode128SVG(code);
}

export function openLabelPrintModal({ items = [], businessName = 'Simple Kids POS', toast } = {}) {
  const valid = items.filter((it) => normalizeBarcode(it.barcode));
  if (valid.length === 0) {
    if (toast) toast('Barcode ထည့်သွင်းထားသော ပစ္စည်း မရှိသေးပါ');
    return;
  }

  let copies = 1;
  let showPrice = true;
  let showBiz = true;
  let showVariant = true;
  let showExp = false;

  const modal = document.createElement('div');
  modal.className = 'modal-backdrop';
  modal.innerHTML = `
    <div class="modal-box wide">
      <div class="card-title">
        <span>🏷️ Barcode Hang-Tag / စတစ်ကာ ထုတ်ရန် (${valid.length} မျိုး)</span>
        <button id="lbl-close" class="btn btn-xs btn-outline">✕ ပိတ်မည်</button>
      </div>
      <div class="form-grid" style="margin-bottom:10px;">
        <div class="field">
          <label>တစ်မျိုးလျှင် ထုတ်မည့် အရေအတွက် (Copies)</label>
          <input id="lbl-copies" type="number" min="1" max="50" value="1" />
        </div>
        <div class="field" style="display:flex; flex-direction:column; justify-content:center; gap:5px; font-size:12px;">
          <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;"><input id="lbl-show-biz" type="checkbox" checked style="width:auto;" /> ဆိုင်အမည် ပြမည်</label>
          <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;"><input id="lbl-show-var" type="checkbox" checked style="width:auto;" /> အသက် / ဆိုဒ် / အရောင် ပြမည်</label>
          <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;"><input id="lbl-show-price" type="checkbox" checked style="width:auto;" /> ရောင်းဈေး ပြမည်</label>
          <label style="display:flex; align-items:center; gap:6px; margin:0; cursor:pointer;"><input id="lbl-show-exp" type="checkbox" style="width:auto;" /> သက်တမ်းကုန်ရက် ပြမည်</label>
        </div>
      </div>

      <div id="printable-labels" class="label-grid" style="max-height:50vh; overflow-y:auto; padding:4px; margin-bottom:10px;"></div>

      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button id="lbl-print" class="btn btn-primary" style="flex:1;">🖨️ Barcode စတစ်ကာ Print ထုတ်မည်</button>
        ${valid.length === 1 ? `<button id="lbl-dl-svg" class="btn btn-outline">⬇️ SVG သိမ်းမည်</button>` : ''}
      </div>
      <div class="cam-hint">
        💡 Wi-Fi / USB Label Printer (သို့မဟုတ်) A4 စတစ်ကာ/ကတ်ထူစာရွက်ဖြင့် Print ထုတ်ပြီး တရုတ်/ထိုင်းတင်သွင်း အဝတ်အထည် Hang-Tag၊ ဆံကလစ်ကတ်၊ ဒိုင်ပါခွဲထုပ်နှင့် လက်ဆောင်ဘူးများပေါ် ချိတ်ကပ်သုံးနိုင်ပါသည်။
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const area = modal.querySelector('#printable-labels');

  const draw = () => {
    const html = [];
    valid.forEach((it) => {
      const code = normalizeBarcode(it.barcode);
      const svg = renderBarcodeSVG(code);
      const priceText = `${Number(it.sellPrice || 0).toLocaleString('en-US')} Ks`;
      for (let c = 0; c < copies; c++) {
        html.push(`
          <div class="barcode-label">
            ${showBiz ? `<div style="font-size:10px; font-weight:700; color:#0369a1;">${escapeHtml(businessName)}</div>` : ''}
            <div style="font-size:11.5px; font-weight:800; line-height:1.25;">${escapeHtml(it.itemName)}</div>
            ${showVariant && it.variant ? `<div style="font-size:10px; font-weight:700; color:#0f766e;">${escapeHtml(it.variant)}</div>` : ''}
            ${svg}
            <div style="font-size:10.5px; font-family:'Courier New',monospace; letter-spacing:1px;">${escapeHtml(code)}</div>
            ${showExp && it.expiryDate ? `<div style="font-size:9.5px; color:#b45309; font-weight:700;">EXP: ${escapeHtml(it.expiryDate)}</div>` : ''}
            ${showPrice ? `<div style="font-size:12px; font-weight:800; margin-top:1px;">${priceText}</div>` : ''}
          </div>
        `);
      }
    });
    area.innerHTML = html.join('');
  };

  draw();

  modal.querySelector('#lbl-copies').oninput = (e) => {
    copies = Math.max(1, Math.min(50, Number(e.target.value || 1)));
    draw();
  };
  modal.querySelector('#lbl-show-biz').onchange = (e) => { showBiz = e.target.checked; draw(); };
  modal.querySelector('#lbl-show-var').onchange = (e) => { showVariant = e.target.checked; draw(); };
  modal.querySelector('#lbl-show-price').onchange = (e) => { showPrice = e.target.checked; draw(); };
  modal.querySelector('#lbl-show-exp').onchange = (e) => { showExp = e.target.checked; draw(); };

  const cleanupPrint = () => { document.body.classList.remove('printing-labels'); };
  const onAfterPrint = () => {
    cleanupPrint();
    window.removeEventListener('afterprint', onAfterPrint);
  };

  modal.querySelector('#lbl-print').onclick = () => {
    document.body.classList.add('printing-labels');
    window.addEventListener('afterprint', onAfterPrint);
    setTimeout(() => {
      window.print();
      setTimeout(cleanupPrint, 1200);
    }, 80);
  };

  if (modal.querySelector('#lbl-dl-svg')) {
    modal.querySelector('#lbl-dl-svg').onclick = () => {
      const code = normalizeBarcode(valid[0].barcode);
      const svg = renderBarcodeSVG(code);
      const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `KidsBarcode_${code}.svg`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (toast) toast(`KidsBarcode_${code}.svg သိမ်းပြီးပါပြီ`);
    };
  }

  modal.querySelector('#lbl-close').onclick = () => {
    cleanupPrint();
    modal.remove();
  };
}

// END OF src/barcode.js

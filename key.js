// VIETURE GROUP License Key System
(() => {
  // Constants - Static Key
  const VALID_KEY = "4K3EZ-B5TWP-A52L1-62NNC-0HFJ4";
  const STORAGE_LICENSE_KEY = "viegroup_license_key";

  // Generate device ID for display only
  let deviceId = localStorage.getItem("viegroup_device_display");
  if (!deviceId) {
    const fallback = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    deviceId = (crypto.randomUUID?.() || fallback).toUpperCase();
    localStorage.setItem("viegroup_device_display", deviceId);
  }

  // UI State
  const uiState = {
    status: null,
    expiry: null,
    device: null
  };

  // Utility: Format date
  function formatDate(timestamp) {
    if (timestamp == null) return "Không giới hạn";
    return new Intl.DateTimeFormat("vi-VN", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit"
    }).format(timestamp);
  }

  // Validate static key
  function validateKey(key) {
    return key.trim().toUpperCase() === VALID_KEY;
  }

  // Query selector helper
  function $(selector, root = document) {
    return root.querySelector(selector);
  }

  // Play notification sound
  function playSound() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.value = 1180;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.2);
    } catch (error) {
      // Silent fail if audio not supported
    }
  }

  // Show message
  function showMessage(type, message, debugData) {
    const msgEl = $("#vgMsg");
    msgEl.className = `vg-msg ${type || ""}`;
    msgEl.innerHTML = message;
    playSound();

    const detailsEl = $("#vgDtl");
    const rawEl = $("#vgRaw");
    
    if (debugData) {
      detailsEl.hidden = false;
      rawEl.textContent = typeof debugData === "string" 
        ? debugData 
        : JSON.stringify(debugData, null, 2);
    } else {
      detailsEl.hidden = true;
      rawEl.textContent = "";
    }
  }

  // Update status display
  function updateStatus(data) {
    const statusEl = $("#vgSta");
    if (!statusEl) return;

    if (!data) {
      statusEl.textContent = "Chưa kích hoạt";
      if (uiState.status) uiState.status.textContent = "Chưa kích hoạt";
      if (uiState.expiry) uiState.expiry.textContent = "--/--/--";
      return;
    }

    const expiryText = formatDate(data.expiresAt);
    statusEl.textContent = `Hết hạn: ${expiryText}`;
    if (uiState.status) uiState.status.textContent = "Đã kích hoạt";
    if (uiState.expiry) uiState.expiry.textContent = expiryText;
  }

  // Paste key handler
  async function handlePasteKey() {
    const keyInput = $("#vgKey");
    try {
      const text = await navigator.clipboard.readText();
      keyInput.value = (text || "").trim();
      showMessage("ok", "Đã dán vào ô Mã Kích Hoạt.");
    } catch (error) {
      const text = prompt("Dán mã kích hoạt tại đây:", "") || "";
      keyInput.value = text.trim();
      showMessage("ok", "Đã dán vào ô Mã Kích Hoạt.");
    }
    keyInput.focus();
  }

  // Delete key handler
  function handleDeleteKey() {
    $("#vgKey").value = "";
    localStorage.removeItem(STORAGE_LICENSE_KEY);
    updateStatus(null);
    showMessage("ok", "Đã xoá mã khỏi thiết bị này.");
  }

  // Copy device ID handler
  function handleCopyDevice() {
    const deviceValue = $("#vgDev").value.trim();
    navigator.clipboard?.writeText(deviceValue).then(() => {
      showMessage("ok", "Đã sao chép Mã Thiết Bị.");
    });
  }

  // Reset handler
  function handleReset() {
    localStorage.removeItem(STORAGE_LICENSE_KEY);
    updateStatus(null);
    showGate();
  }

  // Check key handler
  function handleCheckKey() {
    const key = $("#vgKey").value.trim();
    if (!key) {
      showMessage("warn", "Vui lòng nhập Mã Kích Hoạt.");
      return;
    }

    showMessage("", "Đang kiểm tra...");
    
    setTimeout(() => {
      if (validateKey(key)) {
        const data = { expiresAt: null };
        localStorage.setItem(STORAGE_LICENSE_KEY, key);
        updateStatus(data);
        showMessage("ok", `✅ Mã hợp lệ<br>Hết hạn: <b>Không giới hạn</b>`);
        
        window.dispatchEvent(new CustomEvent("viegroup-license-change", {
          detail: { state: "verified", data }
        }));
      } else {
        showMessage("err", "❌ Mã không hợp lệ. Vui lòng kiểm tra lại.");
      }
    }, 800);
  }

  // Activate key handler
  function handleActivateKey() {
    const key = $("#vgKey").value.trim();
    if (!key) {
      showMessage("warn", "Vui lòng nhập Mã Kích Hoạt.");
      return;
    }

    showMessage("", "Đang kích hoạt…");
    
    setTimeout(() => {
      if (validateKey(key)) {
        localStorage.setItem(STORAGE_LICENSE_KEY, key);
        const data = { expiresAt: null };
        updateStatus(data);
        showMessage("ok", `✅ Kích hoạt thành công<br>Hết hạn: <b>Không giới hạn</b>`);
        
        setTimeout(() => hideGate(), 1200);
        
        window.dispatchEvent(new CustomEvent("viegroup-license-change", {
          detail: { state: "activated", data }
        }));
      } else {
        showMessage("err", "❌ Mã không hợp lệ. Vui lòng liên hệ Admin để được hỗ trợ.");
        
        window.dispatchEvent(new CustomEvent("viegroup-license-change", {
          detail: { state: "invalid", data: {} }
        }));
      }
    }, 1000);
  }

  // Create gate UI
  function createGate() {
    let gate = $("#vgGate");
    if (gate) return gate;

    gate = document.createElement("div");
    gate.id = "vgGate";
    gate.innerHTML = `
      <div class="vg-panel">
        <div class="vg-hd">
          <div class="vg-brand-block">
            <p class="vg-tag">Secure Access</p>
            <h3 class="vg-brand">VIETURE GROUP API SERVER KEY</h3>
          </div>
          <button class="vg-close" id="vgReset" aria-label="Nhập lại key">&#8635;</button>
        </div>
        <div class="vg-body">
          <section class="vg-card">
            <div class="vg-label">Mã kích hoạt</div>
            <div class="vg-field">
              <input id="vgKey" class="vg-input" type="text" placeholder="VIETURE GROUP-XXXX-XXXX-XXXX" autocomplete="one-time-code" inputmode="latin">
              <button class="vg-icon" id="vgPasteKey" title="Dán mã">
                <svg viewBox="0 0 24 24" fill="none"><path d="M8 4h8v4h4v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4h4Z" stroke="currentColor" stroke-width="1.6"/><path d="M9 2h6v3a1 1 0 0 1-1 1H10a1 1 0 0 1-1-1V2Z" stroke="currentColor" stroke-width="1.6"/></svg>
                <span>Dán</span>
              </button>
              <button class="vg-icon" id="vgDelKey" title="Xóa mã">
                <svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M6 7l1 13a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-13" stroke="currentColor" stroke-width="1.6"/><path d="M10 11v7M14 11v7" stroke="currentColor" stroke-width="1.6"/></svg>
                <span>Xóa</span>
              </button>
            </div>

            <div style="margin-top:18px">
              <div class="vg-label">Mã thiết bị</div>
              <div class="vg-field">
                <input id="vgDev" class="vg-input" type="text" readonly>
                <button class="vg-icon" id="vgCopyDev" title="Sao chép mã thiết bị">
                  <svg viewBox="0 0 24 24" fill="none"><path d="M9 9h8a2 2 0 0 1 2 2v8a 2 2 0 0 1-2 2H9a 2 2 0 0 1-2-2v-8a 2 2 0 0 1 2-2Z" stroke="currentColor" stroke-width="1.6"/><path d="M7 15H6a 2 2 0 0 1-2-2V5a 2 2 0 0 1 2-2h8a 2 2 0 0 1 2 2v1" stroke="currentColor" stroke-width="1.6"/></svg>
                  <span>Sao chép</span>
                </button>
              </div>
            </div>

            <div class="vg-actions">
              <button class="vg-btn vg-btn--ghost" id="vgCheck">Kiểm tra</button>
              <button class="vg-btn vg-btn--pri" id="vgActive">Kích hoạt</button>
            </div>
          </section>

          <section class="vg-card vg-summary">
            <div class="vg-summary-block">
              <h4>Trạng thái</h4>
              <p id="vgState">Chưa kích hoạt</p>
            </div>
            <div class="vg-summary-block">
              <h4>Hạn sử dụng</h4>
              <p id="vgExpiry">--/--/--</p>
            </div>
            <div class="vg-summary-block">
              <h4>ID Thiết bị</h4>
              <p id="vgDevDisplay">${deviceId}</p>
            </div>
          </section>
        </div>

        <div class="vg-msg" id="vgMsg">Sẵn sàng kiểm tra key.</div>

        <details id="vgDtl" hidden>
          <summary>Chi tiết kỹ thuật</summary>
          <pre class="vg-pre" id="vgRaw"></pre>
        </details>

        <div class="vg-foot">
          <span>Lớp bảo vệ VIETURE GROUP</span>
          <strong id="vgSta">Chưa kích hoạt</strong>
        </div>
      </div>`;

    document.body.appendChild(gate);

    // Store UI references
    uiState.status = $("#vgState");
    uiState.expiry = $("#vgExpiry");
    uiState.device = $("#vgDevDisplay");
    if (uiState.device) uiState.device.textContent = deviceId;

    // Restore saved key
    const savedKey = localStorage.getItem(STORAGE_LICENSE_KEY) || "";
    if (savedKey) $("#vgKey").value = savedKey;

    // Set device ID
    $("#vgDev").value = deviceId;

    // Bind events
    $("#vgPasteKey").onclick = handlePasteKey;
    $("#vgDelKey").onclick = handleDeleteKey;
    $("#vgCopyDev").onclick = handleCopyDevice;
    $("#vgReset").onclick = handleReset;
    $("#vgCheck").onclick = handleCheckKey;
    $("#vgActive").onclick = handleActivateKey;

    return gate;
  }

  // Show gate
  function showGate() {
    createGate();
    document.body.classList.add("vg-locked");
    document.getElementById("vgGate").style.display = "grid";
  }

  // Hide gate
  function hideGate() {
    const gate = document.getElementById("vgGate");
    if (gate) gate.style.display = "none";
    document.body.classList.remove("vg-locked");
  }

  // Auto-verify on load
  function autoVerify() {
    const savedKey = localStorage.getItem(STORAGE_LICENSE_KEY);
    if (!savedKey) {
      showGate();
      return;
    }

    if (validateKey(savedKey)) {
      const data = { expiresAt: null };
      updateStatus(data);
      window.dispatchEvent(new CustomEvent("viegroup-license-change", {
        detail: { state: "verified", data }
      }));
    } else {
      showGate();
      window.dispatchEvent(new CustomEvent("viegroup-license-change", {
        detail: { state: "invalid", data: {} }
      }));
    }
  }

  // Inject styles
  const styleEl = document.createElement("style");
  styleEl.textContent = `
    #vgGate {
      position: fixed;
      inset: 0;
      z-index: 2147483647;
      display: grid;
      place-items: center;
      background: rgba(3, 6, 18, 0.82);
      backdrop-filter: blur(20px);
    }
    #vgGate .vg-panel {
      width: min(860px, 95vw);
      max-height: min(720px, 95vh);
      overflow-y: auto;
      border-radius: 32px;
      padding: 36px;
      background: linear-gradient(135deg, rgba(12, 17, 38, 0.95), rgba(26, 33, 72, 0.9));
      color: #f4f6ff;
      font-family: "Inter", "SF Pro Display", system-ui, -apple-system, sans-serif;
      border: 1px solid rgba(119, 139, 255, 0.25);
      box-shadow: 0 45px 95px rgba(2, 4, 12, 0.9);
    }
    #vgGate .vg-hd {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
      margin-bottom: 32px;
    }
    #vgGate .vg-brand-block {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    #vgGate .vg-tag {
      margin: 0;
      font-size: 0.75rem;
      letter-spacing: 0.38em;
      color: #7dc8ff;
      text-transform: uppercase;
    }
    #vgGate .vg-brand {
      margin: 0;
      font-size: 2rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: #fff;
    }
    #vgGate .vg-close {
      border: none;
      background: rgba(255, 255, 255, 0.08);
      color: #fff;
      border-radius: 50%;
      width: 46px;
      height: 46px;
      display: grid;
      place-items: center;
      font-size: 1.3rem;
      cursor: pointer;
      transition: 0.2s;
    }
    #vgGate .vg-close:hover {
      background: rgba(255, 255, 255, 0.16);
    }
    #vgGate .vg-body {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 26px;
    }
    #vgGate .vg-card {
      background: rgba(255, 255, 255, 0.02);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 22px;
      padding: 22px;
      box-shadow: 0 22px 40px rgba(3, 5, 12, 0.6);
    }
    #vgGate .vg-label {
      font-size: 0.75rem;
      color: #9fb6ff;
      margin-bottom: 8px;
      letter-spacing: 0.26em;
      text-transform: uppercase;
    }
    #vgGate .vg-field {
      display: grid;
      grid-template-columns: 1fr auto auto;
      gap: 12px;
      align-items: center;
    }
    #vgGate .vg-input {
      padding: 14px;
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(5, 8, 22, 0.92);
      color: #fff;
      font-size: 1.05rem;
      width: 100%;
    }
    #vgGate .vg-icon {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px solid rgba(130, 148, 255, 0.45);
      background: rgba(9, 14, 32, 0.95);
      color: #e5eaff;
      cursor: pointer;
      transition: transform 0.2s, border-color 0.2s;
    }
    #vgGate .vg-icon:hover {
      transform: translateY(-1px);
      border-color: rgba(152, 170, 255, 0.75);
    }
    #vgGate .vg-icon svg {
      width: 17px;
      height: 17px;
      display: block;
    }
    #vgGate .vg-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 20px;
    }
    #vgGate .vg-btn {
      border: none;
      border-radius: 16px;
      padding: 13px 22px;
      font-weight: 650;
      letter-spacing: 0.18em;
      text-transform: uppercase;
      cursor: pointer;
      transition: 0.2s;
    }
    #vgGate .vg-btn--pri {
      background: linear-gradient(120deg, #6286ff, #8ab6ff);
      color: #040611;
      box-shadow: 0 16px 35px rgba(98, 134, 255, 0.45);
    }
    #vgGate .vg-btn--ghost {
      background: rgba(255, 255, 255, 0.05);
      color: #e9edff;
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    #vgGate .vg-btn:hover {
      transform: translateY(-2px);
    }
    #vgGate .vg-summary {
      display: grid;
      gap: 18px;
    }
    #vgGate .vg-summary-block {
      background: rgba(255, 255, 255, 0.03);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 18px;
      padding: 18px;
    }
    #vgGate .vg-summary-block h4 {
      margin: 0 0 6px;
      font-size: 0.78rem;
      letter-spacing: 0.3em;
      color: #7da4ff;
      text-transform: uppercase;
    }
    #vgGate .vg-summary-block p {
      margin: 0;
      color: #f5f7ff;
      font-size: 1.05rem;
      font-weight: 600;
    }
    #vgGate .vg-msg {
      margin-top: 24px;
      padding: 14px 18px;
      border-radius: 16px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.03);
      font-size: 0.95rem;
      color: #d7e2ff;
    }
    #vgGate .vg-msg.ok {
      border-color: rgba(73, 245, 196, 0.4);
      background: rgba(73, 245, 196, 0.14);
      color: #d5ffef;
    }
    #vgGate .vg-msg.warn {
      border-color: rgba(255, 214, 102, 0.4);
      background: rgba(255, 214, 102, 0.12);
      color: #fff2c0;
    }
    #vgGate .vg-msg.err {
      border-color: rgba(255, 115, 115, 0.45);
      background: rgba(255, 95, 95, 0.12);
      color: #ffd7d7;
    }
    body.vg-locked {
      overflow: hidden;
    }
    body.vg-locked > *:not(#vgGate) {
      filter: blur(4px);
      pointer-events: none !important;
      user-select: none !important;
    }
    #vgGate details {
      margin-top: 16px;
      border: 1px dashed rgba(255, 255, 255, 0.14);
      border-radius: 14px;
      overflow: hidden;
    }
    #vgGate summary {
      padding: 12px 18px;
      cursor: pointer;
      list-style: none;
      background: rgba(4, 7, 18, 0.92);
      color: #c1ceff;
      font-weight: 600;
    }
    #vgGate summary::-webkit-details-marker {
      display: none;
    }
    #vgGate .vg-pre {
      margin: 0;
      padding: 14px 18px;
      background: rgba(2, 4, 12, 0.9);
      color: #d1dbff;
      max-height: 220px;
      overflow: auto;
      font-family: "JetBrains Mono", "SFMono-Regular", monospace;
      font-size: 0.85rem;
    }
    #vgGate .vg-foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 16px;
      color: #b8c6ff;
      font-size: 0.85rem;
      letter-spacing: 0.18em;
      text-transform: uppercase;
    }
    #vgGate .vg-foot strong {
      font-size: 1rem;
      color: #fff;
    }
    @media (max-width: 720px) {
      #vgGate .vg-body {
        grid-template-columns: 1fr;
      }
      #vgGate .vg-field {
        grid-template-columns: 1fr;
      }
      #vgGate .vg-panel {
        padding: 28px;
      }
    }
  `;
  document.head.appendChild(styleEl);

  // Initialize
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoVerify);
  } else {
    autoVerify();
  }

  // Expose API
  window.VIEGROUPKeyGate = {
    show: showGate,
    hide: hideGate,
    reset() {
      localStorage.removeItem(STORAGE_LICENSE_KEY);
      showGate();
    }
  };
})();

// Particles Canvas
(function(){
  const canvas=document.getElementById("particles-canvas"); if(!canvas) return;
  const ctx=canvas.getContext("2d"), dpr=Math.min(window.devicePixelRatio||1,2);
  let W=0,H=0, particles=[], raf=0, cursor={x:-9999,y:-9999};
  const conf={densityBase:.0001,maxSpeed:.35,size:[1.2,2.4],linkDist:110,linkAlpha:.12};

  function rand(a,b){return a+Math.random()*(b-a)}
  function resize(){
    const w=window.innerWidth, h=window.innerHeight;
    W=canvas.width=Math.floor(w*dpr); H=canvas.height=Math.floor(h*dpr);
    canvas.style.width=w+"px"; canvas.style.height=h+"px";
    const n=Math.floor(W*H*conf.densityBase/(dpr*dpr));
    particles.length=0;
    for(let i=0;i<n;i++){
      particles.push({x:Math.random()*W,y:Math.random()*H,vx:rand(-conf.maxSpeed,conf.maxSpeed),vy:rand(-conf.maxSpeed,conf.maxSpeed),r:rand(conf.size[0],conf.size[1])*dpr});
    }
  }
  function step(){
    ctx.clearRect(0,0,W,H);
    for(const p of particles){
      p.x+=p.vx; p.y+=p.vy;
      if(p.x<0||p.x>W) p.vx*=-1;
      if(p.y<0||p.y>H) p.vy*=-1;
      const dx=p.x-cursor.x, dy=p.y-cursor.y, dd=dx*dx+dy*dy;
      if(dd<19600*dpr*dpr){const ax=-.0008*dx; p.vx+=ax*dx; p.vy+=ax*dy;}
      ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,2*Math.PI); ctx.fillStyle="rgba(255,255,255,0.6)"; ctx.fill();
    }
    for(let i=0;i<particles.length;i++){
      const a=particles[i];
      for(let j=i+1;j<particles.length;j++){
        const b=particles[j], dx=a.x-b.x, dy=a.y-b.y, d=Math.hypot(dx,dy);
        if(d<conf.linkDist*dpr){
          const alpha=(1-d/(conf.linkDist*dpr))*conf.linkAlpha;
          ctx.strokeStyle=`rgba(124,242,211,${alpha})`; ctx.lineWidth=.7*dpr;
          ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
        }
      }
    }
    raf=requestAnimationFrame(step);
  }
  function move(e){
    if(e.touches&&e.touches[0]){cursor.x=e.touches[0].clientX*dpr; cursor.y=e.touches[0].clientY*dpr;}
    else{cursor.x=(e.clientX??-9999)*dpr; cursor.y=(e.clientY??-9999)*dpr;}
  }
  function leave(){cursor.x=cursor.y=-9999}

  window.addEventListener("resize",resize,{passive:true});
  window.addEventListener("mousemove",move,{passive:true});
  window.addEventListener("touchmove",move,{passive:true});
  window.addEventListener("mouseleave",leave,{passive:true});
  resize(); cancelAnimationFrame(raf); raf=requestAnimationFrame(step);
})();

// App Logic
document.addEventListener("DOMContentLoaded", function() {
  const store = {
    get(k, def) {
      try {
        const v = localStorage.getItem(k);
        return v === null ? def : JSON.parse(v);
      } catch(e) {
        return def;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch(e) {}
    }
  };

  // Settings Management
  const settings = {
    animations: store.get('setting_animations', true),
    particles: store.get('setting_particles', true),
    sounds: store.get('setting_sounds', true),
    showFPS: store.get('setting_showFPS', true),
    showSystemStats: store.get('setting_showSystemStats', true),
    showActivityLog: store.get('setting_showActivityLog', true)
  };

  function applySettings() {
    document.body.classList.toggle('no-animations', !settings.animations);
    document.body.classList.toggle('no-particles', !settings.particles);
    
    const fpsCard = document.querySelector('.fps-card');
    const statGrid = document.querySelector('.stat-grid');
    const activityLog = document.getElementById('activityLog');
    
    if (fpsCard) fpsCard.style.display = settings.showFPS ? 'block' : 'none';
    if (statGrid) statGrid.style.display = settings.showSystemStats ? 'grid' : 'none';
    if (activityLog) activityLog.parentElement.style.display = settings.showActivityLog ? 'grid' : 'none';
  }

  function loadSettings() {
    document.getElementById('enableAnimations').checked = settings.animations;
    document.getElementById('enableParticles').checked = settings.particles;
    document.getElementById('enableSounds').checked = settings.sounds;
    document.getElementById('showFPS').checked = settings.showFPS;
    document.getElementById('showSystemStats').checked = settings.showSystemStats;
    document.getElementById('showActivityLog').checked = settings.showActivityLog;
    
    applySettings();
  }

  function saveSettings() {
    settings.animations = document.getElementById('enableAnimations').checked;
    settings.particles = document.getElementById('enableParticles').checked;
    settings.sounds = document.getElementById('enableSounds').checked;
    settings.showFPS = document.getElementById('showFPS').checked;
    settings.showSystemStats = document.getElementById('showSystemStats').checked;
    settings.showActivityLog = document.getElementById('showActivityLog').checked;
    
    store.set('setting_animations', settings.animations);
    store.set('setting_particles', settings.particles);
    store.set('setting_sounds', settings.sounds);
    store.set('setting_showFPS', settings.showFPS);
    store.set('setting_showSystemStats', settings.showSystemStats);
    store.set('setting_showActivityLog', settings.showActivityLog);
    
    applySettings();
  }

  // Sound Effects
  function playSound(frequency = 1180, duration = 0.18) {
    if (!settings.sounds) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.05);
    } catch(e) {}
  }

  // Notification
  function showNotification(message, type = 'success') {
    const notif = document.getElementById('notification');
    notif.textContent = message;
    notif.className = `notification ${type}`;
    notif.classList.add('show');
    playSound(type === 'success' ? 1400 : 900);
    setTimeout(() => notif.classList.remove('show'), 3000);
  }

  // System Stats Simulation
  function updateSystemStats() {
    const cpuPercent = Math.floor(Math.random() * 30) + 20;
    const ramPercent = Math.floor(Math.random() * 40) + 30;
    const networkPercent = Math.floor(Math.random() * 50) + 20;

    document.getElementById('cpu-percent').textContent = cpuPercent + '%';
    document.getElementById('ram-percent').textContent = ramPercent + '%';
    document.getElementById('network-percent').textContent = networkPercent + '%';

    const circumference = 2 * Math.PI * 40;
    document.getElementById('cpu-progress').style.strokeDashoffset = circumference - (cpuPercent / 100) * circumference;
    document.getElementById('ram-progress').style.strokeDashoffset = circumference - (ramPercent / 100) * circumference;
    document.getElementById('network-progress').style.strokeDashoffset = circumference - (networkPercent / 100) * circumference;
  }

  // Network Stats
  function updateNetworkStats() {
    const ping = Math.floor(Math.random() * 30) + 10;
    const jitter = Math.floor(Math.random() * 10) + 1;
    const loss = (Math.random() * 2).toFixed(1);

    document.getElementById('pingValue').textContent = ping + ' ms';
    document.getElementById('jitterValue').textContent = jitter + ' ms';
    document.getElementById('lossValue').textContent = loss + ' %';
  }

  // FPS Chart
  const fpsData = [];
  const maxFpsPoints = 60;
  
  function updateFPSChart() {
    const fps = Math.floor(Math.random() * 30) + 50;
    fpsData.push(fps);
    if (fpsData.length > maxFpsPoints) fpsData.shift();

    document.getElementById('currentFps').textContent = fps + ' FPS';

    const points = fpsData.map((val, idx) => {
      const x = (idx / (maxFpsPoints - 1)) * 360;
      const y = 200 - ((val - 30) / (144 - 30)) * 200;
      return `${x},${y}`;
    }).join(' ');

    document.getElementById('fpsLine').setAttribute('points', points);
  }

  // Activity Log
  function addActivityLog(text) {
    const log = document.getElementById('activityLog');
    const now = new Date();
    const time = now.toLocaleTimeString('vi-VN');
    
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `<span class="time">${time}</span><span class="text">${text}</span>`;
    
    log.insertBefore(item, log.firstChild);
    
    if (log.children.length > 10) {
      log.removeChild(log.lastChild);
    }
  }

  // Feature Toggles
  document.querySelectorAll('.feature input[type="checkbox"]').forEach((toggle, index) => {
    const feature = toggle.dataset.feature;
    toggle.checked = store.get(`feature_${feature}`, false);
    toggle.closest('.feature').style.setProperty('--index', index);
    
    toggle.addEventListener('change', function() {
      store.set(`feature_${feature}`, this.checked);
      const featureName = this.closest('.feature').querySelector('.feature-name').textContent.trim();
      showNotification(`${featureName}: ${this.checked ? 'BẬT' : 'TẮT'}`);
      addActivityLog(`${featureName} đã ${this.checked ? 'bật' : 'tắt'}`);
      playSound(this.checked ? 1600 : 1000);
    });
  });

  // Update intervals
  setInterval(updateSystemStats, 2000);
  setInterval(updateNetworkStats, 3000);
  setInterval(updateFPSChart, 500);

  // Initial updates
  updateSystemStats();
  updateNetworkStats();
  updateFPSChart();
  loadSettings();
  
  // Add animation indices
  document.querySelectorAll('.stat-card').forEach((card, i) => {
    card.style.setProperty('--index', i);
  });
  document.querySelectorAll('.hero-card').forEach((card, i) => {
    card.style.setProperty('--index', i);
  });
  
  setTimeout(() => addActivityLog('Hệ thống đã sẵn sàng'), 500);
  setTimeout(() => addActivityLog('Đã kết nối API Server'), 1500);
  
  // Settings event listeners
  document.querySelectorAll('.settings-section input[type="checkbox"]').forEach(checkbox => {
    checkbox.addEventListener('change', saveSettings);
  });
});

// Support Modal
function openSupportModal() {
  document.getElementById('supportModal').classList.add('show');
}

function closeSupportModal() {
  document.getElementById('supportModal').classList.remove('show');
}

// Settings Panel
function openSettings() {
  document.getElementById('settingsPanel').classList.add('show');
}

function openSettingsPanel() {
  openSettings();
}

function closeSettingsPanel() {
  document.getElementById('settingsPanel').classList.remove('show');
}

// Game Launch
function openFreeFire() {
  const notif = document.getElementById('notification');
  notif.textContent = '🎮 Đang khởi chạy Free Fire...';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 3000);
  
  setTimeout(() => {
    window.location.href = 'freefire://';
  }, 500);
}

function openFreeFireMax() {
  const notif = document.getElementById('notification');
  notif.textContent = '🎮 Đang khởi chạy Free Fire MAX...';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 3000);
  
  setTimeout(() => {
    window.location.href = 'freefiremax://';
  }, 500);
}


// Settings Panel
function openSettings() {
  document.getElementById('settingsPanel').classList.add('show');
}

function openSettingsPanel() {
  openSettings();
}

function closeSettingsPanel() {
  document.getElementById('settingsPanel').classList.remove('show');
}

// Export/Import Config
function exportConfig() {
  const config = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    features: {},
    settings: {}
  };
  
  // Export all features
  document.querySelectorAll('.feature input[type="checkbox"]').forEach(toggle => {
    const feature = toggle.dataset.feature;
    config.features[feature] = toggle.checked;
  });
  
  // Export all settings
  config.settings = {
    animations: document.getElementById('enableAnimations').checked,
    particles: document.getElementById('enableParticles').checked,
    sounds: document.getElementById('enableSounds').checked,
    showFPS: document.getElementById('showFPS').checked,
    showSystemStats: document.getElementById('showSystemStats').checked,
    showActivityLog: document.getElementById('showActivityLog').checked
  };
  
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `regedit-config-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  
  const notif = document.getElementById('notification');
  notif.textContent = '✅ Đã export config thành công!';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 3000);
}

function importConfig() {
  const input = document.getElementById('importFileInput');
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const config = JSON.parse(event.target.result);
        
        // Import features
        if (config.features) {
          Object.keys(config.features).forEach(feature => {
            const toggle = document.querySelector(`input[data-feature="${feature}"]`);
            if (toggle) {
              toggle.checked = config.features[feature];
              localStorage.setItem(`feature_${feature}`, JSON.stringify(config.features[feature]));
            }
          });
        }
        
        // Import settings
        if (config.settings) {
          if (config.settings.animations !== undefined) {
            document.getElementById('enableAnimations').checked = config.settings.animations;
            localStorage.setItem('setting_animations', JSON.stringify(config.settings.animations));
          }
          if (config.settings.particles !== undefined) {
            document.getElementById('enableParticles').checked = config.settings.particles;
            localStorage.setItem('setting_particles', JSON.stringify(config.settings.particles));
          }
          if (config.settings.sounds !== undefined) {
            document.getElementById('enableSounds').checked = config.settings.sounds;
            localStorage.setItem('setting_sounds', JSON.stringify(config.settings.sounds));
          }
          if (config.settings.showFPS !== undefined) {
            document.getElementById('showFPS').checked = config.settings.showFPS;
            localStorage.setItem('setting_showFPS', JSON.stringify(config.settings.showFPS));
          }
          if (config.settings.showSystemStats !== undefined) {
            document.getElementById('showSystemStats').checked = config.settings.showSystemStats;
            localStorage.setItem('setting_showSystemStats', JSON.stringify(config.settings.showSystemStats));
          }
          if (config.settings.showActivityLog !== undefined) {
            document.getElementById('showActivityLog').checked = config.settings.showActivityLog;
            localStorage.setItem('setting_showActivityLog', JSON.stringify(config.settings.showActivityLog));
          }
        }
        
        const notif = document.getElementById('notification');
        notif.textContent = '✅ Đã import config thành công!';
        notif.className = 'notification success';
        notif.classList.add('show');
        setTimeout(() => notif.classList.remove('show'), 3000);
        
        setTimeout(() => location.reload(), 1500);
      } catch (error) {
        const notif = document.getElementById('notification');
        notif.textContent = '❌ File config không hợp lệ!';
        notif.className = 'notification error';
        notif.classList.add('show');
        setTimeout(() => notif.classList.remove('show'), 3000);
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function resetAllSettings() {
  if (!confirm('Bạn có chắc muốn reset tất cả cài đặt về mặc định?')) return;
  
  // Clear all localStorage
  const keys = Object.keys(localStorage);
  keys.forEach(key => {
    if (key.startsWith('feature_') || key.startsWith('setting_')) {
      localStorage.removeItem(key);
    }
  });
  
  const notif = document.getElementById('notification');
  notif.textContent = '✅ Đã reset tất cả cài đặt!';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 3000);
  
  setTimeout(() => location.reload(), 1500);
}


// Theme Customizer Functions
function openThemeCustomizer() {
  const modal = document.getElementById('themeCustomizer');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.style.overflow = 'hidden';
  
  // Load saved theme
  const savedTheme = localStorage.getItem('app_theme') || 'purple';
  updateActiveTheme(savedTheme);
}

function closeThemeCustomizer() {
  const modal = document.getElementById('themeCustomizer');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.style.overflow = '';
}

function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('app_theme', theme);
  updateActiveTheme(theme);
  
  // Play sound
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain).connect(ctx.destination);
    osc.frequency.value = 1500;
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch(e) {}
  
  // Show notification
  const notif = document.getElementById('notification');
  notif.textContent = `✨ Đã chuyển sang theme ${theme.toUpperCase()}`;
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 2000);
}

function updateActiveTheme(theme) {
  document.querySelectorAll('.preset-btn').forEach(btn => {
    if (btn.dataset.theme === theme) {
      btn.classList.add('!border-purple-500', '!bg-purple-500/20', '!scale-105', '!shadow-lg', '!shadow-purple-500/50');
    } else {
      btn.classList.remove('!border-purple-500', '!bg-purple-500/20', '!scale-105', '!shadow-lg', '!shadow-purple-500/50');
    }
  });
}

function toggleParticles() {
  const enabled = document.getElementById('particlesToggle').checked;
  document.body.classList.toggle('no-particles', !enabled);
  localStorage.setItem('particles_enabled', enabled);
  
  const notif = document.getElementById('notification');
  notif.textContent = enabled ? '✅ Particles: BẬT' : '❌ Particles: TẮT';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 2000);
}

function toggleGlow() {
  const enabled = document.getElementById('glowToggle').checked;
  document.body.classList.toggle('no-glow', !enabled);
  localStorage.setItem('glow_enabled', enabled);
  
  const notif = document.getElementById('notification');
  notif.textContent = enabled ? '✨ Glow: BẬT' : '🌑 Glow: TẮT';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 2000);
}

function toggleSound() {
  const enabled = document.getElementById('soundToggle').checked;
  localStorage.setItem('sound_enabled', enabled);
  
  if (enabled) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain).connect(ctx.destination);
      osc.frequency.value = 1200;
      gain.gain.setValueAtTime(0.1, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start();
      osc.stop(ctx.currentTime + 0.15);
    } catch(e) {}
  }
  
  const notif = document.getElementById('notification');
  notif.textContent = enabled ? '🔊 Âm thanh: BẬT' : '🔇 Âm thanh: TẮT';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 2000);
}

function resetTheme() {
  if (!confirm('Bạn có chắc muốn đặt lại theme về mặc định?')) return;
  
  applyTheme('purple');
  document.getElementById('particlesToggle').checked = true;
  document.getElementById('glowToggle').checked = true;
  document.getElementById('soundToggle').checked = true;
  
  document.body.classList.remove('no-particles', 'no-glow');
  localStorage.setItem('particles_enabled', true);
  localStorage.setItem('glow_enabled', true);
  localStorage.setItem('sound_enabled', true);
  
  const notif = document.getElementById('notification');
  notif.textContent = '🔄 Đã đặt lại theme mặc định!';
  notif.className = 'notification success';
  notif.classList.add('show');
  setTimeout(() => notif.classList.remove('show'), 2000);
}

// Load theme on page load
document.addEventListener('DOMContentLoaded', function() {
  const savedTheme = localStorage.getItem('app_theme') || 'purple';
  const particlesEnabled = localStorage.getItem('particles_enabled') !== 'false';
  const glowEnabled = localStorage.getItem('glow_enabled') !== 'false';
  const soundEnabled = localStorage.getItem('sound_enabled') !== 'false';
  
  document.body.setAttribute('data-theme', savedTheme);
  document.body.classList.toggle('no-particles', !particlesEnabled);
  document.body.classList.toggle('no-glow', !glowEnabled);
  
  if (document.getElementById('particlesToggle')) {
    document.getElementById('particlesToggle').checked = particlesEnabled;
  }
  if (document.getElementById('glowToggle')) {
    document.getElementById('glowToggle').checked = glowEnabled;
  }
  if (document.getElementById('soundToggle')) {
    document.getElementById('soundToggle').checked = soundEnabled;
  }
});

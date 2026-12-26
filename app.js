/**
 * MaintHub Predictive Maintenance Platform
 * Industrial Precision IoT & AI Diagnostics Engine
 */

document.addEventListener('DOMContentLoaded', () => {
  // State Store
  const state = {
    activeView: 'view-dashboard',
    isConnected: true,
    activeDevice: 'ESP32_LATHE_01',
    isDesktopMode: false,
    telemetry: {
      temp: 34.2,
      rpm: 1485,
      humidity: 42.8,
      vibration: 0.02,
      vibX: 0.02,
      vibY: 0.018,
      vibZ: 0.022,
      healthScore: 98,
      estimatedRul: 450,
      confidence: 94
    },
    streamPaused: false,
    rawPackets: [],
    workOrders: [
      {
        id: 'WO-8492',
        title: 'Motor Bearing Lubrication & Acoustic Check',
        priority: 'High Priority',
        due: 'Due in 48 hrs',
        desc: 'Apply ISO VG 220 synthetic grease to drive end bearing. Verify acoustic envelope reduction.',
        assigned: 'Tech J. Miller',
        status: 'Active'
      },
      {
        id: 'WO-8480',
        title: 'Laser Spindle Alignment Inspection',
        priority: 'Scheduled',
        due: 'Next Week',
        desc: 'Routine 6-month laser dial indicator alignment check on main chuck drive.',
        assigned: 'Tech R. Sanchez',
        status: 'Active'
      },
      {
        id: 'WO-8472',
        title: 'ESP32 Accelerometer Calibration',
        priority: 'Routine',
        due: 'Aug 28',
        desc: 'Zero-point offset drift check on MPU-6050 vibration pickup sensor.',
        assigned: 'Maintenance Team',
        status: 'Active'
      }
    ]
  };

  // DOM Elements
  const appContainer = document.getElementById('app-container');
  const pageHeaderTitle = document.getElementById('page-header-title');
  const navItems = document.querySelectorAll('.nav-item');
  const viewSections = document.querySelectorAll('.view-section');
  const toastContainer = document.getElementById('toast-container');
  
  // Dashboard Elements
  const healthGauge = document.getElementById('health-gauge');
  const healthScoreVal = document.getElementById('health-score-val');
  const dashTemp = document.getElementById('dash-temp');
  const dashRpm = document.getElementById('dash-rpm');
  const dashHumidity = document.getElementById('dash-humidity');
  const dashPeakVib = document.getElementById('dash-peak-vib');
  const vibSparkline = document.getElementById('vib-sparkline');
  const btnGotoAi = document.getElementById('btn-goto-ai');

  // Bluetooth Elements
  const btActiveDeviceName = document.getElementById('bt-active-device-name');
  const btConnectionStateText = document.getElementById('bt-connection-state-text');
  const btStatusIconWrap = document.getElementById('bt-status-icon-wrap');
  const btRssiVal = document.getElementById('bt-rssi-val');
  const btLastSync = document.getElementById('bt-last-sync');
  const btTerminalStream = document.getElementById('bt-terminal-stream');
  const btnClearStream = document.getElementById('btn-clear-stream');
  const btnScanBt = document.getElementById('btn-scan-bt');
  const scanBtnLabel = document.getElementById('scan-btn-label');
  const btnBtDisconnect = document.getElementById('btn-bt-disconnect');

  // Live Telemetry Elements
  const btnViewGauges = document.getElementById('btn-view-gauges');
  const btnViewRaw = document.getElementById('btn-view-raw');
  const liveGaugesContainer = document.getElementById('live-gauges-container');
  const liveRawContainer = document.getElementById('live-raw-container');
  const rawDataTbody = document.getElementById('raw-data-tbody');

  const liveGaugeTempVal = document.getElementById('live-gauge-temp-val');
  const liveGaugeTempPath = document.getElementById('live-gauge-temp-path');
  const liveGaugeHumVal = document.getElementById('live-gauge-hum-val');
  const liveGaugeHumPath = document.getElementById('live-gauge-hum-path');
  const liveGaugeRpmVal = document.getElementById('live-gauge-rpm-val');
  const liveGaugeRpmPath = document.getElementById('live-gauge-rpm-path');
  const liveGaugeVibVal = document.getElementById('live-gauge-vib-val');
  const liveGaugeVibPath = document.getElementById('live-gauge-vib-path');

  const liveChartX = document.getElementById('live-chart-x');
  const liveChartY = document.getElementById('live-chart-y');
  const liveChartZ = document.getElementById('live-chart-z');

  // AI Elements
  const aiChatMessages = document.getElementById('ai-chat-messages');
  const aiChatForm = document.getElementById('ai-chat-form');
  const aiChatInput = document.getElementById('ai-chat-input');
  const btnCreateWoFromAi = document.getElementById('btn-create-wo-from-ai');

  // Maintenance Elements
  const workOrdersContainer = document.getElementById('work-orders-container');
  const btnOpenNewWoModal = document.getElementById('btn-open-new-wo-modal');
  const modalWorkOrder = document.getElementById('modal-work-order');
  const btnCloseWoModal = document.getElementById('btn-close-wo-modal');
  const btnCancelWo = document.getElementById('btn-cancel-wo');
  const formCreateWo = document.getElementById('form-create-wo');

  // Layout & Top Header buttons
  const btnToggleLayout = document.getElementById('btn-toggle-layout');
  const layoutIcon = document.getElementById('layout-icon');
  const btnNotifications = document.getElementById('btn-notifications');
  const brandHomeBtn = document.getElementById('brand-home-btn');

  // =========================================================================
  // TOAST NOTIFICATIONS HELPER
  // =========================================================================
  function showToast(message, icon = 'info', type = 'primary') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <span class="material-symbols-outlined text-[18px] text-${type}">${icon}</span>
      <span>${message}</span>
    `;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 3200);
  }

  // =========================================================================
  // NAVIGATION ROUTER
  // =========================================================================
  const viewTitles = {
    'view-dashboard': 'Dashboard',
    'view-bluetooth': 'Bluetooth',
    'view-live': 'Live Telemetry',
    'view-ai-diagnostics': 'AI Diagnostics',
    'view-maintenance': 'Maintenance'
  };

  function switchView(targetViewId) {
    if (!targetViewId || !document.getElementById(targetViewId)) return;

    state.activeView = targetViewId;
    
    // Update active nav button
    navItems.forEach(item => {
      if (item.getAttribute('data-view') === targetViewId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update view sections
    viewSections.forEach(section => {
      if (section.id === targetViewId) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    // Update Header Title
    if (pageHeaderTitle) {
      pageHeaderTitle.textContent = viewTitles[targetViewId] || 'Dashboard';
    }

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Nav item click handler
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = item.getAttribute('data-view');
      const href = item.getAttribute('href');
      if (href) window.location.hash = href;
      switchView(targetView);
    });
  });

  // Handle URL hash changes
  function handleHashRoute() {
    const hash = window.location.hash.replace('#', '');
    const routeMap = {
      '': 'view-dashboard',
      'dashboard': 'view-dashboard',
      'bluetooth': 'view-bluetooth',
      'live': 'view-live',
      'ai-diagnostics': 'view-ai-diagnostics',
      'maintenance': 'view-maintenance'
    };
    const target = routeMap[hash] || 'view-dashboard';
    switchView(target);
  }

  window.addEventListener('hashchange', handleHashRoute);
  handleHashRoute();

  if (brandHomeBtn) {
    brandHomeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.hash = '#dashboard';
      switchView('view-dashboard');
    });
  }

  if (btnGotoAi) {
    btnGotoAi.addEventListener('click', () => {
      window.location.hash = '#ai-diagnostics';
      switchView('view-ai-diagnostics');
    });
  }

  // =========================================================================
  // VIEWPORT LAYOUT TOGGLE (Mobile Handheld vs Industrial Console View)
  // =========================================================================
  if (btnToggleLayout) {
    btnToggleLayout.addEventListener('click', () => {
      state.isDesktopMode = !state.isDesktopMode;
      if (state.isDesktopMode) {
        appContainer.classList.add('desktop-mode');
        layoutIcon.textContent = 'smartphone';
        showToast('Switched to Industrial Console Wide View', 'desktop_windows', 'primary');
      } else {
        appContainer.classList.remove('desktop-mode');
        layoutIcon.textContent = 'devices';
        showToast('Switched to Handheld Mobile View', 'smartphone', 'primary');
      }
    });
  }

  // Notifications Bell
  if (btnNotifications) {
    btnNotifications.addEventListener('click', () => {
      showToast('No new unacknowledged critical alarms.', 'notifications_active', 'primary');
    });
  }

  // Profile avatar
  const btnProfile = document.getElementById('btn-profile');
  if (btnProfile) {
    btnProfile.addEventListener('click', () => {
      showToast('Logged in as Lead Reliability Engineer (Badge #8849)', 'verified_user', 'primary');
    });
  }

  // =========================================================================
  // REAL-TIME TELEMETRY ENGINE & SENSORS SIMULATION
  // =========================================================================
  let timeTick = 0;

  function updateSensors() {
    if (!state.isConnected) return;

    timeTick += 0.4;

    // Simulate micro variations in motor parameters
    const tempDelta = (Math.sin(timeTick * 0.1) * 0.4 + (Math.random() * 0.2 - 0.1));
    state.telemetry.temp = +(34.2 + tempDelta).toFixed(1);

    const rpmDelta = Math.round(Math.sin(timeTick * 0.2) * 8 + (Math.random() * 12 - 6));
    state.telemetry.rpm = 1485 + rpmDelta;

    const humDelta = (Math.sin(timeTick * 0.05) * 0.5 + (Math.random() * 0.2 - 0.1));
    state.telemetry.humidity = +(42.8 + humDelta).toFixed(1);

    const vibNoise = +(0.02 + Math.abs(Math.sin(timeTick * 0.3) * 0.015) + (Math.random() * 0.005)).toFixed(3);
    state.telemetry.vibration = vibNoise;

    // 1. Update Dashboard Widgets
    if (dashTemp) dashTemp.textContent = state.telemetry.temp;
    if (dashRpm) dashRpm.textContent = state.telemetry.rpm;
    if (dashHumidity) dashHumidity.textContent = state.telemetry.humidity;
    if (dashPeakVib) dashPeakVib.textContent = vibNoise;

    // 2. Update Live Telemetry Screen Gauges
    if (liveGaugeTempVal) liveGaugeTempVal.textContent = (state.telemetry.temp + 31.0).toFixed(1); // Core temp
    if (liveGaugeTempPath) {
      const coreTemp = state.telemetry.temp + 31.0;
      liveGaugeTempPath.setAttribute('stroke-dasharray', `${Math.min(coreTemp, 100)}, 100`);
    }

    if (liveGaugeHumVal) liveGaugeHumVal.textContent = state.telemetry.humidity;
    if (liveGaugeHumPath) {
      liveGaugeHumPath.setAttribute('stroke-dasharray', `${state.telemetry.humidity}, 100`);
    }

    if (liveGaugeRpmVal) liveGaugeRpmVal.textContent = (state.telemetry.rpm * 2.15).toFixed(0);
    if (liveGaugeRpmPath) {
      const driveRpmPct = ((state.telemetry.rpm * 2.15) / 4000) * 100;
      liveGaugeRpmPath.setAttribute('stroke-dasharray', `${Math.min(driveRpmPct, 100)}, 100`);
    }

    if (liveGaugeVibVal) liveGaugeVibVal.textContent = (vibNoise * 60).toFixed(2);
    if (liveGaugeVibPath) {
      const vibGaugePct = ((vibNoise * 60) / 3.0) * 100;
      liveGaugeVibPath.setAttribute('stroke-dasharray', `${Math.min(vibGaugePct, 100)}, 100`);
    }

    // 3. Append to Terminal Serial Stream
    if (btTerminalStream && !state.streamPaused) {
      const packetLine = document.createElement('div');
      packetLine.className = 'term-line term-prefix';
      const now = new Date().toLocaleTimeString();
      packetLine.textContent = `> [${now}] ${state.activeDevice} T:${state.telemetry.temp}°C RPM:${state.telemetry.rpm} VIB:${vibNoise}g [CRC:OK]`;
      btTerminalStream.appendChild(packetLine);
      
      // Keep terminal tidy
      while (btTerminalStream.children.length > 25) {
        btTerminalStream.removeChild(btTerminalStream.children[0]);
      }
      btTerminalStream.scrollTop = btTerminalStream.scrollHeight;
    }

    // 4. Update Raw Data Table
    if (rawDataTbody) {
      const tr = document.createElement('tr');
      tr.className = 'hover:bg-surface-container-high transition-colors';
      tr.innerHTML = `
        <td class="p-2.5 text-on-surface-variant">${new Date().toLocaleTimeString()}</td>
        <td class="p-2.5 font-bold text-tertiary">${state.telemetry.temp}°C</td>
        <td class="p-2.5 text-primary">${state.telemetry.rpm}</td>
        <td class="p-2.5 text-on-surface">${vibNoise} / ${(vibNoise*0.9).toFixed(3)} / ${(vibNoise*1.1).toFixed(3)}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded-full bg-primary/20 text-primary text-[10px]">NOMINAL</span></td>
      `;
      rawDataTbody.insertBefore(tr, rawDataTbody.firstChild);
      while (rawDataTbody.children.length > 12) {
        rawDataTbody.removeChild(rawDataTbody.lastChild);
      }
    }
  }

  // Run telemetry loop every 800ms
  setInterval(updateSensors, 800);

  // Clear Terminal Button
  if (btnClearStream) {
    btnClearStream.addEventListener('click', () => {
      if (btTerminalStream) {
        btTerminalStream.innerHTML = '<div class="term-line term-dim">> STREAM BUFFER CLEARED</div>';
      }
    });
  }

  // =========================================================================
  // 3-AXIS VIBRATION SPECTRUM BEZIER WAVE SYNTHESIS
  // =========================================================================
  function generateSineBezier(offset, amplitude, freq, speed) {
    let d = `M0,${offset} `;
    const points = 8;
    for (let i = 1; i <= points; i++) {
      const x1 = (i * 40) - 20;
      const y1 = offset + (Math.sin(speed + i * freq) * amplitude) + (Math.random() * 4 - 2);
      const x2 = i * 40;
      const y2 = offset + (Math.cos(speed + i * freq) * amplitude) + (Math.random() * 4 - 2);
      d += `Q${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} `;
    }
    return d;
  }

  let waveTick = 0;
  function updateVibrationSpectrum() {
    waveTick += 0.3;
    if (liveChartX && liveChartY && liveChartZ) {
      liveChartX.setAttribute('d', generateSineBezier(60, 24, 0.5, waveTick * 1.3));
      liveChartY.setAttribute('d', generateSineBezier(60, 16, 0.35, waveTick * 0.9 + 2));
      liveChartZ.setAttribute('d', generateSineBezier(60, 32, 0.7, waveTick * 1.6 + 4));
    }

    // Sparkline on Dashboard
    if (vibSparkline) {
      vibSparkline.setAttribute('d', generateSineBezier(20, 10, 0.4, waveTick * 1.1));
    }
  }

  setInterval(updateVibrationSpectrum, 120);

  // =========================================================================
  // LIVE TELEMETRY VIEW TOGGLES (Gauges vs Raw Data)
  // =========================================================================
  if (btnViewGauges && btnViewRaw) {
    btnViewGauges.addEventListener('click', () => {
      btnViewGauges.className = 'flex-1 py-2 bg-surface-bright text-on-surface rounded font-label-sm flex items-center justify-center gap-1.5 transition-colors';
      btnViewRaw.className = 'flex-1 py-2 text-on-surface-variant hover:text-on-surface rounded font-label-sm flex items-center justify-center gap-1.5 transition-colors';
      liveGaugesContainer.classList.remove('hidden');
      liveRawContainer.classList.add('hidden');
    });

    btnViewRaw.addEventListener('click', () => {
      btnViewRaw.className = 'flex-1 py-2 bg-surface-bright text-on-surface rounded font-label-sm flex items-center justify-center gap-1.5 transition-colors';
      btnViewGauges.className = 'flex-1 py-2 text-on-surface-variant hover:text-on-surface rounded font-label-sm flex items-center justify-center gap-1.5 transition-colors';
      liveGaugesContainer.classList.add('hidden');
      liveRawContainer.classList.remove('hidden');
    });
  }

  // =========================================================================
  // BLUETOOTH CONNECTIVITY & DEVICE SCANNING
  // =========================================================================
  if (btnScanBt) {
    btnScanBt.addEventListener('click', async () => {
      scanBtnLabel.textContent = 'Scanning...';
      btnScanBt.disabled = true;

      // Web Bluetooth API attempt if available
      if (navigator.bluetooth && navigator.bluetooth.requestDevice) {
        try {
          showToast('Opening Web Bluetooth Device Picker...', 'bluetooth_searching', 'primary');
          const device = await navigator.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: ['battery_service']
          });
          if (device) {
            connectToDevice(device.name || 'ESP32_Custom_Node');
          }
        } catch (err) {
          console.log('Bluetooth picker canceled/error:', err);
          showToast('Web Bluetooth scan completed (Simulation Mode Active)', 'bluetooth', 'primary');
        }
      } else {
        showToast('Scanning 2.4GHz BLE Industrial Spectrum...', 'bluetooth_searching', 'primary');
      }

      setTimeout(() => {
        scanBtnLabel.textContent = 'Scan';
        btnScanBt.disabled = false;
        showToast('Discovered 3 industrial nodes with active BLE beacons', 'check_circle', 'success');
      }, 1500);
    });
  }

  function connectToDevice(deviceName) {
    state.activeDevice = deviceName;
    state.isConnected = true;
    
    if (btActiveDeviceName) btActiveDeviceName.textContent = deviceName;
    if (btConnectionStateText) btConnectionStateText.textContent = 'Connected • Streaming Active';
    if (btStatusIconWrap) {
      btStatusIconWrap.innerHTML = '<span class="material-symbols-outlined text-primary" style="font-variation-settings: \'FILL\' 1;">bluetooth_connected</span>';
    }
    showToast(`Connected to ${deviceName}`, 'bluetooth_connected', 'success');
  }

  // Device list connect buttons
  document.querySelectorAll('.btn-device-connect').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const devName = btn.getAttribute('data-device');
      connectToDevice(devName);
    });
  });

  // Disconnect / Reconnect toggle
  if (btnBtDisconnect) {
    btnBtDisconnect.addEventListener('click', () => {
      state.isConnected = !state.isConnected;
      if (state.isConnected) {
        connectToDevice(state.activeDevice);
      } else {
        if (btConnectionStateText) btConnectionStateText.textContent = 'Disconnected • Stream Paused';
        if (btStatusIconWrap) {
          btStatusIconWrap.innerHTML = '<span class="material-symbols-outlined text-error">bluetooth_disabled</span>';
        }
        showToast(`Disconnected from ${state.activeDevice}`, 'bluetooth_disabled', 'error');
      }
    });
  }

  // =========================================================================
  // AI MAINTENANCE COPILOT CONVERSATIONAL ASSISTANT
  // =========================================================================
  const aiKnowledgeBase = [
    {
      keywords: ['lubricant', 'grease', 'lubrication', 'oil'],
      response: 'Recommended lubricant for <strong>ESP32_LATHE_01</strong> main motor is <strong>ISO VG 220 Synthetic Lithium Complex Grease</strong>. Apply 8g per bearing every 1,500 operating hours. Avoid over-greasing to prevent churning and overheating.'
    },
    {
      keywords: ['iso', '10816', 'standard', 'severity', 'class'],
      response: 'According to <strong>ISO 10816-3 (Group 1 Rigid Machines)</strong>, the current vibration velocity (1.2 mm/s RMS) falls within <strong>Class A / Good Zone</strong>. Alarm limit is set at 2.8 mm/s RMS (Unrestricted) and 4.5 mm/s (Alert).'
    },
    {
      keywords: ['cost', 'price', 'budget', 'replacement'],
      response: 'Estimated bearing replacement cost is <strong>$140 USD (Parts) + 2.5 hrs labor ($175 USD)</strong>. Proactive relubrication now avoids unplanned downtime estimated at <strong>$2,400/hr</strong> on this production line.'
    },
    {
      keywords: ['rul', 'remaining', 'hours', 'failure', 'time'],
      response: 'The current degradation slope forecasts an Estimated Remaining Useful Life of <strong>450 operating hours (~18 days at 24/7 run-time)</strong> under nominal 1,485 RPM load before severe inner raceway spalling occurs.'
    },
    {
      keywords: ['temperature', 'temp', 'heat', 'hot'],
      response: 'Core temperature is operating normally at <strong>65.2°C</strong> (Class F insulation limit is 155°C). Thermal margin remains safe with no thermal runaway detected.'
    }
  ];

  function getAiResponse(userText) {
    const lower = userText.toLowerCase();
    for (const item of aiKnowledgeBase) {
      if (item.keywords.some(kw => lower.includes(kw))) {
        return item.response;
      }
    }
    return `Analysis for query "<em>${userText}</em>": Telemetry across vibration spectrum (3.2 kHz demodulated) confirms 94% model confidence. Recommend scheduling inspection order WO-8492. Would you like me to dispatch an alert to the technician on duty?`;
  }

  function appendChatMessage(sender, text) {
    if (!aiChatMessages) return;
    const bubble = document.createElement('div');
    bubble.className = sender === 'user' ? 'ai-chat-bubble ml-6 bg-surface-container-highest border-primary/30' : 'ai-chat-bubble';
    bubble.innerHTML = `
      <div class="ai-avatar ${sender === 'user' ? 'bg-primary text-on-primary' : ''}">
        <span class="material-symbols-outlined text-[18px]">${sender === 'user' ? 'person' : 'smart_toy'}</span>
      </div>
      <div class="ai-message-text">${text}</div>
    `;
    aiChatMessages.appendChild(bubble);
    aiChatMessages.scrollTop = aiChatMessages.scrollHeight;
  }

  if (aiChatForm) {
    aiChatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const query = aiChatInput.value.trim();
      if (!query) return;

      appendChatMessage('user', query);
      aiChatInput.value = '';

      // Simulated AI typing delay
      setTimeout(() => {
        const reply = getAiResponse(query);
        appendChatMessage('ai', reply);
      }, 450);
    });
  }

  // Preset chips click handler
  document.querySelectorAll('.chip-prompt').forEach(chip => {
    chip.addEventListener('click', () => {
      const prompt = chip.textContent.trim();
      appendChatMessage('user', prompt);
      setTimeout(() => {
        const reply = getAiResponse(prompt);
        appendChatMessage('ai', reply);
      }, 450);
    });
  });

  // Voice Prompt button simulation
  const btnVoicePrompt = document.getElementById('btn-voice-prompt');
  if (btnVoicePrompt) {
    btnVoicePrompt.addEventListener('click', () => {
      showToast('Voice Recognition listening...', 'mic', 'primary');
      setTimeout(() => {
        aiChatInput.value = 'What is the ISO 10816 vibration classification?';
      }, 900);
    });
  }

  // =========================================================================
  // WORK ORDER CREATION & MAINTENANCE MANAGEMENT
  // =========================================================================
  function renderWorkOrders() {
    if (!workOrdersContainer) return;
    workOrdersContainer.innerHTML = '';

    state.workOrders.forEach(wo => {
      const priorityColor = wo.priority.includes('High') || wo.priority.includes('Critical') 
        ? 'tertiary' 
        : (wo.priority.includes('Scheduled') ? 'primary' : 'outline');

      const card = document.createElement('div');
      card.className = `card flex flex-col gap-2 border-l-4 border-l-${priorityColor}`;
      card.innerHTML = `
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <span class="font-mono text-primary font-bold text-[13px]">${wo.id}</span>
            <span class="px-2 py-0.5 rounded-full bg-${priorityColor}/20 text-${priorityColor} text-[10px] font-bold uppercase font-mono">${wo.priority}</span>
          </div>
          <span class="text-[11px] text-on-surface-variant">${wo.due}</span>
        </div>
        <h4 class="font-semibold text-on-surface text-[14px]">${wo.title}</h4>
        <p class="text-[12px] text-on-surface-variant">${wo.desc}</p>
        <div class="flex items-center justify-between pt-2 border-t border-border mt-1">
          <span class="text-[11px] text-on-surface-variant font-mono">Assigned: ${wo.assigned}</span>
          <button class="btn btn-secondary btn-sm btn-complete-wo" data-wo="${wo.id}">Mark Completed</button>
        </div>
      `;
      workOrdersContainer.appendChild(card);
    });

    // Re-attach complete buttons
    document.querySelectorAll('.btn-complete-wo').forEach(btn => {
      btn.addEventListener('click', () => {
        const woId = btn.getAttribute('data-wo');
        state.workOrders = state.workOrders.filter(w => w.id !== woId);
        renderWorkOrders();
        showToast(`Work order ${woId} marked completed`, 'task_alt', 'success');
      });
    });
  }

  function openWorkOrderModal(prefillTitle = null, prefillDesc = null) {
    if (prefillTitle) {
      const inputTitle = document.getElementById('wo-input-title');
      if (inputTitle) inputTitle.value = prefillTitle;
    }
    if (prefillDesc) {
      const inputDesc = document.getElementById('wo-input-desc');
      if (inputDesc) inputDesc.value = prefillDesc;
    }
    modalWorkOrder.classList.add('open');
  }

  function closeWorkOrderModal() {
    modalWorkOrder.classList.remove('open');
  }

  if (btnOpenNewWoModal) {
    btnOpenNewWoModal.addEventListener('click', () => openWorkOrderModal());
  }

  if (btnCreateWoFromAi) {
    btnCreateWoFromAi.addEventListener('click', () => {
      openWorkOrderModal(
        'Bearing Lubrication & Acoustic Envelope Inspection',
        'AI detected high-frequency inner raceway friction on ESP32_LATHE_01. Schedule ISO VG 220 relubrication within 48 hours.'
      );
    });
  }

  if (btnCloseWoModal) btnCloseWoModal.addEventListener('click', closeWorkOrderModal);
  if (btnCancelWo) btnCancelWo.addEventListener('click', closeWorkOrderModal);

  if (formCreateWo) {
    formCreateWo.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('wo-input-title').value;
      const priority = document.getElementById('wo-input-priority').value;
      const tech = document.getElementById('wo-input-tech').value;
      const desc = document.getElementById('wo-input-desc').value;

      const newId = `WO-${Math.floor(1000 + Math.random() * 9000)}`;
      state.workOrders.unshift({
        id: newId,
        title: title,
        priority: priority,
        due: 'Due in 48 hrs',
        desc: desc,
        assigned: tech,
        status: 'Active'
      });

      renderWorkOrders();
      closeWorkOrderModal();
      showToast(`Work Order ${newId} successfully scheduled!`, 'check_circle', 'success');
      
      // Navigate to maintenance view
      window.location.hash = '#maintenance';
      switchView('view-maintenance');
    });
  }

  // Initial render of work orders
  renderWorkOrders();
  showToast('MaintHub Platform Connected to ESP32_LATHE_01', 'sensors', 'primary');
});

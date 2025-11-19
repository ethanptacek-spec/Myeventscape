const PLAN_STORAGE_KEY = 'myeventscape_plans';
const DISPATCH_STORAGE_KEY = 'myeventscape_dispatches';
const VENDOR_STORAGE_KEY = 'myeventscape_vendor_submissions';
const PERMIT_STORAGE_KEY = 'myeventscape_permits';
const DEFAULT_CENTER = { lat: 30.2672, lng: -97.7431 };
const SUPABASE_URL = window.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || '';

let mapInstance;
let streetViewPanorama;
let awaitingPhotoPlacement = false;
let pendingPhotoData = null;
let samplePinsAdded = false;
const photoMarkers = [];
const pinRegistry = [];
const vendorMarkerMap = new Map();
let freezeEnabled = false;
let frozenCenter = null;
let supabaseClient = null;

let pinListEl;
let pinEmptyEl;
let pinCountEl;
let mapNoticeEl;
let planListContainer;
let planEmptyState;
let planDetailEl;
let planRefreshBtn;
let planSendBtn;
let sendStatusEl;
let recipientInputs;
let dispatchListEl;
let planLatestTitle;
let planLatestCount;
let planLatestTime;
let planSaveBtn;
let planTitleInput;
let planSaveStatusEl;
let mapSavedListEl;
let vendorMapList;
let vendorDashboardList;
let vendorCatalogList;
let vendorStatusEl;
let permitSummaryList;
let permitStatusEl;
let safetyPermitList;
let freezeButton;

let selectedPlanId = null;
let cachedPlans = [];

function escapeHtml(str = '') {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, (char) => map[char]);
}

document.addEventListener('DOMContentLoaded', () => {
  const phaseCards = document.querySelectorAll('.phase-card');
  const phaseDetail = document.querySelector('[data-phase-detail]');
  const layerTabs = document.querySelectorAll('[data-layer-tab]');
  const layerViews = document.querySelectorAll('[data-layer-view]');
  const dashboardOptions = document.querySelectorAll('[data-dashboard-option]');
  const dashboardViews = document.querySelectorAll('[data-dashboard-view]');
  const mapTypeButtons = document.querySelectorAll('[data-map-type]');
  const samplePhotoBtn = document.querySelector('[data-map-action="sample-photos"]');
  const streetViewToggle = document.querySelector('[data-map-action="street-view"]');
  const placePhotoBtn = document.querySelector('[data-map-action="place-photo"]');
  const photoForm = document.querySelector('[data-map-photo-form]');
  const vendorForm = document.querySelector('[data-vendor-form]');
  const permitForm = document.querySelector('[data-permit-form]');

  mapNoticeEl = document.querySelector('[data-map-notice]');
  pinListEl = document.querySelector('[data-pin-list]');
  pinEmptyEl = document.querySelector('[data-pin-empty]');
  pinCountEl = document.querySelector('[data-pin-count]');
  planListContainer = document.querySelector('[data-plan-options]');
  planEmptyState = document.querySelector('[data-plan-none]');
  planDetailEl = document.querySelector('[data-plan-detail]');
  planRefreshBtn = document.querySelector('[data-plan-refresh]');
  planSendBtn = document.querySelector('[data-plan-send]');
  sendStatusEl = document.querySelector('[data-send-notice]');
  recipientInputs = document.querySelectorAll('[data-recipient]');
  dispatchListEl = document.querySelector('[data-dispatch-list]');
  planLatestTitle = document.querySelector('[data-plan-latest-title]');
  planLatestCount = document.querySelector('[data-plan-latest-count]');
  planLatestTime = document.querySelector('[data-plan-latest-time]');
  planSaveBtn = document.querySelector('[data-map-action="save-plan"]');
  planTitleInput = document.querySelector('[data-plan-title]');
  planSaveStatusEl = document.querySelector('[data-plan-save-status]');
  mapSavedListEl = document.querySelector('[data-map-saved-list]');
  vendorMapList = document.querySelector('[data-vendor-map]');
  vendorDashboardList = document.querySelector('[data-vendor-dashboard]');
  vendorCatalogList = document.querySelector('[data-vendor-catalog]');
  vendorStatusEl = document.querySelector('[data-vendor-status]');
  permitSummaryList = document.querySelector('[data-permit-summary]');
  permitStatusEl = document.querySelector('[data-permit-status]');
  safetyPermitList = document.querySelector('[data-safety-permits]');
  freezeButton = document.querySelector('[data-map-action="toggle-freeze"]');
  const recenterButton = document.querySelector('[data-map-action="recenter"]');

  if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }

  phaseCards.forEach((card) => {
    card.addEventListener('click', () => {
      phaseCards.forEach((c) => c.classList.remove('active'));
      card.classList.add('active');
      if (phaseDetail) phaseDetail.textContent = card.dataset.detail || '';
    });
  });

  layerTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.layerTab;
      layerTabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');
      layerViews.forEach((view) => view.classList.toggle('is-active', view.dataset.layerView === target));
    });
  });

  dashboardOptions.forEach((option) => {
    option.addEventListener('click', () => {
      const target = option.dataset.dashboardOption;
      dashboardOptions.forEach((btn) => btn.classList.remove('is-active'));
      option.classList.add('is-active');
      dashboardViews.forEach((view) => view.classList.toggle('is-active', view.dataset.dashboardView === target));
    });
  });

  mapTypeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const type = button.dataset.mapType;
      if (mapInstance) mapInstance.setMapTypeId(type);
      mapTypeButtons.forEach((btn) => btn.classList.remove('is-active'));
      button.classList.add('is-active');
    });
  });

  if (samplePhotoBtn) {
    samplePhotoBtn.addEventListener('click', () => {
      if (samplePinsAdded) {
        updateMapNotice('Sample pins already loaded. Click any saved item to refocus.');
        return;
      }
      addSamplePhotoMarkers();
      samplePinsAdded = true;
      updateMapNotice('Sample photo pins added. Click any saved pin to focus on the map.');
    });
  }

  if (streetViewToggle) {
    streetViewToggle.addEventListener('click', () => toggleStreetView());
  }

  if (placePhotoBtn && photoForm) {
    placePhotoBtn.addEventListener('click', () => {
      const urlInput = photoForm.querySelector('#photo-url');
      const captionInput = photoForm.querySelector('#photo-caption');
      const nameInput = photoForm.querySelector('#pin-name');
      if (!urlInput || !captionInput || !nameInput) return;
      const photoUrl = urlInput.value.trim();
      const caption = captionInput.value.trim();
      const name = nameInput.value.trim();
      if (!name || !photoUrl) {
        updateMapNotice('Add both a pin name and a valid photo URL before placing.');
        return;
      }
      pendingPhotoData = { photoUrl, caption, name };
      awaitingPhotoPlacement = true;
      updateMapNotice('Armed. Click anywhere on the map to place your custom photo pin.');
    });
  }

  if (pinListEl) {
    pinListEl.addEventListener('click', (event) => {
      const target = event.target.closest('[data-pin-index]');
      if (!target) return;
      focusPin(Number(target.dataset.pinIndex));
    });
  }

  if (planListContainer) {
    planListContainer.addEventListener('click', (event) => {
      const target = event.target.closest('[data-plan-id]');
      if (!target) return;
      selectPlan(Number(target.dataset.planId));
    });
  }

  if (planRefreshBtn) planRefreshBtn.addEventListener('click', () => { renderPlanOptions(); updatePlanSnapshot(); });
  if (planSendBtn) planSendBtn.addEventListener('click', handlePlanSend);
  if (planSaveBtn) planSaveBtn.addEventListener('click', handlePlanSave);

  if (vendorForm) vendorForm.addEventListener('submit', handleVendorSubmit);
  if (vendorMapList) {
    vendorMapList.addEventListener('click', (event) => {
      const focusBtn = event.target.closest('[data-vendor-focus]');
      if (focusBtn) {
        focusVendorMarker(Number(focusBtn.dataset.vendorFocus));
        return;
      }
      const copyBtn = event.target.closest('[data-vendor-copy]');
      if (copyBtn) {
        copyVendorPinToPlan(Number(copyBtn.dataset.vendorCopy));
      }
    });
  }

  if (freezeButton) {
    freezeButton.addEventListener('click', toggleMapFreeze);
  }
  if (recenterButton) {
    recenterButton.addEventListener('click', () => recenterMap());
  }

  if (permitForm) permitForm.addEventListener('submit', handlePermitSubmit);
  if (safetyPermitList) {
    safetyPermitList.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-permit-approve]');
      if (!btn) return;
      handlePermitApproval(Number(btn.dataset.permitApprove));
    });
  }

  renderPlanOptions();
  renderDispatchList();
  updatePlanSnapshot();
  renderSavedPlanHistory();
  renderVendorSections();
  renderPermitSummary();
  renderSafetyPermits();
});

window.addEventListener('storage', (event) => {
  if (event.key === PLAN_STORAGE_KEY) {
    renderPlanOptions();
    updatePlanSnapshot();
    renderSavedPlanHistory();
  }
  if (event.key === DISPATCH_STORAGE_KEY) renderDispatchList();
  if (event.key === VENDOR_STORAGE_KEY) renderVendorSections();
  if (event.key === PERMIT_STORAGE_KEY) {
    renderPermitSummary();
    renderSafetyPermits();
  }
});

function addSamplePhotoMarkers() {
  if (!mapInstance || !window.google) return;
  const samplePhotos = [
    {
      position: { lat: 30.2672, lng: -97.7431 },
      name: 'Main Stage',
      caption: 'Primary stage for headline acts',
      photoUrl: 'https://images.unsplash.com/photo-1464375117522-1311d6a5b81f?auto=format&fit=crop&w=500&q=60',
    },
    {
      position: { lat: 30.2708, lng: -97.7506 },
      name: 'Food Village',
      caption: 'Vendor corridor with electrical drops',
      photoUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&q=60',
    },
    {
      position: { lat: 30.262, lng: -97.735 },
      name: 'Riverfront Activation',
      caption: 'Light + art installations along the bank',
      photoUrl: 'https://images.unsplash.com/photo-1455906876003-298dd8c44cab?auto=format&fit=crop&w=500&q=60',
    },
  ];
  samplePhotos.forEach((item) => createPhotoMarker(item.position, item));
}

function createPhotoMarker(position, data = {}, options = {}) {
  if (!mapInstance || !window.google) return;
  const name = data.name || 'Reference point';
  const caption = data.caption || '';
  const photoUrl = data.photoUrl || '';
  const marker = new google.maps.Marker({
    position,
    map: mapInstance,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 8,
      fillColor: '#7c5dff',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 2,
    },
  });

  const infoWindow = new google.maps.InfoWindow({
    content: `
      <div style="max-width:240px">
        <strong>${escapeHtml(name)}</strong>
        ${caption ? `<p style="margin:6px 0 0; color:#4b4b4b;">${escapeHtml(caption)}</p>` : ''}
        ${photoUrl ? `<div style="margin-top:8px; border-radius:8px; overflow:hidden;"><img src="${escapeHtml(photoUrl)}" alt="${escapeHtml(name)}" style="width:100%; height:auto; display:block;" /></div>` : ''}
      </div>
    `,
  });
  marker.addListener('click', () => infoWindow.open({ anchor: marker, map: mapInstance }));
  photoMarkers.push(marker);
  const payload = {
    name,
    caption,
    photoUrl,
    marker,
    infoWindow,
    position: marker.getPosition(),
  };
  if (!options.skipStore) registerPin(payload);
  return payload;
}

function toggleStreetView() {
  if (!streetViewPanorama) return;
  const container = document.getElementById('street-view');
  if (!container) return;
  const isVisible = container.classList.toggle('is-visible');
  if (isVisible) {
    streetViewPanorama.setPosition(mapInstance.getCenter());
    streetViewPanorama.setVisible(true);
  } else {
    streetViewPanorama.setVisible(false);
  }
}

window.initMap = function () {
  const mapEl = document.getElementById('city-map');
  const streetEl = document.getElementById('street-view');
  if (!mapEl || !window.google) return;

  mapInstance = new google.maps.Map(mapEl, {
    zoom: 14,
    center: DEFAULT_CENTER,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: true,
  });

  const drawingManager = new google.maps.drawing.DrawingManager({
    drawingMode: null,
    drawingControl: true,
    drawingControlOptions: {
      position: google.maps.ControlPosition.TOP_LEFT,
      drawingModes: [
        google.maps.drawing.OverlayType.MARKER,
        google.maps.drawing.OverlayType.POLYLINE,
        google.maps.drawing.OverlayType.POLYGON,
        google.maps.drawing.OverlayType.RECTANGLE,
        google.maps.drawing.OverlayType.CIRCLE,
      ],
    },
    polygonOptions: {
      fillColor: '#7c5dff',
      strokeColor: '#7c5dff',
      fillOpacity: 0.2,
      strokeWeight: 2,
    },
    rectangleOptions: {
      fillColor: '#50e6ff',
      fillOpacity: 0.15,
      strokeWeight: 2,
    },
    circleOptions: {
      fillColor: '#7c5dff',
      fillOpacity: 0.2,
      strokeWeight: 2,
    },
  });

  drawingManager.setMap(mapInstance);

  if (streetEl) {
    streetViewPanorama = new google.maps.StreetViewPanorama(streetEl, {
      position: DEFAULT_CENTER,
      pov: { heading: 165, pitch: 0 },
      visible: false,
    });
    mapInstance.setStreetView(streetViewPanorama);
  }

  mapInstance.addListener('click', (event) => {
    if (awaitingPhotoPlacement && pendingPhotoData) {
      createPhotoMarker(event.latLng, pendingPhotoData);
      awaitingPhotoPlacement = false;
      pendingPhotoData = null;
      updateMapNotice('Custom photo pin added. Continue drawing or add more pins as needed.');
    }
  });

  syncVendorMarkersToMap();
};

function registerPin(pinData) {
  pinRegistry.push(pinData);
  renderPinList();
}

function renderPinList() {
  if (!pinListEl) return;
  pinListEl.innerHTML = '';
  if (!pinRegistry.length) {
    if (pinCountEl) pinCountEl.textContent = '0';
    if (pinEmptyEl) {
      pinEmptyEl.style.display = 'block';
      pinListEl.appendChild(pinEmptyEl);
    }
    return;
  }

  if (pinCountEl) pinCountEl.textContent = String(pinRegistry.length);
  if (pinEmptyEl) pinEmptyEl.style.display = 'none';
  pinRegistry.forEach((pin, index) => {
    const item = document.createElement('li');
    item.className = 'pin-drawer__item';
    item.dataset.pinIndex = index;
    if (pin.photoUrl) {
      const img = document.createElement('img');
      img.src = pin.photoUrl;
      img.alt = pin.name;
      item.appendChild(img);
    } else {
      const thumb = document.createElement('div');
      thumb.className = 'pin-thumb';
      thumb.textContent = pin.name.charAt(0).toUpperCase();
      item.appendChild(thumb);
    }
    const meta = document.createElement('div');
    meta.innerHTML = `<strong>${escapeHtml(pin.name)}</strong><span style="color: var(--muted); font-size: 0.85rem;">${pin.caption ? escapeHtml(pin.caption) : 'No description'}</span>`;
    item.appendChild(meta);
    pinListEl.appendChild(item);
  });
}

function focusPin(index) {
  const pin = pinRegistry[index];
  if (!pin || !mapInstance) return;
  mapInstance.panTo(pin.position);
  mapInstance.setZoom(Math.max(mapInstance.getZoom(), 15));
  pin.infoWindow.open({ anchor: pin.marker, map: mapInstance });
}

function updateMapNotice(message) {
  if (mapNoticeEl) mapNoticeEl.textContent = message;
}

function handlePlanSave() {
  if (!pinRegistry.length) {
    setPlanSaveStatus('Add pins before saving your plan.');
    return;
  }
  const name = (planTitleInput?.value || '').trim() || `Plan ${new Date().toLocaleString()}`;
  const planPayload = {
    id: Date.now(),
    name,
    savedAt: new Date().toISOString(),
    pinCount: pinRegistry.length,
    pins: pinRegistry.map((pin) => ({
      name: pin.name,
      caption: pin.caption,
      photoUrl: pin.photoUrl,
      position: { lat: pin.position.lat(), lng: pin.position.lng() },
    })),
  };
  const plans = [planPayload, ...getStoredPlans()].slice(0, 20);
  setStoredPlans(plans);
  persistToSupabase('plans', planPayload);
  if (planTitleInput) planTitleInput.value = '';
  setPlanSaveStatus('Plan saved. Open the dashboard to dispatch it.');
  renderSavedPlanHistory();
  updatePlanSnapshot();
  renderPlanOptions();
}

function setPlanSaveStatus(message) {
  if (planSaveStatusEl) planSaveStatusEl.textContent = message;
}

function renderSavedPlanHistory() {
  if (!mapSavedListEl) return;
  const plans = getStoredPlans();
  mapSavedListEl.innerHTML = '';
  if (!plans.length) {
    const li = document.createElement('li');
    li.className = 'plan-empty';
    li.textContent = 'No saved plans yet.';
    mapSavedListEl.appendChild(li);
    return;
  }
  plans.slice(0, 5).forEach((plan) => {
    const li = document.createElement('li');
    li.innerHTML = `${escapeHtml(plan.name)} · ${formatTimestamp(plan.savedAt)}`;
    mapSavedListEl.appendChild(li);
  });
}

function renderPlanOptions() {
  const plans = getStoredPlans();
  cachedPlans = plans;
  if (!planListContainer) return;
  planListContainer.innerHTML = '';
  if (!plans.length) {
    if (planEmptyState) {
      planEmptyState.style.display = 'block';
      planListContainer.appendChild(planEmptyState);
    }
    planDetailEl && (planDetailEl.textContent = 'Save a plan in Map Lab to see details here.');
    selectedPlanId = null;
    return;
  }
  if (planEmptyState) planEmptyState.style.display = 'none';
  if (!selectedPlanId) selectedPlanId = plans[0].id;
  plans.forEach((plan) => {
    const wrapper = document.createElement('label');
    wrapper.className = 'plan-option';
    wrapper.dataset.planId = plan.id;
    wrapper.innerHTML = `
      <input type="radio" name="plan" ${plan.id === selectedPlanId ? 'checked' : ''} />
      <div>
        <strong>${escapeHtml(plan.name)}</strong>
        <p style="color: var(--muted); font-size: 0.85rem;">${plan.pinCount} pin(s) · ${formatTimestamp(plan.savedAt)}</p>
      </div>
    `;
    planListContainer.appendChild(wrapper);
  });
  const existing = plans.find((plan) => plan.id === selectedPlanId);
  if (!existing) {
    selectedPlanId = null;
    planDetailEl && (planDetailEl.textContent = 'Select a plan to see pin highlights and recipients.');
  } else {
    selectPlan(selectedPlanId);
  }
}

function selectPlan(planId) {
  selectedPlanId = planId;
  const plan = cachedPlans.find((item) => item.id === planId);
  if (!planDetailEl) return;
  if (!plan) {
    planDetailEl.textContent = 'Plan not found.';
    return;
  }
  const pinsPreview = plan.pins
    .slice(0, 3)
    .map((pin) => `• ${escapeHtml(pin.name)}${pin.caption ? ` — ${escapeHtml(pin.caption)}` : ''}`)
    .join('<br />');
  planDetailEl.innerHTML = `
    <p><strong>${escapeHtml(plan.name)}</strong></p>
    <p>${plan.pinCount} pin(s) captured ${formatTimestamp(plan.savedAt)}.</p>
    ${pinsPreview ? `<p>${pinsPreview}</p>` : ''}
  `;
}

function handlePlanSend() {
  if (!cachedPlans.length) {
    updateSendStatus('No plans available. Save one in Map Lab first.');
    return;
  }
  if (!selectedPlanId) {
    updateSendStatus('Select a plan to send.');
    return;
  }
  const selectedPlan = cachedPlans.find((plan) => plan.id === selectedPlanId);
  if (!selectedPlan) {
    updateSendStatus('Selected plan not found.');
    return;
  }
  const recipients = Array.from(recipientInputs || [])
    .filter((input) => input.checked)
    .map((input) => input.value);
  if (!recipients.length) {
    updateSendStatus('Choose at least one recipient.');
    return;
  }
  const dispatchRecord = {
    id: Date.now(),
    planId: selectedPlan.id,
    planName: selectedPlan.name,
    recipients,
    sentAt: new Date().toISOString(),
  };
  const dispatches = [dispatchRecord, ...getDispatches()].slice(0, 15);
  setDispatches(dispatches);
  Array.from(recipientInputs || []).forEach((input) => (input.checked = false));
  updateSendStatus(`Sent “${selectedPlan.name}” to ${recipients.length} group(s).`);
  renderDispatchList();
}

function updateSendStatus(message) {
  if (sendStatusEl) sendStatusEl.textContent = message;
}

function renderDispatchList() {
  if (!dispatchListEl) return;
  const dispatches = getDispatches();
  dispatchListEl.innerHTML = '';
  if (!dispatches.length) {
    const li = document.createElement('li');
    li.className = 'dispatch-empty';
    li.textContent = 'No dispatches yet.';
    dispatchListEl.appendChild(li);
    return;
  }
  dispatches.forEach((dispatch) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${escapeHtml(dispatch.planName)}</strong><br />
      Sent to ${dispatch.recipients.join(', ')} · ${formatTimestamp(dispatch.sentAt)}
    `;
    dispatchListEl.appendChild(li);
  });
}

function updatePlanSnapshot() {
  const plans = getStoredPlans();
  const latest = plans[0];
  if (!planLatestTitle || !planLatestCount || !planLatestTime) return;
  if (!latest) {
    planLatestTitle.textContent = 'Waiting for first save';
    planLatestCount.textContent = '0';
    planLatestTime.textContent = '—';
  } else {
    planLatestTitle.textContent = latest.name;
    planLatestCount.textContent = String(latest.pinCount);
    planLatestTime.textContent = formatTimestamp(latest.savedAt);
  }
}

function handleVendorSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const offerings = (formData.get('offerings') || '')
    .split('\n')
    .map((item) => item.trim())
    .filter(Boolean);
  const payload = {
    id: Date.now(),
    business: (formData.get('business') || '').trim(),
    category: (formData.get('category') || '').trim(),
    contact: (formData.get('contact') || '').trim(),
    photoUrl: (formData.get('photo') || '').trim(),
    lat: parseFloat(formData.get('lat')),
    lng: parseFloat(formData.get('lng')),
    description: (formData.get('description') || '').trim(),
    offerings,
  };
  if (!payload.business || Number.isNaN(payload.lat) || Number.isNaN(payload.lng)) {
    if (vendorStatusEl) vendorStatusEl.textContent = 'Provide business info and valid coordinates.';
    return;
  }
  const vendors = [payload, ...getVendors()].slice(0, 25);
  setVendors(vendors);
  persistToSupabase('vendors', payload);
  form.reset();
  if (vendorStatusEl) vendorStatusEl.textContent = 'Uploaded. Planners can now import your pin.';
  renderVendorSections();
}

function renderVendorSections() {
  renderVendorCatalog();
  renderVendorMapList();
  renderVendorDashboardList();
  syncVendorMarkersToMap();
}

function renderVendorCatalog() {
  if (!vendorCatalogList) return;
  const vendors = getVendors();
  vendorCatalogList.innerHTML = '';
  if (!vendors.length) {
    const li = document.createElement('li');
    li.className = 'vendor-empty';
    li.textContent = 'No submissions yet.';
    vendorCatalogList.appendChild(li);
    return;
  }
  vendors.forEach((vendor) => {
    const li = document.createElement('li');
    li.className = 'vendor-card';
    li.innerHTML = `
      <div>
        <strong>${escapeHtml(vendor.business)}</strong>
        ${vendor.category ? `<span class="vendor-pill">${escapeHtml(vendor.category)}</span>` : ''}
      </div>
      ${vendor.photoUrl ? `<img src="${escapeHtml(vendor.photoUrl)}" alt="${escapeHtml(vendor.business)}" />` : ''}
      ${vendor.description ? `<p>${escapeHtml(vendor.description)}</p>` : ''}
      ${vendor.offerings?.length ? `<ul>${vendor.offerings.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
      ${vendor.contact ? `<p style="color: var(--muted);">Contact: ${escapeHtml(vendor.contact)}</p>` : ''}
      <p style="color: var(--muted);">Lat ${vendor.lat.toFixed(6)}, Lng ${vendor.lng.toFixed(6)}</p>
    `;
    vendorCatalogList.appendChild(li);
  });
}

function renderVendorMapList() {
  if (!vendorMapList) return;
  const vendors = getVendors();
  vendorMapList.innerHTML = '';
  if (!vendors.length) {
    const li = document.createElement('li');
    li.className = 'vendor-empty';
    li.textContent = 'No vendor contributions yet.';
    vendorMapList.appendChild(li);
    return;
  }
  vendors.forEach((vendor) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <div>
        <strong>${escapeHtml(vendor.business)}</strong>
        <span style="color: var(--muted); font-size: 0.85rem;">${vendor.offerings?.[0] ? escapeHtml(vendor.offerings[0]) : 'Vendor pin'}</span>
      </div>
      <div class="vendor-pin-actions">
        <button type="button" data-vendor-focus="${vendor.id}">Focus</button>
        <button type="button" data-vendor-copy="${vendor.id}">Add to plan</button>
      </div>
    `;
    vendorMapList.appendChild(li);
  });
}

function renderVendorDashboardList() {
  if (!vendorDashboardList) return;
  const vendors = getVendors();
  vendorDashboardList.innerHTML = '';
  if (!vendors.length) {
    const li = document.createElement('li');
    li.className = 'vendor-empty';
    li.textContent = 'No vendor uploads yet. Share the vendor workspace link.';
    vendorDashboardList.appendChild(li);
    return;
  }
  vendors.slice(0, 5).forEach((vendor) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${escapeHtml(vendor.business)}</strong>
      <span style="color: var(--muted); font-size: 0.85rem;">${vendor.category || 'Vendor'} — ${vendor.offerings?.length || 0} offering(s)</span>
    `;
    vendorDashboardList.appendChild(li);
  });
}

function syncVendorMarkersToMap() {
  if (!mapInstance || !window.google) return;
  const vendors = getVendors();
  const activeIds = new Set();
  vendors.forEach((vendor) => {
    if (Number.isNaN(vendor.lat) || Number.isNaN(vendor.lng)) return;
    activeIds.add(vendor.id);
    let marker = vendorMarkerMap.get(vendor.id);
    const position = { lat: vendor.lat, lng: vendor.lng };
    if (!marker) {
      marker = new google.maps.Marker({
        position,
        map: mapInstance,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#50e6ff',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
        zIndex: 60,
      });
      marker.__infoWindow = new google.maps.InfoWindow();
      marker.addListener('click', () => marker.__infoWindow.open({ anchor: marker, map: mapInstance }));
      vendorMarkerMap.set(vendor.id, marker);
    } else {
      marker.setPosition(position);
    }
    const content = `
      <div style="max-width:240px">
        <strong>${escapeHtml(vendor.business)}</strong>
        ${vendor.description ? `<p style="margin:6px 0 0; color:#4b4b4b;">${escapeHtml(vendor.description)}</p>` : ''}
        ${vendor.photoUrl ? `<div style="margin-top:8px; border-radius:8px; overflow:hidden;"><img src="${escapeHtml(vendor.photoUrl)}" alt="${escapeHtml(vendor.business)}" style="width:100%; height:auto; display:block;" /></div>` : ''}
      </div>
    `;
    if (marker.__infoWindow) {
      marker.__infoWindow.setContent(content);
    }
  });
  Array.from(vendorMarkerMap.keys()).forEach((id) => {
    if (!activeIds.has(id)) {
      const marker = vendorMarkerMap.get(id);
      if (marker) marker.setMap(null);
      vendorMarkerMap.delete(id);
    }
  });
}

function focusVendorMarker(vendorId) {
  const vendor = getVendors().find((item) => item.id === vendorId);
  if (!vendor || !mapInstance) return;
  if (Number.isNaN(vendor.lat) || Number.isNaN(vendor.lng)) return;
  const position = { lat: vendor.lat, lng: vendor.lng };
  mapInstance.panTo(position);
  mapInstance.setZoom(Math.max(mapInstance.getZoom(), 15));
  const marker = vendorMarkerMap.get(vendorId);
  if (marker && marker.__infoWindow) {
    marker.__infoWindow.open({ anchor: marker, map: mapInstance });
  }
}

function copyVendorPinToPlan(vendorId) {
  const vendor = getVendors().find((item) => item.id === vendorId);
  if (!vendor) {
    updateMapNotice('Vendor pin not found.');
    return;
  }
  if (Number.isNaN(vendor.lat) || Number.isNaN(vendor.lng)) {
    updateMapNotice('Vendor coordinates missing.');
    return;
  }
  createPhotoMarker({ lat: vendor.lat, lng: vendor.lng }, {
    name: vendor.business,
    caption: vendor.description || (vendor.offerings?.join(', ') || ''),
    photoUrl: vendor.photoUrl,
  });
  updateMapNotice(`Added ${vendor.business} to your planner pins.`);
}

function renderPermitSummary() {
  if (!permitSummaryList) return;
  const permits = getPermits();
  permitSummaryList.innerHTML = '';
  if (!permits.length) {
    const li = document.createElement('li');
    li.className = 'permit-empty';
    li.textContent = 'No permit submissions yet.';
    permitSummaryList.appendChild(li);
    return;
  }
  permits.slice(0, 5).forEach((permit) => {
    const li = document.createElement('li');
    li.innerHTML = `
      <strong>${escapeHtml(permit.eventName)}</strong>
      <span style="color: var(--muted); font-size: 0.85rem;">${permit.status === 'approved' ? 'Approved' : 'Pending'} · ${formatTimestamp(permit.submittedAt)}</span>
    `;
    permitSummaryList.appendChild(li);
  });
}

function handlePermitSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const payload = {
    id: Date.now(),
    eventName: (formData.get('eventName') || '').trim(),
    organizer: (formData.get('organizer') || '').trim(),
    dates: (formData.get('dates') || '').trim(),
    location: (formData.get('location') || '').trim(),
    attendance: (formData.get('attendance') || '').trim(),
    contact: (formData.get('contact') || '').trim(),
    safetyPlan: (formData.get('safetyPlan') || '').trim(),
    community: (formData.get('community') || '').trim(),
    status: 'pending',
    submittedAt: new Date().toISOString(),
  };
  if (!payload.eventName || !payload.organizer) {
    if (permitStatusEl) permitStatusEl.textContent = 'Please fill out required fields.';
    return;
  }
  const permits = [payload, ...getPermits()].slice(0, 30);
  setPermits(permits);
  persistToSupabase('permits', payload);
  form.reset();
  if (permitStatusEl) permitStatusEl.textContent = 'Permit submitted to public safety.';
  renderPermitSummary();
  renderSafetyPermits();
}

function renderSafetyPermits() {
  if (!safetyPermitList) return;
  const permits = getPermits();
  safetyPermitList.innerHTML = '';
  if (!permits.length) {
    const empty = document.createElement('article');
    empty.className = 'permit-card permit-card--empty';
    empty.textContent = 'No permit submissions yet.';
    safetyPermitList.appendChild(empty);
    return;
  }
  permits.forEach((permit) => {
    const card = document.createElement('article');
    card.className = `permit-card ${permit.status === 'approved' ? 'permit-card--approved' : ''}`;
    card.innerHTML = `
      <strong>${escapeHtml(permit.eventName)}</strong>
      <p>${escapeHtml(permit.dates)} · ${escapeHtml(permit.location)}</p>
      <p style="color: var(--muted);">Organizer: ${escapeHtml(permit.organizer)} · ${escapeHtml(permit.contact)}</p>
      <p style="color: var(--muted);">Attendance: ${escapeHtml(permit.attendance || '—')}</p>
      ${permit.safetyPlan ? `<p>${escapeHtml(permit.safetyPlan)}</p>` : ''}
      ${permit.community ? `<p style="color: var(--muted);">Community: ${escapeHtml(permit.community)}</p>` : ''}
      ${permit.status === 'approved'
        ? '<span style="color: var(--accent-2); font-weight: 600;">Approved</span>'
        : `<button type="button" data-permit-approve="${permit.id}">Approve</button>`}
    `;
    safetyPermitList.appendChild(card);
  });
}

function handlePermitApproval(permitId) {
  const permits = getPermits();
  const updated = permits.map((permit) =>
    permit.id === permitId ? { ...permit, status: 'approved', approvedAt: new Date().toISOString() } : permit
  );
  setPermits(updated);
  renderPermitSummary();
  renderSafetyPermits();
}

function getStoredPlans() {
  try {
    const raw = localStorage.getItem(PLAN_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Failed to parse plans', error);
    return [];
  }
}

function setStoredPlans(plans) {
  try {
    localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(plans));
  } catch (error) {
    console.warn('Failed to save plans', error);
  }
}

function getDispatches() {
  try {
    const raw = localStorage.getItem(DISPATCH_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Failed to parse dispatches', error);
    return [];
  }
}

function setDispatches(dispatches) {
  try {
    localStorage.setItem(DISPATCH_STORAGE_KEY, JSON.stringify(dispatches));
  } catch (error) {
    console.warn('Failed to save dispatches', error);
  }
}

function getVendors() {
  try {
    const raw = localStorage.getItem(VENDOR_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Failed to parse vendors', error);
    return [];
  }
}

function setVendors(vendors) {
  try {
    localStorage.setItem(VENDOR_STORAGE_KEY, JSON.stringify(vendors));
  } catch (error) {
    console.warn('Failed to save vendors', error);
  }
}

function getPermits() {
  try {
    const raw = localStorage.getItem(PERMIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Failed to parse permits', error);
    return [];
  }
}

function setPermits(permits) {
  try {
    localStorage.setItem(PERMIT_STORAGE_KEY, JSON.stringify(permits));
  } catch (error) {
    console.warn('Failed to save permits', error);
  }
}

function toggleMapFreeze() {
  if (!mapInstance) return;
  freezeEnabled = !freezeEnabled;
  if (freezeEnabled) {
    frozenCenter = mapInstance.getCenter();
    mapInstance.setOptions({ draggable: false });
    if (freezeButton) {
      freezeButton.classList.add('is-active');
      freezeButton.textContent = 'Unlock pan';
    }
  } else {
    frozenCenter = null;
    mapInstance.setOptions({ draggable: true });
    if (freezeButton) {
      freezeButton.classList.remove('is-active');
      freezeButton.textContent = 'Lock center';
    }
  }
}

function recenterMap() {
  if (!mapInstance) return;
  const target = frozenCenter || DEFAULT_CENTER;
  mapInstance.panTo(target);
}

function persistToSupabase(table, payload) {
  if (!supabaseClient) return;
  supabaseClient.from(table).insert(payload).catch((error) => {
    console.warn(`Supabase ${table} sync failed`, error.message);
  });
}

function formatTimestamp(value) {
  if (!value) return '—';
  try {
    const date = new Date(value);
    return date.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
  } catch (error) {
    return value;
  }
}

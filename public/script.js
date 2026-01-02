const PLAN_STORAGE_KEY = 'myeventscape_plans';
const DISPATCH_STORAGE_KEY = 'myeventscape_dispatches';
const VENDOR_STORAGE_KEY = 'myeventscape_vendor_submissions';
const PERMIT_STORAGE_KEY = 'myeventscape_permits';
const PROFILE_STORAGE_KEY = 'myeventscape_profile';
const WIDGET_STORAGE_KEY = 'myeventscape_widgets';

function storageKey(base) {
  const uid = localStorage.getItem('myeventscape_uid') || 'guest';
  return `${base}_${uid}`;
}
const DEFAULT_CENTER = { lat: 30.2672, lng: -97.7431 };
const SUPABASE_URL = window.SUPABASE_URL || '';
const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || '';

const MAP_TOOL_CONFIG = {
  crowd: {
    label: 'Crowd area',
    type: 'rectangle',
    color: '#4fc3f7',
    hint: 'Crowd area armed — click and drag to draw a gradient zone.',
    completeHint: 'Drag handles to refine or right-click the outline to remove it.',
    rotatable: true,
  },
  parking: {
    label: 'Parking area',
    type: 'rectangle',
    color: '#ffa64d',
    fillOpacity: 0.16,
    strokeColor: '#ff8b00',
    hint: 'Parking area armed — drag a box to reserve the footprint.',
    rotatable: true,
  },
  entry: {
    label: 'Entry gate',
    type: 'marker',
    color: '#6f68ff',
    markerLabel: 'E',
    hint: 'Entry gate armed — click anywhere to drop a pin.',
  },
  exit: {
    label: 'Exit gate',
    type: 'marker',
    color: '#ff5a3c',
    markerLabel: 'X',
    hint: 'Exit gate armed — click to drop egress pins.',
  },
  medical: {
    label: 'Medical tent',
    type: 'marker',
    color: '#ff80ab',
    markerLabel: '+',
    hint: 'Medical tent armed — click to stage EMS tents.',
  },
  accessible: {
    label: 'Accessible parking',
    type: 'marker',
    color: '#4caf50',
    markerLabel: 'A',
    hint: 'Accessible parking armed — click to mark ADA stalls.',
  },
  brand: {
    label: 'Accreditation',
    type: 'marker',
    color: '#ffb74d',
    markerLabel: 'C',
    hint: 'Accreditation armed — click to set credential checkpoints.',
  },
  balloon: {
    label: 'Balloon arch',
    type: 'marker',
    color: '#ec407a',
    markerLabel: 'B',
    hint: 'Balloon arch armed — click to place decor markers.',
  },
  elevator: {
    label: 'Elevator',
    type: 'marker',
    color: '#9e9e9e',
    markerLabel: 'L',
    hint: 'Elevator armed — click to note lift access.',
  },
  lockers: {
    label: 'Lockers',
    type: 'marker',
    color: '#ff8a65',
    markerLabel: 'L',
    hint: 'Lockers armed — click to add storage points.',
  },
  pedestrian: {
    label: 'Pedestrian access',
    type: 'marker',
    color: '#6c5ce7',
    markerLabel: 'P',
    hint: 'Pedestrian access armed — click to mark walk corridors.',
  },
  ops: {
    label: 'Operations HQ',
    type: 'marker',
    color: '#0ec5a1',
    markerLabel: 'O',
    hint: 'Ops HQ armed — click to place the command trailer.',
    legendGroup: 'Ops',
  },
  stage: {
    label: 'Main stage',
    type: 'rectangle',
    color: '#9b5de5',
    fillOpacity: 0.18,
    strokeColor: '#6930c3',
    hint: 'Main stage armed — drag to outline the deck.',
    legendGroup: 'Venue',
    rotatable: true,
  },
  barricade: {
    label: 'Barricade zone',
    type: 'rectangle',
    color: '#ff8e3c',
    fillOpacity: 0.08,
    strokeColor: '#ff6b35',
    hint: 'Barricade zone armed — drag to mark restricted corridors.',
    legendGroup: 'Safety',
    rotatable: true,
  },
  generator: {
    label: 'Generator',
    type: 'marker',
    color: '#f8c537',
    markerLabel: 'G',
    hint: 'Generator armed — click to mark power drops.',
  },
  hydrant: {
    label: 'Hydrant',
    type: 'marker',
    color: '#e63946',
    markerLabel: 'H',
    hint: 'Hydrant armed — click to log water resources.',
  },
  lighting: {
    label: 'Lighting tower',
    type: 'marker',
    color: '#ffe066',
    markerLabel: 'L',
    hint: 'Lighting tower armed — click to place temporary lights.',
  },
  wifi: {
    label: 'Wi-Fi hub',
    type: 'marker',
    color: '#00bbf0',
    markerLabel: 'W',
    hint: 'Wi-Fi hub armed — click to place connectivity points.',
  },
  info: {
    label: 'Info booth',
    type: 'marker',
    color: '#ff5f7e',
    markerLabel: 'i',
    hint: 'Info booth armed — click to drop guest services.',
  },
  merch: {
    label: 'Merch tent',
    type: 'marker',
    color: '#f72585',
    markerLabel: 'M',
    hint: 'Merch stall armed — click to place retail.',
  },
  food: {
    label: 'Food pod',
    type: 'marker',
    color: '#ff9f1c',
    markerLabel: 'F',
    hint: 'Food pod armed — click to place vendor cluster.',
  },
  restroom: {
    label: 'Restrooms',
    type: 'marker',
    color: '#3f72af',
    markerLabel: 'R',
    hint: 'Restroom armed — click for portable units.',
  },
  checkin: {
    label: 'Check-in',
    type: 'marker',
    color: '#52b788',
    markerLabel: 'C',
    hint: 'Check-in armed — click to mark ticket scanning.',
  },
  label: {
    label: 'Text label',
    type: 'marker',
    color: '#3641ff',
    hint: 'Text label armed — click anywhere to drop editable text.',
    legendGroup: 'Annotation',
    isTextLabel: true,
  },
};

const HISTORY_LIMIT = 40;
const mapHistory = [];
const redoHistory = [];
const AUTO_SAVE_ID = -1;
let autoSaveTimer = null;
const PLAN_CODE_LENGTH = 8;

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
let drawingManager;
let activeMapTool = null;
let mapToolButtons = [];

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
let planTitleDisplayEl;
let vendorMapList;
let vendorDashboardList;
let vendorCatalogList;
let vendorDirectoryList;
let vendorStatusEl;
let permitSummaryList;
let permitStatusEl;
let safetyPermitList;
let freezeButton;
let overlayTabs;
let overlayViews;
let metricPlanCountEl;
let metricPermitCountEl;
let metricVendorCountEl;
let planOpenBtn;
let pendingPlanIdFromQuery = null;
let mapLegendEl;
let mapLegendList;
let legendClearBtn;
let exportModals;
let exportModal;
let exportForm;
let exportTitleInput;
let exportDateInput;
let importModal;
let importListEl;
let shareModal;
let activeEditableShape = null;
let inspectorPanel;
let inspectorTitleEl;
let inspectorColorInput;
let inspectorOpacityInput;
let inspectorLengthInput;
let inspectorWidthInput;
let inspectorDimensions;
let inspectorEmptyState;
let inspectorClearBtn;
let inspectorRotationInput;
let inspectorRotationLabel;
let inspectorRotationGroup;
let inspectorLabelSizeInput;
let themeToggleButtons;
let undoButton;
let redoButton;
let historySuspended = false;
let exportPrintBtn;
let mapShellEl;
let requestedLocation = null;
let geocoder;
const legendEntries = new Map();
let selectedLegendId = null;
let profileForm;
let profileStatusEl;
let profilePreviewEl;
let profilePhotoInput;
let profilePhotoData = null;
let planQuotaEl;
let planQuotaBar;
let profileNameDisplayEls;
let profileMetaDisplayEls;
let profileAvatarDisplayEls;
let widgetToggleBtn;
let widgetPanelEl;
let widgetGridEl;
let widgetEmptyEl;
let widgetAddButtons;
let settingsModal;
let settingsOpenButtons;
let settingsCloseButtons;

let selectedPlanId = null;
let cachedPlans = [];

function escapeHtml(str = '') {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(str).replace(/[&<>"']/g, (char) => map[char]);
}

document.addEventListener('DOMContentLoaded', () => {
  const savedTheme = localStorage.getItem('myeventscape_theme');
  if (savedTheme === 'light') {
    document.documentElement.classList.add('light-mode');
  }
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
  const toolButtons = document.querySelectorAll('[data-map-tool]');
  profileForm = document.querySelector('[data-profile-form]');
  profileStatusEl = document.querySelector('[data-profile-status]');
  profilePreviewEl = document.querySelector('[data-profile-preview]');
  profilePhotoInput = document.querySelector('[data-profile-photo]');
  profileNameDisplayEls = document.querySelectorAll('[data-profile-name-display]');
  profileMetaDisplayEls = document.querySelectorAll('[data-profile-meta-display]');
  profileAvatarDisplayEls = document.querySelectorAll('[data-profile-avatar-display]');
  widgetToggleBtn = document.querySelector('[data-widget-toggle]');
  widgetPanelEl = document.querySelector('[data-widget-panel]');
  widgetGridEl = document.querySelector('[data-widgets-grid]');
  widgetEmptyEl = document.querySelector('[data-widgets-empty]');
  widgetAddButtons = document.querySelectorAll('[data-widget-add]');
  settingsModal = document.querySelector('[data-settings-modal]');
  settingsOpenButtons = document.querySelectorAll('[data-settings-open]');
  settingsCloseButtons = document.querySelectorAll('[data-settings-close]');

  mapShellEl = document.querySelector('.map-shell');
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
  planQuotaEl = document.querySelector('[data-plan-count]');
  planQuotaBar = document.querySelector('[data-plan-bar]');
  planSaveBtn = document.querySelector('[data-map-action="save-plan"]');
  planTitleInput = document.querySelector('[data-plan-title]');
  planTitleDisplayEl = document.querySelector('[data-plan-title-display]');
  planSaveStatusEl = document.querySelector('[data-plan-save-status]');
  mapSavedListEl = document.querySelector('[data-map-saved-list]');
  vendorMapList = document.querySelector('[data-vendor-map]');
  vendorDashboardList = document.querySelector('[data-vendor-dashboard]');
  vendorCatalogList = document.querySelector('[data-vendor-catalog]');
  vendorDirectoryList = document.querySelector('[data-vendor-directory]');
  vendorStatusEl = document.querySelector('[data-vendor-status]');
  permitSummaryList = document.querySelector('[data-permit-summary]');
  permitStatusEl = document.querySelector('[data-permit-status]');
  safetyPermitList = document.querySelector('[data-safety-permits]');
  freezeButton = document.querySelector('[data-map-action="toggle-freeze"]');
  undoButton = document.querySelector('[data-map-action="undo"]');
  redoButton = document.querySelector('[data-map-action="redo"]');
  overlayTabs = document.querySelectorAll('[data-panel-tab]');
  overlayViews = document.querySelectorAll('[data-panel-view]');
  metricPlanCountEl = document.querySelector('[data-metric-plans]');
  metricPermitCountEl = document.querySelector('[data-metric-permits]');
  metricVendorCountEl = document.querySelector('[data-metric-vendors]');
  planOpenBtn = document.querySelector('[data-plan-open]');
  mapLegendEl = document.querySelector('[data-map-legend]');
  mapLegendList = document.querySelector('[data-map-legend-list]');
  legendClearBtn = document.querySelector('[data-map-legend-clear]');
  exportModal = document.querySelector('[data-modal="export"]');
  exportForm = document.querySelector('[data-export-form]');
  exportTitleInput = document.querySelector('[data-export-title]');
  exportDateInput = document.querySelector('[data-export-date]');
  exportPrintBtn = document.querySelector('[data-map-export-print]');
  importModal = document.querySelector('[data-modal="import"]');
  importListEl = document.querySelector('[data-import-list]');
  shareModal = document.querySelector('[data-modal="share"]');
  const modalCloseButtons = document.querySelectorAll('[data-modal-close]');
  const exportButtons = document.querySelectorAll('[data-map-export]');
  const importButtons = document.querySelectorAll('[data-map-import]');
  const shareButtons = document.querySelectorAll('[data-map-share]');
  inspectorPanel = document.querySelector('[data-inspector]');
  inspectorTitleEl = document.querySelector('[data-inspector-title]');
  inspectorColorInput = document.querySelector('[data-inspector-color]');
  inspectorOpacityInput = document.querySelector('[data-inspector-opacity]');
  inspectorLengthInput = document.querySelector('[data-inspector-length]');
  inspectorWidthInput = document.querySelector('[data-inspector-width]');
  inspectorDimensions = document.querySelector('[data-inspector-dimensions]');
  inspectorEmptyState = document.querySelector('[data-inspector-empty]');
  inspectorClearBtn = document.querySelector('[data-inspector-clear]');
  inspectorRotationInput = document.querySelector('[data-inspector-rotation]');
  inspectorRotationLabel = document.querySelector('[data-inspector-rotation-label]');
  inspectorRotationGroup = inspectorRotationInput?.closest('.inspector__field--rotation');
  inspectorLabelSizeInput = document.querySelector('[data-inspector-label-size]');

  const params = new URLSearchParams(window.location.search);
  const planParam = params.get('plan');
  if (planParam) pendingPlanIdFromQuery = Number(planParam);
  const eventNameParam = params.get('eventName');
  const eventDateParam = params.get('eventDate');
  const locationParam = params.get('location');
  if (eventNameParam) {
    const combinedTitle = eventDateParam ? `${eventNameParam} — ${eventDateParam}` : eventNameParam;
    if (planTitleInput) planTitleInput.value = combinedTitle;
    if (planTitleDisplayEl) planTitleDisplayEl.textContent = eventNameParam;
  }
  if (locationParam) {
    requestedLocation = locationParam;
  }

  mapToolButtons = Array.from(toolButtons || []);
  mapToolButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.mapTool;
      if (!key) return;
      if (activeMapTool === key) {
        setActiveMapTool(null);
      } else {
        setActiveMapTool(key);
      }
    });
  });

  if (window.supabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    syncSupabaseVendors();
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
      const confirmBtn = event.target.closest('[data-pin-confirm]');
      if (confirmBtn) {
        removePinByIndex(Number(confirmBtn.dataset.pinConfirm));
        return;
      }
      const deleteBtn = event.target.closest('[data-pin-delete]');
      if (deleteBtn) {
        const item = deleteBtn.closest('.pin-drawer__item');
        if (item) item.classList.add('is-confirming');
        return;
      }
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
  if (planOpenBtn) planOpenBtn.addEventListener('click', handlePlanOpenInMap);
  if (widgetToggleBtn && widgetPanelEl) {
    widgetToggleBtn.addEventListener('click', () => {
      widgetPanelEl.hidden = !widgetPanelEl.hidden;
    });
  }
  if (widgetAddButtons?.length) {
    widgetAddButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const key = button.dataset.widgetAdd;
        if (key) addWidget(key);
      });
    });
  }
  if (settingsModal) {
    settingsOpenButtons?.forEach((button) => {
      button.addEventListener('click', () => openSettingsModal());
    });
    settingsCloseButtons?.forEach((button) => {
      button.addEventListener('click', () => closeSettingsModal());
    });
    settingsModal.addEventListener('click', (event) => {
      if (event.target === settingsModal) closeSettingsModal();
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeSettingsModal();
    });
    document.addEventListener('click', (event) => {
      if (event.target.closest('[data-settings-open]')) {
        openSettingsModal();
      }
      if (event.target.closest('[data-settings-close]')) {
        closeSettingsModal();
      }
    });
  }
  if (legendClearBtn) {
    legendClearBtn.addEventListener('click', () => {
      if (!legendEntries.size) return;
      withoutHistory(() => {
        const ids = Array.from(legendEntries.keys());
        ids.forEach((id) => removeLegendEntry(id));
      });
      selectedLegendId = null;
      updateInspector(null);
      pushMapHistory();
    });
  }
  exportButtons.forEach((btn) => {
    btn.addEventListener('click', openExportModal);
  });
  importButtons.forEach((btn) => {
    btn.addEventListener('click', openImportModal);
  });
  shareButtons.forEach((btn) => {
    btn.addEventListener('click', openShareModal);
  });
  if (exportForm) {
    exportForm.addEventListener('submit', handleExportSubmit);
  }
  if (importListEl) {
    importListEl.addEventListener('click', handleImportListClick);
  }
  if (exportPrintBtn) {
    exportPrintBtn.addEventListener('click', handleMapPrint);
  }
  if (inspectorColorInput) {
    inspectorColorInput.addEventListener('input', handleInspectorColorChange);
  }
  if (inspectorOpacityInput) {
    inspectorOpacityInput.addEventListener('input', handleInspectorOpacityChange);
  }
  if (inspectorLengthInput) {
    inspectorLengthInput.addEventListener('change', handleInspectorDimensionChange);
  }
  if (inspectorWidthInput) {
    inspectorWidthInput.addEventListener('change', handleInspectorDimensionChange);
  }
  if (inspectorRotationInput) {
    inspectorRotationInput.addEventListener('input', handleInspectorRotationChange);
  }
  if (inspectorLabelSizeInput) {
    inspectorLabelSizeInput.addEventListener('input', handleInspectorLabelSizeChange);
  }
  if (inspectorClearBtn) {
    inspectorClearBtn.addEventListener('click', () => {
      selectedLegendId = null;
      setShapeEditable(activeEditableShape, false);
      updateMapLegend();
      updateInspector(null);
    });
  }
  updateInspector(null);
  modalCloseButtons.forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.closest('.map-modal')));
  });
  document.addEventListener('click', (event) => {
    if (event.target.classList && event.target.classList.contains('map-modal')) {
      closeModal(event.target);
    }
  });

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
  if (undoButton) {
    undoButton.addEventListener('click', undoMapAction);
  }
  if (redoButton) {
    redoButton.addEventListener('click', redoMapAction);
  }
  if (overlayTabs.length && overlayViews.length) {
    overlayTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.panelTab;
        overlayTabs.forEach((btn) => btn.classList.remove('is-active'));
        tab.classList.add('is-active');
        overlayViews.forEach((view) => {
          view.classList.toggle('is-active', view.dataset.panelView === target);
        });
      });
    });
  }

  if (permitForm) permitForm.addEventListener('submit', handlePermitSubmit);
  if (profileForm) profileForm.addEventListener('submit', handleProfileSubmit);
  if (profilePhotoInput) {
    profilePhotoInput.addEventListener('change', handleProfilePhotoChange);
  }
  if (safetyPermitList) {
    safetyPermitList.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-permit-approve]');
      if (!btn) return;
      handlePermitApproval(Number(btn.dataset.permitApprove));
    });
  }
  if (mapSavedListEl) {
    mapSavedListEl.addEventListener('click', (event) => {
      const loadButton = event.target.closest('[data-plan-load]');
      if (!loadButton) return;
      loadPlanById(Number(loadButton.dataset.planLoad));
    });
  }
  updateMapLegend();

  renderPlanOptions();
  renderDispatchList();
  updatePlanSnapshot();
  renderSavedPlanHistory();
  renderVendorSections();
  renderPermitSummary();
  renderSafetyPermits();
  updateDashboardMetrics();
  updatePlanQuota();
  updateUndoRedoButtons();
  renderProfile();
  renderDashboardWidgets();
});

window.addEventListener('storage', (event) => {
  let metricsDirty = false;
  if (event.key === storageKey(PLAN_STORAGE_KEY)) {
    renderPlanOptions();
    updatePlanSnapshot();
    renderSavedPlanHistory();
    updatePlanQuota();
    metricsDirty = true;
  }
  if (event.key === storageKey(DISPATCH_STORAGE_KEY)) renderDispatchList();
  if (event.key === storageKey(VENDOR_STORAGE_KEY)) {
    renderVendorSections();
    metricsDirty = true;
  }
  if (event.key === storageKey(PERMIT_STORAGE_KEY)) {
    renderPermitSummary();
    renderSafetyPermits();
    metricsDirty = true;
  }
  if (event.key === storageKey(PROFILE_STORAGE_KEY)) {
    renderProfile();
  }
  if (event.key === storageKey(WIDGET_STORAGE_KEY)) {
    renderDashboardWidgets();
  }
  if (metricsDirty) updateDashboardMetrics();
});

function getWidgets() {
  try {
    const raw = localStorage.getItem(storageKey(WIDGET_STORAGE_KEY));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const trimmed = parsed.slice(0, 3);
    if (trimmed.length !== parsed.length) setStoredPlans(trimmed);
    return trimmed;
  } catch (error) {
    console.warn('Failed to parse widgets', error);
    return [];
  }
}

function setWidgets(widgets) {
  try {
    localStorage.setItem(storageKey(WIDGET_STORAGE_KEY), JSON.stringify(widgets));
  } catch (error) {
    console.warn('Failed to save widgets', error);
  }
}

const WIDGET_LIBRARY = {
  'plan-summary': {
    title: 'Plan summary',
    render: () => {
      const plans = getStoredPlans();
      return `<p><strong>${plans.length}</strong> saved plan(s)</p>`;
    },
  },
  'latest-plan': {
    title: 'Latest plan',
    render: () => {
      const latest = getStoredPlans()[0];
      if (!latest) return '<p>No saved plans yet.</p>';
      const codeLabel = latest.code ? `${escapeHtml(latest.code)} · ` : '';
      return `<p><strong>${escapeHtml(latest.name)}</strong></p><p>${codeLabel}${formatTimestamp(latest.savedAt)}</p>`;
    },
  },
  'dispatch-log': {
    title: 'Dispatch log',
    render: () => {
      const dispatches = getDispatches();
      if (!dispatches.length) return '<p>No dispatches yet.</p>';
      const latest = dispatches[0];
      return `<p><strong>${escapeHtml(latest.planName)}</strong></p><p>${formatTimestamp(latest.sentAt)}</p>`;
    },
  },
};

function renderDashboardWidgets() {
  if (!widgetGridEl) return;
  const widgets = getWidgets();
  widgetGridEl.innerHTML = '';
  if (!widgets.length) {
    if (widgetEmptyEl) widgetGridEl.appendChild(widgetEmptyEl);
    return;
  }
  widgets.forEach((key) => {
    const config = WIDGET_LIBRARY[key];
    if (!config) return;
    const card = document.createElement('article');
    card.className = 'dash2-card dash2-widget-card';
    card.innerHTML = `
      <header>
        <strong>${escapeHtml(config.title)}</strong>
        <button type="button" class="dash2-widget-remove" data-widget-remove="${escapeHtml(key)}">Remove</button>
      </header>
      <div class="dash2-list">
        <div>${config.render()}</div>
      </div>
    `;
    widgetGridEl.appendChild(card);
  });
  widgetGridEl.querySelectorAll('[data-widget-remove]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.widgetRemove;
      if (key) removeWidget(key);
    });
  });
}

function addWidget(key) {
  if (!WIDGET_LIBRARY[key]) return;
  const widgets = getWidgets();
  if (widgets.includes(key)) return;
  widgets.push(key);
  setWidgets(widgets);
  renderDashboardWidgets();
}

function removeWidget(key) {
  const widgets = getWidgets().filter((item) => item !== key);
  setWidgets(widgets);
  renderDashboardWidgets();
}

function openSettingsModal() {
  if (!settingsModal) return;
  settingsModal.hidden = false;
  settingsModal.classList.add('is-visible');
}

function closeSettingsModal() {
  if (!settingsModal) return;
  settingsModal.classList.remove('is-visible');
  settingsModal.hidden = true;
}

function getProfile() {
  try {
    const raw = localStorage.getItem(storageKey(PROFILE_STORAGE_KEY));
    if (!raw) {
      return {
        name: '',
        org: '',
        role: '',
        email: '',
        phone: '',
        bio: '',
        photo: '',
      };
    }
    const parsed = JSON.parse(raw);
    return {
      name: parsed.name || '',
      org: parsed.org || '',
      role: parsed.role || '',
      email: parsed.email || '',
      phone: parsed.phone || '',
      bio: parsed.bio || '',
      photo: parsed.photo || '',
    };
  } catch (error) {
    console.warn('Failed to parse profile', error);
    return {
      name: '',
      org: '',
      role: '',
      email: '',
      phone: '',
      bio: '',
      photo: '',
    };
  }
}

function setProfile(profile) {
  try {
    localStorage.setItem(storageKey(PROFILE_STORAGE_KEY), JSON.stringify(profile));
  } catch (error) {
    console.warn('Failed to save profile', error);
  }
}

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'ME';
  const first = parts[0][0] || '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

function updateProfilePreview(partial = {}) {
  if (!profilePreviewEl) return;
  const profile = { ...getProfile(), ...partial };
  const avatarEl = profilePreviewEl.querySelector('[data-profile-avatar]');
  const nameEl = profilePreviewEl.querySelector('[data-profile-name]');
  const metaEl = profilePreviewEl.querySelector('[data-profile-meta]');
  if (nameEl) nameEl.textContent = profile.name || 'Add your name';
  if (metaEl) metaEl.textContent = [profile.org, profile.role].filter(Boolean).join(' · ') || 'Organization + role';
  if (avatarEl) {
    if (profile.photo) {
      avatarEl.innerHTML = `<img src="${escapeHtml(profile.photo)}" alt="Profile photo" />`;
    } else {
      avatarEl.textContent = getInitials(profile.name);
    }
  }
}

function renderProfile() {
  if (!profileForm && !profilePreviewEl && !profileNameDisplayEls?.length) return;
  const profile = getProfile();
  const fields = document.querySelectorAll('[data-profile-field]');
  fields.forEach((field) => {
    const key = field.dataset.profileField;
    if (!key) return;
    field.value = profile[key] || '';
  });
  updateProfilePreview(profile);
  if (profileNameDisplayEls?.length) {
    const displayName = profile.name || 'Welcome';
    profileNameDisplayEls.forEach((el) => {
      el.textContent = displayName;
    });
  }
  if (profileMetaDisplayEls?.length) {
    const meta = [profile.org, profile.role].filter(Boolean).join(' · ') || 'Operations';
    profileMetaDisplayEls.forEach((el) => {
      el.textContent = meta;
    });
  }
  if (profileAvatarDisplayEls?.length) {
    profileAvatarDisplayEls.forEach((el) => {
      if (profile.photo) {
        el.innerHTML = `<img src="${escapeHtml(profile.photo)}" alt="Profile photo" />`;
      } else {
        el.textContent = getInitials(profile.name);
      }
    });
  }
}

function handleProfilePhotoChange(event) {
  const file = event.target.files?.[0];
  if (!file) {
    profilePhotoData = null;
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    profilePhotoData = String(reader.result || '');
    updateProfilePreview({ photo: profilePhotoData });
  };
  reader.readAsDataURL(file);
}

function handleProfileSubmit(event) {
  event.preventDefault();
  const form = event.target;
  const formData = new FormData(form);
  const current = getProfile();
  const updated = {
    name: (formData.get('name') || '').trim(),
    org: (formData.get('org') || '').trim(),
    role: (formData.get('role') || '').trim(),
    email: (formData.get('email') || '').trim(),
    phone: (formData.get('phone') || '').trim(),
    bio: (formData.get('bio') || '').trim(),
    photo: profilePhotoData || current.photo || '',
  };
  setProfile(updated);
  updateProfilePreview(updated);
  if (profileStatusEl) profileStatusEl.textContent = 'Profile saved.';
}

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
  marker.__shapeType = 'marker';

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
    disableDoubleClickZoom: true,
  });

  geocoder = new google.maps.Geocoder();
  if (requestedLocation) {
    centerMapToRequestedLocation(requestedLocation);
  }

  drawingManager = new google.maps.drawing.DrawingManager({
    drawingMode: null,
    drawingControl: false,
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
  google.maps.event.addListener(drawingManager, 'overlaycomplete', handleOverlayComplete);
  setActiveMapTool(null, { silent: true });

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
      return;
    }
    selectedLegendId = null;
    updateMapLegend();
    updateInspector(null);
    setShapeEditable(activeEditableShape, false);
  });

  mapInstance.addListener('dblclick', () => {
    finalizeActiveSelection();
  });

  mapInstance.addListener('rightclick', (event) => {
    if (event?.domEvent) event.domEvent.preventDefault();
    setActiveMapTool(null);
  });

  syncVendorMarkersToMap();
  if (pendingPlanIdFromQuery) {
    const planId = pendingPlanIdFromQuery;
    pendingPlanIdFromQuery = null;
    setTimeout(() => loadPlanById(planId), 200);
  }
  pushMapHistory();
};

function registerPin(pinData) {
  pinRegistry.push(pinData);
  renderPinList();
  if (!historySuspended) pushMapHistory();
}

function renderPinList() {
  if (!pinListEl) return;
  pinListEl.innerHTML = '';
  const totalCount = getPlacedObjectCount();
  if (!pinRegistry.length && !legendEntries.size) {
    if (pinCountEl) pinCountEl.textContent = '0';
    if (pinEmptyEl) {
      pinEmptyEl.style.display = 'block';
      pinListEl.appendChild(pinEmptyEl);
    }
    return;
  }

  if (pinCountEl) pinCountEl.textContent = String(totalCount);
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
    meta.className = 'pin-drawer__meta';
    meta.innerHTML = `<strong>${escapeHtml(pin.name)}</strong><span>${pin.caption ? escapeHtml(pin.caption) : 'No description'}</span>`;
    item.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'pin-drawer__actions';
    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'pin-drawer__delete';
    deleteBtn.dataset.pinDelete = index;
    deleteBtn.setAttribute('aria-label', 'Delete item');
    deleteBtn.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zm1 6h2v9h-2V9zm4 0h2v9h-2V9zM7 9h2v9H7V9z"/></svg>';
    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = 'pin-drawer__confirm';
    confirmBtn.dataset.pinConfirm = index;
    confirmBtn.textContent = 'Confirm Delete';
    actions.appendChild(deleteBtn);
    actions.appendChild(confirmBtn);
    item.appendChild(actions);

    pinListEl.appendChild(item);
  });
}

function removePinByIndex(index) {
  const pin = pinRegistry[index];
  if (!pin) return;
  if (pin.marker) pin.marker.setMap(null);
  pinRegistry.splice(index, 1);
  renderPinList();
  if (!historySuspended) pushMapHistory();
  updateMapNotice(`Removed ${pin.name}.`);
}

function getPlacedObjectCount() {
  return pinRegistry.length + legendEntries.size;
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
  const snapshot = captureMapState();
  const total = (snapshot.pins?.length || 0) + (snapshot.overlays?.length || 0);
  if (!total) {
    setPlanSaveStatus('Add objects before saving your plan.');
    return;
  }
  const name = (planTitleInput?.value || '').trim() || `Plan ${new Date().toLocaleString()}`;
  const existing = findPlanByName(name);
  const planId = existing?.id ?? Date.now();
  const planCode = existing?.code || generatePlanCode();
  const planPayload = {
    id: planId,
    code: planCode,
    name,
    savedAt: new Date().toISOString(),
    pinCount: total,
    pins: snapshot.pins || [],
    overlays: snapshot.overlays || [],
  };
  const plans = upsertPlan(planPayload);
  setStoredPlans(plans);
  persistToSupabase('plans', planPayload);
  if (planTitleInput) planTitleInput.value = '';
  setPlanSaveStatus('Plan saved. Open the dashboard to dispatch it.');
  if (planTitleDisplayEl) planTitleDisplayEl.textContent = name;
  renderSavedPlanHistory();
  updatePlanSnapshot();
  renderPlanOptions();
  if (shareModal) closeModal(shareModal);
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
    li.className = 'plan-history__item';
    li.innerHTML = `
      <div class="plan-history__meta">
        <strong>${escapeHtml(plan.name)}</strong>
        <span>${formatTimestamp(plan.savedAt)}</span>
      </div>
      <button type="button" class="plan-history__load" data-plan-load="${plan.id}">Load</button>
    `;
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
    updatePlanOpenButton(null);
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
      <div class="plan-option__info">
        <strong>${escapeHtml(plan.name)}</strong>
        <span class="plan-option__time">${formatTimestamp(plan.savedAt)}</span>
      </div>
    `;
    planListContainer.appendChild(wrapper);
  });
  const existing = plans.find((plan) => plan.id === selectedPlanId);
  if (!existing) {
    selectedPlanId = null;
    planDetailEl && (planDetailEl.textContent = 'Select a plan to see pin highlights and recipients.');
    updatePlanOpenButton(null);
  } else {
    selectPlan(selectedPlanId);
  }
  updateDashboardMetrics();
}

function selectPlan(planId) {
  selectedPlanId = planId;
  const plan = cachedPlans.find((item) => item.id === planId);
  if (!planDetailEl) return;
  if (!plan) {
    planDetailEl.textContent = 'Plan not found.';
    updatePlanOpenButton(null);
    return;
  }
  planDetailEl.innerHTML = `
    <p><strong>${escapeHtml(plan.name)}</strong></p>
    <p class="plan-detail__time">${formatTimestamp(plan.savedAt)}</p>
  `;
  updatePlanOpenButton(plan);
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

function scheduleAutoSave() {
  if (!mapInstance) return;
  if (autoSaveTimer) window.clearTimeout(autoSaveTimer);
  autoSaveTimer = window.setTimeout(() => {
    autoSaveTimer = null;
    performAutoSave();
  }, 1200);
}

function performAutoSave() {
  const snapshot = captureMapState();
  const total = (snapshot.pins?.length || 0) + (snapshot.overlays?.length || 0);
  if (!total) return;
  const baseName = (planTitleInput?.value || '').trim() || 'Untitled plan';
  const autoName = baseName;
  const existing = getStoredPlans().find(
    (plan) => plan.id === AUTO_SAVE_ID || normalizePlanName(plan.name) === normalizePlanName(autoName)
  );
  const planCode = existing?.code || generatePlanCode();
  const planPayload = {
    id: AUTO_SAVE_ID,
    code: planCode,
    name: autoName,
    savedAt: new Date().toISOString(),
    pinCount: total,
    pins: snapshot.pins || [],
    overlays: snapshot.overlays || [],
  };
  const plans = getStoredPlans().filter((plan) => plan.id !== AUTO_SAVE_ID);
  plans.unshift(planPayload);
  setStoredPlans(plans);
  renderSavedPlanHistory();
  updatePlanSnapshot();
  renderPlanOptions();
  updateDashboardMetrics();
  updatePlanQuota();
  if (planSaveStatusEl) planSaveStatusEl.textContent = 'Saved just now.';
}

function generatePlanCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < PLAN_CODE_LENGTH; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function normalizePlanName(name = '') {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findPlanByName(name = '') {
  const normalized = normalizePlanName(name);
  return getStoredPlans().find(
    (plan) => plan.id !== AUTO_SAVE_ID && normalizePlanName(plan.name) === normalized
  );
}

function upsertPlan(planPayload) {
  const normalized = normalizePlanName(planPayload.name);
  const filtered = getStoredPlans().filter(
    (plan) => plan.id !== planPayload.id && normalizePlanName(plan.name) !== normalized
  );
  return [planPayload, ...filtered].slice(0, 3);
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
    createdAt: new Date().toISOString(),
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
  renderVendorDirectory();
  syncVendorMarkersToMap();
  updateDashboardMetrics();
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

function renderVendorDirectory() {
  if (!vendorDirectoryList) return;
  const vendors = getVendors();
  vendorDirectoryList.innerHTML = '';
  if (!vendors.length) {
    const li = document.createElement('li');
    li.className = 'vendor-empty';
    li.textContent = 'No vendor uploads yet.';
    vendorDirectoryList.appendChild(li);
    return;
  }
  vendors.forEach((vendor) => {
    const li = document.createElement('li');
    li.className = 'vendor-directory__card';
    const hasCoords = Number.isFinite(vendor.lat) && Number.isFinite(vendor.lng);
    const mapLink = hasCoords
      ? `map.html?location=${encodeURIComponent(`${vendor.lat},${vendor.lng}`)}`
      : 'map.html';
    const coordLabel = hasCoords ? `Lat ${vendor.lat.toFixed(5)}, Lng ${vendor.lng.toFixed(5)}` : 'Coordinates pending';
    li.innerHTML = `
      ${vendor.photoUrl ? `<img src="${escapeHtml(vendor.photoUrl)}" alt="${escapeHtml(vendor.business)}" />` : ''}
      <div class="vendor-directory__body">
        <div class="vendor-directory__meta">
          <strong>${escapeHtml(vendor.business)}</strong>
          ${vendor.category ? `<span>${escapeHtml(vendor.category)}</span>` : ''}
        </div>
        ${vendor.description ? `<p>${escapeHtml(vendor.description)}</p>` : ''}
        ${
          vendor.offerings?.length
            ? `<ul>${vendor.offerings.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
            : ''
        }
        <div class="vendor-directory__links">
          <span>${coordLabel}</span>
          <a href="${mapLink}">Open in Map Lab</a>
        </div>
      </div>
    `;
    vendorDirectoryList.appendChild(li);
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
    updateDashboardMetrics();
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
  updateDashboardMetrics();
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
  updateDashboardMetrics();
}

function getStoredPlans() {
  try {
    const raw = localStorage.getItem(storageKey(PLAN_STORAGE_KEY));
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
    const trimmed = Array.isArray(plans) ? plans.slice(0, 3) : [];
    localStorage.setItem(storageKey(PLAN_STORAGE_KEY), JSON.stringify(trimmed));
  } catch (error) {
    console.warn('Failed to save plans', error);
  }
}

function getDispatches() {
  try {
    const raw = localStorage.getItem(storageKey(DISPATCH_STORAGE_KEY));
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
    localStorage.setItem(storageKey(DISPATCH_STORAGE_KEY), JSON.stringify(dispatches));
  } catch (error) {
    console.warn('Failed to save dispatches', error);
  }
}

function getVendors() {
  try {
    const raw = localStorage.getItem(storageKey(VENDOR_STORAGE_KEY));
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
    localStorage.setItem(storageKey(VENDOR_STORAGE_KEY), JSON.stringify(vendors));
  } catch (error) {
    console.warn('Failed to save vendors', error);
  }
}

function syncSupabaseVendors() {
  if (!supabaseClient) return;
  supabaseClient
    .from('vendors')
    .select('*')
    .then(({ data, error }) => {
      if (error) {
        console.warn('Vendor fetch failed', error.message);
        return;
      }
      mergeVendorRecords(data);
    });
  supabaseClient
    .channel('public:vendors')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'vendors' }, (payload) => {
      if (payload?.new) mergeVendorRecords([payload.new]);
    })
    .subscribe();
}

function mergeVendorRecords(records = []) {
  const normalized = records.map((record) => normalizeVendorRecord(record)).filter(Boolean);
  if (!normalized.length) return;
  const existing = getVendors();
  const map = new Map(existing.map((vendor) => [vendor.id, vendor]));
  normalized.forEach((vendor) => {
    map.set(vendor.id, vendor);
  });
  const merged = Array.from(map.values())
    .sort((a, b) => new Date(b.createdAt || b.id) - new Date(a.createdAt || a.id))
    .slice(0, 50);
  setVendors(merged);
  renderVendorSections();
}

function normalizeVendorRecord(record) {
  if (!record) return null;
  const lat = Number(record.lat ?? record.latitude);
  const lng = Number(record.lng ?? record.longitude);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  const offerings =
    Array.isArray(record.offerings) && record.offerings.length
      ? record.offerings
      : typeof record.offerings === 'string'
      ? record.offerings.split('\n').map((item) => item.trim()).filter(Boolean)
      : [];
  return {
    id: record.id || record.uuid || record.created_at || Date.now(),
    business: (record.business || record.name || 'Vendor').trim(),
    category: (record.category || '').trim(),
    contact: (record.contact || '').trim(),
    photoUrl: (record.photo_url || record.photoUrl || '').trim(),
    lat,
    lng,
    description: (record.description || '').trim(),
    offerings,
    createdAt: record.created_at || record.createdAt || new Date().toISOString(),
  };
}

function getPermits() {
  try {
    const raw = localStorage.getItem(storageKey(PERMIT_STORAGE_KEY));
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
    localStorage.setItem(storageKey(PERMIT_STORAGE_KEY), JSON.stringify(permits));
  } catch (error) {
    console.warn('Failed to save permits', error);
  }
}

function setActiveMapTool(toolKey, options = {}) {
  activeMapTool = toolKey;
  mapToolButtons.forEach((button) => {
    const isMatch = button.dataset.mapTool === toolKey;
    button.classList.toggle('is-active', Boolean(toolKey) && isMatch);
  });
  if (!drawingManager || !window.google || !google.maps?.drawing) return;
  if (!toolKey) {
    drawingManager.setDrawingMode(null);
    if (!options.silent) updateMapNotice('Tool cleared. Select an object to add to the plan.');
    return;
  }
  const config = MAP_TOOL_CONFIG[toolKey];
  if (!config) return;
  const mode = getOverlayMode(config.type);
  drawingManager.setDrawingMode(mode || null);
  if (!options.silent && config.hint) updateMapNotice(config.hint);
}

function getOverlayMode(type) {
  if (!window.google || !google.maps?.drawing) return null;
  switch (type) {
    case 'marker':
      return google.maps.drawing.OverlayType.MARKER;
    case 'rectangle':
      return google.maps.drawing.OverlayType.RECTANGLE;
    case 'polygon':
      return google.maps.drawing.OverlayType.POLYGON;
    default:
      return null;
  }
}

function handleOverlayComplete(event) {
  const config = MAP_TOOL_CONFIG[activeMapTool];
  if (!config) return;
  if (config.type === 'marker') {
    const position = event.overlay.getPosition();
    event.overlay.setMap(null);
    spawnToolMarker(position, config);
  } else if (config.type === 'rectangle') {
    let shape = event.overlay;
    if (config.rotatable) {
      shape = convertRectangleToPolygon(event.overlay, config);
      if (!shape) return;
      stylePolygonFromTool(shape, config);
    } else {
      styleRectangleFromTool(shape, config);
    }
    registerRectangleLegend(shape, config);
  } else if (config.type === 'polygon') {
    stylePolygonFromTool(event.overlay, config);
    registerPolygonLegend(event.overlay, config);
  }
  const message = config.completeHint || `${config.label} placed. Click again to add more.`;
  updateMapNotice(message);
}

function styleRectangleFromTool(rectangle, config) {
  rectangle.__shapeType = 'rectangle';
  rectangle.setOptions({
    strokeColor: config.strokeColor || config.color || '#6f68ff',
    strokeOpacity: config.strokeOpacity ?? 0.9,
    strokeWeight: config.strokeWeight ?? 2,
    fillColor: config.gradient ? '#ffffff' : config.color || '#6f68ff',
    fillOpacity: 0.5,
    editable: false,
    draggable: true,
  });
  if (config.gradient) attachGradientOverlay(rectangle, config.color);
}

function stylePolygonFromTool(polygon, config) {
  polygon.__shapeType = 'polygon';
  polygon.setOptions({
    strokeColor: config.strokeColor || config.color || '#6f68ff',
    strokeOpacity: config.strokeOpacity ?? 0.9,
    strokeWeight: config.strokeWeight ?? 2,
    fillColor: config.color || '#6f68ff',
    fillOpacity: 0.5,
    editable: false,
  });
}

function convertRectangleToPolygon(rectangle, config) {
  if (!mapInstance || !window.google) return null;
  const bounds = rectangle.getBounds();
  const center = bounds.getCenter();
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const north = new google.maps.LatLng(ne.lat(), center.lng());
  const south = new google.maps.LatLng(sw.lat(), center.lng());
  const east = new google.maps.LatLng(center.lat(), ne.lng());
  const west = new google.maps.LatLng(center.lat(), sw.lng());
  const nw = new google.maps.LatLng(ne.lat(), sw.lng());
  const se = new google.maps.LatLng(sw.lat(), ne.lng());
  const path = [nw, ne, se, sw];
  rectangle.setMap(null);
  const polygon = new google.maps.Polygon({
    map: mapInstance,
    paths: path,
    strokeWeight: 2,
  });
  polygon.__center = center;
  polygon.__rotation = 0;
  polygon.__lengthMeters = google.maps.geometry.spherical.computeDistanceBetween(north, south);
  polygon.__widthMeters = google.maps.geometry.spherical.computeDistanceBetween(east, west);
  polygon.__rotatable = Boolean(config.rotatable);
  return polygon;
}

function attachGradientOverlay(rectangle, color) {
  if (!mapInstance || !window.google) return;
  const overlay = createGradientOverlay(rectangle.getBounds(), color);
  rectangle.__gradientOverlay = overlay;
  const syncBounds = () => {
    if (overlay) overlay.setBounds(rectangle.getBounds());
  };
  google.maps.event.addListener(rectangle, 'bounds_changed', syncBounds);
  google.maps.event.addListener(rectangle, 'dragend', syncBounds);
}

function createGradientOverlay(bounds, color) {
  if (!mapInstance || !window.google) return null;
  const url = buildGradientDataUrl(color);
  return new google.maps.GroundOverlay(url, bounds, { map: mapInstance, clickable: false, opacity: 1 });
}

function buildGradientDataUrl(color = '#4fc3f7') {
  const { r, g, b } = hexToRgb(color);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <radialGradient id="crowdGradient" cx="50%" cy="50%" r="70%">
          <stop offset="0%" stop-color="rgba(${r},${g},${b},0.45)"/>
          <stop offset="100%" stop-color="rgba(${r},${g},${b},0)"/>
        </radialGradient>
      </defs>
      <rect width="100" height="100" fill="url(#crowdGradient)" />
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.trim())}`;
}

function removeRectangle(rectangle) {
  if (rectangle.__gradientOverlay) {
    rectangle.__gradientOverlay.setMap(null);
    rectangle.__gradientOverlay = null;
  }
  setShapeEditable(rectangle, false);
  if (rectangle.__legendId) removeLegendEntry(rectangle.__legendId);
  rectangle.setMap(null);
}

function spawnToolMarker(position, config) {
  if (!mapInstance || !window.google) return null;
  if (config.isTextLabel) {
    return createTextLabelMarker(position, config);
  }
  const marker = new google.maps.Marker({
    position,
    map: mapInstance,
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: 10,
      fillColor: config.color || '#6f68ff',
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 2,
    },
    label: config.markerLabel
      ? {
          text: config.markerLabel,
          color: '#05070f',
          fontWeight: '700',
        }
      : undefined,
    title: config.label,
    draggable: true,
  });
  marker.__shapeType = 'marker';
  marker.__defaultLabel = config.label;
  marker.__legendId = generateId();
  registerLegendEntry({
    id: marker.__legendId,
    label: marker.__defaultLabel,
    color: config.color || '#6f68ff',
    type: config.legendGroup || 'Point',
    focus: () => focusMarker(marker),
    shape: marker,
  });
  marker.addListener('click', () => selectLegendEntry(marker.__legendId));
  marker.addListener('dblclick', (event) => {
    if (event?.domEvent) event.domEvent.stopPropagation();
    editMarkerLabel(marker);
  });
  marker.addListener('rightclick', (event) => {
    event?.domEvent?.preventDefault();
    removeLegendEntry(marker.__legendId);
    marker.setMap(null);
  });
  observeShapeMutations(marker);
  return marker;
}

function createTextLabelMarker(position, config) {
  const defaultText = config.defaultText || 'Zone A';
  const textInput = window.prompt('Enter label text', defaultText);
  const text = textInput && textInput.trim().length ? textInput.trim() : defaultText;
  const marker = new google.maps.Marker({
    position,
    map: mapInstance,
    icon: buildLabelIcon(text, config.color),
    draggable: true,
    clickable: true,
  });
  marker.__shapeType = 'label';
  marker.__isTextLabel = true;
  marker.__labelText = text;
  marker.__labelColor = config.color || '#3641ff';
  marker.__labelScale = 1;
  const entryId = generateId();
  marker.__legendId = entryId;
  registerLegendEntry({
    id: entryId,
    label: text,
    color: marker.__labelColor,
    type: config.legendGroup || 'Annotation',
    focus: () => focusMarker(marker),
    shape: marker,
  });
  marker.addListener('click', () => selectLegendEntry(entryId));
  marker.addListener('dblclick', (event) => {
    if (event?.domEvent) event.domEvent.stopPropagation();
    editTextLabel(marker);
  });
  marker.addListener('rightclick', (event) => {
    event?.domEvent?.preventDefault();
    removeLegendEntry(entryId);
    marker.setMap(null);
  });
  observeShapeMutations(marker);
  return marker;
}

function buildLabelIcon(text, accentColor = '#3641ff', scale = 1) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 16 * (scale || 1);
  const font = `600 ${fontSize}px "Inter", "Segoe UI", sans-serif`;
  ctx.font = font;
  const paddingX = 16;
  const paddingY = 10 * (scale || 1);
  const textMetrics = ctx.measureText(text || 'Label');
  const width = Math.ceil(textMetrics.width) + paddingX * 2;
  const height = fontSize + paddingY * 2;
  canvas.width = width * 2;
  canvas.height = height * 2;
  ctx.scale(2, 2);
  ctx.font = font;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const radius = 14;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 2;
  roundRect(ctx, 0.5, 0.5, width - 1, height - 1, radius);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0b1230';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text || 'Label', width / 2, height / 2);
  return {
    url: canvas.toDataURL(),
    size: new google.maps.Size(width, height),
    origin: new google.maps.Point(0, 0),
    anchor: new google.maps.Point(width / 2, height / 2),
    scaledSize: new google.maps.Size(width, height),
  };
}

function roundRect(ctx, x, y, width, height, radius) {
  if (width < 2 * radius) radius = width / 2;
  if (height < 2 * radius) radius = height / 2;
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function editTextLabel(marker) {
  const current = marker.__labelText || marker.__defaultLabel || 'Label';
  const input = window.prompt('Enter new label text', current);
  if (input === null) return;
  const value = input.trim();
  if (!value.length) return;
  marker.__labelText = value;
  marker.setIcon(buildLabelIcon(value, marker.__labelColor || '#3641ff', marker.__labelScale || 1));
  if (marker.__legendId) {
    updateLegendEntryLabel(marker.__legendId, value);
  }
  if (!historySuspended) pushMapHistory();
}

function registerRectangleLegend(rectangle, config) {
  const entryId = generateId();
  rectangle.__legendId = entryId;
  rectangle.__defaultLabel = config.label;
  rectangle.__rotatable = Boolean(config.rotatable);
  registerLegendEntry({
    id: entryId,
    label: config.label,
    color: config.color || '#6f68ff',
    type: config.legendGroup || 'Area',
    focus: () => (rectangle.__shapeType === 'polygon' ? focusPolygon(rectangle) : focusRectangle(rectangle)),
    shape: rectangle,
    rotatable: rectangle.__rotatable,
  });
  selectedLegendId = entryId;
  updateMapLegend();
  setShapeEditable(rectangle, true);
  rectangle.addListener('click', () => selectLegendEntry(entryId));
  rectangle.addListener('dblclick', (event) => {
    if (event?.domEvent) event.domEvent.stopPropagation();
    editRectangleLabel(rectangle);
  });
  rectangle.addListener('rightclick', (event) => {
    if (event?.domEvent) event.domEvent.preventDefault();
    removeRectangle(rectangle);
  });
  observeShapeMutations(rectangle);
}

function registerPolygonLegend(polygon, config) {
  const entryId = generateId();
  polygon.__legendId = entryId;
  polygon.__defaultLabel = config.label;
  registerLegendEntry({
    id: entryId,
    label: config.label,
    color: config.color || '#6f68ff',
    type: config.legendGroup || 'Area',
    focus: () => focusPolygon(polygon),
    shape: polygon,
    rotatable: false,
  });
  selectedLegendId = entryId;
  updateMapLegend();
  setShapeEditable(polygon, true);
  polygon.addListener('click', () => selectLegendEntry(entryId));
  polygon.addListener('dblclick', (event) => {
    if (event?.domEvent) event.domEvent.stopPropagation();
    editPolygonLabel(polygon);
  });
  polygon.addListener('rightclick', (event) => {
    if (event?.domEvent) event.domEvent.preventDefault();
    setShapeEditable(polygon, false);
    if (polygon.__legendId) removeLegendEntry(polygon.__legendId);
    polygon.setMap(null);
  });
  observeShapeMutations(polygon);
}

function editMarkerLabel(marker) {
  const current = marker.__displayLabel || marker.__defaultLabel || 'Marker';
  const input = window.prompt('Rename this marker or type DELETE to remove it.', current);
  if (input === null) return;
  const value = input.trim();
  if (!value.length) return;
  if (value.toUpperCase() === 'DELETE') {
    removeLegendEntry(marker.__legendId);
    marker.setMap(null);
    return;
  }
  marker.__displayLabel = value;
  updateLegendEntryLabel(marker.__legendId, value);
}

function editRectangleLabel(rectangle) {
  setShapeEditable(rectangle, true);
  const current = rectangle.__displayLabel || rectangle.__defaultLabel || 'Area';
  const input = window.prompt('Rename this area or type DELETE to remove it.', current);
  if (input === null) return;
  const value = input.trim();
  if (!value.length) return;
  if (value.toUpperCase() === 'DELETE') {
    removeRectangle(rectangle);
    return;
  }
  rectangle.__displayLabel = value;
  updateLegendEntryLabel(rectangle.__legendId, value);
}

function editPolygonLabel(polygon) {
  setShapeEditable(polygon, true);
  const current = polygon.__displayLabel || polygon.__defaultLabel || 'Area';
  const input = window.prompt('Rename this area or type DELETE to remove it.', current);
  if (input === null) return;
  const value = input.trim();
  if (!value.length) return;
  if (value.toUpperCase() === 'DELETE') {
    if (polygon.__legendId) removeLegendEntry(polygon.__legendId);
    polygon.setMap(null);
    return;
  }
  polygon.__displayLabel = value;
  updateLegendEntryLabel(polygon.__legendId, value);
}

function focusMarker(marker) {
  if (!marker || !mapInstance) return;
  mapInstance.panTo(marker.getPosition());
  mapInstance.setZoom(Math.max(mapInstance.getZoom(), 15));
}

function focusRectangle(rectangle) {
  if (!rectangle || !mapInstance) return;
  const bounds = rectangle.getBounds();
  if (bounds) {
    mapInstance.fitBounds(bounds);
  }
}

function focusPolygon(polygon) {
  if (!polygon || !mapInstance) return;
  const bounds = new google.maps.LatLngBounds();
  polygon.getPath().forEach((latLng) => bounds.extend(latLng));
  if (!bounds.isEmpty()) mapInstance.fitBounds(bounds);
}

function setShapeEditable(shape, editable) {
  if (!shape || typeof shape.setEditable !== 'function') return;
  if (editable) {
    if (activeEditableShape && activeEditableShape !== shape) {
      activeEditableShape.setEditable(false);
    }
    shape.setEditable(true);
    activeEditableShape = shape;
  } else {
    shape.setEditable(false);
    if (activeEditableShape === shape) activeEditableShape = null;
  }
}

function getRectangleDimensions(rectangle) {
  if (!window.google || !google.maps.geometry) return { length: 0, width: 0 };
  if (rectangle.__shapeType === 'polygon' && rectangle.__lengthMeters && rectangle.__widthMeters) {
    return { length: rectangle.__lengthMeters, width: rectangle.__widthMeters };
  }
  const bounds = rectangle.getBounds();
  const ne = bounds.getNorthEast();
  const sw = bounds.getSouthWest();
  const north = new google.maps.LatLng(ne.lat(), ne.lng());
  const south = new google.maps.LatLng(sw.lat(), ne.lng());
  const east = new google.maps.LatLng(sw.lat(), ne.lng());
  const west = new google.maps.LatLng(sw.lat(), sw.lng());
  const length = google.maps.geometry.spherical.computeDistanceBetween(north, south);
  const width = google.maps.geometry.spherical.computeDistanceBetween(east, west);
  return { length, width };
}

function resizeShape(shape, lengthMeters, widthMeters) {
  if (!shape || !window.google || !google.maps.geometry) return;
  if (shape.__shapeType === 'rectangle') {
    const bounds = shape.getBounds();
    const center = bounds.getCenter();
    const north = google.maps.geometry.spherical.computeOffset(center, lengthMeters / 2, 0);
    const south = google.maps.geometry.spherical.computeOffset(center, lengthMeters / 2, 180);
    const east = google.maps.geometry.spherical.computeOffset(center, widthMeters / 2, 90);
    const west = google.maps.geometry.spherical.computeOffset(center, widthMeters / 2, 270);
    const ne = new google.maps.LatLng(north.lat(), east.lng());
    const sw = new google.maps.LatLng(south.lat(), west.lng());
    shape.setBounds(new google.maps.LatLngBounds(sw, ne));
  } else if (shape.__shapeType === 'polygon' && shape.__rotatable) {
    shape.__lengthMeters = lengthMeters;
    shape.__widthMeters = widthMeters;
    if (!shape.__center) {
      const bounds = new google.maps.LatLngBounds();
      shape.getPath().forEach((latLng) => bounds.extend(latLng));
      shape.__center = bounds.getCenter();
    }
    updateRotatablePolygonPath(shape);
  }
  updateInspector(legendEntries.get(shape.__legendId));
}

function normalizeColor(color) {
  if (!color) return '#6f68ff';
  if (color.startsWith('#')) return color;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.fillStyle = color;
  return ctx.fillStyle || '#6f68ff';
}

function rotateShape(shape, angle) {
  if (!shape) return;
  if (shape.__shapeType === 'polygon' && shape.__rotatable) {
    shape.__rotation = angle;
    updateRotatablePolygonPath(shape);
  }
}

function updateRotatablePolygonPath(shape) {
  if (!shape || !window.google || !google.maps.geometry) return;
  const center = shape.__center || getPolygonCenter(shape);
  shape.__center = center;
  const rotation = shape.__rotation || 0;
  const halfLength = (shape.__lengthMeters || 10) / 2;
  const halfWidth = (shape.__widthMeters || 10) / 2;
  const corners = [
    { length: halfLength, width: halfWidth },
    { length: halfLength, width: -halfWidth },
    { length: -halfLength, width: -halfWidth },
    { length: -halfLength, width: halfWidth },
  ].map(({ length, width }) => {
    const lengthHeading = (rotation + (length >= 0 ? 0 : 180)) % 360;
    const widthHeading = (rotation + (width >= 0 ? 90 : 270)) % 360;
    const lengthPoint = google.maps.geometry.spherical.computeOffset(center, Math.abs(length), lengthHeading);
    return google.maps.geometry.spherical.computeOffset(lengthPoint, Math.abs(width), widthHeading);
  });
  shape.setPath(corners);
}

function getPolygonCenter(polygon) {
  const bounds = new google.maps.LatLngBounds();
  polygon.getPath().forEach((latlng) => bounds.extend(latlng));
  return bounds.getCenter();
}

function toggleTheme() {
  const root = document.documentElement;
  const isLight = root.classList.toggle('light-mode');
  localStorage.setItem('myeventscape_theme', isLight ? 'light' : 'dark');
  updateThemeToggleLabels();
}

function updateThemeToggleLabels() {
  const isLight = document.documentElement.classList.contains('light-mode');
  themeToggleButtons.forEach((btn) => {
    btn.textContent = isLight ? 'Dark' : 'Light';
  });
}

function hexToRgb(hex) {
  if (!hex) return { r: 79, g: 195, b: 247 };
  const normalized = hex.replace('#', '');
  const bigint = parseInt(normalized, 16);
  if (normalized.length === 3) {
    const r = (bigint >> 8) & 0xf;
    const g = (bigint >> 4) & 0xf;
    const b = bigint & 0xf;
    return { r: r * 17, g: g * 17, b: b * 17 };
  }
  return {
    r: (bigint >> 16) & 255,
    g: (bigint >> 8) & 255,
    b: bigint & 255,
  };
}

function registerLegendEntry(entry) {
  if (entry.shape) entry.shape.__legendEntryId = entry.id;
  legendEntries.set(entry.id, entry);
  updateMapLegend();
  if (!historySuspended) pushMapHistory();
}

function updateLegendEntryLabel(id, label) {
  const entry = legendEntries.get(id);
  if (!entry) return;
  entry.label = label;
  updateMapLegend();
  if (!historySuspended) pushMapHistory();
}

function removeLegendEntry(id) {
  if (!id) return;
  const entry = legendEntries.get(id);
  if (entry?.shape) {
    if (entry.shape === activeEditableShape) setShapeEditable(entry.shape, false);
    if (entry.shape.setMap) entry.shape.setMap(null);
  }
  legendEntries.delete(id);
  if (selectedLegendId === id) selectedLegendId = null;
  updateMapLegend();
  if (!historySuspended) pushMapHistory();
}

function selectLegendEntry(id) {
  const entry = legendEntries.get(id);
  if (!entry) return;
  selectedLegendId = id;
  updateMapLegend();
  if (entry.shape) {
    setShapeEditable(entry.shape, true);
  }
  if (typeof entry.focus === 'function') entry.focus();
  updateInspector(entry);
}

function updateMapLegend() {
  if (!mapLegendList) return;
  mapLegendList.innerHTML = '';
  if (!legendEntries.size) {
    const empty = document.createElement('li');
    empty.className = 'map-key__empty';
    empty.textContent = 'Select or add an object to see it here.';
    mapLegendList.appendChild(empty);
    updateInspector(null);
    if (pinCountEl) pinCountEl.textContent = String(getPlacedObjectCount());
    return;
  }
  legendEntries.forEach((entry) => {
    const li = document.createElement('li');
    li.className = 'map-key__item';
    if (entry.id === selectedLegendId) li.classList.add('is-active');
    li.innerHTML = `
      <span class="map-key__swatch" style="background:${entry.color};"></span>
      <div>
        <strong>${escapeHtml(entry.label)}</strong>
        ${entry.type ? `<small>${escapeHtml(entry.type)}</small>` : ''}
      </div>
    `;
    li.addEventListener('click', () => selectLegendEntry(entry.id));
    mapLegendList.appendChild(li);
  });
  if (pinCountEl) pinCountEl.textContent = String(getPlacedObjectCount());
}

function handleInspectorColorChange(event) {
  const entry = legendEntries.get(selectedLegendId);
  if (!entry || !entry.shape) return;
  const color = event.target.value || '#6f68ff';
  entry.color = color;
  if (entry.shape.setOptions) {
    entry.shape.setOptions({ fillColor: color, strokeColor: color });
  } else if (entry.shape.__isTextLabel) {
    entry.shape.__labelColor = color;
    entry.shape.setIcon(
      buildLabelIcon(entry.shape.__labelText || entry.label || 'Text', color, entry.shape.__labelScale || 1)
    );
  }
  if (entry.shape.__gradientOverlay) {
    entry.shape.__gradientOverlay.setMap(null);
    entry.shape.__gradientOverlay = null;
    attachGradientOverlay(entry.shape, color);
  }
  updateMapLegend();
  if (!historySuspended) pushMapHistory();
}

function handleInspectorOpacityChange(event) {
  const entry = legendEntries.get(selectedLegendId);
  if (!entry?.shape || !entry.shape.setOptions) return;
  const value = Number(event.target.value || 0) / 100;
  if (entry.shape.__isTextLabel) return;
  entry.shape.setOptions({ fillOpacity: value });
  if (!historySuspended) pushMapHistory();
}

function handleInspectorDimensionChange() {
  const entry = legendEntries.get(selectedLegendId);
  if (!entry?.shape) return;
  const length = Number(inspectorLengthInput?.value || 0);
  const width = Number(inspectorWidthInput?.value || 0);
  if (!length || !width) return;
  resizeShape(entry.shape, length, width);
  if (!historySuspended) pushMapHistory();
}

function handleInspectorRotationChange(event) {
  const entry = legendEntries.get(selectedLegendId);
  if (!entry?.shape || !entry.rotatable) return;
  const angle = Number(event.target.value || 0);
  rotateShape(entry.shape, angle);
  if (inspectorRotationLabel) inspectorRotationLabel.textContent = `${angle}°`;
  updateInspector(entry);
  if (!historySuspended) pushMapHistory();
}

function handleInspectorLabelSizeChange(event) {
  const entry = legendEntries.get(selectedLegendId);
  if (!entry?.shape || !entry.shape.__isTextLabel) return;
  const value = Number(event.target.value || 1);
  entry.shape.__labelScale = value;
  entry.shape.setIcon(buildLabelIcon(entry.shape.__labelText || entry.label || 'Text', entry.shape.__labelColor, value));
  if (!historySuspended) pushMapHistory();
}

function updateInspector(entry) {
  if (!inspectorPanel) return;
  if (!entry || !entry.shape) {
    inspectorPanel.style.display = 'none';
    return;
  }
  const isLabel = entry.shape.__isTextLabel;
  if (
    entry.shape.__shapeType &&
    entry.shape.__shapeType !== 'rectangle' &&
    entry.shape.__shapeType !== 'polygon' &&
    !isLabel
  ) {
    inspectorPanel.style.display = 'none';
    return;
  }
  inspectorPanel.style.display = 'flex';
  if (inspectorTitleEl) inspectorTitleEl.textContent = entry.label || 'Selected object';
  if (inspectorEmptyState) inspectorEmptyState.style.display = 'none';
  const shape = entry.shape;
  if (inspectorColorInput) {
    inspectorColorInput.value = normalizeColor(entry.color || (isLabel ? shape.__labelColor : '#6f68ff'));
  }
  if (inspectorOpacityInput) {
    inspectorOpacityInput.disabled = isLabel;
    if (!isLabel) inspectorOpacityInput.value = 50;
  }
  if (inspectorLabelSizeInput) {
    const sizeField = inspectorLabelSizeInput.closest('.inspector__field--label-size');
    if (sizeField) sizeField.style.display = isLabel ? 'block' : 'none';
    if (isLabel) inspectorLabelSizeInput.value = shape.__labelScale || 1;
  }
  if (shape.__shapeType === 'rectangle') {
    if (inspectorDimensions) inspectorDimensions.style.display = 'grid';
    const dims = getRectangleDimensions(shape);
    if (inspectorLengthInput) inspectorLengthInput.value = Math.round(dims.length);
    if (inspectorWidthInput) inspectorWidthInput.value = Math.round(dims.width);
  } else if (shape.__shapeType === 'polygon') {
    if (inspectorDimensions) inspectorDimensions.style.display = 'none';
  } else if (isLabel && inspectorDimensions) {
    inspectorDimensions.style.display = 'none';
  }
  if (inspectorRotationGroup && inspectorRotationInput && inspectorRotationLabel) {
    if (entry.rotatable) {
      inspectorRotationGroup.style.display = 'flex';
      inspectorRotationInput.value = shape.__rotation || 0;
      inspectorRotationLabel.textContent = `${shape.__rotation || 0}°`;
    } else {
      inspectorRotationGroup.style.display = 'none';
    }
  }
}

function openExportModal() {
  if (!exportModal) return;
  const suggestedTitle =
    planTitleInput?.value ||
    planLatestTitle?.textContent ||
    (planListContainer?.querySelector('.plan-option strong')?.textContent ?? 'Field Plan');
  if (exportTitleInput) exportTitleInput.value = suggestedTitle || 'Field Plan';
  if (exportDateInput) exportDateInput.value = new Date().toISOString().slice(0, 10);
  openModal(exportModal);
}

function openShareModal() {
  if (!shareModal) return;
  openModal(shareModal);
  setTimeout(() => {
    planTitleInput?.focus();
    planTitleInput?.select();
  }, 50);
}

function handleExportSubmit(event) {
  event.preventDefault();
  const title = (exportTitleInput?.value || '').trim() || 'Field Plan';
  const date = (exportDateInput?.value || '').trim() || new Date().toLocaleDateString();
  performMapExport(title, date);
  closeModal(exportModal);
}

function finalizeActiveSelection() {
  if (activeEditableShape) {
    setShapeEditable(activeEditableShape, false);
  }
  selectedLegendId = null;
  updateMapLegend();
  updateInspector(null);
  updateMapNotice('Object saved. Ready for your next placement.');
}

function centerMapToRequestedLocation(query) {
  if (!geocoder || !mapInstance || !query) return;
  geocoder.geocode({ address: query }, (results, status) => {
    if (status === 'OK' && results?.[0]) {
      mapInstance.setCenter(results[0].geometry.location);
      mapInstance.setZoom(15);
      updateMapNotice(`Centered on ${results[0].formatted_address}`);
    } else {
      updateMapNotice('Unable to locate that city or ZIP. Showing default view.');
    }
    requestedLocation = null;
  });
}

function openImportModal() {
  if (!importModal) return;
  renderImportList();
  openModal(importModal);
}

function renderImportList() {
  if (!importListEl) return;
  importListEl.innerHTML = '';
  const plans = getStoredPlans();
  if (!plans.length) {
    const li = document.createElement('li');
    li.className = 'import-empty';
    li.textContent = 'No saved plans yet — create one in the panel.';
    importListEl.appendChild(li);
    return;
  }
  plans.forEach((plan) => {
    const li = document.createElement('li');
    li.className = 'import-item';
    li.innerHTML = `
      <strong>${escapeHtml(plan.name)}</strong>
      <span style="color:#7a7f95; font-size:0.85rem;">${formatTimestamp(plan.savedAt)}</span>
      <div class="import-item__actions">
        <button type="button" class="import-item__edit" data-import-plan="${plan.id}">Load plan</button>
      </div>
    `;
    importListEl.appendChild(li);
  });
}

function handleImportListClick(event) {
  const target = event.target.closest('[data-import-plan]');
  if (!target) return;
  const planId = Number(target.dataset.importPlan);
  loadPlanById(planId);
  closeModal(importModal);
}

async function performMapExport(titleInput, dateInput) {
  if (!window.html2canvas || !window.jspdf?.jsPDF) {
    alert('Export tools not available in this browser.');
    return;
  }
  try {
    updateMapNotice('Rendering PDF export...');
    const canvas = await generateCleanMapCanvas();
    if (!canvas) {
      updateMapNotice('Unable to capture the map.');
      alert('Unable to capture the map. Please try again.');
      return;
    }
    const jsPDF = window.jspdf.jsPDF;
    const pdf = new jsPDF('landscape', 'px', [canvas.width, canvas.height + 120]);
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    pdf.setFillColor(3, 7, 18);
    pdf.rect(0, 0, pageWidth, 90, 'F');
    pdf.setTextColor(236, 241, 255);
    pdf.setFontSize(22);
    pdf.text(titleInput || 'Field Plan', 40, 42);
    pdf.setFontSize(14);
    pdf.text(`Date: ${dateInput}`, 40, 68);
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 90, pageWidth, pageHeight - 90);
    const filename = `${(titleInput || 'field-plan').trim().replace(/\s+/g, '_')}.pdf`;
    pdf.save(filename);
    updateMapNotice('Export complete. Check your downloads for the PDF.');
  } catch (error) {
    console.warn('Export failed', error);
    updateMapNotice('Export failed. Try again or use browser print.');
    alert('Unable to export the map. Please try again.');
  }
}

async function handleMapPrint(event) {
  event?.preventDefault?.();
  if (!window.html2canvas) {
    alert('Print requires html2canvas support.');
    return;
  }
  updateMapNotice('Preparing clean map for print...');
  const canvas = await generateCleanMapCanvas();
  if (!canvas) {
    updateMapNotice('Unable to prepare map for print.');
    alert('Unable to capture the map for printing.');
    return;
  }
  const dataUrl = canvas.toDataURL('image/png');
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow pop-ups to print the map.');
    return;
  }
  printWindow.document.write(`
    <html>
      <head>
        <title>Map print</title>
        <style>
          body, html { margin: 0; padding: 0; }
          img { width: 100%; height: auto; display: block; }
        </style>
      </head>
      <body>
        <img src="${dataUrl}" alt="Map snapshot" />
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
  if (exportModal) closeModal(exportModal);
}

async function generateCleanMapCanvas() {
  if (!mapShellEl) mapShellEl = document.querySelector('.map-shell');
  if (!mapShellEl) return null;
  mapShellEl.classList.add('export-clean');
  await new Promise((resolve) => requestAnimationFrame(() => resolve()));
  try {
    return await window.html2canvas(mapShellEl, {
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#05070f',
    });
  } finally {
    mapShellEl.classList.remove('export-clean');
  }
}

function openModal(modal) {
  if (!modal) return;
  modal.classList.add('is-visible');
}

function closeModal(modal) {
  if (!modal) return;
  modal.classList.remove('is-visible');
}

function generateId() {
  return `tool-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function handlePlanOpenInMap() {
  if (!selectedPlanId) return;
  window.location.href = `map.html?plan=${selectedPlanId}`;
}

function updatePlanOpenButton(plan) {
  if (!planOpenBtn) return;
  if (plan) {
    planOpenBtn.disabled = false;
    planOpenBtn.dataset.planOpen = plan.id;
  } else {
    planOpenBtn.disabled = true;
    delete planOpenBtn.dataset.planOpen;
  }
}

function clearPlannerPins() {
  pinRegistry.forEach((pin) => {
    if (pin.marker) pin.marker.setMap(null);
  });
  pinRegistry.length = 0;
  photoMarkers.forEach((marker) => {
    if (marker && typeof marker.setMap === 'function') marker.setMap(null);
  });
  photoMarkers.length = 0;
  samplePinsAdded = false;
  renderPinList();
}

function loadPlanPins(plan) {
  if (!plan || !mapInstance) return;
  const bounds = new google.maps.LatLngBounds();
  withoutHistory(() => {
    clearPlannerPins();
    (plan.pins || []).forEach((pin) => {
      const position =
        pin.position && typeof pin.position.lat === 'number'
          ? { lat: pin.position.lat, lng: pin.position.lng }
          : pin.position;
      const payload = createPhotoMarker(position, {
        name: pin.name,
        caption: pin.caption,
        photoUrl: pin.photoUrl,
      });
      if (payload?.marker?.getPosition) {
        bounds.extend(payload.marker.getPosition());
      }
    });
  });
  if (!bounds.isEmpty?.() && plan.pins?.length) {
    mapInstance.fitBounds(bounds);
  } else if (plan.pins?.length) {
    mapInstance.panTo(plan.pins[0].position);
  }
  if (planTitleInput) planTitleInput.value = plan.name;
  setPlanSaveStatus(`Loaded ${plan.name}.`);
  pushMapHistory();
}

function loadPlanById(planId) {
  if (!planId) return;
  const plan = getStoredPlans().find((item) => item.id === planId);
  if (!plan) {
    updateMapNotice('Plan not found in this browser. Make sure it was saved here.');
    return;
  }
  if (!mapInstance) {
    pendingPlanIdFromQuery = planId;
    return;
  }
  if (plan.overlays || plan.entries) {
    restoreMapState({ pins: plan.pins || [], overlays: plan.overlays || plan.entries || [] });
    fitMapToPins(plan.pins || []);
    if (planTitleInput) planTitleInput.value = plan.name;
    setPlanSaveStatus(`Loaded ${plan.name}.`);
    pushMapHistory();
  } else {
    loadPlanPins(plan);
  }
  updateMapNotice(`Loaded “${plan.name}” onto Map Lab.`);
}

function fitMapToPins(pins = []) {
  if (!mapInstance || !pins.length) return;
  const bounds = new google.maps.LatLngBounds();
  pins.forEach((pin) => {
    if (!pin.position) return;
    const position =
      typeof pin.position.lat === 'number' ? pin.position : { lat: pin.position.lat(), lng: pin.position.lng() };
    bounds.extend(position);
  });
  if (!bounds.isEmpty?.()) {
    mapInstance.fitBounds(bounds);
  }
}

function updateDashboardMetrics() {
  const plans = getStoredPlans();
  const permits = getPermits();
  const vendors = getVendors();
  if (metricPlanCountEl) metricPlanCountEl.textContent = String(plans.length);
  if (metricPermitCountEl) {
    const pending = permits.filter((permit) => permit.status !== 'approved').length;
    metricPermitCountEl.textContent = String(pending);
  }
  if (metricVendorCountEl) metricVendorCountEl.textContent = String(vendors.length);
}

function updatePlanQuota() {
  if (!planQuotaEl && !planQuotaBar) return;
  const planCount = getStoredPlans().length;
  const maxPlans = 3;
  const percent = Math.min(planCount / maxPlans, 1) * 100;
  if (planQuotaEl) planQuotaEl.textContent = `${planCount}/${maxPlans} plans saved`;
  if (planQuotaBar) planQuotaBar.style.width = `${percent}%`;
}

function captureMapState() {
  const pins = pinRegistry
    .map((pin) => {
      const coord = normalizeCoordinate(pin.marker?.getPosition?.()) || normalizeCoordinate(pin.position);
      if (!coord) return null;
      return {
        name: pin.name || '',
        caption: pin.caption || '',
        photoUrl: pin.photoUrl || '',
        position: coord,
      };
    })
    .filter(Boolean)
    .sort(pinSortComparator);
  const overlays = [];
  legendEntries.forEach((entry) => {
    const serialized = serializeLegendEntry(entry);
    if (serialized) overlays.push(serialized);
  });
  overlays.sort(overlaySortComparator);
  return { pins, overlays };
}

function serializeLegendEntry(entry) {
  const shape = entry.shape;
  if (!shape) return null;
  const rawType = shape.__shapeType || (typeof shape.getPosition === 'function' ? 'marker' : null);
  if (!rawType) return null;
  const base = {
    label: entry.label,
    color: entry.color,
    legendType: entry.type,
    rotatable: Boolean(entry.rotatable),
    shapeType: rawType,
  };
  if (rawType === 'marker') {
    const position = normalizeCoordinate(shape.getPosition?.());
    if (!position) return null;
    base.position = position;
    const label = shape.getLabel?.();
    base.markerLabel = label?.text;
    return base;
  }
  if (rawType === 'rectangle') {
    const bounds = shape.getBounds?.();
    if (!bounds) return null;
    const ne = bounds.getNorthEast();
    const sw = bounds.getSouthWest();
    base.bounds = {
      ne: { lat: ne.lat(), lng: ne.lng() },
      sw: { lat: sw.lat(), lng: sw.lng() },
    };
    return base;
  }
  if (rawType === 'polygon') {
    if (typeof shape.getPath !== 'function') return null;
    const path = shape.getPath().getArray().map((latLng) => ({ lat: latLng.lat(), lng: latLng.lng() }));
    base.path = path;
    if (shape.__center) base.center = { lat: shape.__center.lat(), lng: shape.__center.lng() };
    if (typeof shape.__rotation === 'number') base.rotation = shape.__rotation;
    if (shape.__lengthMeters) base.lengthMeters = shape.__lengthMeters;
    if (shape.__widthMeters) base.widthMeters = shape.__widthMeters;
    return base;
  }
  return null;
}

function restoreMapState(state) {
  if (!state) return;
  withoutHistory(() => {
    removeAllLegendEntries();
    clearPlannerPins();
    (state.pins || []).forEach((pin) => {
      if (!pin.position) return;
      createPhotoMarker({ lat: pin.position.lat, lng: pin.position.lng }, pin);
    });
    const overlays = state.overlays || state.entries || [];
    overlays.forEach((overlay) => rebuildLegendOverlay(overlay));
  });
  updateMapLegend();
  updateInspector(null);
  renderPinList();
}

function rebuildLegendOverlay(data) {
  if (!mapInstance || !window.google || !data) return;
  const color = data.color || '#6f68ff';
  if (data.shapeType === 'marker') {
    if (!data.position) return;
    const marker = new google.maps.Marker({
      position: data.position,
      map: mapInstance,
      icon: {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: color,
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
      },
      draggable: true,
      label: data.markerLabel
        ? {
            text: data.markerLabel,
            color: '#05070f',
            fontWeight: '700',
          }
        : undefined,
      title: data.label,
    });
    marker.__shapeType = 'marker';
    marker.__defaultLabel = data.label;
    marker.__displayLabel = data.label;
    const entryId = generateId();
    marker.__legendId = entryId;
    registerLegendEntry({
      id: entryId,
      label: data.label,
      color,
      type: data.legendType || data.type || 'Point',
      focus: () => focusMarker(marker),
      shape: marker,
    });
    marker.addListener('click', () => selectLegendEntry(entryId));
    marker.addListener('dblclick', (event) => {
      if (event?.domEvent) event.domEvent.stopPropagation();
      editMarkerLabel(marker);
    });
    marker.addListener('rightclick', (event) => {
      event?.domEvent?.preventDefault();
      removeLegendEntry(entryId);
      marker.setMap(null);
    });
    observeShapeMutations(marker);
    return;
  }
  if (data.shapeType === 'rectangle') {
    if (!data.bounds) return;
    const bounds = new google.maps.LatLngBounds(
      new google.maps.LatLng(data.bounds.sw.lat, data.bounds.sw.lng),
      new google.maps.LatLng(data.bounds.ne.lat, data.bounds.ne.lng)
    );
    const rectangle = new google.maps.Rectangle({
      map: mapInstance,
      bounds,
      strokeColor: color,
      fillColor: color,
      fillOpacity: 0.5,
      strokeWeight: 2,
      draggable: true,
      editable: false,
    });
    rectangle.__shapeType = 'rectangle';
    rectangle.__defaultLabel = data.label;
    rectangle.__displayLabel = data.label;
    rectangle.__rotatable = Boolean(data.rotatable);
    const entryId = generateId();
    rectangle.__legendId = entryId;
    registerLegendEntry({
      id: entryId,
      label: data.label,
      color,
      type: data.legendType || data.type || 'Area',
      focus: () => focusRectangle(rectangle),
      shape: rectangle,
      rotatable: rectangle.__rotatable,
    });
    rectangle.addListener('click', () => selectLegendEntry(entryId));
    rectangle.addListener('dblclick', (event) => {
      if (event?.domEvent) event.domEvent.stopPropagation();
      editRectangleLabel(rectangle);
    });
    rectangle.addListener('rightclick', (event) => {
      if (event?.domEvent) event.domEvent.preventDefault();
      removeRectangle(rectangle);
    });
    observeShapeMutations(rectangle);
    return;
  }
  if (data.shapeType === 'polygon') {
    const coords = (data.path || []).map((coord) => new google.maps.LatLng(coord.lat, coord.lng));
    if (!coords.length) return;
    const polygon = new google.maps.Polygon({
      map: mapInstance,
      paths: coords,
      strokeColor: color,
      fillColor: color,
      fillOpacity: 0.5,
      strokeWeight: 2,
      editable: false,
    });
    polygon.__shapeType = 'polygon';
    polygon.__defaultLabel = data.label;
    polygon.__displayLabel = data.label;
    polygon.__rotatable = Boolean(data.rotatable);
    if (data.center) polygon.__center = new google.maps.LatLng(data.center.lat, data.center.lng);
    if (!polygon.__center && typeof getPolygonCenter === 'function') {
      polygon.__center = getPolygonCenter(polygon);
    }
    if (typeof data.rotation === 'number') polygon.__rotation = data.rotation;
    if (data.lengthMeters) polygon.__lengthMeters = data.lengthMeters;
    if (data.widthMeters) polygon.__widthMeters = data.widthMeters;
    const entryId = generateId();
    polygon.__legendId = entryId;
    registerLegendEntry({
      id: entryId,
      label: data.label,
      color,
      type: data.legendType || data.type || 'Area',
      focus: () => focusPolygon(polygon),
      shape: polygon,
      rotatable: polygon.__rotatable,
    });
    polygon.addListener('click', () => selectLegendEntry(entryId));
    polygon.addListener('dblclick', (event) => {
      if (event?.domEvent) event.domEvent.stopPropagation();
      editPolygonLabel(polygon);
    });
    polygon.addListener('rightclick', (event) => {
      if (event?.domEvent) event.domEvent.preventDefault();
      setShapeEditable(polygon, false);
      if (polygon.__legendId) removeLegendEntry(polygon.__legendId);
      polygon.setMap(null);
    });
    observeShapeMutations(polygon);
  }
}

function removeAllLegendEntries() {
  const ids = Array.from(legendEntries.keys());
  ids.forEach((id) => removeLegendEntry(id));
}

function observeShapeMutations(shape) {
  if (!shape || typeof shape.addListener !== 'function') return;
  const record = () => {
    if (!historySuspended) pushMapHistory();
  };
  shape.addListener('dragend', record);
  if (shape.__shapeType === 'rectangle') {
    let boundsTimeout;
    shape.addListener('bounds_changed', () => {
      if (historySuspended) return;
      clearTimeout(boundsTimeout);
      boundsTimeout = window.setTimeout(record, 150);
    });
    return;
  }
  if (shape.__shapeType === 'polygon' && typeof shape.getPath === 'function') {
    const path = shape.getPath();
    if (path && typeof path.addListener === 'function') {
      ['insert_at', 'set_at', 'remove_at'].forEach((eventName) =>
        path.addListener(eventName, () => record())
      );
    }
  }
}

function pushMapHistory() {
  if (historySuspended || !mapInstance) return;
  const snapshot = captureMapState();
  const lastSnapshot = mapHistory[mapHistory.length - 1];
  if (lastSnapshot && snapshotsEqual(lastSnapshot, snapshot)) {
    updateUndoRedoButtons();
    return;
  }
  mapHistory.push(snapshot);
  if (mapHistory.length > HISTORY_LIMIT) mapHistory.shift();
  redoHistory.length = 0;
  updateUndoRedoButtons();
  scheduleAutoSave();
}

function undoMapAction() {
  if (mapHistory.length <= 1) return;
  const current = mapHistory.pop();
  redoHistory.push(current);
  const previous = mapHistory[mapHistory.length - 1];
  restoreMapState(previous);
  updateUndoRedoButtons();
}

function redoMapAction() {
  if (!redoHistory.length) return;
  const state = redoHistory.pop();
  mapHistory.push(state);
  restoreMapState(state);
  updateUndoRedoButtons();
}

function updateUndoRedoButtons() {
  if (undoButton) undoButton.disabled = mapHistory.length <= 1;
  if (redoButton) redoButton.disabled = redoHistory.length === 0;
}

function withoutHistory(callback) {
  const previous = historySuspended;
  historySuspended = true;
  let result;
  try {
    result = callback();
  } finally {
    historySuspended = previous;
  }
  return result;
}

function normalizeCoordinate(position) {
  if (!position) return null;
  const lat = typeof position.lat === 'function' ? position.lat() : position.lat;
  const lng = typeof position.lng === 'function' ? position.lng() : position.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return { lat, lng };
}

function pinSortComparator(a, b) {
  if (a.name !== b.name) return a.name.localeCompare(b.name);
  if (a.position.lat !== b.position.lat) return a.position.lat - b.position.lat;
  if (a.position.lng !== b.position.lng) return a.position.lng - b.position.lng;
  return (a.caption || '').localeCompare(b.caption || '');
}

function overlaySortComparator(a, b) {
  const aKey = overlaySortKey(a);
  const bKey = overlaySortKey(b);
  if (aKey < bKey) return -1;
  if (aKey > bKey) return 1;
  return 0;
}

function overlaySortKey(overlay) {
  const core =
    overlay.shapeType === 'marker'
      ? `${overlay.position?.lat ?? 0},${overlay.position?.lng ?? 0}`
      : overlay.shapeType === 'rectangle'
      ? `${overlay.bounds?.sw.lat ?? 0},${overlay.bounds?.sw.lng ?? 0},${overlay.bounds?.ne.lat ?? 0},${
          overlay.bounds?.ne.lng ?? 0
        }`
      : JSON.stringify(overlay.path || []);
  return `${overlay.shapeType || 'unknown'}-${overlay.label || ''}-${core}`;
}

function snapshotsEqual(a, b) {
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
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

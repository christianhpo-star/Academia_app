(async function bootApp() {
  'use strict';
  const DATA = window.AcademiaData;
  const E = window.AcademiaEngine;
  const SETS = window.ForjaTrainingSets;
  const CARDIO = window.ForjaCardio;
  const M = window.AcademiaMuay;
  const FREE = window.ForjaFreeWorkout;
  const CAL = window.ForjaCalendar;
  const F = window.ForjaFlex;
  const ADVICE = window.ForjaCatalogAdvice;
  const DOSE = window.ForjaDose;
  const FOCUS = window.ForjaFocus;
  const BODY = window.ForjaBodyMeasures;
  const ACT = window.ForjaActivity;
  const REM = window.ForjaReminders;
  const ROUTINE = window.ForjaDailyRoutine;
  const PLANNER = window.ForjaGoalPlanner;
  const HEALTH = window.ForjaHealthImport;
  const NUTRITION = window.ForjaNutrition;
  const NUI = window.ForjaNutritionUI;
  const PERF = window.ForjaPerformanceTrends;
  const ANATOMY = window.ForjaExerciseAnatomy;
  const MUSCLE_MAP = window.ForjaMuscleMap;
  const BALANCE = window.ForjaTrainingBalance;
  const CRECO = window.ForjaCatalogRecommendations;
  const MUSCLE_BODY = window.ForjaMuscleBody;
  const SEARCH = window.ForjaExerciseSearch;
  const THEME_KEY = 'forja.theme.v1';
  try {
    if (localStorage.getItem(THEME_KEY) === 'light') document.documentElement.dataset.theme = 'light';
  } catch {}
  const SHARE = window.ForjaShareSummary;
  const STICKER = window.ForjaShareSticker;
  const PR = window.ForjaPrEngine;
  const PLATES = window.ForjaPlateCalculator;
  const MUAY_TIMER = window.ForjaMuayTimer;
  const EX_VISUALS = window.ForjaExerciseVisuals;
  // Curated Lucide (ISC License) inline stroke icons — offline-safe, matches FORJA nav grammar.
  const seriesGlyph = '<rect x="2.25" y="2.25" width="19.5" height="19.5" rx="5.2" fill="currentColor" fill-opacity="0.18" stroke="none"/><rect x="2.25" y="2.25" width="19.5" height="19.5" rx="5.2" stroke="currentColor" stroke-width="1.9"/><g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none"><text x="12" y="16.4" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="13.2" font-weight="900">S</text></g>';
  const seriesActionGlyph = add =>
    '<rect x="1.25" y="1.25" width="29.5" height="21.5" rx="6" fill="currentColor" fill-opacity=".16" stroke-width="1.9"/>'+
    '<path fill="currentColor" stroke="none" d="M15.8 6.5l-1.6 2.6c-1-.7-2.2-1-3.3-1-1.1 0-1.7.4-1.7 1 0 1.6 6 1 6 5 0 3-2.6 4.7-6.1 4.7-2 0-3.8-.6-5.1-1.6l1.8-2.7c1.1.8 2.4 1.3 3.8 1.3 1.2 0 1.9-.4 1.9-1.1 0-1.6-6-1-6-5 0-2.9 2.6-4.6 6-4.6 1.7 0 3.2.5 4.3 1.4Z"/>'+
    '<path stroke-width="2.7" stroke-linecap="round" d="M18.5 12h8'+(add?'M22.5 8v8':'')+'"/>';
  const FI_PATHS = Object.freeze({
    x:'<path d="M6 6l12 12M18 6 6 18"/>',
    pie:'<path d="M10 3a9 9 0 1 0 11 11H10Z"/><path d="M14 2v8h8a9 9 0 0 0-8-8Z"/>',
    bars:'<path d="M3 3v18h18M8 16V9m5 7V5m5 11v-4"/>',
    glove:'<path d="M7 16c-3-1-4-4-4-7 0-4 3-6 7-6h4c4 0 6 3 6 7 0 3-1 5-3 6v5H7zM7 16h10M8 8c-2 1-2 5 3 5"/>',
    footprints:'<path d="M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z"/><path d="M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z"/>',
    heartPulse:'<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>',
    utensils:'<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    scale:'<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10"/><path d="M12 3v18"/><path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
    dumbbell:'<path d="m6.5 6.5 11 11"/><path d="m21 21-1-1"/><path d="m3 3 1 1"/><path d="m18 22 4-4"/><path d="m2 6 4-4"/><path d="m3 10 7-7"/><path d="m14 21 7-7"/>',
    flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    layers:'<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    sliders:'<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
    alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
    bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    database:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/>',
    activity:'<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>',
    search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    calendar:'<rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/>',
    edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    carga:'<path d="M6.5 7.25H17.5C18.35 7.25 19.08 7.85 19.24 8.68L20.75 18.1C20.95 19.35 19.98 20.5 18.72 20.5H5.28C4.02 20.5 3.05 19.35 3.25 18.1L4.76 8.68C4.92 7.85 5.65 7.25 6.5 7.25Z" fill="currentColor" fill-opacity="0.28"/><path d="M9 7.25V6C9 4.35 10.35 3 12 3C13.65 3 15 4.35 15 6V7.25"/><circle cx="12" cy="12.5" r="2.25" fill="currentColor" fill-opacity="0.32"/><path d="M7.5 17H16.5"/>',
    repeat:'<circle cx="12" cy="12" r="2.65" fill="currentColor" fill-opacity="0.30"/><path d="M4.5 10.75A7.65 7.65 0 0 1 18.1 7.25"/><path d="M15.1 7.5H18.5V4.1"/><path d="M19.5 13.25A7.65 7.65 0 0 1 5.9 16.75"/><path d="M8.9 16.5H5.5V19.9"/>',
    seriesFeitas:seriesGlyph,
    drop:'<rect x="3" y="3" width="18" height="18" rx="4.5" fill="currentColor" fill-opacity="0.26"/><path d="M8.75 8.25H12.2C14.55 8.25 16.1 9.75 16.1 12C16.1 14.25 14.55 15.75 12.2 15.75H8.75V8.25Z" fill="none"/>',
    warmup:'<rect x="3" y="3" width="18" height="18" rx="4.5" fill="currentColor" fill-opacity="0.26"/><path d="M7.25 8.25L9 15.75L12 10.5L15 15.75L16.75 8.25"/>',
    expandCard:'<rect x="7.25" y="7.25" width="9.5" height="9.5" rx="2.25" fill="currentColor" fill-opacity="0.24" stroke="none"/><path d="M14.75 4H20V9.25"/><path d="M14 10L20 4"/><path d="M9.25 20H4V14.75"/><path d="M10 14L4 20"/>',
    expandSec:'<rect x="5.5" y="3.25" width="13" height="17.5" rx="3.5" fill="currentColor" fill-opacity="0.26"/><path d="M9 9.5L12 6.5L15 9.5"/><path d="M9 14.5L12 17.5L15 14.5"/>',
    histCarga:'<path d="M4.25 4.35V8.15H8.05"/><path d="M4.85 7.9A8.25 8.25 0 1 1 6.15 17.85"/><path d="M10.25 10.25V9.25C10.25 8.3 11.05 7.5 12 7.5C12.95 7.5 13.75 8.3 13.75 9.25V10.25"/><path d="M9.15 10.25H14.85C15.35 10.25 15.78 10.6 15.88 11.1L16.5 14.95C16.62 15.7 16.05 16.35 15.28 16.35H8.72C7.95 16.35 7.38 15.7 7.5 14.95L8.12 11.1C8.22 10.6 8.65 10.25 9.15 10.25Z" fill="currentColor" fill-opacity="0.30"/><circle cx="12" cy="13.35" r="1.1" fill="currentColor" stroke="none"/>',
    histReps:'<path d="M4.25 4.35V8.15H8.05"/><path d="M4.85 7.9A8.25 8.25 0 1 1 6.15 17.85"/><circle cx="12" cy="12" r="5.1" fill="currentColor" fill-opacity="0.26" stroke="none"/><path d="M9.1 10.35H14.9L13.3 8.65"/><path d="M14.9 13.65H9.1L10.7 15.35"/>',
    lock:'<rect x="4" y="11" width="16" height="10" rx="2.5" fill="currentColor" fill-opacity="0.22"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.2" fill="currentColor" stroke="none"/>',
    rirGauge:'<path d="M4 10H17Q19 10 19 12V18Q19 20 17 20H4Q2 20 2 18V12Q2 10 4 10Z" fill="currentColor" fill-opacity="0.28"/><path d="M22 14V16M6 13.5V16.5M10 13.5V16.5M5 6C8 2 15 2 18 6M18 2V6H14"/>',
    rirReserva:'<path d="M4 10H17Q19 10 19 12V18Q19 20 17 20H4Q2 20 2 18V12Q2 10 4 10Z" fill="currentColor" fill-opacity="0.28"/><path d="M22 14V16M6 13.5V16.5M10 13.5V16.5M5 6C8 2 15 2 18 6M18 2V6H14"/>',
    macroProteina:'<path d="M7 13C7 9 9 5 13 3.3A6 6 0 0 1 20.7 11C19 15 15 17 11 17Z" fill="currentColor" fill-opacity="0.28"/><path d="M8 14 5.4 16.6A2 2 0 1 0 4.8 20A2 2 0 1 0 8.2 19.1L11 16.5M13 7.5Q14.3 6 16 6.5"/>',
    macroCarbo:'<path d="M2 15C2 9 6 6 12 6S22 9 22 15Q22 18 19 18H5Q2 18 2 15Z" fill="currentColor" fill-opacity="0.28"/><path d="M6 7.5 8 11M11 6 13 10M16 6.7 18 10"/>',
    macroGordura:'<path d="M12 2C10 5.6 4.8 10.5 4.8 14.6A7.2 7.2 0 0 0 19.2 14.6C19.2 10.5 14 5.6 12 2Z" fill="currentColor" fill-opacity="0.28"/><path d="M8.5 14.5Q8.5 17 11 18"/>',
    macroFibra:'<path d="M5 18C1.5 8 8.5 4.5 21 3C21 15 17.5 22 5 18Z" fill="currentColor" fill-opacity="0.28"/><path d="M2.5 21 16 8M9 14.7V10M12 12H16"/>',
    prRecorde:'<path d="M6 3H18V8C18 12 15.5 15 12 15S6 12 6 8Z" fill="currentColor" fill-opacity="0.28"/><path d="M6 5H2Q2 12 7.2 12M18 5H22Q22 12 16.8 12M12 15V21M7.5 21H16.5"/>',
    sonoRec:'<path d="M10 2.5A9.5 9.5 0 1 0 21.5 14A9 9 0 0 1 10 2.5Z" fill="currentColor" fill-opacity="0.28"/><path d="M17.5 3V10M14 6.5H21"/>',
    joelhoAlerta:'<path d="M3 4 14 8Q17 9 16 12L12 21H7L10 13 3 11" fill="currentColor" fill-opacity="0.28"/><path d="M12 10.5 12.4 10.7M17 5 19 2.5M19.5 9 22 8M19 13 21.5 14.5"/>',
    escadaCardio:'<path d="M2 21V16H8V11H14V6H21V21Z" fill="currentColor" fill-opacity="0.28"/><path d="M2.5 10 9 3.5M3.5 3.5H9V9"/>',
    velPace:'<path d="M3.4 19A10 10 0 1 1 20.6 19Z" fill="currentColor" fill-opacity="0.28"/><path d="M12 15 17 9M12 5V7M5.5 10 7 11M11.3 15A.7.7 0 1 0 12.7 15A.7.7 0 1 0 11.3 15Z"/>',
    distRota:'<path d="M2 17.5A3 3 0 1 0 8 17.5A3 3 0 1 0 2 17.5ZM13 6.5A4.3 4.3 0 1 1 21.6 6.5Q21.6 9 17.3 13Q13 9 13 6.5Z" fill="currentColor" fill-opacity="0.28"/><path d="M17.2 6.5H17.4M8 17.5H14Q17.3 17.5 17.3 13"/>',
    pesoMeta:'<path d="M5 3H19Q21 3 21 5L20 19Q20 21 18 21H6Q4 21 4 19L3 5Q3 3 5 3Z" fill="currentColor" fill-opacity="0.28"/><path d="M7 8Q12 5 17 8M12 11 14 7M9 15.5 11.5 18 16 13.5"/>',
    fadigaPernas:'<path d="M4 2.5 6 10Q4 13 6.5 18L6 21.5H15Q15 19 11 18L12 11Q13 9 11 6L10 2.5" fill="currentColor" fill-opacity="0.28"/><path d="M20 3 16 9H21L17 15"/>',
    variacaoDelta:'<path d="M2.5 17 9 10.5 13 14.5 21 6.5V20H2.5Z" fill="currentColor" fill-opacity="0.28" stroke="none"/><path d="M2.5 17 9 10.5 13 14.5 21 6.5M14 6.5H21V13.5"/>',
    swapEx:'<path d="M6.5 5.25H17.5"/><path d="M15 3L17.5 5.25L15 7.5"/><path d="M3 10.75V13.25"/><rect x="5" y="9.5" width="2.5" height="5" rx="0.9" fill="currentColor" fill-opacity="0.30"/><path d="M7.5 12H16.5"/><rect x="16.5" y="9.5" width="2.5" height="5" rx="0.9" fill="currentColor" fill-opacity="0.30"/><path d="M21 10.75V13.25"/><path d="M17.5 18.75H6.5"/><path d="M9 16.5L6.5 18.75L9 21"/>',
    addSet:seriesActionGlyph(true),
    removeSet:seriesActionGlyph(false),
    exerciseMemo:'<path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7M7 17h5"/><path d="m10 10 8-8 4 4-8 8-5 1z" fill="currentColor" fill-opacity=".24"/>' ,
    removeEx:'<path d="M3 5.75V9.25"/><rect x="5" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M7.75 7.5H14.25"/><rect x="14.25" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M19 5.75V9.25"/><path d="M3.5 15.25H10"/><path d="M3.5 18.75H8"/><circle cx="16.75" cy="16.75" r="4.25" fill="currentColor" fill-opacity="0.32"/><path d="M14.85 16.75H18.65"/>',
    adjustTrain:'<path d="M3.5 5.5H7.5"/><rect x="7.5" y="3.25" width="3.5" height="4.5" rx="1.35" fill="currentColor" fill-opacity="0.30"/><path d="M11 5.5H20.5"/><path d="M3.5 12H13.25"/><rect x="13.25" y="9.75" width="3.5" height="4.5" rx="1.35" fill="currentColor" fill-opacity="0.30"/><path d="M16.75 12H20.5"/><path d="M3.5 18.5H6.75"/><rect x="6.75" y="16.25" width="3.5" height="4.5" rx="1.35" fill="currentColor" fill-opacity="0.30"/><path d="M10.25 18.5H20.5"/>',
    sortTrain:'<path d="M6.25 5V19"/><path d="M3.75 7.5L6.25 5L8.75 7.5"/><path d="M3.75 16.5L6.25 19L8.75 16.5"/><rect x="11.75" y="4.5" width="9" height="4.5" rx="1.5" fill="currentColor" fill-opacity="0.32"/><path d="M12.25 13H20.25"/><path d="M12.25 17.75H17.75"/>',
    addEx:'<path d="M3 5.75V9.25"/><rect x="5" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M7.75 7.5H14.25"/><rect x="14.25" y="4" width="2.75" height="7" rx="1" fill="currentColor" fill-opacity="0.30"/><path d="M19 5.75V9.25"/><path d="M3.5 15.25H10"/><path d="M3.5 18.75H8"/><circle cx="16.75" cy="16.75" r="4.25" fill="currentColor" fill-opacity="0.32"/><path d="M16.75 14.85V18.65"/><path d="M14.85 16.75H18.65"/>',
    next:'<path d="M4.25 12H13.5"/><path d="M13.5 6.25L19.75 12L13.5 17.75V6.25Z" fill="currentColor" fill-opacity="0.28"/>',
    nextBtn:'<rect x="2.25" y="5.5" width="19.5" height="13" rx="3.75" fill="currentColor" fill-opacity="0.24"/><path d="M7.75 12H16.25"/><path d="M12.75 8.5L16.25 12L12.75 15.5"/>',
    prev:'<path d="M19.75 12H10.5"/><path d="M10.5 6.25L4.25 12L10.5 17.75V6.25Z" fill="currentColor" fill-opacity="0.28"/>',
    prevBtn:'<rect x="2.25" y="5.5" width="19.5" height="13" rx="3.75" fill="currentColor" fill-opacity="0.24"/><path d="M16.25 12H7.75"/><path d="M11.25 8.5L7.75 12L11.25 15.5"/>',
    addCardio:'<path d="M9.75 15.5C7.4 13.7 3 10.6 3 7.45C3 5.25 4.7 3.75 6.7 3.75C8.05 3.75 9.15 4.45 9.75 5.45C10.35 4.45 11.45 3.75 12.8 3.75C14.8 3.75 16.5 5.25 16.5 7.45C16.5 10.6 12.1 13.7 9.75 15.5Z" fill="currentColor" fill-opacity="0.26"/><path d="M5.5 9.4H7.6L8.85 7.25L10.5 11.5L11.8 9.4H13.9"/><circle cx="17.25" cy="17.25" r="4" fill="currentColor" fill-opacity="0.32"/><path d="M17.25 15.4V19.1"/><path d="M15.4 17.25H19.1"/>',
    startTrain:'<path d="M6.75 5.65C6.75 4.7 7.78 4.12 8.6 4.6L18.95 10.95C19.72 11.42 19.72 12.58 18.95 13.05L8.6 19.4C7.78 19.88 6.75 19.3 6.75 18.35V5.65Z" fill="currentColor" fill-opacity="0.30"/>',
    pauseTrain:'<rect x="5.75" y="4.25" width="4.5" height="15.5" rx="1.6" fill="currentColor" fill-opacity="0.30"/><rect x="13.75" y="4.25" width="4.5" height="15.5" rx="1.6" fill="currentColor" fill-opacity="0.30"/>',
    variantAlert:'<path d="M5.75 13H4.75C3.78 13 3 12.22 3 11.25V4.75C3 3.78 3.78 3 4.75 3H11.25C12.22 3 13 3.78 13 4.75V5.75"/><path d="M10.25 16.5H8.25C7.28 16.5 6.5 15.72 6.5 14.75V8.25C6.5 7.28 7.28 6.5 8.25 6.5H14.75C15.72 6.5 16.5 7.28 16.5 8.25V9.5L10.25 16.5Z" fill="currentColor" fill-opacity="0.26" stroke="none"/><path d="M10.25 16.5H8.25C7.28 16.5 6.5 15.72 6.5 14.75V8.25C6.5 7.28 7.28 6.5 8.25 6.5H14.75C15.72 6.5 16.5 7.28 16.5 8.25V9.5"/><path d="M16.75 12.25L21.1 20.15C21.38 20.65 21.02 21.25 20.45 21.25H13.05C12.48 21.25 12.12 20.65 12.4 20.15L16.75 12.25Z" fill="currentColor" fill-opacity="0.30"/><path d="M16.75 15.6V17.4"/><circle cx="16.75" cy="19.35" r="0.45" fill="currentColor"/>',
    otherBlocks:'<rect x="3.25" y="3.25" width="7.25" height="7.25" rx="2" fill="currentColor" fill-opacity="0.32"/><rect x="13.5" y="3.25" width="7.25" height="7.25" rx="2" fill="currentColor" fill-opacity="0.24"/><rect x="3.25" y="13.5" width="7.25" height="7.25" rx="2" fill="currentColor" fill-opacity="0.24"/><circle cx="17.15" cy="17.15" r="3.9" fill="currentColor" fill-opacity="0.30"/><path d="M15.45 17.25L16.65 18.45L18.95 16"/>',
    freeTrain:'<path d="M12 3.25C12.45 4.85 13.4 5.8 15 6.25C13.4 6.7 12.45 7.65 12 9.25C11.55 7.65 10.6 6.7 9 6.25C10.6 5.8 11.55 4.85 12 3.25Z" fill="currentColor" fill-opacity="0.32"/><path d="M6.25 8.5L5 7.25"/><path d="M17.75 8.5L19 7.25"/><path d="M2.75 13.75V17.25"/><rect x="4.75" y="12" width="3" height="7" rx="1.1" fill="currentColor" fill-opacity="0.30"/><path d="M7.75 15.5H16.25"/><rect x="16.25" y="12" width="3" height="7" rx="1.1" fill="currentColor" fill-opacity="0.30"/><path d="M21.25 13.75V17.25"/>',
    resumeMuay:'<path d="M6.5 12V7.5C6.5 4.7 8.6 2.75 11.4 2.75C14.05 2.75 15.75 4.7 15.75 7.5C15.75 10 14.5 12 12.45 12H6.5Z" fill="currentColor" fill-opacity="0.28"/><path d="M6.5 8H5.15C3.8 8 2.75 8.95 2.75 10.1C2.75 11.25 3.8 12 5.15 12H8.2" fill="currentColor" fill-opacity="0.32"/><path d="M5.75 12H11.85L11.35 16.5C11.25 17.25 10.65 17.75 9.9 17.75H7.5C6.75 17.75 6.15 17.25 6.05 16.5L5.75 12Z" fill="currentColor" fill-opacity="0.24"/><path d="M6.25 15H11.4"/><circle cx="17.35" cy="17.35" r="3.85" fill="currentColor" fill-opacity="0.32"/><path d="M16.45 15.85L19.05 17.35L16.45 18.85V15.85Z" fill="currentColor"/>',
    allWorkouts:'<circle cx="12" cy="8.25" r="4.85" fill="currentColor" fill-opacity="0.26"/><circle cx="8.25" cy="15" r="4.85" fill="currentColor" fill-opacity="0.26"/><circle cx="15.75" cy="15" r="4.85" fill="currentColor" fill-opacity="0.26"/><circle cx="12" cy="12.75" r="1.5" fill="currentColor" stroke="none"/>',
    logWeight:'<path d="M11.25 18.5H6.5C4.57 18.5 3 16.93 3 15V6.5C3 4.57 4.57 3 6.5 3H15C16.93 3 18.5 4.57 18.5 6.5V11.25A6 6 0 0 0 11.25 18.5Z" fill="currentColor" fill-opacity="0.24" stroke="none"/><path d="M11.25 18.5H6.5C4.57 18.5 3 16.93 3 15V6.5C3 4.57 4.57 3 6.5 3H15C16.93 3 18.5 4.57 18.5 6.5V11.25"/><path d="M6.75 9.6A4.25 4.25 0 0 1 14.75 9.6L13.65 11.25H7.85L6.75 9.6Z" fill="currentColor" fill-opacity="0.32"/><path d="M10.75 10.75L12.25 8.1"/><path d="M6.75 14.75H9.25"/><circle cx="17.25" cy="17.25" r="4" fill="currentColor" fill-opacity="0.32"/><path d="M17.25 15.4V19.1"/><path d="M15.4 17.25H19.1"/>',
    treadmillEvo:'<path d="M3.75 12.25L7.5 8.5L10 10.75L14.75 4.75"/><path d="M11.75 4.75H14.75V7.75"/><path d="M3.5 18L15.75 15.1C17.15 14.78 18.5 15.82 18.5 17.25V18.1C18.5 19.3 17.5 20.25 16.3 20.25H5.25C4 20.25 3 19.3 3 18.45C3 18.2 3.2 18.06 3.5 18Z" fill="currentColor" fill-opacity="0.28"/><path d="M16.25 15.1L19.25 7.25"/><path d="M17.25 7.25H20.75"/>',
    consistencyVol:'<path d="M5.85 9.25L12 6.5L18.15 4.25"/><circle cx="5.85" cy="9.25" r="1.65" fill="currentColor" stroke="none"/><circle cx="12" cy="6.5" r="1.65" fill="currentColor" stroke="none"/><circle cx="18.15" cy="4.25" r="1.65" fill="currentColor" stroke="none"/><rect x="4" y="14.25" width="3.75" height="6" rx="1.15" fill="currentColor" fill-opacity="0.24"/><rect x="10.12" y="11.25" width="3.75" height="9" rx="1.15" fill="currentColor" fill-opacity="0.28"/><rect x="16.25" y="8.25" width="3.75" height="12" rx="1.15" fill="currentColor" fill-opacity="0.32"/><path d="M3 20.25H21"/>',
    chooseOrCreate:'<rect x="2.75" y="4.5" width="8" height="15" rx="2.25" fill="currentColor" fill-opacity="0.28"/><path d="M5.15 12.1L6.45 13.4L8.65 10.6"/><rect x="13.25" y="4.5" width="8" height="15" rx="2.25" fill="currentColor" fill-opacity="0.22"/><path d="M17.25 10.1V13.9"/><path d="M15.35 12H19.15"/>',
    biset:'<rect x="8.25" y="3.25" width="9.5" height="6.25" rx="3.1" fill="currentColor" fill-opacity="0.28"/><rect x="8.25" y="14.5" width="9.5" height="6.25" rx="3.1" fill="currentColor" fill-opacity="0.28"/><path d="M13 7.75V16.25"/><path d="M5.5 6.25H4.25V17.75H5.5"/>',
    anilhas:'<circle cx="12" cy="12" r="8.75" fill="currentColor" fill-opacity="0.28"/><circle cx="12" cy="12" r="5.5" fill="none"/><circle cx="12" cy="12" r="2" fill="none"/><path d="M12 3.25V6.5"/><path d="M12 17.5V20.75"/><path d="M3.25 12H6.5"/><path d="M17.5 12H20.75"/>',
    pinNota:'<path d="M14.25 3.75L20.25 9.75L18.5 11.5L16.75 10.9L13.1 14.55L13.7 16.3L11.95 18.05L5.95 12.05L7.7 10.3L9.45 10.9L13.1 7.25L12.5 5.5L14.25 3.75Z" fill="currentColor" fill-opacity="0.28"/><path d="M8.95 15.05L3.75 20.25"/>',
    graficoEx:'<path d="M4.5 18.75V14.5L9.25 11.25L13.5 13.25L19.25 7V18.75H4.5Z" fill="currentColor" fill-opacity="0.26" stroke="none"/><path d="M4.25 4.75V18.75H19.75"/><path d="M5.25 14.25L9.25 11.25L13.5 13.25L19.25 7"/><circle cx="9.25" cy="11.25" r="1.25" fill="currentColor" fill-opacity="0.32"/><circle cx="13.5" cy="13.25" r="1.25" fill="currentColor" fill-opacity="0.32"/><circle cx="19.25" cy="7" r="1.5" fill="currentColor" fill-opacity="0.32"/>',
    progressoCarga:'<path d="M4 18.5H20"/><path d="M5 14.5L9.5 10.5L13 13L19 6.5"/><path d="M15 6.5H19V10.5"/>',
    duvidaExec:'<path d="M8 3.25H16L20.75 8V16L16 20.75H8L3.25 16V8L8 3.25Z" fill="currentColor" fill-opacity="0.26"/><path d="M9.45 9.25C9.7 7.85 10.75 7 12.1 7C13.6 7 14.7 7.95 14.7 9.25C14.7 10.35 13.95 11 12.95 11.55C12.25 11.95 12 12.35 12 13.35"/><path d="M12 16.75H12.01"/>',
    link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    arrowDown:'<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>',
    arrowUpRight:'<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
    playCircle:'<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
    cloud:'<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" fill="currentColor" fill-opacity="0.22"/>',
    replay:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    shareNodes:'<circle cx="18" cy="5" r="3" fill="currentColor" fill-opacity="0.28"/><circle cx="6" cy="12" r="3" fill="currentColor" fill-opacity="0.28"/><circle cx="18" cy="19" r="3" fill="currentColor" fill-opacity="0.28"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>'
  });
  const fi=(name,cls='')=>`<svg class="fi${cls?' '+cls:''}" viewBox="0 0 ${name==='addSet'||name==='removeSet'?32:24} 24" aria-hidden="true" focusable="false">${FI_PATHS[name]||''}</svg>`;
  window.forjaLoadIcon=()=>fi('carga','fi-sm');
  const fiBadge=(name,tone='')=>`<span class="fi-badge${tone?' is-'+tone:''}" aria-hidden="true">${fi(name)}</span>`;
  // FORJA LAB Athletic Emblems — pure inline SVG, transparent, theme-adaptive via CSS custom properties.
  const EMBLEM_PATHS = Object.freeze({
    esteira:'<path fill="var(--emblem-ink,#F3EDE3)" d="M14 70 81 53Q89 51 90 59L89 64 18 81Q9 83 9 77Z M67 73 82 69 87 80H63Z"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" d="M79 56 68 23M71 30H48L40 36"/><path fill="var(--emblem-ink,#F3EDE3)" d="M57 15H78L83 25H62Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M19 42H55L49 48H13ZM8 54H43L37 60H3ZM27 31H38L33 36H22Z"/><path fill="var(--emblem-hi,#F2797D)" d="M16 54H37L31 56H15Z"/>',
    escada:'<path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" d="M20 61 28 33 50 15H69L81 58"/><path fill="var(--emblem-ink,#F3EDE3)" d="M57 11H78L82 23H62Z M12 77H31V64H46V51H61V38H75L89 79Q90 85 84 85H12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M13 69H28V75H10ZM29 56H43V62H26ZM44 43H58V49H41ZM59 30H73V36H56Z"/><path fill="var(--emblem-hi,#F2797D)" d="M59 30H73V32H58Z"/><circle cx="74" cy="73" r="4" fill="var(--emblem-cut,#181717)"/>',
    bicicleta:'<path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" d="M15 82H86M26 80 37 50 65 44 74 79M36 50 29 31M63 48 70 22H57M70 22 79 14"/><path fill="var(--emblem-ink,#F3EDE3)" d="M15 24H42L38 32H19Q13 32 15 24"/><circle cx="65" cy="60" r="23" fill="var(--emblem-cut,#181717)"/><circle cx="65" cy="60" r="20" fill="var(--emblem-accent,#C92A2F)"/><circle cx="65" cy="60" r="12" fill="var(--emblem-cut,#181717)"/><path fill="var(--emblem-hi,#F2797D)" d="M49 60A16 16 0 0 1 76 48Q54 42 49 60"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" d="M65 60 50 68H41"/><circle cx="65" cy="60" r="5" fill="var(--emblem-ink,#F3EDE3)"/>',
    ringueSaco:'<defs><radialGradient id="forja-emblem-glow"><stop stop-color="var(--emblem-accent,#C92A2F)" stop-opacity=".75"/><stop offset="1" stop-color="var(--emblem-accent,#C92A2F)" stop-opacity="0"/></radialGradient></defs><circle cx="61" cy="53" r="38" fill="url(#forja-emblem-glow)"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" d="M17 82V17H71M8 83H42M17 38 37 45M17 54 37 61M17 70 37 77"/><path fill="var(--emblem-ink,#F3EDE3)" d="M10 26H24V65H10Z"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round" d="M61 17 50 33M61 17 72 33"/><path fill="var(--emblem-ink,#F3EDE3)" d="M45 38Q45 31 53 31H69Q77 31 77 38V74Q77 81 69 81H53Q45 81 45 74Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M45 40H77V49H45ZM45 68H77V74H45Z"/><path fill="var(--emblem-hi,#F2797D)" d="M81 32 89 23 91 30ZM81 41 95 38 91 44Z"/>',
    muayCasa:'<path fill="var(--emblem-accent,#C92A2F)" d="M7 43 50 9 93 43 88 49 50 20 12 49Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M17 73H83L93 86H7Z"/><path fill="var(--emblem-hi,#F2797D)" d="M19 77H81L83 80H17Z"/><g transform="translate(3 9) scale(.94)"><g transform="translate(38 51) rotate(-28) scale(.97)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><g transform="translate(63 50) rotate(28) scale(.97)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g></g><circle cx="50" cy="73" r="15" fill="var(--emblem-cut,#181717)"/><circle cx="50" cy="73" r="12" fill="var(--emblem-ink,#F3EDE3)"/><circle cx="50" cy="73" r="8" fill="var(--emblem-cut,#181717)"/><path fill="none" stroke="var(--emblem-hi,#F2797D)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" d="M50 68V74L55 76"/>',
    chutesExaustao:'<path fill="var(--emblem-accent,#C92A2F)" d="M48 73Q81 64 86 31 94 70 48 73M58 81Q90 71 93 52 94 80 58 81M9 42Q11 27 28 13L10 21Z"/><path fill="var(--emblem-hi,#F2797D)" d="M58 69Q78 60 83 45 80 62 58 69"/><circle cx="27" cy="26" r="8" fill="var(--emblem-ink,#F3EDE3)"/><path fill="var(--emblem-ink,#F3EDE3)" d="M27 36 38 33 51 49 65 35 84 19 94 18 91 25 70 41 52 60 45 64 37 85 20 85 24 79 30 78 37 56 23 43 11 62 6 58 18 35Z"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" d="M33 40 48 35 42 24"/><circle cx="42" cy="24" r="5" fill="var(--emblem-ink,#F3EDE3)"/><path fill="var(--emblem-accent,#C92A2F)" d="M56 48 78 41 73 50 54 55ZM54 59 70 57 64 63Z"/>',
    comboSocos:'<g transform="translate(48 61) rotate(76) scale(1.14)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><path fill="var(--emblem-accent,#C92A2F)" d="M11 26H34L29 17 50 29 29 41 34 32H7ZM49 19H66L62 11 83 22 62 34 66 25H45Z"/><path fill="var(--emblem-hi,#F2797D)" d="M51 19H66L64 21H49Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M18 86H47L41 91H12Z"/>',
    guardaCruzada:'<path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="14" stroke-linejoin="round" stroke-linecap="round" d="M72 84 36 57M28 84 65 55"/><path fill="none" stroke="var(--emblem-cut,#181717)" stroke-width="20" stroke-linejoin="round" stroke-linecap="round" d="M28 84 65 55"/><path fill="none" stroke="var(--emblem-ink,#F3EDE3)" stroke-width="13" stroke-linejoin="round" stroke-linecap="round" d="M28 84 65 55"/><g transform="translate(30 48) rotate(-16)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><g transform="translate(70 48) rotate(16) scale(-1 1)"><path fill="var(--emblem-cut,#181717)" d="M-14 11Q-21 7-21-2V-13Q-21-26-8-27H2Q15-27 15-14V-6Q23-7 22 2Q21 10 13 15V25H-14Z"/><path fill="var(--emblem-ink,#F3EDE3)" d="M-12 10Q-19 5-19-3V-14Q-19-25-8-25H2Q13-25 13-14V-6Q6-5 5 3Q7-3 14-3Q22-3 19 5L12 12H-12ZM-12 15H12V24H-12Z"/><path fill="var(--emblem-accent,#C92A2F)" d="M-12 15H12V21H-12Z"/><path fill="var(--emblem-cut,#181717)" d="M-14-8Q-15-21-4-20Q-11-17-14-8"/></g><g transform="translate(50 22) scale(0.93)"><path fill="var(--emblem-accent,#C92A2F)" d="M0-17 4-5 15-10 8 0 17 5 5 6 1 17-3 6-15 10-8 0-17-6-5-6Z"/><path fill="var(--emblem-hi,#F2797D)" d="M0-11 2-2 10 1 2 3-1 11-3 2-10-1-2-3Z"/></g>',
    progressaoCarga:'<g transform="translate(0 18) scale(1 .90)"><path fill="var(--emblem-ink,#F3EDE3)" d="M7 46H93V54H7ZM13 32H23V68H13ZM26 24H37V76H26ZM63 24H74V76H63ZM77 32H87V68H77Z"/></g><path fill="var(--emblem-accent,#C92A2F)" d="M11 38 38 17 53 26 72 11 63 8 88 5 82 30 77 18 54 36 39 27Z"/><path fill="var(--emblem-hi,#F2797D)" d="M12 38 38 17 53 26 38 21Z"/>',
    inicioCardio:'<path fill="var(--emblem-ink,#F3EDE3)" d="M11 46 20 22 33 29 41 20 64 44 83 50Q92 52 91 61H61L44 54 20 53Z M9 50 17 58 43 59 60 66H91Q90 72 82 72H58L42 66H18L6 58Z"/><path fill="none" stroke="var(--emblem-cut,#181717)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" d="M44 27 37 35M52 35 46 42M60 43 55 49"/><path fill="var(--emblem-accent,#C92A2F)" d="M6 82Q26 66 53 78T95 76Q82 93 50 84T6 82"/><path fill="var(--emblem-hi,#F2797D)" d="M22 78Q37 72 55 80L37 77Z"/>',
    tendenciaNutri:'<path fill="var(--emblem-ink,#F3EDE3)" d="M9 48H90Q87 72 64 78V84H34V78Q12 71 9 48ZM13 44Q10 32 19 28 17 16 30 17 39 9 45 22 55 24 49 36L43 44Z"/><path fill="none" stroke="var(--emblem-cut,#181717)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" d="M24 28 35 44M34 38 39 29"/><path fill="var(--emblem-accent,#C92A2F)" d="M54 30H62V44H54ZM66 21H74V44H66ZM78 11H86V44H78Z"/><path fill="var(--emblem-hi,#F2797D)" d="M78 11H86V15H78Z"/><path fill="var(--emblem-cut,#181717)" d="M17 54H83Q82 58 80 60H20Z"/>',
    treinoLivre:'<g transform="translate(0 0) rotate(-40 50 50)"><path fill="var(--emblem-ink,#F3EDE3)" d="M7 46H93V54H7ZM13 32H23V68H13ZM26 24H37V76H26ZM63 24H74V76H63ZM77 32H87V68H77Z"/></g><g transform="translate(24 22) scale(0.95)"><path fill="var(--emblem-accent,#C92A2F)" d="M0-17 4-5 15-10 8 0 17 5 5 6 1 17-3 6-15 10-8 0-17-6-5-6Z"/><path fill="var(--emblem-hi,#F2797D)" d="M0-11 2-2 10 1 2 3-1 11-3 2-10-1-2-3Z"/></g><g transform="translate(79 78) scale(0.64)"><path fill="var(--emblem-accent,#C92A2F)" d="M0-17 4-5 15-10 8 0 17 5 5 6 1 17-3 6-15 10-8 0-17-6-5-6Z"/><path fill="var(--emblem-hi,#F2797D)" d="M0-11 2-2 10 1 2 3-1 11-3 2-10-1-2-3Z"/></g>'
  });
  const emblem=(name,size=36,cls='')=>EMBLEM_PATHS[name]?`<svg class="forja-emblem${cls?' '+cls:''}" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" focusable="false">${EMBLEM_PATHS[name]}</svg>`:'';
  const cardioEmblemKey=type=>type==='esteira'?'esteira':type==='escada'?'escada':type==='bicicleta'?'bicicleta':'';
  window.ForjaEmblems=Object.freeze({paths:EMBLEM_PATHS,svg:emblem});
  const CSESSION = window.ForjaCatalogSession;
  const EVO = window.ForjaEvolutionDashboard;
  const NCAT = window.ForjaNutritionCatalog;
  const KEY = 'forja.academia.v1';
  const DRAFT_KEY = 'forja.academia.draft.v1';
  const SAFETY_BACKUP_KEY = 'forja.academia.safety-backup.v1';
  const UNREADABLE_COPY_KEY = 'forja.academia.unreadable-copy.v1';
  let loadFailure = null;
  let unreadableOriginal = null;
  // Store a single pre-upgrade, validated snapshot on this device. Never remove
  // the only available local copy when validation or migration fails.
  function preserveValidatedSnapshot(raw) {
    if (!raw) return;
    try {
      if (!localStorage.getItem(SAFETY_BACKUP_KEY))
        localStorage.setItem(SAFETY_BACKUP_KEY, raw);
    } catch (err) {
      console.warn('Não foi possível criar cópia local de segurança; exporte um backup JSON.', err);
    }
  }

  const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const fmt = E.formatWeight;
  const today = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  };
  const dateBR = date => {
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return 'Sem data';
    const [y,m,d] = date.split('-'); return `${d}/${m}/${y}`;
  };
  const dayGap = (from, to) => {
    const parse = str => { const [y,m,d] = str.split('-').map(Number); return Date.UTC(y,m-1,d); };
    return Math.round((parse(to) - parse(from))/86400000);
  };
  const copy = obj => JSON.parse(JSON.stringify(obj));
  function initial() {
    const nutrition=NUTRITION.archive();
    // No personal energy target is assigned to a fresh installation.
    nutrition.settings.targets=[];
    return {
      version: 1,
      referenceDefaultsVersion: 1,
      abdomenDefaultsVersion: 1,
      plankDefaultsVersion: 1,
      upperBalanceDefaultsVersion: 1,
      // A new installation has no measured weight, reference weight or deadline.
      settings: { startWeight: null, targetWeight: null, goalDate: null, fatigue: 'normal', kneePain: '' },
      weights: [],
      sessions: [], exercises: copy(DATA.exercises), muay: M.archive(), bodyMeasurements:[],bioimpedance:[],activitySteps:[],healthMonthly:[],healthWeightReports:[],healthReadings:[],reminderPrefs:{enabled:true,items:{}},dailyRoutine:ROUTINE.defaults(),recoveryHistory:[], nutrition,
    };
  }
  function load() {
    let raw = null;
    try {
      raw = localStorage.getItem(KEY); if (!raw) return initial();
      const parsed = JSON.parse(raw);
      if (!validState(parsed)) throw new Error('Backup incompatível');
      const upgradedMuay = M.ensureArchive(parsed);
      const upgradedNutrition = NUTRITION.ensureArchive(parsed);
      if (!M.validArchive(parsed.muay)) throw new Error('Dados Muay Thai incompatíveis');
      const upgradedRecovery = !Array.isArray(parsed.recoveryHistory);
      if(upgradedRecovery)parsed.recoveryHistory=[];
      if(parsed.settings.recoveryCheckin && !parsed.recoveryHistory.some(r=>r.day===parsed.settings.recoveryCheckin.day)){
        const revised=PERF?.upsertRecovery(parsed.recoveryHistory,parsed.settings.recoveryCheckin);
        if(revised)parsed.recoveryHistory=revised;
      }
      const upgradedReferences = migrateReferences(parsed);
      const upgradedAbdomen = DATA.ensureAbdomen(parsed);
      const upgradedPlank = DATA.ensurePlank(parsed);
      const upgradedUpperBalance = DATA.ensureUpperBalance(parsed);
      if (upgradedMuay || upgradedNutrition || upgradedReferences || upgradedAbdomen || upgradedPlank || upgradedUpperBalance || upgradedRecovery) {
        preserveValidatedSnapshot(raw);
        const upgradedRaw = JSON.stringify(parsed);
        try { localStorage.setItem(KEY, upgradedRaw); durable?.commit?.(KEY, upgradedRaw); }
        catch (err) { console.warn('Não foi possível persistir as referências iniciais.', err); }
      }
      return parsed;
    } catch (err) {
      console.warn('Não foi possível ler os registros', err);
      loadFailure = err;
      unreadableOriginal = raw;
      if (raw) {
        try {
          if (!localStorage.getItem(UNREADABLE_COPY_KEY))
            localStorage.setItem(UNREADABLE_COPY_KEY, raw);
        } catch (_) { /* the primary original stays untouched */ }
      }
      // This in-memory template is NEVER allowed to overwrite a nonreadable
      // existing archive. Display the protected recovery screen instead.
      return initial();
    }
  }
  function validExercise(x){
    return x&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.length<120&&
      ['A','B','C','D','FREE'].includes(x.group)&&Number(x.sets)>=1&&Number(x.sets)<=12&&
      Number(x.low)>=(SETS.isTimed(x)?5:1)&&Number(x.high)>=Number(x.low)&&
      Number(x.high)<=(SETS.isTimed(x)?300:50)&&Number(x.step)>0;
  }
  function validState(value) {
    return Boolean(value && (value.version === 1 || value.version === 2) && value.settings &&
      Number.isFinite(Number(value.settings.startWeight)) &&
      Number.isFinite(Number(value.settings.targetWeight)) &&
      (value.settings.goalDate===null||/^\d{4}-\d{2}-\d{2}$/.test(value.settings.goalDate || '')) &&
      Array.isArray(value.weights) && value.weights.length <= 10000 &&
      value.weights.every(x => /^\d{4}-\d{2}-\d{2}$/.test(x.date || '') && Number(x.weight)>0 && Number(x.weight)<500) &&
      BODY.validRecords(value.bodyMeasurements) && BODY.validBioRecords(value.bioimpedance) && ACT.validSteps(value.activitySteps) && HEALTH.validMonthlyList(value.healthMonthly) && HEALTH.validWeightReports(value.healthWeightReports) && HEALTH.validMetrics(value.healthReadings) && HEALTH.validConnectedWeights(value.weights) && REM.validPrefs(value.reminderPrefs) && ROUTINE.valid(value.dailyRoutine) && NUTRITION.validArchive(value.nutrition) &&
      (value.recoveryHistory===undefined || (Array.isArray(value.recoveryHistory)&&value.recoveryHistory.length<=1095&&value.recoveryHistory.every(r=>r&&typeof r.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.day)&&['boa','normal','baixa'].includes(r.energy)&&['normal','moderada','alta'].includes(r.fatigue)))) &&
      Array.isArray(value.sessions) && value.sessions.length <= 30000 &&
      value.sessions.every(s => typeof s.timestamp === 'string' && typeof s.planId === 'string' && Array.isArray(s.entries)) &&
      Array.isArray(value.exercises) && value.exercises.length <= 200 &&
      value.exercises.every(validExercise) &&
      (!Object.hasOwn(value,'customTemplates')||window.ForjaTemplates?.valid(value.customTemplates,value.exercises)) &&
      (!Object.hasOwn(value,'templateTombstones')||window.ForjaTemplates?.validTombstones(value.templateTombstones)) &&
      (!Object.hasOwn(value,'templateConflicts')||(Array.isArray(value.templateConflicts)&&value.templateConflicts.length<=50&&value.templateConflicts.every(c=>c&&typeof c.id==='string'&&c.cloudVersion&&typeof c.cloudVersion==='object'))) &&
      (!Object.hasOwn(value,'activeTemplateId')||value.activeTemplateId===null||(typeof value.activeTemplateId==='string'&&Array.isArray(value.customTemplates)&&value.customTemplates.some(t=>t?.id===value.activeTemplateId))) &&
      (!Object.hasOwn(value,'weeklyAdjustments')||window.ForjaWeeklyPlanner?.validChanges(value.weeklyAdjustments)) &&
      (!Object.hasOwn(value,'weeklyAvailability')||window.ForjaWeeklyPlanner?.validAvailability(value.weeklyAvailability)) &&
      (!Object.hasOwn(value, 'planLibrary') || Boolean(window.ForjaPlanStore?.normalize(value.planLibrary, value.exercises))));
  }
  // Atualiza somente exercícios que ainda conservam a configuração original.
  // Histórico real, exercícios personalizados e rascunhos em andamento são preservados.
  function migrateReferences(value) {
    if (value.referenceDefaultsVersion >= 1) return false;
    const previous = {
      'supino-inclinado': {name:'Supino inclinado', sets:3, unit:'kg'},
      'voador': {name:'Voador (peck deck)', sets:3, unit:'kg'},
      'triceps-testa': {name:'Tríceps testa', sets:3, unit:'kg'},
    };
    for (const [id, old] of Object.entries(previous)) {
      const current = value.exercises.find(ex => ex.id === id);
      const template = DATA.exercises.find(ex => ex.id === id);
      if (!current || !template) continue;
      const unchanged = current.name === old.name &&
        Number(current.sets) === old.sets && current.unit === old.unit;
      if (!unchanged) continue;
      current.name = template.name;
      current.sets = template.sets;
      current.unit = template.unit;
      // Existing archived reference loads remain local; never seed personal loads.
    }
    value.referenceDefaultsVersion = 1;
    return true;
  }
  // Shared draft shape validation for local recovery and portable backup.
  function decodeDraft(record,exercises) {
    const draft = record?.draft;
    F.ensureDraft(draft);
    const staged=FREE.isHistoryEdit(draft)?draft.editExercises:[];
    if(!Array.isArray(staged)||staged.length>30||staged.some(ex=>!validExercise(ex)||ex.active!==false)||
        new Set(staged.map(ex=>ex.id)).size!==staged.length||
        (FREE.isHistoryEdit(draft)&&typeof draft.editOriginal!=='string'))
      throw new Error('Edição inválida');
    if ((record.version !== 1 && record.version !== 2) || !draft || !(DATA.rotation.includes(draft.planId) || FREE.isFree(draft)) ||
        !draft.entries || typeof draft.entries !== 'object' || Array.isArray(draft.entries) ||
        !Object.entries(draft.entries).every(([key, en]) => en && en.id === key &&
          [...exercises,...staged].some(ex => ex.id === key) && (Object.hasOwn(en, 'sideSeries')
            ? Boolean(window.ForjaUnilateralEntry?.inspect(en, 'draft').ok)
            : (Array.isArray(en.sets) && en.sets.length > 0 && en.sets.length <= 12 && en.sets.every(set => set && typeof set === 'object')))))
      throw new Error('Rascunho inválido');
    return {version:record.version,draft,savedAt:record.savedAt};
  }
  function loadDraft(exercises) {
    try {
      const raw=localStorage.getItem(DRAFT_KEY);
      return raw?decodeDraft(JSON.parse(raw),exercises):null;
    }catch(err){
      console.warn('Rascunho não pôde ser recuperado; o histórico salvo foi preservado.',err);
      return null;
    }
  }
  // Validate an isolated record before writing either storage key.
  function portableDraft(record,archive){
    if(!record||typeof record!=='object'||Array.isArray(record)||(record.version!==1&&record.version!==2)||
       typeof record.savedAt!=='string'||record.savedAt.length>40||!Number.isFinite(Date.parse(record.savedAt))||
       JSON.stringify(record).length>524288)throw Error('Rascunho de backup incompatível.');
    const decoded=decodeDraft(copy(record),archive.exercises),d=decoded.draft;
    if(Object.keys(d.entries).length>30||d.plannedIds.length>200||d.addedIds.length>30||d.skipped.length>200||
       (d.day!==undefined&&!FREE.validDay(d.day))||
       (d.notes!==undefined&&(typeof d.notes!=='string'||d.notes.length>10000)))
      throw Error('Rascunho de backup incompatível.');
    const known=new Set([...archive.exercises,...(FREE.isHistoryEdit(d)?d.editExercises:[])].map(e=>e.id));
    if([...d.plannedIds,...d.addedIds].some(id=>typeof id!=='string'||!known.has(id))||
       d.skipped.some(row=>!row||!known.has(row.id)))
      throw Error('Rascunho referencia exercícios ausentes.');
    if(FREE.isHistoryEdit(d)){
      const original=archive.sessions.find(s=>s.id===d.editingId);
      if(!original||JSON.stringify(original)!==d.editOriginal)
        throw Error('Rascunho de edição sem registro original correspondente.');
    }
    return decoded;
  }
  // No multi-key transaction in localStorage. Save history first, never replace
  // an existing draft, and report a failed second write for safe retry.
  function restorePortableDraft(record){
    if(!record)return '';
    let raw;
    try{raw=localStorage.getItem(DRAFT_KEY);}
    catch(_){return ' Histórico salvo, mas o rascunho não foi gravado. Guarde o backup e tente importar novamente.';}
    if(ui.draft||raw!==null)
      return ' Rascunho deste aparelho mantido. Guarde o backup para recuperar o outro, se necessário.';
    let checked;
    try{checked=portableDraft(record,state);}
    catch(_){return ' Rascunho não restaurado por conflito com os registros locais. Guarde o backup.';}
    try{const checkedRaw=JSON.stringify(checked);localStorage.setItem(DRAFT_KEY,checkedRaw);durable?.commit?.(DRAFT_KEY,checkedRaw);}
    catch(_){return ' Histórico salvo, mas o rascunho não foi gravado. Guarde o backup e tente importar novamente.';}
    resetRestTimer();
    ui.draft=checked.draft;ui.draftSavedAt=checked.savedAt;ui.draftSaveOk=true;ui.recovered=true;
    ui.plan=DATA.rotation.includes(ui.draft.planId)?ui.draft.planId:'A';
    ui.focusedMode=false;ui.focusedExercise=null;ui.focusedSetByExercise={};ui.exerciseNotesOpen={};ui.inlineSwapOpen={};ui.setFeedbackByEx={};ui.exHistoryOpen={};ui.plateCalcOpen={};ui.pinEditOpen={};ui.anatomyOpen={};
    ui.fullWorkoutExpanded=false;ui.fullExerciseOpen={};ui.workoutFoldOpen={};
    ui.freeAll=FREE.isHistoryEdit(ui.draft);
    ui.cardioOpen=FREE.isEditor(ui.draft)&&(Boolean(ui.draft.cardio?.length)||FREE.isHistoryEdit(ui.draft));
    return ' Rascunho de musculação restaurado. Continue pela tela inicial.';
  }
  let toastTimeout;
  // U1 preflight runs before migrations, draft recovery or event writers.
  // This shell still writes v1 only; never open v2 data in legacy mode.
  const bootAPI=window.ForjaUnilateralBootstrap;
  const uniStorageAPI=window.ForjaUnilateralStorage;
  const uniUIAPI=window.ForjaUnilateralWorkoutUI;
  let uniLease=null, uniStorage=null, uniWorkoutUI=null;
  // Only an acquired lock permits a v2 writer. Legacy preflight still
  // protects v1 on hosts without Web Locks.
  let leaseRes=navigator.locks && bootAPI?.acquireExclusive
    ? await bootAPI.acquireExclusive(navigator.locks) : {ok:true,lease:null};
  // A previous WebView may still be releasing the lock after an update.
  for(const delay of [200,500,1000,1500]){
    if(leaseRes?.error!=='exclusive_busy')break;
    await new Promise(resolve=>setTimeout(resolve,delay));
    leaseRes=await bootAPI.acquireExclusive(navigator.locks);
  }
  if(!leaseRes?.ok){
    const raw=localStorage.getItem(KEY)||localStorage.getItem(DRAFT_KEY)?{state:localStorage.getItem(KEY),draft:localStorage.getItem(DRAFT_KEY),journal:localStorage.getItem(bootAPI?.JOURNAL||'forja.academia.unilateral-transaction.v1')}:null;
    const recovery=raw?bootAPI?.recoveryEnvelope(raw):null;
    const busy=leaseRes?.error==='exclusive_busy';
    const main=document.getElementById('screen');
    main.innerHTML='<section class="card" role="alert" aria-label="Proteção de histórico"><h1>'+(busy?'Outra janela do FORJA está ativa.':'Seus dados precisam ser recuperados.')+'</h1><p>'+(busy?'Feche a outra aba ou janela antes de editar para evitar conflitos de gravação.':'Não foi possível obter a trava exclusiva de gravação.')+'</p>'+
      (busy?'<button type="button" class="secondary full" data-action="retry-writer">Tentar novamente</button>':'')+
      (recovery?'<button type="button" class="primary full" data-action="recovery-export-raw" style="min-height:44px">Salvar cópia de recuperação</button>':'')+'</section>';
    document.getElementById('nav')?.setAttribute('inert','');
    document.querySelector('.top-settings')?.setAttribute('disabled','');
    main.querySelector('[data-action="retry-writer"]')?.addEventListener('click',()=>location.reload());
    main.querySelector('[data-action="recovery-export-raw"]')?.addEventListener('click',()=>download('forja-recuperacao-'+today()+'.json',JSON.stringify(recovery,null,2),'application/json;charset=utf-8','Cópia de recuperação salva e conferida. Guarde em local seguro.'));
    return;
  }
  uniLease=leaseRes.lease;
  const durable=window.ForjaDurable;
  if(durable?.reconcile)await durable.reconcile(localStorage);
  const planStoreAPI=window.ForjaPlanStore;
  const uniSetsAPI=window.ForjaUnilateralSets;
  if(uniStorageAPI && uniLease?.owns()){
    uniStorage=uniStorageAPI.create({
      storage:{get:k=>localStorage.getItem(k),set:(k,v)=>{localStorage.setItem(k,v);durable?.commit?.(k,v);},remove:k=>{localStorage.removeItem(k);durable?.commit?.(k,null);}},
      ownsExclusive:()=>Boolean(uniLease?.owns()),
      validateState:s=>validState(s),
      validateDraft:(d,s)=>{try{decodeDraft(d,s.exercises);return true;}catch(_){return false;}},
      validateSession:(s)=>Boolean(s&&typeof s.timestamp==='string'&&typeof s.planId==='string'&&Array.isArray(s.entries)),
      mergeOther:(cur,inc)=>mergeImportedHistory(cur,inc)
    });
  }
  if(uniUIAPI&&uniStorage){
    uniWorkoutUI=uniUIAPI.create({
      gateway:uniStorage.gateway,
      sideIcon:k=>ladoIcon(k==='both'?'ambos':k==='left'?'esquerdo':'direito'),
      badge:seriesBadge,icon:fi,liveIcon:setLiveIcon,
      onChange:(id,next)=>{if(ui.draft?.entries?.[id]){
        const prior=ui.draft.entries[id].sideSeries;
        ui.draft.entries[id]=next;
        ui.draftSavedAt=new Date().toISOString();
        ui.draftSaveOk=true;
        const complete=row=>row?.left.status==='performed'&&row.right.status==='performed';
        if(next.sideSeries.some(row=>complete(row)&&!complete(prior.find(old=>old.slotId===row.slotId)))){
          ui.focusedExercise=id;
          if(maybeStartAutoRest(id))mountRestTimer();
        }
      }},
      guardConfirm:(entry,slotId,sideKeys)=>{
        const ex=editExerciseFor(entry.id);
        const rows=Array.isArray(entry.sideSeries)?entry.sideSeries:[];
        const slotIdx=rows.findIndex(r=>r.slotId===slotId);
        const slot=slotIdx>=0?rows[slotIdx]:null;
        if(!ex||!slot)return true;
        const priorLoads=[];
        for(let k=0;k<slotIdx;k++){
          const prev=rows[k];
          for(const s of [prev?.left,prev?.right]){
            if(s&&s.status==='performed'&&!s.warmup&&Number(s.load)>0)priorLoads.push(Number(s.load));
          }
        }
        for(const sideKey of sideKeys){
          const sideVal=slot[sideKey];
          if(!sideVal)continue;
          const details=SETS.checkSetAnomalyDetails(sideVal,ex,{
            sessions:state.sessions,
            excludeSessionId:ui.draft?.editingId||null,
            mode:'unilateral',
            unit:slot.context?.unit||ex?.unit,
            variantKey:slot.context?.variantKey||null,
            priorSessionLoads:priorLoads,
          });
          if(details&&!confirmAnomalyIfNeeded(entry.id,slotId+':'+sideKey,details))return false;
        }
        return true;
      },
      onReview:()=>render()
    });
  }
  // When exclusive Web Lock + uniStorage are active, route v2/journal through uniStorage
  // recovery & snapshot; otherwise keep legacy preflight closed to v2/journal.
  let v2BootSnap=null;
  if(uniStorage){
    let snap=uniStorage.snapshot();
    if(!snap.ok && snap.error==='state_required'){
      let boot;
      try{boot=bootAPI?.inspectLegacy({storage:localStorage,initial,validState,decodeDraft});}catch(_){}
      if(!boot?.ok){
        const recovery=bootAPI?.recoveryEnvelope(boot?.raw);
        const main=document.getElementById('screen');
        main.innerHTML='<section class="card" role="alert" aria-label="Proteção de histórico"><h1>Seus dados precisam ser recuperados.</h1><p>Não foi possível validar o rascunho local.</p>'+
          (recovery?'<button type="button" class="primary full" data-action="recovery-export-raw" style="min-height:44px">Salvar cópia de recuperação</button>':'')+'</section>';
        document.getElementById('nav')?.setAttribute('inert','');
        document.querySelector('.top-settings')?.setAttribute('disabled','');
        main.querySelector('[data-action="recovery-export-raw"]')?.addEventListener('click',()=>download('forja-recuperacao-'+today()+'.json',JSON.stringify(recovery,null,2),'application/json;charset=utf-8'));
        return;
      }
    }else if(snap.ok){
      v2BootSnap=snap;
    }else if(snap.error==='recovery_required'){
      const rec=uniStorage.inspectRecovery();
      const raw={state:localStorage.getItem(KEY),draft:localStorage.getItem(DRAFT_KEY),journal:localStorage.getItem(bootAPI?.JOURNAL||'forja.academia.unilateral-transaction.v1')};
      const recovery=bootAPI?.recoveryEnvelope(raw);
      const main=document.getElementById('screen');
      main.innerHTML='<section class="card" role="alert" aria-label="Recuperação transacional"><h1>Há uma gravação pendente.</h1><p>Uma gravação anterior foi interrompida antes de finalizar. Seus registros continuam protegidos.</p>'+
        (recovery?'<button type="button" class="secondary full mb-8" data-action="recovery-export-raw" style="min-height:44px">Salvar cópia de recuperação</button>':'')+
        (rec.ok&&rec.phase!=='conflict'?'<button type="button" class="primary full mb-8" data-action="journal-complete" style="min-height:44px">Concluir gravação pendente</button>':'')+
        (rec.ok&&rec.phase==='before'?'<button type="button" class="secondary full" data-action="journal-cancel" style="min-height:44px">Cancelar transação não iniciada</button>':'')+
        '</section>';
      document.getElementById('nav')?.setAttribute('inert','');
      document.querySelector('.top-settings')?.setAttribute('disabled','');
      main.querySelector('[data-action="recovery-export-raw"]')?.addEventListener('click',()=>download('forja-recuperacao-'+today()+'.json',JSON.stringify(recovery,null,2),'application/json;charset=utf-8'));
      async function confirmRecovery(retry=false){
        const actions=main.querySelectorAll('[data-action^="journal-"]');
        actions.forEach(button=>button.disabled=true);
        try{
          const result=await (retry?durable?.retryFailed?.():durable?.whenCommitted?.());
          if(result?.ok){window.location.reload();return;}
        }catch(_){}
        let warning=main.querySelector('[data-durable-warning]');
        if(!warning){
          warning=document.createElement('section');
          warning.dataset.durableWarning='';
          warning.setAttribute('role','alert');
          warning.innerHTML='<p>Gravação local ainda não confirmada. Mantenha esta tela aberta.</p><button type="button" class="primary full">Tentar novamente</button>';
          warning.querySelector('button').onclick=()=>confirmRecovery(true);
          main.append(warning);
        }
      }
      main.querySelector('[data-action="journal-complete"]')?.addEventListener('click',async ()=>{if(confirm('Concluir a gravação interrompida usando a transação salva?')&&uniStorage.recover(rec.receipt,'complete',true).ok){await confirmRecovery();}});
      main.querySelector('[data-action="journal-cancel"]')?.addEventListener('click',async ()=>{if(confirm('Cancelar a transação que ainda não alterou o histórico?')&&uniStorage.recover(rec.receipt,'cancel',true).ok){await confirmRecovery();}});
      return;
    }else{
      const raw={state:localStorage.getItem(KEY),draft:localStorage.getItem(DRAFT_KEY),journal:localStorage.getItem(bootAPI?.JOURNAL||'forja.academia.unilateral-transaction.v1')};
      const recovery=bootAPI?.recoveryEnvelope(raw);
      const main=document.getElementById('screen');
      main.innerHTML='<section class="card" role="alert" aria-label="Proteção de histórico"><h1>Seus dados precisam ser recuperados.</h1><p>Não foi possível validar os arquivos locais ('+esc(snap.error)+').</p>'+
        (recovery?'<button type="button" class="primary full" data-action="recovery-export-raw" style="min-height:44px">Salvar cópia de recuperação</button>':'')+'</section>';
      document.getElementById('nav')?.setAttribute('inert','');
      document.querySelector('.top-settings')?.setAttribute('disabled','');
      main.querySelector('[data-action="recovery-export-raw"]')?.addEventListener('click',()=>download('forja-recuperacao-'+today()+'.json',JSON.stringify(recovery,null,2),'application/json;charset=utf-8'));
      return;
    }
  }else{
    let boot;
    try{boot=bootAPI?.inspectLegacy({storage:localStorage,initial,validState,decodeDraft});}catch(_){}
    if(!boot?.ok){
      const recovery=bootAPI?.recoveryEnvelope(boot?.raw);
      const message=boot?.error==='transaction_pending'?'Há uma gravação interrompida. Preserve a cópia para recuperação.':
        boot?.error==='version_or_side_data'?'Os registros exigem uma versão compatível do FORJA.':
        boot?.error==='invalid_draft'?'O rascunho não pôde ser validado. Seus arquivos não serão substituídos.':
        'Não foi possível validar os arquivos locais.';
      const main=document.getElementById('screen');
      main.innerHTML='<section class="card" role="alert" aria-label="Proteção de histórico"><h1>Seus dados precisam ser recuperados.</h1><p>'+esc(message)+'</p><p class="small muted">Não limpe os dados nem desinstale o aplicativo.</p>'+
        (recovery?'<button type="button" class="primary full" data-action="recovery-export-raw" style="min-height:44px">Salvar cópia de recuperação</button><p class="tiny muted">Contém histórico, rascunho e transação disponíveis. Não é um backup para importação direta.</p>':'<p>Não foi possível obter uma cópia completa dos arquivos.</p>')+'</section>';
      document.getElementById('nav')?.setAttribute('inert','');
      document.querySelector('.top-settings')?.setAttribute('disabled','');
      main.querySelector('[data-action="recovery-export-raw"]')?.addEventListener('click',()=>download('forja-recuperacao-'+today()+'.json',JSON.stringify(recovery,null,2),'application/json;charset=utf-8','Cópia de recuperação salva e conferida. Guarde em local seguro.'));
      return;
    }
  }
  let restInterval=null;
  let state = (v2BootSnap && v2BootSnap.state.version === 2) ? v2BootSnap.state : load();
  const recoveredDraft = (v2BootSnap && v2BootSnap.draft?.version === 2) ? v2BootSnap.draft : loadDraft(state.exercises);
  // Return directly to the in-progress Muay form after closing the browser.
  // Prefer a separately recovered strength draft when both exist.
  let muayMode = !recoveredDraft && Boolean(state.muay.draft);
  const ui = {
    tab: (recoveredDraft || state.muay.draft) ? 'plans' : 'home',
    plan: DATA.rotation.includes(recoveredDraft?.draft.planId)?recoveredDraft.draft.planId:'A', editor:null, planEditorReturn:null,
    draft: recoveredDraft?.draft || null,
    recovered: Boolean(recoveredDraft),
    draftSavedAt: recoveredDraft?.savedAt || null,
    draftSaveOk: Boolean(recoveredDraft),
    strengthGroup: null, strengthExercise: null,
    catalogContext:'browse',catalogSourceId:null,
    catalogGroup:'all',catalogStyle:'all',catalogSearch:'',catalogLimit:12,
    catalogMuscle:null,catalogMuscleOpen:false,catalogMuscleView:'front',catalogMuscleRole:'all',
    catalogDetailId:null,catalogConfirmId:null,catalogScrollY:0,
    freeSearch:'',freeAll:FREE.isHistoryEdit(recoveredDraft?.draft),
    anatomyOpen:{},anatomyViews:{},
    focusedMode: false, focusedExercise: null, focusedSetByExercise:{}, exerciseNotesOpen:{}, inlineSwapOpen:{}, setFeedbackByEx:{}, confirmedAnomalies:{},
    exerciseRest:new Map(),restSeconds:90, restTimer:null, fullWorkoutExpanded:false, fullExerciseOpen:{}, workoutFoldOpen:{},
    balancePending:null, balanceDismissed:false,
    share:null,shareBlob:null,
    cardioOpen: FREE.isEditor(recoveredDraft?.draft)&&(Boolean(recoveredDraft?.draft?.cardio?.length)||FREE.isHistoryEdit(recoveredDraft?.draft)),
    calendarMonth: today().slice(0,7), calendarDay: null,
    bodyOpen:false,bodyView:'current',bodyEditDate:null,bodyExploreMode:'measures',bodyExploreView:'front',bodyExploreSelected:null,bodyExploreCompSelected:null,bodyExploreCompareKind:'measures',bodyExploreDate:null,bodyExploreSimOpen:false,bodyExploreSimulation:{},bioOpen:false,bioEditDate:null,homeRecoveryOpen:false,homeEnergyOpen:false,routineHidden:false,
    nutritionOpen:false,nutritionEditId:null,nutritionLimit:3,nutritionPicked:null,
    historyStrengthLimit:3,historyMuayLimit:3,historyCalendarOpen:true,historyFilter:'all',
    progressStepDays:14,progressRadarOpen:false,
    evolutionView:'weight',evolutionCondMode:'treadmill',evolutionPeriods:{energy:7,macros:7,average:7,cardio:30,muayHome:30,body:30},evolutionWeightLimit:8,evolutionExtrasOpen:false,
    evolutionWeightOpen:false,evolutionWeightListOpen:false,bodyExploreDisclosures:{},evolutionVolumeDays:30,evolutionTrainingOpen:false,
    evolutionMuscleView:'front',evolutionMuscleSelected:null,evolutionMuscleListOpen:false,evolutionMuscleMethodOpen:false,evolutionMuscleSideOpen:false,
  };
  function commitActivitySteps(next){
    if(!ACT.validSteps(next))return false;
    const old=state.activitySteps;state.activitySteps=next;
    if(!save()){state.activitySteps=old;return false;}return true;
  }
  const diary=NUI.controller({get:()=>state,today,refresh:render,notify,download,fi,
    commitSteps:commitActivitySteps,
    weightEditor:()=>weightForm('nutrition'),commitWeight,
    commit(next){
      if(!NUTRITION.validArchive(next)){notify('Dados incompatíveis; revise os campos e limites.');return false;}
      const previous=state.nutrition;state.nutrition=next;
      if(!save()){state.nutrition=previous;return false;}return true;
    }
  });
  function draftStatusText() {
    if (!ui.draftSaveOk) return 'Salvamento automático indisponível: não feche a página.';
    const date = ui.draftSavedAt ? new Date(ui.draftSavedAt) : null;
    const time = date && !Number.isNaN(date.getTime())
      ? date.toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit',second:'2-digit'}) : 'agora';
    return `Rascunho salvo neste aparelho às ${time}.`;
  }
  function updateDraftIndicator() {
    const el = document.getElementById('draft-status');
    if (el) {
      el.textContent = el.classList.contains('focused-draft-status')&&ui.draftSaveOk?'Rascunho salvo':draftStatusText();
      el.classList.toggle('save-error', !ui.draftSaveOk);
    }
  }
  function ensureUniSnap(){
    if(!uniStorage)return {ok:false,error:'exclusive_required'};
    let snap=uniStorage.snapshot();
    if(!snap.ok&&snap.error==='state_required'&&localStorage.getItem(KEY)===null){
      const empty=initial();
      const expected={state:null,draft:localStorage.getItem(DRAFT_KEY)};
      const res=uniStorage.initialize(expected,{...state,sessions:[],muay:{...state.muay,sessions:[]},weights:empty.weights});
      if(res.ok)snap=uniStorage.snapshot();
    }
    return snap;
  }
  function persistDraft() {
    if (!ui.draft) return false;
    const savedAt = new Date().toISOString();
    const hasSide=Object.values(ui.draft.entries||{}).some(hasSideSeries);
    if(hasSide||state.version===2){
      if(!uniStorage){ui.draftSaveOk=false;updateDraftIndicator();return false;}
      let snap=ensureUniSnap();
      if(!snap.ok){ui.draftSaveOk=false;updateDraftIndicator();return false;}
      if(snap.state.version===2&&snap.draft?.version===1){
        if(!confirm('Adotar rascunho anterior para o novo formato com suporte unilateral?'))return false;
        const adopted=uniStorage.adoptLegacyDraft(snap.raw,true);
        if(!adopted.ok){ui.draftSaveOk=false;updateDraftIndicator();return false;}
        snap=uniStorage.snapshot();
        if(!snap.ok){ui.draftSaveOk=false;updateDraftIndicator();return false;}
      }
      const rec={version:hasSide||snap.state.version===2?2:1,savedAt,draft:ui.draft};
      let res;
      if(snap.draft){
        res=snap.state.version===1&&hasSide?uniStorage.begin(snap.raw,rec,true):uniStorage.updateDraft(snap.raw,rec,false);
      }else{
        res=hasSide?uniStorage.begin(snap.raw,rec,true):uniStorage.startDraft(snap.raw,rec);
      }
      if(!res.ok){ui.draftSaveOk=false;updateDraftIndicator();return false;}
      state=uniStorage.snapshot().state;
      ui.draftSavedAt=savedAt;ui.draftSaveOk=true;ui.recovered=false;updateDraftIndicator();return true;
    }
    try {
      const draftRaw=JSON.stringify({version:1, savedAt, draft:ui.draft});
      localStorage.setItem(DRAFT_KEY, draftRaw);
      durable?.commit?.(DRAFT_KEY, draftRaw);
      ui.draftSavedAt = savedAt;
      ui.draftSaveOk = true;
      ui.recovered = false;
      updateDraftIndicator();
      return true;
    } catch (err) {
      console.error('Falha no salvamento automático', err);
      ui.draftSaveOk = false;
      updateDraftIndicator();
      return false;
    }
  }
  function confirmWorkoutDiscard(muay=false){
    const current=()=>muay?state.muay.draft:ui.draft;
    const draft=current();
    if(!draft||document.getElementById('workout-discard'))return;
    const id=draft.editingId;
    const dialog=document.createElement('dialog');
    dialog.id='workout-discard';
    dialog.className='repeat-preview workout-discard';
    dialog.setAttribute('aria-labelledby','discard-title');
    dialog.setAttribute('aria-describedby','discard-description');
    dialog.innerHTML='<h2 id="discard-title">'+fi('alert')+
      (id?'Descartar alterações?':'Descartar treino?')+'</h2>'+
      '<p id="discard-description">'+(id?'O treino original continuará no Histórico.':
        'O rascunho de '+(muay?'Muay Thai':'musculação')+' será apagado deste aparelho.')+'</p>'+
      '<button type="button" class="primary full" autofocus>'+(id?'Continuar edição':'Continuar treino')+'</button>'+
      '<button type="button" class="secondary full" data-discard-confirm>Descartar</button>';
    dialog.onclose=()=>dialog.remove();
    // Android Back dispatches a synthetic cancel without the browser default.
    dialog.oncancel=event=>{event.preventDefault();dialog.close();};
    dialog.querySelector('.primary').onclick=()=>dialog.close();
    dialog.querySelector('[data-discard-confirm]').onclick=()=>{
      if(!dialog.open)return;
      dialog.close();
      if(current()!==draft)return notify('O rascunho mudou. Confira o treino.');
      if(muay){
        state.muay.draft=null;
        if(!save()){state.muay.draft=draft;return notify('Não foi possível descartar o rascunho.');}
        render();
      }else{
        if(!clearDraft(true))return notify('Não foi possível descartar o rascunho.');
        if(id)showHistoryRecord(id);else render();
      }
    };
    document.body.append(dialog);
    dialog.showModal();
  }
  function confirmWorkoutFinish(){
    const draft=ui.draft;
    if(!draft||FREE.isHistoryEdit(draft)||document.getElementById('finish-confirm'))return;
    const free=FREE.isFree(draft);
    const cardio=CARDIO.parse(draft.cardio);
    const hasSide=Object.values(draft.entries||{}).some(hasSideSeries);
    if(!cardio.ok||(hasSide&&(!uniStorage||!uniWorkoutUI||uniWorkoutUI.hasUnsavedInput())))return finishWorkout();
    const entries=Object.values(draft.entries||{});
    const hasRecorded=en=>hasSideSeries(en)?en.sideSeries.some(s=>s?.left?.status==='performed'||s?.right?.status==='performed'):SETS.workSets(en).some(s=>SETS.performed(s,editExerciseFor(en.id)));
    const hasEffective=free?FREE.count(draft).sets>0:entries.some(hasRecorded);
    if(!hasEffective&&!(free&&cardio.totalMinutes>0))return finishWorkout();
    const focus=FOCUS.summary(draft.entries||{});
    const stats=FREE.count(draft);
    const recordedCount=entries.filter(hasRecorded).length;
    const unrecorded=!free?Math.max(0,entries.length-recordedCount):0;
    const parts=[];
    if(free){
      if(stats.performed)parts.push(stats.performed+(stats.performed===1?' exercício':' exercícios'));
      if(stats.sets)parts.push(stats.sets+(stats.sets===1?' série':' séries'));
    }else{
      parts.push(recordedCount+' de '+entries.length+(entries.length===1?' exercício registrado':' exercícios registrados'));
      parts.push(focus.effectiveSets+(focus.effectiveSets===1?' série efetiva':' séries efetivas'));
    }
    if(cardio.totalMinutes)parts.push(fmt(cardio.totalMinutes)+' min de cardio');
    const dialog=document.createElement('dialog');
    dialog.id='finish-confirm';
    dialog.className='repeat-preview workout-discard workout-finish-confirm';
    dialog.setAttribute('aria-labelledby','finish-confirm-title');
    dialog.setAttribute('aria-describedby','finish-confirm-description');
    const openedAt=performance.now();
    dialog.innerHTML='<h2 id="finish-confirm-title">'+fi('shield')+'Finalizar treino?</h2>'+
      '<p id="finish-confirm-description" class="finish-confirm-summary">'+esc(parts.join(' · '))+'</p>'+
      (unrecorded?'<p class="finish-confirm-warn">'+unrecorded+(unrecorded===1?' exercício ficará sem registro (pulado).':' exercícios ficarão sem registro (pulados).')+'</p>':'<p class="small muted">Confira se já registrou todas as séries antes de encerrar.</p>')+
      '<button type="button" class="primary full" autofocus>Continuar treino</button>'+
      '<button type="button" class="secondary full finish-confirm-btn" data-finish-confirm>Finalizar e salvar</button>';
    dialog.onclose=()=>dialog.remove();
    dialog.oncancel=event=>{event.preventDefault();dialog.close();};
    dialog.querySelector('.primary').onclick=()=>dialog.close();
    dialog.querySelector('[data-finish-confirm]').onclick=()=>{
      if(!dialog.open||performance.now()-openedAt<250)return;
      dialog.close();
      if(ui.draft!==draft)return notify('O rascunho mudou. Confira o treino.');
      finishWorkout();
    };
    document.body.append(dialog);
    dialog.showModal();
  }

  function clearDraft(confirmed=false) {
    resetRestTimer();
    if(state.version===2&&uniStorage){
      const snap=uniStorage.snapshot();
      if(snap.ok&&snap.draft){
        if(confirmed!==true)return false;
        const res=uniStorage.discardDraft(snap.raw,true);
        if(!res.ok)return false;
      }
    }else{
      try { localStorage.removeItem(DRAFT_KEY); durable?.commit?.(DRAFT_KEY, null); }
      catch (err) { console.warn('Não foi possível limpar o rascunho local.', err); }
    }
    ui.draft = null;
    ui.focusedSetByExercise={};ui.exerciseNotesOpen={};ui.inlineSwapOpen={};ui.setFeedbackByEx={};ui.confirmedAnomalies={};ui.exHistoryOpen={};ui.plateCalcOpen={};ui.pinEditOpen={};ui.anatomyOpen={};ui.fullWorkoutExpanded=false;ui.fullExerciseOpen={};ui.workoutFoldOpen={};
    ui.draftSavedAt = null;
    ui.recovered = false;
    ui.draftSaveOk = false;
    return true;
  }
  function authGateState(){
    const snap=cloudSync?.getSnapshot?.();
    if(!snap)return null;
    if(snap.isolationBlocked)return 'blocked';
    if(snap.ownerUid&&snap.authResolved===false)return 'pending';
    return null;
  }
  function save() {
    if (loadFailure) {
      notify('Dados antigos protegidos. Exporte a cópia original antes de tentar recuperar.');
      return false;
    }
    if (!skipCloudPush && authGateState()) {
      notify('Aguarde a confirmação ou recuperação da conta antes de salvar alterações.');
      return false;
    }
    if(state.version===2){
      if(!uniStorage){notify('Trava exclusiva necessária para gravar registros v2.');return false;}
      const snap=uniStorage.snapshot();
      if(!snap.ok)return false;
      const res=uniStorage.saveOtherState(snap.raw,{...state,version:2});
      if(!res.ok){notify('Não foi possível salvar com segurança ('+res.error+').');return false;}
      state=uniStorage.snapshot().state;
      queueNotificationSync();
      return true;
    }
    try {
      const previous = localStorage.getItem(KEY);
      if (previous && previous !== JSON.stringify(state)) {
        try {
          if (validState(JSON.parse(previous))) preserveValidatedSnapshot(previous);
        } catch (_) { /* never copy a corrupt state into the validated snapshot */ }
      }
      const stateRaw=JSON.stringify(state);
      localStorage.setItem(KEY,stateRaw);
      durable?.commit?.(KEY,stateRaw);
      if(!skipCloudPush)cloudSync?.schedulePush?.();
      queueNotificationSync();
      return true;
    }
    catch (err) { notify('Armazenamento indisponível. Exporte um backup antes de sair.'); return false; }
  }
  let skipCloudPush=false;
  const saveWithoutPush=()=>{skipCloudPush=true;try{return save();}finally{skipCloudPush=false;}};
  const ACCOUNT_DRAFT_PREFIX='forja.cloud.account-draft.v1.';
  const UNOWNED_DRAFT_KEY='forja.cloud.unowned-draft.v1';
  let activeDraftOwner=localStorage.getItem('forja.cloud.owner.v1')||'';
  function swapDraftOwner(nextUid){
    const targetOwner=nextUid||'';
    if(activeDraftOwner===targetOwner)return true;
    const outKey=activeDraftOwner?ACCOUNT_DRAFT_PREFIX+encodeURIComponent(activeDraftOwner):UNOWNED_DRAFT_KEY;
    const inKey=targetOwner?ACCOUNT_DRAFT_PREFIX+encodeURIComponent(targetOwner):UNOWNED_DRAFT_KEY;
    const prevRaw=localStorage.getItem(DRAFT_KEY);
    const prevIn=localStorage.getItem(inKey);
    try{
      if(prevRaw!==null)localStorage.setItem(outKey,prevRaw);
      else localStorage.removeItem(outKey);
      if(prevIn!==null){
        localStorage.setItem(DRAFT_KEY,prevIn);
        durable?.commit?.(DRAFT_KEY,prevIn);
        const parsed=safeParseDraftRecord(prevIn);
        ui.draft=parsed?.draft||null;ui.draftSavedAt=parsed?.savedAt||null;ui.draftSaveOk=Boolean(parsed);
      }else{
        localStorage.removeItem(DRAFT_KEY);
        durable?.commit?.(DRAFT_KEY,null);
        ui.draft=null;ui.draftSavedAt=null;ui.draftSaveOk=false;
      }
      if(targetOwner)localStorage.removeItem(inKey);
      activeDraftOwner=targetOwner;
      return true;
    }catch(_){
      // Roll back draft pointer without deleting outgoing or incoming backup.
      return false;
    }
  }
  const safeParseDraftRecord=raw=>{try{const r=JSON.parse(raw);return r?.draft?r:null;}catch(_){return null;}};
  let appBooted=false;
  const cloudSync=window.ForjaCloudSync?.create({
    storage:localStorage,
    getState:()=>state,
    createEmptyState:()=>initial(),
    applyMergedState:(merged,meta)=>{
      const previous=state;
      const prevOwner=activeDraftOwner;
      if(meta?.reason==='account_switch'||meta?.reason==='sign_out'){
        if(!swapDraftOwner(meta.uid||null))return false;
      }
      state=merged;
      const ok=meta?.skipPush?saveWithoutPush():save();
      if(!ok){
        state=previous;
        if(meta?.reason==='account_switch'||meta?.reason==='sign_out')swapDraftOwner(prevOwner||null);
        return false;
      }
      if(meta?.reason==='account_switch'||meta?.reason==='sign_out'){
        ui.coachState=null;
        ui.activeTemplateBlock=null;
        if(prevOwner&&prevOwner!==activeDraftOwner)stopNotificationsOfPreviousAccount();
      }
      if(appBooted)render();
      return true;
    },
    onStatus:({user,authResolved,isolationBlocked})=>{
      flushNotificationRoute();
      if(ui.coachState?.uid!==user?.uid)ui.coachState=null;
      const openHc=document.querySelector('dialog.health-consent-dialog[open]');
      if(openHc&&(openHc.dataset.ownerUid!==String(user?.uid||'')||!authResolved||isolationBlocked)){
        openHc.close();
        openHc.remove();
      }
      if(appBooted&&(authResolved||isolationBlocked||ui.tab==='settings'))render();
    }
  });
  cloudSync?.init?.();
  function notify(message,trainingConfirmation=false) {
    const el = document.getElementById('toast');
    el.classList.toggle('training-confirmation',trainingConfirmation===true);
    el.textContent = message; el.hidden = false;
    clearTimeout(toastTimeout); toastTimeout = setTimeout(()=>{el.hidden=true;},trainingConfirmation===true?2200:4800);
  }
  const planFor = id => id===FREE.PLAN_ID?
    {id:FREE.PLAN_ID,title:'Treino livre',subtitle:'Exercícios avulsos, sem alterar a sequência A/B/C/D.',type:'free'}:
    DATA.plans.find(p => p.id === id) || DATA.plans[0];
  const exerciseFor = id => state.exercises.find(x => x.id === id);
  const editExerciseFor=id=>exerciseFor(id)||(FREE.isHistoryEdit(ui.draft)?ui.draft.editExercises?.find(ex=>ex.id===id):null);
  const resolveEffectivePlan=(date=today())=>{
    if(!Object.hasOwn(state,'planLibrary')||!planStoreAPI)return null;
    return planStoreAPI.resolveActive(state,date,false);
  };
  const originalExercises=(id,date=today())=>{
    const resolved=resolveEffectivePlan(date);
    if(!resolved)return state.exercises.filter(x=>x.group===id && x.active);
    if(resolved.source!=='base'&&resolved.source!=='temporary')return [];
    const block=(resolved.blocks||[]).find(b=>b.id===id);
    if(!block)return [];
    return block.exerciseIds.map(exId=>exerciseFor(exId)).filter(Boolean);
  };
  const currentExercises=(id,date=today())=>{
    const list=originalExercises(id,date),effect=weeklyEffect(id,date);
    return effect?.add?[...list,exerciseFor(effect.change.target)]:list;
  };
  function workoutSets(ex,effect){
    const sets=seedSets(ex);
    if(!effect)return sets;
    return window.ForjaWeeklyPlanner.changeSets(sets,effect.remove&&ex.id===effect.change.source?'remove':
      effect.add&&ex.id===effect.change.target?'add':null);
  }
  const repsLabel = ex => SETS.isTimed(ex)
    ? (ex?.repPerSide?'segundos por lado':'segundos de sustentação')
    : (ex?.repPerSide?'repetições por lado':'repetições');
  const resultUnit = ex => SETS.isTimed(ex)?(ex?.repPerSide?'s/lado':'s'):(ex?.repPerSide?'rep./lado':'rep.');
  const loadLabel = (load, ex) => SETS.allowsZero(ex)
    ? Number(load)===0 ? 'Peso do corpo' : '+'+fmt(load)+' kg adicionais'
    : fmt(load)+' '+(ex?.unit||'kg');
  // Keep the legacy scalar editor separate from the side-aware history reader.
  const hasSideSeries=en=>!!en&&Object.hasOwn(en,'sideSeries');
  function entryHasConfirmedWork(en,session){
    if(!hasSideSeries(en))return E.workSets(en).length>0;
    const skipped=(Array.isArray(session?.skipped)?session.skipped:[]).some(x=>(typeof x==='string'?x:x?.id)===en.id);
    if(en.skipped===true||en.status==='skipped'||skipped||session?.entries?.filter(e=>e?.id===en.id).length>1)return false;
    const q=window.ForjaUnilateralEntry?.counts(en,'saved');
    return !!q?.ok&&q.logicalWorkSlots>0;
  }
  function savedNote(en){
    return en.note?'<p class="saved-note">'+esc(en.note)+'</p>':'';
  }
  function renderSavedSideEntry(en,ex,session){
    const skipped=new Set((Array.isArray(session?.skipped)?session.skipped:[]).map(x=>typeof x==='string'?x:x?.id));
    const conflict=en.skipped===true||en.status==='skipped'||skipped.has(en.id)||session.entries.filter(e=>e?.id===en.id).length!==1;
    const q=!conflict&&window.ForjaUnilateralEntry?.inspect(en,'saved');
    const name=esc(ex?.name||en.id);
    if(!q?.ok||q.mode!=='side')return '<li><div class="history-exercise"><strong>'+name+'</strong><p class="small muted" role="status">Registro por lado requer revisão. Valores originais preservados.</p></div></li>';
    const c=q.context,stats=q.side;
    const labels=c.sideMeaning==='direction'?['Direção esquerda','Direção direita']:c.sideMeaning==='alternating'?['Referência esquerda','Referência direita']:['Esquerdo','Direito'];
    const describe=s=>{
      if(s.status==='pending')return 'Não registrado';
      if(s.status==='skipped')return 'Pulado';
      const load=SETS.allowsZero(en)?(s.load===0?'Peso do corpo':'+'+fmt(s.load)+' '+c.unit+' adicionais'):fmt(s.load)+' '+c.unit;
      return (s.warmup?'Aquecimento · ':'')+load+' × '+s.result+(c.resultKind==='seconds'?' s':' rep.')+(s.rir===null?'':' · RIR '+s.rir);
    };
    return '<li><details class="history-details lift-exercise" data-side-history><summary>'+historyThumb(en.id)+
      '<span class="lift-name"><strong>'+name+'</strong>'+(en.note?fi('pinNota'):'')+
      '<small>'+stats.completePairs+' pares completos · '+stats.partialPairs+' parciais</small></span>'+
      '<i class="lift-arrow" aria-hidden="true"></i></summary>'+savedNote(en)+
      (en.pain!=null?'<p class="small muted">Joelho: '+esc(en.pain)+'/5+</p>':'')+
      '<ol>'+en.sideSeries.map(r=>'<li><div><strong>'+labels[0]+':</strong> '+esc(describe(r.left))+'</div><div><strong>'+labels[1]+':</strong> '+esc(describe(r.right))+'</div></li>').join('')+'</ol></details></li>';
  }
  function nextDisplay(next){
    if(next.sideReviewRequired)return {step:'REVISÃO PENDENTE',badge:'Revisar histórico',title:'Confira seus registros',summary:'A sugestão automática está pausada.',action:'history',actionLabel:'Ver histórico'};
    if(next.rest)return {step:'RECUPERAÇÃO SUGERIDA',badge:'Descanso',title:'Recuperar antes de treinar',summary:'Seus blocos continuam pendentes.',action:'plans',actionLabel:'Ver meus treinos'};
    return {step:'TREINO SUGERIDO',badge:'Bloco '+next.id,title:null,summary:'',action:'plans',actionLabel:'Ver meus treinos'};
  }
  const history = id => E.historyOf(state.sessions,id);
  const checkin=()=>FOCUS.todayCheckin(state.settings,today());
  const recoverySettings=()=>{
    const c=checkin();
    return {...state.settings,
      fatigue:c?.fatigue||'normal',
      kneePain:c?.kneePain??''};
  };
  const maxKneePain = () => {
    const knee=checkin()?.kneePain;
    return knee==null||knee===''?null:Number(knee);
  };
  function reviewWarning(draft) {
    const review=FOCUS.review(draft?.entries);
    const issues=[];
    if(review.invalidSideEntries)issues.push('Registro por lado requer revisão.');
    if(review.unconfirmedSides)issues.push(review.unconfirmedSides+' lado(s) com valores ainda não confirmados.');
    if(review.partialSideSlots)issues.push(review.partialSideSlots+' série(s) por lado parcial(is), sem execução bilateral presumida.');
    if(review.partialSets)issues.push(review.partialSets+' série(s) com repetições, mas sem carga válida; revise antes de salvar');
    if(review.missingRir)issues.push('RIR não informado em '+review.missingRir+(review.missingRir===1?' série.':' séries.'));
    if(review.skipped)issues.push(review.skipped+(review.skipped===1?' exercício sem registro.':' exercícios sem registro.'));
    return {review,issues};
  }
  function homeRecoveryHero(){
    if(ui.draft||state.muay?.draft||checkin()||!PERF?.homeObservation)return '';
    const hasSleepToday=Boolean(HEALTH?.recoverySignals?.(state,today())?.hasSleep);
    if(!hasSleepToday && new Date().getHours()<5)return '';
    const note=PERF.homeObservation(state,today());
    if(!note)return '';
    return `<section class="home-hero-check" aria-labelledby="hero-energy-question">
      ${heroBadge('recuperacao','home-hero-art',70)}
      <div class="home-hero-message"><span>${esc(note)}</span>
        <strong id="hero-energy-question">Como está sua energia?</strong></div>
      <button type="button" class="button-inline" data-action="hero-recovery-review" aria-label="Ver análise da recuperação">${fi('arrowUpRight')}</button>
      <div class="home-hero-answers" role="group" aria-labelledby="hero-energy-question">
        ${[['boa','Boa'],['normal','Normal'],['baixa','Baixa']].map(([key,label])=>
          `<button type="button" class="secondary" data-action="hero-energy" data-value="${key}" data-day="${today()}">${label}</button>`).join('')}
      </div></section>`;
  }
  function renderRecoveryCheckin() {
    const c=checkin(),energy=c?.energy||'';
    const hs=HEALTH?.recoverySignals?.(state,today());
    const hsNote=hs?.reasons?.length?`<p class="small" data-health-recovery-note>Health Connect · ${esc(hs.reasons.join(' '))}</p>`:'';
    return `<section class="recovery-checkin" aria-label="Condição de hoje">
      <p class="small muted">Informe apenas o que souber sobre sua recuperação de hoje.</p>
      ${hsNote}
      <div class="recovery-energy" role="group" aria-label="Energia de hoje">
        ${[['boa','Bem recuperado'],['normal','Energia normal'],['baixa','Pouca energia']].map(([value,label])=>`
          <button type="button" class="secondary ${energy===value?'selected':''}" data-action="recovery-energy" data-value="${value}" aria-pressed="${energy===value}">${label}</button>`).join('')}
      </div>
      <div class="field-row mt-12"><div class="field"><label for="recovery-fatigue">Fadiga das pernas hoje</label>
        <select id="recovery-fatigue" data-recovery-field="fatigue">
        ${state.settings.recoveryCheckin?.fatigueReported===false&&c?'<option value="" selected disabled>Informar</option>':''}
        ${[['normal','Normal'],['moderada','Moderada'],['alta','Alta']].map(([value,label])=>`<option value="${value}" ${c?.fatigue===value&&state.settings.recoveryCheckin?.fatigueReported!==false?'selected':''}>${label}</option>`).join('')}</select></div>
        <div class="field"><label for="recovery-knee">Dor no joelho hoje</label>
        <select id="recovery-knee" data-recovery-field="kneePain">${painOptions(c?.kneePain??'')}</select></div></div>
      <p class="small muted mt-8">Sem check-in novo, o histórico anterior não é interpretado como recuperação atual.</p>
    </section>`;
  }
  const getNext = () => {
    const suggested=E.nextWorkout(state.sessions,recoverySettings().fatigue,maxKneePain(),DATA.rotation);
    if(suggested.sideReviewRequired)return suggested;
    const muay=M.readiness(state.muay.sessions,today(),recoverySettings());
    const current=checkin();
    if(current && (current.energy==='baixa'||current.fatigue==='alta'))
      return {...suggested,id:null,rest:true,modified:true,
        reason:'O check-in de hoje indica energia baixa ou fadiga alta. Considere descanso ou recuperação leve antes de decidir por outro treino; os blocos continuam pendentes.'};
    if(muay.activities && muay.days<=1 && muay.level==='rest' && !suggested.rest)
      return {...suggested,id:null,rest:true,modified:true,
        reason:'Recuperação recomendada após Muay Thai recente: '+muay.note};
    if(muay.activities && muay.days<=1 && muay.level==='light' &&
       suggested.id && ['C','D'].includes(suggested.id)){
      const upper=suggested.pending.find(id=>['A','B'].includes(id));
      if(upper)return {...suggested,id:upper,rest:false,modified:true,
        reason:'Muay Thai recente com esforço significativo: priorize superiores se estiver recuperado. '+muay.note};
      return {...suggested,id:null,rest:true,modified:true,
        reason:'Pernas foram exigidas recentemente no Muay Thai: '+muay.note};
    }
    return suggested;
  };
  const latestSessions = () => [...state.sessions].sort((a,b)=>b.timestamp.localeCompare(a.timestamp));
  function kneeAwaiting() {
    return latestSessions().filter(s => s.kneeNextDay == null &&
      s.entries.some(en=>exerciseFor(en.id)?.knee && entryHasConfirmedWork(en,s)));
  }
  function dueKnee() {
    return kneeAwaiting().filter(s => dayGap(s.day,today()) >= 1 && Date.now()-new Date(s.timestamp).getTime()>=86400000);
  }
  const remContext = () => ({kneePending:dueKnee()});
  const tag = (name, className='') => `<span class="pill ${className}">${esc(name)}</span>`;
  const setSummary = (set, unit) => set ? `${fmt(set.load)} ${unit} × ${set.reps} rep.${set.rir == null || set.rir === '' ? '' : ` · RIR ${set.rir}`}` : '—';
  const planShort = plan => plan.title.split('+')[0].trim();
  const strengthTone = delta => delta >= 5 ? 'good' : delta < 0 ? 'warn' : 'neutral';
  function strengthOverview(days = 90) {
    const active = state.exercises.filter(ex => ex.active !== false);
    return {
      days,
      groups: E.groupStrength(active, state.sessions, days)
        .sort((a,b) => DATA.rotation.indexOf(a.group) - DATA.rotation.indexOf(b.group))
        .map(item => ({ ...item, plan: planFor(item.group) })),
      leaders: E.strengthLeaders(active, state.sessions, days, 6).map(item => ({ ...item, plan: planFor(item.group) })),
    };
  }
  function radarChart(groups, days = 90) {
    const tracked = groups.filter(group => group.tracked > 0);
    const cx = 180, cy = 150, radius = 106;
    const maxScore = Math.max(120, Math.ceil(Math.max(100, ...tracked.map(group => group.current)) / 10) * 10);
    const count = groups.length;
    const point = (score, index) => {
      const angle = -Math.PI / 2 + index * Math.PI * 2 / count;
      const r = radius * Math.max(0, Math.min(maxScore, score)) / maxScore;
      return {x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r};
    };
    const coords = values => values.map((value, i) => {
      const p = point(value, i);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');
    const selected = ui.strengthGroup;
    return `<div class="strength-radar-plot mt-12">
      <svg viewBox="0 0 360 300" aria-hidden="true" focusable="false">
        ${[0.25,0.5,0.75,1].map(level =>
          `<polygon points="${coords(groups.map(() => maxScore * level))}" fill="none" stroke="#334b5e" stroke-width="1"/>`).join('')}
        ${groups.map((_, i) => {
          const end = point(maxScore, i);
          return `<line x1="${cx}" y1="${cy}" x2="${end.x}" y2="${end.y}" stroke="#334b5e" stroke-width="1"/>`;
        }).join('')}
        <polygon points="${coords(groups.map(() => 100))}" fill="#80beff" fill-opacity=".08" stroke="#80beff" stroke-width="2" stroke-dasharray="5 5"/>
        ${tracked.length === groups.length
          ? `<polygon points="${coords(groups.map(group => group.current))}" fill="#c5f56b" fill-opacity=".18" stroke="#c5f56b" stroke-width="3" stroke-linejoin="round"/>`
          : groups.map((group, i) => {
            const next = (i + 1) % groups.length, other = groups[next];
            if (!group.tracked || !other.tracked) return '';
            const a = point(group.current, i), b = point(other.current, next);
            return `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="#c5f56b" stroke-width="3"/>`;
          }).join('')}
        ${groups.map((group, i) => {
          const base = point(100, i);
          const dot = group.tracked ? point(group.current, i) : null;
          return `<circle cx="${base.x}" cy="${base.y}" r="3" fill="#80beff"/>${dot ? `<circle cx="${dot.x}" cy="${dot.y}" r="5" fill="#c5f56b"/>` : ''}`;
        }).join('')}
      </svg>
      ${groups.map((group, index) => `<button type="button" class="radar-axis-button radar-axis-button--${index} ${selected === group.group ? 'selected' : ''}"
          data-action="strength-group" data-group="${esc(group.group)}" aria-pressed="${selected === group.group}"
          aria-label="Ver gráficos de ${esc(group.plan.title)}">
          <strong>${esc(planShort(group.plan))}</strong>
          <span>${group.tracked ? `${fmt(group.current)}%` : 'sem dados'}</span>
        </button>`).join('')}
    </div>
    <div class="strength-radar-legend" aria-label="Legenda do radar">
      <span><i class="strength-key base" aria-hidden="true"></i>Base 100%</span>
      <span><i class="strength-key current" aria-hidden="true"></i>Força estimada</span>
    </div>
    <p class="chart-caption">Toque no nome de um grupo para abrir seus exercícios. Sem registros suficientes, o eixo não recebe ponto verde. Janela: ${days} dias.</p>`;
  }
  function strengthLineChart(ex, days) {
    const series = E.strengthSeries(ex, state.sessions, days);
    const summary = E.exerciseStrength(ex, state.sessions, days);
    if (!series.length) return `<div class="empty strength-empty">
      <span class="empty-icon" aria-hidden="true">↗</span>
      Ainda não há séries efetivas registradas para ${esc(ex.name)} nos últimos ${days} dias.
    </div>`;
    const shown = series.slice(-18);
    const values = shown.map(row => row.strength);
    const valueMin = Math.min(...values), valueMax = Math.max(...values);
    const padding = Math.max(1, (valueMax - valueMin) * 0.18, valueMax * 0.045);
    const low = Math.max(0, valueMin - padding), high = valueMax + padding;
    const X = i => shown.length === 1 ? 190 : 44 + i * (310 / (shown.length - 1));
    const Y = value => 170 - (value - low) / Math.max(1, high - low) * 128;
    const line = shown.map((item,i) => `${X(i).toFixed(1)},${Y(item.strength).toFixed(1)}`).join(' ');
    const label = `${ex.name}: ${shown.length} sessão(ões) exibida(s) com estimativas de força entre ${fmt(valueMin)} e ${fmt(valueMax)} ${ex.unit}.`;
    return `<div class="strength-chart-wrap mt-12"><svg viewBox="0 0 380 222" role="img" aria-label="${esc(label)}">
      ${[0,0.5,1].map(level => {
        const val = low + (high - low) * level, y = Y(val);
        return `<line x1="44" y1="${y}" x2="357" y2="${y}" stroke="#344c60" stroke-width="1" stroke-dasharray="3 5"/>
          <text x="37" y="${y+4}" font-size="10" text-anchor="end" fill="#a1b4c6">${fmt(val)}</text>`;
      }).join('')}
      ${shown.length > 1 ? `<polyline points="${line}" fill="none" stroke="#c5f56b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
      ${shown.map((row,i) => `<circle cx="${X(i)}" cy="${Y(row.strength)}" r="4.6" fill="#c5f56b" stroke="#12202c" stroke-width="1.5">
        <title>${esc(`${dateBR(row.day)}: ${fmt(row.strength)} ${ex.unit} (estimado) · ${setSummary(row.top, ex.unit)}`)}</title>
      </circle>`).join('')}
      <text x="44" y="205" fill="#9eb2c4" font-size="10">${dateBR(shown[0].day)}</text>
      <text x="355" y="205" fill="#9eb2c4" font-size="10" text-anchor="end">${dateBR(shown[shown.length-1].day)}</text>
    </svg></div>
    <div class="strength-metrics">
      <div><span>Primeira estimativa</span><strong>${fmt(summary.baseline)} ${esc(ex.unit)}</strong></div>
      <div><span>Última estimativa</span><strong>${fmt(summary.current)} ${esc(ex.unit)}</strong></div>
      <div><span>Variação</span><strong class="strength-delta ${strengthTone(summary.percent)}">${summary.count >= 2 ? `${summary.percent >= 0 ? '+' : ''}${fmt(summary.percent)}%` : 'Aguardando base'}</strong></div>
    </div>
    ${series.length < 2 ? '<p class="small muted mt-12">Registre outra sessão para comparar a evolução. Uma sessão isolada não demonstra ganho de força.</p>' : ''}
    <details class="strength-records mt-12"><summary>Ver séries usadas no gráfico (${series.length})</summary>
      <ol>${series.slice().reverse().map(row => `<li><span>${dateBR(row.day)}</span><span>${esc(setSummary(row.top, ex.unit))}</span><strong>${fmt(row.strength)} ${esc(ex.unit)}*</strong></li>`).join('')}</ol>
    </details>
    <p class="chart-caption">*Estimativa pela fórmula de Epley, não teste de 1RM. Máquinas, amplitude, técnica e fadiga podem alterar a comparação.</p>`;
  }
  function strengthGroupDetails(days = 90) {
    const groupId = ui.strengthGroup;
    if (!groupId || !DATA.rotation.includes(groupId)) {
      return `<div class="strength-hint" role="status">Selecione um dos grupos do radar para visualizar os exercícios e sua evolução em cada sessão.</div>`;
    }
    const group = planFor(groupId);
    const exercises = state.exercises.filter(ex => ex.group === groupId && (ex.active !== false || history(ex.id).length > 0));
    const scored = exercises.map(ex => ({ex, stat: E.exerciseStrength(ex, state.sessions, days)}))
      .sort((a,b) => b.stat.count - a.stat.count || a.ex.name.localeCompare(b.ex.name));
    const selected = scored.find(item => item.ex.id === ui.strengthExercise) || scored[0];
    return `<section class="card strength-detail-card mt-12" id="strength-group-details" aria-labelledby="strength-group-heading">
      <div class="row-between strength-detail-head"><div>
        <p class="eyebrow">DETALHAMENTO DO GRUPO ${esc(groupId)}</p>
        <h2 class="section-title" id="strength-group-heading">${esc(group.title)}</h2>
      </div><button type="button" class="ghost small-button" data-action="strength-close" aria-label="Fechar detalhamento">Fechar</button></div>
      ${scored.length ? `<p class="small muted mt-8">Escolha um exercício para acompanhar a força estimada nas sessões registradas.</p>
        <div class="strength-exercise-choices" role="group" aria-label="Exercícios do grupo ${esc(group.title)}">
          ${scored.map(item => `<button type="button" class="strength-exercise-choice ${item.ex.id === selected.ex.id ? 'selected' : ''}"
              data-action="strength-exercise" data-ex="${esc(item.ex.id)}" aria-pressed="${item.ex.id === selected.ex.id}">
              <strong>${esc(item.ex.name)}</strong><span>${item.stat.count >= 2 ? `${item.stat.percent >= 0 ? '+' : ''}${fmt(item.stat.percent)}%` : item.stat.count ? '1 sessão' : 'sem registros'}</span>
            </button>`).join('')}
        </div>
        <div class="strength-exercise-panel" id="strength-exercise-panel">
          <div class="row-between"><h3>${esc(selected.ex.name)}</h3>${tag(`${E.strengthSeries(selected.ex,state.sessions,days).length} sessão(ões)`,'green')}</div>
          ${strengthLineChart(selected.ex,days)}
        </div>` : `<div class="empty">Nenhum exercício ativo neste bloco. Ative um exercício na aba Treinos para começar a acompanhar a evolução.</div>`}
    </section>`;
  }
  function strengthSection(days = 90) {
    const overview = strengthOverview(days);
    const trackedGroups = overview.groups.filter(group => group.tracked > 0);
    return `<section class="card mt-16" aria-labelledby="strength-radar-title">
      <div class="row-between"><h2 class="section-title" id="strength-radar-title">Mapa de força</h2>${tag(`${days} dias`,'green')}</div>
      <p class="small muted mb-0">Compare a força estimada por grupo muscular. Cada exercício é normalizado por sua própria primeira sessão na janela; carga de máquinas diferentes não é somada.</p>
      ${radarChart(overview.groups, days)}
      ${trackedGroups.length ? `<ul class="mini-list strength-summary-list">${overview.groups.map(group => `<li><div class="strength-group-block"><strong>${esc(group.plan.title)}</strong><span>${group.tracked ? `${group.tracked} exercício(s) comparável(is)` : 'Registros insuficientes'}</span>${group.best ? `<small>Maior avanço: ${esc(group.best.name)} · ${fmt(group.best.percent)}%</small>` : ''}</div><div class="text-right"><strong>${group.tracked ? `${fmt(group.current)}%` : '—'}</strong><br><span class="strength-delta ${strengthTone(group.delta ?? 0)}">${group.tracked ? `${group.delta >= 0 ? '+' : ''}${fmt(group.delta)}%` : 'sem base'}</span></div></li>`).join('')}</ul>` : `<p class="small muted mt-12">O radar começará a mostrar evolução depois que você registrar pelo menos duas sessões do mesmo exercício. É possível explorar os grupos antes disso.</p>`}
    </section>
    ${strengthGroupDetails(days)}
    ${overview.leaders.length ? `<section class="card mt-12" aria-labelledby="strength-leaders-title">
      <div class="row-between"><h2 class="section-title" id="strength-leaders-title">Evolução por exercício</h2>${tag(`${overview.leaders.length} exercícios`,'green')}</div>
      <ul class="mini-list">${overview.leaders.map(item => `<li><div class="history-exercise"><strong>${esc(item.name)}</strong><br><span>${esc(item.plan.title)} · ${dateBR(item.firstDate)} → ${dateBR(item.lastDate)}</span><br><small class="leader-detail">${esc(setSummary(item.firstTop, item.unit))} → ${esc(setSummary(item.latestTop, item.unit))}</small></div><div class="text-right"><strong>${fmt(item.current)}%</strong><br><span class="strength-delta ${strengthTone(item.percent)}">${item.percent >= 0 ? '+' : ''}${fmt(item.percent)}%</span></div></li>`).join('')}</ul>
    </section>` : ''}`;
  }
  let shareRenderVersion=0;
  // Disclosure state is transient UI state, not a new storage contract.
  let settingsPage='',settingsScroll=0;
  function settingsPanel(id,title,content){
    return `<section class="pref-panel" data-settings-fold="${id}" ${settingsPage===id?'':'hidden'}>
      <button class="pref-back" data-action="pref-back"><span aria-hidden="true">‹</span> Ajustes</button>
      <h1 tabindex="-1">${title}</h1>${content}</section>`;
  }
  function ensureCoachPanel(){
    if(settingsPage!=='cloud'||ui.tab!=='settings')return;
    const snap=cloudSync?.getSnapshot();
    const uid=snap?.user?.uid;
    if(!uid||ui.coachState?.uid===uid||!window.ForjaCoachUI)return;
    const pending=ui.coachState={uid,loading:true};
    const update=next=>{
      if(ui.coachState!==pending||cloudSync.getSnapshot().user?.uid!==uid)return;
      ui.coachState=next;
      const panel=document.querySelector('.forja-coach-card');
      if(panel)panel.outerHTML=window.ForjaCoachUI.renderPanel(snap,next,today());
    };
    update(pending);
    window.ForjaCoachUI.loadPanel(window.ForjaFirebaseAdapter,uid).then(update,()=>update({
      uid,feedback:'Não foi possível consultar os vínculos e as fichas.'
    }));
  }
  function showSettingsPage(id,push=false){
    if(ui.tab!=='settings')return;
    const menu=document.querySelector('.pref-menu');
    if(!menu)return;
    if(id&&![...document.querySelectorAll('.pref-panel')].some(el=>el.dataset.settingsFold===id))return;
    const previous=settingsPage;
    if(id&&!previous)settingsScroll=window.scrollY;
    settingsPage=id;
    if(id==='cloud'&&previous!==id&&!ui.coachState?.loading)ui.coachState=null;
    ensureCoachPanel();
    menu.hidden=!!id;
    document.querySelectorAll('.pref-panel').forEach(el=>el.hidden=el.dataset.settingsFold!==id);
    if(push&&id){
      if(window.history.state?.forjaPref)window.history.replaceState({forjaPref:id},'');
      else window.history.pushState({forjaPref:id},'');
    }
    window.scrollTo({top:id?0:settingsScroll,behavior:'instant'});
    const target=id?document.querySelector('.pref-panel:not([hidden]) h1'):menu.querySelector('[data-pref="'+previous+'"]');
    target?.focus({preventScroll:true});
  }
  function openSettingsSection(selector){
    const panel=document.querySelector(selector)?.closest('[data-settings-fold]');
    if(panel)showSettingsPage(panel.dataset.settingsFold,true);
  }
  window.addEventListener('popstate',e=>{
    if(ui.tab==='settings')showSettingsPage(e.state?.forjaPref||'');
  });
  const uiPairIcon=(slug,size=28,extra='')=>`<span class="ui-pair-ico${extra?' '+extra:''}" style="--ui-ico-sz:${size}px" aria-hidden="true"><img class="ui-ico-dark" src="./assets/brand/ui-${slug}-dark.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async"><img class="ui-ico-light" src="./assets/brand/ui-${slug}-light.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async"></span>`;
  function settingsMenu(){
    const health=window.ForjaHealthSessionUI?.get();
    const row=(id,title,icon,tone='',hint='')=>`<button data-action="pref-open" data-pref="${id}">${fiBadge(icon,tone)}<span>${title}${hint?'<small>'+esc(hint)+'</small>':''}</span><b aria-hidden="true">›</b></button>`;
    const rowPair=(id,title,slug,hint='')=>`<button data-action="pref-open" data-pref="${id}">${uiPairIcon(slug,28,'pref-ico pref-ico-img')}<span>${title}${hint?'<small>'+esc(hint)+'</small>':''}</span><b aria-hidden="true">›</b></button>`;
    const toggle=(label,icon,on,attr)=>`<button ${attr} role="switch" aria-checked="${on}">${fiBadge(icon,'amber')}<span>${label}</span><i aria-hidden="true"></i></button>`;
    const togglePair=(label,slug,on,attr)=>`<button ${attr} role="switch" aria-checked="${on}">${uiPairIcon(slug,28,'pref-ico pref-ico-img')}<span>${label}</span><i aria-hidden="true"></i></button>`;
    const group=(title,items)=>`<section><h2>${title}</h2><div class="pref-list">${items}</div></section>`;
    const cloudSnap=cloudSync?.getSnapshot?.();
    const cloudHint=cloudSnap?.user?(cloudSnap.user.displayName||cloudSnap.user.email||'Conectado'):'Entrar';
    return `<div class="pref-menu" ${settingsPage?'hidden':''}><h1>Ajustes</h1>`+
      group('Pessoal',rowPair('cloud','Conta e nuvem','conta-nuvem',cloudHint+' · Personal')+
        rowPair('goal','Perfil e objetivos','perfil-objetivos',state.settings.targetWeight?fmt(state.settings.targetWeight)+' kg':'')+
        togglePair('Lembretes','lembretes',state.reminderPrefs?.enabled!==false,'data-action="reminder-toggle"')+
        (window.ForjaNotificationsBridge?rowPair('reminders','Notificações no aparelho','notificacao-push'):'')+
        rowPair('routine','Rotina diária','rotina-diaria'))+
      group('Saúde',rowPair('health','Health Connect','health-connect',health?.syncSummary?.()||'')+
        (health?.isAutoSyncEnabled?togglePair('Sincronização automática','sincronizacao-automatica',health.isAutoSyncEnabled(),'data-cp4-action="hc3-autosync-toggle"'):''))+
      group('Dados e privacidade',rowPair('data','Dados e Backup','dados-backup'))+
      group('Aplicativo',rowPair('science','Base científica','base-cientifica')+rowPair('about','Sobre e Privacidade','sobre-privacidade'))+'</div>';
  }
  // Relative positions keep calendar and header height changes out of the transition.
  function captureMeals(main){
    const list=main.querySelector('.nd-meals');
    if(!list||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const origin=list.getBoundingClientRect();
    const positions=new Map([...list.children].map(card=>{
      const rect=card.getBoundingClientRect();
      return [card.dataset.slot,rect.top-origin.top];
    }));
    const previous=list.querySelector('[data-next-meal]')?.dataset.slot;
    return ()=>{
      const next=main.querySelector('.nd-meals');
      if(!next||next.dataset.day!==list.dataset.day||
        next.querySelector('[data-next-meal]')?.dataset.slot===previous)return;
      const top=next.getBoundingClientRect().top;
      for(const card of next.children){
        const dy=positions.get(card.dataset.slot)-(card.getBoundingClientRect().top-top);
        if(Math.abs(dy)>1)card.animate?.([
          {transform:'translateY('+dy+'px)',opacity:.65},
          {transform:'translateY(0)',opacity:1}
        ],{duration:260,easing:'cubic-bezier(.2,.8,.2,1)'});
      }
    };
  }

  function render() {
    const main = document.getElementById('screen');
    // Retry a blocked foreground read after navigation, outside the render stack.
    if(window.ForjaHealthSessionUI?.get()?.resumePending)
      queueMicrotask(()=>window.ForjaHealthSessionUI.get()?.resumePending());
    const previousWorkoutScroll=main.querySelector('.t1-session-scroll')?.scrollTop||0;
    if(ui.tab!=='settings'){
      settingsPage='';
      if(!ui.coachState?.loading)ui.coachState=null;
    }
    const healthOpen=ui.tab==='settings'&&settingsPage==='health'?[...main.querySelectorAll('.hc-hub-card details[open] > summary')].map(el=>el.textContent):[];
    const selectedReads=ui.tab==='settings'?[...main.querySelectorAll('[data-health-read]:checked')].map(el=>el.dataset.healthRead):[];
    const drafts=ui.tab==='settings'?[...main.querySelectorAll('form[data-pref-dirty]')]:[];
    if (loadFailure) {
      main.innerHTML = '<section class="card" role="alert" aria-label="Proteção de histórico">'+
        '<h1>Seus dados precisam ser recuperados.</h1>'+
        '<p>O FORJA encontrou dados locais que não conseguiu validar. O arquivo original NÃO foi apagado pelo carregamento e nenhum novo registro poderá sobrescrevê-lo nesta tela.</p>'+
        (unreadableOriginal?'<button type="button" class="primary full" data-action="recovery-export-raw">Baixar cópia dos registros encontrados (JSON)</button>':'<p>O navegador não permitiu ler o armazenamento. Não limpe os dados deste site.</p>')+
        '<p class="small muted">Após guardar o arquivo, procure o suporte para uma recuperação segura. Não desinstale ou limpe o armazenamento local.</p></section>';
      return;
    }
    const gate=authGateState();
    if (gate) {
      const blocked=gate==='blocked';
      main.innerHTML='<section class="card" role="alert" aria-label="Proteção de conta" data-auth-gate="'+gate+'">'+
        '<h1>'+(blocked?'Não foi possível isolar a conta anterior.':'Confirmando sua conta…')+'</h1>'+
        '<p>'+(blocked
          ?'O armazenamento do navegador não permitiu salvar com segurança os dados da conta anterior ao desconectar. Os dados continuam protegidos e não foram exibidos ou alterados.'
          :'Aguarde enquanto confirmamos a conta proprietária dos dados salvos neste aparelho.')+'</p>'+
        '<div class="btnrow mt-12">'+
          (blocked?'<button type="button" class="primary" data-action="cloud-retry-isolation">Tentar novamente</button>':'')+
        '</div>'+
        '<p class="small muted mt-12">Nenhuma visualização, edição ou exportação será liberada enquanto a conta proprietária não for confirmada com segurança. Os dados locais continuam preservados.</p></section>';
      return;
    }
    if(uniWorkoutUI&&!uniWorkoutUI.release()){notify('Confirme ou descarte a edição pendente antes de sair do cartão.');return;}
    const trainingArea=ui.tab==='plans'||ui.tab==='catalog';
    const content=ui.tab === 'plans' && muayMode ? renderMuay() : ui.editor ? renderEditor() : ui.draft && ui.tab === 'plans' ? (FREE.isEditor(ui.draft)?renderFreeWorkout():renderTraining()) :
      ui.tab === 'home' ? renderHome() : ui.tab === 'plans' ? renderPlans() : ui.tab === 'catalog' ? renderCatalog() :
      ui.tab === 'nutrition' ? diary.render() : ui.tab === 'progress' ? (ui.bodyOpen ? renderBodyMeasures() : renderProgress()) : ui.tab === 'history' ? renderHistory() : ui.tab === 'share' ? renderShare() : renderSettings();
    const focusedWorkout=ui.tab==='plans'&&!muayMode&&ui.draft&&!FREE.isEditor(ui.draft)&&ui.focusedMode;
    const moveMeals=ui.tab==='nutrition'?captureMeals(main):null;
    main.innerHTML=renderOfflineBanner()+(trainingArea&&!focusedWorkout&&!(ui.tab==='plans'&&!muayMode&&FREE.isHistoryEdit(ui.draft))?renderTrainingDestinations():'')+content+renderPreWorkoutAdviceModal()+renderQuickAddModal();
    ensureCoachPanel();
    if(selectedReads.length)for(const el of main.querySelectorAll('[data-health-read]')){
      if(selectedReads.includes(el.dataset.healthRead))el.checked=true;
    }
    if(healthOpen.length)for(const node of main.querySelectorAll('.hc-hub-card details > summary')){
      if(healthOpen.includes(node.textContent))node.parentElement.open=true;
    }
    for(const form of drafts)main.querySelector('#'+form.id)?.replaceWith(form);
    // Keep the planned workout's action bar outside its scroll region. Native
    // dialogs, delegated actions and draft fields retain their existing owner.
    const controls=main.querySelector(':scope > .t1-training-controls');
    if(controls){
      const scroll=document.createElement('div');scroll.className='t1-session-scroll';
      while(main.firstChild!==controls)scroll.appendChild(main.firstChild);
      main.prepend(scroll);
      if(window.scrollY||document.documentElement.scrollTop)window.scrollTo({top:0,left:0,behavior:'instant'});
      scroll.scrollTop=Math.min(previousWorkoutScroll,Math.max(0,scroll.scrollHeight-scroll.clientHeight));
    }else if(main.querySelector('.free-exercise-card,.history-edit-workout')&&window.matchMedia?.('(max-width:719px)')?.matches&&(window.scrollY||document.documentElement.scrollTop)){
      window.scrollTo({top:0,left:0,behavior:'instant'});
    }
    const planEditor=main.querySelector('#plan-editor');
    if(planEditor){mountPlanPicker(planEditor);ui.planEditorReturn=null;}
    mountRestTimer();
    if(uniWorkoutUI)main.querySelectorAll('[data-uni-host]').forEach(host=>uniWorkoutUI.attach(host,host.dataset.uniHost,host.dataset.uniName||host.dataset.uniHost));
    if(ui.tab==='progress'&&!ui.bodyOpen)mountEvolutionCards(main);
    if(ui.tab==='nutrition'){diary.mount();moveMeals?.();}
    if(ui.tab==='share')mountSharePreview();else shareRenderVersion++;
    document.querySelectorAll('#nav [data-tab]').forEach(btn=>{
      const active=btn.dataset.tab===ui.tab||(ui.tab==='catalog'&&btn.dataset.tab==='plans')||(ui.tab==='share'&&btn.dataset.tab==='history');
      btn.classList.toggle('active',active);
      if(active) btn.setAttribute('aria-current','page'); else btn.removeAttribute('aria-current');
    });
  }
  function headline(kicker,title,desc='') {
    return `<p class="eyebrow">${esc(kicker)}</p><h1 class="page-title">${esc(title)}</h1>${desc?`<p class="lead">${esc(desc)}</p>`:''}`;
  }
  function weightForm(context='evolution') {
    const progress = E.progress(state.weights,state.settings.startWeight,state.settings.targetWeight);
    const nutrition=context==='nutrition',prefix=nutrition?'nd-':'';
    const formId=nutrition?'nd-weight-form':'weight-form';
    return '<form id="'+formId+'" class="card">'+
      '<div class="row-between"><h2 class="section-title">Registrar pesagem</h2>'+tag('kg','green')+'</div>'+
      '<div class="field-row mt-12"><div class="field"><label for="'+prefix+'new-weight">Peso atual</label><input id="'+prefix+'new-weight" name="weight" type="number" inputmode="decimal" min="30" max="350" step="0.1" value="'+esc(progress.current)+'" required /></div>'+
      '<div class="field"><label for="'+prefix+'weight-date">Data</label><input id="'+prefix+'weight-date" name="date" type="date" max="'+today()+'" value="'+today()+'" required /></div></div>'+
      '<button class="primary full mt-12" type="submit">Salvar peso</button></form>';
  }
  // Geometria original de svgs-forja/bloco-a.svg a bloco-e.svg, disponível offline.
  const blockGlyphs=Object.freeze({
    "A": "<path fill-rule=\"evenodd\" d=\"M10.45 6.4h3.1l3.75 11.2h-2.8l-.7-2.25h-3.6l-.7 2.25H6.7L10.45 6.4Zm1.55 3.15-1.08 3.55h2.16L12 9.55Z\"/>",
    "B": "<path fill-rule=\"evenodd\" d=\"M7.6 6.4h5.35c2.25 0 3.55 1.02 3.55 2.75 0 1.1-.55 1.9-1.5 2.32 1.2.38 1.9 1.3 1.9 2.68 0 2.08-1.45 3.45-3.95 3.45H7.6V6.4Zm2.6 2.1v2.25h2.35c.86 0 1.35-.42 1.35-1.12 0-.72-.49-1.13-1.35-1.13H10.2Zm0 4.3v2.7h2.65c.92 0 1.45-.48 1.45-1.35 0-.86-.53-1.35-1.45-1.35H10.2Z\"/>",
    "C": "<path d=\"M16.45 9.95h-2.7c-.24-.92-.82-1.42-1.7-1.42-1.26 0-1.95 1.18-1.95 3.47s.69 3.47 1.95 3.47c.9 0 1.48-.52 1.72-1.52h2.7c-.38 2.48-1.98 3.85-4.46 3.85-2.96 0-4.66-2.18-4.66-5.8s1.7-5.8 4.66-5.8c2.45 0 4.05 1.33 4.44 3.75Z\"/>",
    "D": "<path fill-rule=\"evenodd\" d=\"M7.6 6.4h4.55c3.1 0 4.85 2.02 4.85 5.6s-1.75 5.6-4.85 5.6H7.6V6.4Zm2.65 2.3v6.6h1.65c1.55 0 2.35-1.1 2.35-3.3s-.8-3.3-2.35-3.3h-1.65Z\"/>",
    "E": "<path d=\"M7.9 6.4h8.35l-.4 2.28H10.5v2.15h4.35l-.38 2.22H10.5v2.27h5.75l-.4 2.28H7.9V6.4Z\"/>"
});
  function setLiveIcon(isLogged=false){
    return `<svg class="forja-set-live ${isLogged?'is-logged':'is-executing'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="forja-set-live__burst" cx="12" cy="12" r="9" stroke-width="1.4"/><circle class="forja-set-live__fill" cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.26" stroke="none"/><circle class="forja-set-live__track" cx="12" cy="12" r="9" stroke-opacity="0.22"/><circle class="forja-set-live__orbit" cx="12" cy="12" r="9"/><g class="forja-set-live__live"><circle class="forja-set-live__pulse" cx="12" cy="12" r="4.6" stroke-width="1.35"/><circle class="forja-set-live__core" cx="12" cy="12" r="2.75" fill="currentColor" stroke="none"/></g><path class="forja-set-live__check" d="M8.25 12.35L10.85 15L15.85 9.35" stroke-width="2.1"/></svg>`;
  }
  function seriesBadge(index,warmup=false){
    const label=warmup?'W':'S'+(index+1);
    const tone=warmup?' is-warmup':'';
    return `<svg class="series-glyph${tone}" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.2" fill="currentColor" fill-opacity="0.16" stroke="none"/><rect x="2" y="2" width="20" height="20" rx="5.2" stroke="currentColor" stroke-width="1.6"/><g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none"><text x="12" y="16.1" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="${label.length>2?'9.4':'11.2'}" font-weight="900" letter-spacing="-0.6">${esc(label)}</text></g></svg>`;
  }
  function blockIcon(id,decorative=false){
    if(!Object.hasOwn(blockGlyphs,id))return esc(id);
    return `<svg class="block-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" ${decorative?'aria-hidden="true"':'role="img" aria-label="Bloco '+id+'"'}><rect x="2" y="2" width="20" height="20" rx="5.2" fill="currentColor" fill-opacity="0.16" stroke="none"/>
  <rect x="2" y="2" width="20" height="20" rx="5.2" stroke="currentColor" stroke-width="1.6"/>
  <g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none">
    ${blockGlyphs[id]}
  </g>
</svg>`;
  }
  function blockStatus(queue,id){
    if(queue.sideReviewRequired)return ['review','Revisão pendente',''];
    if(queue.completed.includes(id))return ['done','Feito nesta rodada','<path d="m5 12 5 5L20 6"/>'];
    if(queue.pending[0]===id)return ['next','Próximo','<path d="M4 12h16m-7-7 7 7-7 7"/>'];
    return ['pending','Pendente','<circle cx="12" cy="12" r="8"/>'];
  }
  function resumeBanner() {
    if (!ui.draft) return '';
    return `<div class="callout good"><strong>Você tem um treino em andamento.</strong>
      <p class="small mb-8">${esc(planFor(ui.draft.planId).title)} · ${esc(draftStatusText())}</p>
      <button class="button-inline" data-action="resume">Continuar treino salvo</button></div>`;
  }
  function renderReminderPanel(context='home'){
    const report=REM.assess(state,today(),remContext());
    const suggestions=report.visible;
    if(report.disabled||suggestions.length===0)return '';
    const focus=suggestions[0],rest=suggestions.slice(1);
    const actionButton=(item,label,kind,days)=>'<button type="button" class="button-inline reminder-action" data-action="'+kind+
      '" data-reminder="'+esc(item.id)+'" data-signature="'+esc(item.signature)+'"'+(days?' data-days="'+days+'"':'')+'>'+label+'</button>';
    const cards=item=>'<div class="reminder-secondary"><strong>'+esc(item.headline)+'</strong><p>'+esc(item.reason)+'</p>'+
      '<div class="reminder-actions">'+actionButton(item,'Conferir','reminder-open')+
      actionButton(item,'Lembrar depois','reminder-snooze',14)+actionButton(item,'Dispensar','reminder-dismiss')+'</div></div>';
    const sleep=focus.id==='recovery-sleep';
    return '<details class="reminder-panel home-review"><summary>'+fi(sleep?'sonoRec':'info')+
      '<strong id="reminders-title">'+esc(sleep?'Sono curto hoje':focus.headline)+'</strong><span>Revisar ›</span></summary>'+
      '<p class="small">'+esc(focus.reason)+'</p>'+
      '<div class="reminder-actions">'+actionButton(focus,'Conferir','reminder-open')+
      actionButton(focus,'Lembrar em 14 dias','reminder-snooze',14)+actionButton(focus,'Dispensar','reminder-dismiss')+'</div>'+
      '<details class="reminder-why"><summary>Por que apareceu?</summary><p>'+esc(focus.footnote)+
      ' É um lembrete de qualidade dos dados, não uma exigência ou diagnóstico.</p></details>'+
      (rest.length?'<details class="reminder-more"><summary>Outras sugestões ('+rest.length+')</summary>'+
        rest.map(cards).join('')+'</details>':'')+
      '<button type="button" class="reminder-manage" data-action="reminder-manage">Gerenciar lembretes</button></details>';
  }
  function renderReminderPreferences(){
    const report=REM.assess(state,today(),remContext());
    const current=state.reminderPrefs?.enabled!==false;
    return '<section class="card reminder-settings" aria-label="Preferências dos lembretes">'+
      '<div class="hc-toggle-row"><span class="fi-label">'+uiPairIcon('lembretes',26)+'<span>Lembretes no app</span><span class="pill '+(current?'green':'amber')+' hc-perm-active">'+(current?'● Ativados':'○ Pausados')+'</span></span>'+
      '<button type="button" class="secondary small-button" data-action="reminder-toggle" aria-pressed="'+current+'">'+(current?'Desativar':'Ativar')+'</button></div>'+
      (report.suppressed?'<p class="tiny muted mt-8 mb-0">'+report.suppressed+' sugestão(ões) adiada(s) ou dispensada(s).</p>':'')+
      '<p class="tiny muted mt-8 mb-0">Sugestões discretas de revisão. Nunca bloqueiam treinos.</p></section>'+
      notificationPanel();
  }
  // Avisos no celular: o cálculo e o desenho ficam nos módulos notification-*; aqui só a ligação.
  // `var`: save() pode chamar a fila antes de a execução chegar a estas linhas.
  var notifTimer,notifDenied,notifHeroOpen,pendingNotificationRoute;
  function queueNotificationSync(){
    if(!window.ForjaNotificationsBridge?.schedulePlan||!window.ForjaNotificationPlan)return;
    clearTimeout(notifTimer);
    notifTimer=setTimeout(()=>{
      if(loadFailure||authGateState())return;
      const plan=window.ForjaNotificationPlan;
      void window.ForjaNotificationsBridge.schedulePlan(plan.build({state,prefs:plan.load(window.localStorage),now:Date.now(),kneePending:kneeAwaiting()}));
    },500);
  }
  function notificationPanelHTML(){
    const nb=window.ForjaNotificationsBridge,plan=window.ForjaNotificationPlan;
    return window.ForjaNotificationSettings.render(plan.load(window.localStorage),{granted:nb.isGranted?.()===true,denied:notifDenied,open:notifHeroOpen});
  }
  function notificationPanel(){
    if(!window.ForjaNotificationsBridge||!window.ForjaNotificationPlan||!window.ForjaNotificationSettings)return '';
    return '<div id="notif-panel">'+notificationPanelHTML()+'</div>';
  }
  function refreshNotificationPanel(focus){
    const box=document.getElementById('notif-panel');
    if(!box)return;
    box.innerHTML=notificationPanelHTML();
    if(focus)box.querySelector(focus)?.focus({preventScroll:true});
  }
  // A permissão pode ter mudado nos ajustes do Android enquanto o app estava fora da tela.
  function refreshNotificationStatus(){
    const nb=window.ForjaNotificationsBridge;
    if(!nb?.status)return;
    const before=nb.isGranted?.();
    void nb.status().then(()=>{
      if(nb.isGranted?.()===before)return;
      if(nb.isGranted?.())notifDenied=false;
      refreshNotificationPanel();queueNotificationSync();
    });
  }
  // null quando a pessoa desligou o aviso de descanso.
  function restNotice(endAt){
    const plan=window.ForjaNotificationPlan,heroes=window.ForjaNotificationHeroes;
    if(!plan||!heroes)return {};
    const prefs=plan.load(window.localStorage);
    if(!prefs.rest)return null;
    const id=heroes.pick(prefs.hero,'rest-'+endAt,'');
    return {...heroes.render(id,'rest'),hero:heroes.byId(id).file};
  }
  function changeNotificationPrefs(action,data){
    const plan=window.ForjaNotificationPlan;
    const result=window.ForjaNotificationSettings.apply(plan.load(window.localStorage),action,data);
    if(result.error){notify(result.error);return false;}
    if(!plan.store(window.localStorage,result.prefs)){notify('Não foi possível guardar a preferência neste aparelho.');return false;}
    // Um descanso já em contagem passa a valer com a nova escolha.
    if(!result.prefs.rest)void window.ForjaNotificationsBridge.cancelRest?.();
    else if(FOCUS.restRemaining(ui.restTimer)>0)scheduleRestNotice(ui.restTimer);
    queueNotificationSync();
    return true;
  }
  function testNotificationNotice(type){
    const nb=window.ForjaNotificationsBridge,heroes=window.ForjaNotificationHeroes;
    const prefs=window.ForjaNotificationPlan.load(window.localStorage);
    const id=heroes.pick(prefs.hero,'test-'+Date.now(),''),kind=type==='meals'?'meal':type;
    void nb.testNotification({type:kind,...heroes.render(id,kind,'lunch'),hero:heroes.byId(id).file}).then(res=>{
      if(res?.status==='blocked')notify('Ative o canal desse aviso nos ajustes do Android.');
      else if(res?.status!=='shown')notify('Não foi possível mostrar o aviso de teste.');
    });
  }
  function handleNotificationAction(btn){
    const nb=window.ForjaNotificationsBridge;
    if(!nb||!window.ForjaNotificationPlan||!window.ForjaNotificationSettings)return;
    const data={...btn.dataset},action=data.action;
    if(action==='notif-hero-open'){notifHeroOpen=!notifHeroOpen;return refreshNotificationPanel('[data-action="notif-hero-open"]');}
    if(action==='notif-test')return testNotificationNotice(data.type);
    const focus='[data-action="'+action+'"]'+(data.type?'[data-type="'+data.type+'"]':'')+(data.hero?'[data-hero="'+data.hero+'"]':'');
    const commit=()=>{changeNotificationPrefs(action,data);refreshNotificationPanel(focus);};
    if(action==='notif-type'&&data.on==='true'&&nb.isGranted?.()!==true){
      void nb.requestPermission().then(res=>{
        notifDenied=res?.status!=='granted';
        if(notifDenied){refreshNotificationPanel(focus);return notify('Permissão de notificações não concedida.');}
        commit();syncNativeReminders();
      });
      return;
    }
    commit();
  }
  function stopNotificationsOfPreviousAccount(){
    const plan=window.ForjaNotificationPlan,nb=window.ForjaNotificationsBridge;
    pendingNotificationRoute='';
    if(!plan||!nb?.cancelPlan)return;
    const prefs=plan.load(window.localStorage);
    prefs.meals.enabled=prefs.recovery=prefs.routine=false;
    plan.store(window.localStorage,prefs);
    void nb.cancelPlan();
  }
  function notificationRouteBlocked(){
    if(document.querySelector('dialog[open]')||ui.editor||uniWorkoutUI?.hasUnsavedInput()||(ui.draft&&ui.draftSaveOk===false))return true;
    // O treino se salva sozinho; nas outras telas, um texto digitado e não salvo sumiria ao trocar de tela.
    return ui.tab!=='plans'&&[...screen.querySelectorAll('input,textarea')].some(el=>
      !['checkbox','radio','file'].includes(el.type)&&!el.closest('#notif-panel')&&el.value!==el.defaultValue);
  }
  function openNotificationRoute(route){
    if(!route||loadFailure)return;
    // Conta ainda não confirmada: nada de registros na tela até lá.
    if(authGateState()){pendingNotificationRoute=route;return;}
    const [kind,id]=route.split(':');
    // Já no treino em andamento: redesenhar só tiraria a pessoa do lugar.
    if(kind==='workout'&&ui.draft&&ui.tab==='plans')return;
    if(notificationRouteBlocked())return notify('Termine ou feche o que está aberto para abrir o aviso.');
    if(kind==='knee')return showHistoryRecord(id);
    ui.tab=kind==='meal'?'nutrition':kind==='routine'?'home':'plans';
    if(kind==='workout'){muayMode=false;if(ui.draft&&DATA.rotation.includes(ui.draft.planId))ui.plan=ui.draft.planId;}
    if(kind==='routine')ui.routineHidden=false;
    render();window.scrollTo(0,0);
    if(kind==='meal')diary.openTodayMeal(id);
    else if(kind==='routine')document.getElementById('routine-live')?.scrollIntoView({block:'start'});
  }
  function flushNotificationRoute(){
    if(!pendingNotificationRoute)return;
    // Depois do que a própria confirmação desenha; se ainda estiver bloqueado, volta a esperar.
    setTimeout(()=>{const route=pendingNotificationRoute;pendingNotificationRoute='';openNotificationRoute(route);},0);
  }
  function readNotificationRoute(){
    void window.ForjaNotificationsBridge?.consumeRoute?.().then(result=>openNotificationRoute(result?.route));
  }
  function syncNativeReminders(){
    const nb=window.ForjaNotificationsBridge;
    if(!nb||state.reminderPrefs?.enabled===false)return;
    const day=today(),plan=window.ForjaNotificationPlan;
    // Sem o filtro de tela bloqueada, não emite: o texto das sugestões tem dado de saúde.
    if(!plan)return;
    const preview=REM.smartSchedulePreview(state,day,new Date().getHours(),remContext());
    void nb.syncContextual(plan.lockSafe(preview,plan.load(window.localStorage)),day);
  }
  function handleReminderAction(btn){
    const action=btn.dataset.action;
    if(action==='reminder-native-permission'){
      const nb=window.ForjaNotificationsBridge;
      if(!nb)return notify('Notificações nativas disponíveis apenas no aplicativo Android.');
      void nb.requestPermission().then(res=>{
        if(res?.status==='granted'){syncNativeReminders();notify('Notificações no aparelho ativadas.');}
        else notify('Permissão de notificações não concedida.');
      });
      return;
    }
    if(action==='reminder-exact-alarm'){
      const nb=window.ForjaNotificationsBridge;
      if(!nb?.openExactAlarmSettings)return notify('Disponível apenas no aplicativo Android.');
      void nb.openExactAlarmSettings();
      return;
    }
    if(action==='reminder-toggle'){
      const result=REM.setEnabled(state.reminderPrefs,state.reminderPrefs?.enabled===false);
      if(result.error)return notify(result.error);
      const old=state.reminderPrefs;state.reminderPrefs=result.prefs;
      if(!save()){state.reminderPrefs=old;return;}
      render();notify('Preferência de lembretes salva.');return;
    }
    if(action==='reminder-open'){
      const current=REM.assess(state,today(),remContext()).visible.find(x=>x.id===btn.dataset.reminder&&x.signature===btn.dataset.signature);
      if(!current)return render();
      if(current.action==='weight'){openProgress('weight',{weightEditor:true});}
      else if(current.action==='recovery'){ui.tab='home';ui.homeRecoveryOpen=true;render();document.querySelector('.home-recovery')?.scrollIntoView({block:'start'});}
      else if(current.action==='history-knee'){ui.tab='history';render();window.scrollTo(0,0);}
      else if(current.action==='body'){ui.tab='progress';ui.evolutionView='weight';ui.bodyOpen=true;ui.bodyView='current';render();document.getElementById('body-measures-form')?.scrollIntoView({block:'start'});}
      else if(current.action==='bio'){ui.tab='progress';ui.evolutionView='weight';ui.bodyOpen=true;ui.bodyView='current';ui.bioOpen=true;render();document.querySelector('.bio-panel')?.scrollIntoView({block:'start'});}
      else{ui.tab='nutrition';render();diary.goals();if(current.action==='activity')document.querySelector('#nd-steps-panel')?.setAttribute('open','');}
      return;
    }
    const current=REM.assess(state,today(),remContext()).visible.find(x=>x.id===btn.dataset.reminder&&x.signature===btn.dataset.signature);
    if(!current)return render();
    const kind=action==='reminder-dismiss'?'dismiss':'snooze';
    const result=REM.changePreference(state.reminderPrefs,current.id,current.signature,kind,today(),Number(btn.dataset.days)||14);
    if(result.error)return notify(result.error);
    const old=state.reminderPrefs;state.reminderPrefs=result.prefs;
    if(!save()){state.reminderPrefs=old;return;}
    render();notify(kind==='dismiss'?'Sugestão dispensada.':'Sugestão adiada.');return;
  }
  function renderDailyRoutine(){
    if(ui.routineHidden)return '';
    const report=ROUTINE.status(state.dailyRoutine,today());
    if(!report.configured)return '';
    const now=new Date();
    const due=ROUTINE.dueItems(report,now.getHours()*60+now.getMinutes());
    if(!due.length)return '';
    const actions=due.map(slot=>{
      const label=slot.confirmed?'Registrado hoje':'A confirmar';
      return '<div class="routine-row"><span class="routine-icon" aria-hidden="true">'+(slot.kind==='medication'?'◈':'◇')+'</span>'+
        '<div class="routine-details"><strong>'+esc(slot.label)+'</strong><small>'+esc(slot.title)+(slot.time?' · '+slot.time:' · sem horário')+'</small></div>'+
        '<span class="routine-status">'+label+'</span>'+
        '<button type="button" class="'+(slot.confirmed?'secondary':'primary')+' routine-confirm" data-action="routine-confirm" data-slot="'+slot.id+'" aria-pressed="'+String(slot.confirmed)+'">'+
        (slot.confirmed?'Desfazer':'Registrei')+'</button></div>';
    }).join('');
    return '<section class="daily-routine card" aria-label="Rotina diária opcional">'+
      '<div class="row-between"><div><h2 class="section-title">Cuidados diários</h2></div>'+
      '<button type="button" class="button-inline" data-action="routine-hide">Ocultar nesta abertura</button></div>'+
      actions+'<div class="routine-footer"><button type="button" class="button-inline" data-action="routine-manage">'+
      'Editar rotina e horários'+'</button><details class="routine-info"><summary>Sobre</summary><p class="tiny muted">Registro voluntário. Sem mudanças automáticas nos treinos e metas. No aplicativo Android, os avisos nos horários são opcionais.</p></details></div></section>';
  }
  // Update just this region at a time boundary. Do not interrupt editors or scroll.
  function refreshRoutineCard(){
    const mount=document.getElementById('routine-live');
    if(!mount||ui.tab!=='home'||document.visibilityState==='hidden')return;
    const html=ui.routineHidden?'':renderDailyRoutine();
    if(!html&&!mount.firstElementChild)return;
    const template=document.createElement('template');template.innerHTML=html;
    if(mount.firstElementChild?.isEqualNode(template.content.firstElementChild))return;
    mount.replaceChildren(template.content);
  }
  function effectiveHeroMode(){
    const pref=state.settings?.heroMascot;
    if(['m','f','both','none'].includes(pref))return pref;
    const g=state.settings?.gender;
    return g==='feminino'?'f':g==='outro'?'both':'m';
  }
  // One profile preference for all decorative artwork. Story overrides stay local.
  function heroBadge(kind,cls,size,mode=effectiveHeroMode()){
    const paths=STICKER?.heroSources?.(kind,mode)||[];
    const images=paths.map(src=>`<img class="${cls}" src="${src}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async"/>`).join('');
    return paths.length===2?`<span class="hero-pair" aria-hidden="true">${images}</span>`:images;
  }
  window.ForjaHero=Object.freeze({badge:heroBadge});
  function renderProfileHeroCard(){
    const gender=state.settings?.gender||'';
    const hero=state.settings?.heroMascot||'auto';
    const opts=[
      ['auto','Automática','Segue o gênero'],
      ['m','Masculina','./assets/brand/forja-mascote-muaythai.webp'],
      ['f','Feminina','./assets/brand/forja-mascote-muaythai-f.webp'],
      ['both','Ambas','Dupla'],
      ['none','Sem hero','Limpo']
    ];
    return `<section class="card forja-hero-prefs mt-12" aria-labelledby="hero-prefs-title">
      <div class="pref-card-head">${uiPairIcon('identidade-visual',28)}<h2 class="section-title" id="hero-prefs-title">Identidade e visual do hero</h2></div>
      <div class="field mt-8"><label for="profile-gender">Gênero</label>
        <select id="profile-gender" data-action="profile-gender-change">
          <option value="" ${gender===''?'selected':''}>Não informar</option>
          <option value="masculino" ${gender==='masculino'?'selected':''}>Masculino</option>
          <option value="feminino" ${gender==='feminino'?'selected':''}>Feminino</option>
          <option value="outro" ${gender==='outro'?'selected':''}>Outro / Prefiro não dizer</option>
        </select>
      </div>
      <div class="field mt-12"><span class="tiny muted" style="display:block;margin-bottom:6px">Versão da ilustração do hero</span>
        <div class="forja-hero-grid" role="group" aria-label="Versão da ilustração do hero">
          ${opts.map(([val,lbl,meta])=>`<button type="button" class="forja-hero-option${hero===val?' is-selected':''}" data-action="hero-mascot-select" data-value="${val}" aria-pressed="${hero===val}">${
            meta.startsWith('./')?`<img src="${meta}" alt="" width="30" height="30" loading="lazy" decoding="async">`:
            val==='both'?`<span class="forja-hero-duo" aria-hidden="true"><img src="./assets/brand/forja-mascote-muaythai.webp" alt="" width="22" height="22"><img src="./assets/brand/forja-mascote-muaythai-f.webp" alt="" width="22" height="22"></span>`:
            val==='none'?`<span class="forja-hero-none" aria-hidden="true">—</span>`:`<span class="forja-hero-none" aria-hidden="true">A</span>`
          }<strong>${lbl}</strong></button>`).join('')}
        </div>
      </div>
      <p class="tiny muted mt-8 mb-0">Salvo apenas neste aparelho. Você pode ocultar o hero a qualquer momento.</p>
    </section>`;
  }
  function renderDailyRoutineSettings(){
    const archive=ROUTINE.normalize(state.dailyRoutine);
    const fields=archive.slots.map(slot=>{
      const title=ROUTINE.meta[slot.id].title;
      const slug=slot.id==='medication'?'medicamento':'suplemento';
      return '<details class="hc-subfold mt-12"><summary><span class="ui-fold-head">'+uiPairIcon(slug,24)+'<span>'+(slot.label?esc(slot.label):'Adicionar · '+title)+'</span></span></summary><fieldset class="routine-config-item"><legend>'+title+'</legend>'+
        '<label for="routine-'+slot.id+'-label">Nome</label>'+
        '<input id="routine-'+slot.id+'-label" name="'+slot.id+'Label" maxlength="80" placeholder="'+
          (slot.id==='medication'?'Nome do medicamento prescrito':'Nome do suplemento')+'" value="'+esc(slot.label)+'">'+
        '<label for="routine-'+slot.id+'-time">Horário de referência (opcional)</label>'+
        '<input id="routine-'+slot.id+'-time" type="time" name="'+slot.id+'Time" value="'+esc(slot.time)+'">'+
        '<label class="routine-check"><input type="checkbox" name="'+slot.id+'Active" '+(slot.active?'checked':'')+'> Incluir na rotina</label></fieldset></details>';
    }).join('');
    const customList=Array.isArray(archive.customItems)?archive.customItems:[];
    const customHtml=customList.map(item=>'<div class="routine-custom-row"><span><strong>'+esc(item.label)+'</strong><small class="muted"> · '+esc(item.time||'Sem horário')+'</small></span><button type="button" class="ghost small-button" data-action="routine-remove-custom" data-id="'+esc(item.id)+'">Remover</button></div>').join('');
    const present=archive.enabled;
    const todayRows=ROUTINE.status(archive,today()).items.map(item=>'<div class="routine-log"><span>'+esc(item.label)+' · '+esc(item.time||'Sem horário')+'</span><button type="button" class="secondary" data-action="routine-confirm" data-slot="'+item.id+'">'+(item.confirmed?'Desfazer':'Registrei')+'</button></div>').join('');
    return '<section class="card routine-settings" id="routine-settings">'+
      '<p class="small muted">Cada pessoa configura seus próprios itens (medicamento, suplemento ou lembrete pessoal). A confirmação é manual e os dados ficam neste dispositivo.</p>'+
      (todayRows?'<h3>Hoje</h3>'+todayRows:'')+
      '<form id="daily-routine-form">'+fields+'<button class="primary full mt-12" type="submit">Salvar configuração</button></form>'+
      '<details class="hc-subfold mt-12"'+(customList.length?' open':'')+'><summary><span class="ui-fold-head">'+uiPairIcon('lembrete-personalizado',24)+'<span>Lembretes personalizados ('+customList.length+'/10)</span></span></summary><div class="hc-subfold-body">'+
      (customHtml||'<p class="tiny muted">Nenhum lembrete personalizado ainda. Adicione itens específicos da sua rotina.</p>')+
      '<div class="routine-custom-add mt-8"><input id="routine-custom-label" type="text" maxlength="80" placeholder="Ex.: Água, vitamina D, alongamento"/><input id="routine-custom-time" type="time" aria-label="Horário do lembrete"/><button type="button" class="secondary small-button" data-action="routine-add-custom">Adicionar</button></div></div></details>'+
      (ROUTINE.status({...archive,enabled:true},today()).items.length?
        '<button class="secondary full mt-12" type="button" data-action="routine-enable">'+
        (present?'Desativar cartão de rotina':'Ativar cartão de rotina')+'</button>':'')+
      '<p class="tiny muted">No aplicativo Android, você pode ligar avisos nos horários definidos. Não há indicação de doses perdidas. Você pode remover registros de hoje com Desfazer.</p></section>';
  }
  function saveDailyRoutineSettings(form){
    const values=new FormData(form);
    const configuration={};
    for(const id of ROUTINE.IDS){
      configuration[id]={label:String(values.get(id+'Label')||''),time:String(values.get(id+'Time')||''),active:values.has(id+'Active')};
    }
    const result=ROUTINE.configure(state.dailyRoutine,configuration,today());
    if(result.error)return notify(result.error);
    const previous=state.dailyRoutine;state.dailyRoutine=result.archive;
    if(!save()){state.dailyRoutine=previous;return;}
    delete form.dataset.prefDirty;render();notify('Configuração salva neste aparelho.');
  }
  function handleDailyRoutineAction(btn){
    const action=btn.dataset.action;
    if(action==='routine-hide'){ui.routineHidden=true;render();return;}
    if(action==='routine-show'){ui.routineHidden=false;render();return;}
    if(action==='routine-manage'){ui.tab='settings';render();openSettingsSection('#routine-settings');return;}
    if(action==='routine-enable'){
      const result=ROUTINE.setEnabled(state.dailyRoutine,ROUTINE.normalize(state.dailyRoutine).enabled===false);
      if(result.error)return notify(result.error);
      const previous=state.dailyRoutine;state.dailyRoutine=result.archive;
      if(!save()){state.dailyRoutine=previous;return;}
      ui.routineHidden=false;render();notify('Preferência da rotina salva.');return;
    }
    if(action==='routine-add-custom'){
      const lbl=document.getElementById('routine-custom-label')?.value||'';
      const tm=document.getElementById('routine-custom-time')?.value||'';
      const result=ROUTINE.addCustom(state.dailyRoutine,lbl,tm);
      if(result.error)return notify(result.error);
      const previous=state.dailyRoutine;state.dailyRoutine=result.archive;
      if(!save()){state.dailyRoutine=previous;return;}
      render();notify('Lembrete personalizado adicionado.');return;
    }
    if(action==='routine-remove-custom'){
      const result=ROUTINE.removeCustom(state.dailyRoutine,btn.dataset.id);
      if(result.error)return notify(result.error);
      const previous=state.dailyRoutine;state.dailyRoutine=result.archive;
      if(!save()){state.dailyRoutine=previous;return;}
      render();notify('Lembrete removido.');return;
    }
    if(action==='routine-confirm'){
      const result=ROUTINE.toggleRecord(state.dailyRoutine,btn.dataset.slot,today(),new Date().toISOString());
      if(result.error)return notify(result.error);
      const previous=state.dailyRoutine;state.dailyRoutine=result.archive;
      if(!save()){state.dailyRoutine=previous;return;}
      const inHome=ui.tab==='home';
      if(inHome)refreshRoutineCard();else render();
      const next=inHome?document.querySelector('.routine-confirm')||document.querySelector('[data-tab="home"]'):
        document.querySelector('#routine-settings [data-slot="'+btn.dataset.slot+'"]');
      next?.focus({preventScroll:true});
      notify(result.confirmed?'Registrado. Para desfazer, abra Ajustes › Rotina diária.':'Confirmação desfeita.');return;
    }
  }
  // Shared visual summary for the watch disclosure and history. Missing
  // measurements stay absent; a typed activity count is never a set count.
  function trainingStats({sessions,id,count,activity=false,minutes,kcal,bpm}){
    if(id){
      const isMuay=id.startsWith('muay:');
      const rows=isMuay?state.muay.sessions:state.sessions;
      const row=rows.find(x=>String(x.id)===id.slice(id.indexOf(':')+1));
      if(row&&!id.startsWith('cardio:')){
        activity=isMuay||CARDIO.isStandalone(row);
        count=isMuay?row.activities.length:activity?CARDIO.summarize(row.cardio).entries.length:row.entries.length;
      }
    }
    const metrics=[];
    const add=(icon,label,value,unit='')=>{
      if(!Number.isFinite(value)||value<=0)return;
      metrics.push('<span class="training-stat stat-'+icon+'">'+fi(icon,'fi-sm')+
        '<span><span class="training-stat-label">'+label+'</span><b>'+fmt(Math.round(value))+(unit?' '+unit:'')+'</b></span></span>');
    };
    add('dumbbell','Treinos',sessions);
    add('clock','Duração',minutes,'min');
    add(activity?'activity':'layers',activity?'Atividades':'Exercícios',count);
    add('heartPulse','FC média',bpm,'bpm');
    add('flame',sessions?'Gasto nos treinos':'Gasto total',kcal,'kcal');
    if(!metrics.length)return '';
    return '<span class="training-stats"'+(sessions||kcal||bpm?' data-hc3-private':'')+'>'+metrics.join('')+'</span>';
  }
  const seriesCountIcon=()=>'<svg class="series-glyph series-glyph-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.2" fill="currentColor" fill-opacity="0.16" stroke="none"/><rect x="2" y="2" width="20" height="20" rx="5.2" stroke="currentColor" stroke-width="1.6"/><g transform="translate(12 12) skewX(-12) translate(-12 -12)" fill="currentColor" stroke="none"><text x="12" y="16.4" text-anchor="middle" font-family="Inter,ui-sans-serif,system-ui,sans-serif" font-size="12.6" font-weight="900">S</text></g></svg>';
  function historyMetric(icon,value,label,privateValue=false){
    const text=value??'—';
    if(privateValue)return '<span class="lifting-metric private-stat">'+icon+'<span data-hc3-private role="img" aria-label="'+esc(label+': '+text)+'">'+esc(text)+'</span><span class="metric-placeholder" aria-label="'+esc(label)+' indisponível">—</span></span>';
    return '<span class="lifting-metric" role="img" aria-label="'+esc(label+': '+(value??'indisponível'))+'">'+icon+esc(text)+'</span>';
  }
  function workoutHistorySummary(session,cardio,cardioOnly,kneePrompt,records){
    const free=FREE.isFree(session);
    const title=cardioOnly?'Somente cardio':free?'Treino livre':planFor(session.planId).title;
    const mark=cardioOnly?fi('activity'):free?emblem('treinoLivre',26):blockIcon(session.planId);
    const effort=({leve:'Leve',normal:'Moderado',intenso:'Intenso'})[session.energy];
    const sensor=window.ForjaHealthSessionUI?.get()?.sessionSummary?.('workout:'+session.id,session.day);
    const elapsed=session.blockTiming?.elapsed;
    const minutes=sensor?.minutes??(cardioOnly?cardio.totalMinutes:
      Number.isFinite(elapsed)&&elapsed>0?Math.max(1,Math.round(elapsed/60)):null);
    const worked=cardioOnly?[]:session.entries.filter(entry=>entryHasConfirmedWork(entry,session));
    const sets=worked.reduce((sum,entry)=>sum+(hasSideSeries(entry)?window.ForjaUnilateralEntry.counts(entry,'saved').logicalWorkSlots:E.workSets(entry).length),0);
    const duration=historyMetric(fi('clock'),minutes>0?fmt(Math.round(minutes))+' min':null,'Duração',!!sensor?.minutes);
    const energy=historyMetric(fi('flame'),Number.isFinite(sensor?.kcal)&&sensor.kcal>0?fmt(Math.round(sensor.kcal))+' kcal':null,'Calorias',!!sensor?.kcal);
    const metrics=cardioOnly?[duration,historyMetric(fi('activity'),cardio.entries.length,'Atividades'),energy]:[
      duration,historyMetric(fi('dumbbell'),worked.length,'Exercícios'),
      historyMetric(seriesCountIcon(),sets,'Séries efetivas'),energy,
      historyMetric(fi('prRecorde'),records?.prs?.length,'Recordes pessoais')
    ];
    const pair=cardioOnly?null:PR?.comparableSession?.(session,state.sessions,state.exercises);
    const change=pair?(pair.after/pair.before-1)*100:null;
    const date=new Date(session.day+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short',year:'numeric'});
    const regions=new Map();
    for(const entry of worked){
      const region=planRegions[ANATOMY?.describe(entry.id)?.main?.[0]]||exerciseFor(entry.id)?.muscle||'Outros';
      if(!regions.has(region))regions.set(region,entry);
    }
    const previews=[...regions].slice(0,3).map(([region,entry])=>{
      const caption=worked.length===1?(exerciseFor(entry.id)?.name||entry.id):region;
      return '<span><span aria-hidden="true">'+(ANATOMY?.thumbnail(entry.id)||fi('dumbbell'))+'</span>'+esc(caption)+'</span>';
    });
    if(regions.size>3)previews.push('<b>+'+(regions.size-3)+'</b>');
    if(cardioOnly)for(const item of cardio.entries){
      previews.push('<span>'+ (emblem(cardioEmblemKey(item.type),24)||fi('activity'))+esc(CARDIO.label(item.type))+'</span>');
    }
    return `<summary class="history-summary lifting-summary">
      <span class="lift-heading">${mark}<span><strong>${esc(title)}</strong>
        <time datetime="${esc(session.day)}">${esc(date)}${effort?' · '+esc(effort):''}</time></span><i class="lift-arrow" aria-hidden="true"></i></span>
      <span class="lift-stats${cardioOnly?' cardio':''}">${metrics.join('')}</span>
      ${!cardioOnly&&records?.totalVolume>0?`<span class="lift-volume">
        <button type="button" data-action="history-volume" aria-label="Volume total: ${fmt(records.totalVolume)} kg. Ver cálculo" aria-expanded="false">${fi('carga')}${fmt(records.totalVolume)} kg ${fi('info')}</button>
        ${pair?'<span class="lift-delta">'+(change<0?'↘ ':change>0?'↗ ':'')+fmt(Math.abs(change))+'%</span>':''}
      </span><span class="lift-explanation" hidden>Volume total: soma de carga × repetições nas séries efetivas com carga. ${pair?'Variação nos exercícios em comum com '+dateBR(pair.day)+' do mesmo bloco: '+fmt(pair.before)+' → '+fmt(pair.after)+' kg. '+pair.names.map(esc).join(' · '):'Sem sessão anterior comparável.'}</span>`:''}
      ${previews.length?`<span class="lifting-preview">${previews.join('')}</span>`:''}
      ${session.afterMuayId?'<span class="lifting-note">Após Muay Thai</span>':''}
      ${kneePrompt?'<span class="lifting-note">'+fi('joelhoAlerta','fi-sm')+' Avaliar joelho</span>':''}
    </summary>`;
  }

  // The daily strip and manual step form share the existing save contract.
  function homeStepsCard(){
    const day=today(),current=(state.activitySteps||[]).find(row=>row.date===day);
    const autoSteps=current?.source==='health-connect'||window.ForjaHealthSessionUI?.get()?.isStepsAutoConnected?.()===true;
    const energy=window.ForjaHealthSessionUI?.get()?.dailyEnergySummary?.(day)||null;
    const stepsText=current?fmt(current.steps)+' passos':'— passos';
    const kcalRounded=energy&&Number.isFinite(Number(energy.totalKcal))?Math.round(Number(energy.totalKcal)):null;
    const kcalText=kcalRounded!=null?fmt(kcalRounded)+' kcal':'— kcal';
    const kcalHtml=kcalRounded!=null?`${fmt(kcalRounded)}<span class="val-unit"> kcal</span>`:`—<span class="val-unit"> kcal</span>`;
    const energyLabel=energy&&!energy.fullDay?'Calorias ativas':'Gasto de hoje';
    const strip=`<section class="home-activity-strip" aria-label="Passos e calorias gastas hoje">
      <button type="button" class="home-strip-item" data-action="progress-open-training" data-section="progress-steps-title" aria-label="Passos de hoje: ${esc(stepsText)}. Ver evolução">${fi('footprints')}<strong class="home-steps-total">${current?fmt(current.steps):'—'}</strong></button>
      <span class="home-strip-divider" aria-hidden="true"></span>
      <button type="button" class="home-strip-item" data-action="home-energy-toggle" aria-expanded="${!!ui.homeEnergyOpen}" aria-controls="home-energy-info" ${energy?'data-hc3-private':''} aria-label="${energyLabel}: ${esc(kcalText)}. Ver informações">${fi('flame')}<strong class="home-energy-total">${kcalHtml}</strong>${fi('info','fi-sm')}</button>
    </section>`;
    const energyDetail=`<div id="home-energy-info" class="home-energy-drawer" ${energy?'data-hc3-private':''} ${ui.homeEnergyOpen?'':'hidden'}>
      ${ui.homeEnergyOpen&&energy?`<ul class="mini-list">${energy.items.map(it=>
        `<li class="home-energy-row"><span>${esc(it.label)}${it.minutes?' · '+fmt(it.minutes)+' min':''}</span><strong>${fmt(it.kcal)} kcal</strong></li>`).join('')}
        ${energy.fullDay&&Number.isFinite(energy.activeKcal)?`<li class="home-energy-row">Ativas (já incluídas)<strong>${fmt(energy.activeKcal)} kcal</strong></li>`:''}</ul>
        <p>${energy.fullDay?'Estimativa desde a meia-noite, com repouso e atividade. A cobertura pode ser parcial.':'Só atividade física. O total com repouso está indisponível.'}</p>
        <small>Health Connect${energy.readAt?' · Leitura às '+new Date(energy.readAt).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):''}</small>`:
        'Sem leitura de calorias hoje.'+(window.ForjaHealthSessionUI?.get()?'<button type="button" class="button-inline" data-action="top-settings-health">Abrir Saúde</button>':'')}
    </div>`;
    const manualForm=autoSteps?'':`<div class="card home-steps-quick home-steps-manual" aria-label="Registrar passos manualmente">${NUI.stepEditor(state.activitySteps,day,'home')}</div>`;
    return '<div class="home-activity-card">'+strip+energyDetail+renderActiveWeek(day)+'</div>'+(window.ForjaHealthSessionUI?.get()?.renderTrainingTotals?.(day,trainingStats)||'')+manualForm;
  }
  function saveHomeSteps(form){
    const fd=new FormData(form),date=String(fd.get('date')||''),count=String(fd.get('steps')||'').trim();
    const old=(state.activitySteps||[]).find(row=>row.date===date);
    if(old?.source==='health-connect'&&!confirm('Substituir o registro do Health Connect por um total manual nesta data?'))return;
    const out=NUI.stepResult(state.activitySteps,date,count,today());
    if(out.error)return notify(out.error);
    if(!commitActivitySteps(out.items))return notify('Não foi possível salvar os passos. O histórico foi preservado.');
    const inProgress=ui.tab==='progress',scroll=window.scrollY;
    render();if(inProgress){document.querySelector('#progress-steps-editor')?.setAttribute('open','');window.scrollTo(0,scroll);}
    notify('Passos registrados para '+dateBR(date)+'.');
  }
  // Home reads the same recorded subtotal and accepted target as the diary.
  // Unknown energy is never represented as zero or as a complete day's intake.
  function renderHomeNutrition(){
    const date=today(),archive=state.nutrition;
    const {totals,external}=NUI.diaryView(archive,date);
    const privateAttr=external.some(row=>row.date===date)?' data-hc3-private':'';
    const base=window.ForjaNutritionGoals.active(archive.settings,date);
    const adjusted=window.ForjaEnergyBalance?.planForDay(archive,state,date);
    const goal=(adjusted&&base?adjusted.values:base?.values)?.energyKcal;
    const kcal=totals.totals.energyKcal,quality=totals.counts.energyKcal;
    const kcalRound=kcal==null?null:Math.round(kcal),goalRound=goal>0?Math.round(goal):null;
    const valueHtml=totals.mealsRecorded?(kcalRound==null?'Sem kcal':`<b>${esc(fmt(kcalRound))}</b><span class="val-unit">${goalRound?' / '+esc(fmt(goalRound)):''} kcal</span>`):'<b>Sem registros hoje</b>';
    const protein=totals.totals.proteinG;
    const proteinHtml=protein==null?(goalRound?'':'Sem meta'):'<span class="home-protein-chip" title="Proteínas">'+fi('macroProteina','fi-sm')+'<span>'+esc(fmt(Math.round(protein*10)/10))+'<span class="val-unit"> g proteína</span></span></span>';
    const partialHtml=quality.unknown&&kcal!=null?' · parcial':'';
    const progress=kcal!=null&&goal>0?Math.max(0,Math.min(100,kcal/goal*100)):null;
    if(!totals.mealsRecorded){
      const emptyTarget=goal>0?'Meta: '+fmt(goal)+' kcal':'';
      return '<button type="button" class="home-muay-link home-nutrition-link home-nutrition-empty" data-action="nutrition-open" data-home-today="true" aria-label="Registrar alimentação" aria-describedby="home-nutrition-info">'+
        '<span class="home-row-head">'+(heroBadge('alimentacao','home-nutrition-mascot',44))+'<span class="home-nutrition-body"><strong>Comeu algo?</strong><span id="home-nutrition-info">'+(emptyTarget?'<small>'+esc(emptyTarget)+'</small>':'')+'</span>'+
        (archive.draft?'<small class="home-nutrition-draft">Refeição em rascunho</small>':'')+
        '</span></span><span class="forja-plus-badge" aria-hidden="true">+</span></button>';
    }
    return '<button type="button" class="home-muay-link home-nutrition-link" data-action="nutrition-open" data-home-today="true" aria-label="Registrar alimentação" aria-describedby="home-nutrition-info">'+
      '<span class="home-row-head">'+fiBadge('utensils','amber')+'<span class="home-nutrition-body"><strong>Alimentação</strong><span id="home-nutrition-info"'+privateAttr+'>'+valueHtml+'<small class="home-nutrition-sub">'+proteinHtml+partialHtml+'</small></span>'+
      (progress===null?'':'<span class="home-nutrition-track"'+privateAttr+' aria-hidden="true"><span style="width:'+progress.toFixed(1)+'%"></span></span>')+
      (archive.draft?'<small class="home-nutrition-draft">Refeição em rascunho</small>':'')+
      '</span></span><span class="forja-plus-badge" aria-hidden="true">+</span></button>';
  }
  function renderHomeWeight(compact=false){
    const latest=PLANNER.latestWeight(state,today());
    const observed=latest&&!latest.reference;
    const synced=observed&&state.weights.some(w=>w.date===latest.date&&w.source==='health-connect'&&Number(w.weight)===latest.weight);
    const subHtml=observed?`${esc(fmt(latest.weight))}<span class="val-unit"> kg</span>${compact?'':synced?' · Health Connect':' · '+esc(dateBR(latest.date))}`:(compact?'Registrar':'Sem pesagem registrada');
    return '<button type="button" class="home-muay-link home-weight-link'+(compact?' home-pair-tile':'')+'" data-action="home-weight-open" aria-label="Registrar pesagem">'+
      '<span class="home-row-head">'+fiBadge('scale','blue')+'<span><strong>Peso</strong><small class="home-weight-current'+(observed?'':' is-prompt')+'">'+subHtml+'</small></span></span>'+
      (compact?'':'<span class="forja-plus-badge" aria-hidden="true">+</span>')+'</button>';
  }
  function renderActiveWeek(day){
    const dates=window.ForjaWeeklyPlanner?.weekDates(day)||[];
    const strength=new Set(),cardio=new Set();
    for(const session of state.sessions){
      if(!dates.includes(session.day))continue;
      const standalone=CARDIO.isStandalone(session);
      if(!standalone)strength.add(session.day);
      if(standalone||CARDIO.summarize(session.cardio).totalMinutes>0)cardio.add(session.day);
    }
    const muay=new Set(state.muay.sessions.map(s=>s.day));
    return '<div class="active-week" role="group" aria-label="Atividades da semana">'+dates.map((date,i)=>{
      const activities=[
        strength.has(date)&&['Musculação',fi('dumbbell')],
        muay.has(date)&&['Muay Thai',emblem('guardaCruzada',18)],
        cardio.has(date)&&['Cardio',emblem('inicioCardio',18)]
      ].filter(Boolean);
      const kinds=activities.map(([label])=>label);
      const label=dateBR(date)+' · '+(kinds.join(' e ')||(date>day?'Futuro':'Sem registros'));
      return '<button type="button" data-action="week-day" data-date="'+date+'" aria-label="'+esc(label)+'" '+
        (date===day?'aria-current="date" ':'')+(date>day?'disabled':'')+'><span>'+['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'][i]+'</span><b>'+
        (activities.slice(0,activities.length>2?1:2).map(([,icon])=>icon).join('')+(activities.length>2?'<span class="week-more" aria-hidden="true">+</span>':'')||date.slice(8))+'</b></button>';
    }).join('')+'</div>';
  }
  function renderHome() {
    const next=getNext(),display=nextDisplay(next);
    const available=resolveEffectivePlan()?.blocks;
    const missing=next.id&&available&&!available.some(b=>b.id===next.id);
    const plan=next.id&&!missing?planFor(next.id):null;
    if(missing){
      display.step='FICHA VIGENTE';
      display.title='Escolha um bloco disponível';
      display.badge=available.map(b=>b.id).join(' · ');
      display.actionLabel='Ver ficha vigente';
    }
    const pending=dueKnee(),check=checkin();
    const checkLabel=check?.energy?({'baixa':'Pouca energia','boa':'Bem recuperado','normal':'Energia normal'}[check.energy]||'Parcial'):check?'Parcial':'Informar';
    const block=ui.draft?planFor(ui.draft.planId):null;
    const sleep=HEALTH.metricHistory(state,'sleep',today())[0];
    const sleepToday=sleep?.date===today()?HEALTH.sleepSummary(sleep):null;
    const cloudBanner=window.ForjaAuthUI?.renderHomeBanner?.(cloudSync?.getSnapshot?.())||'';
    return `<header class="home-day-heading"><h1 class="page-title">Hoje</h1><time datetime="${today()}">${esc(new Date(today()+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short',day:'numeric',month:'short',year:'numeric'}))}</time></header>
      <section class="home-primary home-primary-compact card" aria-labelledby="home-primary-title">
        <div class="home-primary-head"><div class="home-primary-titles"><span class="home-step-label">${ui.draft?'EM ANDAMENTO':display.step}</span>
          <h2 id="home-primary-title">${ui.draft?esc(block.title):plan?esc(plan.title):esc(display.title)}</h2></div>
          ${ui.draft?(FREE.isFree(ui.draft)?tag('Treino livre','green'):`<span class="home-block-ico" role="img" aria-label="Bloco ${esc(ui.draft.planId)}">${blockIcon(ui.draft.planId)}</span>`):plan&&!next.rest&&!missing?`<span class="home-block-ico" role="img" aria-label="Bloco ${esc(next.id)}">${blockIcon(next.id)}</span>`:tag(display.badge,!next.rest?'green':'amber')}</div>
        ${ui.draft||next.rest?`<p class="home-primary-summary">${ui.draft?'Sessão iniciada. Continue de onde parou.':esc(display.summary)}</p>`:''}
        ${(()=>{
          const weekDone=SHARE?.weekDays?.(state,today())??0;
          const available=state.weeklyAvailability?.[window.ForjaWeeklyPlanner.weekDates(today())[0]];
          const weekGoal=available?new Set([...available.availableDays,...available.muayDays]).size:0;
          if(!weekGoal)return '';
          return `<div class="home-week-consistency" aria-label="Constância semanal: ${weekDone} de ${weekGoal} dias disponíveis"><span>Semana: <strong>${weekDone}/${weekGoal}</strong></span><div class="home-week-track"><span style="width:${Math.min(100,Math.round(weekDone/weekGoal*100))}%"></span></div></div>`;
        })()}

        ${next.rest&&!ui.draft?`<p class="home-rest-reason">${esc(next.reason)}</p>`:''}
        ${ui.draft?`<button class="primary full home-main-action btn-with-icon" data-action="resume">${fi('dumbbell')}<span>Continuar treino</span></button>`:
          plan?`<button class="primary full home-main-action btn-with-icon" data-action="start" data-plan="${next.id}" aria-label="Iniciar treino ${next.id}">${fi('startTrain')}<span>Iniciar treino</span></button>`:
          `<button class="secondary full home-main-action" data-action="${display.action==='history'?'history-review':'navigate'}" data-to="${display.action}">${esc(display.actionLabel)}</button>`}
        <div class="home-secondary-actions home-activity-chips">
          <button class="button-inline home-chip-btn" data-action="navigate" data-to="plans" aria-label="Escolher outro bloco">${fi('otherBlocks','fi-sm')}<span>Outro bloco</span></button>
          <button class="button-inline home-chip-btn" data-action="open-muay">${emblem('guardaCruzada',26)}<span>${state.muay.draft?'Continuar Muay':'Muay Thai'}</span></button>
          <button class="button-inline home-chip-btn" data-action="free-start">${emblem('treinoLivre',26)}<span>Treino livre</span></button>
        </div>
        ${!ui.draft&&!next.rest&&!missing?(()=>{const hs=HEALTH?.recoverySignals?.(state,today());return `<details class="home-reason home-reason-compact"><summary aria-label="Por que este treino?">${fi('info')}</summary>${plan?.subtitle?`<p>${esc(plan.subtitle)}</p>`:''}<p>${esc(next.reason)}</p>${hs?.reasons?.length?`<p class="small muted" data-health-reason>Health Connect · ${esc(hs.reasons.join(' '))}</p>`:''}</details>`;})():''}
      </section>
      ${cloudBanner}
      <section class="home-task-section" aria-labelledby="home-daily-records">
        <div class="home-task-heading-row"><h2 id="home-daily-records" class="home-task-heading">Atividade</h2><button type="button" class="home-health-shortcut btn-with-icon" data-action="top-settings-health" aria-label="Abrir Saúde e atividade">${fi('heartPulse','fi-sm')}<span>Saúde</span></button></div>
        ${homeStepsCard()}
        ${homeRecoveryHero()}
        <div class="home-food-card">${renderHomeNutrition()}${NUI.homeMealActions(state.nutrition)}${diary.homeClosing()}</div>
        <div class="home-pair-row">
          ${renderHomeWeight(true)}
          <details class="home-recovery home-recovery-tile" ${ui.homeRecoveryOpen?'open':''}>
            <summary><span class="home-row-head">${fiBadge('sonoRec','green')}<span><strong>${sleepToday?'Sono':'Recuperação'}</strong><small${sleepToday?'':' class="is-prompt"'}>${sleepToday?sleepDuration(sleepToday.sleepMinutes??sleepToday.sessionMinutes):esc(checkLabel)}</small></span></span></summary>
            <div class="home-recovery-body"><span data-health-sleep>${renderSleepContext()}</span>${renderRecoveryCheckin()}</div>
          </details>
        </div>
        <div id="routine-live" aria-live="polite">${renderDailyRoutine()}</div>
      </section>
      ${pending.length?`<div class="callout warn home-pending"><div class="home-row-head">${fiBadge('joelhoAlerta','amber')}<div><strong>Avaliação do joelho</strong>
        <p>${pending.length} ${pending.length===1?'treino pendente':'treinos pendentes'} após 24 h</p></div></div>
        <button class="button-inline" data-action="history-knee" aria-label="Avaliar no histórico">Avaliar <span aria-hidden="true">›</span></button></div>`:''}
      ${window.ForjaConsultiveUI?.renderHomePending?.(state,today())||''}
      ${renderReminderPanel('home')}
      ${!ROUTINE.status(state.dailyRoutine,today()).configured?`<button class="button-inline home-routine-setup" data-action="routine-manage">Configurar rotina diária (opcional)</button>`:''}`;
  }
  function catalogContext(){
    return ui.draft && ['replace','add','extra'].includes(ui.catalogContext)
      ?ui.catalogContext:'browse';
  }
  function leaveSessionCatalog(){
    ui.tab='plans';ui.catalogContext='browse';ui.catalogSourceId=null;
    ui.catalogDetailId=null;ui.catalogConfirmId=null;
    render();window.scrollTo(0,0);
  }
  function openSessionCatalog(context='add',sourceId=null){
    if(!ui.draft||!['replace','add','extra'].includes(context))return false;
    if(sourceId&&!Object.hasOwn(ui.draft.entries||{},sourceId))return false;
    if(context==='replace'&&sourceId&&F.hasRecordedReps(ui.draft.entries[sourceId]))
      return notify('Este exercício tem repetições registradas. Ele não pode ser substituído sem preservar esses dados.');
    ui.catalogContext=context;ui.catalogSourceId=context==='replace'?(sourceId||null):null;
    ui.catalogDetailId=null;ui.catalogConfirmId=null;ui.catalogSearch='';ui.catalogGroup='all';ui.catalogStyle='all';ui.catalogLimit=12;
    ui.tab='catalog';ui.editor=null;render();window.scrollTo(0,0);return true;
  }
  function sessionAdvice(mode){
    if(!ui.draft)return {recommendations:[],message:'',caution:'',basis:''};
    const choices=F.options(state.exercises,ui.draft);
    const analysis=DOSE.analyze({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      exercises:state.exercises,draft:ui.draft,settings:state.settings,today:today()});
    return ADVICE.suggest({options:choices,draft:ui.draft,exercises:state.exercises,
      strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      settings:state.settings,today:today(),dose:DOSE,mode:mode==='extra'?'extra':'replacement',analysis});
  }
  function eligibleExtraIds(){
    return sessionAdvice('extra').recommendations
      .filter(item=>item.kind==='extra-exercise'&&item.sourceId).map(item=>item.id);
  }
  function renderCatalogContext(inDetail=false){
    const mode=catalogContext();if(mode==='browse')return '';
    const source=ui.catalogSourceId&&ui.draft.entries[ui.catalogSourceId];
    const alternatives=CSESSION.sourceOptions(ui.draft);
    const summary=mode==='replace'?'Escolha uma alternativa para substituir um exercício não realizado.':
      mode==='extra'?'Acréscimo opcional com recomendação de recuperação; no máximo um.':
      'Inclua um movimento só nesta sessão, sem alterar sua ficha.';
    const advice=sessionAdvice(mode);
    const shown=mode==='replace'
      ?advice.recommendations.filter(item=>item.referenceId===ui.catalogSourceId)
      :mode==='extra'?advice.recommendations.filter(item=>item.kind==='extra-exercise'):[];
    const recommendations=shown.map(item=>'<article class="catalog-suggestion">'+
      '<div class="catalog-recommend-heading"><strong>'+esc(item.name)+'</strong>'+
      '<span class="catalog-recommend-tag">'+(mode==='extra'?'Uma série opcional':'Alternativa')+'</span></div>'+
      '<p class="small">'+esc(item.reason)+'</p>'+
      '<button type="button" class="secondary catalog-view-button" data-action="catalog-view" data-ex="'+esc(item.id)+'">Ver detalhes</button></article>').join('');
    return '<section class="card catalog-session-context" aria-label="Catálogo da sessão">'+
      '<div class="row-between"><h2>Escolher exercício para esta sessão</h2>'+
      '<button type="button" class="button-inline" data-action="catalog-return-session">Voltar ao treino</button></div>'+
      '<div class="catalog-session-modes" role="group" aria-label="O que deseja fazer">'+
      [['replace','Substituir'],['add','Adicionar'],['extra','Tenho energia extra']].map(([key,label])=>
        '<button type="button" data-action="catalog-session-mode" data-mode="'+key+'" aria-pressed="'+(mode===key)+'" class="'+(mode===key?'selected':'')+'">'+label+'</button>').join('')+'</div>'+
      '<p class="small muted">'+esc(summary)+'</p>'+
      (mode==='replace'?'<div class="field"><label for="catalog-source-select">Exercício que será substituído</label>'+
        '<select id="catalog-source-select" aria-label="Exercício a substituir">'+
        '<option value="">Escolha um exercício da sessão</option>'+
        alternatives.map(entry=>'<option value="'+esc(entry.id)+'"'+(source?.id===entry.id?' selected':'')+'>'+
          esc(exerciseFor(entry.id)?.name||entry.id)+'</option>').join('')+'</select>'+
        '<p class="small muted">Exercícios com repetições registradas não podem ser retirados automaticamente.</p></div>':'')+
      (mode==='extra'?'<p class="small muted">Sua energia é '+(ui.draft.energy==='leve'?'boa':'ainda não classificada como sobrando')+
        '. <button type="button" class="button-inline" data-action="catalog-energy">'+
        (ui.draft.energy==='leve'?'Rever energia':'Registrar energia sobrando')+'</button></p>':'')+
      (advice.caution?'<p class="catalog-caution">'+esc(advice.caution)+'</p>':'')+
      (mode!=='add'&&!inDetail?'<div class="catalog-contextual" aria-label="Sugestões para esta sessão">'+
        '<h3>'+ (mode==='extra'?'Acréscimos elegíveis':'Sugestões para este treino')+'</h3>'+
        (recommendations||'<p class="small muted">'+(mode==='replace'&&!ui.catalogSourceId?
          'Selecione acima o exercício original para ver alternativas relacionadas.':
          'Nenhuma sugestão elegível; você ainda pode consultar os detalhes de outros movimentos.')+'</p>')+
        '<p class="small muted">'+esc(advice.basis)+'</p></div>':'')+
      '</section>';
  }
  // The catalog remains an independent, read-only view even while a session
  // draft exists. Switching destinations changes UI only, never local storage.
  function renderTrainingDestinations(){
    const inCatalog=ui.tab==='catalog',sessionCatalog=inCatalog&&catalogContext()!=='browse';
    const pending=Boolean(ui.draft||state.muay.draft);
    if(sessionCatalog)return ''; // The contextual catalog already has its own return action.
    const strength=!inCatalog&&!muayMode,muay=!inCatalog&&muayMode;
    return '<div class="training-destinations training-destinations-three" role="group" aria-label="Áreas de Treinos">'+
      '<button type="button" data-action="training-destination" data-to="plans" class="training-destination btn-with-icon'+(strength?' selected':'')+'" aria-pressed="'+strength+'">'+fi('dumbbell','fi-sm')+'<span>Musculação</span></button>'+
      '<button type="button" data-action="mode-muay" class="training-destination btn-with-icon'+(muay?' selected':'')+'" aria-pressed="'+muay+'">'+fi('glove','fi-sm')+'<span>Muay Thai</span></button>'+
      '<button type="button" data-action="training-destination" data-to="catalog" class="training-destination btn-with-icon'+(inCatalog?' selected':'')+'" aria-pressed="'+inCatalog+'">'+fi('search','fi-sm')+'<span>Catálogo</span></button>'+
      '</div>'+
      (inCatalog&&pending?'<div class="training-draft-notice" role="status"><span>Treino em andamento preservado.</span>'+
        '<button type="button" class="button-inline" data-action="'+(ui.draft?'resume':'open-muay')+'" data-to="plans">Voltar ao treino</button></div>':'');
  }
  // Text aliases are discoverability aids; neither search nor viewing alters a workout.
  function catalogSearchText(ex) {
    const variant=CRECO?.variant?.(ex);
    return [ex.name,ex.muscle,ex.equipment,variant?.tip||'',...(ex.aliases||[]),...(ex.reviewSearch||[])]
      .join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
  }
  // A catalog detail is informational: it reads catalog metadata and the
  // local SVG guide only. All persisted changes require a separate confirmation.
  function catalogAdviceContext(){
    return CRECO?.status?.({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      exercises:state.exercises,draft:ui.draft,settings:state.settings,
      nutritionGoal:state.nutrition?.settings?.profile?.goal||'',
      today:today()})||{ready:false,alerts:[],reason:'Sem dados.'};
  }
  function catalogIsShoulder(ex){
    const regions=ANATOMY?.describe?.(ex.id)?.main||[];
    return ['frontDelts','sideDelts','rearDelts','upperTraps','midTraps'].some(id=>regions.includes(id));
  }
  function exerciseDirectRegions(ex){
    const direct=DOSE?.MAP?.[ex?.id]?.direct;
    if(Array.isArray(direct)&&direct.length)return direct;
    const main=ANATOMY?.describe?.(ex?.id)?.main||[];
    const mapped=new Set();
    for(const r of main){
      if(r==='chest')mapped.add('peito');
      else if(r==='lats'||r==='rhomboids')mapped.add('costas');
      else if(r==='frontDelts'||r==='sideDelts'||r==='rearDelts'||r==='upperTraps'||r==='midTraps')mapped.add('ombros');
      else if(r==='biceps'||r==='forearms')mapped.add('biceps');
      else if(r==='triceps')mapped.add('triceps');
      else if(r==='abs'||r==='obliques')mapped.add('abdomen');
      else if(r==='quadriceps')mapped.add('quadriceps');
      else if(r==='hamstrings')mapped.add('posteriores');
      else if(r==='glutes')mapped.add('gluteos');
      else if(r==='calves')mapped.add('panturrilhas');
      else if(r==='adductors')mapped.add('adutores');
      else if(r==='hipAbductors')mapped.add('abdutores');
    }
    return [...mapped];
  }
  function catalogMatchesGroup(ex,group){
    if(group==='all')return true;
    if(group==='S')return catalogIsShoulder(ex);
    const regions=exerciseDirectRegions(ex);
    if(group==='BI')return regions.includes('biceps');
    if(group==='TR')return regions.includes('triceps');
    if(group==='BR')return regions.includes('biceps')||regions.includes('triceps');
    if(group==='AB')return regions.includes('abdomen');
    return ex.group===group;
  }
  const REGION_LABELS={peito:'Peito',costas:'Costas',ombros:'Ombros',biceps:'Bíceps',triceps:'Tríceps',abdomen:'Abdômen',quadriceps:'Quadríceps',posteriores:'Posteriores',gluteos:'Glúteos',panturrilhas:'Panturrilhas',adutores:'Adutores',abdutores:'Abdutores'};
  function catalogBadge(ex,context,preferred=null){
    return preferred||CRECO?.forExercise?.(ex,context)||null;
  }
  function catalogDayGuide(ex,adviceContext){
    return CRECO?.prescription?.({exercise:ex,context:adviceContext,
      strengthSessions:state.sessions,muaySessions:state.muay.sessions,settings:state.settings,
      today:today(),draft:ui.draft});
  }
  function catalogAdviceHtml(ex,context,advice,guide){
    const reason=advice?'<p class="catalog-detail-advice">'+fi('target')+'<span>'+esc(advice.region)+' · '+esc(advice.reason)+'</span></p>':'';
    if(!guide)return reason;
    const metric=(value,label)=>'<div><dt>'+label+'</dt><dd>'+esc(value)+'</dd></div>';
    const timed=SETS.isTimed(ex);
    const suggestion=guide.level==='hold'||guide.level==='reduce'
      ? '<p class="catalog-volume-suggestion guide-warning">'+fi('alert')+'<strong>'+
          (guide.level==='hold'?'Evite acrescentar volume nesta região hoje.':'Evite aumentar o volume. Se substituir, faça no máximo '+guide.sets+' série.')+'</strong></p>'
      : '<dl class="catalog-volume-suggestion guide-metrics">'+metric(guide.sets,'Séries')+
          metric(guide.low+'–'+guide.high,timed?'Segundos':'Reps')+
          metric(String(guide.rirTarget).replace(' (orientativo)',''),'RIR')+'</dl>';
    return '<section class="catalog-volume-context guide-compact" aria-label="Sugestão para hoje">'+suggestion+
      (guide.caution&&guide.level!=='hold'?'<p class="guide-warning">'+fi('alert')+esc(guide.caution)+'</p>':'')+reason+
      '<details><summary>'+fi('info')+' Como foi calculado?</summary>'+(guide.caution&&guide.level==='hold'?'<p>'+esc(guide.caution)+'</p>':'')+'<p>'+esc(guide.reason)+'</p></details></section>';
  }
  function catalogRecommendation(ex){
    if(!CRECO?.prescription)return '';
    return '<details class="catalog-recommendation" data-advice-id="'+esc(ex.id)+'">'+
      '<summary aria-label="Recomendação para '+esc(ex.name)+'">'+fi('target')+'<span>Recomendação</span></summary>'+
      '<div class="catalog-advice-body"></div></details>';
  }
  function fillCatalogRecommendation(panel){
    const id=panel.dataset.adviceId;
    const ex=F.options([...state.exercises,...(ui.draft?.editExercises||[])]).find(item=>item.id===id);
    if(!ex)return;
    const context=catalogAdviceContext();
    const guide=catalogDayGuide(ex,context);
    const recommendation=catalogBadge(ex,context);
    panel.querySelector('.catalog-advice-body').innerHTML=catalogAdviceHtml(ex,context,recommendation,guide)||
      '<p class="small muted">Ainda não há uma sugestão para este exercício.</p>';
  }
  function renderCatalogDetail(ex){
    const current=state.exercises.find(item=>item.id===ex.id);
    const guide=ANATOMY?.describe(ex.id);
    const anatomyView=ui.anatomyViews[ex.id];
    const locationNote=role=>{
      const note=ANATOMY?.legendNote(ex.id,anatomyView,role)||'';
      return '<small class="ex-anatomy-legend-location" data-anatomy-location="'+role+'"'+(!note?' hidden':'')+'>'+esc(note)+'</small>';
    };
    const illustration=guide
      ? ANATOMY.viewer(ex.id,anatomyView,'catalog')
      : '<div class="catalog-detail-unmapped" role="note">Mapa anatômico ainda não revisado para este exercício.</div>';
    const muscleInfo=guide
      ? '<div class="catalog-detail-muscle-line"><span class="catalog-muscle-dot main" aria-hidden="true"></span><span><small>Principal</small><strong>'+esc(guide.primary)+'</strong>'+locationNote('main')+'</span></div>'+
        (guide.secondary?'<div class="catalog-detail-muscle-line"><span class="catalog-muscle-dot assist" aria-hidden="true"></span><span><small>Auxiliares</small><strong>'+esc(guide.secondary)+'</strong>'+locationNote('assist')+'</span></div>':'')
      : '<p class="small muted">Grupo indicado na ficha: '+esc(ex.muscle||'Não informado')+'. Sem divisão anatômica revisada.</p>';
    const adviceContext=catalogAdviceContext(),recommended=catalogBadge(ex,adviceContext);
    const variant=CRECO?.variant?.(ex);
    const dayGuide=catalogDayGuide(ex,adviceContext);
    const confirmation=ui.catalogConfirmId===ex.id;
    const status=current?.active?'Na minha ficha':current?'Inativo na ficha':'Disponível';
    const mode=catalogContext(),inSession=mode!=='browse';
    const source=mode==='replace'?ui.draft.entries[ui.catalogSourceId]:null;
    const gate=inSession?CSESSION.canChoose({draft:ui.draft,mode,sourceId:ui.catalogSourceId,
      targetId:ex.id,eligibleExtraIds:mode==='extra'?eligibleExtraIds():[]}):{ok:true};
    const verb=mode==='replace'?'Substituir por este exercício':mode==='extra'?'Acrescentar uma série opcional':'Adicionar só neste treino';
    const sourceName=source?exerciseFor(source.id)?.name||source.id:'';
    const note=mode==='replace'?'Trocar '+sourceName+' por '+ex.name+
      ' somente nesta sessão. As repetições anteriores não serão apagadas.':
      mode==='extra'?'Adicionar '+ex.name+' com uma série vazia, sem mudar a ficha permanente.':
        'Adicionar '+ex.name+' somente à sessão atual, sem alterar a ficha permanente.';
    const action=inSession
      ? !gate.ok?'<p class="catalog-detail-status" role="status">'+esc(gate.error)+'</p>':
        confirmation
          ? '<p id="catalog-confirm-message" class="catalog-detail-status" role="status">'+esc(note)+'</p>'+
            '<div class="catalog-detail-confirm-row"><button class="primary" type="button" data-action="catalog-confirm" data-ex="'+esc(ex.id)+'">Confirmar</button>'+
            '<button class="secondary" type="button" data-action="catalog-cancel">Cancelar</button></div>'
          : '<button type="button" class="secondary full" data-action="catalog-intent" data-ex="'+esc(ex.id)+'">'+verb+'</button>'
      : current?.active
        ? '<p class="catalog-detail-status">Este movimento já está ativo no bloco '+esc(ex.group)+'.</p>'+
          '<button type="button" class="secondary full" data-action="catalog-edit-in-plan" data-ex="'+esc(ex.id)+'">Editar na minha ficha</button>'
        : confirmation
          ? '<p id="catalog-confirm-message" class="catalog-detail-status" role="status">'+
            (current?'Ativar':'Adicionar')+' '+esc(ex.name)+' na ficha do bloco '+esc(ex.group)+'? Esta ação não inicia nem altera o treino em andamento.</p>'+
            '<div class="catalog-detail-confirm-row"><button class="primary" type="button" data-action="catalog-confirm" data-ex="'+esc(ex.id)+'">Confirmar</button>'+
            '<button class="secondary" type="button" data-action="catalog-cancel">Cancelar</button></div>'
          : '<button type="button" class="secondary full" data-action="catalog-intent" data-ex="'+esc(ex.id)+'">'+
            (current?'Ativar na ficha':'Adicionar à ficha')+' · Bloco '+esc(ex.group)+'</button>';
    return '<section class="catalog-detail" aria-labelledby="catalog-detail-heading">'+
      '<button type="button" class="catalog-detail-back" data-action="catalog-back">← Voltar ao catálogo</button>'+
      '<div class="catalog-detail-intro"><p class="eyebrow">BLOCO '+esc(ex.group)+' · '+esc(status)+'</p>'+
      '<h1 class="page-title" id="catalog-detail-heading" tabindex="-1">'+esc(ex.name)+'</h1>'+
      (variant?'<p class="small catalog-variant-caption">'+esc(variant.difficulty==='easy'?'Alternativa simples':'Alternativa')+' · '+esc(variant.tip)+'</p>':'')+
      catalogAdviceHtml(ex,adviceContext,recommended,dayGuide)+'</div>'+
      '<section class="card catalog-detail-card" aria-label="Informações do exercício">'+
      '<button type="button" class="secondary full sport-star" data-action="catalog-star" data-ex="'+esc(ex.id)+'" aria-pressed="'+catalogStars.has(ex.id)+'">'+(catalogStars.has(ex.id)?'★ Remover dos favoritos':'☆ Favoritar neste aparelho')+'</button>'+
      exerciseLog(ex)+illustration+
      '<div class="catalog-detail-muscles">'+muscleInfo+'</div>'+
      '<div class="catalog-detail-facts"><div><small>Equipamento</small><strong>'+esc(ex.equipment||'Não informado')+'</strong></div>'+
      '<div><small>Grupo da ficha</small><strong>'+esc(ex.muscle||'Não informado')+'</strong></div>'+
      '<div><small>Sugestão inicial</small><strong>'+esc(String(ex.sets))+' séries · '+esc(String(ex.low))+'–'+esc(String(ex.high))+' '+repsLabel(ex)+'</strong></div></div>'+
      (SETS.allowsZero(ex)?'<p class="small muted">'+(SETS.isTimed(ex)?'Prancha: registre a sustentação em segundos, não repetições. 0 kg indica nenhuma carga adicional.':ex.id.endsWith('-elastico')?'Resistência elástica: 0 kg registra uma série executada com a banda sem quantificar a tensão.':'Peso do corpo: registre 0 kg quando não usar carga adicional.')+'</p>':'')+
      (ex.repPerSide?'<p class="small muted">Faça os dois lados e registre '+(SETS.isTimed(ex)?'os segundos':'as repetições')+' por lado. A dupla conta como uma série.</p>':'')+
      (window.ForjaEvidence?.renderClarification(ex.id,ex.name)||'')+
      '<div class="catalog-detail-technique"><h2>Execução</h2>'+
      (guide?'<p>'+esc(guide.cue)+'</p><p class="small muted">Mapa ilustrativo: a participação muscular varia com a técnica e o equipamento.</p>':
        '<p>Orientação técnica específica ainda não revisada. Consulte as instruções do equipamento e um profissional habilitado.</p>')+
      (ex.knee?'<p class="catalog-detail-knee">Movimento sinalizado para atenção ao joelho no seu planejamento. Respeite desconfortos durante a execução.</p>':'')+
      '</div></section>'+
      (mode==='extra'?'':(window.ForjaEvidence?.renderRelated(ex.id,F.options(state.exercises,inSession?ui.draft:null),state.exercises)||''))+
      '<section class="card catalog-detail-actions" aria-label="Ações do catálogo"><h2>'+(inSession?'Nesta sessão':'Minha ficha')+'</h2>'+
      '<p class="small muted">Consultar este exercício não registra séries nem altera seu planejamento.</p>'+
      action+'</section></section>';
  }
  const catalogStars=new Set();
  try{
    const ids=JSON.parse(localStorage.getItem('forja.catalog.stars.v1')||'[]');
    if(Array.isArray(ids))ids.forEach(id=>catalogStars.add(id));
  }catch{}
  function exerciseLog(ex){
    const recent=PR?.exerciseStats(state.sessions,ex.id,ex)?.recent||[];
    if(!recent.length)return '';
    return '<details class="sport-note"><summary>'+fi('activity','fi-sm')+' Histórico do exercício</summary>'+
      recent.map(r=>'<p>'+dateBR(r.day)+' · '+r.workSets+(r.workSets===1?' série':' séries')+(r.topLoad?' · '+fmt(r.topLoad)+' '+esc(ex.unit||'kg'):'')+'</p>').join('')+
      (recent.some(r=>r.best1RM)?PR.renderHistoryChart(recent,esc(ex.unit||'kg')):'')+'</details>';
  }
  function prepareCatalogViewModel(){
    const context=catalogContext(),inSession=context!=='browse';
    const all=F.options(state.exercises,inSession?ui.draft:null);
    const known=new Map(state.exercises.map(ex=>[ex.id,ex]));
    const recentIds=new Set(ui.shelf==='recent'?latestSessions().slice(0,10).flatMap(s=>s.entries.filter(e=>entryHasConfirmedWork(e,s)).map(e=>e.id)):[]);
    const eligible=all.filter(ex=>(!ui.gear||ex.equipment===ui.gear)&&
      (!ui.shelf||(ui.shelf==='stars'?catalogStars.has(ex.id):recentIds.has(ex.id)))&&catalogMatchesGroup(ex,ui.catalogGroup) &&
      (ui.catalogGroup!=='S'||ui.catalogStyle==='all'||(()=>{
        const v=CRECO?.variant?.(ex);
        return v&&(ui.catalogStyle==='easy'&&v.difficulty==='easy'||
          ui.catalogStyle==='home'&&v.setting==='home'||
          ui.catalogStyle==='machine'&&v.setting==='machine'||
          ui.catalogStyle==='free'&&v.setting==='free');
      })()));
    // Group homonymous catalog rows only; extra mode retains exact eligibility.
    const shown=context==='extra'?eligible:(window.ForjaEvidence?.catalogRows(eligible,state.exercises)||eligible);
    const adviceContext=catalogAdviceContext();
    const actual=adviceContext.workload||{today:{exercises:0,sets:0},week:{exercises:0,sets:0}};
    const recommendations=CRECO?.ranked?.(shown,adviceContext)||new Map();
    // Connect FA3 / balance signals only when history is sufficient (never invent deficit/fatigue).
    const underworkedRegions=adviceContext.ready?[...(adviceContext.byRegion?.keys()||[])]:[];
    const cautionRegions=adviceContext.ready
      ? [...new Set([
          ...Object.entries(adviceContext.workload?.byRegion||{}).filter(([,w])=>w&&(w.today>0||w.yesterday>0)).map(([r])=>r),
          ...((adviceContext.recovery?.lowerCaution||adviceContext.caution)?['quadriceps','hamstrings','glutes','calves']:[])
        ])]
      : [];
    const searchResults=SEARCH
      ? SEARCH.search({exercises:shown,query:ui.catalogSearch,region:ui.catalogMuscle,role:ui.catalogMuscleRole,state,recommendations,underworkedRegions,cautionRegions})
      : shown.filter(ex=>catalogSearchText(ex).includes(ui.catalogSearch.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim())).map(ex=>({exercise:ex,signals:[],regionMatch:null}));
    return {context,inSession,known,adviceContext,actual,recommendations,searchResults};
  }
  function catalogMuscles(ex){
    const guide=ANATOMY?.describe(ex.id);
    if(!guide)return '';
    return '<details class="catalog-muscles" data-muscles="'+esc(ex.id)+'">'+
      '<summary aria-label="Músculos trabalhados em '+esc(ex.name)+'">'+fi('activity')+'<span>Músculos</span></summary>'+
      '<div class="catalog-muscle-body"></div></details>';
  }
  function renderCatalogCardsHtml(searchResults,known,recommendations,limit){
    return renderVariations(searchResults,(row,idx)=>{
      const ex=row.exercise,existing=known.get(ex.id);
      const recommended=recommendations.get(ex.id),variant=CRECO?.variant?.(ex);
      const thumb=idx<limit?ANATOMY?.thumbnail?.(ex.id)||'':'';
      const signals=(row.signals||[]).filter(s=>!(recommended&&s.kind==='recommended')).slice(0,3)
        .map(s=>'<span class="catalog-signal-tag '+(s.kind==='primary'?'is-primary':s.kind==='history'?'is-history':s.kind==='caution'?'is-caution':'')+'">'+esc(s.label)+'</span>').join('');
      return `<article class="catalog-browser-item catalog-compact-item" data-catalog-item data-ex="${esc(ex.id)}" ${idx>=limit?'hidden':''}>
        <div class="catalog-hit">${thumb}<div class="catalog-identity"><h3>${esc(ex.name)}</h3>
        <div class="catalog-browser-header">
          <div class="catalog-badges">${signals}
            ${recommended?'<span class="catalog-recommended-tag" aria-label="Recomendado para revisar '+esc(recommended.region)+'">Recomendado</span>':''}
            ${variant?.difficulty==='easy'?'<span class="catalog-easy-tag">Mais simples</span>':''}
            ${existing?.active?'<span class="catalog-state is-active">Na ficha</span>':''}
          </div>
        </div></div>
        <button type="button" class="button-inline catalog-view-button" data-action="catalog-view" data-ex="${esc(ex.id)}" ${ex.reviewIds?'data-review-ids="'+esc(ex.reviewIds.join(" "))+'"':''} aria-label="Ver detalhes de ${esc(ex.name)}"><span aria-hidden="true">›</span></button>
        </div><div class="catalog-panels">${catalogMuscles(ex)}${catalogRecommendation(ex)}</div>
      </article>`;
    },ui.catalogSearch,limit);
  }
  function renderCatalogActiveFiltersHtml(){
    const parts=[];
    if(ui.catalogMuscle)parts.push('<button type="button" class="catalog-filter-pill" data-action="catalog-clear-muscle">Região: '+esc(SEARCH?.regionLabel(ui.catalogMuscle)||ui.catalogMuscle)+' <span aria-hidden="true">✕</span></button>');
    return parts.join('');
  }
  function renderCatalog() {
    const context=catalogContext(),inSession=context!=='browse';
    // The exact same list and details serve browsing and in-session selection.
    const selected=ui.catalogDetailId && F.options(state.exercises,null).find(ex=>ex.id===ui.catalogDetailId);
    if(selected)return renderCatalogContext(true)+renderCatalogDetail(selected);
    const {known,adviceContext,actual,recommendations,searchResults}=prepareCatalogViewModel();
    const count=searchResults.length;
    const bodyBtnIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2.2"/><path d="M8 9.5h8l2 5-2 .8-1.2-3v8.7h-2.1v-5h-1.4v5H9.2v-8.7l-1.2 3-2-.8 2-5z"/></svg>';
    const bodyDrawer=ui.catalogMuscleOpen&&MUSCLE_BODY
      ? '<section class="catalog-body-drawer" aria-label="Selecionar região muscular na silhueta">'+
        '<div class="catalog-body-drawer-head"><strong>Toque na região muscular</strong>'+
        '<div class="btnrow"><button type="button" class="secondary small-button" data-action="catalog-body-view" data-view="front" aria-pressed="'+(ui.catalogMuscleView==='front')+'">Frente</button>'+
        '<button type="button" class="secondary small-button" data-action="catalog-body-view" data-view="back" aria-pressed="'+(ui.catalogMuscleView==='back')+'">Costas</button>'+
        (ui.catalogMuscle?'<button type="button" class="button-inline" data-action="catalog-clear-muscle">Limpar</button>':'')+'</div></div>'+
        '<div class="catalog-body-svg-wrap">'+MUSCLE_BODY.figure({view:ui.catalogMuscleView,selected:ui.catalogMuscle})+'</div>'+
        (ui.catalogMuscle?'<div class="catalog-body-role-tabs" role="group" aria-label="Papel do músculo">'+
          [['all','Todos'],['primary','Músculo principal'],['secondary','Secundário']].map(([r,lbl])=>
            '<button type="button" class="catalog-style-chip'+(ui.catalogMuscleRole===r?' selected':'')+'" data-action="catalog-muscle-role" data-role="'+r+'" aria-pressed="'+(ui.catalogMuscleRole===r)+'">'+lbl+'</button>').join('')+
          '</div>':'')+
        '</section>':'';
    const activeHtml=renderCatalogActiveFiltersHtml();
    const activeFilters='<div class="catalog-active-filters" id="catalog-active-filters" aria-label="Filtros ativos"'+(activeHtml?'':' hidden')+'>'+activeHtml+'</div>';
    return `${renderCatalogContext()}<h1 class="page-title catalog-compact-title">${inSession?'Escolha um exercício':'Catálogo'}</h1>
      <search class="catalog-browser-tools" aria-label="Pesquisar e filtrar exercícios">
        <label class="catalog-sr" for="catalog-search">Buscar exercício, músculo ou equipamento</label>
        <div class="catalog-search-row">
          <input id="catalog-search" type="search" value="${esc(ui.catalogSearch)}" placeholder="Exercício, músculo ou aparelho" autocomplete="off" aria-controls="catalog-browser-results" />
          ${MUSCLE_BODY?'<button type="button" class="catalog-body-btn'+(ui.catalogMuscle?' is-active':'')+'" data-action="catalog-body-toggle" aria-expanded="'+ui.catalogMuscleOpen+'" aria-label="Filtrar por silhueta corporal" title="Silhueta muscular">'+bodyBtnIcon+'<span>Corpo</span></button>':''}
        </div>
        <div class="catalog-shelves">
          <select aria-label="Coleção de exercícios" id="catalog-shelf"><option value="">Todos</option><option value="stars" ${ui.shelf==='stars'?'selected':''}>Favoritos</option><option value="recent" ${ui.shelf==='recent'?'selected':''}>Recentes</option></select>
          <select aria-label="Equipamento" id="catalog-gear"><option value="">Equipamento</option>${[...new Set(F.options(state.exercises,null).map(ex=>ex.equipment).filter(Boolean))].sort().map(g=>'<option '+(ui.gear===g?'selected':'')+'>'+esc(g)+'</option>').join('')}</select>
        </div>
        ${activeFilters}
        ${bodyDrawer}
      </search>
      <div class="catalog-group-tabs" role="group" aria-label="Filtrar por bloco ou região muscular">
        ${[['all','Todos'],['S','Ombro e trapézio'],['BR','Braços'],['BI','Bíceps'],['TR','Tríceps'],['AB','Abdômen'],['A','Costas (A)'],['B','Peito (B)'],['C','Quadríceps'],['D','Posteriores']].map(([group,label])=>
          `<button type="button" class="catalog-group-chip ${ui.catalogGroup===group?'selected':''}"
             data-action="catalog-filter" data-group="${group}" aria-pressed="${ui.catalogGroup===group}">${label}</button>`).join('')}
      </div>
      ${ui.catalogGroup==='S'?'<details class="catalog-overview"><summary>Volume de ombro e trapézio</summary>'+
        '<div><strong>Ombro e trapézio</strong><p>Objetivo: '+esc(adviceContext.goalLabel||'Recomposição corporal')+
        ' <button type="button" class="button-inline" data-action="goal-open">Alterar em Ajustes</button></p></div>'+
        '<p>Hoje: <strong>'+actual.today.exercises+' exercícios · '+actual.today.sets+
        ' séries</strong>. Últimos 7 dias: <strong>'+actual.week.exercises+' exercícios · '+actual.week.sets+
        ' séries</strong> efetivas registradas.</p>'+
        '<p class="small muted">Séries de aquecimento e campos não preenchidos não entram no cálculo. Sem registro não significa sem treino.</p></details>'+
        '<div class="catalog-style-tabs" role="group" aria-label="Tipo de exercício">'+
        [['all','Todas'],['easy','Mais simples'],['home','Em casa'],['machine','Máquina e polia'],['free','Pesos livres']].map(([key,label])=>
          '<button type="button" class="catalog-style-chip'+(ui.catalogStyle===key?' selected':'')+
          '" data-action="catalog-style" data-style="'+key+'" aria-pressed="'+(ui.catalogStyle===key)+'">'+label+'</button>').join('')+
        '</div>':''}
      <div class="catalog-browser-head">
        <output id="catalog-count" aria-live="polite">${count>ui.catalogLimit?ui.catalogLimit+' de ':''}${count} ${count===1?'exercício':'exercícios'}</output>
        <details class="catalog-help"><summary aria-label="Ajuda do catálogo">${fi('info')}</summary>
          <p>Deslize para comparar variações. Toque no nome para ver detalhes.</p>
          <p>O selo Recomendado considera seu histórico e o volume recente. A sugestão é opcional.</p>
        </details>
      </div>
      <div class="catalog-browser-results" id="catalog-browser-results">
        ${renderCatalogCardsHtml(searchResults,known,recommendations,ui.catalogLimit)}
      </div>
      <button type="button" class="secondary full catalog-more" data-action="catalog-more" ${count>ui.catalogLimit?'':'hidden'}>Ver mais exercícios</button>
      <p class="catalog-empty-state" id="catalog-empty-state" ${count?'hidden':''}>Nenhum exercício encontrado. Experimente outro nome, sinônimo ou região corporal.</p>
`;
  }
  function filterCatalogDOM(){
    const list=document.getElementById('catalog-browser-results');
    if(!list)return;
    const {known,recommendations,searchResults}=prepareCatalogViewModel();
    const matches=searchResults.length,visible=Math.min(matches,ui.catalogLimit);
    list.innerHTML=renderCatalogCardsHtml(searchResults,known,recommendations,ui.catalogLimit);
    const filtersBox=document.getElementById('catalog-active-filters');
    if(filtersBox){
      const html=renderCatalogActiveFiltersHtml();
      filtersBox.innerHTML=html;
      filtersBox.hidden=!html;
    }
    const output=document.getElementById('catalog-count');
    if(output)output.textContent=matches===1?'1 exercício':(matches>visible?visible+' de ':'')+matches+' exercícios';
    const more=document.querySelector('[data-action="catalog-more"]');
    if(more)more.hidden=matches<=ui.catalogLimit;
    const empty=document.getElementById('catalog-empty-state');
    if(empty)empty.hidden=matches>0;
  }
  function painOptions(current) {
    return [['','Não informado'],['0','0 · Sem dor'],['1','1 · Mínima'],['2','2 · Leve'],['3','3 · Moderada'],['4','4 · Importante'],['5','5+ · Forte']]
      .map(([v,label])=>`<option value="${v}" ${String(current??'')===v?'selected':''}>${label}</option>`).join('');
  }
  // Preserve contextual panels and focus across the academy editor's render cycle.
  // These transient UI values never enter the saved training schema.
  function renderAcademyUpdate(button, added=false){
    const scroll=window.scrollY;
    const panels=[...document.querySelectorAll('[data-muay-panel][open]')].map(node=>node.dataset.muayPanel);
    const data={...button.dataset};
    render();
    document.querySelectorAll('[data-muay-panel]').forEach(node=>{
      if(panels.includes(node.dataset.muayPanel))node.open=true;
    });
    window.scrollTo(0,scroll);
    const target=[...document.querySelectorAll('.muay-academy-editor [data-action],.muay-academy-session [data-action]')].find(node=>
      Object.entries(data).every(([key,value])=>node.dataset[key]===value));
    if(target&&!target.disabled){
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'nearest'});
    }
    if(!target&&data.action==='muay-remove'){
      const fallback=document.querySelector('.muay-previous-blocks > summary')||document.querySelector('.muay-academy-add');
      fallback?.focus({preventScroll:true});
      fallback?.scrollIntoView({block:'nearest'});
    }
    if(added)document.querySelector('.muay-block-count')?.setAttribute('aria-live','polite');
  }
  function redrawRounds(){
    const fold=screen.querySelector('.muay-round-fold');
    if(!fold)return;
    const active=fold.contains(document.activeElement)?document.activeElement.dataset.action:null;
    const open=fold.open;
    fold.outerHTML=MUAY_TIMER.renderFold(ui.muayTimer,esc);
    const updated=screen.querySelector('.muay-round-fold');
    updated.open=open;
    if(active)updated.querySelector('[data-action="'+active+'"]:enabled')?.focus({preventScroll:true});
  }
  function openMat(fold){
    const panel=document.createElement('dialog');
    panel.className='forja-mat';
    panel.setAttribute('aria-label','Modo tatame');
    panel.innerHTML='<button type="button" class="secondary mat-close" autofocus>Sair do tatame</button>'+
      '<label><input type="checkbox" '+(ui.matVibrate?'checked':'')+'> Vibrar na troca de fase</label>';
    panel.querySelector('.mat-close').onclick=()=>panel.close();
    panel.querySelector('input').onchange=e=>{ui.matVibrate=e.target.checked;};
    fold.open=true;fold.before(panel);panel.append(fold);
    panel.onclose=()=>{
      panel.replaceWith(panel.querySelector('.muay-round-fold'));
      screen.querySelector('[data-action="mat-open"]')?.focus();
    };
    panel.showModal();
  }
  function renderMuay() {
    const matBtn='<button type="button" class="secondary muay-mat-btn" data-action="mat-open" aria-label="Abrir Modo tatame em tela cheia"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg><span>Tatame</span></button>';
    return (MUAY_TIMER?'<div class="round-actions">'+matBtn+MUAY_TIMER.renderFold(ui.muayTimer,esc)+'</div>':'')+M.renderPage(state.muay,today(),recoverySettings(),ui.muaySelectedPlace||'casa')+
      (!state.muay.draft?'<section class="card free-after-muay"><h2 class="section-title">Fez exercícios depois do Muay?</h2>'+
        '<p class="small muted">Registre abdominais ou qualquer exercício avulso em um treino livre, sem completar uma ficha da sua divisão.</p>'+
        '<button type="button" class="secondary full" data-action="free-start" data-origin="muay">+ Registrar treino livre após Muay</button></section>':'');
  }
  function orderRows(items,selected=null){
    return items.map(e=>{
      const name=esc(e.name),id=esc(e.id);
      const field=selected?'<label style="flex:1;min-width:0;overflow-wrap:anywhere"><input type="checkbox" data-fa2-temp-ex="'+id+'" '+(selected.has(e.id)?'checked':'')+'> '+name+'</label>':'<span style="flex:1;min-width:0;overflow-wrap:anywhere">'+name+'</span>';
      const move=(step,label,icon)=>'<button type="button" class="secondary small-button" style="min-width:44px;width:44px;min-height:44px" data-action="plan-move" data-step="'+step+'" aria-label="'+label+' '+name+'">'+icon+'</button>';
      return '<div class="row-between" data-order-id="'+id+'">'+field+move(-1,'Subir','↑')+move(1,'Descer','↓')+'</div>';
    }).join('');
  }

  function movePlanRow(btn){
    const row=btn.closest('[data-order-id]'),list=row.parentElement;
    const selected=r=>r.querySelector('input')?.checked!==false;
    if(!selected(row))return notify('Selecione o exercício para mudar a ordem.');
    const rows=Array.from(list.children).filter(selected);
    const step=Number(btn.dataset.step),index=rows.indexOf(row)+step;
    const target=rows[index];
    if(!target)return notify(step<0?'Já é o primeiro exercício.':'Já é o último exercício.');
    list.insertBefore(row,step<0?target:target.nextSibling);
    btn.focus();
    notify('Posição '+(index+1)+' de '+rows.length+'. Salve para confirmar.');
  }

  function availabilitySummary(w){
    if(!w)return 'Definir dias';
    const both=w.availableDays.filter(d=>w.muayDays.includes(d)).length;
    return 'Musculação '+w.availableDays.length+' · Muay Thai '+w.muayDays.length+
      (both?' · '+both+(both===1?' dia em comum':' dias em comum'):'');
  }
  function renderAvailability(){
    const planner=window.ForjaWeeklyPlanner;
    if(!planner?.weekDates)return '';
    const date=today(),weeks=state.weeklyAvailability||{};
    const labels=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
    const panels=[0,1].map(offset=>{
      const days=planner.weekDates(date,offset),start=days[0],w=weeks[start];
      const column=(field,name)=>days.map((d,i)=>
        `<label><input type="checkbox" data-sport="${field}" value="${d}" aria-label="${name}, ${labels[i]} ${dateBR(d)}" ${w?.[field].includes(d)?'checked':''}></label>`);
      const gym=column('availableDays','Musculação'),muay=column('muayDays','Muay Thai');
      const gymCount=w?.availableDays?.length||0;
      const splitHint=gymCount>=5?`Com ${gymCount} dias/sem, ABCD ou ABCDE encaixam bem.`
        :gymCount===4?'Com 4 dias/sem, ABCD ou Upper/Lower (2×) encaixam bem.'
        :gymCount===3?'Com 3 dias/sem, ABC ou Full Body costumam render melhor.'
        :gymCount>0?`Com ${gymCount} ${gymCount===1?'dia':'dias'}/sem, Full Body ajuda a manter a frequência.`:'';
      return `<div data-week="${start}" ${offset?'hidden':''}>
        <div class="availability-presets" role="group" aria-label="Atalhos de rotina habitual">
          <button type="button" class="secondary small-button" data-action="avail-preset" data-preset="all">Todos os dias</button>
          <button type="button" class="secondary small-button" data-action="avail-preset" data-preset="weekdays">Seg–Sex</button>
          <button type="button" class="secondary small-button" data-action="avail-preset" data-preset="mwf">Seg / Qua / Sex</button>
          <button type="button" class="secondary small-button" data-action="avail-preset" data-preset="tts">Ter / Qui / Sáb</button>
        </div>
        ${splitHint?`<p class="small muted availability-hint" aria-live="polite">${esc(splitHint)}</p>`:''}
        <div class="availability-grid"><span>Dia</span><span>Musculação</span><span>Muay Thai</span>
        ${days.map((d,i)=>`<span>${labels[i]} ${dateBR(d).slice(0,5)}</span>${gym[i]}${muay[i]}`).join('')}</div>
        ${days.map((d,i)=>`<div data-effort-row="${d}" ${w?.muayDays.includes(d)?'':'hidden'}>
          <label for="effort-${d}">${labels[i]} · Esforço previsto no Muay Thai</label>
          <select id="effort-${d}" data-effort="${d}"><option value="">Não informado</option>
          ${Array.from({length:10},(_,n)=>`<option value="${n+1}" ${w?.muayEffort?.[d]===n+1?'selected':''}>${n+1}/10</option>`).join('')}</select></div>`).join('')}
        <p class="small muted" aria-live="polite">${availabilitySummary(w)}</p></div>`;
    });
    return `<details id="weekly-availability" class="plan-library-accordion">
      <summary><span class="fi-label">${fiBadge('calendar','green')}<span>Agenda</span></span><small>${Object.keys(weeks).length?'Configurada':'Definir'}</small><span class="plans-tool-chevron" aria-hidden="true">${fi('expandSec','fi-sm')}</span></summary>
      <p class="small muted mb-8">Defina seu padrão uma vez e ajuste só em feriados ou mudanças de rotina.</p>
      <select aria-label="Semana de treino" data-choose-week>${[0,1].map(i=>{
        const dates=planner.weekDates(date,i);
        return `<option value="${dates[0]}">${i?'Próxima semana':'Esta semana'} · ${dateBR(dates[0]).slice(0,5)} a ${dateBR(dates[6]).slice(0,5)}</option>`;
      }).join('')}</select>
      ${panels.join('')}
      <p class="small muted">Você pode marcar as duas modalidades no mesmo dia.</p>
      <button type="button" class="secondary full" data-action="save-availability">Salvar disponibilidade</button>
      <button type="button" class="secondary full mt-8" data-action="preview-availability">Simular distribuição</button>
      <div class="small mt-12" style="white-space:pre-line;line-height:1.65" data-week-preview aria-live="polite" hidden></div></details>`;
  }
  function readAvailability(panel){
    const dates=field=>Array.from(panel.querySelectorAll('[data-sport="'+field+'"]:checked'),el=>el.value);
    const muayDays=dates('muayDays');
    const muayEffort=Object.fromEntries(Array.from(panel.querySelectorAll('[data-effort]'))
      .filter(el=>el.value&&muayDays.includes(el.dataset.effort)).map(el=>[el.dataset.effort,Number(el.value)]));
    return {availableDays:dates('availableDays'),muayDays,...(Object.keys(muayEffort).length?{muayEffort}:{})};
  }
  let weeklyChoices=[];
  function weeklyEffect(id,date){
    if(!state.weeklyAdjustments)return null;
    const effect=window.ForjaWeeklyPlanner?.changeFor(state.weeklyAdjustments,date,id);
    if(!effect)return null;
    const x=effect.change,source=exerciseFor(x.source),target=exerciseFor(x.target);
    const available=state.weeklyAvailability?.[window.ForjaWeeklyPlanner.weekDates(date)[0]];
    if(!available||[x.date,x.toDate].some(d=>!available.availableDays.includes(d)||available.muayDays.includes(d)))return null;
    if([source,target].some(ex=>!ex?.active||SETS.isTimed(ex)||uniSetsAPI?.classification(ex.id)||E.hasSideHistory(state.sessions,ex.id)))return null;
    const src=originalExercises(x.block,x.date),dst=originalExercises(x.to,x.toDate);
    if(!src.includes(source)||!dst.length||dst.length>=30||dst.includes(target)||
       seedSets(source).filter(s=>!s.warmup).length!==x.before)return null;
    return effect;
  }
  function adjustmentText(x){
    const label=id=>exerciseFor(id)?.name||id;
    return dateBR(x.date)+' · '+x.block+' · '+label(x.source)+' '+x.before+' → '+(x.before-1)+
      ' | '+dateBR(x.toDate)+' · '+x.to+' · '+label(x.target)+' 0 → 1';
  }
  function adjustmentControls(){
    return Object.entries(state.weeklyAdjustments||{}).filter(([,x])=>x.date>=today()||x.toDate>=today()).map(([week,x])=>{
      const active=weeklyEffect(x.block,x.date);
      return '<section class="plan-library-accordion" data-active-adjustment><strong>'+
        (active?'Ajuste temporário':'Ajuste suspenso · confira a ficha')+'</strong><p class="small">'+esc(adjustmentText(x))+
        '</p><button type="button" class="secondary full" data-action="undo-weekly" data-week-key="'+week+'">Desfazer ajuste</button></section>';
    }).join('');
  }
  function writeWeeklyChange(week,change){
    if(ui.draft)return notify('O treino em andamento está protegido. Conclua-o antes de alterar a semana.');
    const snap=ensureUniSnap();
    if(!snap.ok||snap.draft||['weeklyAvailability','weeklyAdjustments','planLibrary','sessions','exercises'].some(k=>
      JSON.stringify(snap.state[k])!==JSON.stringify(state[k])))return notify('Dados alterados. Reabra a ficha antes de continuar.');
    const next={...snap.state},changes={...next.weeklyAdjustments};
    if(change)changes[week]=change;
    else delete changes[week];
    if(Object.keys(changes).length)next.weeklyAdjustments=changes;
    else delete next.weeklyAdjustments;
    const result=uniStorage.saveOtherState(snap.raw,next);
    if(!result.ok)return notify('Não foi possível salvar. Confira o armazenamento.');
    const after=uniStorage.snapshot();
    if(!after.ok||JSON.stringify(after.state.weeklyAdjustments)!==JSON.stringify(next.weeklyAdjustments))
      return notify('Gravação não confirmada. Reabra o FORJA.');
    state=after.state;weeklyChoices=[];queueNotificationSync();render();
    notify(change?'Ajuste salvo':'Ajuste desfeito',true);
  }
  function decideWeekly(btn){
    if(btn.dataset.action==='undo-weekly'){
      const week=btn.dataset.weekKey;
      if(state.weeklyAdjustments?.[week]&&confirm('Desfazer o ajuste das próximas sessões? Treinos registrados serão preservados.'))
        writeWeeklyChange(week,null);
      return;
    }
    const card=btn.closest('[data-adjustment]');
    if(btn.dataset.action==='decline-weekly'){
      card.replaceChildren(document.createTextNode('Recusada nesta simulação.'));return;
    }
    const choice=weeklyChoices[Number(card.dataset.choice)];
    const root=btn.closest('#weekly-availability');
    if(!choice||choice.day!==today()||root.querySelector('[data-week-preview]').hidden)
      return notify('Simule novamente para atualizar as datas.');
    const planner=window.ForjaWeeklyPlanner;
    const change=planner.makeChange(choice.o,choice.planned,card.querySelector('select')?.value);
    if(!change)return notify('Selecione uma série disponível para a troca.');
    const week=planner.weekDates(change.date)[0];
    if(state.weeklyAdjustments?.[week])return notify('Desfaça o ajuste anterior antes de escolher outra opção.');
    if(root.querySelector('[data-edited]')||!state.weeklyAvailability?.[week])
      return notify('Salve a disponibilidade antes de aplicar o ajuste.');
    if(confirm('Séries de trabalho antes e depois\n'+adjustmentText(change)+'\nAplicar somente nas datas indicadas?'))
      writeWeeklyChange(week,change);
  }
  function weeklyOptionsHTML(report,planned,recent,month,recovery,asOf,describe){
    if(planned.some(p=>state.weeklyAdjustments?.[window.ForjaWeeklyPlanner.weekDates(p.date)[0]]))
      return '<p class="small">Esta semana já tem um ajuste. Desfaça-o para escolher outro.</p>';
    const catalog=state.exercises.filter(ex=>ex.active).map(describe).filter(ex=>ex.safe);
    const advice=window.ForjaWeeklyPlanner.adjustmentOptions({report,planned,catalog,recent,month,recovery,asOf});
    if(!advice.options.length){
      const message=advice.status==='recovery'?'Revise a recuperação antes de ajustar as séries.':
        advice.status==='no_slot'?'Sem dia livre de Muay Thai e de alertas para ajustar.':
        'Sem troca ou redistribuição indicada para esta prévia.';
      return '<p class="small muted" data-adjustment-status>'+message+'</p>';
    }
    const when=(id,d)=>'Bloco '+esc(id)+' · '+dateBR(d).slice(0,5);
    weeklyChoices=[];
    const cards=advice.options.map(o=>{
      const name=esc(o.target.name);
      let text;
      if(o.kind==='swap'){
        text='Trocar 1 série de '+esc(o.source.name)+' por 1 de '+name+
          '. Outro exercício mantém o grupo de origem, já trabalhado nos últimos 7 dias.';
      }else if(o.kind==='move'){
        text='Mover 1 das '+o.target.sets+' séries de '+name+' para '+when(o.to,o.toDate)+
          '. Séries por treino · '+o.fromTotal+' → '+(o.fromTotal-1)+' e '+o.toTotal+' → '+(o.toTotal+1)+'.';
      }else{
        text='Na próxima revisão, considere '+name+'. Sem série extra sugerida.';
      }
      const idx=weeklyChoices.push({day:asOf,o,planned})-1;
      const source=planned.find(p=>p.id===o.block&&p.date===o.date);
      const donors=source.items.filter(x=>x.safe&&x.sets>=2);
      const change=window.ForjaWeeklyPlanner.makeChange(o,planned,donors[0]?.id);
      const picker=o.kind==='exercise'&&change?'<label>Trocar uma série de<select aria-label="Exercício de origem" style="max-width:100%"><option value="">Escolher exercício</option>'+
        donors.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.name)+' · '+x.sets+' → '+(x.sets-1)+'</option>').join('')+'</select></label>':'';
      const compare=o.kind==='exercise'?'Se trocar, '+name+' · 0 → 1':change?esc(adjustmentText(change)):'';
      return '<div class="mt-12" data-choice="'+idx+'" data-adjustment="'+o.kind+'"><strong>'+esc(o.region)+'</strong>'+
        '<div class="small muted">'+when(o.block,o.date)+'</div><div class="small">'+text+'</div>'+
        (change?picker+'<p class="small">'+compare+'</p><button type="button" class="secondary full" data-action="accept-weekly">Aceitar e confirmar</button>':'<p class="small">Sem série disponível para troca.</p>')+
        '<button class="button-inline" type="button" data-action="decline-weekly">Recusar</button></div>';
    });
    return '<section data-week-options><strong>Opções de ajuste</strong><p class="small muted">Avalie uma opção por vez. Nenhuma alteração foi aplicada.</p>'+cards.join('')+'</section>';
  }

  function weeklyMusclePanel(preview,asOf,weekStart,recovery){
    const H=window.ForjaMuscleHistory;
    if(!H?.analyze||!BALANCE?.TARGETS)return '';
    const analyze=(days,strengthSessions=state.sessions)=>H.analyze({today:asOf,days,strengthSessions});
    const recent=analyze(7),month=analyze(30);
    const familiar=new Set(month.regions.flatMap(r=>r.exercises.map(e=>e.id)));
    const bySide=new Set(state.sessions.flatMap(s=>s.entries.filter(e=>e&&Object.hasOwn(e,"sideSeries")).map(e=>e.id)));
    const painful=new Set(state.sessions.filter(s=>s.day>=month.startDay&&s.day<=asOf)
      .flatMap(s=>s.entries.filter(e=>Number(e?.pain)>0).map(e=>e.id)));
    function describe(ex){
      const info=ANATOMY?.describe(ex.id);
      return {id:ex.id,name:ex.name,group:ex.group,main:info?.main||[],
        lower:info?.body==='lower'||ex.knee,familiar:familiar.has(ex.id),
        safe:!!info&&ex.active&&!painful.has(ex.id)&&!uniSetsAPI?.classification(ex.id)&&
          !bySide.has(ex.id)&&!SETS.isTimed(ex.id)};
    }
    const planned=preview.rows.map(row=>{
      const direct=Object.create(null),items=[];
      for(const ex of currentExercises(row.blockId,row.date)){
        const sets=workoutSets(ex,weeklyEffect(row.blockId,row.date)).filter(s=>!s.warmup).length;
        items.push({...describe(ex),sets});
        for(const id of ANATOMY?.describe(ex.id)?.main||[])direct[id]=(direct[id]||0)+sets;
      }
      return {id:row.blockId,date:row.date,items,total:items.reduce((n,e)=>n+e.sets,0),direct,review:row.muay||Boolean(row.reasons?.length)};
    });
    const week=analyze(7,state.sessions.filter(s=>s.day>=weekStart&&s.day<=asOf));
    const previous=[21,14,7].map(n=>H.analyze({days:7,strengthSessions:state.sessions,
      today:new Date(Date.parse(asOf+'T12:00:00Z')-n*86400000).toISOString().slice(0,10)}));
    const report=window.ForjaWeeklyPlanner.muscleReview({previous,month,recent,
      week,targets:BALANCE.TARGETS,planned,asOf,caution:recovery.rest||Number(maxKneePain())>0||
        recovery.checkin?.fatigue==='moderada'||preview.protectedDays.length>0});
    if(report.status==='insufficient_history')
      return '<p class="small muted" data-muscle-status>Histórico insuficiente para comparar grupos. São necessárias 3 sessões em 30 dias, cobertura de pelo menos 80% e séries por lado completas.</p>';
    if(!report.rows.length)return '<p class="small muted" data-muscle-status>Nenhum grupo sinalizado pelos critérios de baixo volume direto.</p>';
    const item=r=>`<div class="mt-12" data-volume-region="${esc(r.id)}"><strong>${esc(r.label)}</strong>
      <div class="small muted">7 dias · ${r.direct7} diretas e ${r.indirect7} indiretas<br>30 dias · ${r.direct30} diretas</div>
      ${r.trend?'<div class="small">Diretas por semana · '+r.trend.concat(r.direct7).join(' → ')+'</div>':''}
      <div class="small">${weekStart<=asOf?'Semana · '+r.weekDirect+' diretas feitas · ':''}${r.projected?r.projected+' previstas em '+esc(r.blocks.join(', ')):'Sem séries diretas previstas'}</div>
      ${r.review?'<small>Rever recuperação antes de ajustar.</small>':''}</div>`;
    const rows=report.rows;
    return `<details class="plan-library-accordion" data-muscle-review>
      <summary>Volume direto baixo ou em queda · ${rows.length}</summary>
      <p class="small muted">Grupos com pouco trabalho direto em 30 dias e nenhum em 7 dias, ou com menos séries nos últimos 7 dias que em cada uma das 3 semanas anteriores. A participação indireta conta à parte. A prévia não indica que você deva aumentar o volume.</p>
      ${weeklyOptionsHTML(report,planned,recent,month,recovery,asOf,describe)}
      ${rows.slice(0,3).map(item).join('')}
      ${rows.length>3?'<details class="mt-12"><summary>Ver outros grupos ('+(rows.length-3)+')</summary>'+rows.slice(3).map(item).join('')+'</details>':''}
      </details>`;
  }

  function previewAvailability(btn){
    const root=btn.closest('details'),panel=root.querySelector('[data-week]:not([hidden])');
    const output=root.querySelector('[data-week-preview]');
    const asOf=today(),weekStart=panel.dataset.week,availability=readAvailability(panel);
    const profiles={},trained={},occupied=[];
    const anatomy=ex=>ANATOMY?.describe(ex.id);
    for(const session of state.sessions){
      if(!E.sessionActivity(session).performed)continue;
      const d=new Date(session.timestamp);
      const date=session.day||[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
      occupied.push(date);
      for(const entry of session.entries){
        if(!entry||entry.skipped||session.skipped?.some?.(x=>(x?.id||x)===entry.id))continue;
        if(E.sessionActivity({entries:[entry]}).performed)
          (trained[date]??=[]).push(...(anatomy(entry)?.main||[]));
      }
    }
    const blocksByDay={};
    for(const date of availability.availableDays){
      profiles[date]={};
      for(const id of DATA.rotation){
        const exercises=currentExercises(id,date);
        if(!exercises.length)continue;
        const mapped=exercises.map(anatomy).filter(Boolean);
        profiles[date][id]={lower:mapped.some(x=>x.body==='lower')||exercises.some(e=>e.knee),
          muscles:[...new Set(mapped.flatMap(x=>x.main||[]))]};
      }
      blocksByDay[date]=Object.keys(profiles[date]);
    }
    const weeks={...state.weeklyAvailability};
    for(const p of root.querySelectorAll('[data-week]'))weeks[p.dataset.week]=readAvailability(p);
    const planned=Object.assign({},...Object.values(weeks).map(w=>w.muayEffort||{}));
    const recovery=window.ForjaWeeklyPlanner.recoveryContext({asOf,planned,
      recorded:state.muay.sessions,checkin:checkin(),trained,healthSignals:HEALTH?.recoverySignals?.(state,asOf)});
    const queue=getNext();
    const preview=window.ForjaWeeklyPlanner.suggestWeek({weekStart,asOf,availability,queue,
      occupied,blocksByDay,recovery,profiles,hasDraft:Boolean(ui.draft)});
    const labels=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
    const messages={preserve_draft:'Retome o treino em andamento antes de simular a semana.',
      review_sides:'Revise os registros por lado antes de simular.',invalid_week:'Reabra a tela para atualizar as datas.'};
    output.hidden=false;
    if(preview.status!=='review_week'){output.textContent=messages[preview.status];return;}
    const lines=['Prévia da rodada atual · '+dateBR(weekStart)];
    if(weekStart>asOf)lines.push('Simulação independente com os blocos pendentes de hoje.');
    if(!availability.availableDays.length)lines.push('Marque os dias de musculação para distribuir os blocos.');
    if(availability.availableDays.includes(asOf)){
      if(occupied.includes(asOf))lines.push('Hoje · treino já registrado');
      else if(queue.rest||recovery.rest)lines.push('Hoje · descanso sugerido por esforço ou recuperação');
    }
    for(const date of preview.protectedDays){
      if(date!==asOf||(!queue.rest&&!recovery.rest&&!occupied.includes(date)))
        lines.push(dateBR(date).slice(0,5)+' · Muay Thai previsto em 9–10/10. Dia reservado na simulação.');
    }
    for(const {date,blockId,muay,reasons} of preview.rows){
      lines.push(labels[new Date(date+'T12:00:00Z').getUTCDay()]+' '+dateBR(date).slice(0,5)+
        ' · Bloco '+blockId+(muay?' · Muay Thai no mesmo dia':''));
      if(reasons)lines.push('Rever · '+reasons.join(' · '));
    }
    if(preview.unplacedIds.length)lines.push('Sem data nesta semana · '+preview.unplacedIds.join(', '));
    lines.push('A simulação não altera a ficha nem a fila.');
    output.textContent=lines.join('\n');
    const panelHTML=weeklyMusclePanel(preview,asOf,weekStart,recovery);
    if(panelHTML)output.insertAdjacentHTML('beforeend','<div style="white-space:normal">'+panelHTML+'</div>');
    output.scrollIntoView({block:'nearest'});
  }

  function saveAvailability(btn){
    const panels=Array.from(btn.closest('details').querySelectorAll('[data-week]'));
    const changed=panels.filter(p=>p.dataset.edited||(!p.hidden&&!state.weeklyAvailability?.[p.dataset.week]));
    if(!changed.length)return notify('Disponibilidade já salva',true);
    const updates=Object.fromEntries(changed.map(p=>[p.dataset.week,readAvailability(p)]));
    const weeks={...state.weeklyAvailability,...updates};
    if(!window.ForjaWeeklyPlanner.validAvailability(weeks))return notify('Confira os dias selecionados.');
    if(!confirm(changed.map(p=>dateBR(p.dataset.week)+' · '+availabilitySummary(updates[p.dataset.week])).join('\n')+'\nSalvar disponibilidade?'))return;
    const snap=ensureUniSnap();
    if(!snap.ok||JSON.stringify(snap.state.weeklyAvailability)!==JSON.stringify(state.weeklyAvailability))
      return notify('Não foi possível confirmar os dados. Reabra o FORJA.');
    const result=uniStorage.saveOtherState(snap.raw,{...snap.state,weeklyAvailability:weeks});
    if(!result.ok)return notify('Não foi possível salvar a disponibilidade. Tente novamente.');
    const after=uniStorage.snapshot();
    if(!after.ok||JSON.stringify(after.state.weeklyAvailability)!==JSON.stringify(weeks))
      return notify('Gravação não confirmada. Reabra o FORJA.');
    state.weeklyAvailability=after.state.weeklyAvailability;
    queueNotificationSync();
    changed.forEach(p=>{delete p.dataset.edited;p.querySelector('p').textContent=availabilitySummary(weeks[p.dataset.week]);});
    notify('Disponibilidade salva',true);
  }

  function plannedMetrics(id){
    const effect=weeklyEffect(id,today());
    const rows=currentExercises(id).map(ex=>{
      const sets=workoutSets(ex,effect);
      return {id:ex.id,name:ex.name,count:sets.length,warmups:sets.filter(s=>s.warmup).length,
        seconds:SETS.isTimed(ex)?Math.round((Number(ex.low)+Number(ex.high))/2):45};
    });
    return {rows,...FOCUS.blockSummary(rows,state.sessions,id)};
  }
  function showPlanMetrics(){
    const m=plannedMetrics(ui.plan);
    const dialog=document.createElement('dialog');
    dialog.className='model-dialog block-detail';
    dialog.setAttribute('aria-labelledby','block-detail-title');
    const timing=m.samples?'Média de '+m.samples+' treino(s) semelhantes, do início até salvar, incluindo pausas.':
      'Estimativa com 45 s por série ou o tempo médio da faixa planejada nas séries por tempo. Inclui uma pausa entre séries, sem pausa final.';
    const rest=m.restCount?'Média de '+m.restCount+' pausas cronometradas.':'Referência do cronômetro até haver pausas registradas.';
    dialog.innerHTML='<header><strong id="block-detail-title">Bloco '+esc(ui.plan)+' · '+m.sets+' séries</strong><button aria-label="Fechar">×</button></header>'+
      '<h3>'+m.minutes+' min · '+(m.samples?'Tempo médio':'Tempo estimado')+'</h3><p class="small muted">'+timing+'</p>'+
      '<h3>'+m.rest+' s · Descanso</h3><p class="small muted">'+rest+' Consideramos até cinco treinos com os mesmos exercícios e número de séries.</p>'+
      '<h3>'+m.rows.length+' exercícios</h3>'+m.rows.map(r=>'<div class="model-pair"><div>'+esc(r.name)+'<b>'+r.count+' séries</b></div>'+
        (r.warmups?'<small>Inclui '+r.warmups+' de aquecimento</small>':'')+'</div>').join('');
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();
  }
  const planRegions={
    chest:'Peito',lats:'Costas',midTraps:'Costas',upperTraps:'Costas',rhomboids:'Costas',lumbar:'Costas',
    frontDelts:'Ombros',sideDelts:'Ombros',rearDelts:'Ombros',biceps:'Bíceps',triceps:'Tríceps',
    forearms:'Antebraços',abs:'Abdômen',obliques:'Abdômen',quadriceps:'Quadríceps',hamstrings:'Posteriores',
    glutes:'Glúteos',hipAbductors:'Quadril',adductors:'Quadril',calves:'Panturrilhas'
  };
  function planNotice(ex,hint){
    if(!hint)return '';
    const [icon,label]=({
      'possivel-duplicidade':['alert','Possível duplicidade'],
      'entre-blocos':['layers','Outro bloco'],
      sobreposicao:['layers','Variações semelhantes'],
      especificar:['sliders','Ajustar exercício']
    })[hint.kind]||['info','Orientação'];
    return `<button type="button" class="plan-notice" data-action="plan-notice" aria-expanded="false" aria-label="${label} · ${esc(ex.name)}" title="${label}">${fi(icon)}</button>`;
  }
  function planPicker(all,hints){
    const groups=new Map();
    for(const ex of all){
      const region=planRegions[ANATOMY?.describe(ex.id)?.main?.[0]]||'Outros';
      if(!groups.has(region))groups.set(region,[]);
      groups.get(region).push(ex);
    }
    if(!groups.size)return '';
    const tabs=[...groups].map(([name,items])=>
      `<button type="button" data-region-choice="${name}">${name} <b>${items.filter(x=>x.active).length}/${items.length}</b></button>`).join('');
    return `<div class="plan-regions" role="group" aria-label="Exercícios ativos por região">${tabs}</div>
      <div class="plan-region-pages">${[...groups].map(([name,items])=>
        `<section class="plan-exercises-list" aria-label="${name}" data-region-page="${name}">${items.map(ex=>
          `<article class="plan-exercise-item ${ex.active?'':'is-inactive'}">
           <div class="plan-exercise-detail">
            <h3><button type="button" class="plan-exercise-edit" data-action="edit-ex" data-ex="${esc(ex.id)}" aria-label="Editar ${esc(ex.name)}">
             <span aria-hidden="true">${ANATOMY?.thumbnail(ex.id)||fi('dumbbell')}</span>
             <span>${esc(ex.name)}<small class="plan-exercise-meta">${ex.sets} × ${ex.low}–${ex.high} ${resultUnit(ex)}${ex.knee?' · Joelho':''}</small></span>
             ${hints.has(ex.id)?'':fi('edit','fi-sm')}</button></h3>
           </div>
           ${planNotice(ex,hints.get(ex.id))}
           <label class="plan-exercise-state"><input class="switch" type="checkbox" aria-label="Ativar ${esc(ex.name)}" data-ex-active="${esc(ex.id)}" ${ex.active?'checked':''}/></label>
           ${window.ForjaEvidence?.renderPlanHint(hints.get(ex.id))||''}
          </article>`).join('')}</section>`).join('')}</div>`;
  }
  function mountPlanPicker(editor){
    const pages=editor.querySelector('.plan-region-pages');
    if(!pages)return;
    const tabs=[...editor.querySelectorAll('[data-region-choice]')];
    function select(i){
      const tab=tabs[i];
      if(!tab)return;
      ui.planRegion=tab.dataset.regionChoice;
      tabs.forEach((button,j)=>{
        button.setAttribute('aria-pressed',String(j===i));
        pages.children[j].hidden=j!==i;
      });
      const rail=tab.parentElement;
      rail.scrollLeft=tab.offsetLeft-(rail.clientWidth-tab.offsetWidth)/2;
    }
    tabs.forEach((tab,i)=>tab.onclick=()=>select(i));
    const restore=()=>select(Math.max(0,tabs.findIndex(tab=>tab.dataset.regionChoice===ui.planRegion)));
    restore();
    editor.addEventListener('toggle',()=>{if(editor.open)restore()});
    let start;
    pages.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
    pages.addEventListener('touchend',e=>{
      if(!start)return;
      const end=e.changedTouches[0],dx=end.clientX-start.clientX,dy=end.clientY-start.clientY;
      start=null;
      if(Math.abs(dx)>48&&Math.abs(dx)>2*Math.abs(dy))
        select(tabs.findIndex(t=>t.dataset.regionChoice===ui.planRegion)-Math.sign(dx));
    },{passive:true});
  }

  function activeCustomTemplate(){
    if(!state.activeTemplateId||!Array.isArray(state.customTemplates))return null;
    return state.customTemplates.find(t=>t?.id===state.activeTemplateId)||null;
  }
  function hasAnyActiveDraft(){
    return Boolean(ui.draft||state.muay?.draft||localStorage.getItem(DRAFT_KEY)!==null);
  }
  function renderActiveTemplateBanner(resolved){
    const tpl=activeCustomTemplate();
    if(!tpl)return '';
    const tempActive=resolved?.source==='temporary'?state.planLibrary?.temporary:null;
    const selectedId=ui.activeTemplateBlock&&tpl.blocks.some(b=>b.id===ui.activeTemplateBlock)?ui.activeTemplateBlock:tpl.blocks[0].id;
    const blk=tpl.blocks.find(b=>b.id===selectedId)||tpl.blocks[0];
    const weekNames=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
    const icons=window.ForjaTemplates?.muscleIcons?.(blk.groups.flat(),2)||'';
    const blkStats=window.ForjaTemplates?.volume?.([blk])||{items:[],count:0};
    return `<section class="card model-active-card" aria-label="Ficha ativa personalizada">
      <div class="model-active-head">
        <span class="model-badge model-badge-active">Ficha ativa</span>
        <button type="button" class="button-inline" data-action="active-template-edit" data-id="${esc(tpl.id)}">Trocar / editar</button>
      </div>
      <h2>${esc(tpl.name)}</h2>
      ${tempActive?`<p class="callout warn small">Ficha temporária/Personal em vigor até ${esc(dateBR(tempActive.end))}. Sua ficha «${esc(tpl.name)}» segue preservada.</p>`:''}
      <div class="model-active-blocks" role="group" aria-label="Treinos de ${esc(tpl.name)}">
        ${tpl.blocks.map(b=>`<button type="button" class="tab-chip ${b.id===blk.id?'selected':''}" data-action="active-template-select" data-block="${b.id}" aria-pressed="${b.id===blk.id}"><strong>${b.id}</strong>${Number.isInteger(b.day)?`<small>${weekNames[b.day]}</small>`:''}</button>`).join('')}
      </div>
      <div class="model-active-summary">
        <span class="model-block-muscles" aria-hidden="true">${icons}</span>
        <div><strong>${esc(blk.name)}</strong><small>${blkStats.items.length} ex. · ${blkStats.count} séries${Number.isInteger(blk.day)?' · '+weekNames[blk.day]:''}</small></div>
      </div>
      <button type="button" class="primary full btn-with-icon" data-action="active-template-start" data-block="${blk.id}">${fi('startTrain')}<span>Iniciar treino ${blk.id}</span></button>
      <div class="model-active-foot">
        <button type="button" class="button-inline" data-action="active-template-clear">Voltar para ficha habitual</button>
      </div>
    </section>`;
  }
  function renderPlans() {
    const next=getNext(), p=planFor(ui.plan);
    const hasLib=Object.hasOwn(state,'planLibrary');
    const resolved=resolveEffectivePlan(today());
    const effective=currentExercises(ui.plan);
    const all=state.exercises.filter(x=>x.group===ui.plan);
    const lastBlock=latestSessions().find(s=>s.planId===p.id&&!CARDIO.isStandalone(s)&&s.entries.some(en=>entryHasConfirmedWork(en,s)));
    const activeCount=effective.length,metrics=plannedMetrics(ui.plan);
    const blockAbsent=hasLib&&(resolved?.source==='base'||resolved?.source==='temporary')&&!(resolved.blocks||[]).some(b=>b.id===ui.plan);
    const planHints=new Map((window.ForjaEvidence?.planHints(state.exercises,p.id,state.sessions,today(),SETS.workSets)||[]).map(h=>[h.id,h]));
    const isNext=!next.sideReviewRequired&&next.pending[0]===ui.plan;
    return `${resumeBanner()}
      ${window.ForjaTemplates?'<button type="button" class="model-link model-open" data-action="model-open">'+fi('layers','fi-sm')+' Minhas fichas <span>Escolher ou criar ›</span></button>':''}
      ${renderActiveTemplateBanner(resolved)}
      <section class="workout-plan-top" aria-label="Planejamento da musculação">
        ${next.sideReviewRequired?'<button type="button" class="secondary full" data-action="history-review">'+fi('alert')+' Revisar registros por lado</button>':''}
      <div class="tabs plan-block-selector" role="group" aria-label="Escolher grupo de treino">
      ${DATA.plans.map(plan => {
        const label=plan.title.split(" ")[0], [status,description,path]=blockStatus(next,plan.id);
        const icons=window.ForjaTemplates?.muscleIcons?.(currentExercises(plan.id),2)||'';
        return `<button type="button" class="tab-chip plan-block-choice ${ui.plan===plan.id?'selected':''}" data-action="select-plan" data-plan="${plan.id}" aria-pressed="${ui.plan===plan.id}" data-block-status="${status}" aria-label="Bloco ${plan.id}: ${esc(label)} · ${description}">
          <span class="plan-choice-code">${path?'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>':''}${blockIcon(plan.id,true)}</span>${icons?'<span class="plan-choice-muscles" aria-hidden="true">'+icons+'</span>':'<span class="plan-choice-name">'+esc(label)+'</span>'}</button>`;
      }).join('')}</div></section>
      <section class="workout-banner workout-banner-compact">
        <div class="block-intro">
          <span class="section-eyebrow">${isNext?'PRÓXIMO TREINO':!next.sideReviewRequired&&next.completed.includes(p.id)?'JÁ FEITO NESTA RODADA':'TREINO SELECIONADO'} ${blockIcon(p.id)}${resolved?.source==='temporary'?' · TEMPORÁRIA':''}</span>
          <h1>${esc(p.title)}</h1>

          ${metrics.sets?`<button class="block-metrics" data-action="plan-metrics" aria-haspopup="dialog" aria-label="Ver detalhes. ${metrics.samples?'Média':'Estimativa'} de ${metrics.minutes} minutos, ${activeCount} exercícios, ${metrics.sets} séries, descanso ${metrics.restCount?'médio':'padrão'} de ${metrics.rest} segundos">
            <span class="block-minutes">${fi('clock','fi-sm')}${metrics.minutes} min</span>
            <span>${fi('dumbbell','fi-sm')}${activeCount} ex.</span>
            <span>${fi('layers','fi-sm')}${metrics.sets} séries</span>
            <span><svg class="fi fi-sm" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/></svg>${metrics.rest} s</span>
            ${fi('info','fi-sm')}
          </button>`:''}
        </div>
        ${blockAbsent?'<p class="small muted">Este bloco não faz parte da ficha vigente para hoje.</p>':''}
        <button class="primary full btn-with-icon" data-action="start" data-plan="${p.id}" ${(hasLib&&!effective.length)?'disabled':''}>${fi('startTrain')}<span>Iniciar treino ${p.id}</span></button>
          <p class="routine-last">${fi('calendar','fi-sm')}${lastBlock?'Último treino do bloco · '+dateBR(lastBlock.day):'Bloco ainda sem treino registrado'}</p>
        ${(hasLib||weeklyEffect(ui.plan,today()))&&effective.length?`<details class="training-preview"><summary>Ver exercícios</summary><p class="small muted" data-fa2-preview-ids="${esc(effective.map(ex=>ex.id).join(','))}">${effective.map(ex=>esc(ex.name)).join(' · ')}</p></details>`:''}
      </section>
      <section class="free-entrypoint free-entrypoint-compact" aria-label="Treino livre">
        <button type="button" class="secondary full free-entry-btn" data-action="free-start"><span class="home-row-head"><span class="free-emblem-slot" aria-hidden="true">${emblem('treinoLivre',36,'forja-emblem-btn')}</span><span><strong>Treino livre</strong><small>Sem iniciar A/B/C/D</small></span></span><span class="forja-plus-badge" aria-hidden="true">+</span></button></section>
      ${adjustmentControls()}
      <div class="plans-tools-grid" aria-label="Ferramentas de treino">
        ${window.ForjaConsultiveUI?.renderPlansAssistant?.(state,p,today())||''}
        <details class="plan-exercises plan-editor-accordion" id="plan-editor" ${ui.planEditorReturn===p.id?'open':''}>
          <summary><span class="fi-label">${fiBadge('edit','amber')}<span>Editar ficha</span></span><small>${activeCount}/${all.length}${planHints.size?' · '+fi('info','fi-sm')+' '+planHints.size:''}</small><span class="plans-tool-chevron" aria-hidden="true">${fi('expandSec','fi-sm')}</span></summary>
          ${planPicker(all,planHints)}
          <div class="plan-editor-actions"><button class="secondary" data-action="add-ex" data-plan="${ui.plan}">+ Adicionar exercício</button></div>
        </details>
        ${renderAvailability()}
        ${(()=>{
          const lib=state.planLibrary;
          const temp=lib?.temporary;
          const draftCheck=planStoreAPI?.resolveActive(state,today(),Boolean(ui.draft));
          const statusLabel=draftCheck?.status==='preserve_draft'?'Rascunho':resolved?.source==='temporary'?'Temporária':lib?'Habitual':'Padrão';
          const tempBlock=temp?.blocks?.find(b=>b.id===ui.plan);
          const tempChecked=new Set(tempBlock?tempBlock.exerciseIds:effective.map(e=>e.id));
          const candidates=state.exercises.filter(e=>e.group===ui.plan||tempChecked.has(e.id)||Boolean(uniSetsAPI?.classification(e.id)));
          const habitual=lib?.base.find(b=>b.id===ui.plan)?.exerciseIds.map(exerciseFor).filter(Boolean)||[];
          const ordered=[...Array.from(tempChecked,exerciseFor).filter(Boolean),...candidates.filter(e=>!tempChecked.has(e.id))];
          return '<details class="plan-exercises plan-library-accordion" id="fa2-plan-library"><summary><span class="fi-label">'+fiBadge('layers','blue')+'<span>Ficha temp.</span></span><small>'+statusLabel+'</small><span class="plans-tool-chevron" aria-hidden="true">'+fi('expandSec','fi-sm')+'</span></summary>'+
            '<p class="small muted">A temporária vale até a data final. Depois, a habitual volta automaticamente.</p>'+
            '<div class="row-between mt-8"><button type="button" class="secondary small-button" data-action="fa2-save-habitual">Salvar ficha habitual</button>'+
            (temp?'<button type="button" class="button-inline" data-action="fa2-clear-temporary">Voltar para habitual</button>':'')+'</div>'+
            (habitual.length?'<details class="mt-8" id="habitual-order"><summary>Ordenar habitual · '+esc(ui.plan)+'</summary><div>'+orderRows(habitual)+'</div><button type="button" class="secondary small-button" data-action="save-base-order">Salvar ordem habitual</button></details>':'')+
            '<div class="field mt-12"><label for="fa2-temp-start">Início da ficha temporária</label><input id="fa2-temp-start" type="date" value="'+esc(temp?.start||today())+'"></div>'+
            '<div class="field mt-8"><label for="fa2-temp-end">Fim da ficha temporária (inclusivo)</label><input id="fa2-temp-end" type="date" value="'+esc(temp?.end||today())+'"></div>'+
            '<div class="field mt-12"><span>Exercícios temporários do bloco '+esc(ui.plan)+'</span><div class="plan-exercises-list mt-8">'+
            '<input type="search" aria-label="Filtrar exercícios temporários" placeholder="Buscar exercício" data-temp-search>'+
            orderRows(ordered,tempChecked)+
            '</div></div>'+
            '<button type="button" class="secondary small-button mt-8" data-action="fa2-save-temporary">Salvar ficha temporária</button></details>';
        })()}
      </div>`;
  }


  function renderFreeOptions(){
    const typed=ui.freeSearch.trim();
    const pool=typed&&SEARCH
      ? SEARCH.search({exercises:F.options([...state.exercises,...(ui.draft?.editExercises||[])],FREE.isHistoryEdit(ui.draft)?{...ui.draft,skipped:[]}:ui.draft),query:typed,state}).slice(0,25)
      : FREE.options([...state.exercises,...(ui.draft?.editExercises||[])],ui.draft,ui.freeSearch,ui.freeAll).map(exercise=>({exercise}));
    return pool.length?renderVariations(pool,({exercise:ex})=>{
      const core=ex.complement==='abdomen'||/abdom|core|obl[ií]qu|dead.bug/i.test(
        [ex.name,ex.muscle,...(ex.aliases||[])].join(' '));
      return '<div class="free-choice-card"><button type="button" class="free-exercise-choice" data-action="free-add" data-ex="'+esc(ex.id)+'">'+
        '<span><strong>'+esc(ex.name)+'</strong><small>'+esc(ex.muscle||ex.group||'Exercício')+
        (SETS.isTimed(ex)?' · por tempo (s)':SETS.allowsZero(ex)?' · sem carga adicional':' · '+esc(ex.unit||'kg'))+'</small></span>'+
        '<span class="free-exercise-choice-add" aria-hidden="true">+</span></button><div class="catalog-panels">'+catalogMuscles(ex)+catalogRecommendation(ex)+'</div></div>';
    },typed):'<p class="small muted">'+(typed?'Nenhum exercício encontrado. Experimente outro termo.':
      'Não há mais sugestões de abdômen disponíveis; abra o catálogo completo.')+'</p>';
  }
  function freeCompletionText(draft){
    const stats=FREE.count(draft),cardio=CARDIO.parse(draft?.cardio);
    if(!cardio.ok)return 'Revise o cardio.';
    const summary=[];
    if(stats.performed)summary.push(stats.performed+(stats.performed===1?' exercício':' exercícios'));
    if(stats.sets)summary.push(stats.sets+(stats.sets===1?' série':' séries'));
    if(cardio.totalMinutes)summary.push(fmt(cardio.totalMinutes)+' min de cardio');
    return summary.join(' · ')||(FREE.isFree(draft)?'Registre uma série ou cardio.':'Registre uma série efetiva.');
  }
  function renderFreeWorkout(){
    const d=ui.draft,stats=FREE.count(d),editing=FREE.isHistoryEdit(d);
    const model=!editing&&window.ForjaTemplates?.selected(d,state.customTemplates);
    const muay=state.muay.sessions.find(s=>s.id===d.afterMuayId&&s.day===d.day);
    const entries=Object.values(d.entries);
    const last=entries.length?entries.at(-1).id:null;
    const setsBody=entries.map((en,i)=>{
      const ex=editExerciseFor(en.id);
      if(!ex)return '<p class="callout warn">Exercício ausente do catálogo. O registro original continua protegido.</p>';
      const completed=SETS.workSets(en).length;
      const target=model&&window.ForjaTemplates.hint(model,ex.id);
      const thumb=ANATOMY?.thumbnail?.(ex.id,ui.anatomyViews[ex.id])||'';
      return '<section class="card free-exercise-card" data-free-exercise="'+esc(ex.id)+'">'+
        '<div class="row-between free-exercise-head'+(thumb?' has-map':'')+'">'+thumb+'<div><span class="section-eyebrow">EXERCÍCIO '+(i+1)+'</span>'+
        '<h3>'+esc(ex.name)+'</h3>'+(SETS.flexible.has(ex.id)?'':'<small>'+completed+(completed===1?' série':' séries')+'</small>')+'</div>'+
        '<button type="button" class="button-inline" data-action="free-remove" data-ex="'+esc(ex.id)+'" aria-label="Retirar '+esc(ex.name)+'">Retirar</button></div>'+
        (target?'<p class="small model-target">'+esc(target)+'</p>':'')+
        (SETS.flexible.has(ex.id)?'':'<p class="small muted">'+(SETS.isTimed(ex)?
          'Tempo em segundos · 0 kg sem carga extra.':
          SETS.allowsZero(ex)?'Peso do corpo: use 0 kg se não adicionou carga.':
          'Preencha carga e repetições.')+
          (ex.repPerSide?(SETS.isTimed(ex)?' Registre os segundos de cada lado; ambos compõem uma série.':' Repetições por lado.'):'')+'</p>')+
        modeSwitch(en,ex)+seriesEditorFor(en,ex)+
        exerciseNote(en)+
        (hasSideSeries(en)?'':'<div class="free-set-actions"><button type="button" class="secondary small-button" data-action="add-set" data-ex="'+esc(ex.id)+'" '+
          (en.sets.length>=12?'disabled':'')+'>+ Série</button>'+
        '<button type="button" class="button-inline" data-action="remove-set" data-ex="'+esc(ex.id)+'" '+
          (en.sets.length<=1?'disabled':'')+'>− Última série</button>'+
        (uniSetsAPI?.classification(ex.id)&&!en.sets.some(s=>SETS.performed(s,ex))&&!editing?'<button type="button" class="secondary small-button" data-action="enable-unilateral" data-ex="'+esc(ex.id)+'">Registrar por lado</button>':'')+'</div>')+'</section>';
    }).join('');
    return '<div class="free-workout'+(editing?' history-edit-workout':'')+'" aria-label="'+(editing?'Editar treino registrado':'Registro de treino livre')+'">'+
      (editing?headline('Histórico','Editar treino','Corrija somente este registro. A ficha de exercícios não será alterada.'):
        model?headline('Minhas fichas · Treino livre',model.id+' · '+model.name,model.note||'As duplas estão identificadas nos exercícios.'):headline('Registro rápido','Treino livre','Inclua os exercícios e o cardio que fez. Nenhum bloco A/B/C/D será concluído.'))+
      '<div class="callout workout-status-callout '+(ui.draftSaveOk?'good':'warn')+'"><strong>'+
      (editing?(ui.recovered?'Edição recuperada.':'Registro original protegido até salvar.'):(ui.recovered?'Treino livre recuperado.':'Treino em andamento'))+'</strong>'+
      '<span class="draft-status" id="draft-status" role="status">'+esc(draftStatusText())+'</span></div>'+
      (!editing&&entries.length?renderRestTimer():'')+
      '<section class="card free-workout-meta"><div class="row-between"><div><strong>'+(editing?esc(planFor(d.planId).title):'Registro avulso')+'</strong>'+
      '</div>'+
      '<span class="pill green">'+(editing?'Edição':'Só hoje')+'</span></div>'+
      '<div class="field mt-12"><label for="free-day">Data do treino</label>'+
      '<input id="free-day" type="date" data-free-day value="'+esc(d.day)+'" max="'+today()+'"></div>'+
      (muay?'<p class="free-workout-linked">Após Muay Thai em '+dateBR(muay.day)+'. Os treinos ficam separados no histórico.</p>':'')+
      '</section>'+
      renderCardio()+
      (editing||model?'<details class="card free-catalog history-edit-catalog"><summary>Adicionar exercícios ao registro</summary>':'<section class="card free-catalog"><h2 class="section-title">Adicionar exercícios</h2>')+
      '<div class="field"><label class="catalog-sr" for="free-search">Buscar no catálogo</label>'+
      '<input id="free-search" data-free-search type="search" autocomplete="off" placeholder="Buscar exercício" value="'+esc(ui.freeSearch)+'"></div>'+
      '<div id="free-exercise-results" class="free-exercise-results" aria-label="Exercícios disponíveis">'+renderFreeOptions()+'</div>'+
      '<button type="button" class="button-inline free-catalog-expand" data-action="free-expand">'+
      (ui.freeAll?'Ver apenas sugestões rápidas':'Ver catálogo completo')+'</button>'+
      '<details class="free-custom"><summary>+ Exercício avulso</summary>'+
      '<div class="field mt-12"><label for="free-custom-name">Nome do exercício</label>'+
      '<input id="free-custom-name" maxlength="100" placeholder="Ex.: abdominal com bola"></div>'+
      '<div class="field mt-12"><label for="free-custom-mode">Tipo de carga</label>'+
      '<select id="free-custom-mode"><option value="bodyweight">Peso do corpo (0 kg extra)</option>'+
      '<option value="weight">Com carga (kg)</option></select></div>'+
      '<button type="button" class="secondary full mt-12" data-action="free-custom-add">+ Adicionar exercício avulso</button>'+
      '<p class="tiny muted">Exercícios personalizados não recebem classificação muscular automática. '+(editing?'O exercício novo só será salvo no catálogo pessoal ao confirmar a edição.':'A opção fica salva no catálogo pessoal, sem ativar fichas.')+ '</p></details>'+(editing||model?'</details>':'</section>')+
      '<section aria-label="Exercícios deste treino"><div class="row-between free-exercises-title"><h2 class="section-title">O que você fez</h2>'+
      '<span id="free-count" class="pill">'+stats.performed+' exercícios · '+stats.sets+' séries</span></div>'+
      (entries.length?setsBody:'<div class="card free-empty">Nenhum exercício adicionado. Escolha um abdominal ou pesquise qualquer exercício.</div>')+
      '</section>'+
      '<section class="card free-completion"><h2 class="section-title">'+(editing?'Salvar correção':'Concluir registro')+'</h2>'+
      '<p id="free-completion-status" class="small muted">'+esc(freeCompletionText(d))+'</p>'+
      (editing&&(d.kneeNextDay!==''||entries.some(en=>editExerciseFor(en.id)?.knee))?
        '<div class="field mt-12"><label for="edit-knee-next-day">Joelho no dia seguinte (se avaliado)</label><select id="edit-knee-next-day" data-draft-meta="kneeNextDay">'+painOptions(d.kneeNextDay)+'</select></div>':'')+
      workoutExtras(d)+'<div class="free-completion-actions"><button type="button" class="primary full" data-action="finish">'+(editing?'Salvar alterações':'Salvar treino')+'</button>'+
      '<button type="button" class="button-inline" data-action="cancel">'+(editing?'Cancelar edição':'Descartar rascunho')+'</button></div></section></div>';
  }

  function currentMode(en){
    return en.nextMode || (SETS.paired(en.sets.at(-1))?'unilateral':'bilateral');
  }
  function modeSwitch(en,ex){
    if(hasSideSeries(en))return '';
    const progress='<div class="execution-progress" data-progress-id="'+esc(en.id)+'">'+executionProgress(en)+'</div>';
    if(!SETS.flexible.has(ex.id))return FREE.isHistoryEdit(ui.draft)?'':progress;
    const mode=currentMode(en);
    const buttons=['bilateral','unilateral'].map(m=>
      '<button type="button" data-action="execution-mode" data-ex="'+esc(ex.id)+'" data-mode="'+m+'" aria-pressed="'+(mode===m)+'">'+(m==='bilateral'?'Bilateral':'Unilateral')+'</button>').join('');
    return progress+'<div class="execution-mode" role="group" aria-label="Execução das próximas séries">'+buttons+'</div>';
  }
  function nextSeries(ex,mode,index,warmup=false){
    const side=mode==='unilateral';
    const last=E.historyOf(state.sessions,ex.id,side?'left':undefined).find(h=>!h.session.adjustedIds?.includes(ex.id));
    const source=last?.session.entries.find(e=>e.id===ex.id);
    const rows=source?.sets.filter(s=>SETS.paired(s)===side&&!!s.warmup===warmup)||[];
    const ref=rows[index]||rows.at(-1);
    return side?SETS.blankPair(ref,warmup):{load:ref?.load??'',reps:'',rir:'',warmup};
  }
  function changeMode(en,ex,mode){
    if(!SETS.flexible.has(ex.id)||mode===currentMode(en))return;
    if(mode==='unilateral'&&SETS.conditional.has(ex.id)&&!en.compatible&&
      !confirm('O aparelho e a pegada permitem executar este exercício de um lado por vez?'))return;
    const locked=en.sets.findLastIndex(SETS.started);
    if(locked>=11)return notify('Limite de 12 séries atingido.');
    if(mode==='unilateral')en.compatible=true;
    const kept=en.sets.slice(0,locked+1);
    const pending=en.sets.slice(locked+1);
    if(!pending.length)pending.push({});
    for(const row of pending){
      const n=kept.filter(s=>SETS.paired(s)===(mode==='unilateral')&&!!s.warmup===!!row.warmup).length;
      kept.push(nextSeries(ex,mode,n,!!row.warmup));
    }
    en.sets=kept;
    en.nextMode=mode;
    ui.focusedSetByExercise[ex.id]=locked+1;
    persistDraft();render();
  }
  function executionFields(row,id,i,drop=-1){
    const pair=SETS.paired(row),ex=editExerciseFor(id),timed=SETS.isTimed(ex);
    const attrs=' data-ex="'+esc(id)+'" data-index="'+i+'" data-drop="'+drop+'"';
    return SETS.parts(row).map((v,k)=>{
      const label=pair?(k?'Direito':'Esquerdo'):'';
      return '<div class="execution-fields"><b>'+label.charAt(0)+'</b>'+['load','reps','rir'].map((f,j)=>
        '<input type="number" min="'+(j===1?(timed?5:1):0)+'" max="'+[1500,timed?300:100,10][j]+'" placeholder="—" step="'+(j?1:'any')+'" inputmode="'+(j?'numeric':'decimal')+'"'+attrs+' data-part="'+k+'" data-field="'+f+'" aria-label="Série '+(i+1)+' '+(drop>=0?'drop '+(drop+1):'')+' '+label+' '+['carga em '+esc(ex?.unit||'kg'),timed?'tempo em segundos':'repetições','RIR opcional'][j]+'" value="'+esc(v?.[f]??'')+'">').join('')+'</div>';
    }).join('');
  }
  function copySidesButton(row,attrs,j=-1){
    return SETS.paired(row)?'<button type="button" class="button-inline copy-side" data-action="copy-side" data-drop="'+j+'"'+attrs+'>⇄ Igualar lados</button>':'';
  }
  function drops(row,id,i,inline=false){
    if(row.warmup||SETS.isTimed(id)||SETS.allowsZero(id)||id.startsWith('graviton-'))return inline?{list:'',btn:''}:'';
    const attrs=' data-ex="'+esc(id)+'" data-index="'+i+'"';
    const list=(row.drops||[]).map((d,j)=>
      '<div class="drop-step"><div class="row-between"><strong class="drop-title" aria-label="Drop '+(j+1)+'">'+fi('drop','fi-sm')+(j+1)+'</strong>'+copySidesButton(d,attrs,j)+'<button type="button" class="button-inline" data-action="remove-drop" data-drop="'+j+'" aria-label="Remover drop '+(j+1)+'"'+attrs+'>×</button></div>'+executionFields(d,id,i,j)+'</div>').join('');
    const btn='<button type="button" class="secondary small-button drop-add-trigger" data-action="add-drop" aria-label="Adicionar drop set" title="Adicionar drop set"'+attrs+'><span class="drop-art" aria-hidden="true"></span></button>';
    return inline?{list:list?'<div class="execution-drops">'+list+'</div>':'',btn}:'<div class="execution-drops">'+list+btn+'</div>';
  }
  function compactResult(r,id){
    if(!SETS.normalizeSeries(r,id))return SETS.started(r)?'Em edição':'';
    return SETS.parts(r).map((v,k)=>(SETS.paired(r)?(k?'D ':'E '):'')+fmt(v.load)+' kg × '+Number(v.reps)).join(' · ')+(r.drops?.length?' · '+r.drops.length+' drop'+(r.drops.length>1?'s':''):'');
  }
  function ladoIcon(side,size=16){
    const base=`./assets/muay/subtabs/muay-lado-${side}`;
    const label=side==='ambos'?'Ambos os lados':side==='esquerdo'?'Lado esquerdo':'Lado direito';
    return `<span class="set-lado-ico" role="img" title="${label}" aria-label="${label}"><img class="muay-theme-ico is-theme-dark" src="${base}-dark.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async"/><img class="muay-theme-ico is-theme-light" src="${base}-light.webp" alt="" width="${size}" height="${size}" loading="lazy" decoding="async"/></span>`;
  }
  function compactResultHtml(r,id){
    if(!SETS.normalizeSeries(r,id))return SETS.started(r)?'Em edição':'';
    const raw=SETS.parts(r),paired=SETS.paired(r);
    const same=paired&&raw.length===2&&Number(raw[0].load)===Number(raw[1].load)&&Number(raw[0].reps)===Number(raw[1].reps);
    const unit=editExerciseFor(id.id||id)?.unit||'kg',timed=SETS.isTimed(id);
    const parts=(same?raw.slice(0,1):raw).map((v,k)=>{
      const side=paired?ladoIcon(same?'ambos':k?'direito':'esquerdo'):'';
      return '<span class="set-res-group">'+side+'<span class="set-res-chip">'+fi('carga','fi-sm')+'<span>'+esc(fmt(v.load))+' '+esc(unit)+'</span></span><span class="set-res-chip">'+fi(timed?'clock':'repeat','fi-sm')+'<span>'+esc(Number(v.reps))+(timed?' s':'<span class="sr-only"> repetições</span>')+'</span></span></span>';
    }).join('');
    const dropTxt=r.drops?.length?`<span class="set-res-chip">${fi('drop','fi-sm')}<span>+${r.drops.length}</span></span>`:'';
    return parts+dropTxt;
  }
  function seriesEditorFor(en,ex){
    if(hasSideSeries(en))return '<div class="uni-card-host u-editor" data-uni-host="'+esc(ex.id)+'" data-uni-name="'+esc(ex.name)+'"></div>';
    const timed=SETS.isTimed(ex);
    const countTitle=timed?(ex.repPerSide?'s/lado':'Tempo (s)'):(ex.repPerSide?'Reps/lado':'Reps');
    const loadTitle=(SETS.allowsZero(ex)?'+ ':'')+(ex.unit||'kg');
    let workIndex=0;
    const firstPending=en.sets.findIndex(r=>!SETS.normalizeSeries(r,en));
    const rawActive=ui.focusedSetByExercise[en.id];
    let active=rawActive;
    if(rawActive===undefined&&FREE.isHistoryEdit(ui.draft)&&firstPending<0&&en.sets.length)active=0;
    else if(!Number.isInteger(active)||active>=en.sets.length||(firstPending>=0&&active>firstPending&&!SETS.started(en.sets[active])))active=firstPending;
    const canBeWarmup=idx=>{
      // Aquecimento só antes de qualquer série efetiva concluída (evita aquecimento após/entre efetivas).
      if(en.sets[idx]?.warmup)return true;
      for(let k=0;k<idx;k++){if(!en.sets[k].warmup)return false;}
      return true;
    };
    return en.sets.map((r,i)=>{
      const attrs=' data-ex="'+esc(en.id)+'" data-index="'+i+'"';
      const done=Boolean(SETS.normalizeSeries(r,en));
      const badge=seriesBadge(r.warmup?0:workIndex++,r.warmup);
      const warning=focusedSetWarning(r,en,ex,i);
      const locked=!done&&!SETS.started(r)&&firstPending>=0&&i>firstPending;
      const open=!locked&&i===active;
      const modeLbl=SETS.paired(r)?'Unilateral':'Bilateral';
      const kindLbl=r.warmup?'Aquec.':done?'Concluída':locked?'Aguardando':r.failure?'Falha':SETS.paired(r)?modeLbl:'Efetiva';
      const warmupBtn=open&&canBeWarmup(i)?'<button type="button" class="secondary small-button serie-tipo-badge '+(r.warmup?'is-warmup':'is-work')+'" data-action="toggle-warmup" aria-label="Alterar tipo de série: '+(r.warmup?'Aquecimento':r.failure?'Falha':'Efetiva')+'" title="Alternar tipo"'+attrs+'>'+(r.warmup?fi('warmup','fi-sm'):fi('seriesFeitas','fi-sm'))+'</button>':'';
      const stateIcon=locked?`<span class="set-lock-ico" aria-label="Conclua a série anterior">${fi('lock','fi-sm')}</span>`:(done||open||SETS.started(r)?setLiveIcon(done):'');
      const expandIcon=!locked?`<span class="expand-sec-ico${open?' is-open':''}" aria-hidden="true">${fi('expandSec','fi-sm')}</span>`:'';
      const dropPack=open?drops(r,en.id,i,true):{list:'',btn:''};
      const summary='<div class="mixed-summary-row'+(warmupBtn?' has-type':'')+'"><button type="button" class="series-heading mixed-series-heading'+(done?' is-performed':'')+(locked?' is-locked':'')+(r.warmup?' is-warmup':'')+'" data-action="open-series"'+attrs+(locked?' disabled aria-disabled="true"':'')+' aria-expanded="'+open+'"><span class="focused-series-lead">'+badge+'<span class="focused-series-meta"><span class="sr-only">Série '+(i+1)+' · '+modeLbl+' · '+kindLbl+'</span>'+(!done&&!r.warmup?'<small>'+kindLbl+'</small>':'')+'</span></span><span class="focused-series-tail">'+(!open&&done?'<span class="focused-series-result" data-series-result>'+compactResultHtml(r,en)+'</span>':'')+stateIcon+expandIcon+'</span></button>'+warmupBtn+'</div>';
      return '<section class="execution-series'+(done?' is-performed':'')+(open?' is-open':'')+(locked?' is-locked':'')+(r.warmup?' is-warmup':'')+'">'+summary+(open?
        (copySidesButton(r,attrs)?'<div class="row-between mixed-meta-row">'+copySidesButton(r,attrs)+'</div>':'')+
        '<div class="execution-fields execution-labels" aria-hidden="true"><span></span><span class="exec-lbl-ico">'+fi('carga','fi-sm')+'<span>'+esc(loadTitle)+'</span></span><span class="exec-lbl-ico">'+fi(timed?'clock':'repeat','fi-sm')+'<span>'+countTitle+'</span></span><span class="exec-lbl-ico">'+fi('rirGauge','fi-sm')+'<span>RIR</span></span></div>'+
        executionFields(r,en.id,i)+'<p class="focused-set-warning" data-series-warning role="status" '+(warning?'':'hidden')+'>'+esc(warning)+'</p>'+dropPack.list+
        '<div class="complete-drop-row"><button type="button" class="primary complete-main-btn" data-action="complete-series"'+attrs+'>Concluir série</button>'+dropPack.btn+'</div>':'')+'</section>';
    }).join('');
  }
  function executionProgress(en){
    const work=en.sets.filter(r=>!r.warmup);
    const done=work.filter(r=>SETS.normalizeSeries(r,en)).length;
    return '<progress max="'+(work.length||1)+'" value="'+done+'" aria-label="Séries efetivas"></progress> '+done+' de '+work.length+' séries';
  }
  function lastMode(ex){
    if(!SETS.flexible.has(ex.id))return 'bilateral';
    const entry=latestSessions().find(s=>s.entries.some(e=>e.id===ex.id&&e.sets?.length))?.entries.find(e=>e.id===ex.id);
    return SETS.paired(entry?.sets.at(-1))?'unilateral':'bilateral';
  }
  function seedSets(ex) {
    if(lastMode(ex)==='unilateral'){
      const warmup=ex.warmupFirst===true||!!ex.example?.[0]?.warmup;
      return Array.from({length:ex.sets},(_,i)=>nextSeries(ex,'unilateral',warmup?Math.max(0,i-1):i,warmup&&i===0));
    }

    const h=history(ex.id).filter(x=>!Array.isArray(x.session.adjustedIds)||!x.session.adjustedIds.includes(ex.id));
    if(h.length){
      const s=h[0].entry.sets;
      if(h[0].session.entries.find(e=>e.id===ex.id)?.sets.some(SETS.paired)){
        const warmup=ex.warmupFirst===true||!!ex.example?.[0]?.warmup;
        return Array.from({length:ex.sets},(_,i)=>nextSeries(ex,'bilateral',warmup?Math.max(0,i-1):i,warmup&&i===0));
      }
      return s.map(item=>({load:item.load,reps:'',rir:'',warmup:!!item.warmup}));
    }
    if(ex.example&&!E.hasSideHistory(state.sessions,ex.id)) return copy(ex.example);
    return Array.from({length:ex.sets},(_,i)=>({load:SETS.allowsZero(ex)?0:'',reps:'',rir:'',warmup:ex.warmupFirst===true&&i===0}));
  }
  function showHistoryRecord(id){
    ui.tab='history';ui.editor=null;ui.historyFilter='strength';ui.calendarDay=null;muayMode=false;
    const index=latestSessions().findIndex(row=>row.id===id);
    if(index>=0)ui.historyStrengthLimit=Math.max(ui.historyStrengthLimit,index+1);
    render();
    const card=[...document.querySelectorAll('.history-card')].find(el=>el.dataset.historyId===id);
    if(card){card.open=true;card.scrollIntoView({block:'start'});}else window.scrollTo(0,0);
  }
  function startHistoryEdit(id){
    if(state.sessions.filter(row=>row.id===id).length!==1)return notify('Não foi possível identificar um registro único. O histórico permanece intacto.');
    const original=state.sessions.find(row=>row.id===id);
    if(!original)return notify('Registro original não encontrado.');
    if(original.entries.some(hasSideSeries))return notify('A edição por lado depende do novo salvamento. Registro original preservado.');
    if(ui.draft){
      if(ui.draft.editingId===id){
        ui.tab='plans';ui.editor=null;muayMode=false;render();window.scrollTo(0,0);return;
      }
      return notify('Há um treino ou edição em andamento. Conclua ou cancele esse rascunho antes de editar outro registro.');
    }
    const created=FREE.fromSession(original);
    if(created.error)return notify(created.error);
    if(original.entries.some(en=>!exerciseFor(en.id)))return notify('Há exercícios antigos ausentes do catálogo. O registro foi preservado.');
    ui.draft=created.draft;ui.tab='plans';ui.editor=null;muayMode=false;
    ui.freeSearch='';ui.freeAll=true;ui.focusedMode=false;ui.focusedExercise=null;ui.cardioOpen=true;
    if(!persistDraft()){
      ui.draft=null;return notify('Não foi possível iniciar uma edição segura. O treino original permanece intacto.');
    }
    render();window.scrollTo({top:0,left:0,behavior:'instant'});
  }
  function deleteHistoryRecord(id){
    if(state.sessions.filter(row=>row.id===id).length!==1)return notify('Não foi possível identificar um registro único. O histórico permanece intacto.');
    const original=state.sessions.find(row=>row.id===id);
    if(!original)return notify('Registro não encontrado.');
    if(ui.draft?.editingId===id)return notify('Cancele a edição deste treino antes de excluí-lo.');
    if(!confirm('Excluir permanentemente '+planFor(original.planId).title+' de '+dateBR(original.day)+'? As estatísticas serão recalculadas.'))return;
    if(state.version===2){
      if(!uniStorage)return notify('Trava exclusiva necessária para excluir em arquivos v2.');
      const snap=uniStorage.snapshot();
      if(!snap.ok||!uniStorage.deleteSession(snap.raw,id,true).ok)return notify('Não foi possível excluir. O registro original permanece intacto.');
      state=uniStorage.snapshot().state;queueNotificationSync();
      render();notify('Treino excluído. Histórico e evolução atualizados.');return;
    }
    const previous=state.sessions;
    state.sessions=previous.filter(row=>row.id!==id);
    if(!save()){state.sessions=previous;return notify('Não foi possível excluir. O registro original permanece intacto.');}
    render();notify('Treino excluído. Histórico e evolução atualizados.');
  }
  function repeatWorkout(id,confirmed=false){
    if(ui.draft||state.muay.draft||localStorage.getItem(DRAFT_KEY)!==null)
      return notify('Finalize ou descarte o rascunho atual antes de repetir.');
    const original=state.sessions.find(s=>s.id===id);
    if(!original||(!FREE.isFree(original)&&!DATA.rotation.includes(original.planId)))
      return notify('Bloco indisponível para repetição.');
    const {draft,error}=FREE.repeatStructure(original,state.exercises,today());
    if(error)return notify(error);
    const pairs=FOCUS.pairs(draft);
    if(pairs.length!==draft.bisets.length)return notify('Revise os pares de Biset antes de repetir.');
    if(!confirmed){
      const panel=document.createElement('dialog');
      panel.className='repeat-preview';
      panel.setAttribute('aria-labelledby','repeat-heading');
      panel.innerHTML='<h2 id="repeat-heading">Repetir treino de '+esc(dateBR(original.day))+'?</h2>'+
        '<p>Séries em branco, com aquecimentos e Biset. Sem cardio, notas ou dor.</p>'+
        '<ol>'+Object.values(draft.entries).map(en=>{
          const pair=pairs.findIndex(p=>p.includes(en.id));
          return '<li>'+esc(exerciseFor(en.id).name)+' · '+en.sets.length+(en.sets.length===1?' série':' séries')+
            (pair<0?'':' · Biset '+(pair+1))+'</li>';
        }).join('')+'</ol><button type="button" class="primary full">Iniciar novo treino</button>'+
        '<button type="button" class="secondary full" autofocus>Cancelar</button>';
      panel.onclose=()=>panel.remove();
      panel.querySelector('.secondary').onclick=()=>panel.close();
      panel.querySelector('.primary').onclick=()=>{
        panel.close();
        if(state.sessions.find(s=>s.id===id)!==original)return notify('O histórico mudou. Abra a prévia novamente.');
        repeatWorkout(id,true);
      };
      document.body.append(panel);panel.showModal();return;
    }
    ui.draft=draft;
    if(!persistDraft()){ui.draft=null;updateDraftIndicator();return notify('Não foi possível guardar o novo rascunho.');}
    resetRestTimer();muayMode=false;
    Object.assign(ui,{tab:'plans',editor:null,focusedMode:false,focusedExercise:null,focusedSetByExercise:{},
      fullWorkoutExpanded:false,fullExerciseOpen:{},workoutFoldOpen:{},exerciseNotesOpen:{},confirmedAnomalies:{},exHistoryOpen:{},plateCalcOpen:{},pinEditOpen:{},anatomyOpen:{},bisetPicker:null,
      cardioOpen:false,recovered:false,balancePending:null,balanceDismissed:false,freeSearch:'',freeAll:false});
    if(!FREE.isFree(draft))ui.plan=draft.planId;
    render();window.scrollTo(0,0);
  }
  function startModel(plan,block){
    if(ui.draft||state.muay.draft||localStorage.getItem(DRAFT_KEY)!==null)
      return notify('Guarde o treino em andamento antes de iniciar outro.');
    const prepared=window.ForjaTemplates.prepare(block,state.exercises,today());
    if(prepared.error)return notify(prepared.error);
    const {draft,additions}=prepared;
    if(!additions.every(validExercise))return notify('Confira o catálogo antes de iniciar.');
    draft.templateId=plan.id;draft.templateBlock=block.id;
    draft.notes=window.ForjaTemplates.title(plan,block);
    const prior=state.exercises;
    if(additions.length){
      state.exercises=prior.concat(additions);
      if(!save()){state.exercises=prior;return;}
    }
    ui.draft=draft;
    if(!persistDraft()){
      ui.draft=null;
      if(additions.length){state.exercises=prior;save();}
      updateDraftIndicator();
      return notify('Não foi possível salvar o treino. Confira o armazenamento.');
    }
    muayMode=false;ui.tab='plans';ui.editor=null;ui.freeSearch='';ui.freeAll=false;
    ui.focusedMode=false;ui.focusedExercise=null;ui.cardioOpen=false;ui.recovered=false;
    render();window.scrollTo(0,0);
  }
  function startFreeWorkout(origin=''){
    if(ui.draft){
      if(FREE.isHistoryEdit(ui.draft))return notify('Conclua ou cancele a edição em andamento antes de começar outro treino.');
      if(FREE.isFree(ui.draft)){
        muayMode=false;ui.tab='plans';ui.editor=null;render();window.scrollTo(0,0);return;
      }
      if(!confirm('Existe uma ficha em andamento. Descartar esse rascunho e começar um treino livre?'))return;
      if(!clearDraft(true))return notify('Não foi possível descartar o rascunho atual.');
    }
    const linked=origin==='muay'?FREE.linkedMuay(state.muay.sessions,today()):null;
    const draft=FREE.create({day:today(),afterMuayId:linked?.id||null});
    if(draft.error)return notify(draft.error);
    ui.draft=draft;muayMode=false;ui.tab='plans';ui.editor=null;
    ui.freeSearch='';ui.freeAll=false;ui.focusedMode=false;ui.focusedExercise=null;ui.cardioOpen=true;
    if(!persistDraft())notify('Rascunho não salvo: não feche o aplicativo sem guardar os dados.');
    render();window.scrollTo(0,0);
  }
  function addFreeExercise(exercise,isNew=false){
    if(!FREE.isEditor(ui.draft))return;
    const editing=FREE.isHistoryEdit(ui.draft);
    const result=FREE.add(ui.draft,exercise);
    if(result.error)return notify(result.error);
    if(!editing&&SETS.flexible.has(exercise.id))result.draft.entries[exercise.id].sets=[nextSeries(exercise,lastMode(exercise),0)];
    if(isNew&&state.exercises.length+(editing?ui.draft.editExercises.length:0)>=200)return notify('O catálogo pessoal atingiu o limite de exercícios.');
    if(isNew&&editing){
      const staged={...exercise,active:false};
      if(!validExercise(staged)||result.draft.editExercises.length>=30)return notify('Exercício inválido ou limite de edição atingido.');
      result.draft.editExercises.push(staged);
    }
    if(isNew&&!editing){
      state.exercises.push({...exercise,active:false});
      if(!save()){state.exercises.pop();return notify('Não foi possível salvar o novo exercício.');}
    }
    const original=ui.draft;
    ui.draft=result.draft;
    if(!persistDraft()){
      ui.draft=original;
      if(isNew&&!editing){state.exercises.pop();save();}
      return notify('Não foi possível salvar o novo rascunho; o treino anterior foi preservado.');
    }
    ui.freeSearch='';ui.freeAll=editing;
    render();[...document.querySelectorAll('[data-free-exercise]')].find(el=>el.dataset.freeExercise===exercise.id)?.scrollIntoView({block:'nearest'});
  }
  function startWorkout(id) {
    if (!DATA.rotation.includes(id)) return;
    const planned = currentExercises(id);
    if (Object.hasOwn(state, 'planLibrary') && !planned.length) {
      return notify('Este bloco não faz parte da ficha vigente para hoje.');
    }
    if (ui.draft && !confirm('Existe um treino em andamento. Descartar esse rascunho e começar outro?')) return;
    if (ui.draft && !clearDraft(true)) return notify('Não foi possível descartar o rascunho atual.');
    ui.plan=id;
    muayMode=false;
    ui.bisetPicker=null;
    ui.tab='plans';ui.editor=null;
    resetRestTimer();
    ui.focusedExercise=null;ui.focusedMode=false;ui.focusedSetByExercise={};ui.exerciseNotesOpen={};ui.exHistoryOpen={};ui.plateCalcOpen={};ui.pinEditOpen={};ui.anatomyOpen={};ui.fullWorkoutExpanded=false;ui.fullExerciseOpen={};ui.workoutFoldOpen={};ui.cardioOpen=false;
    ui.balancePending=null;ui.balanceDismissed=false;
    ui.draft={planId:id,startedAt:Date.now(),energy:'normal',notes:'',entries:{},plannedIds:[],skipped:[],addedIds:[]};
    const effect=weeklyEffect(id,today());
    if(effect)ui.draft.adjustedIds=[...new Set([effect.remove&&effect.change.source,effect.add&&effect.change.target].filter(Boolean))];
    planned.forEach(ex => {ui.draft.entries[ex.id]={id:ex.id,sets:workoutSets(ex,effect),pain:''};ui.draft.plannedIds.push(ex.id);});
    persistDraft();
    ui.preWorkoutAdviceOpen=false;
    if(preWorkoutAdviceEnabled()){
      const rep=balanceReport(ui.draft);
      if(rep.ready&&(rep.recommendations?.length||rep.alerts?.some(a=>a.options?.length)))ui.preWorkoutAdviceOpen=true;
    }
    render();window.scrollTo(0,0);
  }
  // Timer taps never update exercise records. Only the completed session saves rest totals.
  function stopRestUpdates(){
    if(restInterval!==null){clearInterval(restInterval);restInterval=null;}
  }
  function resetRestTimer(){
    window.ForjaNotificationsBridge?.cancelRest?.();
    stopRestUpdates();ui.restTimer=null;ui.exerciseRest.clear();ui.restSeconds=90;ui.restLog=[];
  }
  function scheduleRestNotice(timer){
    const bridge=window.ForjaNotificationsBridge;
    if(!timer||!bridge?.scheduleRest)return;
    const message=restNotice(timer.endAt);
    if(!message){void bridge.cancelRest?.();return;}
    void bridge.scheduleRest(timer.endAt,message).then(result=>{
      if(ui.restTimer!==timer||result?.status==='scheduled')return;
      if(result?.status==='denied')notify('Ative as notificações para receber o aviso fora do FORJA.');
      else if(result?.status==='blocked')notify('Ative o canal Fim do descanso nos ajustes do Android.');
      else if(result?.status==='limited'){
        const button=document.getElementById('rest-exact-alarm');
        if(button)button.hidden=false;
        notify('O aviso pode atrasar. Confira Alarmes e lembretes no Android.');
      }else notify('Aviso externo indisponível. O cronômetro continua no app.');
    }).catch(()=>{if(ui.restTimer===timer)notify('Falha no aviso externo. O cronômetro continua no app.');});
  }
  function autoRestEnabled(){
    return state.settings?.autoRestTimer!==false;
  }
  function maybeStartAutoRest(exId,restart=false){
    if(!autoRestEnabled()||FREE.isHistoryEdit(ui.draft))return false;
    if(restart){
      const elapsed=FOCUS.elapsedRest(ui.restTimer);
      if(elapsed)(ui.restLog??=[]).push(elapsed);
      ui.restTimer=null;
    }
    if(FOCUS.restRemaining(ui.restTimer)<=0){
      ui.restSeconds=ui.exerciseRest.get(exId)??ui.restSeconds??90;
      const timer=FOCUS.startRest(ui.restSeconds);
      ui.restTimer=timer;
      scheduleRestNotice(timer);
      return true;
    }
    return false;
  }
  function renderRestTimer(){
    return '<div class="focus-rest" id="focus-rest" role="group" aria-label="Cronômetro de descanso opcional">'+
      '<div class="focus-rest-copy"><svg class="focus-rest-ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="focus-rest-track" cx="18" cy="18" r="15.5"/><circle class="focus-rest-progress" id="focus-rest-progress" cx="18" cy="18" r="15.5"/></svg><div><span>Descanso</span><strong id="focus-rest-time" role="timer" aria-live="off" aria-label="Tempo restante">--:--</strong></div></div>'+
      '<select id="focus-rest-duration" aria-label="Duração do descanso deste exercício">'+FOCUS.restDurations.map(seconds=>'<option value="'+seconds+'" '+(seconds===ui.restSeconds?'selected':'')+'>'+seconds+' s</option>').join('')+'</select>'+
      '<button type="button" class="secondary small-button" data-action="rest-toggle">Iniciar</button>'+
      '<div class="focus-rest-adjust" id="focus-rest-adjust" hidden><button type="button" class="ghost small-button" data-action="rest-adjust" data-delta="-15">-15s</button><button type="button" class="ghost small-button" data-action="rest-adjust" data-delta="15">+15s</button><button type="button" class="ghost small-button" data-action="rest-skip">Pular</button></div>'+
      '<label class="focus-rest-auto"><input type="checkbox" data-action="toggle-auto-rest"'+(autoRestEnabled()?' checked':'')+' /><span>Descanso automático</span></label>'+
      (window.ForjaNotificationsBridge?.scheduleRest?'<button type="button" class="button-inline" id="rest-opt-in" style="grid-column:1/-1" data-action="rest-permission" hidden>'+fi('bell','fi-sm')+' Ativar aviso de descanso</button>':'')+
      (window.ForjaNotificationsBridge?.openExactAlarmSettings?'<button type="button" class="button-inline" id="rest-exact-alarm" style="grid-column:1/-1" data-action="rest-exact-alarm" hidden>'+fi('clock','fi-sm')+' Permitir alarme exato (tela bloqueada)</button>':'')+
      '<span class="focus-rest-status" id="focus-rest-status" role="status"></span></div>';
  }
  function syncRestTimer(){
    const panel=document.getElementById('focus-rest');
    if(!panel){stopRestUpdates();return false;}
    const remaining=FOCUS.restRemaining(ui.restTimer);
    const running=remaining>0;
    const finished=Boolean(ui.restTimer)&&!running;
    const time=panel.querySelector('#focus-rest-time');
    const value=ui.restTimer?String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0'):'--:--';
    if(time.textContent!==value)time.textContent=value;
    const duration=panel.querySelector('#focus-rest-duration');
    duration.disabled=running;
    const button=panel.querySelector('[data-action="rest-toggle"]');
    const label=running?'Parar':'Iniciar';
    if(button.textContent!==label)button.textContent=label;
    button.setAttribute('aria-label',running?'Parar descanso':'Iniciar descanso');
    const adj=panel.querySelector('#focus-rest-adjust');
    if(adj)adj.hidden=!running;
    const status=panel.querySelector('#focus-rest-status');
    const message=finished?'Descanso concluído.':running?'Descanso em andamento.':'';
    if(status.textContent!==message)status.textContent=message;
    const ring=panel.querySelector('#focus-rest-progress');
    if(ring){
      const total=Math.max(1,Number(ui.restTimer?.seconds||ui.restSeconds||90));
      const ratio=running?Math.max(0,Math.min(1,remaining/total)):finished?1:0;
      ring.style.strokeDashoffset=(97.4*(1-ratio)).toFixed(1);
    }
    panel.classList.toggle('is-running',running);
    panel.classList.toggle('is-finished',finished);
    if(!running)stopRestUpdates();
    return running;
  }
  function mountRestTimer(){
    stopRestUpdates();
    const panel=document.getElementById('focus-rest');
    if(!panel)return;
    const opt=panel.querySelector('#rest-opt-in');
    if(opt)void window.ForjaNotificationsBridge.status().then(r=>{opt.hidden=r.status!=='denied';});
    const exactBtn=panel.querySelector('#rest-exact-alarm');
    if(exactBtn&&window.ForjaNotificationsBridge?.canScheduleExactAlarms)void window.ForjaNotificationsBridge.canScheduleExactAlarms().then(r=>{exactBtn.hidden=r.status!=='denied';});
    const duration=panel.querySelector('#focus-rest-duration');
    duration.onchange=()=>{
      const seconds=Number(duration.value);
      if(FOCUS.restDurations.includes(seconds)){
        ui.restSeconds=seconds;
        ui.exerciseRest.set(ui.focusedExercise,seconds);
      }
    };
    if(syncRestTimer()&&document.visibilityState!=='hidden'){
      restInterval=setInterval(syncRestTimer,250);
    }
  }
  function toggleRestTimer(){
    if(!ui.draft||!document.getElementById('focus-rest'))return;
    const stopped=FOCUS.restRemaining(ui.restTimer)>0;
    const elapsed=FOCUS.elapsedRest(ui.restTimer);
    if(elapsed)(ui.restLog??=[]).push(elapsed);
    ui.restTimer=stopped?null:FOCUS.startRest(ui.restSeconds);
    const bridge=window.ForjaNotificationsBridge;
    if(stopped)bridge?.cancelRest?.();
    else scheduleRestNotice(ui.restTimer);
    mountRestTimer();
  }
  function bisetHistory(draft,entries){
    const bisets=FOCUS.pairs(draft).filter(pair=>pair.every(id=>entries.some(e=>e.id===id)));
    return bisets.length?{bisets}:{};
  }
  function showBisetExercise(id,index){
    ui.focusedExercise=id;
    ui.fullExerciseOpen[id]=true;
    if(Number.isInteger(index))ui.focusedSetByExercise[id]=index;
    render();
    const card=[...document.querySelectorAll('.workout-exercise-card')].find(e=>e.dataset.exercise===id);
    const target=card?.querySelector('.series-heading[aria-expanded=true]')||card?.querySelector('[data-action="biset-switch"]');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'center',behavior:'instant'});
  }
  function advanceBiset(id,index){
    const move=FOCUS.bisetNext(ui.draft,id,index);
    if(!move)return false;
    const resting=move.rest&&maybeStartAutoRest(id,true);
    showBisetExercise(move.id,move.index);
    notify(move.index<0?'Biset concluído.':(resting?'Descanso · depois ':'Próximo · ')+exerciseFor(move.id).name);
    return true;
  }
  function sessionGroups(draft){
    const pairs=FOCUS.pairs(draft);
    const groups=[],seen=new Set();
    for(const id of Object.keys(draft.entries)){
      if(seen.has(id))continue;
      const group=pairs.find(pair=>pair.includes(id))||[id];
      groups.push(group);
      group.forEach(key=>seen.add(key));
    }
    return groups;
  }
  function sessionOrder(draft){
    const groups=sessionGroups(draft);
    if(groups.length<2)return '';
    return '<details class="sport-note" id="session-order"><summary><span class="fi-label">'+fi('sortTrain','fi-sm')+'<span>Ordenar nesta sessão</span></span></summary>'+
      groups.map((group,i)=>{
        const title=esc(group.map(id=>exerciseFor(id)?.name||id).join(' + '));
        const move=(step,verb)=>'<button type="button" class="secondary" aria-label="'+verb+' '+title+'" data-action="session-move" data-index="'+i+'" data-step="'+step+'" '+(!groups[i+step]?'disabled':'')+'>'+(step<0?'↑':'↓')+'</button>';
        return '<div class="session-order-row"><span>'+title+'</span>'+move(-1,'Subir')+move(1,'Descer')+'</div>';
      }).join('')+'</details>';
  }
  function renderTraining() {
    F.ensureDraft(ui.draft);
    const p=planFor(ui.draft.planId);
    const entries=ui.draft.entries;
    const focus=FOCUS.summary(entries);
    const cardioSummary=CARDIO.summarize(ui.draft.cardio);
    const workToday=(!ui.focusedMode?CRECO?.workload?.({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      draft:ui.draft,today:today()}):null)||{today:{exercises:0,sets:0},week:{exercises:0,sets:0}};
    const selected=FOCUS.selectedId(entries,ui.focusedExercise);
    ui.focusedExercise=selected;
    ui.restSeconds=ui.exerciseRest.get(selected)??90;
    const ids=Object.keys(entries);
    const focusIndex=Math.max(0,ids.indexOf(selected));
    return `<header class="focused-workout-header ${ui.focusedMode?'workout-execution-header':'workout-full-header'}"><div><h1 class="page-title">${esc(p.title)}</h1></div></header>
      <section class="workout-focus-bar card ${ui.focusedMode?'focus-compact-toolbar':''}" aria-label="Modo de visualização e andamento">
        <div class="row-between focus-mode-row">${ui.focusedMode && selected ? `
          <details class="focus-exercise-list"><summary><strong>Exercício ${focusIndex+1} de ${ids.length}</strong><span class="sr-only">Escolher exercício da ficha</span></summary><div class="focus-exercise-pills" aria-label="Escolher exercício da sessão">
            ${ids.map((id,i)=>`<button type="button" class="focus-exercise-pill ${selected===id?'selected':''}" data-action="focus-select" data-ex="${esc(id)}" aria-pressed="${selected===id}"><span>${i+1}. ${esc(exerciseFor(id)?.name||id)}</span><small data-focus-status="${esc(id)}">${focusStatus(focus.byExercise[id])}</small></button>`).join('')}
          </div></details>` : '<div><strong>Progresso da sessão</strong></div>'}
          <div class="focus-mode-actions">
            <button type="button" class="secondary small-button" data-action="focus-toggle" aria-pressed="${ui.focusedMode}">${ui.focusedMode?'Ver ficha completa':'Ativar modo focado'}</button>
            ${!ui.focusedMode?`<button type="button" class="secondary small-button focus-cardio-icon-btn" data-action="focus-cardio" aria-haspopup="dialog" aria-label="${cardioSummary.totalMinutes?'Cardio '+fmt(cardioSummary.totalMinutes)+' min':'Adicionar cardio'}" title="Cardio">${fi('addCardio','fi-sm')}${cardioSummary.totalMinutes?`<small>${esc(fmt(cardioSummary.totalMinutes))}</small>`:''}</button>`:''}
          </div>
        </div>
        <div class="focus-progress" aria-label="${focus.completed} de ${focus.total} exercícios com séries efetivas concluídas"><span style="width:${focus.total?Math.round(focus.completed/focus.total*100):0}%"></span></div>
        ${(()=>{
          const liveVol=Math.round(Object.values(entries).reduce((sum,en)=>{
            const ex=exerciseFor(en.id);
            return sum+(Array.isArray(en.sets)?en.sets.reduce((s,st)=>(st.type!=='warmup'&&SETS.performed(st,ex)&&Number(st.load)>0&&Number(st.reps)>0?s+Number(st.load)*Number(st.reps):s),0):0);
          },0));
          const elapsedMin=ui.draft?.startedAt?Math.max(0,Math.floor((Date.now()-ui.draft.startedAt)/60000)):0;
          return `<div class="session-live-kpis" aria-label="Resumo ao vivo da sessão"><div title="Duração"><span class="kpi-ico" aria-hidden="true">${fi('clock','fi-sm')}</span><strong>${elapsedMin}m</strong><span class="sr-only">Duração</span></div><div title="Volume total"><span class="kpi-ico" aria-hidden="true">${fi('carga','fi-sm')}</span><strong>${liveVol?esc(fmt(liveVol))+'kg':'0kg'}</strong><span class="sr-only">Volume</span></div><div title="Séries efetivas"><span class="kpi-ico" aria-hidden="true">${seriesCountIcon()}</span><strong>${focus.effectiveSets}</strong><span class="sr-only">Séries</span></div></div>`;
        })()}
        <p class="small muted focus-progress-label" role="status">${focus.completed} de ${focus.total} ${ui.focusedMode?'concluídos':'exercícios concluídos · '+focus.effectiveSets+' '+(focus.effectiveSets===1?'série efetiva registrada':'séries efetivas registradas')}${focus.partialSideSlots?' · '+focus.partialSideSlots+' parcial(is) por lado':''}</p>
        ${ui.focusedMode ? `<div class="focus-step">
          ${selected?`<div class="focus-navigation" role="group" aria-label="Navegar entre exercícios">
            <button type="button" class="secondary small-button" data-action="focus-prev" ${focusIndex===0?'disabled':''}>Anterior</button>
            <button type="button" class="secondary small-button" data-action="focus-next" ${focusIndex===ids.length-1?'disabled':''}>Próximo</button>
          </div>`:''}
          <div class="focus-utilities"><button type="button" class="secondary small-button focus-cardio-quick btn-with-icon" data-action="focus-cardio" aria-haspopup="dialog" aria-label="${cardioSummary.totalMinutes?'Cardio '+fmt(cardioSummary.totalMinutes)+' min':'Adicionar cardio'}">${fi('addCardio','fi-sm')}<span>${cardioSummary.totalMinutes?fmt(cardioSummary.totalMinutes)+' min':'Cardio'}</span></button></div>
        </div>` : ''}
        ${selected?renderRestTimer():''}

      </section>
      <section class="session-exercises" aria-labelledby="session-exercises-title">
        <div class="session-exercises-header ${ui.focusedMode?'focused-section-heading':'full-exercises-header'}"><h2 id="session-exercises-title">${ui.focusedMode?'Exercício atual':'Exercícios da sessão'}</h2>${ui.focusedMode?'':'<button type="button" class="button-inline full-expand-control" data-action="full-expand" aria-pressed="'+ui.fullWorkoutExpanded+'">'+(ui.fullWorkoutExpanded?'Recolher todos':'Expandir todos')+'</button>'}</div>
        ${ui.focusedMode ? (selected?renderExercise(entries[selected],focusIndex,ids.length):'<p class="empty">Adicione um exercício para começar.</p>') : Object.values(entries).map((en,i)=>renderFullExercise(en,i,ids.length,focus.byExercise[en.id])).join('')}
      </section>
      <details class="card focused-session-options workout-fold" data-workout-fold="adjust" ${ui.workoutFoldOpen.adjust?'open':''}><summary><span class="fi-label">${fi('adjustTrain','fi-sm')}<span>Ajustar treino</span></span></summary>
        ${ui.focusedMode?'':'<p class="small muted">Ajustes somente nesta sessão. A ficha original permanece igual.</p>'}
        ${sessionOrder(ui.draft)}
        ${F.ensureDraft(ui.draft) && ui.draft.skipped.length ? '<div class="flex-skipped"><strong>Retirados nesta sessão</strong>' +
          ui.draft.skipped.map(item=>'<div class="flex-skip-item"><span>' + esc(exerciseFor(item.id)?.name||item.id) + '</span><select aria-label="Motivo de retirar ' + esc(exerciseFor(item.id)?.name||item.id) + '" data-skip-reason="' + esc(item.id) + '">' +
          Object.entries(F.reasons).map(([value,label])=>'<option value="' + esc(value) + '"' + (item.reason===value?' selected':'') + '>' + esc(label) + '</option>').join('') +
          '</select><button class="secondary small-button" data-action="flex-restore" data-ex="' + esc(item.id) + '">Restaurar</button></div>').join('') + '</div>' : ''}
        <div class="session-catalog-actions" role="group" aria-label="Ajustes de exercícios">
          <button type="button" class="secondary icon-action-btn" data-action="catalog-session-open" data-mode="replace">${fi('swapEx','fi-sm')}<span>Substituir</span></button>
          <button type="button" class="secondary icon-action-btn" data-action="catalog-session-open" data-mode="add">${fi('addEx','fi-sm')}<span>Adicionar</span></button>
          <button type="button" class="secondary icon-action-btn" data-action="quick-add-open">${uiPairIcon('sugestoes-treino',16,'pwa-ico sm')}<span>Sugerir +</span></button>
          <button type="button" class="button-inline" data-action="catalog-session-open" data-mode="extra">Tenho energia para mais</button>
        </div>
      </details>
      ${ui.draft?.energy==='leve'?renderDosePanel(true):''}
      ${workoutExtras(ui.draft)}
      <div class="training-controls t1-training-controls" aria-label="Ações da sessão"><span id="draft-status" class="draft-status focused-draft-status ${ui.draftSaveOk?'':'save-error'}" role="status">${ui.draftSaveOk?(ui.recovered?'Treino recuperado após interrupção. · Rascunho salvo':'Rascunho salvo'):esc(draftStatusText())}</span>
        <div class="t1-action-row"><button type="button" class="primary" data-action="finish">Salvar treino</button>
        <button type="button" class="secondary cancel-direct-btn" data-action="cancel" aria-label="Cancelar treino">Cancelar</button></div></div>`;
  }
  function balanceReport(draft=ui.draft){
    return BALANCE?.evaluate?.({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      exercises:state.exercises,draft,settings:state.settings,today:today()})||
      {ready:false,alerts:[],recommendations:[],message:'Recomendações indisponíveis.'};
  }
  function renderOfflineBanner(){
    const off=typeof navigator!=='undefined'&&navigator.onLine===false;
    return `<div id="forja-offline-bar" class="forja-offline-bar" role="status" aria-live="polite"${off?'':' hidden'}>${heroBadge('offline','forja-offline-mascot',28)}<span>Offline</span></div>`;
  }
  function preWorkoutAdviceEnabled(){
    return state.settings?.preWorkoutAdvice===true;
  }
  function exThumbTag(id,alt){
    const src=EX_VISUALS?.framesFor?.(id)?.[0]?.src||'';
    return src?`<img src="${esc(src)}" alt="${esc(alt||'')}" loading="lazy" decoding="async" />`:'';
  }
  function renderPreWorkoutAdviceModal(){
    if(!ui.preWorkoutAdviceOpen||!ui.draft||ui.tab!=='plans'||muayMode||FREE.isEditor(ui.draft))return '';
    const report=balanceReport(ui.draft);
    const swap=report.ready&&report.recommendations?.[0]||null;
    const alertItem=report.ready&&report.alerts?.find(a=>a.options?.length&&(!swap||a.label!==swap.region))||null;
    const count=(swap?1:0)+(alertItem?1:0);
    if(!count)return '';
    const swapCard=swap?`<article class="pwa-sugg">
      <div class="pwa-sugg-top">
        <span class="pwa-chip">${uiPairIcon('troca-exercicio',16,'pwa-ico sm')}Troca</span>
        <span class="pwa-chip neutral">${uiPairIcon('alivio-fadiga',16,'pwa-ico sm')}${esc(swap.region||'Ajuste')}</span>
      </div>
      <div class="pwa-swap">
        <div class="pwa-ex-tile old">${exThumbTag(swap.sourceId,swap.sourceName)}<span class="pwa-ex-name">${esc(swap.sourceName)}</span></div>
        <span class="pwa-arrow" aria-hidden="true">→</span>
        <div class="pwa-ex-tile target">${exThumbTag(swap.targetId,swap.targetName)}<span class="pwa-ex-name">${esc(swap.targetName)}</span></div>
      </div>
      <div class="pwa-sugg-foot">
        <details class="pwa-reason"><summary>${fi('info','fi-sm')}Motivo</summary><div class="pwa-reason-tags"><span class="pwa-rtag">${esc(swap.reason||'Equilíbrio da sessão')}</span></div></details>
        <button type="button" class="pwa-apply" data-action="pre-advice-swap" data-id="${esc(swap.id)}">${uiPairIcon('troca-exercicio',16,'pwa-ico sm')}Trocar</button>
      </div>
    </article>`:'';
    const opt=alertItem?.options?.[0];
    const balCard=alertItem&&opt?`<article class="pwa-sugg">
      <div class="pwa-sugg-top">
        <span class="pwa-chip amber">${uiPairIcon('equilibrio-muscular',16,'pwa-ico sm')}Equilíbrio</span>
        <span class="pwa-chip neutral">${uiPairIcon('mapa-muscular',16,'pwa-ico sm')}${esc(alertItem.label)}</span>
      </div>
      <div class="pwa-ex-tile target">${exThumbTag(opt.id,opt.name)}<div><div class="pwa-ex-name">${esc(opt.name)}</div><div class="tiny muted">${esc(alertItem.reason||'Baixo volume na semana')}</div></div></div>
      <div class="pwa-sugg-foot">
        <details class="pwa-reason"><summary>${fi('info','fi-sm')}Motivo</summary><div class="pwa-reason-tags"><span class="pwa-rtag">${esc(alertItem.reason||'Equilíbrio semanal')}</span></div></details>
        <button type="button" class="pwa-apply" data-action="pre-advice-catalog">+ Explorar</button>
      </div>
    </article>`:'';
    return `<div class="pwa-backdrop" data-modal="pre-workout-advice" role="dialog" aria-modal="true" aria-labelledby="pwa-title">
      <div class="pwa-modal">
        <div class="pwa-mhead">
          <div class="pwa-mtitle">
            <div class="pwa-ico-box">${uiPairIcon('sugestoes-treino',22,'pwa-ico')}</div>
            <h3 id="pwa-title">Ajustes do dia <span class="pwa-count">${count}</span></h3>
          </div>
          <button type="button" class="pwa-close" data-action="pre-advice-close" aria-label="Fechar">${fi('x','fi-sm')}</button>
        </div>
        ${swapCard}${balCard}
        <div class="pwa-actions">
          <button type="button" class="secondary" data-action="pre-advice-close">Pular</button>
          <button type="button" class="primary" data-action="pre-advice-close">Iniciar</button>
        </div>
        <label class="pwa-mute-row"><input type="checkbox" data-action="pre-advice-mute" ${preWorkoutAdviceEnabled()?'':'checked'} />Ocultar ao iniciar</label>
      </div>
    </div>`;
  }
  const QUICK_CARDIO_PRESETS=Object.freeze([
    {key:'inclinada',type:'esteira',minutes:15,label:'Caminhada inclinada',short:'Inclinada · 15m',img:'./assets/exercises/forja_3d_cardio_inclinada.webp'},
    {key:'escada',type:'escada',minutes:12,label:'Escada',short:'Escada · 12m',img:'./assets/exercises/forja_3d_cardio_escada.webp'},
    {key:'bike',type:'bicicleta',minutes:20,label:'Bicicleta',short:'Bike · 20m',img:'./assets/exercises/forja_3d_cardio_bike.webp'},
    {key:'corrida',type:'esteira',minutes:15,label:'Corrida leve',short:'Corrida · 15m',img:'./assets/exercises/forja_3d_cardio_corrida.webp'}
  ]);
  function quickAddAerobic7d(){
    const now=today();
    const cut=typeof shiftDay==='function'?shiftDay(now,-6):'';
    const inRange=d=>d&&d<=now&&(!cut||d>=cut);
    let mins=0,muayToday=false,kneePain=false;
    for(const s of state.sessions||[]){
      if(!inRange(s.date))continue;
      if(Array.isArray(s.cardio))for(const c of s.cardio){const m=Number(c.minutes);if(Number.isFinite(m)&&m>0)mins+=m;}
      if(s.entries)for(const en of Object.values(s.entries)){if(Number(en?.pain)>=4)kneePain=true;}
    }
    for(const m of state.muay?.sessions||[]){
      if(!inRange(m.date))continue;
      if(m.date===now)muayToday=true;
      const d=Number(m.minutes??m.durationMin??0);if(Number.isFinite(d)&&d>0)mins+=d;
      if(Number(m.kneePain)>=4)kneePain=true;
    }
    if(ui.draft?.entries)for(const en of Object.values(ui.draft.entries)){if(Number(en?.pain)>=4)kneePain=true;}
    return {mins:Math.round(mins),target:150,show:mins<150&&!muayToday&&!kneePain&&ui.draft?.energy!=='leve'};
  }
  function quickAddStrengthItems(){
    if(!ui.draft||!CRECO?.ranked)return [];
    const ctx=catalogAdviceContext();
    if(!ctx?.ready)return [];
    const existing=new Set(Object.keys(ui.draft.entries||{}));
    const pool=F.options(state.exercises,null).filter(ex=>ex&&!existing.has(ex.id));
    return CRECO.ranked(pool,ctx,1).slice(0,3).map(row=>{
      const ex=row.exercise||row;
      const rec=row.recommendation||row;
      const guide=CRECO?.prescription?.({exercise:ex,context:ctx,draft:ui.draft,strengthSessions:state.sessions,muaySessions:state.muay.sessions,settings:state.settings,today:today()});
      const rx=guide?.sets&&guide?.reps?`${guide.sets}×${guide.reps}`:'';
      return {id:ex.id,name:ex.name||ex.id,region:rec.region||'Equilíbrio',reason:rec.reason||'Baixo volume na semana',rx};
    });
  }
  function renderQuickAddModal(){
    if(!ui.quickAddOpen||!ui.draft||ui.tab!=='plans'||muayMode||FREE.isEditor(ui.draft))return '';
    const items=quickAddStrengthItems();
    const picked=new Set(ui.quickAddPicked||[]);
    const cardio=quickAddAerobic7d();
    const cKey=ui.quickAddCardioKey||'inclinada';
    const preset=QUICK_CARDIO_PRESETS.find(p=>p.key===cKey)||QUICK_CARDIO_PRESETS[0];
    const cPicked=Boolean(ui.quickAddCardioPicked)&&cardio.show;
    const total=picked.size+(cPicked?1:0);
    const pct=Math.min(100,Math.round((cardio.mins/cardio.target)*100));
    const strengthHtml=items.length?items.map(it=>{
      const on=picked.has(it.id);
      return `<article class="qa-item${on?' is-picked':''}">
        <div class="qa-thumb">${exThumbTag(it.id,it.name)}</div>
        <div class="qa-meta">
          <div class="qa-name">${esc(it.name)}</div>
          <div class="qa-sub"><span class="pwa-chip amber">${uiPairIcon('mapa-muscular',16,'pwa-ico sm')}${esc(it.region)}</span>${it.rx?`<span class="pwa-chip neutral">${esc(it.rx)}</span>`:''}</div>
          <details class="pwa-reason"><summary>${fi('info','fi-sm')}Motivo</summary><div class="pwa-reason-tags"><span class="pwa-rtag">${esc(it.reason)}</span></div></details>
        </div>
        <button type="button" class="qa-pick" data-action="quick-add-toggle" data-ex="${esc(it.id)}" aria-pressed="${on?'true':'false'}">${on?'✓':'+ Add'}</button>
      </article>`;
    }).join(''):'<p class="tiny muted mb-0">Sem sugestões extras no momento. Use o Catálogo para buscar manualmente.</p>';
    const cardioHtml=cardio.show?`<div class="qa-sec-label"><span>${uiPairIcon('cardio',16,'pwa-ico sm')}Opcional · Cardio</span><span class="qa-chip-cardio">OMS 150 min/sem</span></div>
      <section class="qa-cardio${cPicked?' is-picked':''}">
        <div class="qa-cardio-top">
          <img class="qa-cardio-thumb" src="${esc(preset.img)}" alt="${esc(preset.label)}" loading="lazy" decoding="async" />
          <div class="qa-meta"><div class="qa-name">${esc(preset.label)}</div><div class="qa-sub"><span class="qa-chip-cardio">${preset.minutes} min</span><span class="pwa-chip neutral">Baixo impacto</span></div></div>
          <button type="button" class="qa-pick is-cardio" data-action="quick-add-cardio-toggle" aria-pressed="${cPicked?'true':'false'}">${cPicked?'✓':'+ Add'}</button>
        </div>
        <div class="qa-bar-meta"><span>7d registrados (cardio + Muay)</span><span>${cardio.mins} / ${cardio.target} min</span></div>
        <div class="qa-bar"><i style="width:${pct}%"></i></div>
        <div class="qa-opts" role="group" aria-label="Tipo de cardio">${QUICK_CARDIO_PRESETS.map(p=>`<button type="button" class="qa-opt${p.key===preset.key?' is-active':''}" data-action="quick-add-cardio-opt" data-key="${esc(p.key)}">${esc(p.short)}</button>`).join('')}</div>
      </section>`:'';
    return `<div class="pwa-backdrop" data-modal="quick-add" role="dialog" aria-modal="true" aria-labelledby="qa-title">
      <div class="pwa-modal">
        <div class="pwa-mhead">
          <div class="pwa-mtitle">
            <div class="pwa-ico-box">${uiPairIcon('sugestoes-treino',22,'pwa-ico')}</div>
            <h3 id="qa-title">Adicionar rápido</h3>
          </div>
          <button type="button" class="pwa-close" data-action="quick-add-close" aria-label="Fechar">${fi('x','fi-sm')}</button>
        </div>
        <div class="qa-sec-label"><span>${uiPairIcon('equilibrio-muscular',16,'pwa-ico sm')}Sugeridos · Musculação</span><span>${total} sel.</span></div>
        ${strengthHtml}
        ${cardioHtml}
        <div class="pwa-actions">
          <button type="button" class="secondary" data-action="quick-add-catalog">Catálogo</button>
          <button type="button" class="primary" data-action="quick-add-commit">${total?`✓ Inserir (${total})`:'Fechar'}</button>
        </div>
      </div>
    </div>`;
  }
  function renderBalanceAlert(){
    const report=balanceReport(null);
    if(!report.ready||!report.alerts.length)return '';
    const primary=report.alerts[0],count=report.alerts.length;
    return '<aside class="balance-home-alert" aria-label="Revisão de estímulos musculares">'+
      '<strong>Revisar distribuição dos treinos</strong>'+
      '<p>'+esc(primary.label)+': '+esc(primary.reason)+'. '+
      (count>1?'Outras '+(count-1)+' regiões também merecem revisão.':'')+
      '</p><button type="button" class="button-inline" data-action="balance-review">Ver opções na evolução</button>'+
      '<details class="home-balance-info"><summary>Sugestão opcional · sobre os dados</summary><p class="tiny muted">Baseado apenas nos treinos registrados. Não indica ausência comprovada de atividade nem exige adicionar séries.</p></details></aside>';
  }
  function renderSessionBalance(){
    const report=balanceReport();
    if(!report.ready||!report.alerts.length)return '';
    const candidate=report.recommendations[0];
    const chosen=ui.balancePending&&report.recommendations.find(x=>x.id===ui.balancePending.id);
    return '<aside class="balance-session" aria-label="Equilibrar estímulos do treino">'+
      '<div class="row-between"><div><strong>Equilibrar este treino</strong><p class="small muted">Trocas opcionais, somente nesta sessão.</p></div>'+
      '<span class="balance-tag">'+(report.alerts.length)+' regiões</span></div>'+
      '<p class="small"><strong>'+esc(report.alerts[0].label)+':</strong> '+esc(report.alerts[0].reason)+'.</p>'+
      (report.caution?'<p class="small balance-caution">'+esc(report.caution)+'</p>':'')+
      (!candidate||ui.balanceDismissed?
        '<details class="balance-alternatives"><summary>'+ (ui.balanceDismissed?'Ver recomendações novamente':'Ver regiões e alternativas')+'</summary>'+
        report.alerts.slice(0,4).map(item=>'<p class="small"><strong>'+esc(item.label)+':</strong> '+esc(item.reason)+'. '+
          (item.options.length?'Exemplos: '+item.options.slice(0,2).map(x=>esc(x.name)).join('; ')+'.':'Sem opção mapeada.')+'</p>').join('')+
        (ui.balanceDismissed?'<button type="button" class="button-inline" data-action="balance-show">Reexibir sugestões</button>':
          '<button type="button" class="button-inline" data-action="catalog-session-open" data-mode="add">Explorar catálogo e adicionar só hoje</button>')+
        '</details>':
        '<div class="balance-candidate"><span>OPÇÃO PARA ESTE TREINO</span>'+
        '<strong>'+esc(candidate.sourceName)+' → '+esc(candidate.targetName)+'</strong>'+
        '<p class="small">'+esc(candidate.region)+': '+esc(candidate.reason)+'.</p>'+
        '<details><summary>Por que sugerimos?</summary><p class="small">'+esc(candidate.explanation)+
          ' O músculo de origem recebe estímulo de outros exercícios na sessão, mas isso não demonstra recuperação completa.</p></details>'+
        (chosen?'<div class="balance-confirm"><p class="small"><strong>Confirmar substituição só hoje?</strong> '+
          'Nenhuma série registrada será apagada. Sua ficha continuará igual para os próximos treinos.</p>'+
          '<div class="balance-actions"><button type="button" class="primary" data-action="balance-apply" data-id="'+esc(chosen.id)+'">Confirmar troca</button>'+
          '<button type="button" class="secondary" data-action="balance-cancel">Cancelar</button></div></div>':
        '<div class="balance-actions"><button type="button" class="secondary" data-action="balance-select" data-id="'+esc(candidate.id)+'">Trocar só hoje</button>'+
          '<button type="button" class="button-inline" data-action="balance-dismiss">Ignorar hoje</button></div>')+
        '</div>')+
      '<p class="tiny muted">'+esc(report.message)+'</p></aside>';
  }
  function applyBalanceSwap(id){
    if(!ui.draft||!id)return;
    const report=balanceReport(),suggestion=report.recommendations.find(x=>x.id===id);
    if(!suggestion||!ui.balancePending||ui.balancePending.id!==id)
      return notify('A sugestão mudou. Revise a sessão antes de confirmar.');
    const target=F.prepareCatalog(suggestion.targetId,state.exercises);
    if(!target)return notify('Exercício não encontrado no catálogo.');
    const dayGuide=CRECO?.prescription?.({exercise:target.exercise,context:catalogAdviceContext(),
      draft:ui.draft,strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      settings:state.settings,today:today()});
    const result=CSESSION.prepare({draft:ui.draft,mode:'replace',sourceId:suggestion.sourceId,
      targetId:suggestion.targetId,exercise:target.exercise,dayPrescription:dayGuide});
    if(!result.ok)return notify(result.error);
    const previous=ui.draft;
    let added=false;
    if(target.isNew){
      if(state.exercises.length>=200)return notify('O catálogo pessoal atingiu seu limite de exercícios.');
      state.exercises.push({...target.exercise,active:false});added=true;
      if(!save()){
        state.exercises.pop();
        return notify('Não foi possível salvar o novo exercício sem alterar a ficha.');
      }
    }
    ui.draft=result.draft;
    if(!persistDraft()){
      ui.draft=previous;
      if(added){state.exercises.pop();save();}
      return notify('A troca não foi salva. Sua sessão permanece como estava.');
    }
    ui.balancePending=null;
    ui.balanceDismissed=true;
    ui.focusedExercise=suggestion.targetId;
    render();notify('Troca registrada somente nesta sessão. A ficha não foi alterada.');
  }
  function treadmillSpeedText(row){
    const m=CARDIO.treadmillMetrics(row);
    return m.ok&&m.speedKmh!=null?fmt(m.speedKmh)+' km/h':!m.ok?'Revise os dados':'—';
  }
  function renderCardio(inModule=false) {
    const rows=Array.isArray(ui.draft?.cardio)?ui.draft.cardio:[];
    const parsed=CARDIO.parse(rows);
    return `${inModule?'<section id="session-cardio-panel" class="session-cardio cardio-module-form"><p class="cardio-module-total">Tempo registrado: <strong class="cardio-total">'+(parsed.ok&&parsed.totalMinutes?fmt(parsed.totalMinutes)+' min':'')+'</strong></p>':`<details id="session-cardio-panel" class="card session-cardio" ${ui.cardioOpen?'open':''}>
      <summary><span>Cardio <small>(opcional)</small></span><span class="cardio-total">${parsed.ok&&parsed.totalMinutes?fmt(parsed.totalMinutes)+' min':''}</span></summary>`}
      <p class="small muted" data-cardio-preview>${esc(cardioPreview(parsed))}</p>
      <div class="cardio-rows">${rows.slice(0,5).map((row,i)=>`<div class="cardio-row">
        <div class="cardio-row-emblem-head">${cardioEmblemKey(row?.type)?emblem(cardioEmblemKey(row?.type),30,'cardio-row-emblem'):fi('addCardio','fi-lg')}<div class="field"><label for="cardio-type-${i}">Modalidade</label><select id="cardio-type-${i}" aria-label="Modalidade do cardio ${i+1}" data-cardio-field="type" data-cardio-index="${i}">
          ${CARDIO.TYPES.map(type=>`<option value="${type.id}" ${row?.type===type.id?'selected':''} ${rows.some((other,n)=>n!==i&&other?.type===type.id)?'disabled':''}>${esc(type.label)}</option>`).join('')}</select></div></div>
        <div class="field"><label for="cardio-minutes-${i}">${fi('clock','fi-sm')} Tempo (min)</label><input id="cardio-minutes-${i}" aria-label="Minutos de cardio ${i+1}" type="number" min="0" max="300" step="0.5" inputmode="decimal" placeholder="Ex.: 10" value="${esc(row?.minutes??'')}" data-cardio-field="minutes" data-cardio-index="${i}" /></div>
        <div class="cardio-treadmill-metrics" data-treadmill-index="${i}" ${row?.type==='esteira'?'':'hidden'}>
          <div class="field"><label for="cardio-distance-${i}">${fi('distRota','fi-sm')} Distância (km, opcional)</label>
            <input id="cardio-distance-${i}" type="number" min="0.001" max="300" step="any" inputmode="decimal" placeholder="Ex.: 1,2"
              value="${esc(row?.distanceKm??'')}" data-cardio-field="distanceKm" data-cardio-index="${i}" /></div>
          <div class="cardio-treadmill-preview"><span class="fi-label">${fi('velPace','fi-sm')}<span>Velocidade média</span></span><strong data-treadmill-speed="${i}">${esc(treadmillSpeedText(row))}</strong></div>
          <p class="tiny muted">Use a distância acumulada em km. A média considera todo o tempo registrado.</p>
        </div>
        <div class="cardio-stair-pace" data-cardio-pace-index="${i}" ${row?.type==='escada'?'':'hidden'}>
          <div class="field"><label for="cardio-speed-${i}">${fi('escadaCardio','fi-sm')} Ritmo médio (opcional)</label>
            <input id="cardio-speed-${i}" aria-label="Ritmo médio da escada ${i+1}" type="number" min="1" max="240" step="any" inputmode="decimal"
              placeholder="Ex.: 55" value="${esc(row?.avgSpeed??'')}" data-cardio-field="avgSpeed" data-cardio-index="${i}" /></div>
          <div class="field"><label for="cardio-speed-unit-${i}">Unidade exibida</label><select id="cardio-speed-unit-${i}" data-cardio-field="speedUnit" data-cardio-index="${i}">
            ${CARDIO.STAIR_SPEED_UNITS.map(option=>`<option value="${option.id}" ${(row?.speedUnit||'steps_min')===option.id?'selected':''}>${esc(option.label)}</option>`).join('')}
          </select></div>
          <p class="tiny muted">Degraus/min é cadência. Se o painel só mostrar nível, registre o nível da máquina; ele não equivale a velocidade.</p>
        </div>
        <button type="button" class="button-inline cardio-remove" data-action="cardio-remove" data-index="${i}" aria-label="Retirar ${esc(CARDIO.label(row?.type))} deste treino">Retirar</button>
      </div>`).join('')}</div>
      <button type="button" class="secondary full btn-with-icon" data-action="cardio-add" ${rows.length>=5?'disabled':''}>${fi('addCardio','fi-sm')}<span>Adicionar cardio</span></button>
      <p class="tiny muted">Deixe em branco quando não fizer. O tempo fica no histórico deste treino.</p>
    ${inModule?'</section>':'</details>'}`;
  }
  function openFocusedCardio(){
    if(!ui.draft||document.getElementById('focus-cardio-dialog'))return;
    const host=document.getElementById('screen');
    host.insertAdjacentHTML('beforeend','<dialog id="focus-cardio-dialog" class="focus-cardio-dialog" aria-labelledby="focus-cardio-title"><header class="focus-cardio-header"><h2 id="focus-cardio-title">Cardio</h2><button type="button" class="secondary focus-cardio-dismiss" data-action="focus-cardio-close" aria-label="Fechar cardio">×</button></header><div class="focus-cardio-content">'+renderCardio(true)+'</div><footer><button type="button" class="primary full" data-action="focus-cardio-close">Voltar ao treino</button></footer></dialog>');
    const dialog=document.getElementById('focus-cardio-dialog');
    dialog.addEventListener('cancel',event=>{event.preventDefault();closeFocusedCardio();});
    dialog.showModal();
    dialog.querySelector('.focus-cardio-dismiss')?.focus();
  }
  function closeFocusedCardio(){
    const dialog=document.getElementById('focus-cardio-dialog');
    if(!dialog)return;
    dialog.close();dialog.remove();
    document.querySelector('[data-action="focus-cardio"]')?.focus({preventScroll:true});
  }
  function refreshFocusedCardio(){
    const content=document.querySelector('#focus-cardio-dialog .focus-cardio-content');
    if(!content)return false;
    const scroll=content.scrollTop;
    content.innerHTML=renderCardio(true);
    content.scrollTop=scroll;
    updateCardioSummary();refreshReview();
    return true;
  }
  function cardioPreview(parsed){
    if(!parsed.ok||!parsed.totalMinutes)return 'Registre o tempo e, na esteira, a distância mostrada pelo aparelho.';
    return parsed.entries.map(item=>CARDIO.label(item.type)+' · '+fmt(item.minutes)+' min'+(CARDIO.paceLabel(item)?' · '+CARDIO.paceLabel(item):'')).join(' + ');
  }
  function updateCardioSummary() {
    const total=document.querySelector('.session-cardio .cardio-total');
    const parsed=CARDIO.parse(ui.draft?.cardio);
    const preview=document.querySelector('[data-cardio-preview]');
    if(preview)preview.textContent=cardioPreview(parsed);
    if(total)total.textContent=parsed.ok&&parsed.totalMinutes?fmt(parsed.totalMinutes)+' min':'';
    document.querySelectorAll('[data-treadmill-speed]').forEach(el=>{
      const row=ui.draft?.cardio?.[Number(el.dataset.treadmillSpeed)];
      el.textContent=treadmillSpeedText(row);
    });
    const freeStatus=document.getElementById('free-completion-status');
    if(freeStatus&&FREE.isEditor(ui.draft))freeStatus.textContent=freeCompletionText(ui.draft);
    const shortcut=document.querySelector('[data-action="focus-cardio"]');
    if(shortcut)shortcut.textContent=parsed.ok&&parsed.totalMinutes?
      'Cardio · '+fmt(parsed.totalMinutes)+' min':'+ Cardio';
  }
  function updateCardioChoices() {
    const rows=Array.isArray(ui.draft?.cardio)?ui.draft.cardio:[];
    document.querySelectorAll('[data-cardio-field="type"]').forEach(select=>{
      const index=Number(select.dataset.cardioIndex);
      [...select.options].forEach(option=>{
        option.disabled=rows.some((row,i)=>i!==index&&row?.type===option.value);
      });
      const treadmill=document.querySelector('[data-treadmill-index="'+index+'"]');
      if(treadmill)treadmill.hidden=rows[index]?.type!=='esteira';
      const pace=document.querySelector('[data-cardio-pace-index="'+index+'"]');
      if(pace) {
        pace.hidden=rows[index]?.type!=='escada';
        const speed=pace.querySelector('[data-cardio-field="avgSpeed"]');
        if(speed) {
          const byLevel=rows[index]?.speedUnit==='machine_level';
          speed.max=byLevel?'99':'240';
          speed.placeholder=byLevel?'Ex.: 7':'Ex.: 55';
        }
      }
    });
  }
  function renderReviewContent(){
    const {review,issues}=reviewWarning(ui.draft);
    const cardio=CARDIO.parse(ui.draft?.cardio);
    if(!cardio.ok)issues.push(cardio.error);
    return `<div class="finish-totals"><span>${fi('dumbbell')} <b>${review.exercisesLogged}</b> ${review.exercisesLogged===1?'exercício':'exercícios'}</span><span>${fi('layers')} <b>${review.effectiveSets}</b> ${review.effectiveSets===1?'série efetiva':'séries efetivas'}</span></div>
    ${cardio.ok&&cardio.totalMinutes?`<p class="small">Cardio: ${cardio.entries.map(item=>esc(CARDIO.label(item.type))+' · '+fmt(item.minutes)+' min'+(CARDIO.paceLabel(item)?' · '+esc(CARDIO.paceLabel(item)):'')).join(' + ')}.</p>`:''}
    ${issues.length?`<ul class="review-issues">${issues.map(item=>`<li>${esc(item)}</li>`).join('')}</ul>`:
    ''}`;
  }
  function refreshReview() {
    const node=document.querySelector('#workout-review');
    if(node)node.innerHTML=renderReviewContent();
  }
  function renderAdherencePanel(inSession=false) {
    const insight=F.insights({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      exercises:state.exercises,today:today(),draft:inSession?ui.draft:null,settings:state.settings});
    return '<section class="card flex-insights"><div class="row-between"><h2 class="section-title">Constância e recomposição</h2>' + tag('Análise dos registros','green') + '</div>' +
      '<p class="small muted">Um dia sem registro não significa que você faltou. O FORJA não exige justificativa para treinar menos.</p>' +
      '<div class="flex-metrics"><span><strong>' + insight.summary.strengthDays7 + '</strong> dias de musculação em 7 dias</span>' +
      '<span><strong>' + insight.summary.muaySessions7 + '</strong> sessões de Muay Thai em 7 dias</span>' +
      (inSession?'<span><strong>'+insight.summary.completedSetsToday+'</strong> séries efetivas preenchidas hoje</span>':'') + '</div>' +
      insight.signals.map(signal=>'<div class="flex-signal"><strong>' + esc(signal.title) + '</strong><p>' + esc(signal.detail) +
        '</p><p>' + esc(signal.suggestion) + '</p></div>').join('') +
      (!insight.signals.length?'<p class="small muted">Ainda não há padrão consistente de interrupção ou omissão explícita a destacar. Continue registrando somente o que realizar.</p>':'') +
      '<p class="small muted">' + esc(insight.note) + '</p>' +
      '<p class="tiny muted">Regras indicativas, não um diagnóstico nem uma garantia de resultados. Não mudam automaticamente sua ficha ou suas cargas.</p></section>';
  }
  function renderDosePanel(duringWorkout=false) {
    const result=DOSE.analyze({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
      exercises:state.exercises,draft:duringWorkout?ui.draft:null,settings:state.settings,today:today()});
    return DOSE.renderPanel(result,{duringWorkout});
  }
  function focusStatus(stat){return stat?.invalidSide?'Revisar registro':stat?.finished?'Concluído':stat?.partialSideSlots?'Parcial · '+stat.partialSideSlots+' por lado':stat?.done?'Parcial · '+stat.done+'/'+stat.total:'Não iniciado';}
  function priorDraftLoads(en,uptoIndex){
    const rows=Array.isArray(en?.sets)?en.sets:[];
    const currentRow=rows[uptoIndex];
    const currentPaired=SETS.paired(currentRow);
    const out=[];
    for(let idx=0;idx<uptoIndex&&idx<rows.length;idx++){
      const s=rows[idx];
      if(!s||s.warmup||SETS.paired(s)!==currentPaired||!SETS.normalizeSeries(s,en))continue;
      for(const part of SETS.parts(s)){
        const l=E.cleanNumber(part?.load);
        if(l!==null&&l>0)out.push(l);
      }
    }
    return out;
  }
  function anomalyKey(exId,slotKey,details){
    return exId+'|'+slotKey+'|'+details.kind+'|'+(details.side||'')+'|'+(details.dropIndex??-1)+'|'+details.value;
  }
  function setAnomalyDetails(set,en,ex,setIndex=0){
    if(!set||!ex||!SETS?.checkSetAnomalyDetails)return null;
    const details=SETS.checkSetAnomalyDetails(set,ex,{
      sessions:state.sessions,
      excludeSessionId:ui.draft?.editingId||null,
      dayHigh:en?.dayPrescription?.high,
      dayLow:en?.dayPrescription?.low,
      priorSessionLoads:priorDraftLoads(en,setIndex),
    });
    if(!details)return null;
    const key=anomalyKey(ex.id||en?.id,setIndex,details);
    return ui.confirmedAnomalies?.[key]?null:details;
  }
  function confirmAnomalyIfNeeded(exId,slotKey,details){
    if(!details)return true;
    ui.confirmedAnomalies=ui.confirmedAnomalies||{};
    const key=anomalyKey(exId,slotKey,details);
    if(ui.confirmedAnomalies[key])return true;
    if(!confirm(details.message+'\n\nConfirmar este valor mesmo assim?'))return false;
    ui.confirmedAnomalies[key]=true;
    return true;
  }
  function focusAnomalyInput(exId,setIndex,details){
    const dropIdx=details?.dropIndex??-1;
    const field=details?.field||'load';
    const part=details?.side==='right'?'1':'0';
    const inputs=[...document.querySelectorAll('input[data-ex][data-index][data-field]')].filter(el=>
      el.dataset.ex===exId&&Number(el.dataset.index)===Number(setIndex)&&el.dataset.field===field&&
      Number(el.dataset.drop??-1)===Number(dropIdx));
    const target=inputs.find(el=>String(el.dataset.part??'0')===part)||inputs[0];
    if(target){target.focus({preventScroll:true});target.select?.();target.scrollIntoView({block:'center'});}
  }
  function focusedSetWarning(set,en,ex,setIndex=0){
    return setAnomalyDetails(set,en,ex,setIndex)?.message||'';
  }
  function refreshWorkoutProgress(){
    document.querySelectorAll('[data-progress-id]').forEach(node=>{
      const en=ui.draft?.entries[node.dataset.progressId];
      if(en)node.innerHTML=executionProgress(en);
    });
    const progress=FOCUS.summary(ui.draft?.entries);
    const status=document.querySelector('.focus-progress-label');
    if(status)status.textContent=progress.completed+' de '+progress.total+' exercícios concluídos · '+progress.effectiveSets+(progress.effectiveSets===1?' série efetiva registrada':' séries efetivas registradas')+(progress.partialSideSlots?' · '+progress.partialSideSlots+' parcial(is) por lado':'');
    const bar=document.querySelector('.focus-progress');
    if(bar){bar.setAttribute('aria-label',progress.completed+' de '+progress.total+' exercícios concluídos');bar.querySelector('span').style.width=(progress.total?Math.round(progress.completed/progress.total*100):0)+'%';}
    document.querySelectorAll('[data-focus-status]').forEach(node=>{node.textContent=focusStatus(progress.byExercise[node.dataset.focusStatus]);});
    document.querySelectorAll('[data-full-status]').forEach(node=>{node.textContent=fullExerciseProgress(progress.byExercise[node.dataset.fullStatus]);});
    document.querySelectorAll('[data-exercise-count]').forEach(node=>{const n=progress.byExercise[node.dataset.exerciseCount]?.done||0;node.textContent=n+(n===1?' série efetiva registrada':' séries efetivas registradas');});
  }
  function refreshFocusedSet(exId,index){
    const en=ui.draft?.entries[exId],set=en?.sets[index],ex=editExerciseFor(exId);
    const button=[...document.querySelectorAll('[data-action="complete-series"]')].find(b=>b.dataset.ex===exId&&Number(b.dataset.index)===index);
    const freeCard=[...document.querySelectorAll('[data-free-exercise]')].find(el=>el.dataset.freeExercise===exId);
    const warning=button?.closest('.execution-series')?.querySelector('[data-series-warning]')||
      freeCard?.querySelector('[data-warning-index="'+index+'"]');
    if(!warning||!set||!ex)return;
    warning.textContent=focusedSetWarning(set,en,ex,index);
    warning.hidden=!warning.textContent;
  }
  function fullExerciseProgress(stat){
    return (stat?.done||0)+'/'+(stat?.total||0)+' séries efetivas · '+focusStatus(stat);
  }
  function renderFullExercise(en,index,total,stat){
    const ex=exerciseFor(en.id);
    const open=ui.fullExerciseOpen[en.id]??ui.fullWorkoutExpanded;
    const thumb=ANATOMY?.thumbnail(en.id,ui.anatomyViews[en.id])||'';
    return '<details class="full-exercise-fold t1-exercise-fold" data-full-exercise="'+esc(en.id)+'" '+(open?'open':'')+'><summary class="t1-exercise-summary'+(thumb?' has-map':'')+'">'+thumb+'<span class="full-exercise-name"><span class="t1-exercise-titleline"><span class="full-exercise-order">'+(index+1)+'</span><strong>'+esc(ex?.name||en.id)+'</strong></span><small data-full-status="'+esc(en.id)+'">'+esc(fullExerciseProgress(stat))+'</small>'+(ANATOMY?.muscleLabels(en.id)||'')+'</span><span class="full-exercise-chevron" aria-hidden="true"></span></summary>'+renderExercise(en,index,total)+'</details>';
  }
  function compatibleSubstitutes(ex){
    const currentIds=new Set(Object.keys(ui.draft?.entries||{}));
    const srcDirect=exerciseDirectRegions(ex);
    const srcMain=ANATOMY?.describe?.(ex.id)?.main||[];
    const srcMuscle=String(ex.muscle||'').toLowerCase().split('/')[0].trim();
    const srcKey=srcDirect.slice().sort().join('|');
    const pool=F.options(state.exercises,ui.draft,'','all').filter(opt=>opt.id!==ex.id&&!currentIds.has(opt.id));
    const scored=pool.map(opt=>{
      const optDirect=exerciseDirectRegions(opt);
      const optMain=ANATOMY?.describe?.(opt.id)?.main||[];
      const sameDirect=srcDirect.length>0&&optDirect.some(m=>srcDirect.includes(m));
      const sameMain=srcMain.length>0&&optMain.some(m=>srcMain.includes(m));
      const optMuscle=String(opt.muscle||'').toLowerCase().split('/')[0].trim();
      const sameMuscle=!srcDirect.length&&!srcMain.length&&srcMuscle&&optMuscle&&optMuscle.includes(srcMuscle);
      // Gate estrito: nunca sugerir exercício de outra região só por dividir o mesmo bloco (A/B).
      if(!sameDirect&&!sameMain&&!sameMuscle)return {opt,score:0};
      const exactDirect=sameDirect&&srcKey===optDirect.slice().sort().join('|');
      const sameGroup=opt.group&&ex.group&&opt.group===ex.group;
      const score=(sameDirect?100:0)+(exactDirect?30:0)+(sameMain?40:0)+(sameMuscle?20:0)+(sameGroup?10:0)+(opt.inLibrary?5:0);
      return {opt,score};
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||String(a.opt.name).localeCompare(String(b.opt.name),'pt-BR'));
    return scored.slice(0,10).map(x=>x.opt);
  }
  function renderInlineSwapCarousel(ex){
    const items=compatibleSubstitutes(ex);
    const bal=balanceReport(ui.draft);
    const balRecs=bal.ready&&Array.isArray(bal.recommendations)?bal.recommendations.filter(r=>r.sourceId===ex.id):[];
    const poolById=balRecs.length?new Map(F.options(state.exercises,ui.draft,'','all').map(o=>[o.id,o])):null;
    const renderCard=(opt,oldId,extraTag='',extraReason='')=>{
      const thumb=ANATOMY?.thumbnail?.(opt.id,undefined)||'';
      const regLabel=exerciseDirectRegions(opt).map(r=>REGION_LABELS[r]||r).join(' · ');
      return '<button type="button" class="inline-swap-card'+(extraTag?' is-balance':'')+'" data-action="inline-swap-pick" data-old="'+esc(oldId)+'" data-new="'+esc(opt.id)+'">'+
        (thumb?'<span class="inline-swap-thumb">'+thumb+'</span>':'')+
        '<span class="inline-swap-meta"><strong>'+esc(opt.name)+'</strong>'+
        (extraTag?'<span class="inline-swap-tag">'+esc(extraTag)+'</span>':'')+
        '<span class="inline-swap-badges">'+
          '<span class="swap-chip">'+fi('seriesFeitas','fi-sm')+'<span>'+esc(opt.sets||3)+'</span></span>'+
          '<span class="swap-chip">'+fi('repeat','fi-sm')+'<span>'+esc(opt.low||8)+'–'+esc(opt.high||12)+'</span></span>'+
        '</span>'+
        (extraReason?'<small class="inline-swap-reason">'+esc(extraReason)+'</small>':'')+
        (regLabel||opt.equipment?'<small class="inline-swap-equip">'+esc([regLabel,opt.equipment].filter(Boolean).join(' · '))+'</small>':'')+
        '</span></button>';
    };
    const dedupedBal=[];
    const balByTarget=new Map();
    for(const r of balRecs){
      if(!poolById?.has(r.targetId))continue;
      const existing=balByTarget.get(r.targetId);
      if(existing){
        if(r.region&&!existing.regions.includes(r.region))existing.regions.push(r.region);
        if(r.reason&&!existing.reasons.includes(r.reason))existing.reasons.push(r.reason);
      }else{
        const entry={targetId:r.targetId,regions:r.region?[r.region]:[],reasons:r.reason?[r.reason]:[]};
        balByTarget.set(r.targetId,entry);
        dedupedBal.push(entry);
      }
    }
    const balanceCards=dedupedBal.map(item=>
      renderCard(poolById.get(item.targetId),ex.id,item.regions.join(' · ')||'Equilíbrio',item.reasons.join(' · '))
    ).join('');
    if(!items.length&&!balanceCards)return '<div class="inline-swap-panel"><div class="inline-swap-head"><span>Substituir por compatível</span><button type="button" class="button-inline" data-action="inline-swap-toggle" data-ex="'+esc(ex.id)+'">Fechar</button></div><p class="tiny muted mb-0">Nenhum exercício compatível disponível fora desta sessão.</p></div>';
    return '<div class="inline-swap-panel" role="region" aria-label="Exercícios compatíveis para substituir '+esc(ex.name)+'">'+
      (items.length?'<div class="inline-swap-head"><span>'+fi('swapEx','fi-sm')+'<strong>Mesma região</strong></span><span class="tiny muted">Arraste →</span></div>'+
      '<div class="inline-swap-track">'+items.map(opt=>renderCard(opt,ex.id)).join('')+'</div>':'')+
      (balanceCards?'<div class="inline-swap-head inline-swap-head--balance"><span>'+fi('progressoCarga','fi-sm')+'<strong>Para equilibrar</strong></span><span class="tiny muted">Opcional</span></div>'+
      '<div class="inline-swap-track">'+balanceCards+'</div>':'')+
      '</div>';
  }
  function renderExercise(en,index=0,total=1) {
    const ex=exerciseFor(en.id), reco=E.recommend(ex,state.sessions), previousSession=history(ex.id)[0], previousEntry=previousSession?.entry, hasData=!!previousEntry;
    const cls=reco.level==='protect'?'protect':['hold','confirm'].includes(reco.level)?'warn':'';
    const completedSets=FOCUS.summary({[en.id]:en}).effectiveSets;
    const elastic=ex.id.endsWith('-elastico');

    const groups=FOCUS.pairs(ui.draft);
    const pair=groups.find(p=>p.includes(ex.id)),isSuperset=!!pair;
    const partner=pair?.find(id=>id!==ex.id);
    const seriesEditor=seriesEditorFor(en,ex);
    const label=pair?String.fromCharCode(65+groups.indexOf(pair))+(pair.indexOf(ex.id)+1):'';
    const choices=Object.values(ui.draft.entries).filter(e=>e.id!==ex.id&&!hasSideSeries(e)&&!groups.some(p=>p.includes(e.id)));
    return `<section class="exercise-card workout-exercise-card ${ui.focusedMode?'focused-exercise-card':''} ${isSuperset?'is-superset':''}" data-exercise="${esc(ex.id)}" aria-label="Exercício ${index+1} de ${total}: ${esc(ex.name)}">
      ${pair?`<div class="biset-strip"><strong>Biset ${label}</strong><button type="button" class="button-inline" data-action="biset-switch" data-ex="${esc(partner)}">Ir para ${label[0]}${pair.indexOf(partner)+1} · ${esc(exerciseFor(partner)?.name)} →</button></div>`:''}
      <div class="workout-exercise-heading">${ui.focusedMode?'':`<span class="workout-exercise-number">${String(index+1).padStart(2,'0')} <small>/ ${String(total).padStart(2,'0')}</small></span>`}
        <div class="workout-exercise-title">${ui.focusedMode?'':`<p class="section-eyebrow">EXERCÍCIO ${index+1} · <span data-exercise-count="${esc(ex.id)}">${completedSets} ${completedSets===1?'série efetiva registrada':'séries efetivas registradas'}</span></p>`}<h3 style="--title-length:${Math.max(1,ex.name.length)}" class="${ex.name.length>30?'is-xlong-title':ex.name.length>22?'is-long-title':''}">${esc(ex.name)}</h3>
        ${en.dayPrescription?`<details class="workout-day-guidance-fold"><summary>${uiPairIcon('sugestoes-treino',16,'pwa-ico sm')}<span>Ajuste hoje · ${en.dayPrescription.low}–${en.dayPrescription.high} ${SETS.isTimed(ex)?'s':'reps'}</span></summary><p class="small workout-day-guidance-body">${esc(en.dayPrescription.reason)} · RIR ${esc(en.dayPrescription.rirTarget)} · Ficha original mantida.</p></details>`:''}</div>
        <div class="workout-target-chips workout-target-side"><span class="target-chip" aria-label="${hasSideSeries(en)?(en.sideSeries.length+' séries por lado'):(en.sets.length+' séries')}">${fi('seriesFeitas','fi-sm')}<span>${hasSideSeries(en)?(en.sideSeries.length+'/lado'):en.sets.length}</span></span><span class="target-chip" aria-label="${en.dayPrescription?.low||ex.low}–${en.dayPrescription?.high||ex.high} ${repsLabel(ex)}">${fi(SETS.isTimed(ex)?'clock':'repeat','fi-sm')}<span>${en.dayPrescription?.low||ex.low}–${en.dayPrescription?.high||ex.high}${SETS.isTimed(ex)?'s':''}</span></span></div></div>
      ${modeSwitch(en,ex)}
      ${ui.focusedMode?seriesEditor:''}
      ${(()=>{
        const pinned=String(state.settings?.pinnedNotes?.[ex.id]||'').trim();
        const pinOpen=Boolean(ui.pinEditOpen?.[ex.id]);
        const histOpen=Boolean(ui.exHistoryOpen?.[ex.id]);
        const plateOpen=Boolean(ui.plateCalcOpen?.[ex.id]);
        const howOpen=Boolean(ui.howExecOpen?.[ex.id]);
        const hasVisuals=Boolean(EX_VISUALS?.framesFor?.(ex.id)?.length);
        const canPlates=PLATES&&!SETS.allowsZero(ex)&&!SETS.isTimed(ex)&&ex.unit==='kg';
        const activeIdx=Number.isInteger(ui.focusedSetByExercise?.[en.id])?ui.focusedSetByExercise[en.id]:0;
        const activeLoad=en.sets?.[activeIdx]?.load??en.sets?.[0]?.load??0;
        const stats=histOpen&&PR?PR.exerciseStats(state.sessions,ex.id,ex):null;
        const recent3=stats?stats.recent.slice(0,3):[];
        const qCount=2+(canPlates?1:0)+(!hasSideSeries(en)?1:0)+(hasVisuals?1:0);
        return `<div class="ex-quick-bar ex-quick-grid ex-quick-cols-${qCount}">
          <button type="button" class="secondary small-button ex-qbtn${histOpen?' is-active':''}" data-action="ex-history-toggle" data-ex="${esc(ex.id)}" aria-expanded="${histOpen}">${fi('graficoEx','fi-sm')}<span>Histórico</span></button>
          ${canPlates?`<button type="button" class="secondary small-button ex-qbtn${plateOpen?' is-active':''}" data-action="plate-calc-toggle" data-ex="${esc(ex.id)}" aria-expanded="${plateOpen}">${fi('anilhas','fi-sm')}<span>Anilhas</span></button>`:''}
          <button type="button" class="secondary small-button ex-qbtn${pinOpen?' is-active':''}" data-action="pin-note-toggle" data-ex="${esc(ex.id)}" aria-expanded="${pinOpen}">${fi('pinNota','fi-sm')}<span>${pinned?'Ajuste':'Fixar'}</span></button>
          ${!hasSideSeries(en)?`<button type="button" class="secondary small-button ex-qbtn${ui.bisetPicker===ex.id||pair?' is-active':''}" data-action="superset-toggle" data-ex="${esc(ex.id)}" aria-expanded="${ui.bisetPicker===ex.id}">${fi('biset','fi-sm')}<span>${pair?'Desfazer':'Biset'}</span></button>`:''}
          ${hasVisuals?`<button type="button" class="secondary small-button ex-qbtn${howOpen?' is-active':''}" data-action="how-exec-toggle" data-ex="${esc(ex.id)}" aria-expanded="${howOpen}">${fi('duvidaExec','fi-sm')}<span>Execução</span></button>`:''}
        </div>
        ${!pair&&ui.bisetPicker===ex.id?`<div class="biset-picker"><strong>${String.fromCharCode(65+groups.length)}1 · ${esc(ex.name)}</strong>
          <p>Escolha ${String.fromCharCode(65+groups.length)}2. Descanse após o par.</p>
          ${choices.map(e=>`<button type="button" class="secondary" data-action="biset-pair" data-ex="${esc(ex.id)}" data-partner="${esc(e.id)}">${esc(exerciseFor(e.id)?.name)}</button>`).join('')||'<p>Adicione outro exercício sem registro por lado.</p>'}</div>`:''}
        ${pinned&&!pinOpen?`<div class="ex-pinned-note"><strong>Ajuste fixo:</strong> <span>${esc(pinned)}</span></div>`:''}
        ${pinOpen?`<div class="ex-pin-editor"><label class="tiny muted" for="pin-input-${esc(ex.id)}">Nota fixa deste exercício (banco, pegada, polia):</label><div class="ex-pin-row"><input id="pin-input-${esc(ex.id)}" type="text" maxlength="140" value="${esc(pinned)}" placeholder="Ex.: Banco furo 4 · pegada média"/><button type="button" class="primary small-button" data-action="pin-note-save" data-ex="${esc(ex.id)}">Salvar</button></div></div>`:''}
        ${plateOpen&&canPlates?PLATES.renderPanel(ex.id,activeLoad,ui.plateBarByEx?.[ex.id]??20,esc):''}
        ${histOpen&&stats?`<div class="ex-history-drawer" role="region" aria-label="Histórico do exercício">
          <div class="kpi-row pr-kpis" ${recent3.length?'':'hidden'}>
            <div class="kpi"><strong>${stats.bestLoad!=null?esc(fmt(stats.bestLoad))+' '+esc(ex.unit):'—'}</strong><span>Melhor carga</span></div>
            <div class="kpi"><strong>${stats.best1RM!=null?esc(fmt(stats.best1RM))+' '+esc(ex.unit):'—'}</strong><span>1RM est.</span></div>
            <div class="kpi"><strong>${stats.totalSessions}</strong><span>Sessões</span></div>
          </div>
          ${PR?.renderHistoryChart?.(recent3,ex.unit)||''}
          ${recent3.length?`<details class="ex-history-sessions" open><summary>Últimas ${recent3.length} ${recent3.length===1?'sessão':'sessões'}</summary><ul class="mini-list">${recent3.map(r=>`<li><span>${esc(dateBR(r.day))} · ${r.workSets} séries</span><strong>${r.topLoad!=null?esc(fmt(r.topLoad))+' '+esc(ex.unit):'—'}</strong></li>`).join('')}</ul><button type="button" class="button-inline ex-history-more" data-action="navigate" data-tab="history">Ver completo na aba Histórico →</button></details>`:'<p class="tiny muted mb-0">A primeira série salva inicia seu histórico.</p>'}
        </div>`:''}`;
      })()}
      ${(!ui.focusedMode||SETS.isTimed(ex)||SETS.allowsZero(ex)||elastic)?`<p class="workout-exercise-step">${SETS.isTimed(ex)?'Tempo em segundos · 0 kg sem carga extra.':elastic?'Elástico sem tensão medida · 0 kg':SETS.allowsZero(ex)?'Carga adicional · 0 kg sem peso extra':'Incremento +'+fmt(ex.step)+' '+esc(ex.unit)}</p>`:''}
      ${ex.repPerSide?'<p class="small muted">Faça os dois lados. Registre '+(SETS.isTimed(ex)?'os segundos sustentados':'as repetições')+' por lado; a dupla conta como uma série.</p>':''}
      ${!ui.focusedMode&&SETS.isTimed(ex)?'<p class="small muted">Interrompa quando perder o alinhamento. Registre apenas segundos sustentados; o RIR é opcional.</p>':''}
      ${currentMode(en)==='unilateral'?'':`
      ${reco.level==='confirm'?'':`<details class="recommend ${cls} focused-recommend" ${(!ui.focusedMode&&(cls||reco.level==='increase'))?'open':''}><summary><span class="reco-summary-lead">${reco.level==='increase'?`<span class="reco-badge-ico" aria-hidden="true">${fi('progressoCarga','fi-sm')}</span>`:''}<strong>${esc(reco.title)}</strong></span>${reco.level==='increase'&&ui.focusedMode?`<button type="button" class="reco-quick-apply" data-action="apply-reco" data-ex="${esc(ex.id)}">Usar ${fmt(reco.next)} ${esc(ex.unit)}</button>`:''}</summary><p>${esc(reco.explanation)}</p>
      ${reco.level==='increase'&&!ui.focusedMode?`<button class="button-inline mt-8" data-action="apply-reco" data-ex="${esc(ex.id)}">Usar ${fmt(reco.next)} ${esc(ex.unit)} na série mais pesada</button>`:''}</details>`}
      ${!ui.focusedMode&&!hasData&&!reco.sideReviewRequired&&ex.example?'<p class="small muted">Cargas de referência salvas neste aparelho. Não é histórico registrado.</p>':''}
      `}
      ${ui.focusedMode?'':seriesEditor}
      ${(()=>{
        const mapOpen=Boolean(ui.anatomyOpen[ex.id]);
        const howOpen=Boolean(ui.howExecOpen?.[ex.id]);
        const hasVis=Boolean(EX_VISUALS?.framesFor?.(ex.id)?.length);
        const thumb=ANATOMY?.thumbnail?.(ex.id,ui.anatomyViews[ex.id])||'';
        const labels=ANATOMY?.muscleLabels?.(ex.id)||'';
        const mapSvg=`<svg class="forja-drawer-toggle forja-map-toggle${mapOpen?' is-open':''}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="forja-drawer-toggle__ring" x="3" y="3" width="18" height="18" rx="5.25" stroke-width="1.35"/><rect class="forja-drawer-toggle__fill" x="3" y="3" width="18" height="18" rx="5.25" fill="currentColor" fill-opacity="0.22" stroke="none"/><rect class="forja-drawer-toggle__frame" x="3" y="3" width="18" height="18" rx="5.25"/><g class="forja-drawer-toggle__glyph"><circle cx="12" cy="7.5" r="1.8" fill="currentColor" fill-opacity="0.34"/><path d="M7.35 12.15C7.35 10.75 8.55 10 10.1 10H13.9C15.45 10 16.65 10.75 16.65 12.15L15.85 16.15C15.72 16.85 15.1 17.35 14.38 17.35H9.62C8.9 17.35 8.28 16.85 8.15 16.15L7.35 12.15Z" fill="currentColor" fill-opacity="0.26"/><path class="forja-map-toggle__focus" d="M9.65 12.85H14.35"/></g><g class="forja-drawer-toggle__close"><path class="forja-drawer-toggle__x1" d="M8.75 8.75L15.25 15.25"/><path class="forja-drawer-toggle__x2" d="M15.25 8.75L8.75 15.25"/></g></svg>`;
        const execSvg=`<svg class="forja-drawer-toggle forja-exec-toggle${howOpen?' is-open':''}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="forja-drawer-toggle__ring" x="3" y="3" width="18" height="18" rx="5.25" stroke-width="1.35"/><rect class="forja-drawer-toggle__fill" x="3" y="3" width="18" height="18" rx="5.25" fill="currentColor" fill-opacity="0.22" stroke="none"/><rect class="forja-drawer-toggle__frame" x="3" y="3" width="18" height="18" rx="5.25"/><g class="forja-drawer-toggle__glyph"><path d="M7.25 9.35A4.8 4.8 0 0 0 7.25 14.65"/><path d="M10.25 8.65C10.25 8.05 10.9 7.68 11.42 7.98L16.45 11.33C16.95 11.65 16.95 12.35 16.45 12.67L11.42 16.02C10.9 16.32 10.25 15.95 10.25 15.35V8.65Z" fill="currentColor" fill-opacity="0.32"/></g><g class="forja-drawer-toggle__close"><path class="forja-drawer-toggle__x1" d="M8.75 8.75L15.25 15.25"/><path class="forja-drawer-toggle__x2" d="M15.25 8.75L8.75 15.25"/></g></svg>`;
        if(!ANATOMY&&!hasVis)return ui.focusedMode?'<p class="small muted">Mapa muscular indisponível para este exercício.</p>':'';
        return `<div class="forja-visual-section">
          <div class="forja-visual-bar">
            <div class="forja-visual-lead">${thumb}${labels?`<div class="forja-visual-labels">${labels}</div>`:''}</div>
            <div class="forja-visual-toggles" role="group" aria-label="Mapa muscular e execução">
              ${ANATOMY?`<button type="button" class="secondary small-button forja-visual-btn${mapOpen?' is-open':''}" data-action="anatomy-panel-toggle" data-ex="${esc(ex.id)}" aria-expanded="${mapOpen}" aria-label="${mapOpen?'Fechar mapa muscular':'Ampliar mapa muscular'}" title="Mapa muscular">${mapSvg}</button>`:''}
              ${hasVis?`<button type="button" class="secondary small-button forja-visual-btn${howOpen?' is-open-exec':''}" data-action="how-exec-toggle" data-ex="${esc(ex.id)}" aria-expanded="${howOpen}" aria-label="${howOpen?'Fechar execução do exercício':'Ampliar execução do exercício'}" title="Execução">${execSvg}</button>`:''}
            </div>
          </div>
          ${mapOpen&&ANATOMY?`<div class="forja-visual-drawer">${ANATOMY.panel(ex.id,true,ui.anatomyViews[ex.id],ui.focusedMode?'inline':'detail')}</div>`:''}
          ${howOpen&&hasVis?`<div class="forja-visual-drawer">${EX_VISUALS.renderFold(ex.id,ex.name,esc).replace('<details class="ex-visual-fold">','<details class="ex-visual-fold" open>')}</div>`:''}
        </div>`;
      })()}
      <div class="t1-exercise-actions"><div class="focus-inline-action-group">${hasSideSeries(en)?'':'<button type="button" class="secondary small-button icon-action-btn" data-action="add-set" data-ex="'+esc(ex.id)+'" aria-label="Adicionar série" title="Adicionar série" '+(en.sets.length>=12?'disabled':'')+'>'+fi('addSet','fi-sm')+'</button><button type="button" class="secondary small-button icon-action-btn" data-action="remove-set" data-ex="'+esc(ex.id)+'" aria-label="Retirar última série" title="Retirar última série" '+(en.sets.length<=1?'disabled':'')+'>'+fi('removeSet','fi-sm')+'</button>'}
        <button type="button" class="secondary small-button icon-action-btn ${en.note?'has-note':''}" data-action="exercise-memo" data-ex="${esc(ex.id)}" aria-expanded="${!!ui.exerciseNotesOpen[ex.id]}" aria-label="${en.note?'Editar observação':'Adicionar observação'}" title="Observação">${fi('exerciseMemo')}</button>
        ${hasSideSeries(en)?'':'<button type="button" class="secondary small-button icon-action-btn'+(ui.inlineSwapOpen?.[ex.id]?' is-active':'')+'" data-action="inline-swap-toggle" data-ex="'+esc(ex.id)+'" aria-expanded="'+Boolean(ui.inlineSwapOpen?.[ex.id])+'" aria-label="Substituir por exercício compatível" title="Substituir exercício">'+fi('swapEx','fi-sm')+'</button>'}
        <button type="button" class="secondary small-button icon-action-btn exercise-withdraw-btn" data-action="flex-withdraw" data-confirm="1" data-ex="${esc(ex.id)}" title="Retirar exercício" aria-label="Retirar exercício deste treino">${fi('removeEx','fi-sm')}</button>
      </div>
      <div class="exercise-memo" ${ui.exerciseNotesOpen[ex.id]?'':'hidden'}>${exerciseNoteField(en)}</div>
      ${hasSideSeries(en)?'':(uniSetsAPI?.classification(ex.id)&&!en.sets.some(s=>SETS.performed(s,ex))&&!FREE.isHistoryEdit(ui.draft)?' <button type="button" class="secondary small-button" data-action="enable-unilateral" data-ex="'+esc(ex.id)+'">Registrar por lado</button>':'')}
      ${ui.setFeedbackByEx?.[ex.id]?`<div class="inline-set-feedback is-${esc(ui.setFeedbackByEx[ex.id].kind)}" role="status">${fi(ui.setFeedbackByEx[ex.id].kind==='add'?'addSet':'removeSet','fi-sm')}<span>${esc(ui.setFeedbackByEx[ex.id].text)}</span></div>`:''}
      ${ui.inlineSwapOpen?.[ex.id]?renderInlineSwapCarousel(ex):''}
      </div>
    </section>`;
  }
  function renderGoalPlannerSummary(result){
    if(result.error)return '';
    const status={informational:'Proposta inicial',incomplete:'Dados insuficientes',
      expired:'Prazo encerrado',conflict:'Objetivo inconsistente',review:'Rever prazo',
      caution:'Ritmo exige atenção','at-target':'Peso-alvo próximo'}[result.status];
    const kcal=result.energyBand?
      '<p class="small"><strong>Energia de partida: '+fmt(result.energyBand.low)+'–'+fmt(result.energyBand.high)+' kcal/dia</strong> ('+esc(result.energyBand.kind)+'). Referência ajustável, não meta aplicada.</p>':
      '<p class="small muted">Sem recomendação energética para este objetivo com os dados atuais.</p>';
    const weight=result.targetKg!=null?'<p class="small">Peso-alvo: <strong>'+fmt(result.targetKg)+' kg</strong> · '+(result.deadline?dateBR(result.deadline):'data não definida')+'</p>':'';
    return '<section class="card goal-plan-card" aria-label="Planejamento do objetivo">'+
      '<div class="row-between"><h2 class="section-title">Plano por objetivo</h2><span class="goal-status">'+esc(status)+'</span></div>'+
      '<p><strong>'+esc(result.label)+'</strong></p>'+weight+kcal+
      (result.proteinBand?'<p class="small">Faixa de proteína para ajustar: '+fmt(result.proteinBand.low)+'–'+fmt(result.proteinBand.high)+' g/dia, considerando treino de força.</p>':'')+
      '<p class="small"><strong>Treinos:</strong> '+esc(result.trainingAdvice)+'</p>'+
      '<p class="small"><strong>Alimentação:</strong> '+esc(result.foodAdvice)+'</p>'+
      '<details><summary>Opções de treino e alimentação</summary><p class="small muted">Alternativas para escolher, não mudanças na ficha ou metas atuais.</p><ul class="small">'+
      result.trainingOptions.map(option=>'<li><strong>'+esc(option.label)+'</strong>: '+esc(option.detail)+'</li>').join('')+
      result.foodOptions.map(option=>'<li><strong>'+esc(option.label)+'</strong>: '+esc(option.detail)+'</li>').join('')+'</ul></details>'+
      '<details><summary>Limites científicos e avisos</summary><ul class="small">'+result.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul><p class="small">'+esc(result.nextReview)+'</p></details>'+
      '<button type="button" class="secondary full mt-12" data-action="goal-open">Editar objetivo e prazo</button></section>';
  }
  function dayAtOffset(offset){
    const d=new Date(today()+'T12:00:00');d.setDate(d.getDate()+offset);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  function progressStepsPanel(){
    const days=ui.progressStepDays;
    const map=new Map((state.activitySteps||[]).map(row=>[row.date,row]));
    const points=Array.from({length:days},(_,i)=>{const date=dayAtOffset(i+1-days),row=map.get(date);return {date,steps:row?.steps,partial:row?.source==='health-connect'&&(!row.closedWindow||date===today())};});
    const known=points.filter(row=>row.steps!==undefined),maximum=Math.max(1,...known.map(row=>row.steps));
    const closed=known.filter(row=>!row.partial);
    const average=closed.length?Math.round(closed.reduce((sum,row)=>sum+row.steps,0)/closed.length):null;
    return '<section class="card progress-steps-card" aria-labelledby="progress-steps-title">'+
      '<div class="row-between"><h2 class="section-title ui-head-with-ico" id="progress-steps-title">'+uiPairIcon('movimento-diario',24,'ui-ico-img')+'<span>Movimento diário</span></h2><span class="pill">'+known.length+'/'+days+'d</span></div>'+
      '<div class="evo-steps-kpi"><strong>'+(average==null?'—':fmt(average))+'</strong><span>passos/dia (média)</span></div>'+
      '<div class="progress-period-picker" role="group" aria-label="Período dos passos">'+[7,14,28].map(n=>'<button type="button" class="tab-chip'+(days===n?' selected':'')+'" data-action="progress-steps-days" data-days="'+n+'" aria-pressed="'+(days===n)+'">'+n+'d</button>').join('')+'</div>'+
      '<div class="progress-steps-scroll"><div class="progress-steps-bars" style="--steps-count:'+days+'" role="group" aria-label="Passos registrados por dia">'+points.map((row,i)=>{
        const logged=row.steps!==undefined,ratio=logged?Math.max(2,Math.round(row.steps/maximum*100)):0;
        const speech=dateBR(row.date)+(logged?' · '+fmt(row.steps)+' passos'+(row.partial?' (parcial)':''):' · sem registro');
        return '<div class="progress-steps-day'+(logged?' known':' missing')+'" role="img" aria-label="'+speech+'" title="'+speech+'">'+
          (logged?'<span class="progress-steps-bar" style="height:'+ratio+'%"></span>':'<span class="progress-steps-unknown" aria-hidden="true">–</span>')+
          '<small>'+(days===28?(i%4===0?row.date.slice(8):''):row.date.slice(8))+'</small></div>';
      }).join('')+'</div></div>'+
      '<details id="progress-steps-editor" class="progress-steps-editor"><summary>Registrar ou editar passos</summary>'+
      (NUI?.stepEditor?NUI.stepEditor(state.activitySteps,today(),'home'):'')+
      ((state.activitySteps||[]).length?'<ul class="mini-list progress-steps-list">'+[...(state.activitySteps||[])].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,14).map(row=>'<li><span>'+dateBR(row.date)+' · <strong>'+fmt(row.steps)+'</strong></span><span class="btnrow"><button type="button" class="button-inline" data-action="steps-edit" data-date="'+esc(row.date)+'">Editar</button><button type="button" class="button-inline" data-action="steps-remove" data-date="'+esc(row.date)+'">Remover</button></span></li>').join('')+'</ul>':'')+'</details></section>';
  }
  function progressStrengthSummary(){
    const leaders=strengthOverview(90).leaders.slice(0,3);
    return '<section class="card progress-strength-card" aria-labelledby="progress-strength-title">'+
      '<h2 class="section-title ui-head-with-ico" id="progress-strength-title">'+uiPairIcon('forca-exercicio',24,'ui-ico-img')+'<span>Força por exercício</span></h2>'+
      (leaders.length?'<div class="evo-strength-lead">'+emblem('progressaoCarga',28,'evo-head-emblem')+'<span>Maior evolução nos últimos 90 dias</span></div><ul class="mini-list">'+
        leaders.map(item=>'<li><span><strong>'+esc(item.name)+'</strong><small class="progress-strength-period">'+dateBR(item.firstDate)+' → '+dateBR(item.lastDate)+'</small></span><strong class="strength-leader-pct">'+fi('prRecorde','fi-sm')+((item.percent||0)>=0?'+':'')+fmt(item.percent)+'%</strong></li>').join('')+'</ul>':
        '<div class="forja-empty-emblem-row">'+emblem('progressaoCarga',46,'forja-empty-emblem')+'<p class="evo-empty">Registre ≥2 sessões do mesmo exercício para ver a tendência (90d).</p></div>')+
      '</section>';
  }
  function recoveryComparison(report){
    const {before,now,nextDay,signals,coincidence}=report.personal;
    const sessions=p=>p.strength+' + '+p.muay;
    const units=p=>p.units==null?'—':fmt(p.units);
    const fatigue=p=>p.fatigue==null?'—':fmt(p.fatigue)+'/10';
    const ratio=p=>p.checkins>=4?p.alerts+'/'+p.checkins:'—';
    const line=(icon,title,read)=>`<div class="personal-line">${fi(icon)}<span>${title}</span><b>${read(before)}</b><b>${read(now)}</b></div>`;
    const comparable=report.training.comparisons.length;
    const history=[['strength','Musculação','dumbbell'],['muay','Muay Thai','glove'],['both','Ambos','layers']]
      .filter(([key])=>nextDay[key].days).map(([key,label,icon])=>{
        const row=nextDay[key];
        return `<div class="personal-next">${fi(icon)}<span>${label}</span>
          <strong>${row.recorded>=3?row.alerts+' de '+row.recorded:'—'}</strong>
          ${row.recorded<row.days||row.recorded<3?'<small>'+row.recorded+'/'+row.days+' respostas</small>':''}</div>`;
      }).join('');
    const single=report.training.comparisons[0];
    const strengthText=!comparable?'Força ainda sem exercícios comparáveis':comparable===1?
      'Força estimada · '+esc(state.exercises.find(e=>e.id===single.exerciseId)?.name||single.exerciseId)+' '+
        (single.changePct>0?'+':'')+fmt(single.changePct)+'%':
      report.training.decliningExercises+' de '+comparable+' exercícios com queda de força estimada de 5% ou mais';
    const note=coincidence?'Mudanças na mesma quinzena: '+signals.join(' · ')+'.':
      before.days&&now.days?'':'Registre esforço, duração e recuperação para comparar as quinzenas.';
    return `<section class="personal-recovery" aria-label="Recuperação individual">
      <header>${fi('activity')}<strong>Sua recuperação</strong></header>
      <p>Últimos 14 dias comparados aos 14 anteriores</p>
      <div class="personal-line personal-label"><span>Indicador</span><span>Antes</span><span>Agora</span></div>
      ${line('layers','Musc. + Muay',sessions)}
      ${line('activity','Carga (UA)',units)}
      ${line('fadigaPernas','Fadiga nas pernas',fatigue)}
      ${line('calendar','Baixa energia ou fadiga alta',ratio)}
      <div class="personal-strength">${fi('dumbbell')}${strengthText}</div>
      ${note?'<p class="personal-readout">'+note+'</p>':''}
      <details class="personal-follow"><summary>${fi('calendar')} No dia seguinte · 90 dias</summary>
        <p>Energia baixa ou fadiga alta no dia seguinte, entre os dias com resposta.</p>
        ${history||'<p>Sem treinos anteriores neste período.</p>'}
        <p>“Ambos” indica as duas modalidades no mesmo dia. Mínimo de 3 respostas por grupo. Sono e rotina também influenciam a recuperação.</p>
      </details>
      <details><summary>${fi('info')} Como comparar</summary>
        <p>Musculação e Muay Thai, sem cardio avulso. A carga exige 3 dias de treino e esforço e duração em todas as sessões. Cobertura anterior: ${before.paired}/${before.sessions}. Atual: ${now.paired}/${now.sessions}.</p>
        <p>Fadiga nas pernas usa a mediana das médias diárias após o treino, com pelo menos 3 dias. Dias com sinais conta energia baixa ou fadiga alta entre pelo menos 4 registros diários.</p>
        <p>Força compara a mediana da melhor série por sessão no mesmo exercício, com 2 sessões por quinzena. Traço indica dados insuficientes. Os mínimos são critérios do FORJA, sem valor diagnóstico.</p>
        <a href="https://pubmed.ncbi.nlm.nih.gov/29345524/" target="_blank" rel="noopener noreferrer">Consenso sobre recuperação</a>
        <a href="https://pubmed.ncbi.nlm.nih.gov/26423706/" target="_blank" rel="noopener noreferrer">Revisão sobre autorrelatos</a>
      </details></section>`;
  }
  function renderPerformanceTrends(){
    if(!PERF)return '';
    const r=PERF.assess(state,today()),w=r.weight,t=r.training;
    const fmtDelta=n=>n==null?'—':(n>0?'+':'')+fmt(n)+'%';
    const status=r.personal.coincidence?'Ver mudanças':'Comparar quinzenas';
    return '<details class="evo-performance card" id="evo-performance">'+
      '<summary><strong>Peso, desempenho e recuperação</strong><span>'+status+'</span></summary>'+
      '<section class="evo-load" aria-label="Carga de treino">'+
      '<div class="nd-routine-period" role="group" aria-label="Período da carga">'+
      [7,28,90].map(n=>`<button type="button" class="nd-period" data-action="load-period" data-days="${n}" aria-pressed="${n===7}">${n} dias</button>`).join('')+
      '</div><div class="evo-load-body" aria-live="polite">'+NUI.loadPanel(ACT.assess(state,today()).windows.last7.load,fi)+'</div></section>'+
      recoveryComparison(r)+
      '<div class="evo-performance-grid">'+
      '<div><small>Peso · últimas 4 semanas</small><strong>'+(w.ready?fmtDelta(w.pctPerWeek)+'/sem.':'Dados insuficientes')+'</strong><span>'+w.previousCount+' + '+w.recentCount+' pesagens em quinzenas</span></div>'+
      '</div>'+
      (r.interpretation==='review'?'<p class="evo-performance-note">Há mudanças simultâneas de força e recuperação. Confira sono, rotina, técnicas, descanso planejado e alimentação; se persistirem, converse com os profissionais que o acompanham. Nenhuma meta foi alterada.</p>':r.interpretation==='insufficient'?'<p class="evo-performance-note">Registre pesagens ao longo das semanas e check-ins do treino para uma comparação significativa. Ausência de informação não significa piora.</p>':'<p class="evo-performance-note">Tendências para revisão, não diagnóstico. Compare o mesmo exercício e considere semanas de recuperação.</p>')+
      (t.comparisons.length?'<details class="evo-performance-detail"><summary>Exercícios analisados</summary>'+t.comparisons.slice(0,8).map(c=>'<p>'+esc(state.exercises.find(e=>e.id===c.exerciseId)?.name||c.exerciseId)+': '+fmtDelta(c.changePct)+' · '+c.samplesBefore+' + '+c.samplesNow+' sessões</p>').join('')+'</details>':'')+
      '<p class="small muted">Janelas de 14 dias; 5% e cobertura mínima são heurísticas do FORJA, não limites clínicos. Não estimamos calorias gastas pela carga do treino nem diagnosticamos excesso de treinamento.</p></details>';
  }
  function renderBalanceProgress(){
    const report=balanceReport(null);
    if(!report.ready)return '<section class="card balance-progress"><h2>Equilíbrio muscular</h2><p class="small muted">'+esc(report.message)+'</p></section>';
    return '<section class="card balance-progress" aria-label="Regiões com menos séries diretas">'+
      '<h2 class="section-title">Regiões para acompanhar</h2>'+
      '<p class="small muted">Séries diretas nos últimos 30 dias. Participações auxiliares também aparecem no mapa acima.</p>'+
      (report.alerts.length?'<div class="balance-region-list">'+report.alerts.map(a=>
        '<div class="balance-region"><strong>'+esc(a.label)+'</strong><span>'+esc(a.reason)+'</span>'+
        '<small>'+fmt(a.direct30)+' séries diretas · '+fmt(a.indirect30)+' auxiliares</small>'+
        (a.options.length?'<p class="tiny muted">Alternativas: '+a.options.slice(0,2).map(x=>esc(x.name)).join(' · ')+'</p>':'')+
        '</div>').join('')+'</div>':'<p class="small">Não há regiões com lacuna de séries diretas nos registros recentes.</p>')+
      '<p class="tiny muted">'+esc(report.message)+'</p></section>';
  }
  // Keep each original chart, input, delegated handler and heading in its own
  // panel. Preserve the user's open panels across period changes and sync.
  const evolutionPanels=new Set();
  function mountEvolutionCards(main){
    const cards=main.querySelectorAll('.evo-pane > section,.evo-pane > details,.evo-main > [data-health-readings] > section');
    for(const card of cards){
      if(card.classList.contains('week-training'))continue;
      const native=card.matches('details');
      const heading=card.querySelector('h2,h3');
      const name=native?card.querySelector('summary')?.textContent:heading?.textContent;
      if(!name)continue;
      const key=ui.evolutionView+'-'+(card.id||heading?.id||card.className);
      const symbol=/cardio|esteira/i.test(name)?'activity':/muay/i.test(name)?'glove':/distribuição|divisão/i.test(name)?'pie':/média|macros/i.test(name)?'bars':
        /corrigir/i.test(name)?'edit':/recuperação/i.test(name)?'heartPulse':/calorias|comida|macro|kcal|nutri/i.test(name)?'utensils':/passos|diário|movimento/i.test(name)?'footprints':
        /pesagem|peso/i.test(name)?'scale':
        /objetivo/i.test(name)?'target':/força/i.test(name)?'dumbbell':
        /corpo|mapa/i.test(name)?'layers':/constância/i.test(name)?'calendar':'heartPulse';
      const fold=native?card:document.createElement('details');
      if(!native){
        const summary=document.createElement('summary');
        const label=document.createElement('strong');
        label.textContent=name.trim().replace('macronutrientes','macros').replace('Distribuição de macros','Divisão de macros');
        summary.append(label);
        card.before(fold);fold.append(summary,card);
        fold.open=evolutionPanels.has(key);
        heading.classList.add('evo-fold-heading');
        fold.addEventListener('toggle',()=>{
          if(fold.isConnected){if(fold.open)evolutionPanels.add(key);else evolutionPanels.delete(key);}
        });
      }
      fold.classList.add('evo-demand');
      const summary=fold.querySelector(':scope > summary');
      if(native&&!summary.querySelector('strong')){
        const label=document.createElement('strong');
        label.textContent=summary.textContent.trim();
        summary.textContent='';
        summary.append(label);
      }
      // Mede antes do toggle nativo e desloca apenas os cartões que mudaram de posição.
      summary.addEventListener('click',()=>{
        if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
        const positions=Array.from(fold.parentElement.children,el=>[el,el.getBoundingClientRect()]);
        requestAnimationFrame(()=>{
          if(!fold.isConnected)return;
          for(const [el,old] of positions){
            const rect=el.getBoundingClientRect(),dx=old.left-rect.left,dy=old.top-rect.top;
            if(dx||dy)el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:220,easing:'cubic-bezier(0.16, 1, 0.3, 1)'});
          }
        });
      });
      const uiSlug=/histórico de peso/i.test(name)?'historico-peso':/macros|macronutrientes/i.test(name)?'macros':/mapa muscular/i.test(name)?'mapa-muscular':/meu corpo/i.test(name)?'meu-corpo':/movimento diário/i.test(name)?'movimento-diario':/força por exercício/i.test(name)?'forca-exercicio':/calorias vs|objetivo \(kcal\)/i.test(name)?'calorias-metas':/equilíbrio muscular|regiões para acompanhar/i.test(name)?'equilibrio-muscular':/cardio e muay/i.test(name)?'cardio':/plano por objetivo/i.test(name)?'perfil-objetivos':/composição corporal|peso, desempenho e recuperação/i.test(name)?'health-connect':'';
      const leadHtml=uiSlug?uiPairIcon(uiSlug,28,'fi-badge pref-ico-img'):fiBadge(symbol,ui.evolutionView==='nutrition'?'amber':ui.evolutionView==='weight'?'green':'blue');
      summary.insertAdjacentHTML('afterbegin',leadHtml);
      if(!summary.querySelector('.evo-chevron'))summary.insertAdjacentHTML('beforeend',`<span class="evo-chevron" aria-hidden="true">${fi('expandSec','fi-sm')}</span>`);
    }
    const weightBtn=main.querySelector('#evo-weight-history .evo-body-register');
    if(weightBtn&&!main.querySelector('#evo-weight-editor')){
      weightBtn.insertAdjacentHTML('afterend',`<details id="evo-weight-editor" class="evo-inline-weight-editor"><summary hidden>Registrar ou corrigir pesagem</summary>${weightForm()}</details>`);
    }
  }
  function volumeChart(day){
    const weeks=PR?.weeklyVolume?.(state.sessions,state.exercises,day)||[];
    if(!weeks.some(w=>w.sessions))return '';
    const peak=Math.max(1,...weeks.map(w=>w.volume));
    const current=weeks.at(-1);
    const catalog=state.exercises.map(ex=>({...ex,muscle:ANATOMY?.describe(ex.id)?.primary||ex.muscle}));
    const [before,now]=PR.weeklyProgress(state.sessions,catalog,day);
    const metric=(period,key)=>period.count?fmt(period[key]):'—';
    const muscleRows=[...new Set([...now.muscles.keys(),...before.muscles.keys()])];
    const common=[...now.strength.keys()].filter(id=>before.strength.has(id));
    return `<figure class="volume-chart"><figcaption><b>Volume semanal</b><span>6 semanas</span></figcaption>
      <div class="volume-kpi-chips"><span class="sport-week">${fi('dumbbell','fi-sm')}<span>${now.count?now.count+(now.count===1?' treino':' treinos'):'Sem séries'}</span></span>
      <span class="sport-week is-pr" title="Recordes pessoais na semana">${fi('prRecorde','fi-sm')}<span>${now.records} PR</span></span>
      ${before.count&&now.count&&before.volume>0?'<span class="week-delta-pill'+(now.volume<before.volume?' is-down':'')+'">'+fi('variacaoDelta','fi-sm'+(now.volume<before.volume?' is-down':''))+'<span>'+(now.volume>=before.volume?'+':'')+fmt((now.volume/before.volume-1)*100)+'% vs. sem. ant.</span></span>':''}</div>
      <div class="volume-columns">${weeks.map(w=>{
        const value=w.sessions?fmt(w.volume):'—';
        return `<div aria-label="Semana de ${dateBR(w.start)} · ${w.sessions?value+' kg':'sem registros'}">
          <span class="volume-track">${!w.sessions?'<span aria-hidden="true">—</span>':w.volume===0?'<span>0</span>':''}<i style="height:${100*w.volume/peak}%"></i></span>
          <small>${dateBR(w.start).slice(0,5)}</small></div>`;
      }).join('')}</div>
      <details class="volume-details"><summary><span>${current.sessions?fmt(current.volume)+' kg nesta semana':'Sem treino de força nesta semana'}</span><span class="history-chevron fold-local" aria-hidden="true"></span></summary>
      <p>Mesmo trecho da semana · ${dateBR(before.start)} a ${dateBR(before.until)} → ${dateBR(now.start)} a ${dateBR(now.until)}</p>
      <p>Treinos · ${metric(before,'count')} → ${metric(now,'count')}<br>Volume (kg) · ${metric(before,'volume')} → ${metric(now,'volume')}<br>Recordes · ${metric(before,'records')} → ${metric(now,'records')}</p>
      <b>Séries por grupo muscular</b>
      ${muscleRows.map(name=>'<div>'+esc(name)+' · '+(before.muscles.get(name)??'—')+' → '+(now.muscles.get(name)??'—')+'</div>').join('')}
      <p><b>Melhor 1RM estimado</b></p>
      ${common.map(id=>'<div>'+esc(exerciseFor(id)?.name||id)+' · '+fmt(before.strength.get(id))+' → '+fmt(now.strength.get(id))+' '+esc(exerciseFor(id)?.unit||'kg')+'</div>').join('')||'Sem exercícios comparáveis.'}
      <p>— indica ausência de dados. Volume por carga registrada × repetições, sem aquecimentos. A última semana vai até hoje.</p>
      ${weeks.map(w=>'<p>'+dateBR(w.start)+' · '+(w.sessions?fmt(w.volume)+' kg':'Sem registros')+'</p>').join('')}</details></figure>`;
  }
  function renderConditioningCard(day){
    const mode=ui.evolutionCondMode==='muay'?'muay':'treadmill';
    const body=mode==='muay'?M.renderHomeProgress(state.muay.sessions,day,ui.evolutionPeriods.muayHome):EVO.renderTreadmill(state,day,ui.evolutionPeriods.cardio);
    return '<section id="evo-conditioning" class="evo-section evo-conditioning-card" aria-labelledby="evo-conditioning-title">'+
      '<h2 id="evo-conditioning-title">Cardio e Muay Thai</h2>'+
      '<div class="evo-cond-tabs" role="tablist" aria-label="Modalidade de condicionamento">'+
      '<button type="button" role="tab" data-action="evo-cond-mode" data-mode="treadmill" aria-selected="'+(mode==='treadmill')+'" class="'+(mode==='treadmill'?'is-selected':'')+'">'+emblem('esteira',24,'evo-cond-emblem')+'<span>Esteira</span></button>'+
      '<button type="button" role="tab" data-action="evo-cond-mode" data-mode="muay" aria-selected="'+(mode==='muay')+'" class="'+(mode==='muay'?'is-selected':'')+'">'+emblem('muayCasa',24,'evo-cond-emblem')+'<span>Muay Thai</span></button>'+
      '</div><div class="evo-cond-body">'+body+'</div></section>';
  }
  function evolutionIndicator(){return '';}
  function renderProgress(){
    const day=today();
    let content;
    if(ui.evolutionView==='nutrition'){
      content=EVO.renderNutritionUnified?EVO.renderNutritionUnified(state.nutrition,day,ui.evolutionPeriods.energy):EVO.renderNutrition(state.nutrition,day,ui.evolutionPeriods);
    }else if(ui.evolutionView==='training'){
      content='<section id="evo-panel-training" class="evo-pane" role="tabpanel" aria-labelledby="evo-tab-training">'+
        (window.ForjaHealthSessionUI?.get()?.renderWeekly?.(true)||'')+
        renderMuscleMap()+progressStrengthSummary()+renderConditioningCard(day)+
        renderBalanceProgress()+renderPerformanceTrends()+'</section>';
    }else{
      const hcReadings=renderHealthReadings();
      content=EVO.renderWeight(state,day,ui.evolutionWeightLimit,{
        weightOpen:ui.evolutionWeightOpen,weightListOpen:ui.evolutionWeightListOpen,bodyDays:ui.evolutionPeriods.body,
        bodyToolsHTML:progressStepsPanel()+(PLANNER?.plan?renderGoalPlannerSummary(PLANNER.plan(state,day)):'')+(hcReadings?`<details class="evo-demand"><summary>Composição corporal e sono</summary>${hcReadings}</details>`:''),
        bodyExplorerHTML:renderBodyExplorer(),
      });
    }
    return '<div class="evo-shell">'+
      EVO.renderHeader(state,day,ui.evolutionView)+
      '<div class="evo-main">'+content+'</div></div>';
  }
  function muscleMapOptions(){
    return {days:ui.evolutionVolumeDays,view:ui.evolutionMuscleView,selected:ui.evolutionMuscleSelected,
      listOpen:ui.evolutionMuscleListOpen,methodOpen:ui.evolutionMuscleMethodOpen,sideOpen:ui.evolutionMuscleSideOpen};
  }
  function renderMuscleMap(){
    // Preserve a readable overview if a new presentation asset is unavailable.
    return MUSCLE_MAP&&MUSCLE_BODY?MUSCLE_MAP.render(state,today(),muscleMapOptions()):
      EVO.renderGroupVolume(state,today(),ui.evolutionVolumeDays);
  }
  function refreshMuscleMap(focusSource=null){
    const card=document.querySelector('.muscle-map-card'),content=card?.querySelector('.muscle-map-content');
    if(!MUSCLE_MAP||!content)return;
    const focused=focusSource||document.activeElement;
    const restoreSelect=focused?.id==='muscle-map-select';
    const restoreMuscle=focused?.dataset?.action==='muscle-region'?focused.dataset.muscle:null;
    const restoreFigure=Boolean(restoreMuscle&&focused.closest('svg'));
    const restoreRow=Boolean(restoreMuscle&&focused.classList.contains('muscle-map-row'));
    const scroll=window.scrollY;
    // Native details.toggle is queued: read the actual open state before a
    // synchronous selection rebuild, so the replacement focus target is visible.
    ui.evolutionMuscleListOpen=Boolean(content.querySelector('.muscle-map-breakdown:not(.muscle-map-side-records)')?.open);
    ui.evolutionMuscleSideOpen=Boolean(content.querySelector('.muscle-map-side-records')?.open);
    ui.evolutionMuscleMethodOpen=Boolean(content.querySelector('.muscle-map-method')?.open);
    card.dataset.muscleDays=String(ui.evolutionVolumeDays);
    card.dataset.muscleView=ui.evolutionMuscleView;
    card.querySelectorAll('[data-action="evo-volume-days"]').forEach(control=>{
      const selected=Number(control.dataset.days)===ui.evolutionVolumeDays;
      control.setAttribute('aria-pressed',String(selected));control.classList.toggle('is-selected',selected);
    });
    card.querySelectorAll('[data-action="muscle-map-view"]').forEach(control=>{
      control.setAttribute('aria-pressed',String(control.dataset.view===ui.evolutionMuscleView));
    });
    // Controls stay mounted; only this read-only visualization changes.
    content.innerHTML=MUSCLE_MAP.content(state,today(),muscleMapOptions());
    if(restoreSelect)content.querySelector('#muscle-map-select')?.focus({preventScroll:true});
    else if(restoreMuscle){
      const choices=[...content.querySelectorAll('[data-action="muscle-region"]')];
      const target=choices.find(el=>el.dataset.muscle===restoreMuscle&&Boolean(el.closest('svg'))===restoreFigure&&
        el.classList.contains('muscle-map-row')===restoreRow);
      (target||content.querySelector('#muscle-map-select'))?.focus({preventScroll:true});
    }
    window.scrollTo(0,scroll);
  }
  function selectMuscleRegion(id,source=null,{reveal=false}={}){
    if(!MUSCLE_MAP||!MUSCLE_BODY)return;
    const regions=MUSCLE_MAP.model(state,today(),ui.evolutionVolumeDays).byId;
    const row=Object.hasOwn(regions,id)?regions[id]:null;
    if(id&&!row)return;
    ui.evolutionMuscleSelected=id||null;
    if(row&&!MUSCLE_BODY.visibleIds(ui.evolutionMuscleView).includes(id))
      ui.evolutionMuscleView=row.views.includes('front')?'front':'back';
    refreshMuscleMap(source);
    // On a narrow screen the shared detail panel sits below the body. A touch
    // selection should reveal that result, while keyboard exploration keeps
    // its position and focus on the selected muscle.
    if(row&&reveal&&window.matchMedia('(max-width: 699px)').matches){
      const detail=document.getElementById('muscle-map-detail');
      const reading=detail?.closest('.muscle-map-reading');
      const box=detail?.getBoundingClientRect();
      const nav=document.getElementById('nav')?.getBoundingClientRect();
      const bottom=nav&&nav.top>0?Math.min(window.innerHeight,nav.top):window.innerHeight;
      if(box&&reading&&(box.top<0||box.bottom>bottom))reading.scrollIntoView({
        block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'
      });
    }
  }
  function openProgress(view='weight',options={}){
    if(!['weight','training','nutrition'].includes(view))return;
    ui.tab='progress';ui.editor=null;ui.bodyOpen=false;ui.evolutionView=view;
    if(view!=='weight'){ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};}
    render();
    if(options.weightEditor){
      const hist=document.getElementById('evo-weight-history');
      if(hist)hist.open=true;
      const editor=document.getElementById('evo-weight-editor');
      if(editor)editor.open=true;
      (editor||hist)?.scrollIntoView({block:'start'});
      document.getElementById('new-weight')?.focus({preventScroll:true});
    }else if(options.section){
      const target=document.getElementById(options.section);
      if(target){const fold=target.closest('.evo-demand');if(fold)fold.open=true;const focus=target.classList.contains('evo-fold-heading')?fold.querySelector('summary'):target;focus.tabIndex=focus.matches('summary')?0:-1;focus.focus({preventScroll:true});focus.scrollIntoView({block:'start'});}
    }else if(options.focusTab){
      document.getElementById('evo-tab-'+view)?.focus({preventScroll:true});
    }else window.scrollTo(0,0);
  }
  function renderBodyExplorer(){
    const html=EVO.renderBodyExplorer(state,today(),{mode:ui.bodyExploreMode,view:ui.bodyExploreView,selected:ui.bodyExploreSelected,compSelected:ui.bodyExploreCompSelected,compareKind:ui.bodyExploreCompareKind,days:ui.evolutionPeriods.body,date:ui.bodyExploreDate,simOpen:ui.bodyExploreSimOpen,simulation:ui.bodyExploreSimulation});
    return html.replace(/data-body-disclosure="(history|partition|pair)"/g,(tag,key)=>tag+(ui.bodyExploreDisclosures[key]?' open':''));
  }
  function refreshBodyExplorer(selector){
    const panel=document.getElementById('body-explorer');
    if(!panel)return;
    const scroll=window.scrollY,active=document.activeElement;
    const focused=panel.contains(active)?active:null;
    panel.querySelectorAll('[data-body-disclosure]').forEach(d=>{ui.bodyExploreDisclosures[d.dataset.bodyDisclosure]=d.open;});
    const disclosure=focused?.closest('[data-body-disclosure]')?.dataset.bodyDisclosure;
    const action=focused?.dataset?.action,field=focused?.dataset?.field,mode=focused?.dataset?.mode,view=focused?.dataset?.view;
    panel.outerHTML=renderBodyExplorer();
    const next=document.getElementById('body-explorer');
    window.scrollTo(0,scroll);
    const target=selector?next.querySelector(selector):action?Array.from(next.querySelectorAll('[data-action]')).find(n=>n.dataset.action===action&&n.dataset.field===field&&n.dataset.mode===mode&&n.dataset.view===view):focused?.matches('summary')&&disclosure?Array.from(next.querySelectorAll('[data-body-disclosure]>summary')).find(n=>n.parentElement.dataset.bodyDisclosure===disclosure):null;
    target?.focus({preventScroll:true});
    if(selector==='#body-explore-date'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      next.querySelector('.body-anatomy-svg')?.animate([{opacity:.55},{opacity:1}],{duration:180,easing:'ease-out'});
  }
  function renderBodyMeasures(){
    const records=BODY.recent(state.bodyMeasurements||[]);
    const history=ui.bodyView==='history';
    const edit=BODY.findDay(records,ui.bodyEditDate||today());
    const formDay=ui.bodyEditDate||today();
    return '<div class="body-page">'+
      '<button type="button" class="button-inline body-back" data-action="body-back">← Voltar à evolução</button>'+
      headline('Acompanhamento corporal','Medidas corporais.','Circunferências em centímetros, registradas por data.')+
      '<div class="body-tabs" role="group" aria-label="Visualizar medidas">'+
        '<button class="'+(!history?'selected':'')+'" data-action="body-view" data-view="current" aria-pressed="'+(!history)+'">Medidas atuais</button>'+
        '<button class="'+(history?'selected':'')+'" data-action="body-view" data-view="history" aria-pressed="'+history+'">Histórico</button>'+
      '</div>'+
      (history?
        (records.length?'<div class="body-history-list">'+records.map((entry,i)=>{
          const older=records[i+1];return '<article class="card body-history-entry"><div class="row-between"><h2 class="section-title">'+
          dateBR(entry.date)+'</h2><button class="button-inline" data-action="body-edit" data-date="'+esc(entry.date)+'">Editar</button></div>'+
          '<div class="body-history-grid">'+BODY.FIELDS.filter(field=>entry.values[field.id]!==undefined).map(field=>{
            const delta=BODY.diff(entry,older,field.id);return '<div class="body-history-cell"><span>'+esc(field.label)+'</span><strong>'+
            esc(BODY.fmt(entry.values[field.id]))+'</strong>'+
            (delta!==null?'<small class="body-delta">'+(delta>0?'+':'')+delta.toLocaleString('pt-BR')+' cm</small>':'')+'</div>';
          }).join('')+'</div></article>';
        }).join('')+'</div>':'<div class="empty">Nenhuma aferição salva até o momento.</div>')+
        '<p class="small muted">As diferenças mostram apenas variação de circunferência, não uma estimativa de gordura ou massa muscular.</p>'
      :
       '<form class="card body-form" id="body-measures-form">'+
       '<div class="row-between"><h2 class="section-title">'+(ui.bodyEditDate?'Editar aferição':'Registrar aferição')+'</h2><span class="pill">cm</span></div>'+
       '<div class="field mt-12"><label for="body-date">Data da medição</label><input id="body-date" name="date" type="date" value="'+esc(formDay)+'" required /></div>'+
       '<div class="body-field-grid">'+BODY.FIELDS.map(field=>
         '<div class="field"><label for="measure-'+esc(field.id)+'">'+esc(field.label)+'</label>'+
         '<input id="measure-'+esc(field.id)+'" name="'+esc(field.id)+'" type="number" inputmode="decimal" min=".1" max="300" step=".1" placeholder="—" value="'+
         esc(edit?.values?.[field.id]??'')+'"/></div>').join('')+'</div>'+
       '<button type="submit" class="primary full mt-16">Salvar medidas</button>'+
       '<p class="tiny muted mt-12">Deixe vazias as regiões não medidas. O registro pode ser complementado depois, e fica guardado neste aparelho e no backup JSON.</p></form>')+
      renderBioSection()+'</div>';
  }
  const BIO_DRAFT_KEY='forja.bio-draft.v1';
  function readBioDraft(){
    try{
      const raw=localStorage.getItem(BIO_DRAFT_KEY);
      if(!raw)return null;
      const d=JSON.parse(raw);
      return d&&typeof d==='object'&&d.values&&typeof d.values==='object'?d:null;
    }catch(_){return null;}
  }
  function saveBioDraft(form){
    if(!form)return;
    try{
      const fd=new FormData(form);
      const values={};
      let hasAny=false;
      for(const f of BODY.BIO_FIELDS){
        const v=String(fd.get(f.id)??'').trim();
        values[f.id]=v;
        if(v)hasAny=true;
      }
      const date=String(fd.get('date')||'');
      if(!hasAny){localStorage.removeItem(BIO_DRAFT_KEY);return;}
      localStorage.setItem(BIO_DRAFT_KEY,JSON.stringify({date,values}));
    }catch(_){}
  }
  function clearBioDraft(){try{localStorage.removeItem(BIO_DRAFT_KEY);}catch(_){}}
  function renderBioSection(){
    const readings=BODY.recentBio(state.bioimpedance||[]);
    const draft=readBioDraft();
    const day=draft?.date||ui.bioEditDate||today();
    const editing=readings.find(row=>row.date===day)||null;
    const fields=BODY.BIO_FIELDS.map(f=>'<div class="field"><label for="bio-'+esc(f.id)+'">'+esc(f.label)+' ('+esc(f.unit)+')</label>'+
      '<input id="bio-'+esc(f.id)+'" name="'+esc(f.id)+'" type="number" inputmode="decimal" min="'+f.min+'" max="'+f.max+'" step="any" placeholder="Opcional" value="'+esc(draft?.values?.[f.id]??editing?.values?.[f.id]??'')+'"></div>').join('');
    return '<details class="card bio-panel" '+((ui.bioOpen||draft)?'open':'')+'><summary><span class="bio-sum-head">'+uiPairIcon('bioimpedancia',26)+'<span>Bioimpedância · Galaxy Watch ('+readings.length+')</span></span></summary>'+
      '<p class="small muted">Registro manual do Samsung Health. O relógio estima composição corporal; leituras isoladas podem variar com hidratação e horário. Nenhuma meta calórica será alterada automaticamente.</p>'+
      (draft?'<div class="row-between small mt-8 mb-8" data-bio-draft-banner><span class="muted">Rascunho salvo automaticamente neste aparelho.</span><button type="button" class="button-inline" data-action="bio-draft-clear">Limpar rascunho</button></div>':'')+
      '<form id="bio-form"><div class="field"><label for="bio-date">Data da leitura</label><input id="bio-date" name="date" type="date" max="'+today()+'" value="'+esc(day)+'" required></div>'+
      '<div class="bio-field-grid">'+fields+'</div><button class="primary full mt-16" type="submit">Salvar leitura do relógio</button></form>'+
      (readings.length?'<details class="bio-history mt-12"><summary>Ver leituras anteriores</summary>'+readings.slice(0,12).map(r=>
        '<div class="bio-history-row"><span>'+dateBR(r.date)+'</span><div class="btnrow">'+
        '<button type="button" class="button-inline" data-action="bio-edit" data-date="'+esc(r.date)+'">Editar</button>'+
        '<button type="button" class="button-inline" data-action="bio-delete" data-date="'+esc(r.date)+'">Excluir</button></div></div>').join('')+'</details>':'')+
      '<p class="small muted">Fonte: Galaxy Watch, entrada manual. Os resultados não são diagnósticos; compare tendências em condições de medição semelhantes.</p></details>';
  }
  function saveBio(form){
    const data=new FormData(form),date=String(data.get('date')||'');
    if(date>today())return notify('A data da leitura não pode ser futura.');
    const values=Object.fromEntries(BODY.BIO_FIELDS.map(f=>[f.id,data.get(f.id)]));
    const result=BODY.upsertBio(state.bioimpedance||[],date,values);
    if(result.error)return notify(result.error);
    const old=state.bioimpedance;
    state.bioimpedance=result.items;
    if(!save()){state.bioimpedance=old;return notify('Não foi possível salvar a leitura. Seus dados anteriores foram mantidos.');}
    clearBioDraft();
    ui.bioOpen=true;ui.bioEditDate=null;render();notify('Leitura do relógio salva neste aparelho.');
  }
  function saveBodyMeasures(form){
    const fd=new FormData(form),date=String(fd.get('date')||'');
    const values={};
    for(const field of BODY.FIELDS){
      const value=String(fd.get(field.id)||'').trim();
      if(value)values[field.id]=value;
    }
    const result=BODY.upsert(state.bodyMeasurements||[],date,values);
    if(result.error)return notify(result.error);
    const before=state.bodyMeasurements;
    state.bodyMeasurements=result.items;
    if(!save()){
      state.bodyMeasurements=before;
      return notify('Não foi possível salvar as medidas. Seus registros anteriores continuam preservados.');
    }
    ui.bodyEditDate=null;render();notify('Medidas de '+dateBR(date)+' salvas.');
  }


  // Reuse the history totals. Only export the selected session's public metrics.
  function shareModel(){
    if(!ui.share)return null;
    const {sessionId:id,muay}=ui.share;
    const session=(muay?state.muay.sessions:state.sessions).find(x=>x.id===id);
    if(!session)return null;
    const model=muay?{day:session.day,loadChoices:[]}:SHARE.build(state,id);
    if(!model)return null;
    const sensor=window.ForjaHealthSessionUI?.get()?.sessionSummary?.((muay?'muay:':'workout:')+id,session.day);
    const metrics=[];
    function add(key,label,n,unit,icon,detail=''){
      if(!Number.isFinite(n)||n<=0)return;
      const singular={rounds:'round',exercícios:'exercício',séries:'série',golpes:'golpe'};
      metrics.push({key,label,value:fmt(n),unit:n===1?singular[unit]||unit:unit,icon,detail});
    }
    const badges=[];
    let title;
    if(muay){
      title='Muay Thai';
      const items=session.activities||[];
      add('duration','Duração',Math.round(session.duration??sensor?.minutes),'min','clock');
      const rounds=items.reduce((sum,a)=>sum+(a.category==='sparring'?Number(a.sets)||1:
        a.unit==='rounds'?Number(a.quantity||0)*Number(a.sets||1):0),0);
      add('rounds','Rounds registrados',rounds,'rounds','clock');
      add('items','Exercícios',items.length,'exercícios','list');
      // Timed combinations and sparring have no reliable strike count.
      const strikes=items.filter(a=>a.unit==='reps'&&['chute','soco','joelho','cotovelo'].includes(a.movement))
        .reduce((sum,a)=>sum+Number(a.quantity||0)*Number(a.sets||1)*(a.side==='each'?2:1),0);
      add('strikes','Golpes contados',strikes,'golpes','strike');
      for(const a of items){
        for(const key of [M.activityStrikeKey(a),...(Array.isArray(a.combo)?a.combo:[])]){
          const img=M.STRIKE_MEDIA[key]?.img;
          if(img&&!badges.some(x=>x.img===img))badges.push({img,label:key.charAt(0).toUpperCase()+key.slice(1).replace(/_[de]$/,'')});
        }
      }
    }else{
      const cardio=CARDIO.isStandalone(session)||(!session.entries.length&&model.cardioTotal>0);
      title=cardio?'Cardio':FREE.isFree(session)?'Treino livre':planFor(session.planId).title;
      const records=cardio?null:PR?.detectSessionPRs(state.sessions,id,state.exercises);
      const work=session.entries.filter(en=>entryHasConfirmedWork(en,session));
      const sets=work.reduce((n,en)=>n+(hasSideSeries(en)?window.ForjaUnilateralEntry.counts(en,'saved').logicalWorkSlots:E.workSets(en).length),0);
      add('volume','Volume total',records?.totalVolume,'kg','carga');
      const elapsed=session.blockTiming?.elapsed;
      add('duration','Duração',Math.round(sensor?.minutes??(cardio?model.cardioTotal:elapsed>0?Math.max(1,elapsed/60):0)),'min','clock');
      add('sets','Séries efetivas',sets,'séries','series');
      add('prs','Recordes pessoais',records?.prs?.length,'PR','prRecorde');
      add('items','Exercícios',work.length,'exercícios','dumbbell');
      if(!cardio&&model.cardioTotal>0)add('cardio','Cardio',model.cardioTotal,'min de cardio','activity');
      if(model.hasMuscles)for(const row of model.mainRegions.slice(0,3))badges.push({label:row.label});
    }
    add('energy','Gasto calórico',Math.round(sensor?.kcal),'kcal','flame');
    if(model.largest)add('load','Maior carga',model.largest.load,model.largest.unit,'carga',model.largest.name);
    if(!metrics.length)metrics.push({key:'done',label:'Treino concluído',value:dateBR(session.day),unit:''});
    return {...model,muay,title,badges,metrics,icon:key=>key==='series'?seriesCountIcon():key==='list'?M.muayIcon(key):fi(key)};
  }
  function openShare(id,muay=false) {
    if(!STICKER || !SHARE) return notify('A geração de figurinhas não está disponível nesta versão.');
    ui.share={sessionId:id,muay};
    const model=shareModel();
    if(!model)return notify('Não foi possível localizar a sessão salva.');
    Object.assign(ui.share,{format:'sticker',hero:'auto',density:'compact',metric:model.metrics[0].key,tone:'light'});
    ui.shareBlob=null;ui.tab='share';render();window.scrollTo(0,0);
  }
  function renderShare() {
    const m=shareModel();
    if(!m)return '<section class="card"><h1>Conquista indisponível</h1><button type="button" class="secondary" data-action="share-back">Voltar ao Histórico</button></section>';
    const s=ui.share;
    const formats=shareChoices('format','Formato',[['sticker','Sticker'],['story','Story']]);
    function shareChoices(field,label,rows){
      return '<div class="forja-share-choice" role="group" aria-label="'+label+'">'+rows.map(([key,text])=>
        '<button type="button" data-action="share-'+field+'" data-value="'+key+'" aria-pressed="'+(s[field]===key)+'">'+text+'</button>').join('')+'</div>';
    }

      const story=s.format==='story';
      const heroNames={m:'Masculino',f:'Feminino',both:'Dupla',none:'Sem mascote'};
      const profileHero=STICKER.resolveHero(m.muay,'auto',effectiveHeroMode());
      const heroes=[['auto','Perfil · '+heroNames[profileHero]],['m','Masculino'],
        ['f','Feminino'],['both','Dupla'],['none','Sem mascote']];
      const metric=m.metrics.find(x=>x.key===s.metric)||m.metrics[0];
      return '<section class="share-screen share-modern">'+
        '<button type="button" class="button-inline share-back" data-action="share-back">← Histórico</button>'+
        '<h1>Compartilhar treino</h1>'+formats+
        '<div class="share-preview '+(story?'is-story':'ink-'+s.tone)+'"><canvas id="share-canvas" width="1080" height="'+(story?1920:880)+'" role="img" aria-label="'+esc(m.title+' · '+metric.label+' '+metric.value+' '+metric.unit)+'"></canvas></div>'+
        '<p class="share-render-status small" id="share-render-status" role="status"></p>'+
        shareChoices('tone','Cor do texto',[['light','Texto claro'],['dark','Texto escuro']])+
        shareChoices('density','Detalhes',[['compact','Compacto'],['full','Completo']])+
        '<div class="field"><label for="share-mode">Destaque</label><select id="share-mode" data-share-field="metric">'+
        m.metrics.map(x=>'<option value="'+x.key+'" '+(metric===x?'selected':'')+'>'+esc(x.label+(x.detail?' · '+x.detail:''))+'</option>').join('')+
        '</select></div>'+
        (story?'<div class="field"><label for="share-hero">Mascote deste Story</label><select id="share-hero" data-share-field="hero">'+
          heroes.map(([key,label])=>'<option value="'+key+'" '+(key===s.hero?'selected':'')+'>'+label+'</option>').join('')+
          '</select></div>':'')+shareActions()+'</section>';
  }
  function shareActions(){
    return '<div class="share-actions"><button type="button" class="primary" data-action="share-download" disabled>Salvar PNG</button>'+
      '<button type="button" class="secondary" data-action="share-copy" disabled>Copiar imagem</button>'+
      '<button type="button" class="secondary" data-action="share-native" disabled>Compartilhar arquivo</button></div>'+
      '<p class="small muted share-howto">'+(ui.share.format==='story'?'Use a imagem inteira no Story.':'No Instagram, adicione o PNG sobre a foto como figurinha.')+'</p>';
  }
  async function mountSharePreview() {
    const token=++shareRenderVersion,canvas=document.getElementById('share-canvas'),m=shareModel();
    ui.shareBlob=null;
    if(!canvas||!m||!STICKER)return;
    const buttons=Array.from(document.querySelectorAll('[data-action="share-download"],[data-action="share-copy"],[data-action="share-native"]'));
    buttons.forEach(btn=>btn.disabled=true);
    const status=document.getElementById('share-render-status');
    if(status)status.textContent='Preparando PNG…';
    try {
      const output=document.createElement('canvas');
      await STICKER.render(output,m,{...ui.share,profileHero:effectiveHeroMode()});
      if(token!==shareRenderVersion||ui.tab!=='share')return;
      canvas.width=output.width;canvas.height=output.height;
      canvas.getContext('2d').drawImage(output,0,0);
      const png=await STICKER.blob(canvas);
      if(token!==shareRenderVersion||document.getElementById('share-canvas')!==canvas||ui.tab!=='share')return;
      ui.shareBlob=png;
      buttons.forEach(btn=>btn.disabled=false);
      if(status)status.textContent=ui.share.format==='story'?'Story pronto · 1080 × 1920':'Figurinha pronta: PNG transparente';
    }catch(err){
      console.warn('Não foi possível preparar a figurinha',err);
      if(token!==shareRenderVersion)return;
      if(status)status.textContent='Não foi possível gerar o PNG. Altere o estilo e tente novamente.';
    }
  }
  function blobToBase64(blob){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(String(reader.result||'').split(',')[1]||'');
      reader.onerror=()=>reject(new Error('Falha ao ler PNG'));
      reader.readAsDataURL(blob);
    });
  }
  function isNativeAndroid(){
    return window.Capacitor?.getPlatform?.()==='android'||window.Capacitor?.isNativePlatform?.()===true;
  }
  function shareBridge(){
    if(window.ForjaShareBridge)return window.ForjaShareBridge;
    const plugin=window.Capacitor?.Plugins?.ForjaShare;
    if(!isNativeAndroid()||!plugin)return null;
    return {
      savePng:(data,name)=>plugin.savePng({data,name}),
      sharePng:(data,name)=>plugin.sharePng({data,name})
    };
  }
  async function downloadSharePNG() {
    const model=shareModel(),blob=ui.shareBlob;
    if(!model||!blob)return notify('A figurinha ainda não está pronta.');
    const name=STICKER.filename(model);
    const bridge=shareBridge();
    if(bridge?.savePng){
      try{
        const b64=await blobToBase64(blob);
        const res=await bridge.savePng(b64,name);
        if(res?.ok===true)return notify('PNG salvo na galeria (Pictures/FORJA).');
        return notify(res?.error||'Não foi possível salvar o PNG na galeria.');
      }catch(err){
        console.warn('Falha ao salvar PNG nativo',err);
        return notify('Não foi possível salvar o PNG na galeria.');
      }
    }
    if(isNativeAndroid())return notify('Galeria indisponível nesta versão. Tente compartilhar a imagem.');
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    notify('Download do PNG iniciado.');
  }
  function copySharePNG() {
    if(!ui.shareBlob)return notify('A figurinha ainda não está pronta.');
    if(!navigator.clipboard?.write||typeof window.ClipboardItem!=='function')
      return notify('Copiar imagem não está disponível neste navegador. Use Salvar PNG.');
    navigator.clipboard.write([new window.ClipboardItem({'image/png':ui.shareBlob})])
      .then(()=>notify('Imagem copiada. Cole no editor do Instagram se ele permitir.'))
      .catch(()=>notify('O navegador não permitiu copiar a imagem. Use Salvar PNG.'));
  }
  async function nativeSharePNG() {
    const model=shareModel(),blob=ui.shareBlob;
    if(!model||!blob)return notify('A figurinha ainda não está pronta.');
    const name=STICKER.filename(model);
    const bridge=shareBridge();
    if(bridge?.sharePng){
      try{
        const b64=await blobToBase64(blob);
        const res=await bridge.sharePng(b64,name);
        if(res?.ok===true)return;
        return notify(res?.error||'Não foi possível compartilhar o arquivo.');
      }catch(err){
        console.warn('Falha ao compartilhar PNG nativo',err);
        return notify('Não foi possível compartilhar o arquivo.');
      }
    }
    if(typeof File!=='function'||!navigator.canShare||!navigator.share)
      return notify('Compartilhamento de arquivos indisponível. Use Salvar PNG.');
    const file=new File([blob],name,{type:'image/png'});
    if(!navigator.canShare({files:[file]}))
      return notify('Seu aparelho não aceita compartilhar esse arquivo. Use Salvar PNG.');
    navigator.share({files:[file]}).catch(err=>{
      if(err?.name!=='AbortError')notify('Não foi possível compartilhar o arquivo. Use Salvar PNG.');
    });
  }

  function historyRecord(pr){
    const delta=pr.previous>0?Math.round((pr.value/pr.previous-1)*100):0;
    const kind=pr.kind==='load'?'Carga':pr.kind==='1rm'?'1RM estimado':'Volume';
    return '<div class="lifting-record">'+fi('prRecorde')+'<span><small>Recorde pessoal · '+kind+'</small><strong>'+esc(pr.exerciseName)+'</strong>'+
      fmt(pr.previous)+' → '+fmt(pr.value)+' '+esc(pr.unit)+'</span>'+(delta>0?'<b>+'+delta+'%</b>':'')+'</div>';
  }
  function historySets(en,ex){
    let index=0;
    const mixed=en.sets.some(SETS.paired);
    function rows(set,label,drop=false){
      return SETS.parts(set).map((part,k)=>'<tr'+(drop?' class="lift-drop"':'')+'><th scope="row">'+label+
        (SETS.paired(set)?(k?' D':' E'):mixed&&!drop?' · Bilateral':'')+'</th><td>'+esc(loadLabel(part.load,ex))+'</td><td>'+
        esc(part.reps)+(SETS.isTimed(ex)||ex.repPerSide?' '+resultUnit(ex):'')+'</td><td>'+esc(part.rir??'—')+'</td></tr>').join('');
    }
    return '<table class="lift-sets"><thead><tr><th>Série</th><th>'+fi('carga')+' Carga</th><th>'+fi(SETS.isTimed(ex)?'clock':'repeat')+(SETS.isTimed(ex)?' Tempo':' Reps')+'</th><th>'+fi('rirGauge')+' RIR</th></tr></thead><tbody>'+
      en.sets.map(set=>{
        const label=set.warmup?'Aquecimento':'S'+(++index);
        const badge='<span class="lift-badge" aria-label="'+label+'">'+seriesBadge(index-1,set.warmup)+'</span>';
        return rows(set,badge)+(set.drops||[]).map((d,i)=>rows(d,'↳ Drop '+(i+1),true)).join('');
      }).join('')+'</tbody></table>';
  }
  function historyThumb(id){
    const src=EX_VISUALS?.framesFor?.(id)?.[0]?.src;
    const image=src?'<img loading="lazy" decoding="async" alt="" src="'+esc(src)+'">':fi('dumbbell');
    return '<span class="lift-thumb">'+image+'</span>';
  }
  function historyExercise(en,session){
    const ex=exerciseFor(en.id);
    if(hasSideSeries(en))return renderSavedSideEntry(en,ex,session);
    const item=ex||en,top=E.topSet(en),count=E.workSets(en).length;
    const pair=Array.isArray(session.bisets)?session.bisets.findIndex(p=>Array.isArray(p)&&p.length===2&&p.includes(en.id)):-1;
    const tag=pair<0?'':'Biset '+String.fromCharCode(65+pair)+(session.bisets[pair].indexOf(en.id)+1)+' · ';
    const result=top?fi('carga')+esc(loadLabel(top.load,item))+' '+fi(SETS.isTimed(item)?'clock':'repeat')+esc(top.reps)+
      (SETS.isTimed(item)||item.repPerSide?' '+resultUnit(item):''):'—';
    return '<li><details class="history-details lift-exercise"><summary>'+historyThumb(en.id)+
      '<span class="lift-name"><strong>'+esc(tag+(ex?.name||en.id))+'</strong>'+(en.note?fi('pinNota'):'')+
      '<small>'+historyMetric(seriesCountIcon(),count,'Séries efetivas')+(SETS.flexible.has(item.id)&&!en.sets.some(SETS.paired)?' · Bilateral':'')+(en.pain>0?fi('joelhoAlerta')+' '+esc(en.pain)+'/5+':'')+'</small></span>'+
      '<span class="lift-result">'+result+'</span><i class="lift-arrow" aria-hidden="true"></i></summary>'+
      savedNote(en)+(en.pain!=null?'<small>Joelho: '+esc(en.pain)+'/5+</small>':'')+historySets(en,item)+'</details></li>';
  }

  function renderHistory() {
    const sessions=latestSessions(), muaySessions=M.sortedSessions(state.muay.sessions);
    const recentMuay=FREE.linkedMuay(state.muay.sessions,today());
    const celebrationSession=ui.lastSavedCelebration?sessions.find(s=>s.id===ui.lastSavedCelebration):null;
    const celebrationHtml=celebrationSession&&PR?PR.renderCelebrationCard(PR.detectSessionPRs(state.sessions,celebrationSession.id,state.exercises),planFor(celebrationSession.planId).title,esc,heroBadge):'';
    const freeForMuay=recentMuay&&state.sessions.some(session=>session.afterMuayId===recentMuay.id);
    const overview=ui.historyFilter==='all',day=ui.calendarDay;
    const latestLift=sessions.find(s=>!CARDIO.isStandalone(s))||sessions[0];
    const shown=day?sessions.filter(s=>s.day===day):overview?(latestLift?[latestLift]:[]):sessions.slice(0,ui.historyStrengthLimit);
    const shownMuay=day?muaySessions.filter(s=>s.day===day):muaySessions.slice(0,overview?1:ui.historyMuayLimit);
    const showStrength=ui.historyFilter!=='muay',showMuay=ui.historyFilter!=='strength';
    const combinedLabel=sessions.some(CARDIO.isStandalone)?'Musculação e cardio':'Musculação';
    const more=(kind,total,count)=>day||count>=total?'':`<button type="button" class="secondary full history-more" data-action="history-more" data-kind="${kind}" aria-label="Ver mais ${kind==='muay'?'Muay Thai':combinedLabel}">${overview?'Ver mais':'Ver mais '+Math.min(5,total-count)} <span aria-hidden="true">›</span></button>`;
    const filters=[['all','Todos',sessions.length+muaySessions.length],['strength',combinedLabel,sessions.length],['muay','Muay Thai',muaySessions.length]];
    const calendar=CAL.render({strengthSessions:showStrength?sessions:[],muaySessions:showMuay?muaySessions:[],month:ui.calendarMonth,selectedDay:day,today:today(),scope:ui.historyFilter});
    const activeDaysWeek=SHARE?.weekDays?.({sessions:showStrength?sessions:[],muay:{sessions:showMuay?muaySessions:[]}},today())??'—';
    const weeklyVolumeHtml=overview&&!day?volumeChart(today()):'';
    return `<div class="history-heading"><h1 class="page-title">Histórico de treinos</h1><span class="history-weekly-strip">${esc(String(activeDaysWeek))} ${activeDaysWeek===1?'dia':'dias'} na semana</span></div>
      ${overview&&!day?celebrationHtml:''}
      ${showMuay&&!day&&recentMuay&&!freeForMuay?'<div class="free-after-muay"><button type="button" class="button-inline" data-action="free-start" data-origin="muay">+ Registrar treino livre após Muay</button></div>':''}
      <div class="history-filters" data-scope="${ui.historyFilter}" role="group" aria-label="Filtrar sessões por modalidade">
        ${filters.map(([kind,label,count])=>`<button type="button" class="history-filter ${ui.historyFilter===kind?'selected':''}" data-action="history-filter" data-kind="${kind}" aria-pressed="${ui.historyFilter===kind}">${fi(kind==='all'?'calendar':kind==='strength'?'dumbbell':'glove','fi-sm')}<b>${label}</b><span>${count}</span></button>`).join('')}
      </div>
      <details class="history-calendar-fold" ${ui.historyCalendarOpen?'open':''}>
        <summary><span>Calendário de treinos</span><span class="history-chevron fold-local" aria-hidden="true"></span></summary>
        <div class="history-calendar-content">${calendar}</div>
      </details>
      ${day?`<div class="calendar-selection"><strong tabindex="-1" id="calendar-selected-heading" aria-label="${esc(CAL.fullDate(day))}">${esc(CAL.shortDate(day))}</strong><button type="button" class="button-inline" data-action="calendar-clear">Limpar ×</button></div>${(showStrength&&shown.length)||(showMuay&&shownMuay.length)?'':'<p role="status" class="small muted">Nenhum treino nesta data.</p>'}`:''}
      ${showStrength&&(!day||shown.length)?`<section class="history-results" data-kind="strength" aria-label="Sessões de ${esc(combinedLabel.toLowerCase())}"><div class="section-row"><h2 class="section-title">${esc(combinedLabel)}</h2>${overview||day?'':`<small>${shown.length} de ${sessions.length}</small>`}</div>
      ${shown.length?shown.map(session=>{
        const cardio=CARDIO.summarize(session.cardio);
        const needsDay=session.entries.some(en=>exerciseFor(en.id)?.knee&&entryHasConfirmedWork(en,session))&&session.kneeNextDay==null;
        const canAssess=Date.now()-new Date(session.timestamp).getTime()>=86400000;
        const kneePrompt=needsDay&&canAssess;
        const cardioOnly=CARDIO.isStandalone(session);
        const records=cardioOnly?null:PR?.detectSessionPRs(state.sessions,session.id,state.exercises);
        const repeatButton=!cardioOnly&&session.entries.length?'<button type="button" class="secondary small-button" data-action="history-repeat" aria-haspopup="dialog" data-id="'+esc(session.id)+'" aria-label="Repetir treino">'+fi('replay')+'Repetir</button>':'';
        return `<div class="history-record-wrap"><details class="history-entry history-card" data-history-id="${esc(session.id)}" ${kneePrompt?'open':''}>
          ${workoutHistorySummary(session,cardio,cardioOnly,kneePrompt,records)}
          <div class="history-content">
            ${(records?.prs||[]).map(historyRecord).join('')}
            ${session.entries.length?'<h3 class="lift-section">Exercícios · '+session.entries.length+'</h3><ul class="lift-list">'+session.entries.map(en=>historyExercise(en,session)).join('')+'</ul>':''}
            ${window.ForjaHealthSessionUI?.get()?.historyMetrics?.('workout:'+session.id,session.day)||''}${cardio.entries.length?`<section class="cardio-history" aria-label="Cardio deste treino"><h3>Cardio · ${fmt(cardio.totalMinutes)} min</h3><ul>${cardio.entries.map(item=>`<li><span class="cardio-hist-type">${cardioEmblemKey(item.type)?emblem(cardioEmblemKey(item.type),24,'cardio-hist-emblem'):emblem('inicioCardio',24,'cardio-hist-emblem')}<span>${esc(CARDIO.label(item.type))}</span></span><strong>${fmt(item.minutes)} min${CARDIO.paceLabel(item)?'<small class="cardio-pace-history">'+esc(CARDIO.paceLabel(item))+'</small>':''}</strong></li>`).join('')}</ul></section>`:''}
            ${session.skipped?.length?`<details class="history-skipped"><summary>Pulados nesta sessão · ${session.skipped.length}</summary><ul>${session.skipped.map(item=>
              `<li>${esc(exerciseFor(item.id)?.name||item.id)}<span>${item.reason==='sem-registro'?'Sem registro':esc(F.reasons[item.reason]||'Motivo não informado')}</span></li>`).join('')}</ul></details>`:''}
            ${session.postWorkout?`<p class="small muted">${[['fatigueScore','Fadiga das pernas'],['kneePain','Joelho após treino'],['intensity','Esforço']].filter(([key])=>session.postWorkout[key]!=null).map(([key,label])=>label+' '+esc(session.postWorkout[key])+'/10').join(' · ')}</p>`:''}
            ${session.notes?`<p class="small muted">Observações: ${esc(session.notes)}</p>`:''}
            ${needsDay?(canAssess?`<div class="callout warn"><strong class="fi-label">${fi('joelhoAlerta','fi-sm')}<span>Como ficou o joelho no dia seguinte?</span></strong>
              <div class="field-row mt-8"><div class="field"><label for="after-${esc(session.id)}">Dor após 24 h</label>
                <select id="after-${esc(session.id)}" data-after-day="${esc(session.id)}">${painOptions('')}</select></div>
                <div style="display:flex;align-items:end"><button class="secondary full" data-action="save-knee" data-id="${esc(session.id)}">Salvar</button></div></div></div>`:
              `<p class="small muted mt-12">Amanhã, informe como ficou o joelho antes de progredir cargas de pernas.</p>`):
              session.kneeNextDay!=null?`<p class="lift-knee">${fi('joelhoAlerta')}Joelho no dia seguinte <b>${session.kneeNextDay}/5+</b></p>`:''}
          </div></details>
          <div class="history-share-quick" role="group" aria-label="Ações deste treino">
            ${repeatButton}
            <button type="button" class="button-inline history-share-action" data-action="share-open" data-id="${esc(session.id)}" aria-label="Compartilhar conquista desta sessão">${fi('shareNodes')}Compartilhar</button>
            <details class="lift-options"><summary aria-label="Mais ações deste treino">•••</summary>
              <div class="history-record-actions">
              ${session.entries.some(hasSideSeries)?'<p class="small muted">Edição por lado ainda indisponível nesta candidata. Registro preservado.</p>':`<button type="button" class="secondary small-button" data-action="history-edit" data-id="${esc(session.id)}">Editar registro</button>`}
                <button type="button" class="ghost small-button history-delete-action" data-action="history-delete" data-id="${esc(session.id)}">Excluir</button>
              </div>
            </details>
          </div></div>`;
      }).join(''):`<div class="forja-empty-hero card">${heroBadge('pr','forja-empty-mascot',52)}<div><strong>Primeiro treino à vista</strong><p class="small muted mb-0">Registre uma sessão para acompanhar carga e recordes pessoais.</p></div><button type="button" class="secondary small-button" data-action="navigate" data-to="plans">Ir para treinos</button></div>`}
      ${more('strength',sessions.length,shown.length)}</section>`:''}
      ${showMuay&&(!day||shownMuay.length)?`<section class="history-results" data-kind="muay" aria-label="Sessões de Muay Thai">${M.historySection(day?shownMuay:state.muay.sessions,shownMuay.length,null,effectiveHeroMode(),!overview&&!day)}
      ${more('muay',muaySessions.length,shownMuay.length)}</section>`:''}
      ${weeklyVolumeHtml}`;
  }
  function renderEditor() {
    const edit=ui.editor;
    const ex=edit.id?exerciseFor(edit.id):{
      id:'',name:'',group:edit.group,sets:3,low:8,high:12,step:2.5,unit:'kg',mode:'double',active:true,knee:false,
    };
    const bodyweight=SETS.allowsZero(ex);
    const timed=SETS.isTimed(ex);
    const elastic=ex.id.endsWith('-elastico');
    return `${headline('Personalização',edit.id?'Editar exercício':'Novo exercício','Adapte seu plano à sua academia, sem apagar os registros anteriores.')}
      <form class="card" id="exercise-form"><div class="field"><label for="ex-name">Nome do exercício</label><input id="ex-name" name="name" type="text" maxlength="100" required value="${esc(ex.name)}" /></div>
      <div class="field-row three mt-12"><div class="field"><label for="ex-sets">Séries</label><input id="ex-sets" name="sets" type="number" min="1" max="12" step="1" required value="${ex.sets}" /></div>
      <div class="field"><label for="ex-low">${timed?'Segundos mín.':'Reps mín.'}</label><input id="ex-low" name="low" type="number" min="${timed?5:1}" max="${timed?300:50}" step="1" required value="${ex.low}" /></div>
      <div class="field"><label for="ex-high">${timed?'Segundos máx.':'Reps máx.'}</label><input id="ex-high" name="high" type="number" min="${timed?5:1}" max="${timed?300:50}" step="1" required value="${ex.high}" /></div></div>
      ${bodyweight?`<p class="small muted mt-12">${timed?'Prancha isométrica: ajuste as séries e os segundos. Durante o treino, 0 kg significa sem carga adicional.':elastic?'Resistência elástica: 0 kg = tensão não quantificada do elástico. Registre repetições reais.':'Peso do corpo · ajuste as séries e repetições. Durante o treino, 0 kg significa sem carga adicional.'}</p>
      <input type="hidden" name="step" value="${ex.step}" /><input type="hidden" name="unit" value="kg" /><input type="hidden" name="mode" value="${timed?'isometric':'bodyweight'}" />`:`<div class="field-row mt-12"><div class="field"><label for="ex-step">Incremento de carga</label><input id="ex-step" name="step" type="number" min="0.5" max="50" step="0.5" required value="${ex.step}" /></div>
      <div class="field"><label for="ex-unit">Unidade da carga</label><select id="ex-unit" name="unit"><option value="kg" ${ex.unit==='kg'?'selected':''}>kg (total/máquina)</option><option value="kg/halter" ${ex.unit==='kg/halter'?'selected':''}>kg por halter</option></select></div></div>
      <div class="field mt-12"><label for="ex-mode">Método de progressão</label><select id="ex-mode" name="mode"><option value="double" ${ex.mode==='double'?'selected':''}>Séries com carga estável</option><option value="pyramid" ${ex.mode==='pyramid'?'selected':''}>Pirâmide crescente</option></select></div>`}
      <label class="setting-item mt-12"><span class="pref-row-ico-title">${uiPairIcon('alerta-saude',24)}<span>Exercício que exige acompanhamento do joelho</span></span><input class="switch" type="checkbox" name="knee" ${ex.knee?'checked':''}/></label>
      <label class="setting-item mt-12"><span>Ativo no treino</span><input class="switch" type="checkbox" name="active" ${ex.active?'checked':''}/></label>
      <p class="small muted">${timed?'Acompanhe a sustentação em segundos e a postura.':bodyweight?'Acompanhe a progressão pelas repetições e pela técnica.':'Sugestões de carga só aparecem após duas sessões consistentes.'} Séries de aquecimento são excluídas da análise.</p>
      <div class="btnrow mt-16"><button class="primary" type="submit" style="flex:2">Salvar exercício</button><button class="ghost" type="button" data-action="exit-editor" style="flex:1">Voltar</button></div></form>`;
  }
  function renderHealthSummary(){
    const months=HEALTH.averages(state.healthMonthly||[]);
    const rows=months.map(m=>'<div class="health-month-row"><strong>'+esc(m.month)+'</strong>'+
      '<span>'+fmt(m.steps)+' passos · '+fmt(m.activityMinutes)+' min · '+fmt(m.activityKcal)+' kcal de atividade</span>'+
      '<small>'+fmt(m.stepsPerCalendarDay)+' passos/dia no período · '+(m.complete?'mês completo':'mês parcial')+'</small></div>').join('');
    const latest=(state.healthWeightReports||[]).slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
    return (months.length?'<p class="small muted">Totais observados; nunca divididos em dias individuais no histórico de atividade.</p>'+rows:
      '<p class="small muted">Nenhum resumo do Samsung Health importado.</p>')+
      (latest?'<p class="small mt-12">Peso informado em '+dateBR(latest.date)+': '+fmt(latest.weightKg)+' kg · IMC relatado '+fmt(latest.reportedBmi)+'.</p>':'')+
      '<p class="small muted">Não usamos calorias de atividade como gasto total; um mês parcial não comprova redução de atividade. Registros são locais.</p>';
  }
  async function importHealthFile(file){
    if(!file)return;
    try{
      if(file.size>1024*1024)throw new Error('Arquivo muito grande (limite de 1 MB).');
      const data=JSON.parse(await file.text());
      const result=HEALTH.apply(state,data,today());
      if(result.error)throw new Error(result.error);
      const c=result.changes;
      const summary=c.monthly+' mês(es), '+c.daily+' dia(s) de passos, '+c.weightReports+
        ' relatório(s) corporais e '+c.weights+' pesagem(ns) nova(s).';
      if(!confirm('Importar estes dados do Samsung Health? '+summary+
        ' Registros existentes têm prioridade. Resumos mensais não serão transformados em dados diários.'))return;
      const previous=state;
      state=result.next;
      if(!validState(state)||!save()){state=previous;throw new Error('Falha de armazenamento. Histórico anterior preservado.');}
      ui.tab='settings';render();openSettingsSection('[data-settings-fold="health"]');
      notify('Histórico Samsung Health importado. '+summary);
    }catch(err){notify('Importação não concluída: '+err.message);}
    finally{const input=document.getElementById('import-health-file');if(input)input.value='';}
  }
  function renderGoalSummaryCard(){
    const latest=PLANNER.latestWeight(state,today());
    const start=Number(state.settings.startWeight);
    const target=Number(state.settings.targetWeight);
    const current=latest?Number(latest.weight):null;
    const modeLabel=PLANNER.MODES[state.settings.goalMode||'weight']||'Objetivo';
    let pct=0;
    if(Number.isFinite(start)&&Number.isFinite(target)&&current!==null&&start!==target){
      pct=Math.max(0,Math.min(100,Math.round(((current-start)/(target-start))*100)));
    }
    const hasMeta=Number.isFinite(target)&&target>0;
    const dateLabel=state.settings.goalDate?dateBR(state.settings.goalDate):'';
    return `<section class="card goal-hero-summary" aria-label="Resumo do objetivo">
      ${uiPairIcon('meta-peso',44)}
      <div class="goal-hero-summary-copy">
        <strong>${esc(modeLabel)}</strong>
        <div class="goal-hero-metrics">
          <span>${current!==null?fmt(current)+' kg':'Sem peso'}</span>
          <span class="muted">→</span>
          <span>${hasMeta?fmt(target)+' kg':'Sem meta definida'}</span>
          ${dateLabel?`<span class="pill">${esc(dateLabel)}</span>`:''}
        </div>
        ${hasMeta&&Number.isFinite(start)&&current!==null&&start!==target?`<div class="goal-hero-track" aria-label="${pct}% da meta"><span style="width:${pct}%"></span></div>`:''}
      </div>
    </section>`;
  }
  function renderSettings() {
    const legacy=`<details class="hc-subfold"><summary><span class="ui-fold-head">${uiPairIcon('samsung-health-import',24)}<span>Importar arquivo do Samsung</span></span></summary><div class="hc-subfold-body">${renderHealthSummary()}<button class="secondary full mt-8 btn-with-icon" data-action="import-health">${fi('upload','fi-sm')}<span>Selecionar arquivo do Samsung Health</span></button><p class="tiny muted mt-8 mb-0">Somente para arquivos exportados manualmente. Registros atuais têm prioridade.</p></div></details>`;
    const health=window.ForjaHealthSessionUI?.get()?.renderSettings(legacy)||
      '<p class="small muted">Sincronização disponível no aplicativo Android com Health Connect.</p>'+legacy;
    return `${settingsMenu()}
      ${settingsPanel('cloud','Conta e nuvem',(window.ForjaAuthUI?.renderPanel(cloudSync?.getSnapshot(),{mode:ui.cloudMode,feedback:ui.cloudError})||'<p class="small muted">Módulo de nuvem indisponível.</p>')+(window.ForjaCoachUI?.renderPanel(cloudSync?.getSnapshot(),ui.coachState,today())||''),false,'database','blue')}
      ${settingsPanel('health','Health Connect',health)}
      ${settingsPanel('goal','Perfil e objetivos',`${renderGoalSummaryCard()}<form id="goal-form" class="card mt-12"><div class="pref-card-head">${uiPairIcon('meta-peso',26)}<h2 class="section-title">Objetivo e prazo</h2></div>
      <div class="field mt-12"><label for="goal-mode">Meu objetivo</label><select id="goal-mode" name="goalMode">${Object.entries(PLANNER.MODES).map(([key,label])=>`<option value="${esc(key)}" ${(state.settings.goalMode||'weight')===key?'selected':''}>${esc(label)}</option>`).join('')}</select></div>
      <p class="small muted">Peso atual: <strong>${PLANNER.latestWeight(state,today())?fmt(PLANNER.latestWeight(state,today()).weight)+' kg':'Não informado'}</strong>. O peso inicial é referência histórica e não precisa ser atualizado diariamente.</p>
      <div class="field-row mt-12"><div class="field"><label for="initial-weight">Peso inicial (kg)</label><input id="initial-weight" name="startWeight" type="number" step="0.1" min="30" max="350" value="${esc(state.settings.startWeight)}" /></div>
      <div class="field"><label for="target-weight">Meta (kg)</label><input id="target-weight" name="targetWeight" type="number" step="0.1" min="30" max="350" value="${esc(state.settings.targetWeight)}" /></div></div>
      <div class="field mt-12"><label for="goal-date">Data-alvo desejada</label><input id="goal-date" name="goalDate" type="date" value="${esc(state.settings.goalDate)}" /></div><p class="small muted">Pesos e prazo são opcionais até você defini-los. Nenhuma mudança de calorias é aplicada automaticamente.</p>
      <button class="primary full mt-12" type="submit">Salvar meta</button></form>
      ${renderProfileHeroCard()}
      ${!ui.draft&&!state.muay.draft&&window.ForjaFirstAccess?'<button type="button" class="secondary full mt-12" data-action="training-profile">'+fi('edit')+' Revisar perfil de treino</button>':''}
      <button type="button" class="pref-link-card mt-12" data-action="nutrition-goals">${uiPairIcon('perfil-nutricional',30)}<span><strong>Perfil nutricional e metas alimentares</strong><small>Altura, idade, atividade e metas vigentes. Pesagens reaproveitadas.</small></span><b aria-hidden="true">›</b></button>
      <section class="card mt-12"><div class="pwa-toggle-row"><label class="pwa-toggle-label" for="pre-workout-advice-toggle"><span class="pwa-ico-box">${uiPairIcon('sugestoes-treino',22,'pwa-ico')}</span><span>Sugestões pré-treino</span></label><input id="pre-workout-advice-toggle" class="switch" type="checkbox" role="switch" data-action="toggle-pre-workout-advice" ${preWorkoutAdviceEnabled()?'checked':''} /></div></section>`,false,'target')}
      ${settingsPanel('reminders','Lembretes opcionais',renderReminderPreferences())}
      ${settingsPanel('routine','Rotina diária',renderDailyRoutineSettings())}
      ${settingsPanel('data','Dados e Backup',`<section class="card" id="settings-data" aria-labelledby="settings-data-title"><div class="pref-card-head">${uiPairIcon('dados-backup',28)}<h2 class="section-title" id="settings-data-title" tabindex="-1">Backup e restauração</h2></div><p class="small muted">Os registros ficam salvos neste aparelho. Exporte um backup periodicamente para não perder seu histórico.</p>
      <button class="primary full mt-12 btn-with-icon" data-action="export-json">${fi('download','fi-sm')} Criar backup</button>
      <button class="secondary full mt-12 btn-with-icon" data-action="import-json">${fi('upload','fi-sm')} Restaurar backup</button>
        <details class="hc-subfold mt-12"><summary>${fi('info','fi-sm')}<span>Como funciona a importação</span></summary><div class="hc-subfold-body"><p class="tiny muted mb-0">Ao importar, a FORJA preserva os registros existentes e acrescenta apenas sessões e exercícios novos. Treinos em andamento neste aparelho são mantidos.</p></div></details></section>
      <section class="card mt-12"><h2 class="section-title">Exportar para análise</h2><p class="small muted mb-8">Arquivos para planilhas ou IA. Para restaurar o histórico, use o backup acima.</p>
      <div class="pref-export-row">${uiPairIcon('exportar-csv',30)}<div><strong>Planilha de séries (CSV)</strong><small>Compatível com Excel e Google Sheets.</small></div><button class="secondary small-button" data-action="export-csv">Exportar</button></div>
      <div class="pref-export-row">${uiPairIcon('exportar-ia',30)}<div><strong>Tudo para IA (JSON)</strong><small>Pode conter dados pessoais; compartilhe apenas em serviços confiáveis.</small></div><button class="secondary small-button" data-action="export-ai">Exportar</button></div></section>`,true,'database','blue')}
      ${settingsPanel('science','Base científica',(window.ForjaEvidence?.renderLibrary()||'').replace('<details ','<details open '))}
      ${settingsPanel('about','Sobre e Privacidade',`<section class="card"><div class="pref-card-head">${uiPairIcon('sobre-privacidade',26)}<h2 class="section-title">Sobre as sugestões</h2></div><p class="small muted">O app diferencia aquecimento e séries efetivas. Para sugerir aumento, exige duas sessões consistentes dentro da faixa de repetições e RIR informado. Em exercícios de joelho, também exige ausência de sintomas durante e no dia seguinte.</p>
      <div class="callout warn"><div class="pref-row-ico-title">${uiPairIcon('alerta-saude',26)}<span>Não é um diagnóstico. Dor recorrente abaixo da patela deve ser avaliada por profissional de saúde; uma joelheira não garante segurança para aumentar a carga.</span></div></div>
      <div class="forja-empty-inline mt-12">${heroBadge('offline','forja-empty-mascot-sm',36)}<div><strong>Disponível offline</strong><span class="tiny muted">Funciona sem rede após o primeiro acesso.</span></div></div></section>
      <section class="card mt-12"><h2 class="section-title">Privacidade e segurança</h2><p class="small muted">Seus registros ficam salvos neste aparelho. Antes de apagar os dados, salve um backup em local seguro.</p>
      <button class="secondary full mt-12" data-action="history-data">Ir para backup</button></section>
      <section class="card mt-12 pref-danger-card"><div class="pref-card-head">${uiPairIcon('zona-perigo',26)}<h2 class="section-title">Zona de perigo</h2></div><p class="small muted">Remove permanentemente os registros locais deste aparelho. Faça backup antes.</p>
      <button class="danger-button full mt-8" data-action="reset">Apagar registros deste aparelho</button></section>`,false,'shield','green')}
`;
  }
  // Capture before blur moves focus to the confirmation button.
  document.addEventListener('pointerdown',event=>{
    const button=event.target.closest?.('[data-action="complete-series"]');
    const field=document.activeElement;
    if(button&&field?.matches('input[data-ex][data-field][data-index]')&&
       field.dataset.ex===button.dataset.ex&&field.dataset.index===button.dataset.index)collectDraft({target:field});
  },true);
  function collectDraft(event) {
    const el=event.target;
    if(!ui.draft) return;
    if(el.dataset.cardioField) {
      const index=Number(el.dataset.cardioIndex), field=el.dataset.cardioField;
      const row=ui.draft.cardio?.[index];
      if(!row||!Number.isInteger(index)||!['type','minutes','avgSpeed','speedUnit','distanceKm'].includes(field))return;
      row[field]=el.value;
      persistDraft();if(field==='type'||field==='speedUnit')updateCardioChoices();
      updateCardioSummary();refreshReview();return;
    }
    if(el.dataset.exPain&&ui.draft.entries[el.dataset.exPain]){
      ui.draft.entries[el.dataset.exPain].pain=el.value;persistDraft();return;
    }
    if(el.dataset.draftMeta) {ui.draft[el.dataset.draftMeta]=el.value;persistDraft();return;}
    if(el.dataset.exNote&&ui.draft.entries[el.dataset.exNote]){
      const en=ui.draft.entries[el.dataset.exNote];
      en.note=el.value.slice(0,1000);
      el.closest('details').querySelector('summary').textContent=en.note.trim()?'Editar observação':'+ Observação';
      persistDraft();return;
    }
    if(el.dataset.ex && el.dataset.field && el.dataset.index !== undefined) {
      const row=ui.draft.entries[el.dataset.ex]?.sets[Number(el.dataset.index)];
      if(row) {
        const segment=Number(el.dataset.drop)>=0?row.drops[Number(el.dataset.drop)]:row;
        const target=SETS.parts(segment)[Number(el.dataset.part||0)];
        target[el.dataset.field]=el.value;
        if(el.dataset.field==='load'&&SETS.flexible.has(el.dataset.ex))target.editedLoad=el.value!=='';
        if(!FREE.isEditor(ui.draft)&&ui.draft.entries[el.dataset.ex])ui.focusedExercise=el.dataset.ex;
        persistDraft();
        refreshReview();
        refreshWorkoutProgress();
        refreshFocusedSet(el.dataset.ex,Number(el.dataset.index));
        if(FREE.isEditor(ui.draft)){
          const stats=FREE.count(ui.draft);
          const counter=document.getElementById('free-count');
          if(counter)counter.textContent=stats.performed+' exercícios · '+stats.sets+' séries';
          const message=document.getElementById('free-completion-status');
          if(message)message.textContent=freeCompletionText(ui.draft);
        }
        // Editing a number fires input and later change on blur.
        // Replacing a recommendation button during the blur change would
        // detach it between pointerdown and pointerup, cancelling the click.
        if(event.type==='input'){
          const box=document.querySelector('.dose-card');
          if(box)box.outerHTML=renderDosePanel(true);
        }
      }
    }
  }
  // Shared persistence transaction; the calling surface owns rendering and feedback.
  function commitWeight(form) {
    const data=new FormData(form), n=E.cleanNumber(data.get('weight')), day=String(data.get('date'));
    if(n===null || n<30 || n>350 || !PLANNER.dateOK(day) || day>today())
      return {error:'Informe um peso válido e data não futura.'};
    // A single logged weight drives evolution, goal planning and the nutrition
    // calculation profile. Start and target weights stay unchanged.
    const previousWeights=copy(state.weights);
    const previousProfile=state.nutrition?.settings?.profile?copy(state.nutrition.settings.profile):null;
    const existing=state.weights.find(w=>w.date===day);
    if(existing) {
      if(existing.source==='health-connect'&&!confirm('Substituir a pesagem sincronizada desta data por uma pesagem manual?'))return {error:'Pesagem anterior preservada.'};
      existing.weight=n;existing.initial=false;
      if(existing.source==='health-connect'){existing.source='manual';delete existing.origin;delete existing.recordId;delete existing.measuredAt;delete existing.syncedAt;}
    }
    else state.weights.push({id:`weight-${Date.now()}`,date:day,weight:n});
    const latest=PLANNER.latestWeight(state,today());
    if(latest&&!latest.reference&&state.nutrition?.settings?.profile)
      state.nutrition.settings.profile.weightKg=latest.weight;
    if(!save()){
      state.weights=previousWeights;
      if(previousProfile)state.nutrition.settings.profile=previousProfile;
      return {error:'Não foi possível salvar a pesagem. O histórico anterior foi preservado.'};
    }
    return {latest};
  }
  // Commit only the fields owned by this read; never rebuild training/nutrition
  // archives or update an accepted calorie target.
  function commitHealthMetricBatch(batch){
    if(loadFailure)return {error:'Histórico protegido.'};
    const result=HEALTH.applyMetricBatch(state,batch,today());
    if(result.error)return result;
    const previous={weights:state.weights,healthReadings:state.healthReadings,profile:state.nutrition?.settings?.profile};
    const changedWeight=JSON.stringify(previous.weights)!==JSON.stringify(result.weights);
    const changedReadings=JSON.stringify(previous.healthReadings||[])!==JSON.stringify(result.healthReadings);
    if(!changedWeight&&!changedReadings)return result;
    state.weights=result.weights;state.healthReadings=result.healthReadings;
    const latest=PLANNER.latestWeight(state,today());
    if(changedWeight&&latest&&!latest.reference&&previous.profile)
      state.nutrition.settings.profile={...previous.profile,weightKg:latest.weight};
    if(!validState(state)||!save()){
      state.weights=previous.weights;
      if(previous.healthReadings===undefined)delete state.healthReadings;else state.healthReadings=previous.healthReadings;
      if(previous.profile)state.nutrition.settings.profile=previous.profile;
      return {error:'Não foi possível salvar as leituras. O histórico foi preservado.'};
    }
    // The native bridge calls this after a successful import; refresh only the
    // read-only explorer, never the weight or measurement editor in progress.
    if(!ui.bodyExploreDate&&!ui.bodyExploreSimOpen&&document.getElementById('body-explorer')&&!document.activeElement?.matches('#body-explore-date'))refreshBodyExplorer();
    return result;
  }
  const sleepDuration=minutes=>Math.floor(minutes/60)+'h '+String(minutes%60).padStart(2,'0')+'min';
  function sleepLabel(row){
    const summary=HEALTH.sleepSummary(row);
    if(!summary)return 'Sem registro';
    return summary.sleepMinutes===null?sleepDuration(summary.sessionMinutes)+' de sessão (estágios incompletos)':sleepDuration(summary.sleepMinutes)+' de sono';
  }
  function renderSleepContext(){
    const last=HEALTH.metricHistory(state,'sleep',today())[0];
    return last?'<small class="health-sleep-context">'+fi('sonoRec','fi-sm')+'<span>'+dateBR(last.date)+' · '+esc(sleepLabel(last))+'</span></small>':'';
  }
  const metricLabels={bodyFat:'Gordura corporal',basal:'Metabolismo basal informado',sleep:'Sono · sessão principal'};
  function renderHealthReadings(){
    const groups=['bodyFat','basal','sleep'].map(kind=>[kind,HEALTH.metricHistory(state,kind,today())]);
    if(!groups.some(([,rows])=>rows.length)&&!window.ForjaHealthMetrics)return '';
    const measure=r=>r.kind==='sleep'?sleepLabel(r):fmt(r.value)+(r.kind==='bodyFat'?' %':' kcal/dia');
    return '<section class="card health-readings-card" aria-labelledby="health-readings-title"><h2 class="section-title" id="health-readings-title">Composição corporal e sono</h2>'+
      '<p class="small muted">Leituras independentes do Health Connect. Não completamos campos ausentes da bioimpedância nem alteramos metas ou treino com base apenas no sono.</p>'+
      groups.map(([kind,rows])=>{
        const last=rows[0],s=kind==='sleep'&&last?HEALTH.sleepSummary(last):null;
        const stageParts=s&&s.hasStages?[['Leve',s.lightMinutes],['Profundo',s.deepMinutes],['REM',s.remMinutes],['Acordado',s.awakeMinutes],['Sem classificação',s.unstagedMinutes]].filter(([,minutes])=>minutes>0):[];
        const stages=stageParts.length?'<p class="small">'+stageParts.map(([name,minutes])=>name+': '+minutes+' min').join(' · ')+'</p>':'';
        return '<details class="health-reading-group"><summary><span>'+esc(metricLabels[kind])+'</span><strong>'+(last?esc(measure(last)):'Sem leitura')+'</strong></summary>'+
          (last?'<p class="small muted">'+dateBR(last.date)+' · '+esc(last.origin)+'</p>'+stages+
            '<div class="health-reading-history">'+rows.slice(0,28).map(row=>'<div class="row-between"><span>'+dateBR(row.date)+'</span><strong>'+esc(measure(row))+'</strong></div>').join('')+'</div>':'<p class="small muted">Não há dados disponíveis deste tipo.</p>')+'</details>';
      }).join('')+'</section>';
  }
  function setWeight(form){
    const result=commitWeight(form);if(result.error)return notify(result.error);
    render();notify('Peso atual atualizado na evolução, objetivo e perfil nutricional. A meta alimentar permanece igual.');
  }
  function setGoal(form) {
    const data=new FormData(form),rawStart=String(data.get('startWeight')??'').trim(),rawGoal=String(data.get('targetWeight')??'').trim();
    const start=E.cleanNumber(rawStart),goal=E.cleanNumber(rawGoal);
    const deadline=String(data.get('goalDate')||'')||null,mode=String(data.get('goalMode')||'weight');
    const validOptional=(raw,n)=>raw===''?n===null:n!==null&&n>=30&&n<=350;
    if(!validOptional(rawStart,start)||!validOptional(rawGoal,goal)||(deadline!==null&&!PLANNER.dateOK(deadline))||!Object.hasOwn(PLANNER.MODES,mode))
      return notify('Confira pesos, modalidade e data-alvo.');
    if(start!==null&&goal!==null&&mode==='fat_loss'&&goal>=start)return notify('Para perda de gordura, escolha um peso-alvo menor ou use recomposição.');
    if(start!==null&&goal!==null&&mode==='muscle_gain'&&goal<=start)return notify('Para ganho de massa, escolha um peso-alvo maior ou use recomposição.');
    const old=copy(state.settings);
    Object.assign(state.settings,{startWeight:start,targetWeight:goal,goalDate:deadline,goalMode:mode});
    if(!save()){state.settings=old;return notify('Não foi possível salvar. Sua meta anterior permanece.');}
    delete form.dataset.prefDirty;render();notify('Objetivo salvo; nenhuma meta alimentar foi alterada automaticamente.');
  }
  function saveExercise(form) {
    const fd=new FormData(form), existing=ui.editor.id?exerciseFor(ui.editor.id):null;
    const sets=Number(fd.get('sets')),low=Number(fd.get('low')),high=Number(fd.get('high')),step=Number(fd.get('step'));
    const name=String(fd.get('name')||'').trim();
    const timed=SETS.isTimed(existing);
    if(!name || name.length>100|| !Number.isInteger(sets)||sets<1||sets>12||
      !Number.isInteger(low)||!Number.isInteger(high)||low<(timed?5:1)||
      high>(timed?300:50)||high<low||step<=0||step>50)
      return notify('Confira o nome, as séries, repetições e o incremento.');
    const bodyweight=SETS.allowsZero(existing);
    const patch={name,sets,low,high,step,unit:!bodyweight&&fd.get('unit')==='kg/halter'?'kg/halter':'kg',
      mode:timed?'isometric':bodyweight?'bodyweight':fd.get('mode')==='pyramid'?'pyramid':'double',
      ...(timed?{timeBased:true}:{}),knee:fd.has('knee'),active:fd.has('active')};
    if(existing) Object.assign(existing,patch);
    else state.exercises.push({id:`custom-${Date.now()}`,group:ui.editor.group,...patch});
    ui.editor=null;save();render();notify('Exercício salvo.');
  }
  function showWorkoutIssue(exId,message){
    if(!FREE.isEditor(ui.draft)&&ui.draft?.entries[exId]){
      if(ui.focusedMode&&ui.focusedExercise!==exId){ui.focusedExercise=exId;render();}
      if(!ui.focusedMode){
        const panel=[...document.querySelectorAll('.full-exercise-fold')].find(el=>el.dataset.fullExercise===exId);
        if(panel){panel.open=true;ui.fullExerciseOpen[exId]=true;}
      }
      [...document.querySelectorAll('[data-exercise]')].find(el=>el.dataset.exercise===exId)?.scrollIntoView({block:'nearest'});
    }
    notify(message);
  }
  function exerciseNote(en){
    return '<details class="exercise-note"><summary>'+(en.note?'Editar observação':'+ Observação')+'</summary>'+
      exerciseNoteField(en)+'</details>';
  }
  function exerciseNoteField(en){
    return '<textarea rows="2" maxlength="1000" aria-label="Observação do exercício" data-ex-note="'+esc(en.id)+'" placeholder="Ex.: banco na posição 3">'+esc(en.note||'')+'</textarea>';
  }
  function workoutExtras(draft){
    const knees=Object.values(draft.entries).filter(en=>editExerciseFor(en.id)?.knee);
    return `<details class="exercise-note"><summary>Observações${knees.length?' e joelho':''}</summary>
      <textarea data-draft-meta="notes" aria-label="Observação geral do treino" maxlength="1000" rows="2">${esc(draft.notes||'')}</textarea>
      ${knees.map(en=>`<label class="field">Joelho · ${esc(editExerciseFor(en.id).name)}<select data-ex-pain="${esc(en.id)}">${painOptions(en.pain)}</select></label>`).join('')}
    </details>`;
  }

  // Open only after durable save. Closing never mutates a session.
  function askAfterWorkout(session,muay=false){
    const dlg=document.createElement('dialog');
    if(!dlg.showModal)return;
    dlg.className='muay-post-dialog post-checkin';
    dlg.setAttribute('aria-labelledby','post-title');
    const scale=(id,label,icon,low,high)=>`<div class="post-scale">
      <div><label for="post-${id}">${fi(icon)} ${label}</label><output for="post-${id}">—</output></div>
      <input id="post-${id}" type="range" min="0" max="10" step="1" value="0" data-score="${id}" aria-valuetext="Não informado">
      <div class="post-endpoints"><span>0 · ${low}</span><span>10 · ${high}</span></div>
    </div>`;
    const showDuration=muay?!session.duration:
      !session.blockTiming?.elapsed&&!CARDIO.isStandalone(session)&&!session.postWorkout?.duration;
    dlg.innerHTML=`<header class="muay-post-dlg-head">
      ${heroBadge('recuperacao','post-hero',64)}
      <div><p>Treino salvo</p><h2 id="post-title">Como você terminou?</h2></div>
      <button type="button" class="button-inline" data-close aria-label="Fechar">×</button></header>
      <form><div class="muay-post-dlg-body">
        ${muay&&session.fatigue?'':scale('fatigueScore','Fadiga das pernas','fadigaPernas','Nenhuma','Máxima')}
        ${muay&&session.kneePain!=null?'':scale('kneePain','Dor no joelho agora','joelhoAlerta','Sem dor','Máxima')}
        ${(muay?session.intensity!=null:session.postWorkout?.intensity!=null)?'':scale('intensity','Esforço da sessão','activity','Repouso','Máximo')}
        ${showDuration?'<label class="field">Duração (min)<input name="duration" type="number" min="1" max="360" inputmode="numeric"></label>':''}
        <small role="status">Respostas opcionais</small></div>
        <footer class="muay-post-dlg-foot"><button class="secondary" type="button" data-close>Pular</button><button class="primary" type="submit">Registrar</button></footer>
      </form>`;
    if(!dlg.querySelector('input'))return;
    dlg.onclick=e=>{if(e.target.closest('[data-close]'))dlg.close();};
    dlg.addEventListener('close',()=>dlg.remove(),{once:true});
    for(const slider of dlg.querySelectorAll('[data-score]')){
      const record=()=>{
        slider.name=slider.dataset.score;
        slider.setAttribute('aria-valuetext',slider.value+' de 10');
        slider.style.setProperty('--fill',Number(slider.value)*10+'%');
        slider.closest('.post-scale').querySelector('output').textContent=slider.value+'/10';
      };
      slider.oninput=record;
      slider.onclick=record;
      slider.onkeydown=e=>{if(e.key==='Home'||e.key==='ArrowLeft'||e.key==='ArrowDown')record();};
    }
    dlg.querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const answer={};
      for(const [k,v] of new FormData(e.target))if(v!=='')answer[k]=Number(v);
      // Preserve exact ratings. Categories are compatibility labels for legacy views.
      if(muay&&answer.fatigueScore!=null)answer.fatigue=answer.fatigueScore<4?'normal':answer.fatigueScore<8?'moderada':'alta';
      if(!muay&&answer.intensity!=null)answer.energy=answer.intensity<4?'leve':answer.intensity<8?'normal':'intenso';
      if(!Object.keys(answer).length)return dlg.close();
      const rows=muay?state.muay.sessions:state.sessions;
      const index=rows.findIndex(s=>s.id===session.id);
      const failed=()=>{dlg.querySelector('[role=status]').textContent='Treino salvo. Não foi possível registrar as respostas.';};
      if(index<0||JSON.stringify(rows[index])!==JSON.stringify(session))return failed();
      if(!muay&&state.version===2){
        const snap=uniStorage?.snapshot();
        if(!snap?.ok||!uniStorage.setPostWorkout(snap.raw,session.id,answer).ok)return failed();
        state=uniStorage.snapshot().state;
      }else{
        const updated=muay?{...session,...answer}:{...session,postWorkout:answer,energy:answer.energy||session.energy};
        if(muay&&!M.validSession(updated))return failed();
        rows[index]=updated;
        if(!save()){rows[index]=session;return failed();}
      }
      dlg.close();render();notify('Respostas registradas.');
    };
    dlg.onclose=()=>dlg.remove();
    document.body.append(dlg);dlg.showModal();
  }
  function finishWorkout() {
    const hasSide=Object.values(ui.draft?.entries||{}).some(hasSideSeries);
    let sideReview=null, discardConfirmed=false;
    if(hasSide){
      if(!uniStorage||!uniWorkoutUI)return notify('O salvamento por lado requer a trava exclusiva ativa.');
      if(uniWorkoutUI.hasUnsavedInput())return notify('Confirme ou limpe os valores ainda em edição no editor unilateral antes de finalizar.');
      sideReview=uniWorkoutUI.review(false);
      if(!sideReview.ok){
        if(['review_pending_values','pending_values','unconfirmed_values'].includes(sideReview.error)){
          if(!confirm('Há valores pendentes sem confirmação em um exercício por lado. Deseja descartar os valores não confirmados e salvar somente os lados confirmados?'))return;
          discardConfirmed=true;
          sideReview=uniWorkoutUI.review(true);
        }
        if(!sideReview.ok)return notify('Confira os exercícios unilaterais antes de finalizar ('+sideReview.error+').');
      }
    }
    const cardio=CARDIO.parse(ui.draft?.cardio);
    if(!cardio.ok){
      if(ui.focusedMode&&!FREE.isEditor(ui.draft))openFocusedCardio();
      else{const panel=document.getElementById('session-cardio-panel');if(panel?.tagName==='DETAILS'){panel.open=true;ui.cardioOpen=true;panel.scrollIntoView({block:'nearest'});}}
      return notify(cardio.error);
    }
    const free=FREE.isFree(ui.draft),editing=FREE.isHistoryEdit(ui.draft),sessionDay=free||editing?ui.draft.day:today();
    const original=editing?state.sessions.find(row=>row.id===ui.draft.editingId):null;
    if(editing&&(!original||state.sessions.filter(row=>row.id===ui.draft.editingId).length!==1||JSON.stringify(original)!==ui.draft.editOriginal))return notify('O registro original mudou. Cancele a edição e abra-o novamente.');
    if((free||editing)&&(!FREE.validDay(sessionDay)||sessionDay>today()))
      return notify('Informe uma data válida que não esteja no futuro.');
    const result=[];
    for (const raw of Object.values(ui.draft.entries)) {
      const ex=editExerciseFor(raw.id), sets=[];
      if(!ex)return notify('Um exercício foi retirado do catálogo. Reabra o registro antes de salvar.');
      if(hasSideSeries(raw)){
        const fin=sideReview?.entries?.find(e=>e.id===raw.id);
        if(fin){
          const sideRows=Array.isArray(fin.sideSeries)?fin.sideSeries:[];
          for(let sIdx=0;sIdx<sideRows.length;sIdx++){
            const slot=sideRows[sIdx];
            const priorLoads=[];
            for(let k=0;k<sIdx;k++){
              for(const p of [sideRows[k]?.left,sideRows[k]?.right]){
                if(p&&p.status==='performed'&&!p.warmup&&Number(p.load)>0)priorLoads.push(Number(p.load));
              }
            }
            for(const sideKey of ['left','right']){
              const sideVal=slot?.[sideKey];
              if(!sideVal||sideVal.status!=='performed')continue;
              const details=SETS.checkSetAnomalyDetails(sideVal,ex,{
                sessions:state.sessions,
                excludeSessionId:editing?original?.id:null,
                mode:'unilateral',
                unit:slot.context?.unit||ex?.unit,
                variantKey:slot.context?.variantKey||null,
                priorSessionLoads:priorLoads,
              });
              if(details&&!confirmAnomalyIfNeeded(raw.id,slot.slotId+':'+sideKey,details)){
                return showWorkoutIssue(raw.id,details.message);
              }
            }
          }
          result.push(fin);
        }
        continue;
      }
      const originalEntry=editing?original.entries.find(row=>row.id===raw.id):null;
      if(originalEntry&&JSON.stringify(originalEntry)===JSON.stringify(raw)){result.push(copy(originalEntry));continue;}
      for (let sIdx=0;sIdx<raw.sets.length;sIdx++) {
        const row=raw.sets[sIdx];
        const unchangedRow=Boolean(editing&&originalEntry&&JSON.stringify(originalEntry.sets?.[sIdx])===JSON.stringify(row));
        if(SETS.paired(row)||row.drops?.length){
          if(!SETS.started(row))continue;
          const saved=SETS.normalizeSeries(row,ex);
          if(!saved)return showWorkoutIssue(raw.id,'Confira '+ex.name+'. Complete os dois lados nas séries unilaterais e reduza a carga em cada drop.');
          if(!unchangedRow){
            const details=setAnomalyDetails(row,raw,ex,sIdx);
            if(details&&!confirmAnomalyIfNeeded(raw.id,sIdx,details)){
              showWorkoutIssue(raw.id,details.message);focusAnomalyInput(raw.id,sIdx,details);return;
            }
          }
          sets.push(saved);continue;
        }
        const load=E.cleanNumber(row.load),reps=E.cleanNumber(row.reps),rir=E.cleanNumber(row.rir);
        if (reps===null) continue; // cargas sugeridas sem execucao nao viram historico
        if (!SETS.performed(row,ex)||
          (rir!==null && (!Number.isInteger(rir)||rir<0||rir>10)))
          return showWorkoutIssue(raw.id,`Confira carga, ${SETS.isTimed(ex)?'segundos':'repetições'} e RIR opcional de ${ex.name}.`);
        if(!unchangedRow){
          const details=setAnomalyDetails(row,raw,ex,sIdx);
          if(details&&!confirmAnomalyIfNeeded(raw.id,sIdx,details)){
            showWorkoutIssue(raw.id,details.message);focusAnomalyInput(raw.id,sIdx,details);return;
          }
        }
        const saved={...(editing?row:{}),load,reps,rir,warmup:!!row.warmup};
        delete saved.editedLoad;
        sets.push(saved);
      }
      if (!sets.some(s=>!s.warmup)) continue;
      const hasPain=raw.pain!==''&&raw.pain!=null;
      if(ex.knee&&hasPain&&(!Number.isInteger(Number(raw.pain))||Number(raw.pain)<0||Number(raw.pain)>5))
        return showWorkoutIssue(raw.id,'Confira a avaliação de dor no joelho em '+ex.name+'.');
      result.push({...(editing&&originalEntry?originalEntry:{}),id:ex.id,sets,pain:ex.knee?(hasPain?Number(raw.pain):null):(editing?originalEntry?.pain??null:null)});
    }
    const lostNotes=Object.values(ui.draft.entries).filter(en=>en.note?.trim()&&!result.some(row=>row.id===en.id));
    if(lostNotes.length&&(result.length||free&&cardio.totalMinutes>0)&&!confirm('Salvar sem as observações dos exercícios que ficaram sem série efetiva?'))return;
    for(const entry of result){
      const note=String(ui.draft.entries[entry.id]?.note||'').trim().slice(0,1000);
      if(note)entry.note=note;else delete entry.note;
    }
    if(!result.length && !(free&&cardio.totalMinutes>0)) return notify(free?
      'Registre pelo menos uma série efetiva ou um cardio com duração maior que zero.':
      'Registre pelo menos uma série efetiva. Na prancha, informe segundos sustentados; nos outros exercícios, repetições e carga. Com peso do corpo, use 0 kg adicionais.');
    if(editing){
      const revised=FREE.updateSession(original,{...ui.draft,energy:ui.draft.finalEffort??ui.draft.energy},result,cardio.entries,today(),state.muay.sessions);
      if(revised.error)return notify(revised.error);
      const additions=(ui.draft.editExercises||[]).filter(ex=>result.some(en=>en.id===ex.id)&&!exerciseFor(ex.id));
      if(additions.some(ex=>!validExercise(ex)||ex.active!==false)||state.exercises.length+additions.length>200)
        return notify('Confira os exercícios adicionados; o original permanece preservado.');
      const previousSessions=state.sessions,previousExercises=state.exercises;
      state.sessions=previousSessions.map(row=>row.id===original.id?revised.session:row);
      state.exercises=[...previousExercises,...additions];
      if(!save()){
        state.sessions=previousSessions;state.exercises=previousExercises;
        return notify('Não foi possível salvar as alterações. O treino original e o rascunho foram preservados.');
      }
      clearDraft();showHistoryRecord(original.id);notify('Treino atualizado. Histórico, evolução e recomendações recalculados.');return;
    }
    const now=new Date();
    const linked=free?state.muay.sessions.find(row=>row.id===ui.draft.afterMuayId&&row.day===sessionDay):null;
    const rests=[...(ui.restLog||[]),FOCUS.elapsedRest(ui.restTimer)].filter(Boolean);
    const blockTiming={elapsed:Math.round((now.getTime()-ui.draft.startedAt)/1000),
      restCount:rests.length,restTotal:rests.reduce((a,b)=>a+b,0)};
    const newSession={...(!free&&Number.isFinite(ui.draft.startedAt)?{blockTiming}:{}),id:`session-${now.getTime()}-${Math.random().toString(36).slice(2,6)}`,planId:ui.draft.planId,
      timestamp:now.toISOString(),day:sessionDay,entries:result,kneeNextDay:null,
      ...bisetHistory(ui.draft,result),
      ...(free?{kind:'free',...(linked?{afterMuayId:linked.id}:{})}:{}),
      ...(ui.draft.adjustedIds?{adjustedIds:ui.draft.adjustedIds}:{}),
      plannedIds:free?[]:[...ui.draft.plannedIds],skipped:free?[]:F.skippedForSave(ui.draft,result),
      energy:ui.draft.finalEffort??'',notes:ui.draft.notes.trim().slice(0,1000),
      ...(cardio.entries.length?{cardio:cardio.entries}:{})};
    if(hasSide||state.version===2){
      if(!uniStorage)return notify('Trava exclusiva necessária para finalizar treino v2.');
      const snap=ensureUniSnap();
      if(!snap.ok)return notify('Não foi possível validar o rascunho para finalização ('+snap.error+').');
      const prep=uniStorageAPI.prepareEntries(snap.draft,snap.state,discardConfirmed);
      if(!prep.ok)return prep.exerciseId?showWorkoutIssue(prep.exerciseId,'Confira os registros e a dor no joelho ('+prep.error+').'):notify('Confira o treino antes de finalizar ('+prep.error+').');
      const canonicalSession={...newSession,entries:prep.entries,skipped:free?[]:F.skippedForSave(ui.draft,prep.entries)};
      const fin=uniStorage.finish(snap.raw,canonicalSession,discardConfirmed);
      if(!fin.ok)return notify('Não foi possível salvar o histórico ('+fin.error+'). O rascunho foi mantido.');
      state=uniStorage.snapshot().state;queueNotificationSync();
      resetRestTimer();ui.draft=null;ui.focusedSetByExercise={};ui.exerciseNotesOpen={};ui.confirmedAnomalies={};ui.exHistoryOpen={};ui.plateCalcOpen={};ui.pinEditOpen={};ui.anatomyOpen={};ui.fullWorkoutExpanded=false;ui.fullExerciseOpen={};ui.workoutFoldOpen={};ui.draftSavedAt=null;ui.recovered=false;ui.draftSaveOk=false;
    }else{
      state.sessions.push(newSession);
      if (!save()) {
        state.sessions.pop();
        return notify('Não foi possível salvar o histórico. O rascunho foi mantido; não feche esta página.');
      }
      clearDraft(true);
    }
    const discomfort=result.some(en=>en.pain!==null && en.pain>0);
    const savedSession=state.sessions[state.sessions.length-1];
    ui.lastSavedCelebration=savedSession?.id||null;
    ui.tab='history';ui.historyFilter=CARDIO.isStandalone(savedSession)?'strength':'all';ui.calendarDay=null;render();window.scrollTo(0,0);
    const skippedCount=state.sessions[state.sessions.length-1].skipped.filter(item=>item.reason==='sem-registro').length;
    notify(discomfort?'Treino salvo. Como houve desconforto no joelho, não aumente a carga.':
      free?(result.length?'Treino livre salvo. Fichas A/B/C/D inalteradas.':
        'Cardio salvo no histórico. Nenhuma série de musculação adicionada; fichas A/B/C/D inalteradas.'):
      skippedCount?`Treino salvo. ${skippedCount} exercício(s) sem registro marcado(s) como pulado(s).`:
      'Treino salvo. Histórico e treinos pendentes atualizados.');
    if(savedSession?.entries.length)askAfterWorkout(savedSession);
  }
  function saveKnee(id) {
    const session=state.sessions.find(s=>s.id===id);
    if(!session) return;
    if(Date.now()-new Date(session.timestamp).getTime()<86400000) return notify('Registre a resposta do joelho após pelo menos 24 horas.');
    const sel=document.querySelector(`[data-after-day="${id}"]`);
    if(!sel||sel.value==='') return notify('Selecione a dor observada no dia seguinte, inclusive 0.');
    if(state.version===2){
      if(!uniStorage)return notify('Trava exclusiva necessária para atualizar v2.');
      const snap=uniStorage.snapshot();
      if(!snap.ok||!uniStorage.setKneeNextDay(snap.raw,id,Number(sel.value),Date.now(),true).ok)return notify('Não foi possível salvar a resposta do joelho.');
      queueNotificationSync();
      state=uniStorage.snapshot().state;render();notify('Resposta do joelho salva no histórico.');return;
    }
    session.kneeNextDay=Number(sel.value);save();render();notify('Resposta do joelho salva no histórico.');
  }
  function download(name,content,type) {
    const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');
    a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function exportJSON() {
    if(authGateState()){notify('Aguarde a confirmação da conta para exportar dados.');return;}
    // Export a copy so a legacy plan is included without mutating this device.
    let snapshot;let planIncluded=true,draftIncluded=true;
    if(state.version===2&&uniStorage){
      const b=uniStorage.backup();
      snapshot=b.ok?copy(b.archive):copy(state);
    }else{
      snapshot=copy(state);
      try{
        const raw=localStorage.getItem(DRAFT_KEY);
        const record=ui.draft?{version:1,savedAt:ui.draftSaveOk&&ui.draftSavedAt?ui.draftSavedAt:new Date().toISOString(),draft:ui.draft}:raw?JSON.parse(raw):null;
        if(record)snapshot.strengthDraft=portableDraft(record,snapshot);
      }catch(_){draftIncluded=false;}
    }
    try{
      const raw=window.ForjaMealPresets.documentForArchive(snapshot.nutrition);
      if(raw!==null)snapshot.nutrition.localMealPlan=raw;
    }catch(_){planIncluded=false;}
    download(`forja-backup-${today()}.json`,JSON.stringify(snapshot,null,2),'application/json;charset=utf-8');
    notify((planIncluded&&draftIncluded?'Backup exportado.':'Histórico exportado com ressalvas.')+
      (planIncluded?'':' O plano não pôde ser incluído; preserve o arquivo original.')+
      (draftIncluded?'':' Rascunho de musculação não incluído; preserve o treino no aparelho de origem.')+
      ' Guarde em local seguro.');
  }
  function exportForAI(){
    if(authGateState()){notify('Aguarde a confirmação da conta para exportar dados.');return;}
    // Generate a single analysis file on-device. FORJA never uploads this data.
    let strengthDraft=null;
    try {const raw=localStorage.getItem(DRAFT_KEY);if(raw)strengthDraft=JSON.parse(raw);}
    catch(err){console.warn('Rascunho de musculação indisponível para exportação',err);}
    const payload={
      format:'FORJA_AI_EXPORT_V1',exportedAt:new Date().toISOString(),language:'pt-BR',
      privacy:'Dados pessoais de treino, medidas e alimentação. Compartilhe somente com serviços de confiança.',
      interpretation:[
        'state contém os registros originais completos do aparelho, inclusive treinos, alimentação, medidas, bioimpedância e metas.',
        'state.weights com initial:true representa um valor inicial de referência, não necessariamente uma pesagem aferida.',
        'Valores de nutrientes ausentes (null) são desconhecidos, não zero. Não supor consumo de refeições não registradas.',
        'Estimativas alimentares de baixa confiança devem permanecer separadas de rótulos ou medidas observadas.',
        'Bioimpedância do Galaxy Watch é estimativa indireta; utilizar tendências, sem diagnóstico e sem cálculo automático de gasto.',
        'Passos diários informados manualmente são contagens observadas de dias específicos; dias sem registro não equivalem a zero.',
        'healthMonthly contém somatórios mensais do Samsung Health, que não equivalem a séries de dados diários e não devem alimentar médias de passos de dias não observados.',
        'healthWeightReports conserva o IMC relatado pelo Samsung Health como indicador calculado, distinto de medidas de gordura corporal.',
        'healthReadings conserva gordura corporal, taxa metabólica basal e a sessão principal de sono por data, com origem e instante de aferição separados. Ausência de estágios não significa zero sono; não usar sono isoladamente para prescrever treino.',
        'Meses parciais (complete:false) não podem ser comparados diretamente a meses completos sem ressalvas.',
        'state.dailyRoutine contém somente confirmações manuais opcionais de medicamento/suplemento; ausência não indica dose esquecida, não demonstra efeito no desempenho e não fundamenta conclusões clínicas.',
        'Sugestões de fator de atividade são heurísticas categóricas, não PAL medido e não somam calorias de exercícios.',
        'session.cardio registra modalidade, minutos e distância observada em km para esteira (quando informada); velocidade média = km × 60 / minutos. Para escada, ritmo médio em degraus/min ou nível do aparelho. O nível é específico do equipamento. A escada aparece como atividade complementar em quadríceps, glúteos e panturrilhas, mas minutos e velocidade não viram séries musculares, calorias, força ou hipertrofia estimada.',
        'Rascunhos não representam sessões ou refeições concluídas. O formato deste arquivo é para análise, não para reimportação no FORJA.'
      ],
      counts:{strengthSessions:state.sessions.filter(s=>!CARDIO.isStandalone(s)).length,cardioSessions:state.sessions.filter(CARDIO.isStandalone).length,muaySessions:state.muay.sessions.length,
        weightRecords:state.weights.length,bodyMeasurements:(state.bodyMeasurements||[]).length,
        watchBioimpedance:(state.bioimpedance||[]).length,stepDays:(state.activitySteps||[]).length,healthMonths:(state.healthMonthly||[]).length,reportedWeightDays:(state.healthWeightReports||[]).length,meals:(state.nutrition?.entries||[]).length},
      state:copy(state),strengthDraft,
    };
    // The complete imported prescription is not part of the legacy analysis
    // export. Only explicit backup/plan export includes the original document.
    delete payload.state.nutrition.localMealPlan;
    payload.interpretation.push('O documento integral do plano alimentar local foi excluído desta exportação de análise; o backup JSON inclui esse documento.');
    download('forja-todos-dados-para-ia-'+today()+'.json',JSON.stringify(payload,null,2),'application/json;charset=utf-8');
    notify('Exportação gerada no aparelho. Confira a pasta Downloads e proteja o arquivo.');
  }
  const csvSafe = v=> {
    const txt=String(v??'');const safe=/^[=+@\-\t\r]/.test(txt)?`'${txt}`:txt;
    return `"${safe.replace(/"/g,'""')}"`;
  };
  function exportCSV() {
    if(authGateState()){notify('Aguarde a confirmação da conta para exportar dados.');return;}
    const rows=[['Data','Treino','Exercício','Série','Lado','Aquecimento','Carga (unidade indicada)','Unidade','Quantidade','Medida','RIR','Dor no joelho durante','Dor no dia seguinte']];
    latestSessions().forEach(s=>s.entries.forEach(en=>{
      const ex=exerciseFor(en.id),name=ex?.name||en.id,unit=ex?.unit||'kg',measure=SETS.isTimed(en)?'segundos':'repetições';
      if(hasSideSeries(en)){
        en.sideSeries.forEach((slot,i)=>{
          [['left','Esquerdo'],['right','Direito']].forEach(([sideKey,sideLabel])=>{
            const side=slot[sideKey];
            if(!side||side.status==='pending')return;
            rows.push([s.day,s.planId,name,i+1,sideLabel,side.warmup?'sim':'não',side.load??'',unit,side.result??'',measure,side.rir??'',en.pain??'',s.kneeNextDay??'']);
          });
        });
      }else{
        en.sets.forEach((set,i)=>[set,...(set.drops||[])].forEach((part,j)=>SETS.parts(part).forEach((v,k)=>rows.push([
          s.day,s.planId,name,i+1,(SETS.paired(part)?(k?'Direito':'Esquerdo'):'Bilateral')+(j?' · Drop '+j:''),set.warmup?'sim':'não',v.load,unit,v.reps,measure,v.rir??'',en.pain??'',s.kneeNextDay??'']))));
      }
    }));
    download(`forja-series-${today()}.csv`,'\ufeff'+rows.map(row=>row.map(csvSafe).join(';')).join('\r\n'),'text/csv;charset=utf-8');
    notify('Planilha CSV exportada.');
  }
  // Safe migration of a backup into an already used phone. Same IDs in the
  // phone take priority, so an older backup cannot overwrite later edits.
  function mergeImportedHistory(current,incoming) {
    const unionById=(left,right)=>{
      const result=[...left], ids=new Set(left.map(item=>item.id));
      for(const item of right)if(!ids.has(item.id)){result.push(item);ids.add(item.id);}
      return result;
    };
    const existingDates=new Set(current.weights.map(item=>item.date));
    const existingWeightIds=new Set(current.weights.map(item=>item.id));
    const newWeights=incoming.weights.filter(item=>!existingDates.has(item.date)&&!existingWeightIds.has(item.id));
    const mergedExercises=unionById(current.exercises,incoming.exercises);
    const mergedPlanLib=planStoreAPI?planStoreAPI.mergePlanLibrary(current,incoming,mergedExercises):{ok:true,planLibrary:current.planLibrary??incoming.planLibrary};
    if(!mergedPlanLib.ok)throw new Error(mergedPlanLib.error);
    const mergedCustom=window.ForjaTemplates?window.ForjaTemplates.merge(current.customTemplates,incoming.customTemplates):undefined;
    const mergedTombstones=window.ForjaTemplates?.mergeTombstones?
      window.ForjaTemplates.mergeTombstones(current.templateTombstones,incoming.templateTombstones):undefined;
    const mergedActiveId=(Object.hasOwn(current,'activeTemplateId')&&current.activeTemplateId&&mergedCustom?.some(t=>t.id===current.activeTemplateId))?current.activeTemplateId:null;
    const merged={
      ...incoming,...current,
      ...(incoming.customTemplates||current.customTemplates?{customTemplates:mergedCustom}:{}),
      ...(mergedTombstones?.length?{templateTombstones:mergedTombstones}:{}),
      ...(incoming.weeklyAdjustments||current.weeklyAdjustments?{weeklyAdjustments:{...incoming.weeklyAdjustments,...current.weeklyAdjustments}}:{}),
      ...(incoming.weeklyAvailability||current.weeklyAvailability?{weeklyAvailability:{...incoming.weeklyAvailability,...current.weeklyAvailability}}:{}),
      version:Math.max(current.version||1,incoming.version||1),
      ...(mergedPlanLib.planLibrary!==undefined?{planLibrary:mergedPlanLib.planLibrary}:{}),
      settings:current.settings.goalMode===undefined&&current.settings.startWeight===null&&current.settings.targetWeight===null&&current.settings.goalDate===null?
        {...current.settings,startWeight:incoming.settings.startWeight,targetWeight:incoming.settings.targetWeight,goalDate:incoming.settings.goalDate,
          ...(incoming.settings.goalMode!==undefined?{goalMode:incoming.settings.goalMode}:{})}:current.settings,
      referenceDefaultsVersion:Math.max(current.referenceDefaultsVersion||0,incoming.referenceDefaultsVersion||0),
      abdomenDefaultsVersion:Math.max(current.abdomenDefaultsVersion||0,incoming.abdomenDefaultsVersion||0),
      plankDefaultsVersion:Math.max(current.plankDefaultsVersion||0,incoming.plankDefaultsVersion||0),
      upperBalanceDefaultsVersion:Math.max(current.upperBalanceDefaultsVersion||0,incoming.upperBalanceDefaultsVersion||0),
      weights:[...current.weights,...newWeights],
      exercises:unionById(current.exercises,incoming.exercises),
      sessions:unionById(current.sessions,incoming.sessions),
      bodyMeasurements:BODY.merge(current.bodyMeasurements,incoming.bodyMeasurements),
      bioimpedance:BODY.mergeBio(current.bioimpedance,incoming.bioimpedance),
      activitySteps:ACT.mergeSteps(current.activitySteps,incoming.activitySteps),
      healthMonthly:HEALTH.mergeMonthly(current.healthMonthly,incoming.healthMonthly),
      healthWeightReports:HEALTH.mergeWeightReports(current.healthWeightReports,incoming.healthWeightReports),
      healthReadings:HEALTH.mergeMetrics(current.healthReadings,incoming.healthReadings),
      reminderPrefs:current.reminderPrefs||incoming.reminderPrefs||{enabled:true,items:{}},
      dailyRoutine:ROUTINE.merge(current.dailyRoutine,incoming.dailyRoutine),
      nutrition:NUTRITION.merge(current.nutrition,incoming.nutrition),
      muay:{...incoming.muay,...current.muay,
        sessions:unionById(current.muay.sessions,incoming.muay.sessions),
        draft:current.muay.draft||incoming.muay.draft||null},
      migrationAudit:incoming.migrationAudit||current.migrationAudit,
    };
    if(mergedActiveId)merged.activeTemplateId=mergedActiveId;
    else delete merged.activeTemplateId;
    return merged;
  }
  async function importJSON(file) {
    // Clear the picker on completion, including cancellation or failure.
    const input=document.getElementById('import-file');
    if(!file)return;
    if(file.size>5*1024*1024){if(input)input.value='';return notify('Arquivo muito grande (limite de 5 MB).');}
    try{
      const parsed=JSON.parse(await file.text());
      if(!validState(parsed))throw new Error('Estrutura incompatível');
      const incomingWithDraft=copy(parsed);
      const incomingDraft=Object.hasOwn(parsed,'strengthDraft')?portableDraft(parsed.strengthDraft,parsed):null;
      delete parsed.strengthDraft; // envelope field, not part of the primary archive
      M.ensureArchive(parsed);
      NUTRITION.ensureArchive(parsed);
      if(!M.validArchive(parsed.muay))throw new Error('Histórico de Muay Thai inválido');
      const importedIds=new Set(parsed.exercises.map(ex=>ex.id));
      if(parsed.sessions.some(session=>session.entries.some(entry=>!importedIds.has(entry.id))))
        throw new Error('Treinos importados referenciam exercícios ausentes.');
      const existing=state.sessions.length+state.muay.sessions.length+
        state.weights.filter(item=>!item.initial).length+(state.bodyMeasurements||[]).length+
        (state.nutrition?.entries||[]).length+(state.nutrition?.foods||[]).length+
        (state.nutrition?.mealTemplates||[]).length+(state.bioimpedance||[]).length+(state.activitySteps||[]).length+(state.healthMonthly||[]).length+(state.healthWeightReports||[]).length+(state.healthReadings||[]).length;
      // First-run defaults are not saved user records. They must not win over
      // a complete backup. Conversely, a persisted archive with only preferences
      // still deserves protection, even without a single recorded session.
      const persisted=localStorage.getItem(KEY)!==null;
      const hasLocalDraft=Boolean(ui.draft)||localStorage.getItem(DRAFT_KEY)!==null;
      const hasCurrent=persisted||existing>0||hasLocalDraft||Boolean(state.muay.draft)||Boolean(state.nutrition.draft)||Boolean(state.nutrition.settings.profile)||state.nutrition.localMealPlan!==undefined;
      const action=hasCurrent?'mesclados aos atuais (sem substituir registros de mesmo ID)':
        'carregados neste aparelho';
      const counts=parsed.sessions.length+' musculação, '+parsed.muay.sessions.length+
        ' Muay Thai, '+parsed.weights.length+' pesagem(ns) e '+
        (parsed.bodyMeasurements||[]).length+' medição(ões) corporais e '+(parsed.healthReadings||[]).length+' leitura(s) de saúde';
      if(!confirm('Importar '+counts+'? Os registros serão '+action+'. '+
        (parsed.nutrition.localMealPlan!==undefined?'O backup contém um plano alimentar. '+(state.nutrition.localMealPlan!==undefined?'O plano local atual será mantido. ':'O plano do backup será restaurado. '):'')+
        (incomingDraft?(hasLocalDraft?'O rascunho deste aparelho será mantido. ':'O backup contém um rascunho de musculação; será restaurado se compatível. '):'')+
        'A FORJA preserva as informações legadas sem completar dados antigos. '+
        'Se houver treinos novos no aparelho, recomendamos exportar um backup antes.'))return;
      // Prepare and validate an isolated candidate before changing live state.
      // Merge helpers can retain nested references, so clone the candidate before
      // migrations. Failure cannot mutate the currently loaded records.
      const mergedEx=[...state.exercises,...parsed.exercises.filter(e=>!state.exercises.some(x=>x.id===e.id))];
      if(hasCurrent&&(parsed.weeklyAvailability||state.weeklyAvailability)){
        const merged=window.ForjaWeeklyPlanner.mergeAvailability(state.weeklyAvailability,parsed.weeklyAvailability);
        if(!merged)throw new Error('Disponibilidade semanal inválida.');
        if(merged.conflict&&!confirm('Há semanas com dias diferentes no backup. Manter os dias deste aparelho e importar as demais semanas?'))return;
      }
      const libMerge=hasCurrent&&planStoreAPI?planStoreAPI.mergePlanLibrary(state,parsed,mergedEx):null;
      if(libMerge&&!libMerge.ok)throw new Error('Biblioteca de fichas incompatível.');
      if(libMerge?.conflict && !confirm('O backup contém uma configuração diferente de fichas habitual/temporária. Manter a configuração atual deste aparelho e importar os demais registros?'))return;
      if((state.version===2||parsed.version===2||incomingDraft?.version===2)&&uniStorage){
        const snap=ensureUniSnap();
        if(!snap.ok)throw new Error('Arquivo local não pronto para mesclagem ('+snap.error+').');
        const res=uniStorage.mergeBackup(snap.raw,incomingWithDraft,true);
        if(!res.ok)throw new Error('Mesclagem recusada ('+res.error+').');
        const after=uniStorage.snapshot();
        state=after.state;queueNotificationSync();
        ui.draft=after.draft?.draft||null;ui.draftSavedAt=after.draft?.savedAt||null;ui.draftSaveOk=Boolean(after.draft);ui.recovered=Boolean(after.draft);
        muayMode=false;ui.editor=null;ui.tab='home';render();
        return notify('Backup mesclado com segurança (versão '+state.version+').');
      }
      const next=hasCurrent?copy(mergeImportedHistory(state,parsed)):parsed;
      DATA.ensureAbdomen(next);
      DATA.ensurePlank(next);
      DATA.ensureUpperBalance(next);
      if(!validState(next)||!M.validArchive(next.muay))throw new Error('Falha ao validar estado mesclado.');
      const oldState=state;state=next;
      if(!save()){state=oldState;return notify('Importação não concluída. Seu histórico anterior foi mantido.');}
      const draftResult=restorePortableDraft(incomingDraft);
      muayMode=false;ui.editor=null;ui.tab='home';render();
      notify((hasCurrent?'Backup mesclado. Dados anteriores preservados.':'Backup importado com sucesso.')+draftResult);
    }catch(err){console.warn('Importação não concluída',err);
      notify('Não foi possível importar: verifique o backup FORJA e os registros informados.');}
    finally{if(input)input.value='';}
  }
  function commitSessionCatalogChoice(id){
    const mode=catalogContext();
    if(mode==='browse'||!ui.draft||ui.catalogDetailId!==id)return false;
    const found=F.prepareCatalog(id,state.exercises);
    if(!found)return notify('Exercício indisponível no catálogo.');
    if(found.isNew&&state.exercises.length>=200)return notify('Limite de exercícios atingido.');
    const approved=mode==='extra'?sessionAdvice('extra').recommendations.find(item=>
      item.kind==='extra-exercise'&&item.id===id&&item.sourceId):null;
    const context=mode!=='extra'?catalogAdviceContext():null;
    // Every manual addition is checked against completed work today/week and
    // the user's existing goal. This is guidance only; never edits the plan.
    const dayGuide=mode!=='extra'?CRECO?.prescription?.({exercise:found.exercise,
      context,draft:ui.draft,strengthSessions:state.sessions,
      muaySessions:state.muay.sessions,settings:state.settings,today:today()}):null;
    const result=CSESSION.prepare({draft:ui.draft,mode,sourceId:ui.catalogSourceId,
      targetId:id,exercise:found.exercise,dayPrescription:dayGuide,
      eligibleExtraIds:mode==='extra'?eligibleExtraIds():[],extraSourceId:approved?.sourceId});
    if(!result.ok)return notify(result.error);
    const before=ui.draft;
    let added=false;
    if(found.isNew){
      // In-session exercises remain inactive in the permanent training plan.
      state.exercises.push({...found.exercise,active:false});added=true;
      if(!save()){state.exercises.pop();return notify('Não foi possível salvar o exercício.');}
    }
    ui.draft=result.draft;
    if(!persistDraft()){
      ui.draft=before;
      if(added){state.exercises.pop();save();}
      return notify('O rascunho não foi salvo. Sua sessão anterior foi preservada.');
    }
    ui.focusedExercise=id;
    const message=mode==='replace'?'Exercício substituído só nesta sessão. O original permanece no histórico da ficha.':
      mode==='extra'?'Exercício opcional adicionado com uma série vazia.':'Exercício adicionado somente ao treino de hoje.';
    leaveSessionCatalog();notify(message);
    return true;
  }
  function handleAction(btn,event=null) {
    const action=btn.dataset.action;
    if(action==='cloud-retry-isolation'){
      const res=cloudSync?.retryIsolation?.();
      if(res?.ok)notify('Conta anterior isolada com segurança.');
      else notify('Armazenamento ainda indisponível ('+(res?.status||'erro')+'). Libere espaço e tente novamente.');
      render();
      return;
    }
    if(authGateState()&&action!=='toggle-theme'){
      notify('Aguarde a confirmação da conta para interagir com seus dados.');
      return;
    }
    if(action==='load-period'){
      const days=Number(btn.dataset.days),panel=btn.closest('.evo-load');
      if(!panel||![7,28,90].includes(days))return;
      for(const el of panel.querySelectorAll('.nd-period'))el.setAttribute('aria-pressed',String(el===btn));
      panel.querySelector('.evo-load-body').innerHTML=NUI.loadPanel(ACT.assess(state,today()).windows['last'+days].load,fi);
      return;
    }
    if(action==='training-profile')return openFirstAccess();
    if(action==='pref-open'){showSettingsPage(btn.dataset.pref,true);return;}
    if(action==='pref-back'){
      if(window.history.state?.forjaPref)window.history.back();
      else showSettingsPage('');
      return;
    }
    if (loadFailure) {
      if (action==='recovery-export-raw' && unreadableOriginal) {
        download('forja-recuperacao-bruta-'+today()+'.json',unreadableOriginal,'application/json;charset=utf-8');
        notify('Cópia original exportada. Guarde o arquivo em local seguro.');
      }
      return;
    }
    if(['accept-weekly','decline-weekly','undo-weekly'].includes(action))return decideWeekly(btn);
    if(action==='preview-availability')return previewAvailability(btn);
    if(action==='save-availability')return saveAvailability(btn);
if(action==='avail-preset'){
  const root=btn.closest('#weekly-availability');
  const panel=root?.querySelector('[data-week]:not([hidden])');
  if(!panel)return;
  const preset=btn.dataset.preset;
  const idxMap={all:[0,1,2,3,4,5,6],weekdays:[0,1,2,3,4],mwf:[0,2,4],tts:[1,3,5]};
  const keep=new Set(idxMap[preset]||[]);
  const boxes=Array.from(panel.querySelectorAll('input[data-sport="availableDays"]'));
  boxes.forEach((box,i)=>{box.checked=keep.has(i);});
  panel.dataset.edited='1';
  const hint=panel.querySelector('.availability-hint');
  const n=keep.size;
  if(hint)hint.textContent=n>=5?`Com ${n} dias/sem, ABCD ou ABCDE encaixam bem.`:n===4?'Com 4 dias/sem, ABCD ou Upper/Lower (2×) encaixam bem.':'Com 3 dias/sem, ABC ou Full Body costumam render melhor.';
  notify('Atalho aplicado. Toque em "Salvar disponibilidade" para confirmar.');
  return;
}
    if(action==='plan-move')return movePlanRow(btn);
    if(action==='balance-review'){
      ui.tab='progress';ui.evolutionView='training';ui.evolutionVolumeDays=30;
      render();document.querySelector('.muscle-map-card')?.scrollIntoView({block:'start'});return;
    }
    if(action==='balance-select'){
      const report=balanceReport(),candidate=report.recommendations.find(x=>x.id===btn.dataset.id);
      if(!candidate||!ui.draft)return notify('Esta alternativa não se aplica mais à sessão.');
      ui.balancePending={id:candidate.id};
      render();return;
    }
    if(action==='balance-apply'){applyBalanceSwap(btn.dataset.id);return;}
    if(action==='balance-dismiss'){ui.balanceDismissed=true;ui.balancePending=null;render();return;}
    if(action==='balance-show'){ui.balanceDismissed=false;render();return;}
    if(action==='balance-cancel'){ui.balancePending=null;render();return;}
    if(action==='pre-advice-close'){ui.preWorkoutAdviceOpen=false;render();return;}
    if(action==='pre-advice-swap'){
      const id=btn.dataset.id;
      if(id&&ui.draft){ui.balancePending={id};applyBalanceSwap(id);}
      ui.preWorkoutAdviceOpen=false;render();return;
    }
    if(action==='pre-advice-catalog'){
      ui.preWorkoutAdviceOpen=false;
      if(ui.draft){ui.catalogSession={mode:'add'};render();}
      return;
    }
    if(action==='share-open'){openShare(btn.dataset.id,btn.dataset.kind==='muay');return;}
    if(action==='share-back'){
      ui.tab='history';ui.share=null;ui.shareBlob=null;shareRenderVersion++;
      render();window.scrollTo(0,0);return;
    }
    if(ui.share&&['share-format','share-density','share-tone'].includes(action)){
      ui.share[action.slice(6)]=btn.dataset.value;
      render();return;
    }
    if(action==='share-download'){downloadSharePNG();return;}
    if(action==='share-copy'){copySharePNG();return;}
    if(action==='share-native'){nativeSharePNG();return;}
    if(action==='muscle-map-view'){
      const view=btn.dataset.view;
      if(!MUSCLE_BODY||!['front','back'].includes(view)||view===ui.evolutionMuscleView)return;
      ui.evolutionMuscleView=view;
      if(ui.evolutionMuscleSelected&&!MUSCLE_BODY.visibleIds(view).includes(ui.evolutionMuscleSelected))
        ui.evolutionMuscleSelected=null;
      refreshMuscleMap();return;
    }
    if(action==='muscle-region'){
      if(btn.closest('.catalog-body-drawer')){
        const rid=btn.dataset.muscle;
        ui.catalogMuscle=ui.catalogMuscle===rid?null:rid;
        ui.catalogLimit=12;render();return;
      }
      selectMuscleRegion(btn.dataset.muscle,btn,{reveal:event?.type==='click'&&event.detail>0});return;
    }
    if(action==='top-settings-health'){
      if(loadFailure)return;
      ui.editor=null;ui.tab='settings';ui.catalogContext='browse';ui.catalogSourceId=null;
      render();
      showSettingsPage('health',true);
      return;
    }
    if(action==='muscle-open-catalog'){
      ui.tab='catalog';ui.catalogContext='browse';ui.catalogSourceId=null;ui.catalogDetailId=null;
      ui.catalogGroup='all';ui.catalogMuscle=btn.dataset.muscle||null;ui.catalogMuscleOpen=false;ui.catalogLimit=12;
      render();window.scrollTo(0,0);return;
    }
    if(action==='muscle-map-return'){
      const card=btn.closest('.muscle-map-card');
      const selected=card?.querySelector('svg [data-muscle-region][aria-pressed="true"]');
      const target=selected||card?.querySelector('[data-action="muscle-map-view"][aria-pressed="true"]');
      target?.focus({preventScroll:true});
      card?.querySelector('.muscle-map-canvas')?.scrollIntoView({
        block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'
      });return;
    }
    if(action==='anatomy-view'){
      const viewer=btn.closest('.ex-anatomy-viewer');
      const id=viewer?.dataset.anatomyId,view=btn.dataset.view;
      if(!id||!['front','back'].includes(view)||viewer.dataset.anatomyView===view)return;
      const info=ANATOMY?.viewInfo(id,view);
      const canvas=viewer.querySelector('.ex-anatomy-canvas');
      if(!info||!canvas)return;
      // Keep the controls and workout inputs mounted. A view is UI state only:
      // no render(), storage write, draft update or change to workout selection.
      ui.anatomyViews[id]=view;
      viewer.dataset.anatomyView=view;
      canvas.innerHTML=ANATOMY.figure(id,false,view);
      canvas.dataset.switched='true';
      viewer.querySelectorAll('[data-action="anatomy-view"]').forEach(control=>{
        control.setAttribute('aria-pressed',String(control.dataset.view===view));
      });
      const status=viewer.querySelector('.ex-anatomy-view-note');
      if(status)status.textContent=info.note;
      const host=viewer.closest('.ex-anatomy,.catalog-detail-card');
      host?.querySelectorAll('[data-anatomy-location]').forEach(label=>{
        const note=ANATOMY.legendNote(id,view,label.dataset.anatomyLocation);
        label.textContent=note;label.hidden=!note;
      });
      const thumb=host?.querySelector('.ex-anatomy-thumb')||host?.closest('.full-exercise-fold')?.querySelector(':scope > summary .ex-anatomy-thumb');
      if(thumb)thumb.innerHTML=ANATOMY.figure(id,true,view);
      return;
    }
    if(action==='routine-confirm'||action==='routine-hide'||action==='routine-show'||action==='routine-manage'||action==='routine-enable'){
      handleDailyRoutineAction(btn);return;
    }
    if(action.startsWith('notif-')){handleNotificationAction(btn);return;}
    if(action==='reminder-manage'){ui.tab='settings';render();openSettingsSection('.reminder-settings');return;}
    if(action==='reminder-open'||action==='reminder-snooze'||action==='reminder-dismiss'||action==='reminder-toggle'||action==='reminder-native-permission'){
      handleReminderAction(btn);return;
    }
    if(action==='goal-open'){ui.tab='settings';ui.editor=null;render();window.scrollTo(0,0);openSettingsSection('#goal-form');return;}
    if(action==='nutrition-close-day'){diary.openClosing();return;}
    if(action==='nutrition-close-dismiss'){diary.dismissClosing();render();return;}
    if(action==='nutrition-goals'){diary.goals();return;}
    if(action==='nutrition-open'){
      if(btn.dataset.homeToday==='true')diary.selectToday();
      ui.tab='nutrition';ui.editor=null;render();window.scrollTo(0,0);return;
    }
    if(action==='steps-edit'||action==='steps-remove'){
      const date=btn.dataset.date,rows=state.activitySteps||[];
      if(!rows.some(row=>row.date===date))return;
      if(action==='steps-remove'){
        if(!confirm('Excluir a contagem de passos de '+dateBR(date)+'?'))return;
        if(!commitActivitySteps(rows.filter(row=>row.date!==date)))return notify('Não foi possível excluir. Registros anteriores preservados.');
        const scroll=window.scrollY;render();document.querySelector('#progress-steps-editor')?.setAttribute('open','');window.scrollTo(0,scroll);
        notify('Registro de passos excluído.');return;
      }
      const form=document.querySelector('#progress-steps-editor #home-steps-form');
      if(form){form.closest('details').open=true;form.querySelector('.home-steps-advanced').open=true;
        form.elements.namedItem('date').value=date;NUI.updateStepForm(form,rows,date);
        form.elements.namedItem('steps').focus({preventScroll:true});form.scrollIntoView({block:'nearest'});}
      return;
    }
    if(action==='home-meal-open'){diary.openTodayMeal(btn.dataset.meal);return;}
    if(action==='home-meal-resume'){diary.resumeDraft();return;}
    if(action==='home-weight-open'){openProgress('weight',{weightEditor:true});return;}
if(action==='home-energy-toggle'){
      ui.homeEnergyOpen=!ui.homeEnergyOpen;render();
      document.querySelector('[data-action="home-energy-toggle"]')?.focus({preventScroll:true});return;
    }
    if(action==='progress-open-training'){
      openProgress('training',{section:btn.dataset.section==='progress-steps-title'?'progress-steps-title':null});return;
    }
    if(action==='history-filter'||(action==='history-more'&&ui.historyFilter==='all')){
      if(!['all','strength','muay'].includes(btn.dataset.kind))return;
      ui.calendarDay=null;
      const switching=ui.historyFilter!==btn.dataset.kind;
      ui.historyFilter=btn.dataset.kind;
      if(action==='history-more'){
        render();
        const list=document.querySelector('.history-results');
        if(list){list.tabIndex=-1;list.focus({preventScroll:true});list.scrollIntoView({block:'start'});}
        return;
      }
      render();
      document.querySelector('.history-filter[aria-pressed="true"]')?.focus({preventScroll:true});
      if(switching)window.scrollTo({top:0,behavior:'instant'});
      return;
    }
    if(action==='history-review'){
      ui.tab='history';ui.editor=null;ui.historyFilter='strength';ui.calendarDay=null;muayMode=false;
      const sessions=latestSessions(),byId=new Map();
      for(const s of sessions)byId.set(s.id,(byId.get(s.id)||0)+1);
      const index=sessions.findIndex(s=>E.sessionActivity(s).sideReviewRequired||(byId.get(s.id)>1&&s.entries.some(hasSideSeries)));
      if(index>=0)ui.historyStrengthLimit=Math.max(ui.historyStrengthLimit,index+1);
      render();window.scrollTo(0,0);return;
    }
    if(action==='history-knee'){
      ui.tab='history';ui.editor=null;ui.historyFilter='strength';ui.calendarDay=null;
      const pendingIds=new Set(dueKnee().map(s=>s.id));
      const index=latestSessions().findIndex(s=>pendingIds.has(s.id));
      if(index>=0)ui.historyStrengthLimit=Math.max(ui.historyStrengthLimit,index+1);
      render();document.querySelector('.history-card[open]')?.scrollIntoView({block:'start'});return;
    }
    if(action==='history-data'){
      ui.tab='settings';ui.editor=null;render();
      openSettingsSection('#settings-data');
      document.getElementById('settings-data-title')?.focus({preventScroll:true});return;
    }
    if(action==='history-more'){
      if(btn.dataset.kind==='strength')ui.historyStrengthLimit=Math.min(state.sessions.length,ui.historyStrengthLimit+5);
      else if(btn.dataset.kind==='muay')ui.historyMuayLimit=Math.min(state.muay.sessions.length,ui.historyMuayLimit+5);
      else return;
      const scroll=window.scrollY;render();window.scrollTo(0,scroll);return;
    }
    if(action==='muay-effort'||action==='muay-fatigue'){
      const d=state.muay.draft;if(!d)return;
      const value=btn.dataset.value;
      if(action==='muay-effort'){
        if(!['5','7','9'].includes(value))return;
        d.intensity=String(d.intensity)===value?'':value;
      }else{
        if(!['normal','moderada','alta'].includes(value))return;
        d.fatigue=d.fatigue===value?'':value;
      }
      if(!save())return;if(d.place==='academia'&&d.quick)renderAcademyUpdate(btn);else render();return;
    }
    if(action==='cardio-add'){
      if(!ui.draft)return;
      const before=ui.draft.cardio;
      const rows=Array.isArray(before)?before:[];
      const next=CARDIO.TYPES.find(type=>!rows.some(row=>row?.type===type.id));
      if(!next||rows.length>=5)return;
      ui.draft.cardio=[...rows,{type:next.id,minutes:''}];if(!ui.focusedMode)ui.cardioOpen=true;
      if(!persistDraft()){ui.draft.cardio=before;return notify('Não foi possível salvar o cardio no rascunho.');}
      if(!refreshFocusedCardio()){const scroll=window.scrollY;render();window.scrollTo(0,scroll);}
      document.getElementById('cardio-minutes-'+rows.length)?.focus({preventScroll:true});return;
    }
    if(action==='cardio-remove'){
      const index=Number(btn.dataset.index),before=ui.draft?.cardio;
      if(!Array.isArray(before)||!Number.isInteger(index)||index<0||index>=before.length)return;
      ui.draft.cardio=before.filter((_,i)=>i!==index);if(!ui.focusedMode)ui.cardioOpen=true;
      if(!persistDraft()){ui.draft.cardio=before;return notify('Não foi possível salvar a alteração.');}
      if(!refreshFocusedCardio()){const scroll=window.scrollY;render();window.scrollTo(0,scroll);}
      document.querySelector('[data-action="cardio-add"]')?.focus({preventScroll:true});return;
    }
    if(action==='focus-cardio'){openFocusedCardio();return;}
    if(action==='focus-cardio-close'){closeFocusedCardio();return;}
    if(action==='full-expand'){
      if(!ui.draft||ui.focusedMode)return;
      ui.fullWorkoutExpanded=!ui.fullWorkoutExpanded;ui.fullExerciseOpen={};
      document.querySelectorAll('.full-exercise-fold').forEach(panel=>{panel.open=ui.fullWorkoutExpanded;});
      btn.textContent=ui.fullWorkoutExpanded?'Recolher todos':'Expandir todos';btn.setAttribute('aria-pressed',String(ui.fullWorkoutExpanded));return;
    }
    if(action==='rest-permission'){
      const bridge=window.ForjaNotificationsBridge;
      void bridge.requestPermission().then(async result=>{
        if(result.status!=='granted')return notify('Ative as notificações do FORJA nos ajustes do Android.');
        btn.hidden=true;
        const timer=ui.restTimer;
        if(FOCUS.restRemaining(timer)>0){
          // Pedir o aviso aqui religa o descanso, caso tenha sido desligado nos ajustes.
          const plan=window.ForjaNotificationPlan;
          if(plan)plan.store(window.localStorage,{...plan.load(window.localStorage),rest:true});
          const response=await bridge.scheduleRest(timer.endAt,restNotice(timer.endAt));
          if(timer!==ui.restTimer)return;
          if(response.status!=='scheduled')return notify('Verifique o canal Fim do descanso nos ajustes do Android.');
        }
        notify('Avisos de descanso ativados.');
      });
      return;
    }
    if(action==='rest-exact-alarm'){
      void window.ForjaNotificationsBridge?.openExactAlarmSettings?.();
      return;
    }
    if(action==='cloud-mode'){
      ui.cloudMode=btn.dataset.mode==='signup'?'signup':'signin';ui.cloudError='';render();return;
    }
    if(action==='cloud-open-settings'){
      if(loadFailure)return;
      ui.editor=null;ui.tab='settings';settingsPage='cloud';ui.cloudError='';ui.catalogContext='browse';ui.catalogSourceId=null;render();window.scrollTo(0,0);return;
    }
    if(action==='cloud-google'){
      ui.cloudError='';
      void cloudSync?.signInGoogle?.().then(r=>{if(r?.ok===false){ui.cloudError=r.error||(r.status==='stale_session'?'Sessão substituída antes de concluir a autenticação. Tente novamente.':'Não foi possível entrar com Google.');render();}});
      return;
    }
    if(action==='cloud-copy-uid'){
      const uid=btn.dataset.uid||cloudSync?.getSnapshot?.()?.user?.uid||'';
      if(!uid)return;
      const done=()=>notify('Código de vínculo copiado!');
      if(navigator.clipboard?.writeText){navigator.clipboard.writeText(uid).then(done).catch(()=>{notify('Não foi possível copiar automaticamente.');});}
      else{try{const ta=document.createElement('textarea');ta.value=uid;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();done();}catch(_){notify('Selecione o código acima para copiar.');}}
      return;
    }
    if(action==='hero-mascot-select'){
      const v=btn.dataset.value;
      if(!['auto','m','f','both','none'].includes(v))return;
      state.settings.heroMascot=v;save();render();notify('Visual do hero atualizado.');return;
    }
    if(action==='cloud-sync'){void cloudSync?.syncNow?.().then(r=>{if(r?.ok)notify('Sincronização concluída.');});return;}
    if(action==='cloud-import-unowned'){
      const snap=cloudSync?.getSnapshot?.();
      if(!snap?.user||!snap.hasUnownedData)return;
      if(!confirm('Associar os dados locais anteriores à conta '+snap.user.uid+' e sincronizá-los?'))return;
      const res=cloudSync.importUnownedLocalData({includeHealth:false});
      if(res?.ok){
        if(res.pendingHealthKeys?.length){
          openHealthConsentModal();
        }else notify('Dados locais associados à conta atual.',true);
      }else notify('Não foi possível associar os dados locais ('+(res?.status||'erro')+').');
      return;
    }
    if(action==='cloud-health-consent'){
      openHealthConsentModal();
      return;
    }
    if(action==='cloud-signout'){ui.cloudError='';void cloudSync?.signOut?.().then(r=>{if(r?.ok===false)notify('Não foi possível sair com segurança ('+r.status+').');else notify('Conta desconectada neste aparelho.');});return;}
    if(action==='rest-toggle'){toggleRestTimer();return;}
    if(action==='rest-adjust'){
      if(!ui.restTimer)return;
      const deltaMs=(Number(btn.dataset.delta)||0)*1000;
      const nextEnd=Math.max(Date.now()+1000,Math.min(Date.now()+180000,ui.restTimer.endAt+deltaMs));
      ui.restTimer={...ui.restTimer,endAt:nextEnd};
      syncRestTimer();
      scheduleRestNotice(ui.restTimer);
      return;
    }
    if(action==='rest-skip'){
      if(FOCUS.restRemaining(ui.restTimer)>0)toggleRestTimer();
      syncRestTimer();return;
    }
    if(action==='focus-toggle'){
      if(uniWorkoutUI?.hasUnsavedInput())return notify('Confirme ou limpe os valores em edição antes de continuar.');
      if(!ui.draft)return;
      ui.focusedMode=!ui.focusedMode;
      if(ui.focusedMode)ui.focusedSetByExercise={};
      if(!ui.focusedMode&&ui.focusedExercise)ui.fullExerciseOpen[ui.focusedExercise]=true;
      render();const scroll=document.querySelector('.t1-session-scroll');if(scroll)scroll.scrollTop=0;
      if(!ui.focusedMode&&ui.focusedExercise){
        const target=[...document.querySelectorAll('[data-full-exercise]')].find(node=>node.dataset.fullExercise===ui.focusedExercise);
        if(target&&scroll){
          const tRect=target.getBoundingClientRect(),sRect=scroll.getBoundingClientRect();
          if(tRect.top<sRect.top||tRect.bottom>sRect.bottom)scroll.scrollTop=Math.max(0,scroll.scrollTop+tRect.top-sRect.top-8);
        }else target?.scrollIntoView({block:'nearest'});
      }
      document.querySelector('[data-action="focus-toggle"]')?.focus({preventScroll:true});return;
    }
    if(action==='focus-select' || action==='focus-next' || action==='focus-prev'){
      if(!ui.draft)return;
      const ids=Object.keys(ui.draft.entries);
      const current=FOCUS.selectedId(ui.draft.entries,ui.focusedExercise);
      const i=ids.indexOf(current);
      const id=action==='focus-select'?btn.dataset.ex:ids[i+(action==='focus-next'?1:-1)];
      if(!id||!ui.draft.entries[id])return;
      ui.focusedExercise=id;render();
      const scroll=document.querySelector('.t1-session-scroll');
      if(scroll)scroll.scrollTop=0;
      else document.querySelector('.workout-focus-bar')?.scrollIntoView({block:'start'});
      return;
    }
    if(['open-series','complete-series','copy-side'].includes(action)){
      const id=btn.dataset.ex,i=Number(btn.dataset.index),en=ui.draft.entries[id],row=en.sets[i];
      let next=i;
      if(action==='open-series')next=btn.getAttribute('aria-expanded')==='true'?-1:i;
      if(action==='complete-series'){
        const active=document.activeElement;
        if(active?.matches?.('input[data-ex][data-field][data-index]'))collectDraft({target:active});
        if(!SETS.normalizeSeries(row,en))return notify('Confira carga, repetições e RIR. Cada drop precisa reduzir a carga.');
        const details=setAnomalyDetails(row,en,editExerciseFor(id),i);
        if(details&&!confirmAnomalyIfNeeded(id,i,details)){focusAnomalyInput(id,i,details);return;}
        next=en.sets.findIndex((s,k)=>k>i&&!SETS.normalizeSeries(s,en));
        if(next<0)next=en.sets.findIndex(s=>!SETS.normalizeSeries(s,en));
      }
      if(action==='copy-side'){
        const j=Number(btn.dataset.drop),part=j<0?row:row.drops[j];
        const valid=s=>SETS.normalizeSeries(s,en);
        if(!valid(part.left)&&!valid(part.right))return notify('Preencha carga e repetições de um lado primeiro.');
        const from=valid(part.left)?'left':'right',to=from==='left'?'right':'left';
        const src=part[from],dst=part[to];
        if(['load','reps','rir'].some(k=>dst[k]!=null&&dst[k]!==''&&String(src[k]??'')!==String(dst[k]))&&
           !confirm(from==='left'?'Copiar o lado esquerdo e substituir os valores do direito?':'Copiar o lado direito e substituir os valores do esquerdo?'))return;
        part[to]=copy(src);
      }
      if(!persistDraft())return notify('Não foi possível salvar o rascunho.');
      if(action==='complete-series'&&advanceBiset(id,i))return;
      if(action==='complete-series'&&!FREE.isHistoryEdit(ui.draft))maybeStartAutoRest(id);
      ui.focusedSetByExercise[id]=next;
      render();
      const headings=[...document.querySelectorAll('.series-heading')].filter(b=>b.dataset.ex===id);
      const target=headings[next<0?i:next];
      const focus=action==='copy-side'?target?.parentElement.querySelector('[data-action="copy-side"][data-drop="'+btn.dataset.drop+'"]'):target;
      focus?.focus({preventScroll:true});
      focus?.scrollIntoView({block:'nearest'});
      return;
    }
    if(action==='execution-mode'){
      const id=btn.dataset.ex;
      return changeMode(ui.draft.entries[id],editExerciseFor(id),btn.dataset.mode);
    }
    if(action==='add-drop'||action==='remove-drop'){
      const id=btn.dataset.ex,i=Number(btn.dataset.index),row=ui.draft.entries[id].sets[i];
      if(action==='add-drop'){
        if(!SETS.normalizeSeries(row,id))return notify('Complete a série e confira se cada drop reduz a carga.');
        (row.drops??=[]).push(SETS.paired(row)?SETS.blankPair():{load:'',reps:'',rir:''});
      }else{
        const j=Number(btn.dataset.drop);
        if(SETS.parts(row.drops[j]).some(s=>[s.load,s.reps,s.rir].some(v=>v!=null&&v!==''))&&!confirm('Remover o drop '+(j+1)+' preenchido?'))return;
        row.drops.splice(j,1);
      }
      ui.focusedSetByExercise[id]=i;
      persistDraft();render();
      const actionButton=[...document.querySelectorAll('[data-action="add-drop"]')].find(b=>b.dataset.ex===id&&Number(b.dataset.index)===i);
      actionButton?.scrollIntoView({block:'nearest'});
      return;
    }
    if(action==='session-move'&&ui.draft){
      const groups=sessionGroups(ui.draft),i=Number(btn.dataset.index),j=i+Number(btn.dataset.step);
      if(!groups[i]||!groups[j])return;
      [groups[i],groups[j]]=[groups[j],groups[i]];
      const original=ui.draft.entries;
      ui.draft.entries=Object.fromEntries(groups.flat().map(id=>[id,original[id]]));
      if(!persistDraft()){ui.draft.entries=original;return notify('Ordem original mantida. Falha ao salvar o rascunho.');}
      ui.workoutFoldOpen.adjust=true;
      render();
      const panel=document.getElementById('session-order');
      panel.open=true;
      panel.querySelector('[data-index="'+j+'"]:enabled')?.focus();
      return;
    }
    if(action==='toggle-theme')return toggleTheme();
    if(action==='coach-apply'){
      const uid=cloudSync?.getSnapshot()?.user?.uid;
      const plan=ui.coachState?.assignedPlans?.find(p=>p.id===btn.dataset.id&&p.status==='accepted');
      if(!uid||uid!==ui.coachState?.uid||!plan||ui.coachState.loading)return notify('Atualize suas fichas recebidas.');
      if(ui.draft||state.muay?.draft)return notify('Finalize o treino antes de aplicar uma ficha.');
      const date=today(),end=btn.closest('.coach-apply').querySelector('input').value;
      if(!end||end<date)return notify('Escolha hoje ou uma data futura.');
      const snap=ensureUniSnap();
      if(!snap.ok||snap.draft)return notify('Confira o armazenamento e os treinos em andamento.');
      const proposal=planStoreAPI.receivedLibrary(snap.state,plan.blocks,date,end,DATA.rotation);
      if(!proposal.ok)return notify(proposal.error==='temporary_exists'?
        'Em Treinos, volte à ficha habitual antes de aplicar outra temporária.':
        'Confira os blocos e exercícios ativos da sua ficha com o Personal.');
      const blocks=proposal.library.temporary.blocks;
      const preview=blocks.map(b=>'Bloco '+b.id+' · '+b.exerciseIds.map(id=>snap.state.exercises.find(e=>e.id===id).name).join(', ')).join('\n');
      if(!confirm(plan.title+'\n'+preview+'\n\nUsar esta sequência até '+dateBR(end)+'? Séries, repetições e cargas continuam locais. Depois, sua ficha habitual volta automaticamente.'))return;
      const result=planStoreAPI.save(uniStorage,snap.raw,proposal.library,true);
      if(!result.ok)return notify('A ficha não foi confirmada. Confira o armazenamento antes de tentar novamente.');
      state=result.state;
      ui.plan=blocks[0].id;ui.tab='plans';ui.editor=null;muayMode=false;
      cloudSync?.schedulePush?.();
      render();window.scrollTo(0,0);notify('Ficha aplicada até '+dateBR(end),true);return;
    }
    if(action==='coach-refresh'||action==='coach-accept-rel'||action==='coach-revoke-rel'||action==='coach-accept-plan'||action==='coach-archive-plan'||action==='coach-invite-student'||action==='coach-send-plan'){
      const snap=cloudSync?.getSnapshot?.();
      const adapter=window.ForjaFirebaseAdapter;
      if(!snap?.user?.uid||!adapter)return notify('Entre na sua conta para gerenciar vínculos e fichas.');
      const studentUid=document.getElementById('coach-student-uid')?.value?.trim()||'';
      const targetStudent=document.getElementById('coach-target-student')?.value?.trim()||'';
      const planTitle=document.getElementById('coach-plan-title')?.value?.trim()||'Ficha FORJA LAB';
      if(ui.coachState?.loading)return;
      if(ui.coachState?.uid!==snap.user.uid)return;
      const trainerAction=action==='coach-send-plan'||action==='coach-invite-student';
      if(trainerAction&&ui.coachState.role!=='trainer')return notify('Perfil de treinador necessário.');
      let blocks;
      if(action==='coach-send-plan'||action==='coach-accept-plan'){
        const sending=action==='coach-send-plan';
        if(sending&&!ui.coachState?.trainerRelationships?.some(r=>r.status==='active'&&r.studentUid===targetStudent))
          return notify('Selecione um aluno com vínculo ativo.');
        const incoming=ui.coachState?.assignedPlans?.find(p=>p.id===btn.dataset.id);
        blocks=sending?planStoreAPI.activeBlocks(state,today(),DATA.rotation):
          window.ForjaWeeklyPlanner.previewTemplate(incoming?.blocks,state.exercises).blocks;
        if(!blocks?.length)return notify(sending?'Confira a ficha ativa antes de enviar.':'Ficha vazia ou incompatível com seu catálogo. Peça uma revisão ao personal.');
        const preview=blocks.map(b=>b.title+' — '+b.exerciseIds.map(id=>exerciseFor(id).name).join(', ')).join('\n');
        const question=sending?'Enviar a sequência de exercícios para '+targetStudent+'?':
          'Confirmar recebimento? Sua ficha de treino continuará como está.';
        if(!confirm((sending?planTitle:incoming.title)+'\n\n'+preview+'\n\n'+question))return;
      }
      const pending=ui.coachState={...ui.coachState,loading:true,feedback:''};render();
      const current=()=>ui.coachState===pending&&cloudSync.getSnapshot().user?.uid===snap.user.uid;
      void (async()=>{
        let completed='';
        try{
          let msg='Atualizado com a nuvem.';
          if(trainerAction){
            const role=await adapter.readAccountRole(snap.user.uid);
            if(!current())return;
            if(role!=='trainer')throw new Error('Perfil de treinador necessário. Atualize sua conta.');
          }
          if(action==='coach-accept-rel'){await adapter.updateRelationshipStatus(btn.dataset.id,'active');msg='Vínculo aceito.';}
          else if(action==='coach-revoke-rel'){await adapter.updateRelationshipStatus(btn.dataset.id,'revoked');msg='Vínculo encerrado.';}
          else if(action==='coach-accept-plan'){await adapter.updateAssignedPlanStatus(snap.user.uid,btn.dataset.id,'accepted');msg='Recebimento confirmado. Sua ficha atual foi preservada.';}
          else if(action==='coach-archive-plan'){await adapter.updateAssignedPlanStatus(snap.user.uid,btn.dataset.id,'archived');msg='Ficha arquivada.';}
          else if(action==='coach-invite-student'){await adapter.inviteStudent(snap.user.uid,studentUid);msg='Convite enviado ao aluno.';}
          else if(action==='coach-send-plan'){
            await adapter.assignPlanToStudent(snap.user.uid,targetStudent,{title:planTitle,blocks});
            msg='Ficha enviada ao aluno!';
          }
          if(!current())return;
          if(action!=='coach-refresh')completed=msg;
          const data=await window.ForjaCoachUI.loadPanel(adapter,snap.user.uid);
          if(!current())return;
          ui.coachState={...data,feedback:msg};
        }catch(err){
          if(!current())return;
          const feedback=completed?completed+' Atualize a lista para conferir.':
            err?.message||'Não foi possível atualizar agora.';
          ui.coachState={uid:snap.user.uid,feedback};
        }
        if(ui.tab==='settings')render();
      })();
      return;
    }
    if(action==='ex-history-toggle'){
      ui.exHistoryOpen=ui.exHistoryOpen||{};
      ui.exHistoryOpen[btn.dataset.ex]=!ui.exHistoryOpen[btn.dataset.ex];
      render();return;
    }
    if(action==='how-exec-toggle'){
      ui.howExecOpen=ui.howExecOpen||{};
      ui.howExecOpen[btn.dataset.ex]=!ui.howExecOpen[btn.dataset.ex];
      render();return;
    }
    if(action==='plate-calc-toggle'){
      ui.plateCalcOpen=ui.plateCalcOpen||{};
      ui.plateCalcOpen[btn.dataset.ex]=!ui.plateCalcOpen[btn.dataset.ex];
      render();return;
    }
    if(action==='plate-bar'){
      ui.plateBarByEx=ui.plateBarByEx||{};
      ui.plateBarByEx[btn.dataset.ex]=Number(btn.dataset.bar);
      render();return;
    }
    if(action==='pin-note-toggle'){
      ui.pinEditOpen=ui.pinEditOpen||{};
      ui.pinEditOpen[btn.dataset.ex]=!ui.pinEditOpen[btn.dataset.ex];
      render();return;
    }
    if(action==='pin-note-save'){
      const id=btn.dataset.ex,inp=document.getElementById('pin-input-'+id);
      if(!inp)return;
      const text=String(inp.value||'').trim().slice(0,140);
      state.settings.pinnedNotes=state.settings.pinnedNotes||{};
      if(text)state.settings.pinnedNotes[id]=text;
      else delete state.settings.pinnedNotes[id];
      ui.pinEditOpen=ui.pinEditOpen||{};ui.pinEditOpen[id]=false;
      if(!save())return notify('Não foi possível salvar a nota fixa.');
      render();return notify(text?'Ajuste fixo salvo no exercício.':'Ajuste fixo removido.');
    }
    if(action==='superset-toggle'||action==='biset-pair'||action==='biset-switch'){
      const draft=ui.draft,id=btn.dataset.ex;
      if(!draft?.entries[id])return;
      const groups=FOCUS.pairs(draft),pair=groups.find(p=>p.includes(id));
      if(action==='biset-switch')return pair&&showBisetExercise(id);
      if(action==='superset-toggle'&&!pair){
        ui.bisetPicker=ui.bisetPicker===id?null:id;
        render();
        document.querySelector('.biset-picker button')?.focus();
        return;
      }
      const before=draft.bisets;
      draft.bisets=pair?groups.filter(p=>p!==pair):[...groups,[id,btn.dataset.partner]];
      if(FOCUS.pairs(draft).length!==draft.bisets.length||!persistDraft()){
        draft.bisets=before;
        return notify('Não foi possível salvar o biset.');
      }
      ui.bisetPicker=null;
      showBisetExercise(id);
      return;
    }
    if(action==='mat-open'){openMat(screen.querySelector('.muay-round-fold'));return;}
    if(action==='muay-timer-preset'||action==='muay-timer-toggle'||action==='muay-timer-reset'||action==='muay-timer-skip'){
      if(!MUAY_TIMER)return;
      if(action==='muay-timer-reset'&&ui.muayTimer?.running&&!confirm('Zerar o cronômetro e voltar ao primeiro round?'))return;
      if(ui.muayTimerInterval){clearInterval(ui.muayTimerInterval);ui.muayTimerInterval=null;}
      const cur=ui.muayTimer||MUAY_TIMER.createState('3x3');
      if(action==='muay-timer-preset'||action==='muay-timer-reset'){
        ui.muayTimer=MUAY_TIMER.createState(btn.dataset.preset||cur.presetId);
        redrawRounds();
        const fold=document.querySelector('.muay-round-fold');
        if(fold)fold.open=true;
        document.querySelector('[data-action="muay-timer-toggle"]')?.focus({preventScroll:true});
        return;
      }
      const skip=action==='muay-timer-skip';
      const next=skip?MUAY_TIMER.skip(cur):cur.phase==='done'?MUAY_TIMER.createState(cur.presetId):{...cur};
      if(!skip)next.running=!cur.running;
      if(next.running&&next.phase==='ready')next.phase='work';
      ui.muayTimer=next;
      if(next.running){
        let lastTick=Date.now();
        ui.muayTimerInterval=setInterval(()=>{
          const elapsed=Math.floor((Date.now()-lastTick)/1000);
          if(elapsed<1)return;
          lastTick+=elapsed*1000;
          const phase=ui.muayTimer.phase,round=ui.muayTimer.round;
          for(let i=0;i<elapsed&&ui.muayTimer.running;i++)ui.muayTimer=MUAY_TIMER.tick(ui.muayTimer);
          const clk=document.getElementById('muay-round-clock');
          if(clk){
            if(phase!==ui.muayTimer.phase||round!==ui.muayTimer.round){
              redrawRounds();
              if(ui.matVibrate)navigator.vibrate?.([150,100,150]);
            }else{
              clk.textContent=MUAY_TIMER.formatClock(ui.muayTimer.remainingSec);
              const preset=MUAY_TIMER.presetById(ui.muayTimer.presetId);
              const duration=phase==='rest'?preset.restSec:preset.workSec;
              clk.closest('.focus-rest-copy').querySelector('.focus-rest-progress').style.strokeDashoffset=97.4*(1-ui.muayTimer.remainingSec/duration);
            }
          }
          if(!ui.muayTimer.running){clearInterval(ui.muayTimerInterval);ui.muayTimerInterval=null;notify('Rounds do Muay Thai concluídos!');}
        },250);
      }
      redrawRounds();return;
    }
    if(action==='dismiss-celebration'){ui.lastSavedCelebration=null;render();return;}
    if(action==='use-previous-set'){
      const en=ui.draft?.entries[btn.dataset.ex],i=Number(btn.dataset.index),row=en?.sets[i];
      if(!en||!row)return;
      if(FREE.isHistoryEdit(ui.draft)||E.hasSideHistory(state.sessions,en.id))return;
      const value=FOCUS.previousLoad(en,i,history(en.id)[0]?.entry?.sets);
      if(value==null)return notify('Confira a série antes de reutilizar a carga.');
      const before=copy(row);
      row.load=value;row.editedLoad=true;
      ui.focusedSetByExercise[en.id]=i;
      if(!persistDraft()){en.sets[i]=before;return notify('Não foi possível salvar no rascunho.');}
      render();
      const field=[...document.querySelectorAll('input[data-field="reps"]')].find(el=>el.dataset.ex===en.id&&Number(el.dataset.index)===i);
      field?.focus();
      return notify('Carga preparada. Registre as repetições após a série.');
    }
    if(action==='hero-recovery-review'){
      openProgress('training');
      const fold=document.getElementById('evo-performance');
      if(fold){
        fold.open=true;
        const panel=fold.querySelector('.personal-recovery');
        panel.tabIndex=-1;panel.focus({preventScroll:true});panel.scrollIntoView({block:'center'});
      }
      return;
    }
    if(action==='recovery-energy'||action==='hero-energy'){
      if(!['boa','normal','baixa'].includes(btn.dataset.value))return;
      const quick=action==='hero-energy',existing=checkin(),previous=state.settings.recoveryCheckin;
      if(quick&&(existing||btn.dataset.day!==today())){render();return;}
      // Keep the legacy neutral fallback for existing readers, mark unreported fatigue explicitly.
      const partial=existing?previous.fatigueReported===false:quick;
      state.settings.recoveryCheckin={
        day:today(),energy:btn.dataset.value,fatigue:existing?.fatigue||'normal',
        ...(partial?{fatigueReported:false}:{}),kneePain:existing?.kneePain??''};
      const beforeHistory=state.recoveryHistory;
      state.recoveryHistory=PERF?.upsertRecovery(beforeHistory,state.settings.recoveryCheckin)||beforeHistory;
      if(!save()){
        state.recoveryHistory=beforeHistory;
        if(previous===undefined)delete state.settings.recoveryCheckin;
        else state.settings.recoveryCheckin=previous;
        return;
      }
      ui.homeRecoveryOpen=!quick;
      render();
      if(quick)document.querySelector('.home-recovery>summary')?.focus({preventScroll:true});
      notify(quick?'Energia registrada. Edite em Recuperação.':'Check-in de hoje salvo.');return;
    }
    if(action==='quick-previous' || action==='quick-current'){
      if(!ui.draft)return;
      const en=ui.draft.entries[btn.dataset.ex];if(!en)return;
      if(en.sets.some(SETS.paired)||hasSideSeries(en)||(action==='quick-previous'&&E.hasSideHistory(state.sessions,en.id)))return notify('Consulte o histórico por lado antes de copiar cargas.');
      const prev=history(en.id)[0]?.entry?.sets||[];
      let copied=0;
      const original=copy(en.sets);
      en.sets.forEach((set,index)=>{
        const v=FOCUS.quickLoad(en,index,action==='quick-previous'?'previous-session':'last-set',prev);
        if(!v.error && (set.load==='' || set.load===null || set.load===undefined)){set.load=v.load;copied++;}
      });
      if(!copied)return notify('Nenhuma carga pendente disponível para copiar.');
      if(!persistDraft()){en.sets=original;return notify('Não foi possível salvar as cargas preparadas.');}
      render();
      if(ui.focusedMode)document.querySelector('.focus-exercise-tools > summary')?.focus({preventScroll:true});
      notify(copied+' carga(s) preparadas. Registre repetições e RIR após executar.');return;
    }
    if(action==='body-explore-history'){
      const day=btn.dataset.date;
      if(!BODY.evaluationDates(state,today()).includes(day))return;
      ui.bodyExploreDate=day===today()?null:day;ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};
      refreshBodyExplorer('#body-explore-date');
      document.getElementById('body-explorer')?.scrollIntoView({block:'start'});return;
    }
    if(action==='body-explore-sim'||action==='body-explore-sim-reset'){
      if(ui.bodyExploreDate||!['measures','composition'].includes(ui.bodyExploreMode))return;
      ui.bodyExploreSimulation={};
      if(action==='body-explore-sim')ui.bodyExploreSimOpen=!ui.bodyExploreSimOpen;
      refreshBodyExplorer('[data-action="'+action+'"]');return;
    }
    if(action==='body-explore-mode'){
      const mode=btn.dataset.mode;
      if(!['measures','composition','compare'].includes(mode))return;
      ui.bodyExploreMode=mode;ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};
      refreshBodyExplorer('[data-action="body-explore-mode"][data-mode="'+mode+'"]');return;
    }
    if(action==='body-explore-view'){
      const view=btn.dataset.view;if(!['front','back'].includes(view))return;
      ui.bodyExploreView=view;
      refreshBodyExplorer('[data-action="body-explore-view"][data-view="'+view+'"]');return;
    }
    if(action==='body-explore-kind'){
      const kind=btn.dataset.kind;if(!['measures','composition'].includes(kind))return;
      ui.bodyExploreCompareKind=kind;ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};
      refreshBodyExplorer('[data-action="body-explore-kind"][data-kind="'+kind+'"]');return;
    }
    if(action==='body-explore-select'){
      const field=btn.dataset.field;
      if(BODY.FIELDS.some(f=>f.id===field))ui.bodyExploreSelected=field;
      else if(BODY.COMPOSITION_FIELDS.some(f=>f.id===field))ui.bodyExploreCompSelected=field;
      else return;
      refreshBodyExplorer('[data-action="body-explore-select"][data-field="'+field+'"]');return;
    }
    if(action==='body-explore-period'){
      const days=Number(btn.dataset.days);if(![7,30,90].includes(days))return;
      ui.evolutionPeriods.body=days;
      document.querySelectorAll('#body-explorer [data-body-disclosure]').forEach(d=>{ui.bodyExploreDisclosures[d.dataset.bodyDisclosure]=d.open;});
      const scroll=window.scrollY;render();window.scrollTo(0,scroll);
      document.querySelector('[data-action="body-explore-period"][data-days="'+days+'"]')?.focus({preventScroll:true});return;
    }
    if(action==='body-explore-weight'){
      const chart=document.getElementById('evo-weight-history');
      if(chart){ui.evolutionWeightOpen=true;chart.open=true;chart.querySelector('summary')?.focus({preventScroll:true});chart.scrollIntoView({block:'start'});}return;
    }
    if(action==='body-explore-edit'||action==='body-explore-bio'){
      ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};
      const field=btn.dataset.field,day=btn.dataset.date;
      if(action==='body-explore-edit'&&!BODY.FIELDS.some(f=>f.id===field))return;
      if(day&&(!BODY.validDate(day)||day>today()))return;
      ui.bodyOpen=true;ui.bodyView='current';ui.tab='progress';ui.evolutionView='weight';
      ui.bodyEditDate=action==='body-explore-edit'?(day||null):null;
      ui.bioOpen=action==='body-explore-bio';
      if(ui.bioOpen)ui.bioEditDate=day||null;
      render();
      const target=document.getElementById(ui.bioOpen?(BODY.BIO_FIELDS.some(f=>f.id===field)?'bio-'+field:'bio-date'):'measure-'+field);
      target?.scrollIntoView({block:'center'});target?.focus({preventScroll:true});return;
    }
    if(action==='body-open'){
      ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};
      ui.bodyOpen=true;ui.bodyView='current';ui.bodyEditDate=null;ui.tab='progress';ui.evolutionView='weight';
      render();window.scrollTo(0,0);return;
    }
    if(action==='body-back'){
      ui.bodyOpen=false;ui.bodyEditDate=null;render();window.scrollTo(0,0);return;
    }
    if(action==='body-view'){
      if(!['current','history'].includes(btn.dataset.view))return;
      ui.bodyView=btn.dataset.view;ui.bodyEditDate=null;render();return;
    }
    if(action==='body-edit'){
      if(!BODY.validDate(btn.dataset.date))return;
      ui.bodyEditDate=btn.dataset.date;ui.bodyView='current';render();
      document.querySelector('#body-measures-form')?.scrollIntoView({block:'start',behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'instant':'smooth'});return;
    }
    if(action==='bio-edit'){
      if(!BODY.validDate(btn.dataset.date))return;
      clearBioDraft();
      ui.bioEditDate=btn.dataset.date;ui.bioOpen=true;ui.bodyView='current';
      render();document.querySelector('#bio-form')?.scrollIntoView({block:'nearest'});return;
    }
    if(action==='bio-draft-clear'){
      clearBioDraft();ui.bioOpen=true;ui.bioEditDate=null;render();notify('Rascunho limpo.');return;
    }
    if(action==='bio-delete'){
      const date=btn.dataset.date;
      if(!BODY.validDate(date)||!confirm('Excluir a leitura de bioimpedância de '+dateBR(date)+'?'))return;
      const old=state.bioimpedance;
      state.bioimpedance=(old||[]).filter(item=>item.date!==date);
      if(!save()){state.bioimpedance=old;return;}
      ui.bioEditDate=null;ui.bioOpen=true;render();notify('Leitura excluída.');return;
    }
    if(action==='quick-add-open'){
      if(!ui.draft)return;
      ui.quickAddOpen=true;ui.quickAddPicked=[];ui.quickAddCardioPicked=false;ui.quickAddCardioKey='inclinada';
      render();return;
    }
    if(action==='quick-add-close'){ui.quickAddOpen=false;render();return;}
    if(action==='quick-add-catalog'){ui.quickAddOpen=false;if(ui.draft)openSessionCatalog('add',null);return;}
    if(action==='quick-add-toggle'){
      const exId=btn.dataset.ex;if(!exId)return;
      const list=Array.isArray(ui.quickAddPicked)?[...ui.quickAddPicked]:[];
      const idx=list.indexOf(exId);if(idx>=0)list.splice(idx,1);else list.push(exId);
      ui.quickAddPicked=list;render();return;
    }
    if(action==='quick-add-cardio-toggle'){ui.quickAddCardioPicked=!ui.quickAddCardioPicked;render();return;}
    if(action==='quick-add-cardio-opt'){ui.quickAddCardioKey=btn.dataset.key||'inclinada';render();return;}
    if(action==='quick-add-commit'){
      const ids=Array.isArray(ui.quickAddPicked)?ui.quickAddPicked:[];
      const addCardio=Boolean(ui.quickAddCardioPicked)&&quickAddAerobic7d().show;
      if(!ids.length&&!addCardio){ui.quickAddOpen=false;render();return;}
      let addedEx=0;
      for(const exId of ids){
        const target=F.prepareCatalog(exId,state.exercises);if(!target)continue;
        const dayGuide=CRECO?.prescription?.({exercise:target.exercise,context:catalogAdviceContext(),draft:ui.draft,strengthSessions:state.sessions,muaySessions:state.muay.sessions,settings:state.settings,today:today()});
        const res=CSESSION.prepare({draft:ui.draft,mode:'add',targetId:exId,exercise:target.exercise,dayPrescription:dayGuide});
        if(res.ok){
          if(target.isNew&&state.exercises.length<200){state.exercises.push({...target.exercise,active:false});save();}
          ui.draft=res.draft;addedEx++;
        }
      }
      if(addCardio){
        const preset=QUICK_CARDIO_PRESETS.find(p=>p.key===(ui.quickAddCardioKey||'inclinada'))||QUICK_CARDIO_PRESETS[0];
        if(!Array.isArray(ui.draft.cardio))ui.draft.cardio=[];
        ui.draft.cardio.push({type:preset.type,minutes:String(preset.minutes),avgSpeed:'',speedUnit:'kmh',distanceKm:''});
        ui.cardioOpen=true;
      }
      ui.quickAddOpen=false;ui.quickAddPicked=[];ui.quickAddCardioPicked=false;
      persistDraft();render();
      const parts=[];if(addedEx)parts.push(`${addedEx} exercício${addedEx>1?'s':''}`);if(addCardio)parts.push('cardio');
      if(parts.length)notify(`Adicionado: ${parts.join(' + ')}.`);
      return;
    }
    if(action==='catalog-session-open'){
      if(uniWorkoutUI?.hasUnsavedInput())return notify('Confirme ou limpe os valores em edição antes de continuar.');
      if(!ui.draft)return;
      openSessionCatalog(btn.dataset.mode||'add',btn.dataset.source||null);return;
    }
    if(action==='catalog-session-mode'){
      if(ui.tab!=='catalog'||catalogContext()==='browse'||!['replace','add','extra'].includes(btn.dataset.mode))return;
      ui.catalogContext=btn.dataset.mode;
      ui.catalogDetailId=null;ui.catalogConfirmId=null;
      render();window.scrollTo(0,0);return;
    }
    if(action==='catalog-return-session'){
      if(ui.tab!=='catalog'||!ui.draft)return;
      leaveSessionCatalog();return;
    }
    if(action==='catalog-energy'){
      if(!ui.draft||ui.tab!=='catalog'||catalogContext()!=='extra')return;
      const before=ui.draft.energy;
      ui.draft.energy=before==='leve'?'normal':'leve';
      if(!persistDraft()){ui.draft.energy=before;return notify('Não foi possível salvar a energia da sessão.');}
      render();return;
    }
    if(action==='training-destination'){
      const target=btn.dataset.to;
      if(!['plans','catalog'].includes(target))return;
      if(target==='plans'&&catalogContext()!=='browse'){leaveSessionCatalog();return;}
      ui.tab=target;if(target==='plans')muayMode=false;
      ui.editor=null;ui.catalogContext='browse';ui.catalogSourceId=null;
      ui.catalogDetailId=null;ui.catalogConfirmId=null;
      render();window.scrollTo(0,0);return;
    }
    if(action==='catalog-view'){
      const ex=F.options(state.exercises,null).find(item=>item.id===btn.dataset.ex);
      if(ui.tab!=='catalog'||!ex)return;
      if(!ui.catalogDetailId)ui.catalogScrollY=window.scrollY;
      ui.catalogDetailId=ex.id;
      ui.catalogConfirmId=null;
      render();window.scrollTo(0,0);
      document.getElementById('catalog-detail-heading')?.focus({preventScroll:true});return;
    }
    if(action==='catalog-back'){
      if(ui.tab!=='catalog'||!ui.catalogDetailId)return;
      const id=ui.catalogDetailId;
      ui.catalogDetailId=null;
      ui.catalogConfirmId=null;
      render();window.scrollTo(0,ui.catalogScrollY||0);
      Array.from(document.querySelectorAll('[data-action="catalog-view"]'))
        .find(item=>item.dataset.ex===id||(item.dataset.reviewIds||'').split(' ').includes(id))?.focus({preventScroll:true});return;
    }
    if(action==='catalog-intent'){
      if(ui.tab!=='catalog'||ui.catalogDetailId!==btn.dataset.ex)return;
      if(catalogContext()==='browse'){
        const current=state.exercises.find(ex=>ex.id===btn.dataset.ex);
        if(current?.active)return;
      }else{
        const check=CSESSION.canChoose({draft:ui.draft,mode:catalogContext(),
          sourceId:ui.catalogSourceId,targetId:btn.dataset.ex,
          eligibleExtraIds:catalogContext()==='extra'?eligibleExtraIds():[]});
        if(!check.ok)return notify(check.error);
      }
      ui.catalogConfirmId=btn.dataset.ex;
      render();
      document.querySelector('[data-action="catalog-confirm"]')?.focus({preventScroll:true});return;
    }
    if(action==='catalog-cancel'){
      if(ui.tab!=='catalog'||!ui.catalogConfirmId)return;
      ui.catalogConfirmId=null;
      render();document.querySelector('[data-action="catalog-intent"]')?.focus({preventScroll:true});return;
    }
    if(action==='catalog-confirm'){
      const id=btn.dataset.ex;
      if(ui.tab!=='catalog'||ui.catalogDetailId!==id||ui.catalogConfirmId!==id)return;
      if(catalogContext()!=='browse'){commitSessionCatalogChoice(id);return;}
      const current=state.exercises.find(ex=>ex.id===id);
      if(current?.active){ui.catalogConfirmId=null;render();return;}
      if(current){
        const old=current.active;current.active=true;
        if(!save()){current.active=old;return notify('Não foi possível ativar o exercício.');}
        notify('Exercício ativado no bloco '+current.group+'.');
      }else{
        if(state.exercises.length>=200)return notify('Limite de exercícios atingido.');
        const found=F.prepareCatalog(id,state.exercises);
        if(!found?.isNew)return;
        const added={...found.exercise,active:true};
        state.exercises.push(added);
        if(!save()){state.exercises.pop();return notify('Não foi possível adicionar o exercício.');}
        notify('Exercício incluído na ficha do bloco '+added.group+'.');
      }
      ui.catalogConfirmId=null;render();return;
    }
    if(action==='catalog-edit-in-plan'){
      if(ui.tab!=='catalog'||ui.catalogDetailId!==btn.dataset.ex)return;
      const ex=state.exercises.find(item=>item.id===btn.dataset.ex);
      if(!ex?.active)return;
      ui.plan=ex.group;ui.tab='plans';muayMode=false;
      ui.catalogDetailId=null;ui.catalogConfirmId=null;
      ui.editor={id:ex.id};
      render();window.scrollTo(0,0);return;
    }
    if(action==='catalog-more'){
      if(ui.tab!=='catalog'||ui.catalogDetailId)return;
      ui.catalogLimit=Math.min(ui.catalogLimit+12,240);
      filterCatalogDOM();return;
    }
    if(action==='catalog-filter'){
      if(!['all','S','BR','BI','TR','AB','A','B','C','D'].includes(btn.dataset.group))return;
      ui.catalogGroup=btn.dataset.group;ui.catalogStyle='all';ui.catalogLimit=12;render();return;
    }
    if(action==='catalog-style'){
      if(ui.tab!=='catalog'||ui.catalogGroup!=='S'||!['all','easy','home','machine','free'].includes(btn.dataset.style))return;
      ui.catalogStyle=btn.dataset.style;ui.catalogLimit=12;render();return;
    }
    if(action==='catalog-body-toggle'){
      ui.catalogMuscleOpen=!ui.catalogMuscleOpen;render();return;
    }
    if(action==='catalog-body-view'){
      if(['front','back'].includes(btn.dataset.view)){ui.catalogMuscleView=btn.dataset.view;render();}
      return;
    }
    if(action==='catalog-muscle-role'){
      if(['all','primary','secondary'].includes(btn.dataset.role)){ui.catalogMuscleRole=btn.dataset.role;ui.catalogLimit=12;render();}
      return;
    }
    if(action==='catalog-clear-muscle'){
      ui.catalogMuscle=null;ui.catalogMuscleRole='all';ui.catalogLimit=12;render();return;
    }
    if(action==='catalog-clear-search'){
      ui.catalogSearch='';ui.catalogLimit=12;render();return;
    }
    if(action==='catalog-star'){
      const id=btn.dataset.ex,starred=!catalogStars.has(id);
      if(starred)catalogStars.add(id);else catalogStars.delete(id);
      btn.setAttribute('aria-pressed',String(starred));
      btn.textContent=starred?'★ Remover dos favoritos':'☆ Favoritar neste aparelho';
      try{localStorage.setItem('forja.catalog.stars.v1',JSON.stringify([...catalogStars]));}
      catch{notify('Favoritos disponíveis apenas nesta sessão.');}
      return;
    }
    if(action==='catalog-clear-filters'){
      ui.shelf='';ui.gear='';
      ui.catalogMuscle=null;ui.catalogMuscleRole='all';ui.catalogSearch='';ui.catalogLimit=12;render();return;
    }
    if(action==='anatomy-panel-toggle'){
      const id=btn.dataset.ex;
      ui.anatomyOpen=ui.anatomyOpen||{};
      ui.anatomyOpen[id]=!ui.anatomyOpen[id];
      render();return;
    }
    if(action==='inline-swap-toggle'){
      const id=btn.dataset.ex;
      if(!ui.inlineSwapOpen)ui.inlineSwapOpen={};
      ui.inlineSwapOpen[id]=!ui.inlineSwapOpen[id];
      render();return;
    }
    if(action==='inline-swap-pick'){
      const oldId=btn.dataset.old, newId=btn.dataset.new;
      if(!ui.draft||!oldId||!newId||oldId===newId)return;
      const oldEntry=ui.draft.entries[oldId];
      if(!oldEntry)return;
      if(F.hasRecordedReps(oldEntry))return notify('Já existem séries registradas. Revise ou limpe antes de substituir.');
      if(hasSideSeries(oldEntry))return notify('Revise os registros por lado antes de substituir este exercício.');
      if(Object.hasOwn(ui.draft.entries,newId)||(ui.draft.skipped||[]).some(s=>s.id===newId))
        return notify('Este exercício já pertence à sessão ou foi retirado.');
      const prepared=F.prepareCatalog(newId,state.exercises);
      if(!prepared?.exercise)return notify('Exercício não encontrado.');
      const oldName=exerciseFor(oldId)?.name||oldId;
      if(!confirm('Substituir "'+oldName+'" por "'+prepared.exercise.name+'" neste treino?'))return;
      let addedNew=false;
      if(prepared.isNew){
        if(state.exercises.length>=200)return notify('O catálogo pessoal atingiu o limite de exercícios.');
        state.exercises.push({...prepared.exercise,active:false});
        if(!save()){state.exercises.pop();return notify('Não foi possível salvar o novo exercício.');}
        addedNew=true;
      }
      const newEx=prepared.exercise;
      const count=Math.max(1,Math.min(12,newEx.sets||oldEntry.sets?.length||3));
      const seeded=seedSets(newEx);
      const newSets=Array.from({length:count},(_,i)=>seeded[i]?copy(seeded[i]):{load:SETS.allowsZero(newEx)?0:'',reps:'',rir:'',warmup:false});
      if(newSets[0]&&(oldEntry.sets?.[0]?.warmup||seeded[0]?.warmup))newSets[0].warmup=true;
      const newEntry={id:newEx.id,sets:newSets,pain:''};
      const prevDraft=copy(ui.draft);
      const prevFocused=ui.focusedExercise;
      const prevFocusedSet=ui.focusedSetByExercise?.[oldId];
      const prevFullOpen=ui.fullExerciseOpen?.[oldId];
      const rebuilt={};
      for(const [k,v] of Object.entries(ui.draft.entries)){rebuilt[k===oldId?newEx.id:k]=k===oldId?newEntry:v;}
      ui.draft.entries=rebuilt;
      if(Array.isArray(ui.draft.plannedIds))ui.draft.plannedIds=ui.draft.plannedIds.map(id=>id===oldId?newEx.id:id);
      if(Array.isArray(ui.draft.addedIds)&&!ui.draft.addedIds.includes(newEx.id))ui.draft.addedIds.push(newEx.id);
      if(Array.isArray(ui.draft.bisets))ui.draft.bisets=ui.draft.bisets.map(pair=>Array.isArray(pair)?pair.map(id=>id===oldId?newEx.id:id):pair);
      if(ui.focusedExercise===oldId)ui.focusedExercise=newEx.id;
      if(ui.focusedSetByExercise)delete ui.focusedSetByExercise[oldId];
      if(ui.fullExerciseOpen?.[oldId]){delete ui.fullExerciseOpen[oldId];ui.fullExerciseOpen[newEx.id]=true;}
      if(ui.inlineSwapOpen)delete ui.inlineSwapOpen[oldId];
      if(!persistDraft()){
        ui.draft=prevDraft;
        ui.focusedExercise=prevFocused;
        if(prevFocusedSet!==undefined&&ui.focusedSetByExercise)ui.focusedSetByExercise[oldId]=prevFocusedSet;
        if(prevFullOpen&&ui.fullExerciseOpen){delete ui.fullExerciseOpen[newEx.id];ui.fullExerciseOpen[oldId]=true;}
        if(addedNew){state.exercises.pop();save();}
        return notify('Não foi possível salvar a substituição.');
      }
      render();notify('Substituído por '+newEx.name);return;
    }
    if(action==='exercise-memo'){
      const panel=btn.closest('.t1-exercise-actions').querySelector('.exercise-memo');
      const show=panel.hidden;
      ui.exerciseNotesOpen[btn.dataset.ex]=show;
      panel.hidden=!show;
      btn.setAttribute('aria-expanded',String(show));
      const field=panel.querySelector('textarea');
      btn.classList.toggle('has-note',!!field.value.trim());
      if(show)field.focus();
      return;
    }
    if(action==='flex-withdraw'){
      if(btn.dataset.confirm==='1'){
        const exName=exerciseFor(btn.dataset.ex)?.name||btn.dataset.ex;
        if(!confirm('Tem certeza que deseja retirar "'+exName+'" deste treino?'))return;
      }
      const choice=ui.draft?.extraChoice;
      const result=F.withdraw(ui.draft,btn.dataset.ex);
      if(result.error)return notify(result.error);
      if(choice?.kind==='exercise'&&choice.id===btn.dataset.ex)delete ui.draft.extraChoice;
      if(!persistDraft())return notify('Não foi possível salvar a alteração.');
      render();return;
    }
    if(action==='flex-restore'){
      if(!F.restore(ui.draft,btn.dataset.ex))return;
      if(!persistDraft())return notify('Não foi possível salvar a alteração.');
      render();return;
    }
    if(action==='dose-add-one'){
      if(!ui.draft||ui.draft.extraChoice)return;
      const ex=exerciseFor(btn.dataset.ex),en=ui.draft.entries[btn.dataset.ex];
      if(!ex||!en||en.sets.length>=12)return notify('Não é possível adicionar outra série neste exercício.');
      const decision=DOSE.analyze({strengthSessions:state.sessions,muaySessions:state.muay.sessions,
        exercises:state.exercises,draft:ui.draft,settings:state.settings,today:today()});
      if(!decision.candidates.some(candidate=>candidate.exerciseId===ex.id))
        return notify('A sugestão já não se aplica aos dados atuais da sessão.');
      en.sets.push({load:'',reps:'',rir:'',warmup:false});
      ui.draft.extraChoice={kind:'set',id:ex.id};
      if(!persistDraft()){en.sets.pop();delete ui.draft.extraChoice;return notify('Não foi possível salvar a nova série.');}
      render();notify('Série opcional adicionada em branco. Só contará após ser realizada.');return;
    }
    if(action==='calendar-shift'){
      const shift=Number(btn.dataset.delta);
      if(![-1,1].includes(shift))return;
      ui.calendarMonth=CAL.shiftMonth(ui.calendarMonth,shift);
      ui.calendarDay=null;render();
      document.getElementById('training-calendar')?.scrollIntoView({block:'start'});
      return;
    }
    if(action==='calendar-today'){
      ui.calendarMonth=today().slice(0,7);ui.calendarDay=null;
      render();document.getElementById('training-calendar')?.scrollIntoView({block:'start'});return;
    }
    if(action==='week-day'){
      const date=btn.dataset.date;
      if(!CAL.validDay(date)||date>today())return;
      ui.calendarDay=date;ui.calendarMonth=date.slice(0,7);ui.historyCalendarOpen=true;
      ui.tab='history';ui.historyFilter='all';render();
      const selected=document.getElementById('calendar-selected-heading');
      if(selected){selected.tabIndex=-1;selected.focus({preventScroll:true});selected.scrollIntoView({block:'center'});}
      return;
    }
    if(action==='calendar-clear'){
      ui.calendarDay=null;render();
      document.querySelector('.history-calendar-fold > summary')?.focus();return;
    }
    if(action==='calendar-select'){
      const date=btn.dataset.day;
      if(!CAL.validDay(date)||date.slice(0,7)!==ui.calendarMonth)return;
      ui.calendarDay=ui.calendarDay===date?null:date;
      render();
      const target=ui.calendarDay?document.getElementById('calendar-selected-heading'):document.querySelector(`[data-action="calendar-select"][data-day="${date}"]`);
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:ui.calendarDay?'center':'nearest'});
      return;
    }
    if(action==='history-edit'){startHistoryEdit(btn.dataset.id);return;}
    if(action==='history-volume'){
      event?.preventDefault();
      const info=btn.closest('summary').querySelector('.lift-explanation');
      info.hidden=!info.hidden;
      btn.setAttribute('aria-expanded',String(!info.hidden));
      return;
    }
    if(action==='history-repeat'){repeatWorkout(btn.dataset.id);return;}
    if(action==='history-delete'){deleteHistoryRecord(btn.dataset.id);return;}
    if(action==='plan-metrics'){showPlanMetrics();return;}
    const currentAccount=()=>cloudSync?.getSnapshot?.()?.user?.uid;
    function setActiveTemplate(nextId,expectedUid){
      if(loadFailure)return {ok:false,message:'Dados protegidos. Exporte um backup antes de alterar fichas.'};
      if(expectedUid!==currentAccount())return {ok:false,message:'A conta foi alterada. Reabra Minhas fichas.'};
      if(hasAnyActiveDraft())return {ok:false,message:'Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.'};
      if(nextId!==null&&(!Array.isArray(state.customTemplates)||!state.customTemplates.some(t=>t?.id===nextId)))
        return {ok:false,message:'Ficha não encontrada em Minhas fichas.'};
      const previous=state;
      const next={...state};
      if(nextId===null)delete next.activeTemplateId;
      else next.activeTemplateId=nextId;
      state=next;
      if(!save()){state=previous;return {ok:false,message:'Não foi possível salvar neste aparelho. O estado anterior foi mantido.'};}
      ui.activeTemplateBlock=null;
      render();
      return {ok:true};
    }
    function openTemplates(focusId=null){
      if(loadFailure)return notify('Dados antigos protegidos. Exporte um backup antes de abrir Minhas fichas.');
      const uid=currentAccount();
      const tempActive=resolveEffectivePlan(today())?.source==='temporary'?state.planLibrary?.temporary:null;
      window.ForjaTemplates.open(state.exercises,startModel,state.customTemplates,(templates,nextActiveId)=>{
        if(loadFailure||uid!==currentAccount())return false;
        if(!window.ForjaTemplates.valid(templates,state.exercises))return false;
        const previous=state;
        const nextTombstones=window.ForjaTemplates.recordDeletions?
          window.ForjaTemplates.recordDeletions(state.customTemplates||[],templates,state.templateTombstones||[]):
          (state.templateTombstones||[]);
        const aliveIds=new Set(templates.map(t=>t.id));
        const nextConflicts=(Array.isArray(state.templateConflicts)?state.templateConflicts:[]).filter(c=>aliveIds.has(c.id)&&!previous.customTemplates?.some(p=>p.id===c.id&&JSON.stringify(p)!==JSON.stringify(templates.find(t=>t.id===c.id))));
        const next={...state,customTemplates:templates};
        if(nextTombstones.length)next.templateTombstones=nextTombstones;
        else delete next.templateTombstones;
        if(nextConflicts.length)next.templateConflicts=nextConflicts;
        else delete next.templateConflicts;
        if(nextActiveId!==undefined){
          if(nextActiveId===null)delete next.activeTemplateId;
          else if(templates.some(t=>t?.id===nextActiveId))next.activeTemplateId=nextActiveId;
          else return false;
        }else if(next.activeTemplateId&&!templates.some(t=>t?.id===next.activeTemplateId)){
          delete next.activeTemplateId;
        }
        state=next;
        if(save()){if(nextActiveId===null)ui.activeTemplateBlock=null;render();return true;}
        state=previous;return false;
      },{
        focusId,
        activeId:state.activeTemplateId||null,
        temporaryActive:tempActive,
        hasDraft:hasAnyActiveDraft,
        onActivate:id=>setActiveTemplate(id,uid),
        onDeactivate:()=>setActiveTemplate(null,uid)
      });
    }
    if(action==='model-open'){openTemplates();return;}
    if(action==='active-template-select'){ui.activeTemplateBlock=btn.dataset.block;render();return;}
    if(action==='active-template-edit'){openTemplates(btn.dataset.id||state.activeTemplateId||null);return;}
    if(action==='active-template-start'){
      const tpl=activeCustomTemplate();
      if(!tpl)return notify('Nenhuma ficha personalizada ativa.');
      const blk=tpl.blocks.find(b=>b.id===btn.dataset.block)||tpl.blocks[0];
      startModel(tpl,blk);
      return;
    }
    if(action==='active-template-clear'){
      const tpl=activeCustomTemplate();
      if(!tpl)return;
      if(hasAnyActiveDraft())return notify('Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.');
      if(!confirm('Voltar para a ficha habitual? «'+tpl.name+'» continuará salva em Minhas fichas.'))return;
      const res=setActiveTemplate(null,currentAccount());
      if(!res.ok)return notify(res.message);
      notify('Aba Treinos voltou para a ficha habitual.',true);
      return;
    }
    if(action==='free-start'){startFreeWorkout(btn.dataset.origin||'');return;}
    if(action==='free-expand'&&FREE.isEditor(ui.draft)){ui.freeAll=!ui.freeAll;render();return;}
    if(action==='free-add'&&FREE.isEditor(ui.draft)){
      const found=F.prepareCatalog(btn.dataset.ex,[...state.exercises,...(ui.draft.editExercises||[])]);
      if(!found)return notify('Exercício não encontrado no catálogo.');
      addFreeExercise(found.exercise,found.isNew);return;
    }
    if(action==='free-custom-add'&&FREE.isEditor(ui.draft)){
      const name=document.getElementById('free-custom-name')?.value||'';
      const bodyweight=document.getElementById('free-custom-mode')?.value==='bodyweight';
      const result=FREE.custom(name,bodyweight);
      if(result.error)return notify(result.error);
      addFreeExercise(result.exercise,true);return;
    }
    if(action==='free-remove'&&FREE.isEditor(ui.draft)){
      const editing=FREE.isHistoryEdit(ui.draft);
      if(editing&&!confirm('Retirar este exercício e todas as suas séries deste registro? O original só muda ao salvar.'))return;
      const result=FREE.remove(ui.draft,btn.dataset.ex,editing);
      if(result.error)return notify(result.error);
      const old=ui.draft;ui.draft=result.draft;
      if(!persistDraft()){ui.draft=old;return notify('Não foi possível salvar a retirada do exercício.');}
      render();return;
    }
    if(action==='open-muay'){muayMode=true;ui.tab='plans';ui.editor=null;render();window.scrollTo(0,0);return;}
    if(action==='mode-muay'){muayMode=true;ui.tab='plans';ui.editor=null;ui.catalogContext='browse';ui.catalogSourceId=null;ui.catalogDetailId=null;ui.catalogConfirmId=null;render();window.scrollTo(0,0);return;}
    if(action==='mode-strength'){muayMode=false;render();return;}
    if(action==='muay-visual-open'){
      const row=M.homeDrill(btn.dataset.drill);
      if(!window.ForjaMuayVisuals?.open(row,btn))notify('Demonstração indisponível neste navegador.');
      return;
    }
    if(action==='muay-home-start'){
      if(state.muay.draft)return notify('Conclua ou descarte o rascunho de Muay Thai antes de escolher outra ficha.');
      const draft=M.homeDraft(today(),btn.dataset.plan);
      if(!draft)return notify('Ficha de casa não encontrada.');
      state.muay.draft=draft;muayMode=true;ui.tab='plans';
      if(!save()){state.muay.draft=null;return notify('Não foi possível iniciar o treino.');}
      render();window.scrollTo(0,0);return;
    }
    if(action==='muay-bag-add'){
      const d=state.muay.draft;
      if(d?.place!=='casa')return;
      if(d.activities.length>=30)return notify('Limite de 30 blocos por sessão.');
      const item=M.pendingBag();
      if(!item)return notify('Confira os rounds e a duração.');
      d.activities.push(item);
      if(!save()){d.activities.pop();return notify('Não foi possível registrar a sequência.');}
      M.clearBag();render();return;
    }
    if(action==='muay-home-log'){
      const draft=state.muay.draft;
      const result=M.homeActivity(draft,btn.dataset.drill,btn.dataset.complete==='yes');
      if(result.error)return notify(result.error);
      draft.activities.push(result.activity);
      if(!save()){draft.activities.pop();return notify('Não foi possível registrar esta atividade.');}
      const scroll=window.scrollY;render();
      const row=[...document.querySelectorAll('[data-muay-activity]')].find(el=>el.dataset.muayActivity===result.activity.id);
      if(btn.dataset.complete==='no'){
        row?.scrollIntoView({block:'center'});row?.querySelector('[data-muay-prop="quantity"]')?.focus({preventScroll:true});
      }else{window.scrollTo(0,scroll);notify('Dose registrada. Você pode ajustá-la em O que você fez?');}
      return;
    }
    if(action==='muay-select-place'){
      ui.muaySelectedPlace=btn.dataset.place==='academia'?'academia':'casa';
      render();return;
    }
    if(action==='muay-start'){
      if(state.muay.draft)return notify('Já existe um rascunho em andamento.');
      state.muay.draft=M.draft(today(),btn.dataset.place);
      if(!save()){state.muay.draft=null;return notify('Não foi possível iniciar o treino.');}
      render();return;
    }
    if(['muay-quick-mode','muay-quick-choice','muay-combo-add','muay-combo-remove','muay-quick-add'].includes(action)){
      const draft=state.muay.draft,quick=draft?.place==='academia'?draft.quick:null;
      if(!quick)return;
      const before=copy(quick);
      if(action==='muay-quick-mode'){
        if(!Object.hasOwn(M.QUICK_MODES,btn.dataset.value))return;
        if(quick.mode!==btn.dataset.value){delete quick.target;delete quick.loadKg;}
        quick.mode=btn.dataset.value;
      }else if(action==='muay-quick-choice'){
        const field=btn.dataset.quickField,value=btn.dataset.value;
        const catalogs={target:{pads:1,air:1,bag:1},movement:M.QUICK_MOVEMENTS,limb:M.QUICK_LIMBS,
          preset:{20:1,50:1,ladder:1,ladderDesc:1,ladderCumulative:1,custom:1},exchange:M.SPARRING_EXCHANGE,
          rules:M.SPARRING_RULES,contact:M.SPARRING_CONTACT};
        if(!Object.hasOwn(catalogs[field]||{},value))return;
        if(field==='movement'&&quick.movement!==value){delete quick.target;delete quick.loadKg;}
        if(field==='target'&&value!=='air')delete quick.loadKg;
        quick[field]=value;
        if(field==='movement'){
          if(M.bilateral(value))quick.limb='bilateral';
          else if(quick.limb==='bilateral')quick.limb='both';
        }
        if(field==='preset'&&['20','50'].includes(value))quick.quantity=value;
      }else if(action==='muay-combo-add'){
        if(!Object.hasOwn(M.COMBO_STRIKES,btn.dataset.value)||quick.combo.length>=12)return;
        quick.combo.push(btn.dataset.value);
      }else if(action==='muay-combo-remove'){
        const index=Number(btn.dataset.index);
        if(!Number.isInteger(index)||index<0||index>=quick.combo.length)return;
        quick.combo.splice(index,1);
      }else{
        if(draft.activities.length>=30)return notify('Limite de 30 blocos por sessão.');
        if(!checkMuayLoads())return;
        const prepared=M.quickActivity(quick);
        if(prepared.error)return notify(prepared.error);
        draft.activities.push(prepared.activity);
        delete quick.loadKg;delete quick.target;
        if(!save()){draft.activities.pop();draft.quick=before;return notify('Não foi possível salvar este bloco.');}
        renderAcademyUpdate(btn,true);return;
      }
      if(!save()){draft.quick=before;return notify('Não foi possível atualizar o registro.');}
      renderAcademyUpdate(btn);return;
    }
    if(action==='muay-preset' || action==='muay-custom'){
      const d=state.muay.draft;
      if(!d||d.activities.length>=30)return notify('Limite de 30 exercícios por sessão.');
      const preset=action==='muay-preset'?M.PRESETS[Number(btn.dataset.preset)]:null;
      if(action==='muay-preset'&&!preset)return;
      d.activities.push(M.activity(preset?.name||'',preset?.unit||'reps',preset||{}));save();render();return;
    }
    if(action==='muay-remove'){
      const d=state.muay.draft;if(!d)return;
      const previous=d.activities;d.activities=previous.filter(a=>a.id!==btn.dataset.id);
      if(!save()){d.activities=previous;return notify('Não foi possível remover a atividade.');}
      if(d.place==='academia'&&d.quick)renderAcademyUpdate(btn);else render();return;
    }
    if(action==='muay-finish'){
      if(!checkMuayLoads())return;
      const d=state.muay.draft;if(!d)return;
      const finalRes=M.finishDraft(d,today());if(finalRes.error)return notify(finalRes.error);
      let original=null;
      if(d.editingId){
        const index=state.muay.sessions.findIndex(x=>x.id===d.editingId);
        if(index<0)return notify('Registro original não encontrado.');
        original=state.muay.sessions[index];
        finalRes.session.timestamp=original.timestamp;
        state.muay.sessions[index]=finalRes.session;
      }else state.muay.sessions.push(finalRes.session);
      state.muay.draft=null;
      if(!save()){state.muay.draft=d;if(d.editingId){state.muay.sessions=state.muay.sessions.map(s=>s.id===d.editingId?original:s);}else state.muay.sessions.pop();return;}
      ui.tab='history';ui.historyFilter='all';ui.calendarDay=null;render();notify('Treino de Muay Thai salvo.');
      if(!d.editingId)askAfterWorkout(finalRes.session,true);
      return;
    }
    if(action==='muay-cancel')return confirmWorkoutDiscard(true);
    if(action==='muay-edit'){
      const record=state.muay.sessions.find(x=>x.id===btn.dataset.id);
      if(!record)return;
      if(state.muay.draft && !confirm('Substituir o rascunho atual?'))return;
      state.muay.draft=M.draftFromSession(record);muayMode=true;ui.tab='plans';save();render();return;
    }
    if(action==='muay-delete'){
      if(!confirm('Excluir permanentemente este registro de Muay Thai?'))return;
      const backup=state.muay.sessions;
      state.muay.sessions=backup.filter(x=>x.id!==btn.dataset.id);
      if(!save()){state.muay.sessions=backup;return;}render();notify('Registro excluído.');return;
    }
    if(action==='navigate') {
      const available=resolveEffectivePlan()?.blocks;
      if(btn.dataset.to==='plans'&&available?.length&&!available.some(b=>b.id===ui.plan))ui.plan=available[0].id;
      ui.tab=btn.dataset.to;if(ui.tab==='plans')muayMode=false;ui.editor=null;ui.nutritionOpen=false;ui.catalogContext='browse';ui.catalogSourceId=null;ui.catalogDetailId=null;ui.catalogConfirmId=null;render();window.scrollTo(0,0);}
    else if(action==='select-plan') {ui.manualPlan=true;ui.planRegion=null;ui.plan=btn.dataset.plan;render();}
    else if(action==='start') startWorkout(btn.dataset.plan);
    else if(action==='add-set') {const en=ui.draft?.entries[btn.dataset.ex];if(en && en.sets.length<12){en.sets.push(currentMode(en)==='unilateral'?nextSeries(editExerciseFor(en.id),'unilateral',en.sets.filter(SETS.paired).length):{load:SETS.allowsZero(en)?0:'',reps:'',rir:'',warmup:false});if(en.sets.slice(0,-1).every(s=>SETS.normalizeSeries(s,en)))ui.focusedSetByExercise[en.id]=en.sets.length-1;if(!ui.setFeedbackByEx)ui.setFeedbackByEx={};clearTimeout(ui.setFeedbackByEx[en.id]?.timer);const tid=setTimeout(()=>{if(ui.setFeedbackByEx?.[en.id]?.timer===tid){delete ui.setFeedbackByEx[en.id];render();}},2600);ui.setFeedbackByEx[en.id]={kind:'add',text:'Série '+en.sets.length+' adicionada',timer:tid};persistDraft();render();}}
    else if(action==='remove-set'){const en=ui.draft?.entries[btn.dataset.ex];if(en && en.sets.length>1){
      if((FREE.isHistoryEdit(ui.draft)||SETS.started(en.sets.at(-1)))&&!confirm('Retirar a última série deste registro?'))return;
      en.sets.pop();delete en.nextMode;
      if(ui.draft.extraChoice?.kind==='set'&&ui.draft.extraChoice.id===btn.dataset.ex &&
        en.sets.length===Number(exerciseFor(btn.dataset.ex)?.sets))delete ui.draft.extraChoice;
      if(!ui.setFeedbackByEx)ui.setFeedbackByEx={};clearTimeout(ui.setFeedbackByEx[en.id]?.timer);const tid=setTimeout(()=>{if(ui.setFeedbackByEx?.[en.id]?.timer===tid){delete ui.setFeedbackByEx[en.id];render();}},2600);ui.setFeedbackByEx[en.id]={kind:'remove',text:'Última série removida · restam '+en.sets.length,timer:tid};
      persistDraft();render();
    }}
    else if(action==='toggle-warmup'){const set=ui.draft?.entries[btn.dataset.ex]?.sets[Number(btn.dataset.index)];if(set?.drops?.length)return notify('Remova os drops antes de mudar o tipo da série.');if(set){ui.focusedSetByExercise[btn.dataset.ex]=Number(btn.dataset.index);if(!set.warmup&&!set.failure){set.warmup=true;set.failure=false;}else if(set.warmup){set.warmup=false;set.failure=true;}else{set.warmup=false;set.failure=false;}persistDraft();render();}}
    else if(action==='apply-reco'){
      const ex=exerciseFor(btn.dataset.ex), en=ui.draft?.entries[btn.dataset.ex];
      if(!ex||!en||hasSideSeries(en))return;
      const rec=E.recommend(ex,state.sessions);
      if(rec.level==='increase'){
        const work=en.sets.filter(s=>!s.warmup&&!SETS.paired(s)&&!SETS.started(s));const heaviest=work.reduce((best,s)=> Number(s.load)>=Number(best?.load??-1)?s:best,null);
        if(!heaviest)return notify('Não há série bilateral pendente para aplicar a carga.');
        if(heaviest) {heaviest.load=rec.next;persistDraft();render();notify('Carga sugerida aplicada à série mais pesada. Ajuste conforme sua execução.');}
      }
    }
    else if(action==='finish'&&ui.draft){
      if(FREE.isHistoryEdit(ui.draft))finishWorkout();
      else confirmWorkoutFinish();
    }
    else if(action==='evo-view'){
      openProgress(btn.dataset.view,{focusTab:true});return;
    }
    else if(action==='evo-volume-days'){
      const days=Number(btn.dataset.days);
      if(![7,30,90].includes(days))return;
      ui.evolutionVolumeDays=days;
      if(document.querySelector('.muscle-map-card'))refreshMuscleMap();else render();
      return;
    }
    else if(action==='evo-cond-mode'){
      const mode=btn.dataset.mode;
      if(!['treadmill','muay'].includes(mode))return;
      ui.evolutionCondMode=mode;
      render();
      return;
    }
    else if(action==='evo-period'){
      const kind=btn.dataset.kind,days=Number(btn.dataset.days);
      if(!['nutrition','energy','macros','average','cardio','muayHome','body'].includes(kind)||![7,30,90].includes(days))return;
      if(kind==='nutrition'){
        ui.evolutionPeriods.energy=ui.evolutionPeriods.macros=ui.evolutionPeriods.average=days;
        render();return;
      }
      ui.evolutionPeriods[kind]=days;
      if(kind!=='body'){render();return;}
      ui.evolutionWeightOpen=!!document.getElementById('evo-weight-history')?.open;
      document.querySelectorAll('#body-explorer [data-body-disclosure]').forEach(d=>{ui.bodyExploreDisclosures[d.dataset.bodyDisclosure]=d.open;});
      const scroll=window.scrollY;render();window.scrollTo(0,scroll);
      document.querySelector('[data-action="evo-period"][data-kind="'+kind+'"][data-days="'+days+'"]')?.focus({preventScroll:true});return;
    }
    else if(action==='evo-weight-more'){
      ui.evolutionWeightLimit=Math.min(100,ui.evolutionWeightLimit+10);render();return;
    }
    else if(action==='evo-add-weight'){
      const hist=document.getElementById('evo-weight-history');
      if(hist)hist.open=true;
      const editor=document.getElementById('evo-weight-editor');
      if(editor)editor.open=!editor.open||true;
      editor?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'instant':'smooth',block:'nearest'});
      document.getElementById('new-weight')?.focus({preventScroll:true});return;
    }
    else if(action==='progress-steps-days'){
      const days=Number(btn.dataset.days);if(![7,14,28].includes(days))return;
      ui.progressStepDays=days;render();return;
    }
    else if(action==='strength-group') {
      const group = btn.dataset.group;
      if (!DATA.rotation.includes(group)) return;
      ui.progressRadarOpen=true;
      ui.strengthGroup = ui.strengthGroup === group ? null : group;
      ui.strengthExercise = null;
      render();
      if (ui.strengthGroup) document.getElementById('strength-group-details')?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'instant':'smooth', block:'start'});
    }
    else if(action==='strength-exercise') {
      const ex = exerciseFor(btn.dataset.ex);
      if (!ex || ex.group !== ui.strengthGroup) return;
      ui.progressRadarOpen=true;ui.strengthExercise = ex.id;
      render();
      document.getElementById('strength-exercise-panel')?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'instant':'smooth', block:'nearest'});
    }
    else if(action==='strength-close') {
      ui.progressRadarOpen=true;ui.strengthGroup = null; ui.strengthExercise = null;
      render();
      document.getElementById('strength-radar-title')?.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'instant':'smooth',block:'start'});
    }
    else if(action==='resume'){if(ui.draft){ui.tab='plans';
      if(DATA.rotation.includes(ui.draft.planId))ui.plan=ui.draft.planId;
      muayMode=false;render();window.scrollTo(0,0);}}
    else if(action==='cancel')return confirmWorkoutDiscard();
    else if(action==='plan-notice'){
      btn.setAttribute('aria-expanded',String(btn.getAttribute('aria-expanded')!=='true'));
    }
    else if(action==='edit-ex'){if(btn.closest('#plan-editor'))ui.planEditorReturn=ui.plan;ui.tab='plans';ui.editor={id:btn.dataset.ex};render();window.scrollTo(0,0);}
    else if(action==='add-ex'){if(btn.closest('#plan-editor'))ui.planEditorReturn=ui.plan;ui.editor={id:null,group:btn.dataset.plan};render();window.scrollTo(0,0);}
    else if(action==='exit-editor'){ui.editor=null;render();}
    else if(action==='save-knee')saveKnee(btn.dataset.id);
    else if(action==='export-json')exportJSON();
    else if(action==='export-ai')exportForAI();
    else if(action==='import-health')document.getElementById('import-health-file').click();
    else if(action==='export-csv')exportCSV();
    else if(action==='import-json')document.getElementById('import-file').click();
    else if(action==='enable-unilateral'){
      const id=btn.dataset.ex,ex=exerciseFor(id),en=ui.draft?.entries?.[id];
      if(!ex||!en||!uniStorage||!uniWorkoutUI)return notify('Registro por lado indisponível sem trava exclusiva.');
      if(uniWorkoutUI.hasUnsavedInput())return notify('Confirme ou limpe os valores ainda em edição antes de continuar.');
      if(hasSideSeries(en))return;
      if(en.sets.some(s=>SETS.performed(s,ex)))return notify('Não é possível converter um exercício que já possui séries preenchidas.');
      const rawVar=String(ex.equipment||ex.id||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
      const variant=rawVar||'padrao';
      if(!variant)return;
      const prep=uniUIAPI.prepareEntry(en,ex,variant,en.sets.length||ex.sets||3,true);
      if(!prep.ok)return notify('Este exercício não aceita registro por lado neste formato ('+prep.error+').');
      let snap=ensureUniSnap();
      if(!snap.ok)return notify('Armazenamento indisponível ('+snap.error+').');
      const savedAt=new Date().toISOString();
      if(!snap.draft){
        const candidateDraft={version:2,savedAt,draft:{...copy(ui.draft),entries:{...copy(ui.draft.entries),[id]:prep.entry}}};
        const res=uniStorage.begin(snap.raw,candidateDraft,true);
        if(!res.ok)return notify('Não foi possível iniciar o editor unilateral ('+res.error+').');
      }else{
        const candidateDraft={version:2,savedAt,draft:{...copy(ui.draft),entries:{...copy(ui.draft.entries),[id]:prep.entry}}};
        const res=uniStorage.begin(snap.raw,candidateDraft,true);
        if(!res.ok){
          // Try appendSide when adding to an in-progress workout without replacing existing entry
          const slots=Array.from({length:en.sets.length||ex.sets||3},(_,i)=>'slot-'+(i+1));
          const appRes=uniStorage.appendSide(snap.raw,{exerciseId:id,variantKey:variant.trim(),slotIds:slots,savedAt},true);
          if(!appRes.ok)return notify('Não foi possível ativar o editor unilateral ('+res.error+').');
        }
      }
      const after=uniStorage.snapshot();
      state=after.state;ui.draft=after.draft.draft;ui.draftSavedAt=after.draft.savedAt;ui.draftSaveOk=true;ui.fullExerciseOpen[id]=true;
      render();notify('Editor unilateral ativado para '+ex.name+'.');return;
    }
    else if(action==='save-base-order'||action==='fa2-save-habitual'||action==='fa2-save-temporary'||action==='fa2-clear-temporary'){
      if(!uniStorage||!planStoreAPI)return notify('Persistência de fichas indisponível.');
      if(ui.draft)return notify('Conclua ou descarte o treino em andamento antes de alterar a ficha.');
      const snap=ensureUniSnap();if(!snap.ok)return notify('Snapshot indisponível ('+snap.error+').');
      const activeBlocks=DATA.rotation.map(g=>({id:g,title:'Treino '+g,exerciseIds:state.exercises.filter(e=>e.group===g&&e.active!==false).map(e=>e.id)})).filter(b=>b.exerciseIds.length>0);
      if(!activeBlocks.length)return notify('Nenhuma ficha ativa para salvar.');
      const cur=state.planLibrary||{version:1,base:activeBlocks,temporary:null};
      let nextLib;
      if(action==='save-base-order'){
        const ids=Array.from(document.querySelectorAll('#habitual-order [data-order-id]'),r=>r.dataset.orderId);
        const prev=cur.base.find(b=>b.id===ui.plan)?.exerciseIds;
        if(!prev||prev.length!==ids.length||new Set(ids).size!==ids.length||ids.some(id=>!prev.includes(id)))return notify('Reabra a ficha para conferir a ordem.');
        if(!confirm('Salvar a nova ordem do bloco '+ui.plan+' na ficha habitual?'))return;
        nextLib={...cur,base:cur.base.map(b=>b.id===ui.plan?{...b,exerciseIds:ids}:b)};
      }else if(action==='fa2-save-habitual'){
        if(!confirm('Salvar a composição atual dos blocos como ficha habitual?'))return;
        const base=activeBlocks.map(block=>{
          const previous=cur.base.find(b=>b.id===block.id)?.exerciseIds||[];
          const kept=previous.filter(id=>block.exerciseIds.includes(id));
          return {...block,exerciseIds:[...kept,...block.exerciseIds.filter(id=>!kept.includes(id))]};
        });
        nextLib={version:1,base,temporary:cur.temporary||null};
      }else if(action==='fa2-save-temporary'){
        const s=document.getElementById('fa2-temp-start')?.value,e=document.getElementById('fa2-temp-end')?.value;
        if(!s||!e||e<s)return notify('Informe datas de início e fim válidas para a ficha temporária.');
        const picked=[...document.querySelectorAll('[data-fa2-temp-ex]:checked')].map(el=>el.dataset.fa2TempEx);
        if(!picked.length)return notify('Selecione pelo menos um exercício para o bloco '+ui.plan+' na ficha temporária.');
        if(!confirm('Ativar ficha temporária de '+s+' até '+e+' (inclusivo)?'))return;
        const baseBlocks=copy(cur.base||activeBlocks);
        const existingTempBlocks=copy(cur.temporary?.blocks||baseBlocks);
        const updatedBlocks=existingTempBlocks.some(b=>b.id===ui.plan)?
          existingTempBlocks.map(b=>b.id===ui.plan?{...b,exerciseIds:picked}:b):
          [...existingTempBlocks,{id:ui.plan,title:'Treino '+ui.plan,exerciseIds:picked}];
        nextLib={version:1,base:baseBlocks,temporary:{start:s,end:e,blocks:updatedBlocks}};
      }else{
        if(!confirm('Remover a ficha temporária e retornar imediatamente à habitual?'))return;
        nextLib={version:1,base:cur.base||activeBlocks,temporary:null};
      }
      const res=planStoreAPI.save(uniStorage,snap.raw,nextLib,true);
      if(!res.ok)return notify('Não foi possível salvar a ficha ('+res.error+').');
      state=uniStorage.snapshot().state;
      if(!nextLib.temporary&&!nextLib.base.some(b=>b.id===ui.plan))ui.plan=nextLib.base[0].id;
      cloudSync?.schedulePush?.();render();notify('Ficha salva',true);return;
    }
    else if(action==='reset'){
      if(confirm('Apagar permanentemente todos os registros deste aparelho? Exporte um backup antes de continuar.')){
        state=initial();clearDraft(true);muayMode=false;ui.editor=null;ui.tab='home';save();render();notify('Registros locais redefinidos.');
      }
    }
  }
  // H1: one foreground controller, installed only on the verified Android bridge.
  const healthSessionUI=window.ForjaHealthSessionUI?.install({today,getState:()=>state,render,notify,
    allowed:()=>!loadFailure&&!ui.editor&&!ui.draft&&!state.muay.draft&&['home','settings','progress','history'].includes(ui.tab)&&document.visibilityState==='visible'&&!document.querySelector('dialog[open]'),
    // Only the selected workout's duration may follow it into the share preview.
    canViewShareDuration:(id,day)=>!loadFailure&&!ui.editor&&!ui.draft&&!state.muay.draft&&ui.tab==='share'&&
      ui.share&&!ui.share.muay&&id==='workout:'+ui.share.sessionId&&
      state.sessions.some(row=>row.id===ui.share.sessionId&&row.day===day)&&
      document.visibilityState==='visible'&&!document.querySelector('dialog[open]'),
    canViewEnergy:()=>!loadFailure&&!ui.editor&&['home','settings','progress','history'].includes(ui.tab)&&document.visibilityState==='visible'&&!document.querySelector('dialog[open]'),
    confirmAction:message=>window.confirm(message),
    saveFile:(name,content,type)=>download(name,content,type,'Cópia de sessões salva e conferida.')});
  let themeNoticeTimer;
  function toggleTheme(){
    const next=document.documentElement.dataset.theme==='light'?'dark':'light';
    if(next==='light')document.documentElement.dataset.theme='light';
    else delete document.documentElement.dataset.theme;
    try{localStorage.setItem(THEME_KEY,next);}catch{}
    const status=document.getElementById('theme-status');
    if(!status)return;
    clearTimeout(themeNoticeTimer);
    status.textContent=next==='light'?'Tema claro ativado':'Tema escuro ativado';
    themeNoticeTimer=setTimeout(()=>{status.textContent='';},1800);
  }
  document.querySelector('.top-theme')?.addEventListener('click',toggleTheme);
  document.querySelector('.top-settings')?.addEventListener('click',()=>{
    if(ui.tab==='settings'&&settingsPage){document.querySelector('.pref-panel:not([hidden]) .pref-back')?.click();return;}
    if (loadFailure) return;
    ui.editor=null;ui.tab='settings';ui.catalogContext='browse';ui.catalogSourceId=null;render();window.scrollTo(0,0);
  });
  document.getElementById('nav').addEventListener('click',event=>{
    if (loadFailure) return;
    const btn=event.target.closest('[data-tab]');if(!btn)return;
    if(uniWorkoutUI?.hasUnsavedInput())return notify('Confirme ou limpe os valores em edição antes de continuar.');
    if(btn.dataset.tab==='plans'&&ui.tab==='home'&&!ui.draft&&!ui.manualPlan){
      const next=getNext();
      if(!next.rest&&!next.sideReviewRequired&&DATA.rotation.includes(next.id))ui.plan=next.id;
    }
    if(btn.dataset.tab==='history'&&ui.tab!=='history'){
      ui.historyFilter='all';ui.calendarMonth=today().slice(0,7);ui.calendarDay=null;
      ui.historyCalendarOpen=true;ui.historyStrengthLimit=3;ui.historyMuayLimit=3;
    }
    ui.editor=null;ui.tab=btn.dataset.tab;
    if(ui.tab!=='progress'){ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};}
    ui.catalogContext='browse';ui.catalogSourceId=null;ui.catalogDetailId=null;ui.catalogConfirmId=null;
    if(ui.tab==='progress'){ui.bodyOpen=false;ui.nutritionOpen=false;ui.nutritionEditId=null;}
    render();const workoutScroll=document.querySelector('.t1-session-scroll');if(workoutScroll)workoutScroll.scrollTop=0;window.scrollTo(0,0);
  });
  const screen=document.getElementById('screen');

  // Android Back can hide the IME without blurring the input. Measure the
  // viewport, keeping the full height for this width across keyboard resizes.
  function watchWorkoutKeyboard(){
    const viewport=window.visualViewport;
    const root=document.documentElement;
    let width=window.innerWidth,fullHeight=window.innerHeight;
    const editing=()=>document.activeElement?.matches?.(
      ':is(.t1-session-scroll,.free-exercise-card) :is(input:not([type=checkbox]):not([type=radio]),textarea)'
    );
    function sync(){
      const height=window.innerHeight;
      if(width!==window.innerWidth){
        width=window.innerWidth;
        fullHeight=height;
      }
      const visible=viewport&&viewport.scale===1?Math.min(height,viewport.height):height;
      const typing=editing();
      if(!typing||height>fullHeight)fullHeight=height;
      const keyboard=typing&&fullHeight-visible>Math.max(110,fullHeight*.18);
      root.toggleAttribute('data-workout-ime',!!keyboard);
    }
    window.addEventListener('resize',sync);
    viewport?.addEventListener('resize',sync);
    window.addEventListener('pageshow',sync);
    document.addEventListener('focusin',sync);
    document.addEventListener('focusout',()=>requestAnimationFrame(sync));
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&editing()&&!root.hasAttribute('data-workout-ime'))document.activeElement.blur();
      sync();
    });
  }
  watchWorkoutKeyboard();
  // Group only matching, visible rows. Preserve ranking, filters and exercise IDs.
  function renderVariations(rows,draw,query,limit=rows.length){
    if(!query.trim())return rows.map(draw).join('');
    const families=new Map();
    const groups=[];
    rows.forEach((row,index)=>{
      const title=row.exercise.name.match(/^(Supino|Agachamento|Remada|Rosca|Panturrilha|Puxada|Desenvolvimento|Prancha|Tríceps|Crucifixo|Elevação lateral|Elevação frontal|Cadeira extensora|Cadeira abdutora|Encolhimento)\b/i)?.[0];
      const key=index<limit&&title?.toLowerCase();
      if(key&&families.has(key))families.get(key).items.push({row,index});
      else{
        const group={title,items:[{row,index}]};
        groups.push(group);
        if(key)families.set(key,group);
      }
    });
    const correction=rows[0]?.corrected;
    return (correction?'<p class="search-match" role="status">Resultados para <strong>'+esc(correction)+'</strong></p>':'')+groups.map(({title,items})=>{
      const cards=items.map(({row,index})=>draw(row,index)).join('');
      if(items.length<2)return cards;
      return `<section class="variation-group" aria-label="Variações de ${esc(title)}">
        <header><strong>${esc(title)}</strong><span class="variation-position" aria-live="polite">1 de ${items.length}</span>
          <button type="button" data-variation-step="-1" aria-label="Variação anterior de ${esc(title)}" aria-disabled="true">‹</button>
          <button type="button" data-variation-step="1" aria-label="Próxima variação de ${esc(title)}" aria-disabled="false">›</button>
        </header>
        <div class="variation-track" tabindex="0" aria-label="Variações de ${esc(title)}" role="group">${cards}</div>
      </section>`;
    }).join('');
  }
  function variationPosition(track){
    const step=track.children[1].offsetLeft-track.children[0].offsetLeft;
    return {step,index:Math.round(track.scrollLeft/step),last:track.children.length-1};
  }
  function moveVariation(track,delta){
    const {step,index,last}=variationPosition(track);
    track.scrollTo({left:step*Math.max(0,Math.min(last,index+delta)),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  screen.addEventListener('scroll',event=>{
    const track=event.target;
    if(!track.matches?.('.variation-track'))return;
    const {index,last}=variationPosition(track),group=track.parentElement;
    const output=group.querySelector('.variation-position');
    track.querySelectorAll('.catalog-muscles[open],.catalog-recommendation[open]').forEach(panel=>{
      if(!track.children[index]?.contains(panel))panel.open=false;
    });
    const text=(index+1)+' de '+(last+1);
    if(output.textContent===text)return;
    output.textContent=text;
    const buttons=group.querySelectorAll('[data-variation-step]');
    buttons[0].setAttribute('aria-disabled',String(index===0));
    buttons[1].setAttribute('aria-disabled',String(index===last));
  },true);
  screen.addEventListener('click',event=>{
    const button=event.target.closest('[data-variation-step]');
    if(button)moveVariation(button.closest('.variation-group').querySelector('.variation-track'),Number(button.dataset.variationStep));
  });
  screen.addEventListener('keydown',event=>{
    const track=event.target.closest('.variation-track');
    if(!track||!['ArrowLeft','ArrowRight'].includes(event.key))return;
    event.preventDefault();
    const delta=event.key==='ArrowRight'?1:-1;
    if(track===event.target)moveVariation(track,delta);
    else{
      const card=event.target.closest('[data-catalog-item],.free-choice-card');
      const next=delta>0?card?.nextElementSibling:card?.previousElementSibling;
      if(next)(next.querySelector('button')||next).focus();
    }
  });

  screen.addEventListener('toggle',event=>{
    const disclosure=event.target;
    if(disclosure.open&&disclosure.isConnected&&disclosure.matches?.('.catalog-muscles,.catalog-recommendation')){
      const card=disclosure.closest('.variation-track,.catalog-compact-item,.free-choice-card');
      card?.querySelectorAll('.catalog-muscles[open],.catalog-recommendation[open]').forEach(panel=>{
        if(panel!==disclosure)panel.open=false;
      });
      if(disclosure.matches('.catalog-recommendation')){
        fillCatalogRecommendation(disclosure);
        disclosure.scrollIntoView({block:'nearest',inline:'nearest'});
        return;
      }
      const id=disclosure.dataset.muscles;
      const body=disclosure.querySelector('.catalog-muscle-body');
      if(!body.childElementCount){
        body.innerHTML='<div class="catalog-muscle-views" aria-hidden="true">'+
          ANATOMY.thumbnail(id,'front')+ANATOMY.thumbnail(id,'back')+'</div>'+ANATOMY.muscleLabels(id);
      }
    }
    if(event.target.matches?.('details.session-cardio'))ui.cardioOpen=event.target.open;
    if(event.target.matches?.('.home-recovery'))ui.homeRecoveryOpen=event.target.open;
    if(event.target.matches?.('.ex-anatomy'))ui.anatomyOpen[event.target.dataset.anatomy]=event.target.open;
    if(event.target.matches?.('.progress-advanced-radar'))ui.progressRadarOpen=event.target.open;
    if(event.target.matches?.('#evo-weight-history'))ui.evolutionWeightOpen=event.target.open;
    if(event.target.matches?.('.evo-history-fold'))ui.evolutionWeightListOpen=event.target.open;
    if(event.target.matches?.('[data-body-disclosure]'))ui.bodyExploreDisclosures[event.target.dataset.bodyDisclosure]=event.target.open;
    if(event.target.matches?.('.evo-more-tools'))ui.evolutionExtrasOpen=event.target.open;
    if(event.target.matches?.('.evo-training-tools'))ui.evolutionTrainingOpen=event.target.open;
    if(event.target.matches?.('.muscle-map-breakdown:not(.muscle-map-side-records)'))ui.evolutionMuscleListOpen=event.target.open;
    if(event.target.matches?.('.muscle-map-side-records'))ui.evolutionMuscleSideOpen=event.target.open;
    if(event.target.matches?.('.muscle-map-method'))ui.evolutionMuscleMethodOpen=event.target.open;
    if(event.target.matches?.('.history-calendar-fold'))ui.historyCalendarOpen=event.target.open;
  },true);
  // Dismiss only a previous successful save when starting another action.
  document.addEventListener('click',()=>{
    const previous=document.querySelector('#toast.training-confirmation:not([hidden])');
    if(previous)previous.hidden=true;
  },true);
  screen.addEventListener('click',event=>{
    const fullSummary=event.target.closest('.full-exercise-fold > summary,.workout-fold > summary,.focus-exercise-tools > summary');
    if(fullSummary){
      event.preventDefault();
      const panel=fullSummary.parentElement;panel.open=!panel.open;
      if(panel.dataset.fullExercise)ui.fullExerciseOpen[panel.dataset.fullExercise]=panel.open;
      else if(panel.dataset.workoutFold)ui.workoutFoldOpen[panel.dataset.workoutFold]=panel.open;
      return;
    }
    const cp4Btn=event.target.closest('[data-cp4-action]');
    if(cp4Btn&&(healthSessionUI?.handleAction(cp4Btn)||window.ForjaConsultiveUI?.handleAction?.(cp4Btn,state,today(),render,notify))){return;}
    const btn=event.target.closest('[data-action]');if(btn)handleAction(btn,event);
  });
  screen.addEventListener('input',event=>{
    const bioForm=event.target.closest('#bio-form');
    if(bioForm){saveBioDraft(bioForm);return;}
    const pref=event.target.closest('#goal-form,#daily-routine-form');
    if(pref)pref.dataset.prefDirty='1';
    if(event.target.matches('[data-temp-search]')){
      const fold=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
      const query=fold(event.target.value);
      for(const row of event.target.parentElement.querySelectorAll('[data-order-id]'))
        row.hidden=!fold(row.querySelector('label').textContent).includes(query);
      return;
    }
    const input=event.target.closest('[data-body-sim-field]');
    if(!input||!ui.bodyExploreSimOpen||ui.bodyExploreDate)return;
    const id=input.dataset.bodySimField,value=Number(input.value);
    if(!Number.isFinite(value)||value<Number(input.min)||value>Number(input.max)||!(ui.bodyExploreMode==='composition'?['bodyFatPercent','skeletalMuscleKg'].includes(id):(id==='weight'||BODY.FIELDS.some(f=>f.id===id))))return;
    ui.bodyExploreSimulation={...ui.bodyExploreSimulation,[id]:value};
    // Update just the map and value labels; the slider retains focus and drag.
    const fragment=document.createElement('template');fragment.innerHTML=renderBodyExplorer();
    const map=document.querySelector('#body-explorer .body-floating-map'),next=fragment.content.querySelector('.body-floating-map');
    if(map&&next)map.replaceWith(next);
    const output=input.parentElement.querySelector('output');if(output)output.textContent=value.toLocaleString('pt-BR',{maximumFractionDigits:1})+(id==='bodyFatPercent'?' %':id==='weight'||id==='skeletalMuscleKg'?' kg':' cm');
  });
  screen.addEventListener('change',event=>{
    const el=event.target;
    if(el.matches('[data-action="toggle-auto-rest"]')){
      const previous=autoRestEnabled();
      state.settings.autoRestTimer=Boolean(el.checked);
      if(!save()){
        el.checked=state.settings.autoRestTimer=previous;
        return notify('Não foi possível salvar a preferência de descanso.');
      }
      notify(state.settings.autoRestTimer?'Descanso automático ativado.':'Descanso automático desativado.');
      return;
    }
    if(el.matches('[data-action="toggle-pre-workout-advice"]')){
      state.settings.preWorkoutAdvice=Boolean(el.checked);save();
      notify(state.settings.preWorkoutAdvice?'Sugestões pré-treino ativadas.':'Sugestões pré-treino desativadas.');
      return;
    }
    if(el.matches('[data-action="pre-advice-mute"]')){
      state.settings.preWorkoutAdvice=!el.checked;save();
      return;
    }
    const id=el.id;
    if(id!=='catalog-shelf'&&id!=='catalog-gear')return;
    ui[id==='catalog-shelf'?'shelf':'gear']=event.target.value;
    ui.catalogLimit=12;render();document.getElementById(id)?.focus({preventScroll:true});
  });
  screen.addEventListener('change',event=>{
    const el=event.target,root=el.closest('#weekly-availability');
    if(!root)return;
    if(el.closest('[data-week-preview]'))return;
    root.querySelector('[data-week-preview]').hidden=true;
    if(el.matches('[data-choose-week]'))root.querySelectorAll('[data-week]').forEach(p=>p.hidden=p.dataset.week!==el.value);
    if(el.matches('[data-sport],[data-effort]')){
      const panel=el.closest('[data-week]');
      if(el.dataset.sport==='muayDays')panel.querySelector('[data-effort-row="'+el.value+'"]').hidden=!el.checked;
      panel.dataset.edited='true';
      panel.querySelector('p').textContent=availabilitySummary(readAvailability(panel));
    }
  });
  screen.addEventListener('change',event=>{
    if(event.target.matches('[data-hc3-file]')){healthSessionUI?.handleFile(event.target);return;}
    if(!event.target.matches('#body-explore-date'))return;
    const date=event.target.value;
    if(date&&!BODY.evaluationDates(state,today()).includes(date))return;
    ui.bodyExploreDate=date||null;ui.bodyExploreSimOpen=false;ui.bodyExploreSimulation={};refreshBodyExplorer('#body-explore-date');
  });
  screen.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&ui.quickAddOpen){ui.quickAddOpen=false;render();return;}
    if(event.key==='Escape'&&ui.preWorkoutAdviceOpen){ui.preWorkoutAdviceOpen=false;render();return;}
    const region=event.target.closest('[data-action="muscle-region"][role="button"],[data-action="body-explore-history"][role="button"]');
    if(region&&['Enter',' '].includes(event.key)){
      event.preventDefault();if(!event.repeat)handleAction(region);return;
    }
    const tab=event.target.closest('[data-action="evo-view"]');
    if(!tab||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    const views=['weight','training','nutrition'],index=views.indexOf(tab.dataset.view);
    if(index<0)return;
    event.preventDefault();
    const next=event.key==='Home'?0:event.key==='End'?views.length-1:
      (index+(event.key==='ArrowRight'?1:-1)+views.length)%views.length;
    openProgress(views[next],{focusTab:true});
  });
  function checkMuayLoads(){
    for(const el of screen.querySelectorAll('.muay-load-field input'))if(!el.reportValidity())return false;
    return true;
  }
  function updateMuayField(event) {
    const el=event.target,d=state.muay.draft;
    if(!d)return;
    if(el.dataset.muayQuickField==='loadKg'||el.dataset.muayProp==='loadKg'){
      const item=el.dataset.muayQuickField?d.quick:d.activities.find(a=>a.id===el.dataset.muayId);
      if(!item||(item===d.quick?item.target!=='air':!M.isAir(item)))return;
      const invalid=el.validity.badInput||el.value!==''&&!M.validKg(el.value);
      el.setCustomValidity(invalid?'Informe um peso positivo até 100 kg ou deixe vazio.':'');
      if(invalid)return;
      const previous=item.loadKg;
      if(el.value==='')delete item.loadKg;
      else item.loadKg=Number(el.value);
      if(!save()){
        if(previous==null)delete item.loadKg;
        else item.loadKg=previous;
        notify('Não foi possível salvar a carga.');
        el.value=previous??'';
      }
      const summary=el.closest('.muay-edit-load')?.querySelector('summary');
      if(summary)summary.lastChild.textContent='No ar'+(item.loadKg?' · '+String(item.loadKg).replace('.',',')+' kg':'');
      return;
    }
    if(el.dataset.muayQuickField && d.quick && d.place==='academia'){
      const field=el.dataset.muayQuickField;
      if(!['quantity','ladderTo','sequenceMinutes','rounds','roundMinutes'].includes(field))return;
      d.quick[field]=el.value;
      if(field==='quantity')d.quick.preset='custom';
      if(!save())notify('Rascunho não salvo. Revise o campo informado.');
      if(field==='ladderTo'){
        const n=Number(el.value),ok=Number.isInteger(n)&&n>=2&&n<=20;
        const ladderSum=ok?(d.quick.preset==='ladderCumulative'?n*(n+1)*(n+2)/6:n*(n+1)/2):0;
        const box=document.querySelector('.muay-ladder-total-box strong');
        if(box)box.textContent=ok?ladderSum+' reps'+(M.bilateral?.(d.quick.movement)?'':'/lado'):'—';
        const help=document.querySelector('.muay-academy-help');
        if(help)help.textContent=ok?(d.quick.preset==='ladderDesc'?'Descendente: '+n+', '+(n-1)+', '+(n-2)+'… até 1.':
          d.quick.preset==='ladderCumulative'?'Escada acumulada: 1, 1+2, 1+2+3… até '+n+'.':'Crescente: 1, 2, 3… até '+n+'.'):'Informe um número inteiro entre 2 e 20.';
        const upChip=document.querySelector('[data-muay-chip-group="preset"] [data-value="ladder"] span');
        if(upChip&&ok)upChip.textContent='1→'+n;
        const dnChip=document.querySelector('[data-muay-chip-group="preset"] [data-value="ladderDesc"] span');
        if(dnChip&&ok)dnChip.textContent=n+'→1';
      }
      if(['rounds','roundMinutes'].includes(field)){
        const total=Number(d.quick.rounds)*Number(d.quick.roundMinutes);
        const label=document.getElementById('muay-spar-total');
        if(label)label.textContent=Number.isFinite(total)&&total>0?total+' min':'—';
      }
      return;
    }else if(el.dataset.muayField){
      const field=el.dataset.muayField;
      if(!['day','place','kind','duration','intensity','fatigue','kneePain','notes','homeQuality'].includes(field))return;
      d[field]=el.value;
    }else if(el.dataset.muayId && el.dataset.muayProp){
      const row=d.activities.find(a=>a.id===el.dataset.muayId);
      if(!row || !['name','sets','quantity','unit','category','side'].includes(el.dataset.muayProp))return;
      if(row.homeDrillId&&!['sets','quantity'].includes(el.dataset.muayProp))return;
      row[el.dataset.muayProp]=el.value;
      if(el.dataset.muayProp==='unit'&&!['reps','sec'].includes(el.value))row.side='total';
      if(el.dataset.muayProp==='category'){
        if(el.value==='combination'){row.unit='min';row.side='total';}
        if(el.value==='exhaustion')row.unit='reps';
        if(!M.isAir?.(row)){delete row.loadKg;if(row.target==='air')delete row.target;}
      }
    }else return;
    if(!save())notify('Rascunho não salvo. Exporte seus dados.');
  }
  screen.addEventListener('input',event=>{
    if(event.target.dataset.freeSearch!==undefined&&FREE.isEditor(ui.draft)){
      ui.freeSearch=event.target.value.slice(0,120);
      const list=document.getElementById('free-exercise-results');
      if(list)list.innerHTML=renderFreeOptions();
      return;
    }
    const rating=event.target.dataset.muayRating;
    if(['intensity','fatigueScore','kneePain'].includes(rating)&&state.muay.draft){
      const v=Number(event.target.value);
      state.muay.draft[rating]=v;
      if(rating==='fatigueScore')state.muay.draft.fatigue=v<4?'normal':v<8?'moderada':'alta';
      event.target.closest('label').querySelector('output').textContent=v+'/10';
      save();return;
    }
    collectDraft(event);updateMuayField(event);
    if(ui.draft && (event.target.dataset.draftMeta==='energy' || event.target.dataset.exPain)){
      const box=document.querySelector('.dose-card');
      if(box)box.outerHTML=renderDosePanel(true);
    }
    if(event.target.id==='nutrition-search'){
      const term=event.target.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
      document.querySelectorAll('[data-nutrition-name]').forEach(row=>{
        row.hidden=!row.dataset.nutritionName.includes(term);
      });
    }
    if(event.target.id==='catalog-search'){
      ui.catalogSearch=event.target.value;
      ui.catalogLimit=12;
      filterCatalogDOM();
    }
    if(event.target.id==='flex-catalog-search'){
      const query=event.target.value.toLocaleLowerCase('pt-BR').trim();
      document.querySelectorAll('[data-flex-name]').forEach(row=>{
        row.hidden=!row.dataset.flexName.includes(query);
      });
    }
  });
  window.addEventListener('pagehide', () => {
    if (!ui.draft || loadFailure || authGateState()) return;
    try {
      if ((localStorage.getItem('forja.cloud.owner.v1') || '') !== activeDraftOwner) return;
    } catch (_) {}
    persistDraft();
  });
  screen.addEventListener('change',event=>{
    if(event.target.dataset.freeDay!==undefined&&FREE.isEditor(ui.draft)){
      const value=event.target.value;
      if(!FREE.validDay(value)||value>today()){
        notify('Informe uma data válida sem ultrapassar hoje.');
        event.target.value=ui.draft.day;return;
      }
      const previous=ui.draft.day,oldLinked=ui.draft.afterMuayId;
      ui.draft.day=value;
      if(oldLinked&&!FREE.isHistoryEdit(ui.draft))ui.draft.afterMuayId=FREE.linkedMuay(state.muay.sessions,value)?.id||null;
      if(!persistDraft()){ui.draft.day=previous;ui.draft.afterMuayId=oldLinked;return;}
      render();return;
    }
    if(ui.tab==='share' && ['metric','hero'].includes(event.target.dataset.shareField) && ui.share){
      ui.share[event.target.dataset.shareField]=event.target.value;
      render();return;
    }
    if(event.target.id==='muscle-map-select'){
      selectMuscleRegion(event.target.value,event.target);return;
    }
    if(event.target.id==='home-step-date'){
      NUI.updateStepForm(event.target.form,state.activitySteps,event.target.value);
      return;
    }
    if(event.target.id==='catalog-source-select'&&ui.tab==='catalog'&&catalogContext()==='replace'){
      const id=event.target.value;
      if(id&&!CSESSION.sourceOptions(ui.draft).some(entry=>entry.id===id))return;
      ui.catalogSourceId=id||null;ui.catalogConfirmId=null;
      const scroll=window.scrollY;render();window.scrollTo(0,scroll);return;
    }
    collectDraft(event);
    updateMuayField(event);
    const el=event.target;
    if(el.dataset.recoveryField){
      ui.homeRecoveryOpen=true;
      const field=el.dataset.recoveryField;
      if(!['fatigue','kneePain'].includes(field))return;
      const value=el.value;
      if(field==='fatigue'&&!['normal','moderada','alta'].includes(value))return;
      if(field==='kneePain'&&value!==''&&(!Number.isInteger(Number(value))||Number(value)<0||Number(value)>10))return;
      const current=checkin();
      const previous=state.settings.recoveryCheckin;
      state.settings.recoveryCheckin={
        day:today(),energy:current?.energy||'normal',fatigue:current?.fatigue||'normal',
        kneePain:current?.kneePain??'', ...(current&&previous?.fatigueReported===false&&field!=='fatigue'?{fatigueReported:false}:{}), [field]:value
      };
      const beforeHistory=(state.recoveryHistory||[]).slice();
      state.recoveryHistory=PERF?.upsertRecovery(beforeHistory,state.settings.recoveryCheckin)||beforeHistory;
      if(!save()){state.settings.recoveryCheckin=previous;state.recoveryHistory=beforeHistory;return;}
      render();return;
    }
    if((el.dataset.muayProp==='unit'||el.dataset.muayProp==='category'||el.dataset.muayField==='place')&&state.muay.draft){
      render();return;
    }
    if(el.dataset.skipReason && ui.draft){
      if(F.setReason(ui.draft,el.dataset.skipReason,el.value))persistDraft();
      return;
    }
    if(el.dataset.setting){state.settings[el.dataset.setting]=el.value;save();render();}
    else if(el.dataset.exActive){
      const ex=exerciseFor(el.dataset.exActive);
      if(ex){
        const inEditor=el.closest('#plan-editor');
        if(inEditor)ui.planEditorReturn=ui.plan;
        ex.active=el.checked;save();render();
        if(inEditor)document.querySelector('#plan-editor [data-ex-active="'+CSS.escape(ex.id)+'"]')?.focus({preventScroll:true});
      }
    }
  });
  screen.addEventListener('submit',event=>{
    event.preventDefault();
    if(event.target.id==='weight-form')setWeight(event.target);
    else if(event.target.id==='goal-form')setGoal(event.target);
    else if(event.target.id==='home-steps-form')saveHomeSteps(event.target);
    else if(event.target.id==='daily-routine-form')saveDailyRoutineSettings(event.target);
    else if(event.target.id==='exercise-form')saveExercise(event.target);
    else if(event.target.id==='cloud-email-form'){
      const fd=new FormData(event.target);
      const email=String(fd.get('email')||'').trim(),pw=String(fd.get('password')||''),name=String(fd.get('displayName')||'').trim();
      const mode=event.target.dataset.cloudMode==='signup'?'signup':'signin';
      ui.cloudError='';
      const req=mode==='signup'?cloudSync?.signUpEmail?.(email,pw,name):cloudSync?.signInEmail?.(email,pw);
      void req?.then(r=>{if(r?.ok===false){ui.cloudError=r.error||(r.status==='stale_session'?'Sessão substituída antes de concluir a autenticação. Tente novamente.':'Verifique seu e-mail e senha.');render();}});
    }
    else if(event.target.id==='body-measures-form')saveBodyMeasures(event.target);
    else if(event.target.id==='bio-form')saveBio(event.target);

  });
  document.getElementById('import-file').addEventListener('change',event=>importJSON(event.target.files?.[0]));
  document.getElementById('import-health-file').addEventListener('change',event=>importHealthFile(event.target.files?.[0]));
  render();
  function openHealthConsentModal(){
    const snap=cloudSync?.getSnapshot?.();
    if(!snap?.user||authGateState())return;
    const modalUid=snap.user.uid;
    if(snap.ownerUid!==modalUid)return;
    const summary=cloudSync?.getPendingHealthSummary?.(modalUid);
    if(!summary?.hasPending)return notify('Não há registros de saúde pendentes.');
    document.querySelectorAll('dialog.health-consent-dialog').forEach(el=>{try{el.close();}catch(_){}el.remove();});
    const dialog=document.createElement('dialog');
    dialog.className='model-dialog health-consent-dialog';
    dialog.dataset.ownerUid=modalUid;
    dialog.setAttribute('aria-labelledby','hc-consent-title');
    const c=summary.counts||{};
    const items=[
      c.healthReadings?`<li><strong>${c.healthReadings}</strong> leitura(s) de saúde (sono / composição / TMB)</li>`:'',
      c.healthMonthly?`<li><strong>${c.healthMonthly}</strong> resumo(s) mensal(is)</li>`:'',
      c.healthWeightReports?`<li><strong>${c.healthWeightReports}</strong> relatório(s) de peso</li>`:''
    ].filter(Boolean).join('');
    dialog.innerHTML=`<header><span class="section-eyebrow">SAÚDE · LOCAL</span><button type="button" data-hc-close aria-label="Fechar">×</button></header>
      <h2 id="hc-consent-title" tabindex="-1">Registros locais de saúde pendentes</h2>
      <p class="small muted">Encontramos registros de saúde salvos neste aparelho antes da associação à conta <strong>${esc(modalUid)}</strong>:</p>
      <ul class="hc-consent-list">${items}</ul>
      <div class="callout small"><p class="mb-0">Esses dados permanecem <strong>somente neste aparelho</strong>, protegidos sob sua conta, respeitando revogações e exclusões. <strong>Nenhum dado de saúde é enviado à nuvem.</strong></p></div>
      <div class="model-actions-row mt-12">
        <button type="button" class="secondary" data-hc-defer>Decidir depois</button>
        <button type="button" class="primary" data-hc-import>Importar localmente</button>
      </div>`;
    const close=()=>dialog.close();
    const stillSameOwner=()=>{
      const cur=cloudSync?.getSnapshot?.();
      return Boolean(cur?.user&&cur.user.uid===modalUid&&cur.ownerUid===modalUid&&!authGateState());
    };
    dialog.querySelector('[data-hc-close]').onclick=close;
    dialog.querySelector('[data-hc-defer]').onclick=()=>{
      if(!stillSameOwner()){close();notify('A conta ativa mudou. Operação cancelada.');render();return;}
      cloudSync?.applyPendingHealth?.({include:false,expectedUid:modalUid});
      close();
      notify('Registros de saúde mantidos protegidos neste aparelho.');
    };
    dialog.querySelector('[data-hc-import]').onclick=()=>{
      if(!stillSameOwner()){close();notify('A conta ativa mudou. Operação cancelada.');render();return;}
      const res=cloudSync?.applyPendingHealth?.({include:true,expectedUid:modalUid});
      close();
      if(res?.ok)notify('Registros de saúde importados localmente nesta conta.',true);
      else notify('Não foi possível importar os registros ('+(res?.status||'erro')+').');
      render();
    };
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('#hc-consent-title')?.focus({preventScroll:true});
  }
  appBooted=true;
  function openFirstAccess(automatic=false){
    if(loadFailure||ui.draft||state.muay.draft||ui.editor)return;
    const initialSettings=state.settings;
    const account=()=>cloudSync?.getSnapshot?.()?.user?.uid;
    const uid=account();
    if(automatic&&(uid||state.sessions.length||state.muay.sessions.length))return;
    const setActiveFromWizard=id=>{
      if(loadFailure||uid!==account())return {ok:false,message:'A conta foi alterada. Reabra o assistente.'};
      if(hasAnyActiveDraft())return {ok:false,message:'Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.'};
      if(!Array.isArray(state.customTemplates)||!state.customTemplates.some(t=>t?.id===id))
        return {ok:false,message:'Ficha não encontrada em Minhas fichas.'};
      const previous=state;
      state={...state,activeTemplateId:id};
      if(!save()){state=previous;return {ok:false,message:'Não foi possível ativar neste aparelho. O estado anterior foi mantido.'};}
      render();
      return {ok:true};
    };
    window.ForjaFirstAccess?.open({
      settings:initialSettings,toggleTheme,icon:fi,
      exercises:()=>state.exercises,
      templates:()=>state.customTemplates||[],
      activeTemplateId:()=>state.activeTemplateId||null,
      hasDraft:hasAnyActiveDraft,
      saveTemplate(template,proposal,avoid=[]){
        if(loadFailure||uid!==account())return {ok:false,message:'A conta foi alterada. Reabra o assistente.'};
        if(!window.ForjaTemplates?.fromProposal)return {ok:false,message:'Minhas fichas indisponível.'};
        const check=window.ForjaTemplates.fromProposal(proposal,{
          name:template?.name,existing:state.exercises,saved:state.customTemplates||[],avoid
        });
        if(!check.ok)return check;
        const next=[check.template,...(state.customTemplates||[])];
        if(!window.ForjaTemplates.valid(next,state.exercises))
          return {ok:false,message:'Dados da ficha inválidos.'};
        const previous=state;
        state={...state,customTemplates:next};
        if(!save()){state=previous;return {ok:false,message:'Não foi possível salvar a ficha neste aparelho. Seus ajustes continuam abertos.'};}
        render();
        return {ok:true,template:check.template};
      },
      activateTemplate:setActiveFromWizard,
      openTemplates(focusId){
        const curUid=account();
        const tempActive=resolveEffectivePlan(today())?.source==='temporary'?state.planLibrary?.temporary:null;
        window.ForjaTemplates?.open(state.exercises,startModel,state.customTemplates,(templates,nextActiveId)=>{
          if(loadFailure||curUid!==account())return false;
          if(!window.ForjaTemplates.valid(templates,state.exercises))return false;
          const previous=state;
          const nextTombstones=window.ForjaTemplates.recordDeletions?
            window.ForjaTemplates.recordDeletions(state.customTemplates||[],templates,state.templateTombstones||[]):
            (state.templateTombstones||[]);
          const next={...state,customTemplates:templates};
          if(nextTombstones.length)next.templateTombstones=nextTombstones;
          else delete next.templateTombstones;
          if(nextActiveId!==undefined){
            if(nextActiveId===null)delete next.activeTemplateId;
            else if(templates.some(t=>t?.id===nextActiveId))next.activeTemplateId=nextActiveId;
            else return false;
          }else if(next.activeTemplateId&&!templates.some(t=>t?.id===next.activeTemplateId)){
            delete next.activeTemplateId;
          }
          state=next;
          if(save()){if(nextActiveId===null)ui.activeTemplateBlock=null;render();return true;}
          state=previous;return false;
        },{
          focusId,
          activeId:state.activeTemplateId||null,
          temporaryActive:tempActive,
          hasDraft:hasAnyActiveDraft,
          onActivate:id=>setActiveFromWizard(id),
          onDeactivate:()=>{
            if(loadFailure||curUid!==account())return {ok:false,message:'A conta foi alterada.'};
            if(hasAnyActiveDraft())return {ok:false,message:'Conclua ou descarte o treino em andamento antes de trocar a ficha ativa.'};
            const previous=state;
            const next={...state};delete next.activeTemplateId;state=next;
            if(!save()){state=previous;return {ok:false,message:'Não foi possível voltar para a ficha habitual.'};}
            ui.activeTemplateBlock=null;render();return {ok:true};
          }
        });
      },
      startTemplate(plan,block){
        if(loadFailure||uid!==account())return {ok:false,message:'A conta foi alterada.'};
        if(hasAnyActiveDraft())return {ok:false,message:'Conclua ou descarte o treino em andamento antes de iniciar outro.'};
        startModel(plan,block);
        return {ok:Boolean(ui.draft)};
      },
      save(trainingProfile,gender,heroMascot){
        if(uid!==account()||initialSettings!==state.settings||ui.draft||state.muay.draft)return false;
        const previous=state;
        state={...state,settings:{...initialSettings,trainingProfile,gender,heroMascot}};
        if(save())return true;
        state=previous;return false;
      },
      route(target){
        if(target==='cloud'){ui.tab='settings';settingsPage='cloud';}
        if(['plans','models','muay'].includes(target)){
          ui.tab='plans';muayMode=target==='muay';
        }
        render();
        if(target!=='return')window.scrollTo(0,0);
        if(target==='models')document.querySelector('#screen [data-action="model-open"]')?.click();
      }
    },automatic);
  }
  openFirstAccess(true);
  // Resuming the installed PWA after midnight must show today's status,
  // even if Android kept the JavaScript tab alive in the background.
  let lastVisibleDay=today();
  function refreshOnNewDay(){
    const currentDay=today();
    if(currentDay===lastVisibleDay)return;
    lastVisibleDay=currentDay;
    ui.routineHidden=false;
    if(ui.tab==='home')render();
    else if(ui.tab==='progress'&&ui.evolutionView==='training')refreshMuscleMap();
  }
  // Refresh the optional home suggestion when a retained PWA is resumed after
  // the configured hour; never replace an open editor or write a diary entry.
  setInterval(refreshRoutineCard,30000);
  function refreshClosingPrompt(){
    if(ui.tab!=='home'||document.querySelector('dialog[open]'))return;
    refreshRoutineCard();
    const nutrition=document.querySelector('.home-nutrition-link');
    if(!nutrition)return;
    const existing=document.querySelector('.home-day-close-card');
    const html=diary.homeClosing();
    if(existing&&!html)existing.remove();
    else if(!existing&&html)nutrition.closest('.home-food-card')?.insertAdjacentHTML('beforeend',html);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){refreshOnNewDay();refreshClosingPrompt();}
    mountRestTimer();
    syncNativeReminders();
    if(document.visibilityState==='visible'){refreshNotificationStatus();queueNotificationSync();readNotificationRoute();}
    void window.ForjaHealthSessionUI?.get()?.autoSync?.();
  });
  refreshNotificationStatus();queueNotificationSync();readNotificationRoute();
  window.ForjaNotificationsBridge?.onRoute?.(readNotificationRoute);
  window.addEventListener('pageshow',()=>{refreshOnNewDay();refreshClosingPrompt();mountRestTimer();syncNativeReminders();refreshNotificationStatus();queueNotificationSync();void window.ForjaHealthSessionUI?.get()?.autoSync?.();});
  screen.addEventListener('change',event=>{
    const input=event.target.closest?.('[data-notif-meal],[data-notif-time]');
    if(!input)return;
    const meal=input.dataset.notifMeal||input.dataset.notifTime,toggled=Boolean(input.dataset.notifMeal);
    const ok=changeNotificationPrefs(toggled?'notif-meal':'notif-time',{meal,time:input.value});
    // O horário digitado já está na tela: redesenhar só se foi recusado, para não tirar o cursor.
    if(toggled||!ok)refreshNotificationPanel('[data-notif-'+(toggled?'meal':'time')+'="'+meal+'"]');
  });
  screen.addEventListener('change',event=>{const f=event.target.closest('[data-cp4-field]');if(f)window.ForjaConsultiveUI?.handleFieldChange?.(f,render);if(event.target?.id==='profile-gender'){state.settings.gender=['','masculino','feminino','outro'].includes(event.target.value)?event.target.value:'';save();render();notify('Gênero salvo neste aparelho.');}});
  if('serviceWorker' in navigator && window.isSecureContext && ['http:','https:'].includes(location.protocol)){
    // Avoid a cached service-worker script after a new GitHub Pages release.
    const hadController=Boolean(navigator.serviceWorker.controller);
    let refreshed=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      if(hadController && !refreshed){
        refreshed=true;
        window.location.reload();
      }
    });
    const registerOffline=()=>navigator.serviceWorker.register('./sw.js?v=20270103-forja112',{updateViaCache:'none'})
      .catch(err=>console.warn('Offline indisponível',err));
    if(document.readyState==='complete')registerOffline();
    else window.addEventListener('load',registerOffline,{once:true});
  }
  const syncOfflineBar=()=>{const bar=document.getElementById('forja-offline-bar');if(bar)bar.hidden=navigator.onLine!==false;};
  window.addEventListener('online',syncOfflineBar);
  window.addEventListener('offline',syncOfflineBar);
})();

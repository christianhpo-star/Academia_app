/* CP3: consultive dose, progression and recovery recommendations.
 * Pure isolated module: never mutates plans, loads, goals or storage. */
(function (root) {
  'use strict';

  const P = root.ForjaConsultivePlanner || (typeof require === 'function' ? require('./consultive-planner.js') : null);
  const obj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const out = (status, extra = {}) => ({
    status,
    consultiveOnly: true,
    autoApply: false,
    preserveExistingGoals: true,
    calorieTarget: null,
    ...extra
  });

  // Ranges are conservative starting heuristics grounded in canonical references,
  // never universal prescriptions or automatic overrides of user/professional plans.
  const DOSE_TABLE = Object.freeze({
    hypertrophy: {
      foundation: { weeklySetsPerMuscle: [4, 6], setsPerExercise: [1, 2], reps: [8, 12], rir: [2, 3], restSec: [90, 120] },
      months:     { weeklySetsPerMuscle: [8, 12], setsPerExercise: [2, 3], reps: [6, 12], rir: [1, 2], restSec: [90, 150] },
      years:      { weeklySetsPerMuscle: [10, 16], setsPerExercise: [2, 4], reps: [6, 15], rir: [1, 2], restSec: [90, 150] },
      evidenceRefIds: ['currier-2026-acsm', 'pelland-2026-dose', 'currier-2023-prescription']
    },
    recomposition: {
      foundation: { weeklySetsPerMuscle: [4, 6], setsPerExercise: [1, 2], reps: [8, 12], rir: [2, 3], restSec: [90, 120] },
      months:     { weeklySetsPerMuscle: [8, 12], setsPerExercise: [2, 3], reps: [6, 12], rir: [1, 2], restSec: [90, 150] },
      years:      { weeklySetsPerMuscle: [10, 14], setsPerExercise: [2, 4], reps: [6, 12], rir: [1, 2], restSec: [90, 150] },
      evidenceRefIds: ['naddafha-2026-recomposition', 'longland-2016-protein', 'murphy-2022-deficit']
    },
    fat_loss: {
      foundation: { weeklySetsPerMuscle: [4, 6], setsPerExercise: [1, 2], reps: [8, 12], rir: [2, 3], restSec: [90, 120] },
      months:     { weeklySetsPerMuscle: [6, 10], setsPerExercise: [2, 3], reps: [6, 12], rir: [1, 2], restSec: [90, 150] },
      years:      { weeklySetsPerMuscle: [6, 10], setsPerExercise: [2, 3], reps: [6, 12], rir: [1, 2], restSec: [90, 150] },
      evidenceRefIds: ['lopez-2022-fat-loss', 'murphy-2022-deficit']
    },
    strength: {
      foundation: { weeklySetsPerMuscle: [4, 6], setsPerExercise: [1, 2], reps: [6, 10], rir: [2, 3], restSec: [120, 180] },
      months:     { weeklySetsPerMuscle: [6, 10], setsPerExercise: [2, 4], reps: [3, 6], rir: [1, 2], restSec: [150, 240] },
      years:      { weeklySetsPerMuscle: [8, 12], setsPerExercise: [2, 5], reps: [2, 6], rir: [1, 2], restSec: [180, 240] },
      evidenceRefIds: ['currier-2026-acsm', 'currier-2023-prescription']
    },
    muscular_endurance: {
      foundation: { weeklySetsPerMuscle: [4, 6], setsPerExercise: [1, 2], reps: [12, 18], rir: [2, 3], restSec: [45, 75] },
      months:     { weeklySetsPerMuscle: [6, 10], setsPerExercise: [2, 3], reps: [12, 20], rir: [2, 3], restSec: [45, 75] },
      years:      { weeklySetsPerMuscle: [8, 12], setsPerExercise: [2, 3], reps: [12, 25], rir: [1, 3], restSec: [45, 75] },
      evidenceRefIds: ['currier-2026-acsm']
    },
    maintenance: {
      foundation: { weeklySetsPerMuscle: [3, 5], setsPerExercise: [1, 2], reps: [8, 12], rir: [2, 3], restSec: [90, 120] },
      months:     { weeklySetsPerMuscle: [4, 8], setsPerExercise: [1, 2], reps: [6, 12], rir: [1, 3], restSec: [90, 150] },
      years:      { weeklySetsPerMuscle: [4, 8], setsPerExercise: [1, 3], reps: [6, 12], rir: [1, 3], restSec: [90, 150] },
      evidenceRefIds: ['currier-2026-acsm']
    },
    health: {
      foundation: { weeklySetsPerMuscle: [3, 6], setsPerExercise: [1, 2], reps: [8, 15], rir: [2, 3], restSec: [60, 120] },
      months:     { weeklySetsPerMuscle: [4, 8], setsPerExercise: [2, 3], reps: [8, 15], rir: [2, 3], restSec: [60, 120] },
      years:      { weeklySetsPerMuscle: [4, 8], setsPerExercise: [2, 3], reps: [8, 15], rir: [2, 3], restSec: [60, 120] },
      evidenceRefIds: ['who-2020', 'currier-2026-acsm']
    }
  });

  function tierFor(input) {
    const foundation = input.experience === 'starting' ||
      input.experience === 'unknown' ||
      input.technique !== 'adequate' ||
      input.continuity !== 'regular' ||
      input.readiness === 'unknown';
    if (foundation) return 'foundation';
    return input.experience === 'years' ? 'years' : 'months';
  }

  /**
   * Count only actually executed resistance sets; cardio minutes and uncompleted
   * alternatives never count as sets. Missing history stays null, never zero.
   */
  function summarizeExecutedHistory(sessions, exerciseMetaById) {
    if (sessions === undefined || sessions === null) return { status: 'unknown', executedSets: null, comparableByKey: {} };
    if (!Array.isArray(sessions) || sessions.length > 5000) return { status: 'invalid', executedSets: null, comparableByKey: {} };

    let totalSets = 0;
    const comparableByKey = {};
    for (const s of sessions) {
      if (!obj(s) || !Array.isArray(s.entries)) continue;
      for (const e of s.entries) {
        if (!obj(e) || typeof e.id !== 'string' || !e.id || !Array.isArray(e.sets)) continue;
        const completedSets = e.sets.filter(st => obj(st) && Number.isFinite(st.reps) && st.reps > 0);
        if (!completedSets.length) continue;
        totalSets += completedSets.length;
        const meta = exerciseMetaById && exerciseMetaById[e.id];
        const unit = typeof e.unit === 'string' ? e.unit : (meta && meta.unit) || 'kg';
        const variant = typeof e.variant === 'string' ? e.variant : (meta && meta.mode) || 'default';
        const key = `${e.id}::${unit}::${variant}`;
        if (!comparableByKey[key]) comparableByKey[key] = [];
        comparableByKey[key].push({
          day: typeof s.day === 'string' ? s.day : null,
          sets: completedSets.length,
          maxLoad: Math.max(...completedSets.map(st => Number.isFinite(st.load) ? st.load : 0)),
          minReps: Math.min(...completedSets.map(st => st.reps)),
          maxReps: Math.max(...completedSets.map(st => st.reps)),
          minRir: completedSets.some(st => Number.isFinite(st.rir))
            ? Math.min(...completedSets.filter(st => Number.isFinite(st.rir)).map(st => st.rir))
            : null
        });
      }
    }
    return { status: totalSets > 0 ? 'observed' : 'empty', executedSets: totalSets, comparableByKey };
  }

  function progressionAdvice(history, repRange, concurrentHard) {
    if (!history || history.status === 'unknown') return { status: 'history_unknown', action: 'establish_baseline' };
    if (history.status === 'invalid') return { status: 'history_invalid', action: 'review_history' };
    const entries = Object.entries(history.comparableByKey).map(([key, rows]) => {
      if (rows.length < 2) return { key, status: 'insufficient_comparable', action: 'keep_baseline' };
      const latest = rows[rows.length - 1];
      if (concurrentHard || (latest.minRir !== null && latest.minRir <= 0)) {
        return { key, status: 'fatigue_guard', action: 'hold_or_reduce_sets' };
      }
      if (latest.minReps >= repRange[1] && (latest.minRir === null || latest.minRir >= 2)) {
        return { key, status: 'ready_for_small_increment', action: 'propose_load_step', loadStepPendingUserConfirm: true };
      }
      return { key, status: 'double_progression', action: 'add_reps_within_range' };
    });
    return { status: 'ok', exercises: entries };
  }

  function prescribe(input, draft, register, historySessions, exerciseMetaById) {
    if (!obj(input)) return out('invalid_input');
    if (input.safety === 'urgent') return out('urgent_stop');
    if (input.adult !== 'adult') return out('adult_scope_pending');
    if (input.safety === 'review' || input.readiness === 'underfueling') return out('professional_review');
    if (input.safety !== 'clear') return out('safety_pending');
    if (input.readiness === 'fatigued' || input.trend === 'declining') return out('recovery_review');

    const goal = input.goal === 'muscle_gain' ? 'hypertrophy' : input.goal;
    if (['conditioning', 'mobility', 'power'].includes(goal)) {
      return out('modality_review', {
        goal,
        basis: 'dedicated_modality_contract_required',
        note: 'Never convert cardio/mobility/power minutes into resistance sets.'
      });
    }
    const spec = DOSE_TABLE[goal];
    if (!spec) return out('goal_pending');
    if (!Number.isInteger(input.days) || input.days < 1 || input.days > 7 || !Number.isFinite(input.minutes) || input.minutes <= 0 || input.minutes > 180) {
      return out('context_pending');
    }

    const tier = tierFor(input);
    const dose = spec[tier];
    const entries = Array.isArray(register && register.entries) ? register.entries : [];
    const registeredIds = new Set(entries.map(e => e && e.id).filter(Boolean));
    const missingRefs = spec.evidenceRefIds.filter(id => !registeredIds.has(id));
    if (missingRefs.length) return out('evidence_pending', { missingRefs });

    const observed = P ? P.durationContext(input.durationSamples) : { minutes: null, count: 0, status: 'unknown' };
    const history = summarizeExecutedHistory(historySessions, exerciseMetaById);
    const concurrentHard = input.concurrent === 'hard';
    const progression = progressionAdvice(history, dose.reps, concurrentHard);

    return out('consultive_prescription_ready', {
      goal,
      tier,
      evidence: {
        refIds: spec.evidenceRefIds.slice(),
        kind: 'canonical_literature'
      },
      heuristic: {
        weeklySetsPerMuscle: dose.weeklySetsPerMuscle.slice(),
        setsPerExercise: concurrentHard ? [dose.setsPerExercise[0], dose.setsPerExercise[0]] : dose.setsPerExercise.slice(),
        reps: dose.reps.slice(),
        rir: dose.rir.slice(),
        restSec: dose.restSec.slice(),
        distribution: input.days <= 2 ? 'full_body_preferred' : 'upper_lower_or_split',
        kind: 'practical_starting_range_not_universal_rule'
      },
      healthConnectContext: {
        observedElapsed: observed,
        observedTimeReview: observed.minutes !== null && observed.minutes > input.minutes,
        watchCaloriesAddedToPal: false
      },
      historySummary: {
        status: history.status,
        executedSets: history.executedSets
      },
      progression,
      draftSlotCount: obj(draft) && Array.isArray(draft.sessions) ? draft.sessions.length : null
    });
  }

  const api = { DOSE_TABLE, tierFor, summarizeExecutedHistory, prescribe };
  root.ForjaConsultivePrescription = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

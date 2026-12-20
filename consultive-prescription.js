/* CP3: consultive dose, progression and recovery recommendations.
 * Pure isolated module: never mutates plans, loads, goals or storage. */
(function (root) {
  'use strict';

  const P = root.ForjaConsultivePlanner || (typeof require === 'function' ? require('./consultive-planner.js') : null);
  const H = root.ForjaConsultiveHistory || (typeof require === 'function' ? require('./consultive-history.js') : null);
  const U = root.ForjaUnilateralSets || (typeof require === 'function' ? require('./unilateral-sets.js') : null);
  const S = root.ForjaTrainingSets || (typeof require === 'function' ? require('./training-sets.js') : null);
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

  // Keep the public reader API, with one source of truth for set validity.
  function summarizeExecutedHistory(sessions, exerciseMetaById) {
    return H ? H.summarize(sessions, exerciseMetaById) : { status: 'invalid', executedSets: null, comparableByKey: {} };
  }

  const civilDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value + 'T12:00:00Z')) && new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
  const age = (today, day) => (Date.parse(today + 'T12:00:00Z') - Date.parse(day + 'T12:00:00Z')) / 86400000;
  const own = (o, k) => obj(o) && Object.hasOwn(o, k);
  // A candidate increase from the reader is not a recommendation for the
  // current exercise until the caller supplies confirmed current context.
  function progressionAdvice(history, repRange, input, exerciseMetaById) {
    const candidate = H.progression(history, repRange, input.concurrent === 'hard');
    if (candidate.status !== 'ok') return candidate;
    const context = input.progressionContext;
    const ready = input.readiness === 'ready' && input.trend === 'consistent' && input.continuity === 'regular' &&
      input.technique === 'adequate' && ['months', 'years'].includes(input.experience) && input.concurrent === 'none';
    const review = key => ({ key, status: 'current_context_review', action: 'review_before_progression' });
    return { ...candidate, exercises: candidate.exercises.map(item => {
      if (!['propose_load_step', 'review_reps_within_range'].includes(item.action)) return item;
      const [id, unit, variant] = JSON.parse(item.key);
      const meta = own(exerciseMetaById, id) ? exerciseMetaById[id] : null;
      const current = own(context?.byExercise, id) ? context.byExercise[id] : null;
      if (!ready || context?.confirmed !== true || !civilDay(context.asOfDay) || current?.confirmed !== true ||
          current.unit !== unit || current.variant !== variant || current.execution !== 'bilateral' ||
          meta?.id !== id || meta.active !== true || meta.unit !== unit || meta.knee === true ||
          meta.assistance === true || meta.loadDirection === 'decrease' || meta.repPerSide === true ||
          !U || U.classification(id) !== null || S.isTimed(id) || S.allowsZero(id)) return review(item.key);
      const rows = history.comparableByKey[item.key], recent = rows.slice(-2);
      if (recent.length !== 2 || recent.some(r => age(context.asOfDay, r.day) < 0 || age(context.asOfDay, r.day) >= 28)) return review(item.key);
      // Do not advance an older variant after an intervening different one.
      const otherRecent = Object.entries(history.comparableByKey).some(([k, observations]) => k !== item.key && JSON.parse(k)[0] === id && observations.some(r => r.day >= recent[0].day));
      if (otherRecent) return review(item.key);
      return item;
    }) };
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
    const spec = Object.hasOwn(DOSE_TABLE, goal) ? DOSE_TABLE[goal] : null;
    if (!spec) return out('goal_pending');
    if (!Number.isInteger(input.days) || input.days < 1 || input.days > 7 || !Number.isFinite(input.minutes) || input.minutes <= 0 || input.minutes > 180) {
      return out('context_pending');
    }

    if (input.contextConfirmed !== true || !['starting', 'months', 'years', 'unknown'].includes(input.experience) ||
        !['regular', 'returning', 'unknown'].includes(input.continuity) || !['adequate', 'learning', 'unknown'].includes(input.technique) ||
        !['ready', 'unknown'].includes(input.readiness) || !['consistent', 'unknown'].includes(input.trend) ||
        !['none', 'hard'].includes(input.concurrent)) return out('context_pending');
    if (!H || !U || !S || !P) return out('history_adapter_pending');

    const tier = tierFor(input);
    const dose = spec[tier];
    const entries = Array.isArray(register && register.entries) ? register.entries : [];
    const registeredIds = new Set(entries.map(e => e && e.id).filter(Boolean));
    const missingRefs = spec.evidenceRefIds.filter(id => !registeredIds.has(id));
    if (missingRefs.length) return out('evidence_pending', { missingRefs });

    const observed = P ? P.durationContext(input.durationSamples) : { minutes: null, count: 0, status: 'unknown' };
    const history = summarizeExecutedHistory(historySessions, exerciseMetaById);
    const concurrentHard = input.concurrent === 'hard';
    const progression = progressionAdvice(history, dose.reps, input, exerciseMetaById);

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
        sleepMinutes: input.healthSignals?.hasSleep ? input.healthSignals.sleepMinutes : null,
        sleepLevel: input.healthSignals?.sleepLevel || 'unknown',
        sleepReview: input.healthSignals?.sleepLevel === 'low',
        activityLevel: input.healthSignals?.activityLevel || 'unknown',
        watchCaloriesAddedToPal: false
      },
      historySummary: {
        status: history.status,
        executedSets: history.executedSets,
        partialPairs: history.partialPairs,
        logicalWorkSlots: history.logicalWorkSlots,
        sideWorkSets: history.sideWorkSets,
        unclassifiedEntries: history.unclassifiedEntries
      },
      progression,
      draftSlotCount: obj(draft) && Array.isArray(draft.sessions) ? draft.sessions.length : null
    });
  }

  const api = { DOSE_TABLE, tierFor, summarizeExecutedHistory, prescribe };
  root.ForjaConsultivePrescription = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

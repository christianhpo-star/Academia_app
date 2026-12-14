/**
 * FORJA | Brasa - componente candidato revisado a partir do original Gemini.
 * Cartoon esportivo inspirado na ficha tecnica fornecida (vista frontal).
 * SVG + Shadow DOM, sem dependencias, rede, armazenamento ou acesso a saude.
 *
 * API preservada: mood, size, interactive, simplified, intensity, eye-track;
 * setMood(mood), trigger('spark'|'celebrate'|'poke'|'blink'), brasa-action.
 * Novos atributos: motion="auto" (padrao, reacoes finitas), "ambient" (piscadas
 * ocasionais somente visivel), "off" (estatico); decorative (oculta da arvore
 * acessivel quando nao interativo); label (nome acessivel personalizado).
 * intensity e exclusivamente estetica, nao indica prontidao ou fisiologia.
 * O consumidor e responsavel pela validacao do evento e preferencias do usuario.
 */
(() => {
  'use strict';
  if (customElements.get('forja-brasa')) return;
  const MOODS = Object.freeze({motivador:'motivador',dramatico:'dramático',sarcastico:'sarcástico',orgulhoso:'orgulhoso',sonolento:'sonolento',surpreso:'surpreso'});
  const ACTIONS = new Set(['spark','celebrate','poke','blink']);
  const MOTIONS = new Set(['auto','ambient','off']);
  const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj,key);
  const bounded = (raw, fallback, lo, hi) => {
    if (raw == null || String(raw).trim() === '') return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.round(Math.min(hi,Math.max(lo,n))) : fallback;
  };
  let counter = 0;
  class ForjaBrasa extends HTMLElement {
    static get observedAttributes() { return ['mood','size','interactive','simplified','intensity','eye-track','motion','decorative','label']; }
    constructor() {
      super();
      this.attachShadow({mode:'open'});
      this._uid = 'forja-brasa-' + (++counter) + '-';
      this._rendered = false;
      this._active = false;
      this._visible = false;
      this._mood = 'motivador';
      this._motion = 'off';
      this._small = false;
      this._blinkTimer = this._actionTimer = this._moodTimer = this._blinkEnd = null;
      this._observer = null;
      this._mql = null;
      this._motionListener = () => this._refreshMotion();
      this._visibilityListener = () => this._refreshMotion();
      this._pointerMove = e => this._track(e);
      this._pointerLeave = () => this._resetEyes();
      this._click = () => { if (this.hasAttribute('interactive')) this.trigger('poke'); };
      this._keyDown = e => {
        if (!this.hasAttribute('interactive') || e.target !== this._wrap) return;
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (e.key === 'Enter' && !e.repeat) this.trigger('poke');
        }
      };
      this._keyUp = e => {
        if (this.hasAttribute('interactive') && e.target === this._wrap && e.key === ' ') {
          e.preventDefault(); this.trigger('poke');
        }
      };
    }
    connectedCallback() {
      if (!this._rendered) { this._render(); this._rendered = true; }
      if (this._active) return;
      this._active = true;
      // Until an observer confirms visibility, do not schedule ambient work.
      this._visible = typeof IntersectionObserver !== 'function';
      this._mql = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      if (this._mql?.addEventListener) this._mql.addEventListener('change',this._motionListener);
      else if (this._mql?.addListener) this._mql.addListener(this._motionListener);
      document.addEventListener('visibilitychange',this._visibilityListener);
      this._wrap.addEventListener('click',this._click);
      this._wrap.addEventListener('keydown',this._keyDown);
      this._wrap.addEventListener('keyup',this._keyUp);
      this._wrap.addEventListener('pointermove',this._pointerMove,{passive:true});
      this._wrap.addEventListener('pointerleave',this._pointerLeave);
      if (typeof IntersectionObserver === 'function') {
        this._observer = new IntersectionObserver(entries => {
          if (!this._active) return;
          this._visible = entries.some(e=>e.isIntersecting);
          this._refreshMotion();
        },{threshold:0});
        this._observer.observe(this);
      }
      this._sync(false);
    }
    disconnectedCallback() {
      if (!this._active) return;
      this._active = false; this._visible = false;
      this._stopMotion(); this._wrap.classList.remove('motion-enabled');
      this._observer?.disconnect(); this._observer = null;
      if (this._mql?.removeEventListener) this._mql.removeEventListener('change',this._motionListener);
      else if (this._mql?.removeListener) this._mql.removeListener(this._motionListener);
      this._mql = null;
      document.removeEventListener('visibilitychange',this._visibilityListener);
      this._wrap.removeEventListener('click',this._click);
      this._wrap.removeEventListener('keydown',this._keyDown);
      this._wrap.removeEventListener('keyup',this._keyUp);
      this._wrap.removeEventListener('pointermove',this._pointerMove);
      this._wrap.removeEventListener('pointerleave',this._pointerLeave);
    }
    attributeChangedCallback(name,oldValue,newValue) {
      if (this._rendered && oldValue !== newValue) this._sync(name === 'mood');
    }
    setMood(mood) { if (has(MOODS,mood)) this.setAttribute('mood',mood); }
    trigger(action) {
      if (!ACTIONS.has(action) || !this._active) return;
      if (action === 'blink') {
        if (this._canAnimate() && !['sonolento','orgulhoso'].includes(this._mood)) {
          clearTimeout(this._blinkEnd);
          this._wrap.classList.remove('is-blinking');
          void this._wrap.offsetWidth;
          this._wrap.classList.add('is-blinking');
          this._blinkEnd = setTimeout(()=>this._wrap.classList.remove('is-blinking'),155);
        }
        return;
      }
      // Event semantics stay independent of visual motion and never confirm a workout.
      if (this._canAnimate()) {
        this._clearActions();
        clearTimeout(this._moodTimer);this._moodTimer=null;this._wrap.classList.remove('mood-enter');
        void this._wrap.offsetWidth;
        this._wrap.classList.add('act-'+action);
        this._actionTimer = setTimeout(()=>this._clearActions(),780);
      }
      this.dispatchEvent(new CustomEvent('brasa-action',{detail:{action,mood:this._mood},bubbles:true,composed:true}));
    }
    _canAnimate() {
      return this._active && this._visible && !document.hidden && !this._small && this._motion !== 'off' && !!this._mql && !this._mql.matches;
    }
    _clearActions() {
      clearTimeout(this._actionTimer); this._actionTimer = null;
      this._wrap?.classList.remove('act-spark','act-celebrate','act-poke');
    }
    _stopMotion() {
      for (const k of ['_blinkTimer','_blinkEnd','_moodTimer']) {clearTimeout(this[k]);this[k]=null;}
      this._clearActions();
      this._wrap?.classList.remove('is-blinking','mood-enter');
      this._resetEyes();
    }
    _refreshMotion() {
      if (!this._wrap) return;
      const can = this._canAnimate();
      this._wrap.classList.toggle('motion-enabled',can);
      if (!can) { this._stopMotion(); return; }
      if (this._motion === 'ambient' && !['sonolento','orgulhoso'].includes(this._mood)) this._scheduleBlink();
      else {clearTimeout(this._blinkTimer);this._blinkTimer=null;}
    }
    _scheduleBlink() {
      if (this._blinkTimer !== null || !this._canAnimate() || this._motion !== 'ambient') return;
      this._blinkTimer = setTimeout(()=>{
        this._blinkTimer = null;
        if (this._canAnimate() && this._motion === 'ambient') { this.trigger('blink'); this._scheduleBlink(); }
      },5200+Math.random()*3800);
    }
    _sync(react) {
      const requested = this.getAttribute('mood');
      const next = has(MOODS,requested) ? requested : 'motivador';
      const changed = next !== this._mood;
      this._mood = next;
      const size = bounded(this.getAttribute('size'),160,20,512);
      const intensity = bounded(this.getAttribute('intensity'),80,0,100);
      const simp = this.getAttribute('simplified');
      // Small sizes always use the legible version, even when rich art is requested.
      this._small = size <= 36 || simp === 'true' || simp === '';
      const motion = this.getAttribute('motion'); this._motion = MOTIONS.has(motion) ? motion : 'auto';
      const w = this._wrap;
      w.style.setProperty('--size',size+'px');
      w.style.setProperty('--flame-alpha',intensity === 0 ? '0' : String(.52+.48*intensity/100));
      w.style.setProperty('--heat',String(intensity/100));
      w.style.setProperty('--flame-scale',String(.70+.30*intensity/100));
      w.dataset.mood = next; w.classList.toggle('is-simplified',this._small);
      const interactive = this.hasAttribute('interactive');
      w.classList.toggle('is-interactive',interactive);
      const label = this.getAttribute('label')?.trim();
      w.removeAttribute('aria-hidden');
      if (interactive) {
        w.setAttribute('role','button'); w.tabIndex=0;
        w.setAttribute('aria-label',label || 'Interagir com Brasa, '+MOODS[next]);
      } else {
        w.removeAttribute('tabindex'); w.setAttribute('role','img');
        w.setAttribute('aria-label',label || 'Brasa, o mascote do FORJA, '+MOODS[next]);
        if (this.hasAttribute('decorative')) {w.setAttribute('aria-hidden','true');w.removeAttribute('role');w.removeAttribute('aria-label');}
      }
      if (changed || !this.hasAttribute('eye-track') || ['sonolento','orgulhoso'].includes(next)) this._resetEyes();
      if (changed) this._stopMotion();
      this._refreshMotion();
      if (react && changed && this._canAnimate()) {
        void w.offsetWidth; w.classList.add('mood-enter');
        this._moodTimer=setTimeout(()=>w.classList.remove('mood-enter'),650);
      }
    }
    _resetEyes() { this._wrap?.querySelectorAll('.pupil-track').forEach(p=>p.removeAttribute('transform')); }
    _track(e) {
      // Tracking is opt-in and local to the component, not a global listener.
      if (!this.hasAttribute('eye-track') || !this._canAnimate() || e.pointerType !== 'mouse' || ['sonolento','orgulhoso'].includes(this._mood)) return;
      const r=this._svg.getBoundingClientRect(); if (!r.width || !r.height) return;
      const dx=(e.clientX-r.left-r.width*.5)/r.width,dy=(e.clientY-r.top-r.height*.31)/r.height;
      const x=Math.max(-2.2,Math.min(2.2,dx*7)),y=Math.max(-2.5,Math.min(2.5,dy*7));
      this._wrap.querySelectorAll('.pupil-track').forEach(p=>p.setAttribute('transform',`translate(${x.toFixed(2)} ${y.toFixed(2)})`));
    }
    _render() {
      const html = `
<style>
:host{display:inline-block;vertical-align:middle;line-height:0;max-width:100%;user-select:none;-webkit-tap-highlight-color:transparent}
.brasa-wrap{--size:160px;--heat:.8;--flame-alpha:.9;--flame-scale:.94;position:relative;display:inline-grid;place-items:center;width:var(--size);max-width:100%;aspect-ratio:1;box-sizing:border-box;isolation:isolate;border-radius:12px;overflow:hidden}
.brasa-wrap.is-interactive{min-width:44px;min-height:44px;cursor:pointer;touch-action:manipulation}
.brasa-wrap:focus-visible{outline:3px solid #9BD0FF;outline-offset:2px}
svg{display:block;width:min(var(--size),100%);height:auto;aspect-ratio:1;overflow:hidden;pointer-events:none}
.rig-motion{transform-origin:100px 170px}.arm-l{transform-origin:66px 104px}.arm-r{transform-origin:134px 104px}.eyebrow-l{transform-origin:81px 43px}.eyebrow-r{transform-origin:119px 43px}.eye-open{transform-origin:100px 63px}.furnace-flames{transform-origin:100px 147px;opacity:var(--flame-alpha);transform:scale(var(--flame-scale))}.heat-halo{opacity:calc(var(--heat) * .46)}
.mouth,.happy-eyes,.sleep-eyes,.lid,.fx{display:none}.mouth-motivador{display:none}
[data-mood="motivador"] .mouth-motivador,[data-mood="dramatico"] .mouth-dramatico,[data-mood="sarcastico"] .mouth-sarcastico,[data-mood="orgulhoso"] .mouth-orgulhoso,[data-mood="sonolento"] .mouth-sonolento,[data-mood="surpreso"] .mouth-surpreso{display:inline}
[data-mood="dramatico"] .arm-l{transform:rotate(-12deg)}[data-mood="dramatico"] .arm-r{transform:rotate(12deg)}
[data-mood="dramatico"] .eyebrow-l{transform:translateY(3px) rotate(-17deg)}[data-mood="dramatico"] .eyebrow-r{transform:translateY(3px) rotate(17deg)}
[data-mood="dramatico"] .furnace-flames{transform:scale(calc(var(--flame-scale) * .75));opacity:calc(var(--flame-alpha) * .72)}
[data-mood="dramatico"] .fx-tear{display:inline}
[data-mood="sarcastico"] .eyebrow-l{transform:translateY(3px) rotate(8deg)}[data-mood="sarcastico"] .eyebrow-r{transform:translateY(-3px) rotate(-13deg)}[data-mood="sarcastico"] .lid{display:inline}[data-mood="sarcastico"] .pupil-base{transform:translateX(2px)}
[data-mood="orgulhoso"] .arm-l{transform:rotate(103deg)}[data-mood="orgulhoso"] .arm-r{transform:rotate(-103deg)}[data-mood="orgulhoso"] .eye-open,[data-mood="sonolento"] .eye-open{display:none}[data-mood="orgulhoso"] .happy-eyes{display:inline}[data-mood="orgulhoso"] .fx-proud{display:inline}
[data-mood="sonolento"] .arm-l{transform:rotate(-15deg)}[data-mood="sonolento"] .arm-r{transform:rotate(15deg)}[data-mood="sonolento"] .sleep-eyes,[data-mood="sonolento"] .fx-sleep{display:inline}[data-mood="sonolento"] .furnace-flames{transform:scale(calc(var(--flame-scale) * .62));opacity:calc(var(--flame-alpha) * .64)}[data-mood="sonolento"] .heat-halo{opacity:calc(var(--heat) * .13)}
[data-mood="surpreso"] .eyebrow-l{transform:translateY(-4px) rotate(-7deg)}[data-mood="surpreso"] .eyebrow-r{transform:translateY(-4px) rotate(7deg)}[data-mood="surpreso"] .pupil-core{transform-box:fill-box;transform-origin:center;transform:scale(.73)}[data-mood="surpreso"] .arm-l{transform:rotate(35deg)}[data-mood="surpreso"] .arm-r{transform:rotate(-35deg)}[data-mood="surpreso"] .fx-surprise{display:inline}
/* Dedicated small icon: remove limbs and microtexture, enlarge readable facial features. */
.mini-rig{display:none}.is-simplified .rig-motion,.is-simplified .ground{display:none}.is-simplified .mini-rig{display:inline}.mini-fire{opacity:var(--flame-alpha)}
[data-mood="sonolento"] .mini-fire{opacity:calc(var(--flame-alpha) * .64)}[data-mood="dramatico"] .mini-fire{opacity:calc(var(--flame-alpha) * .72)}
.is-simplified .micro,.is-simplified .fx,.is-simplified .heat-halo,.is-simplified .ground{display:none!important}.is-simplified .outer-stroke{stroke-width:4.8}.is-simplified .furnace-frame{stroke-width:4}
/* Finite, cancelable motion. The pose is already visible before any animation. */
@keyframes settle{0%{transform:translateY(0)}38%{transform:translateY(-5px) scale(.99,1.025)}100%{transform:translateY(0)}}
@keyframes cheer{0%,100%{transform:translateY(0) scale(1)}42%{transform:translateY(-10px) scale(.985,1.035)}72%{transform:translateY(0) scale(1.025,.975)}}
@keyframes spark{0%,100%{opacity:.7;transform:translateY(0)}35%{opacity:1;transform:translateY(-7px)}}
@keyframes warm{0%,100%{filter:brightness(1)}40%{filter:brightness(1.18)}}
@keyframes blink{0%,100%{transform:scaleY(1)}48%,58%{transform:scaleY(.08)}}
.motion-enabled.mood-enter .rig-motion{animation:settle 450ms cubic-bezier(.2,.7,.2,1) 1}
.motion-enabled.mood-enter[data-mood="sonolento"] .rig-motion,.motion-enabled.mood-enter[data-mood="dramatico"] .rig-motion{animation:none}
.motion-enabled.mood-enter[data-mood="orgulhoso"] .rig-motion{animation:cheer 540ms ease-out 1}
.motion-enabled.mood-enter[data-mood="surpreso"] .rig-motion{animation:cheer 380ms ease-out 1}
.motion-enabled.is-blinking .eye-open{animation:blink 150ms ease-in-out 1}
.motion-enabled.act-celebrate .rig-motion{animation:cheer 380ms ease-in-out 2}
.motion-enabled.act-poke .rig-motion{animation:settle 420ms ease-out 1}
.motion-enabled.act-spark .furnace-flames{animation:warm 560ms ease-out 1}
.motion-enabled.act-celebrate .fx-action,.motion-enabled.act-poke .fx-action,.motion-enabled.act-spark .fx-action{display:inline;animation:spark 550ms ease-out 1}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}.fx-action{display:none!important}}
</style>
<div class="brasa-wrap" data-mood="motivador" role="img" aria-label="Brasa, o mascote do FORJA">
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
<defs>
  <linearGradient id="body" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#85878A"/><stop offset=".42" stop-color="#67696D"/><stop offset="1" stop-color="#444548"/></linearGradient>
  <linearGradient id="top" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#A1A1A2"/><stop offset="1" stop-color="#65666A"/></linearGradient>
  <linearGradient id="horn" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="#818286"/><stop offset=".62" stop-color="#57595D"/><stop offset="1" stop-color="#393B3D"/></linearGradient>
  <linearGradient id="limb" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#77787B"/><stop offset="1" stop-color="#4B4C50"/></linearGradient>
  <linearGradient id="cuff" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#D14949"/><stop offset=".55" stop-color="#A61E22"/><stop offset="1" stop-color="#74171B"/></linearGradient>
  <radialGradient id="oven" cx=".5" cy=".85" r=".92"><stop stop-color="#F3A04B"/><stop offset=".5" stop-color="#C44E22"/><stop offset="1" stop-color="#482122"/></radialGradient>
  <linearGradient id="fire" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#FFB64F"/><stop offset=".5" stop-color="#F58B38"/><stop offset="1" stop-color="#F2C36B"/></linearGradient>
  <radialGradient id="halo"><stop stop-color="#E98A32" stop-opacity=".65"/><stop offset="1" stop-color="#E98A32" stop-opacity="0"/></radialGradient>
  <clipPath id="ovenclip"><path d="M80 145 L76 121 Q80 113 100 102 Q120 113 124 121 L120 145Z"/></clipPath>
  <clipPath id="eyeL"><ellipse cx="81" cy="61" rx="12" ry="16"/></clipPath>
  <clipPath id="eyeR"><ellipse cx="119" cy="61" rx="12" ry="16"/></clipPath>
</defs>
<ellipse class="ground" cx="100" cy="184" rx="58" ry="7" fill="#0D0D0E" opacity=".52"/>
<g class="rig-motion" stroke-linecap="round" stroke-linejoin="round">
  <!-- Boots and limbs behind a continuous cast-steel anvil. -->
  <g stroke="#181719" stroke-width="3.6" class="outer-stroke">
    <path d="M69 151 L87 151 L85 170 Q85 175 78 177 Q66 182 58 176 Q54 172 63 168 L69 165Z" fill="url(#limb)"/>
    <path d="M113 151 L131 151 L131 165 L137 168 Q146 172 142 176 Q134 182 122 177 Q115 175 115 170Z" fill="url(#limb)"/>
  </g>
  <g class="micro" stroke="#A5A4A3" stroke-width="1.5" opacity=".38" fill="none"><path d="M63 172 Q71 168 76 168"/><path d="M124 168 Q133 168 138 172"/></g>
  <g class="arm-l">
    <path d="M68 101 Q43 106 35 118 Q32 125 40 136 L48 141" stroke="#181719" stroke-width="17" fill="none"/>
    <path d="M68 101 Q43 106 35 118 Q32 125 40 136 L48 141" stroke="url(#limb)" stroke-width="11" fill="none"/>
    <path class="micro" d="M57 106 Q39 112 38 120" stroke="#A4A3A1" opacity=".55" stroke-width="2" fill="none"/>
    <path d="M32 126 Q39 121 46 124 L50 134 Q43 139 37 137Z" fill="url(#cuff)" stroke="#181719" stroke-width="2.6"/>
    <path d="M39 137 Q40 131 46 132 Q50 130 55 136 L59 141 Q61 147 55 150 Q46 154 41 145Z" fill="url(#limb)" stroke="#181719" stroke-width="2.8"/>
    <path class="micro" d="M45 137 Q50 135 53 139" stroke="#AAA9A7" opacity=".55" stroke-width="1.7" fill="none"/>
  </g>
  <g class="arm-r">
    <path d="M132 101 Q157 106 165 118 Q168 125 160 136 L152 141" stroke="#181719" stroke-width="17" fill="none"/>
    <path d="M132 101 Q157 106 165 118 Q168 125 160 136 L152 141" stroke="url(#limb)" stroke-width="11" fill="none"/>
    <path class="micro" d="M143 106 Q161 112 162 120" stroke="#A4A3A1" opacity=".55" stroke-width="2" fill="none"/>
    <path d="M168 126 Q161 121 154 124 L150 134 Q157 139 163 137Z" fill="url(#cuff)" stroke="#181719" stroke-width="2.6"/>
    <path d="M161 137 Q160 131 154 132 Q150 130 145 136 L141 141 Q139 147 145 150 Q154 154 159 145Z" fill="url(#limb)" stroke="#181719" stroke-width="2.8"/>
    <path class="micro" d="M155 137 Q150 135 147 139" stroke="#AAA9A7" opacity=".55" stroke-width="1.7" fill="none"/>
  </g>
  <!-- The upward-curved left horn and square right heel are deliberately asymmetric. -->
  <path class="outer-stroke" d="M55 36 Q34 38 12 30 Q14 49 29 61 Q39 68 56 69Z" fill="url(#horn)" stroke="#171719" stroke-width="3.5"/>
  <path d="M16 35 Q32 45 51 44 L51 48 Q33 49 21 41Z" fill="#B2B0AE" opacity=".48" class="micro"/>
  <path class="outer-stroke" d="M143 31 H181 L189 39 L188 49 Q165 57 143 70Z" fill="url(#horn)" stroke="#171719" stroke-width="3.5"/>
  <path d="M146 32 H181 L187 39 H146Z" fill="url(#top)" class="micro"/>
  <path d="M49 33 L57 28 L60 72 L51 71 Q48 51 49 33Z" fill="#77787B" stroke="#262629" stroke-width="2.4"/>
  <!-- One continuous head, waist and base; avoids the separate robot-head appearance. -->
  <path class="outer-stroke" d="M64 23 H136 L146 34 L146 86 Q144 94 132 101 Q128 116 140 137 L151 148 L151 159 L49 159 L49 148 L60 137 Q72 116 68 101 Q56 94 54 86 L54 34Z" fill="url(#body)" stroke="#171719" stroke-width="3.8"/>
  <path d="M64 23 H136 L146 34 H54Z" fill="url(#top)" stroke="#303033" stroke-width="1.8"/>
  <path class="micro" d="M57 36 H143 M52 150 H148" stroke="#B6B3AF" stroke-width="2" fill="none" opacity=".45"/>
  <path class="micro" d="M144 39 V84 Q140 94 129 100 Q125 116 139 139 L147 149 V155 H137 L137 148 Q122 132 122 114 Q122 102 132 91Z" fill="#26272A" opacity=".19"/>
  <path class="micro" d="M62 91 L66 96 M136 103 L133 108 M58 153 L62 153 M142 153 L145 153" stroke="#262629" opacity=".48" stroke-width="1.7"/>
  <!-- Furnace chamber and warm ember. No physiologic meaning assigned to heat. -->
  <circle class="heat-halo" cx="100" cy="129" r="43" fill="url(#halo)"/>
  <path class="furnace-frame" d="M74 148 L70 121 Q74 110 100 97 Q126 110 130 121 L126 148Z" fill="#4B2C25" stroke="#242023" stroke-width="3.1"/>
  <path d="M80 145 L76 121 Q80 113 100 102 Q120 113 124 121 L120 145Z" fill="url(#oven)" stroke="#9D5833" stroke-width="2"/>
  <g clip-path="url(#ovenclip)">
    <path d="M78 143 Q100 147 122 143 L122 148 H78Z" fill="#B75D31"/>
    <g class="furnace-flames">
      <path d="M100 146 C87 146 82 140 84 132 Q85 124 91 119 Q91 128 95 130 Q100 123 99 111 Q111 121 110 132 Q115 128 116 122 Q123 139 112 145 Q106 148 100 146Z" fill="url(#fire)"/>
      <path d="M100 145 Q90 145 91 137 Q91 132 96 128 Q95 135 100 135 Q105 130 104 125 Q112 134 109 140 Q106 146 100 145Z" fill="#FFE6A5"/>
      <path d="M100 145 Q96 145 96 141 Q96 138 100 136 Q104 140 104 142 Q104 145 100 145Z" fill="#FFF5D5"/>
    </g>
  </g>
  <path class="micro" d="M80 143 H120 M78 122 Q83 113 100 104" stroke="#F2C36B" opacity=".55" stroke-width="1.7" fill="none"/>
  <!-- Broad expressive face: cream eyes, arched brows, smile with teeth. -->
  <g class="eye-open">
    <ellipse cx="81" cy="61" rx="12" ry="16" fill="#F3EDE3" stroke="#181719" stroke-width="2.6"/>
    <ellipse cx="119" cy="61" rx="12" ry="16" fill="#F3EDE3" stroke="#181719" stroke-width="2.6"/>
    <g clip-path="url(#eyeL)"><g class="pupil-base"><g class="pupil-track"><ellipse class="pupil-core" cx="82" cy="63" rx="6.6" ry="9" fill="#171717"/><ellipse cx="79.5" cy="59" rx="2.2" ry="2.8" fill="#FFFDF6"/></g></g></g>
    <g clip-path="url(#eyeR)"><g class="pupil-base"><g class="pupil-track"><ellipse class="pupil-core" cx="118" cy="63" rx="6.6" ry="9" fill="#171717"/><ellipse cx="115.5" cy="59" rx="2.2" ry="2.8" fill="#FFFDF6"/></g></g></g>
    <path class="lid" d="M69 47 Q81 43 93 48 L93 56 Q81 53 69 57Z" fill="#737477" stroke="#181719" stroke-width="2.2"/>
  </g>
  <g class="happy-eyes" stroke="#171717" stroke-width="4.5" fill="none"><path d="M69 64 Q81 49 93 64 M107 64 Q119 49 131 64"/></g>
  <g class="sleep-eyes" stroke="#171717" stroke-width="4.5" fill="none"><path d="M69 62 Q81 69 93 62 M107 62 Q119 69 131 62"/></g>
  <path class="eyebrow-l" d="M70 43 Q80 32 92 41 Q83 37 74 44Z" fill="#171717" stroke="#171717" stroke-width="1.6"/>
  <path class="eyebrow-r" d="M108 41 Q120 32 130 43 L126 44 Q117 37 108 41Z" fill="#171717" stroke="#171717" stroke-width="1.6"/>
  <g class="mouth mouth-motivador"><path d="M77 80 Q100 88 123 80 Q118 101 100 101 Q82 101 77 80Z" fill="#2B1718" stroke="#171719" stroke-width="2.5"/><path d="M81 82 Q100 87 119 82 Q114 88 100 90 Q86 88 81 82Z" fill="#F3EDE3"/><path d="M90 97 Q100 91 110 97 Q100 102 90 97Z" fill="#D65B56"/></g>
  <g class="mouth mouth-dramatico"><path d="M87 94 Q100 80 113 94" fill="none" stroke="#221A1B" stroke-width="4.1"/></g>
  <g class="mouth mouth-sarcastico"><path d="M81 88 Q105 94 120 80" fill="none" stroke="#221A1B" stroke-width="4"/><path d="M115 79 L123 82" fill="none" stroke="#221A1B" stroke-width="2.6"/></g>
  <g class="mouth mouth-orgulhoso"><path d="M76 79 Q100 89 124 79 Q120 103 100 103 Q80 103 76 79Z" fill="#2B1718" stroke="#171719" stroke-width="2.5"/><path d="M80 81 Q100 88 120 81 Q114 91 100 91 Q86 91 80 81Z" fill="#F3EDE3"/><path d="M89 98 Q100 92 111 98 Q100 104 89 98Z" fill="#D65B56"/></g>
  <g class="mouth mouth-sonolento"><ellipse cx="100" cy="88" rx="6.5" ry="5" fill="#2B1718"/></g>
  <g class="mouth mouth-surpreso"><ellipse cx="100" cy="89" rx="9" ry="11" fill="#2B1718" stroke="#171719" stroke-width="2.3"/><ellipse cx="100" cy="95" rx="4.5" ry="2.5" fill="#D65B56"/></g>
  <g class="fx fx-tear"><path d="M72 76 Q64 87 72 89 Q80 87 72 76Z" fill="#9BD0FF" stroke="#5E9CC2" stroke-width=".8"/></g>
  <g class="fx fx-proud" fill="#8BD6A5"><path d="M31 14 L34 22 L42 25 L34 28 L31 36 L28 28 L20 25 L28 22Z"/><path d="M167 7 L170 15 L178 18 L170 21 L167 29 L164 21 L156 18 L164 15Z"/></g>
  <g class="fx fx-sleep" fill="#9BD0FF" font-family="system-ui,sans-serif" font-weight="800"><text x="145" y="22" font-size="13">z</text><text x="160" y="13" font-size="16">Z</text></g>
  <g class="fx fx-surprise" stroke="#F2C36B" stroke-width="3.2" fill="none"><path d="M40 23 L34 16 M100 16 V7 M160 23 L166 16"/></g>
  <g class="fx fx-action" fill="#F2C36B"><path d="M39 13 L41 20 L48 22 L41 24 L39 31 L37 24 L30 22 L37 20Z"/><path d="M160 9 L162 16 L169 18 L162 20 L160 27 L158 20 L151 18 L158 16Z"/><circle cx="100" cy="9" r="2.8"/></g>
</g>
<!-- Separate simplified icon, not the Android launcher or status-bar logo. -->
<g class="mini-rig" stroke="#171719" stroke-linecap="round" stroke-linejoin="round">
  <path d="M55 38 Q34 40 10 31 Q13 59 54 72Z" fill="#737477" stroke-width="5"/>
  <path d="M145 34 H181 L190 42 L188 55 L144 73Z" fill="#737477" stroke-width="5"/>
  <path d="M65 24 H135 L150 39 V87 Q148 98 132 109 Q130 129 151 149 V165 H49 V149 Q70 129 68 109 Q52 98 50 87 V39Z" fill="#737477" stroke-width="5"/>
  <path d="M65 24 H135 L150 39 H50Z" fill="#A1A1A2" stroke-width="3"/>
  <path d="M74 153 L74 132 Q77 123 100 110 Q123 123 126 132 V153Z" fill="#873E25" stroke-width="4"/>
  <path class="mini-fire" d="M100 151 Q79 150 83 136 Q86 128 92 126 Q91 135 96 136 Q101 129 100 119 Q113 127 112 137 L117 132 Q122 151 100 151Z" fill="#F2C36B" stroke="none"/>
  <path class="mini-fire" d="M100 150 Q91 149 94 141 L100 134 Q110 146 100 150Z" fill="#FFF1CB" stroke="none"/>
  <g class="eye-open"><ellipse cx="78" cy="66" rx="13" ry="17" fill="#F3EDE3" stroke-width="3"/><ellipse cx="122" cy="66" rx="13" ry="17" fill="#F3EDE3" stroke-width="3"/><ellipse class="pupil-core" cx="80" cy="69" rx="7" ry="10" fill="#171717" stroke="none"/><ellipse class="pupil-core" cx="120" cy="69" rx="7" ry="10" fill="#171717" stroke="none"/><path class="lid" d="M65 52 Q78 47 91 54 V60 H65Z" fill="#737477" stroke-width="3"/></g>
  <g class="happy-eyes" fill="none" stroke-width="5"><path d="M64 69 Q78 52 92 69 M108 69 Q122 52 136 69"/></g>
  <g class="sleep-eyes" fill="none" stroke-width="5"><path d="M64 65 Q78 75 92 65 M108 65 Q122 75 136 65"/></g>
  <path class="eyebrow-l" d="M66 47 Q78 38 90 46" stroke-width="5" fill="none"/><path class="eyebrow-r" d="M110 46 Q122 38 134 47" stroke-width="5" fill="none"/>
  <g class="mouth mouth-motivador"><path d="M78 88 Q100 98 122 88 Q116 108 100 108 Q84 108 78 88Z" fill="#2B1718" stroke-width="3"/><path d="M83 90 Q100 97 117 90 Q100 101 83 90Z" fill="#F3EDE3" stroke="none"/></g>
  <g class="mouth mouth-orgulhoso"><path d="M77 87 Q100 98 123 87 Q116 109 100 109 Q84 109 77 87Z" fill="#2B1718" stroke-width="3"/><path d="M83 90 Q100 97 117 90 Q100 101 83 90Z" fill="#F3EDE3" stroke="none"/></g>
  <path class="mouth mouth-dramatico" d="M85 101 Q100 86 115 101" stroke-width="5" fill="none"/>
  <path class="mouth mouth-sarcastico" d="M80 99 Q104 103 120 88" stroke-width="5" fill="none"/>
  <ellipse class="mouth mouth-sonolento" cx="100" cy="97" rx="7" ry="5" fill="#2B1718" stroke="none"/>
  <ellipse class="mouth mouth-surpreso" cx="100" cy="96" rx="9" ry="10" fill="#2B1718" stroke="none"/>
</g>
</svg></div>`;
      // Unique local fragment references for repeated instances and SVG paint servers.
      this.shadowRoot.innerHTML=html.replace(/\bid="([A-Za-z][A-Za-z0-9_-]*)"/g,(_,id)=>`id="${this._uid}${id}"`).replace(/url\(#([A-Za-z][A-Za-z0-9_-]*)\)/g,(_,id)=>`url(#${this._uid}${id})`);
      this._wrap=this.shadowRoot.querySelector('.brasa-wrap'); this._svg=this.shadowRoot.querySelector('svg');
    }
  }
  customElements.define('forja-brasa',ForjaBrasa);
})();

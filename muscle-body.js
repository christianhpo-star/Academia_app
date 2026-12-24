/* FORJA / full-body muscle map (Editorial Athletic Edition).
 * Original vector regions derived from the exercise guides. Shapes locate
 * muscle groups schematically; colors are supplied history categories,
 * never a measure of activation or asymmetry.
 *
 * 100% API-compatible drop-in replacement for window.ForjaMuscleBody:
 *   { VERSION, PALETTE, LABELS, regions, visibleIds, figure,
 *     measurementFigure, warpPoint, compositionGeometry }
 */
(function installMuscleBody(root){
  'use strict';
  const PALETTE=Object.freeze(['#263D50','#487AA4','#76D6E3','#C5F56B']);
  const LABELS=Object.freeze(['Sem registro','Menor volume relativo','Volume intermediário','Maior volume relativo']);
  const pair=d=>[{d},{d,mirror:true}];

  // Sculpted athletic rectus abdominis (4 organic paired segments tapering to athletic V-line)
  const abs=[
    ...pair('M113 153 C118 151 124 152 128 154 L128 172 C122 174 115 173 112 170 C110 164 110 158 113 153 Z'),
    ...pair('M112 177 C117 176 123 177 128 178 L128 197 C122 199 116 198 112 195 C110 189 110 183 112 177 Z'),
    ...pair('M113 202 C118 201 124 202 128 203 L128 223 C121 225 116 223 113 218 C111 213 111 207 113 202 Z'),
    ...pair('M115 228 C120 227 125 228 128 230 L128 251 C122 249 117 244 115 237 C114 234 114 231 115 228 Z')
  ];

  // Sweeping external obliques framing the athletic V-taper waist
  const obliques=[
    ...pair('M86 147 C93 150 101 154 107 160 C109 170 109 182 106 193 L97 199 C91 183 87 165 86 147 Z'),
    ...pair('M98 204 L107 197 C109 212 110 226 113 239 L120 250 C110 248 103 243 99 237 C99 225 99 215 98 204 Z')
  ];

  // Anterior upper torso & arms (all paths strictly M/L/Q/C/Z coordinate pairs for warpPoint/morphPath)
  const upperFront={
    chest:pair('M127 104 C117 100 103 98 92 100 C84 104 81 112 81 121 C82 131 85 138 92 143 C102 149 117 150 128 144 L128 108 C128 106 128 105 127 104 Z'),
    frontDelts:pair('M74 94 C83 94 92 98 96 105 C89 116 84 128 80 141 L71 146 C66 138 66 126 68 115 C69 105 71 98 74 94 Z'),
    sideDelts:pair('M66 95 C53 98 45 111 45 128 C45 140 49 149 54 156 C62 150 68 139 71 127 C74 114 73 102 66 95 Z'),
    upperTraps:pair('M115 71 C110 81 98 87 82 92 L101 96 C112 96 120 94 124 91 L120 77 Z'),
    biceps:pair('M55 156 C63 153 69 148 73 142 C75 158 70 176 64 188 C58 195 51 195 47 187 C44 179 46 167 51 159 Z'),
    forearms:pair('M42 195 C49 190 57 191 62 198 C64 214 55 234 47 252 L35 255 C34 238 37 213 42 195 Z'),
    abs,obliques
  };

  // Posterior upper torso & arms
  const upperBack={
    upperTraps:pair('M116 71 C109 82 97 88 81 93 L79 98 C95 104 112 107 128 102 L128 82 Z'),
    rearDelts:pair('M73 95 C84 95 93 101 99 110 C94 122 87 133 80 143 L70 147 C62 138 61 124 64 111 C65 104 69 98 73 95 Z'),
    sideDelts:pair('M66 95 C53 98 45 111 45 128 C45 140 49 149 54 156 C62 150 68 139 71 127 C74 114 73 102 66 95 Z'),
    // Middle trapezius and deeper rhomboids are adjacent schematic regions.
    // They are not literal layer boundaries or a cutaway anatomy plate.
    midTraps:pair('M86 102 C100 108 115 109 128 106 L128 124 C118 127 109 127 99 121 L90 111 Z'),
    rhomboids:pair('M108 128 C115 129 122 129 128 127 L128 162 C119 156 111 148 104 138 Z'),
    // Wide athletic V-taper latissimus dorsi fanning cleanly under rear delts down to waist
    lats:pair('M78 135 C89 142 100 146 109 147 C117 161 122 175 123 190 L121 231 C116 241 111 247 105 250 C96 232 90 211 85 189 C81 170 78 152 78 135 Z'),
    // Sculpted horseshoe triceps (lateral + long head)
    triceps:[
      ...pair('M54 156 C61 154 66 149 69 143 C68 158 63 174 56 186 C51 192 45 189 45 180 C45 171 49 162 54 156 Z'),
      ...pair('M72 142 C76 156 73 175 66 189 C62 195 57 195 54 191 C61 179 66 165 69 151 Z')
    ],
    forearms:pair('M42 195 C48 191 57 192 62 199 C62 215 54 235 47 252 L35 255 C34 238 37 213 42 195 Z')
  };

  // Anterior lower body (lowerTransform space: translate(26 238) scale(.8))
  const lowerFront={
    quadriceps:[
      // Rectus femoris (central sculpted sweep extending cleanly into upper hip)
      ...pair('M96 74 C88 94 84 118 84 145 C84 167 87 186 92 200 L97 206 C102 192 106 171 107 148 C109 122 109 98 107 82 Z'),
      // Vastus lateralis (athletic outer sweep hugging thigh contour)
      ...pair('M83 76 C70 90 64 115 64 143 C64 166 71 188 81 201 L88 203 C82 182 80 158 81 131 C82 110 86 94 91 83 Z'),
      // Vastus medialis / VMO (sculpted teardrop hugging the patella)
      ...pair('M112 135 C109 156 106 175 101 190 L98 206 C106 211 115 205 118 193 C122 178 119 155 112 135 Z')
    ],
    adductors:pair('M113 68 L127 94 C126 112 123 131 120 149 C118 160 116 168 114 176 L109 167 C109 145 110 120 107 93 Z')
  };

  // Posterior lower body
  const lowerBack={
    hipAbductors:pair('M81 30 C95 33 110 40 123 53 L126 61 C111 52 97 51 87 57 C77 64 71 76 68 91 L65 85 C67 60 73 41 81 30 Z'),
    glutes:pair('M89 50 C105 47 120 57 128 69 L128 106 C121 122 106 127 91 125 C76 122 67 112 66 96 C66 77 74 59 89 50 Z'),
    hamstrings:[
      // Biceps femoris (lateral hamstring)
      ...pair('M70 123 C80 129 91 130 97 130 C97 154 93 179 88 198 L80 211 C71 194 65 171 65 149 C65 139 67 130 70 123 Z'),
      // Semitendinosus & semimembranosus (medial hamstring)
      ...pair('M102 130 C111 130 120 124 124 116 C123 140 121 164 117 187 L112 209 L101 212 L95 197 C99 176 103 153 102 130 Z')
    ],
    calves:[
      // Lateral gastrocnemius head
      ...pair('M79 229 C69 239 65 256 68 275 C71 289 77 298 83 302 C89 293 92 273 92 252 L88 234 Z'),
      // Medial gastrocnemius head (anatomically fuller diamond peak)
      ...pair('M97 230 C107 229 114 240 117 254 C119 272 113 291 104 302 C96 297 93 280 94 252 Z'),
      // Soleus & lean Achilles tendon taper
      ...pair('M69 283 C73 295 79 305 87 308 L90 334 L97 334 L101 308 C109 304 114 293 116 281 C114 310 105 329 101 345 L89 345 C86 327 75 310 69 283 Z')
    ]
  };

  const regionNames={
    chest:'Peitoral maior',frontDelts:'Deltoide anterior',sideDelts:'Deltoide lateral',
    rearDelts:'Deltoide posterior',upperTraps:'Trapézio superior',midTraps:'Trapézio médio',
    rhomboids:'Romboides',lats:'Latíssimo do dorso',biceps:'Bíceps',
    triceps:'Tríceps',forearms:'Músculos do antebraço',abs:'Reto do abdômen',obliques:'Oblíquos',quadriceps:'Quadríceps',
    glutes:'Glúteo máximo',hamstrings:'Posteriores da coxa',
    hipAbductors:'Abdutores do quadril',adductors:'Adutores da coxa',
    calves:'Panturrilhas'
  };

  const visibleIds=view=>Object.keys(view==='back'
    ?{...upperBack,...lowerBack}:{...upperFront,...lowerFront});

  const regions=Object.freeze(Object.entries(regionNames).map(([id,label])=>Object.freeze({
    id,label,views:Object.freeze(['front','back'].filter(view=>visibleIds(view).includes(id)))
  })));

  // Thoracolumbar fascia / lumbar erectors (unmapped hatched region on back view)
  const lumbar=pair('M124 166 L128 175 L128 253 L120 263 C114 257 111 251 110 245 C116 234 120 220 121 205 Z');

  // Broad athletic V-taper upper silhouette (joins lowerOutline cleanly at waist x=95.6..164.4 y=248)
  const upperOutline='M96 248 C95 235 94 224 89 205 C83 183 78 162 76 142 L72 125 C67 111 68 95 77 91 L98 86 C109 81 115 75 115 61 L145 61 C145 75 151 81 162 86 L183 91 C192 95 193 111 188 125 L184 142 C182 162 177 183 171 205 C166 224 165 235 164 248';

  // Athletic lower silhouette (leaner hip flare, strong outer quad sweep, sculpted knee & calf, clean planted feet)
  const lowerOutline='M87 12 L84 31 C74 47 65 70 64 96 C62 125 63 156 71 183 L78 213 C74 227 64 244 65 267 C66 292 77 316 84 342 L85 360 C84 369 72 375 63 380 C59 383 61 387 71 387 L106 387 C113 387 115 383 113 377 L107 361 L107 342 C108 317 118 293 119 267 C119 247 114 230 117 213 L123 176 L126 138 C128 128 132 128 134 138 L137 176 L143 213 C146 230 141 247 141 267 C142 293 152 317 153 342 L153 361 L147 377 C145 383 147 387 154 387 L189 387 C199 387 201 383 197 380 C188 375 176 369 175 360 L176 342 C183 316 194 292 195 267 C196 244 186 227 182 213 L189 183 C197 156 198 125 196 96 C195 70 186 47 176 31 L173 12';

  // Athletic arm & clean editorial silhouette hand (sculpted deltoid, brachioradialis flare, crisp thumb + unified tapered hand)
  const arm='M78 91 C60 89 47 100 44 117 C41 133 42 149 39 166 L36 188 C32 197 30 207 30 218 L25 250 L19 265 C17 271 18 278 21 281 C23 282 26 278 27 272 L29 267 L28 286 C29 293 34 295 37 290 L42 276 C46 268 48 261 46 254 L56 227 C64 212 67 202 64 191 C71 174 75 157 77 142 C84 129 86 116 83 103 Z';

  // Sleek chiseled athletic cranium & strong jawline
  const head='M113 42 C109 32 110 18 117 11 C124 7 136 7 143 11 C150 18 151 32 147 42 L144 55 C140 65 135 71 130 72 C125 71 120 65 116 55 Z';

  // Neutral structural anatomy (patella, tibia/shin ridge, Achilles heel)
  const lowerNeutralFront=[
    ...pair('M83 215 C91 210 103 210 111 216 L110 229 C102 236 90 236 83 229 Z'),
    ...pair('M88 242 L95 244 C95 270 98 304 98 339 L91 344 C87 321 80 291 80 269 Z'),
    ...pair('M108 244 C114 257 111 278 104 318 L100 336 L99 292 L101 258 Z')
  ];
  const lowerNeutralBack=[
    ...pair('M88 347 L101 347 L103 366 L99 377 L87 377 L90 362 Z'),
    ...pair('M83 215 L96 223 L111 215 L111 226 L96 233 L83 226 Z')
  ];

  const lowerTransform='translate(26 238) scale(.8)';
  const safe=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const path=(part,attrs='')=>'<path d="'+part.d+'"'+(part.mirror?' transform="translate(260 0) scale(-1 1)"':'')+attrs+'/>';
  const paths=parts=>parts.map(part=>path(part)).join('');
  const amount=value=>Number(value).toLocaleString('pt-BR',{maximumFractionDigits:1});

  // Shared geometry; anthropometry never inherits training heat-map semantics.
  function outline(uid){
    return '<g class="muscle-body-outline" fill="url(#'+uid+'-skin)" stroke="#638096" stroke-width="1.05" stroke-linejoin="round" aria-hidden="true">'+
      path({d:arm})+path({d:arm,mirror:true})+
      '<path d="'+lowerOutline+' Z" transform="'+lowerTransform+'" stroke="none"/>'+
      '<path d="'+upperOutline+' Z" stroke="none"/>'+
      '<path d="'+lowerOutline+'" transform="'+lowerTransform+'" fill="none"/>'+
      '<path d="'+upperOutline+'" fill="none"/>'+
      path({d:head})+
      '</g>';
  }

  // Continuous bounded horizontal warp of the existing absolute SVG paths.
  // The same function maps the anatomy and marker anchors. Training never uses it.
  const blend=(a,b,t)=>a+(b-a)*Math.max(0,Math.min(1,t));
  function warpPoint(x,y,shape={},view='front'){
    const get=k=>Number.isFinite(shape?.[k])?Math.max(.87,Math.min(1.13,shape[k])):1;
    const side=(x<130)===(view==='front')?'Right':'Left',d=Math.abs(x-130);
    const global=1+(get('weight')-1)*Math.max(0,Math.min(1,(y-65)/40));
    const chest=get('chest'),abdomen=get('abdomen'),hip=get('hip');
    const trunk=y<85?blend(1,get('neck'),(y-65)/20):y<105?blend(get('neck'),chest,(y-85)/20):y<165?chest:y<245?blend(chest,abdomen,(y-165)/65):blend(abdomen,hip,(y-245)/55);
    const arm=blend(get('arm'+side),get('forearm'+side),(y-185)/35);
    const armGain=blend(1,arm,Math.min((y-100)/35,(270-y)/22));
    const upper=blend(trunk,armGain,(d-40)/28);
    const thigh=blend(hip,get('thigh'+side),(y-290)/45);
    const calf=blend(get('thigh'+side),get('calf'+side),(y-415)/30);
    const lower=y<415?thigh:blend(calf,1,(y-490)/45);
    const local=y<285?upper:blend(upper,lower,(y-285)/35);
    const f=blend(1,local,(y-65)/35);
    return {x:Math.round((130+(x-130)*f*global)*100)/100,y};
  }

  function morphPath(part,shape,view,lower=false){
    if(!shape)return path(part);
    const d=part.d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g,(_,a,b)=>{
      const x=part.mirror?260-Number(a):Number(a),y=Number(b);
      const p=warpPoint(lower?26+.8*x:x,lower?238+.8*y:y,shape,view);
      return (lower?Math.round((p.x-26)/.8*100)/100:p.x)+' '+y;
    });
    return '<path d="'+d+'"/>';
  }

  function morphOutline(uid,shape,view,ghost=false){
    if(!shape)return outline(uid);
    const p=(d,mirror=false,lower=false)=>morphPath({d,mirror},shape,view,lower);
    const lower=p(lowerOutline+' Z',false,true),upper=p(upperOutline+' Z');
    const openLower=p(lowerOutline,false,true),openUpper=p(upperOutline);
    return '<g class="muscle-body-outline" aria-hidden="true" '+(ghost?'fill="none" stroke="#9eafbc" stroke-dasharray="4 4" opacity=".8"':'fill="url(#'+uid+'-skin)" stroke="#638096"')+' stroke-width="1.05" stroke-linejoin="round">'+
      p(arm)+p(arm,true)+(ghost?'':'<g stroke="none"><g transform="'+lowerTransform+'">'+lower+'</g>'+upper+'</g>')+
      '<g fill="none"><g transform="'+lowerTransform+'">'+openLower+'</g>'+openUpper+'</g>'+p(head)+'</g>';
  }

  // Separate illustrative silhouette in composition mode. Keep the exact
  // training paths; do not add tissue estimates to measured circumferences.
  function compositionGeometry(visual){
    const level=a=>Number.isFinite(a?.level)?Math.max(0,Math.min(1,a.level)):null;
    const fat=level(visual?.fat),muscle=level(visual?.muscle);
    const inner=.90+.18*(muscle??.5),shell=.02+.10*(fat??.3);
    return {fat,muscle,inner:{weight:inner},outer:{weight:Math.min(1.13,inner+shell)}};
  }

  function measurementFigure({view='front',markers=[],shape=null,baseline=null,callouts=false,globalCallouts=[],composition=null}={}){
    view=view==='back'?'back':'front';
    const uid='forja-measure-body-'+(++sequence);
    const geom=composition?compositionGeometry(composition):null;
    const outer=geom?geom.outer:shape,inner=geom?geom.inner:shape;
    const tissueOpacity=geom?.fat==null?0:.12+.60*geom.fat;
    const muscleOpacity=geom?.muscle==null?.82:.55+.43*geom.muscle;
    const regionsLayer=(area,lower=false)=>Object.values(area).map(parts=>parts.map(part=>morphPath(part,inner,view,lower)).join('')).join('');
    const points=(Array.isArray(markers)?markers:[]).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=260&&p.y>=0&&p.y<=564);
    const globals=(Array.isArray(globalCallouts)?globalCallouts:[]).filter(p=>p&&(p.side==='left'||p.side==='right')&&Number.isFinite(p.labelY)&&p.labelY>=45&&p.labelY<=519);
    const globalLayer=callouts&&globals.length?'<g class="body-global-callouts" fill="none" stroke="#82A8B9" stroke-width="1" aria-hidden="true"><path d="M 4 52 H -2 V 512 H 4 M 256 52 H 262 V 512 H 256" opacity=".65"/>'+globals.map(p=>'<path d="M '+(p.side==='left'?-2:262)+' '+p.labelY+' H '+(p.side==='left'?-11:271)+'" stroke="'+(p.selected?'#F2C36B':'#82A8B9')+'" opacity="'+(p.known||p.selected?'.95':'.35')+'"/>').join('')+'</g>':'';
    return '<svg xmlns="http://www.w3.org/2000/svg" class="muscle-body-svg body-anatomy-svg" data-body-anatomy-view="'+view+'" viewBox="'+(callouts?'-100 0 460 564':'0 0 260 564')+'" role="img" aria-labelledby="'+uid+'-title '+uid+'-desc">'+
      '<title id="'+uid+'-title">Modelo corporal · '+(view==='back'?'Costas':'Frente')+'</title>'+
      '<desc id="'+uid+'-desc">Modelo ilustrativo: variação visual relativa às aferições, não reprodução anatômica individual nem composição por região. Use os controles de medidas para consultar dados.</desc>'+
      '<defs>'+
        '<linearGradient id="'+uid+'-skin" x1="0" x2="1" y1="0" y2=".32">'+
          '<stop offset="0" stop-color="#1D2E3C"/><stop offset=".24" stop-color="#2B4053"/><stop offset=".5" stop-color="#3A546A"/><stop offset=".76" stop-color="#293E50"/><stop offset="1" stop-color="#1B2B39"/>'+
        '</linearGradient>'+
        (geom&&geom.fat!==null?'<linearGradient id="'+uid+'-adipose-skin" x1="0" x2="1"><stop offset="0" stop-color="#946335"/><stop offset=".5" stop-color="#D8AF73"/><stop offset="1" stop-color="#946335"/></linearGradient>':'')+
      '</defs>'+
      morphOutline(uid,outer,view)+
      (geom&&geom.fat!==null?'<g class="body-fat-layer" opacity="'+tissueOpacity.toFixed(3)+'" aria-hidden="true">'+morphOutline(uid+'-adipose',outer,view)+'</g>':'')+
      '<g'+(geom?' class="body-muscle-layer"':'')+' fill="'+(geom&&geom.muscle!==null?'#5E869C':'#4A6478')+'" stroke="'+(geom?'#9BB8C8':'#7D97A9')+'" stroke-width=".65" stroke-linejoin="round" opacity="'+muscleOpacity.toFixed(3)+'" aria-hidden="true">'+regionsLayer(view==='back'?upperBack:upperFront)+
      '<g transform="'+lowerTransform+'">'+regionsLayer(view==='back'?lowerBack:lowerFront,true)+'</g></g>'+
      (baseline?morphOutline(uid,baseline,view,true):'')+globalLayer+
      '<g aria-hidden="true">'+points.map(p=>{
        const q=shape?warpPoint(p.x,p.y,shape,view):p,selected=!!p.selected;
        const line=callouts&&Number.isFinite(p.labelY)&&(p.side==='left'||p.side==='right')?'<path d="M '+q.x+' '+q.y+' L '+(p.side==='left'?-2:262)+' '+p.labelY+' L '+(p.side==='left'?-11:271)+' '+p.labelY+'" fill="none" stroke="'+(selected?'#F2C36B':'#7FBBCF')+'" stroke-width="1.15" opacity="'+(p.known||selected?'.95':'.35')+'"/>':'';
        return line+'<circle cx="'+q.x+'" cy="'+q.y+'" r="'+(selected?5.8:3.7)+'" fill="'+(selected?'#F2C36B':'#9ADBE8')+'" stroke="#1B2A38" stroke-width="1.2" opacity="'+(p.known||selected||!callouts?'1':'.45')+'"/>';
      }).join('')+'</g></svg>';
  }

  let sequence=0;
  function figure({view='front',rows=[],selected=null,cardioRegions=[],muayRegions=[],planned=false}={}){
    view=view==='back'?'back':'front';
    const uid='forja-muscle-body-'+(++sequence),viewLabel=view==='back'?'Costas':'Frente';
    const byId=new Map((Array.isArray(rows)?rows:[]).filter(row=>row&&regionNames[row.id]).map(row=>[row.id,row]));
    const cardioIds=new Set((Array.isArray(cardioRegions)?cardioRegions:[]).filter(id=>regionNames[id]));
    const muayIds=new Set((Array.isArray(muayRegions)?muayRegions:[]).filter(id=>regionNames[id]));

    const renderRegions=area=>Object.entries(area).map(([id,parts])=>{
      const row=byId.get(id),rawTotal=Number(row?.total);
      const total=Number.isFinite(rawTotal)&&rawTotal>0?rawTotal:0;
      const rawLevel=Number(row?.level),level=total>0&&Number.isInteger(rawLevel)?Math.max(1,Math.min(3,rawLevel)):0;
      const label=regionNames[id],chosen=selected===id,stairCardio=cardioIds.has(id),muay=muayIds.has(id);
      if(planned)return '<g fill="'+PALETTE[level]+'" stroke="#1A2936" stroke-width=".75" stroke-linejoin="round">'+paths(parts)+'</g>';
      const description=label+': '+LABELS[level]+'. '+amount(total)+' séries equivalentes estimadas no período.'+
        (stairCardio?' Escada registrada: participação provável, sem equivalência com séries.':'')+
        (muay?' Muay Thai registrado: participação muscular provável e qualitativa, sem séries adicionais.':'')+' Toque para ver detalhes.';
      const baseStroke=chosen?'#141313':level===0?'#4F6C80':'#182633';
      const baseWidth=chosen?'3.1':level===0?'.75':'.85';
      // Dual-contrast selection rim: dark backing + crisp FORJA coral/ivory ring legible on both #171717 and #F3EDE3
      const selectedRing=chosen?'<g class="muscle-body-selected-ring" fill="none" stroke="#F2797D" stroke-width="1.65" stroke-linejoin="round" pointer-events="none">'+paths(parts)+'</g>':'';
      // Exposure overlays sit cleanly on perimeter without altering volume fill color
      const muayOverlay=muay?'<g class="muscle-body-muay-ring" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">'+
        '<g stroke="#141313" stroke-width="2.3" opacity=".55">'+paths(parts)+'</g>'+
        '<g stroke="#F2797D" stroke-width="1.45" stroke-dasharray="4 2.4">'+paths(parts)+'</g></g>':'';
      const cardioOverlay=stairCardio?'<g class="muscle-body-cardio-ring" fill="none" stroke-linejoin="round" stroke-linecap="round" pointer-events="none">'+
        '<g stroke="#141313" stroke-width="2.1" opacity=".5">'+paths(parts)+'</g>'+
        '<g stroke="#F2C36B" stroke-width="1.35" stroke-dasharray="1.8 2.4">'+paths(parts)+'</g></g>':'';
      return '<g class="muscle-body-region'+(chosen?' is-selected':'')+(stairCardio?' is-stair-cardio':'')+(muay?' is-muay-exposure':'')+'" role="button" tabindex="0" focusable="true" '+
        'data-action="muscle-region" data-muscle="'+id+'" data-muscle-region="'+id+'" data-level="'+level+'" data-total="'+total+'" '+
        (stairCardio?'data-stair-cardio="true" ':'')+(muay?'data-muay-exposure="true" ':'')+
        'aria-controls="muscle-map-detail" aria-pressed="'+chosen+'" aria-label="'+safe(description)+'" '+
        'fill="'+PALETTE[level]+'" stroke="'+baseStroke+'" stroke-width="'+baseWidth+'" stroke-linejoin="round"'+
        (chosen?' filter="url(#'+uid+'-sel)"':'')+'>'+
        '<title>'+safe(description)+'</title>'+
        paths(parts)+
        '<g fill="url(#'+uid+'-sheen)" stroke="none" pointer-events="none" opacity="'+(level===0?'.2':'.26')+'">'+paths(parts)+'</g>'+
        muayOverlay+cardioOverlay+selectedRing+'</g>';
    }).join('');

    const unmapped=(id,label,parts)=>'<g class="muscle-body-unmapped" data-muscle-unmapped="'+id+'" aria-label="'+label+': não estimado pelo catálogo" '+
      'fill="url(#'+uid+'-unmapped)" stroke="#516B7E" stroke-width=".65" stroke-linejoin="round">'+
      '<title>'+label+': não estimado pelo catálogo</title>'+paths(parts)+'</g>';

    const lowerContours=view==='back'
      ?'M130 40 L130 106 M70 116 C89 130 109 128 122 117 M190 116 C171 130 151 128 138 117 M84 218 L96 225 L110 218 M176 218 L164 225 L150 218 M93 345 L95 371 M167 345 L165 371'
      :'M84 48 C101 59 118 78 126 97 M176 48 C159 59 142 78 134 97 M130 38 L130 68 M88 216 C95 212 103 213 108 217 M172 216 C165 212 157 213 152 217 M96 244 L103 339 M164 244 L157 339';

    const upperContours=view==='back'
      ?'M116 60 C124 64 136 64 144 60 M130 74 L130 250 M100 112 C98 130 105 142 112 149 M160 112 C162 130 155 142 148 149'
      :'M114 40 C113 46 115 51 118 53 M146 40 C147 46 145 51 142 53 M116 74 L124 93 M144 74 L136 93 M96 96 C110 94 121 97 127 102 M164 96 C150 94 139 97 133 102 M130 105 L130 250';

    return '<svg xmlns="http://www.w3.org/2000/svg" class="muscle-body-svg" data-muscle-body-view="'+view+'" viewBox="0 0 260 564" '+
      'role="group" aria-labelledby="'+uid+'-title '+uid+'-desc" focusable="false">'+
      '<title id="'+uid+'-title">Mapa do corpo completo · '+viewLabel+'</title>'+
      (planned?'<desc id="'+uid+'-desc">Séries diretas planejadas por região.</desc>':'<desc id="'+uid+'-desc">Regiões musculares com volume relativo dos treinos registrados. Selecione uma região para consultar os detalhes. '+
      'Regiões hachuradas não são estimadas pelo catálogo. Os lados recebem a mesma cor porque os registros não distinguem direita e esquerda. '+
      'Contornos de Muay Thai (quando presentes) indicam apenas regiões provavelmente envolvidas na atividade, sem alterar as cores das séries. '+
      'Localização esquemática; não mede ativação, hipertrofia ou necessidade individual de treino.</desc>')+
      '<style>'+
        '.muscle-body-region{cursor:pointer;transition:filter 220ms cubic-bezier(.16,1,.3,1),opacity 180ms ease}'+
        '.muscle-body-region:hover{filter:brightness(1.14)}'+
        '.muscle-body-region:focus-visible{outline:none;stroke:#F2797D;stroke-width:2.4}'+
        '@media(prefers-reduced-motion:reduce){.muscle-body-region{transition:none}}'+
      '</style>'+
      '<defs>'+
        '<linearGradient id="'+uid+'-skin" x1="0" x2="1" y1="0" y2=".32">'+
          '<stop offset="0" stop-color="#1D2E3C"/><stop offset=".24" stop-color="#2B4053"/><stop offset=".5" stop-color="#3A546A"/><stop offset=".76" stop-color="#293E50"/><stop offset="1" stop-color="#1B2B39"/>'+
        '</linearGradient>'+
        '<linearGradient id="'+uid+'-sheen" x1="0" x2=".9" y1="0" y2="1">'+
          '<stop offset="0" stop-color="#F3EDE3" stop-opacity=".42"/><stop offset=".45" stop-color="#F3EDE3" stop-opacity="0"/><stop offset="1" stop-color="#0D161E" stop-opacity=".44"/>'+
        '</linearGradient>'+
        '<pattern id="'+uid+'-unmapped" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">'+
          '<rect width="7" height="7" fill="#20303F"/><path d="M0 0 L0 7" stroke="#758FA2" stroke-width="1" opacity=".46"/>'+
        '</pattern>'+
        '<filter id="'+uid+'-sel" x="-16%" y="-16%" width="132%" height="132%">'+
          '<feDropShadow dx="0" dy="0" stdDeviation="2.6" flood-color="#F2797D" flood-opacity=".62"/>'+
        '</filter>'+
      '</defs>'+
      '<ellipse cx="130" cy="548" rx="64" ry="6" fill="#0B1117" opacity=".26" aria-hidden="true"/>'+
      '<g class="muscle-body-keyline" fill="none" stroke="#111A22" stroke-width="2.4" stroke-linejoin="round" opacity=".58" aria-hidden="true">'+
        path({d:arm})+path({d:arm,mirror:true})+
        '<path d="'+lowerOutline+'" transform="'+lowerTransform+'"/>'+
        '<path d="'+upperOutline+'"/>'+
        path({d:head})+
      '</g>'+
      outline(uid)+
      (view==='back'?unmapped('lumbar','Região lombar',lumbar):'')+
      '<g class="muscle-body-lower-neutral" transform="'+lowerTransform+'" fill="#233748" stroke="#536E82" stroke-width=".65" stroke-linejoin="round" aria-hidden="true">'+
      paths(view==='back'?lowerNeutralBack:lowerNeutralFront)+'</g>'+
      renderRegions(view==='back'?upperBack:upperFront)+
      '<g transform="'+lowerTransform+'">'+renderRegions(view==='back'?lowerBack:lowerFront)+'</g>'+
      '<g class="muscle-body-contours" fill="none" stroke="#C7D9E4" stroke-width=".68" stroke-linecap="round" opacity=".32" pointer-events="none" aria-hidden="true">'+
        '<path d="'+upperContours+'"/>'+
        '<path d="M41 190 L57 195 M219 190 L203 195 M36 252 L46 255 M224 252 L214 255"/>'+
        '<g transform="'+lowerTransform+'">'+
          '<path d="'+lowerContours+'"/>'+
          '<path d="M88 352 L104 352 M172 352 L156 352 M72 377 L104 379 M188 377 L156 379"/>'+
        '</g>'+
      '</g>'+
      '</svg>';
  }

  const api={VERSION:1,PALETTE,LABELS,regions,visibleIds,figure,measurementFigure,warpPoint,compositionGeometry};
  root.ForjaMuscleBody=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);

import{_ as e,c as t,v as n}from"./universal-CeCNF4d1.js";import{D as r,S as i,a,b as o,c as s,i as c,n as l,o as u,t as d,w as f,x,y}from"./index-Di8uH-IM.js";import{t as h}from"./CameraCoachPanel-BFP82Iuv.js";var g={traps:{id:`Trapezius`,en:`Traps`},front_delts:{id:`Bahu Depan & Samping`,en:`Front & Side Delts`},rear_delts:{id:`Bahu Belakang`,en:`Rear Delts`},chest:{id:`Dada (Pectorals)`,en:`Chest (Pecs)`},biceps:{id:`Bisep`,en:`Biceps`},triceps:{id:`Trisep`,en:`Triceps`},forearms:{id:`Lengan Bawah`,en:`Forearms`},abs:{id:`Otot Perut (Abs)`,en:`Abs`},obliques:{id:`Perut Samping (Obliques)`,en:`Obliques`},lats:{id:`Sayap Punggung (Lats)`,en:`Lats`},mid_back:{id:`Punggung Tengah`,en:`Mid-Back`},lower_back:{id:`Punggung Bawah`,en:`Lower Back`},glutes:{id:`Bokong (Glutes)`,en:`Glutes`},quads:{id:`Paha Depan (Quads)`,en:`Quads`},hamstrings:{id:`Paha Belakang`,en:`Hamstrings`},calves:{id:`Betis (Calves)`,en:`Calves`}},_=0;function v(e,t){let{primary:n,secondary:r}=function(e,t){let n=e.toLowerCase();if(n.includes(`cobra`))return{primary:[`abs`],secondary:[`lower_back`,`chest`]};if(n.includes(`child`))return{primary:[`lats`,`lower_back`],secondary:[`rear_delts`,`glutes`]};if(n.includes(`cat-cow`))return{primary:[`lower_back`,`mid_back`],secondary:[`abs`]};if(n.includes(`lumbar`)||n.includes(`spine`))return{primary:[`lower_back`,`obliques`],secondary:[`glutes`]};if(n.includes(`quad stretch`))return{primary:[`quads`],secondary:[`glutes`]};if(n.includes(`hamstring stretch`))return{primary:[`hamstrings`],secondary:[`lower_back`,`calves`]};if(n.includes(`chest stretch`)||n.includes(`chest opener`)||n.includes(`doorway`)||n.includes(`side-lying`))return{primary:[`chest`,`front_delts`],secondary:[`biceps`,`mid_back`]};if(n.includes(`tricep`)&&n.includes(`stretch`))return{primary:[`triceps`],secondary:[`lats`]};if(n.includes(`bicep`)&&n.includes(`stretch`))return{primary:[`biceps`],secondary:[`chest`,`forearms`]};if(n.includes(`forearm`)&&n.includes(`stretch`))return{primary:[`forearms`],secondary:[`biceps`]};if(n.includes(`diamond`)||n.includes(`close-grip`)||n.includes(`squeeze press`))return{primary:[`chest`,`triceps`],secondary:[`front_delts`,`abs`]};if(n.includes(`pike push`))return{primary:[`front_delts`,`triceps`],secondary:[`chest`,`traps`]};if(n.includes(`push-up`)||n.includes(`pushup`)||n.includes(`push up`))return{primary:[`chest`],secondary:[`triceps`,`front_delts`,`abs`]};if(n.includes(`floor press`)||n.includes(`floor fly`))return{primary:[`chest`],secondary:[`triceps`,`front_delts`]};if(n.includes(`pullover`))return{primary:[`lats`,`chest`],secondary:[`triceps`,`abs`]};if(n.includes(`overhead press`)||n.includes(`arnold`))return{primary:[`front_delts`,`triceps`],secondary:[`traps`,`abs`]};if(n.includes(`lateral raise`)||n.includes(`upright row`))return{primary:[`front_delts`],secondary:[`traps`,`forearms`]};if(n.includes(`front raise`))return{primary:[`front_delts`],secondary:[`chest`,`traps`]};if(n.includes(`reverse fly`)||n.includes(`rear delt`))return{primary:[`rear_delts`,`mid_back`],secondary:[`traps`,`lats`]};if(n.includes(`shrug`))return{primary:[`traps`],secondary:[`forearms`,`mid_back`]};if(n.includes(`renegade`))return{primary:[`lats`,`abs`,`obliques`],secondary:[`mid_back`,`biceps`,`triceps`]};if(n.includes(`row`))return{primary:[`lats`,`mid_back`],secondary:[`rear_delts`,`biceps`,`forearms`]};if(n.includes(`superman`)||n.includes(`swimmer`))return{primary:[`lower_back`,`glutes`],secondary:[`mid_back`,`hamstrings`,`rear_delts`]};if(n.includes(`wrist`)||n.includes(`finger`)||n.includes(`pronation`)||n.includes(`pinch`)||n.includes(`fist`))return{primary:[`forearms`],secondary:[`biceps`]};if(n.includes(`farmer`))return{primary:[`forearms`,`traps`],secondary:[`abs`,`obliques`,`calves`]};if(n.includes(`zottman`)||n.includes(`reverse dumbbell curl`)||n.includes(`hammer`))return{primary:[`biceps`,`forearms`],secondary:[`front_delts`]};if(n.includes(`curl to press`))return{primary:[`biceps`,`front_delts`],secondary:[`triceps`,`forearms`]};if(n.includes(`curl`))return{primary:[`biceps`],secondary:[`forearms`]};if(n.includes(`kickback`)||n.includes(`tricep`)||n.includes(`dip`)||n.includes(`skullcrusher`))return{primary:[`triceps`],secondary:[`front_delts`,`chest`]};if(n.includes(`bulgarian`)||n.includes(`split squat`)||n.includes(`lunge`))return{primary:[`quads`,`glutes`],secondary:[`hamstrings`,`calves`,`abs`]};if(n.includes(`clean & press`)||n.includes(`squat & overhead`))return{primary:[`quads`,`glutes`,`front_delts`],secondary:[`hamstrings`,`triceps`,`abs`,`traps`]};if(n.includes(`goblet`)||n.includes(`sumo`)||n.includes(`squat`)||n.includes(`wall sit`))return{primary:[`quads`,`glutes`],secondary:[`hamstrings`,`abs`,`lower_back`]};if(n.includes(`rdl`)||n.includes(`deadlift`))return{primary:[`hamstrings`,`glutes`],secondary:[`lower_back`,`forearms`,`mid_back`]};if(n.includes(`glute bridge`)||n.includes(`hip thrust`))return{primary:[`glutes`],secondary:[`hamstrings`,`lower_back`,`abs`]};if(n.includes(`calf`))return{primary:[`calves`],secondary:[`quads`]};if(n.includes(`side plank`)||n.includes(`side bridge`)||n.includes(`russian twist`)||n.includes(`heel touch`)||n.includes(`bicycle`)||n.includes(`crossover`)||n.includes(`knee to elbow`))return{primary:[`obliques`,`abs`],secondary:[`lower_back`,`quads`]};if(n.includes(`leg raise`)||n.includes(`flutter`)||n.includes(`v-up`)||n.includes(`dead bug`))return{primary:[`abs`],secondary:[`obliques`,`quads`]};if(n.includes(`mountain climber`))return{primary:[`abs`,`quads`],secondary:[`front_delts`,`obliques`,`calves`]};if(n.includes(`plank`))return{primary:[`abs`,`obliques`],secondary:[`front_delts`,`lower_back`,`glutes`]};if(n.includes(`sit-up`)||n.includes(`situp`)||n.includes(`crunch`))return{primary:[`abs`],secondary:[`obliques`]};if(n.includes(`burpee`))return{primary:[`quads`,`chest`,`abs`],secondary:[`glutes`,`front_delts`,`triceps`,`calves`]};if(n.includes(`skater`)||n.includes(`step-touch`)||n.includes(`step touch`)||n.includes(`side hop`))return{primary:[`glutes`,`quads`],secondary:[`calves`,`hamstrings`,`obliques`]};if(n.includes(`butt kick`)||n.includes(`heel kick`))return{primary:[`hamstrings`,`calves`],secondary:[`quads`,`glutes`]};if(n.includes(`jumping jack`)||n.includes(`step jack`)||n.includes(`star`)||n.includes(`high knee`)||n.includes(`march`))return{primary:[`quads`,`calves`],secondary:[`front_delts`,`abs`,`glutes`]};if(n.includes(`arm circle`)||n.includes(`swing`)||n.includes(`punch`))return{primary:[`front_delts`,`rear_delts`],secondary:[`chest`,`obliques`,`mid_back`]};let r=t.join(` `).toLowerCase(),i=[];return r.includes(`chest`)&&i.push(`chest`),(r.includes(`back`)||r.includes(`lat`))&&i.push(`lats`,`mid_back`),(r.includes(`shoulder`)||r.includes(`delt`))&&i.push(`front_delts`),r.includes(`bicep`)&&i.push(`biceps`),r.includes(`tricep`)&&i.push(`triceps`),(r.includes(`forearm`)||r.includes(`grip`))&&i.push(`forearms`),(r.includes(`abs`)||r.includes(`core`))&&i.push(`abs`),r.includes(`oblique`)&&i.push(`obliques`),(r.includes(`quad`)||r.includes(`leg`))&&i.push(`quads`),r.includes(`hamstring`)&&i.push(`hamstrings`),r.includes(`glute`)&&i.push(`glutes`),(r.includes(`calv`)||r.includes(`calf`))&&i.push(`calves`),i.length===0&&i.push(`abs`,`quads`,`chest`),{primary:i,secondary:[]}}(e,t),a=i();_+=1;let o=`m_${_}_${Math.abs(e.split(``).reduce((e,t)=>e*31+t.charCodeAt(0)|0,7))}`,s=e=>`fill="${n.includes(e)?`url(#${o}_pri)`:r.includes(e)?`url(#${o}_sec)`:`#343a44`}" stroke="${n.includes(e)?`#ffb74d`:r.includes(e)?`#c27830`:`#4b5360`}" stroke-width="0.9" ${(e=>n.includes(e)?`filter="url(#${o}_glow)"`:``)(e)}`,c=n.map(e=>`<span class="hw-muscle-chip is-primary"><span class="hw-m-dot-pri"></span>${g[e][a]}</span>`).join(``),l=r.map(e=>`<span class="hw-muscle-chip is-secondary"><span class="hw-m-dot-sec"></span>${g[e][a]}</span>`).join(``);return`
    <div class="hw-anatomy-card">
      <svg viewBox="0 0 460 280" class="hw-anatomy-svg" role="img" aria-label="${a===`id`?`Otot yang dilatih`:`Affected muscles`}">
        <defs>
          <radialGradient id="${o}_bg" cx="50%" cy="42%" r="65%">
            <stop offset="0%" stop-color="#252930" />
            <stop offset="100%" stop-color="#111317" />
          </radialGradient>
          <linearGradient id="${o}_pri" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffb347" />
            <stop offset="50%" stop-color="#ff6d1f" />
            <stop offset="100%" stop-color="#c93c00" />
          </linearGradient>
          <linearGradient id="${o}_sec" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.72" />
            <stop offset="100%" stop-color="#b45309" stop-opacity="0.62" />
          </linearGradient>
          <filter id="${o}_glow" x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <rect width="460" height="280" rx="14" fill="url(#${o}_bg)" />

        <!-- ================= FRONT FIGURE (cx = 135) ================= -->
        <g transform="translate(135, 10)">
          <!-- Crisp anatomical body outline -->
          <path d="M 0,4 C 11,4 16,13 15,24 C 14,32 10,36 8,38 L 9,44 L 26,48 C 36,50 42,57 44,69 L 49,104 L 56,134 C 58,140 57,147 52,150 C 49,147 48,141 48,136 L 40,105 L 34,74 L 30,78 L 28,118 L 32,140 L 29,192 L 24,234 L 28,246 C 28,251 20,253 15,249 L 13,234 L 10,192 L 4,142 L 0,136 L -4,142 L -10,192 L -13,234 L -15,249 C -20,253 -28,251 -28,246 L -24,234 L -29,192 L -32,140 L -28,118 L -30,78 L -34,74 L -40,105 L -48,136 C -48,141 -49,147 -52,150 C -57,147 -58,140 -56,134 L -49,104 L -44,69 C -42,57 -36,50 -26,48 L -9,44 L -8,38 C -10,36 -14,32 -15,24 C -16,13 -11,4 0,4 Z"
                fill="#171a20" stroke="#7d8694" stroke-width="1.25" stroke-linejoin="round" />

          <!-- Traps (front neck/collar) -->
          <path d="M -23,49 L -9,44 L -2,49 L -18,54 Z" ${s(`traps`)} />
          <path d="M 23,49 L 9,44 L 2,49 L 18,54 Z" ${s(`traps`)} />

          <!-- Front & Side Delts -->
          <path d="M -25,50 C -36,52 -41,60 -40,70 C -34,71 -28,67 -25,58 Z" ${s(`front_delts`)} />
          <path d="M 25,50 C 36,52 41,60 40,70 C 34,71 28,67 25,58 Z" ${s(`front_delts`)} />

          <!-- Chest (Pectoralis Major) -->
          <path d="M -2,52 L -22,54 C -25,62 -24,74 -15,77 C -8,79 -3,76 -2,72 Z" ${s(`chest`)} />
          <path d="M 2,52 L 22,54 C 25,62 24,74 15,77 C 8,79 3,76 2,72 Z" ${s(`chest`)} />

          <!-- Biceps -->
          <path d="M -39,71 C -43,80 -44,92 -42,100 C -37,100 -34,92 -34,75 Z" ${s(`biceps`)} />
          <path d="M 39,71 C 43,80 44,92 42,100 C 37,100 34,92 34,75 Z" ${s(`biceps`)} />

          <!-- Forearms (Front) -->
          <path d="M -42,103 C -47,114 -51,126 -52,135 C -47,136 -43,125 -39,105 Z" ${s(`forearms`)} />
          <path d="M 42,103 C 47,114 51,126 52,135 C 47,136 43,125 39,105 Z" ${s(`forearms`)} />

          <!-- 6-Pack Abs -->
          <rect x="-12" y="80" width="10.5" height="11" rx="3.5" ${s(`abs`)} />
          <rect x="1.5" y="80" width="10.5" height="11" rx="3.5" ${s(`abs`)} />
          <rect x="-11.5" y="93" width="10" height="11" rx="3.5" ${s(`abs`)} />
          <rect x="1.5" y="93" width="10" height="11" rx="3.5" ${s(`abs`)} />
          <path d="M -10.5,106 L -1.5,106 L -1.5,127 L -8.5,120 Z" ${s(`abs`)} />
          <path d="M 10.5,106 L 1.5,106 L 1.5,127 L 8.5,120 Z" ${s(`abs`)} />

          <!-- Obliques -->
          <path d="M -23,78 C -25,92 -24,108 -18,120 L -13,115 C -15,104 -15,90 -14,79 Z" ${s(`obliques`)} />
          <path d="M 23,78 C 25,92 24,108 18,120 L 13,115 C 15,104 15,90 14,79 Z" ${s(`obliques`)} />

          <!-- Quads -->
          <path d="M -25,134 C -28,154 -27,174 -22,188 L -11,188 C -8,172 -8,154 -11,137 Z" ${s(`quads`)} />
          <path d="M 25,134 C 28,154 27,174 22,188 L 11,188 C 8,172 8,154 11,137 Z" ${s(`quads`)} />

          <!-- Calves (front lower leg) -->
          <path d="M -23,196 C -25,210 -23,222 -19,232 L -14,232 C -12,220 -11,208 -13,196 Z" ${s(`calves`)} />
          <path d="M 23,196 C 25,210 23,222 19,232 L 14,232 C 12,220 11,208 13,196 Z" ${s(`calves`)} />

          <text x="0" y="264" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700" letter-spacing="1.2">${a===`id`?`DEPAN`:`FRONT`}</text>
        </g>

        <!-- ================= BACK FIGURE (cx = 325) ================= -->
        <g transform="translate(325, 10)">
          <path d="M 0,4 C 11,4 16,13 15,24 C 14,32 10,36 8,38 L 9,44 L 26,48 C 36,50 42,57 44,69 L 49,104 L 56,134 C 58,140 57,147 52,150 C 49,147 48,141 48,136 L 40,105 L 34,74 L 30,78 L 28,118 L 32,140 L 29,192 L 24,234 L 28,246 C 28,251 20,253 15,249 L 13,234 L 10,192 L 4,142 L 0,136 L -4,142 L -10,192 L -13,234 L -15,249 C -20,253 -28,251 -28,246 L -24,234 L -29,192 L -32,140 L -28,118 L -30,78 L -34,74 L -40,105 L -48,136 C -48,141 -49,147 -52,150 C -57,147 -58,140 -56,134 L -49,104 L -44,69 C -42,57 -36,50 -26,48 L -9,44 L -8,38 C -10,36 -14,32 -15,24 C -16,13 -11,4 0,4 Z"
                fill="#171a20" stroke="#7d8694" stroke-width="1.25" stroke-linejoin="round" />

          <!-- Upper Traps (diamond upper back) -->
          <path d="M 0,44 L 19,50 L 9,74 L 0,80 L -9,74 L -19,50 Z" ${s(`traps`)} />

          <!-- Rear Delts -->
          <path d="M -22,50 C -34,52 -41,60 -40,70 C -33,71 -26,66 -22,58 Z" ${s(`rear_delts`)} />
          <path d="M 22,50 C 34,52 41,60 40,70 C 33,71 26,66 22,58 Z" ${s(`rear_delts`)} />

          <!-- Lats (V-taper wings) -->
          <path d="M -26,68 C -29,84 -25,102 -17,114 L -10,105 L -11,76 Z" ${s(`lats`)} />
          <path d="M 26,68 C 29,84 25,102 17,114 L 10,105 L 11,76 Z" ${s(`lats`)} />

          <!-- Mid-Back / Rhomboids & Erectors -->
          <path d="M -9,77 L -2,82 L -2,108 L -9,104 Z" ${s(`mid_back`)} />
          <path d="M 9,77 L 2,82 L 2,108 L 9,104 Z" ${s(`mid_back`)} />

          <!-- Lower Back -->
          <path d="M -11,108 L 11,108 L 9,124 L -9,124 Z" ${s(`lower_back`)} />

          <!-- Triceps -->
          <path d="M -39,71 C -44,81 -44,93 -42,101 C -37,101 -34,91 -34,75 Z" ${s(`triceps`)} />
          <path d="M 39,71 C 44,81 44,93 42,101 C 37,101 34,91 34,75 Z" ${s(`triceps`)} />

          <!-- Forearms (Back) -->
          <path d="M -42,103 C -47,114 -51,126 -52,135 C -47,136 -43,125 -39,105 Z" ${s(`forearms`)} />
          <path d="M 42,103 C 47,114 51,126 52,135 C 47,136 43,125 39,105 Z" ${s(`forearms`)} />

          <!-- Glutes -->
          <path d="M -2,126 L -22,126 C -29,134 -28,150 -16,154 C -7,156 -2,150 -2,144 Z" ${s(`glutes`)} />
          <path d="M 2,126 L 22,126 C 29,134 28,150 16,154 C 7,156 2,150 2,144 Z" ${s(`glutes`)} />

          <!-- Hamstrings -->
          <path d="M -26,155 C -27,168 -25,180 -21,191 L -10,191 C -8,178 -8,166 -11,156 Z" ${s(`hamstrings`)} />
          <path d="M 26,155 C 27,168 25,180 21,191 L 10,191 C 8,178 8,166 11,156 Z" ${s(`hamstrings`)} />

          <!-- Calves (Gastrocnemius) -->
          <path d="M -23,196 C -26,208 -24,220 -19,232 L -14,232 C -10,220 -10,208 -13,196 Z" ${s(`calves`)} />
          <path d="M 23,196 C 26,208 24,220 19,232 L 14,232 C 10,220 10,208 13,196 Z" ${s(`calves`)} />

          <text x="0" y="264" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700" letter-spacing="1.2">${a===`id`?`BELAKANG`:`BACK`}</text>
        </g>
      </svg>

      <div class="hw-muscle-legend">
        <div class="hw-muscle-legend-row">
          <span class="hw-m-key"><span class="hw-m-dot-pri"></span>${a===`id`?`Otot Utama`:`Primary`}</span>
          ${r.length>0?`<span class="hw-m-key"><span class="hw-m-dot-sec"></span>${a===`id`?`Otot Pendukung`:`Secondary`}</span>`:``}
        </div>
        <div class="hw-muscle-chips">${c}${l}</div>
      </div>
    </div>
  `}var m=`saitama_prog_custom_v2_`,b=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,p=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="17" x2="11" y2="17"/><circle cx="17.5" cy="15.5" r="2.5"/><path d="M17.5 11.5V13M17.5 18v1.5M13.5 15.5H15M20 15.5h1.5"/></svg>`,S=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="9" x2="19" y2="9"/><line x1="5" y1="15" x2="19" y2="15"/></svg>`,C=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,w=`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,T=`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,E=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="5" x2="6" y2="19"/><polygon points="18 5 9 12 18 19 18 5" fill="currentColor"/></svg>`,D=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="5" x2="18" y2="19"/><polygon points="6 5 15 12 6 19 6 5" fill="currentColor"/></svg>`,O=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;function k(e){let t=Math.max(5,Math.round(e));return`${String(Math.floor(t/60)).padStart(2,`0`)}:${String(t%60).padStart(2,`0`)}`}function A(e,t){return(t===`auto`?e.mode:t)===`time`?k(e.targetValue):`x${e.targetValue}${e.sets&&e.sets>1?` × ${e.sets}`:``}`}var j=class{cameraPanel=null;modalRaf=null;timerInterval=null;viewMode=`list`;inspectIdx=null;inspectTab=`demo`;settingsOpen=!1;replaceIdx=null;playIdx=0;restTimerLeft=0;startedAtMs=0;totalCameraValid=0;totalCameraRejected=0;completedCount=0;loadedProgramId=null;steps=[];restTimerSec=15;forceMode=`auto`;cleanupBack=null;cleanupEsc=null;isWorkoutActive(){return this.viewMode===`playing`||this.viewMode===`rest`}dispose(){this.cameraPanel?.dispose(),this.cameraPanel=null,this.modalRaf!==null&&(cancelAnimationFrame(this.modalRaf),this.modalRaf=null),this.timerInterval!==null&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.cleanupBack?.(),this.cleanupBack=null,this.cleanupEsc?.(),this.cleanupEsc=null,u(!1)}resetForProgram(){this.dispose(),this.viewMode=`list`,this.inspectIdx=null,this.inspectTab=`demo`,this.settingsOpen=!1,this.replaceIdx=null,this.playIdx=0,this.loadedProgramId=null,this.totalCameraValid=0,this.totalCameraRejected=0,this.completedCount=0}ensureProgramLoaded(e){if(!(this.loadedProgramId===e.id&&this.steps.length>0)){if(this.loadedProgramId=e.id,!e.isCustom)try{let t=localStorage.getItem(m+e.id);if(t){let e=JSON.parse(t);if(Array.isArray(e.steps)&&e.steps.length>0){this.steps=e.steps,this.restTimerSec=typeof e.restTimerSec==`number`?e.restTimerSec:15,this.forceMode=e.forceMode??`auto`;return}}}catch{}this.steps=d(e),this.restTimerSec=e.defaultRestSec??15,this.forceMode=`auto`}}persistCustomization(e){if(!e.isCustom)try{let t={steps:this.steps,restTimerSec:this.restTimerSec,forceMode:this.forceMode};localStorage.setItem(m+e.id,JSON.stringify(t))}catch{}}resetCustomization(e){this.steps=d(e),this.restTimerSec=e.defaultRestSec??15,this.forceMode=`auto`;try{localStorage.removeItem(m+e.id)}catch{}}effectiveMode(e){return this.forceMode===`auto`?e.mode:this.forceMode}adjustStepValue(e,t,n){let r=this.steps[e];if(!r)return 0;let i=this.effectiveMode(r),a=i===`time`?5*t:t;return r.targetValue=Math.min(i===`time`?300:200,Math.max(i===`time`?10:1,r.targetValue+a)),this.persistCustomization(n),r.targetValue}render(n,r,o){this.dispose(),this.ensureProgramLoaded(r);let s=o.profile.challengeProgress?.[r.id]??1,u=()=>{if(this.settingsOpen||this.replaceIdx!==null||this.inspectIdx!==null)return this.settingsOpen=!1,this.replaceIdx=null,this.inspectIdx=null,this.renderModals(n,r,o),!0;if(this.viewMode===`edit`)return this.viewMode=`list`,this.render(n,r,o),!0;if(this.viewMode===`playing`||this.viewMode===`rest`){let e=i()===`id`?`Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.`:`Exit this workout now? Current session progress will not be saved.`;return window.confirm(e)&&(this.viewMode=`list`,this.render(n,r,o)),!0}return!1};this.cleanupBack=a(u);let d=e=>{e.key===`Escape`&&(this.settingsOpen||this.replaceIdx!==null||this.inspectIdx!==null)&&(e.preventDefault(),u())};if(window.addEventListener(`keydown`,d),this.cleanupEsc=()=>window.removeEventListener(`keydown`,d),this.viewMode===`summary`){window.scrollTo({top:0}),this.renderSummary(n,r,s,o);return}if(this.viewMode===`rest`){window.scrollTo({top:0}),this.renderRest(n,r,o);return}if(this.viewMode===`playing`){window.scrollTo({top:0}),this.renderPlayer(n,r,s,o);return}if(this.viewMode===`edit`){window.scrollTo({top:0}),this.renderEditMode(n,r,o);return}let x=i(),y=[`Warm Up`,`Training`,`Cool Down`],h=l(this.steps),g=y.map(n=>{let r=this.steps.map((e,t)=>({ex:e,i:t})).filter(e=>(e.ex.section??`Training`)===n);if(r.length===0)return``;let i=r.map(({ex:n,i:r})=>{let i=A(n,this.forceMode),a=t(n);return`
              <div class="hw-ex-row">
                <div class="hw-ex-drag" aria-hidden="true">${S}</div>
                <button class="hw-ex-thumb-btn" data-inspect-idx="${r}" aria-label="View ${c(n.name)}">
                  ${e(n.name,a)}
                </button>
                <button class="hw-ex-main" data-inspect-idx="${r}">
                  <span class="hw-ex-name">${c(n.name)}</span>
                  <span class="hw-ex-sub tabular">${c(i)}</span>
                </button>
                <button class="hw-ex-replace" data-replace-idx="${r}" aria-label="${f(`replace`)}" title="${f(`replace`)}">${C}</button>
              </div>
            `}).join(``);return`<div class="hw-ex-sec-title">${f(n===`Warm Up`?`sec_warm_up`:n===`Cool Down`?`sec_cool_down`:`sec_training`)}</div>${i}`}).join(``);n.innerHTML=`
      <div class="hw-detail-wrap">
        <div class="hw-detail-hero">
          <img src="${c(r.image)}" alt="${c(r.title)}" />
          <div class="hw-detail-hero-scrim"></div>
          <div class="hw-detail-hero-top">
            <button id="btn-prog-back" class="hw-icon-btn" aria-label="Back">${b}</button>
            ${r.isCustom?`<button id="btn-prog-custom-edit" class="btn btn-sm btn-pill hw-ghost-btn">${x===`id`?`Edit Program`:`Edit Custom`}</button>`:``}
          </div>
        </div>

        <div class="hw-detail-sheet">
          <div class="hw-detail-title-row">
            <h1 class="hw-detail-title">${r.isChallenge?`${x===`id`?`HARI`:`DAY`} ${s}`:c(r.title)}</h1>
            <button id="btn-open-settings" class="hw-icon-btn-plain" aria-label="${f(`workout_settings`)}" title="${f(`workout_settings`)}">${p}</button>
          </div>

          <div class="hw-detail-meta tabular">
            <span class="hw-meta-item">${w} ${h} ${f(`mins`)}</span>
            <span class="hw-meta-item">${T} ${this.steps.length} ${f(`exercises`)}</span>
          </div>

          <div class="hw-ex-header">
            <h2>${f(`exercises`)}</h2>
            <button id="btn-open-edit" class="hw-link-btn">${f(`edit_link`)}</button>
          </div>

          <div class="hw-ex-list">${g}</div>
        </div>

        <div class="hw-sticky-start">
          <button id="btn-prog-start-bottom" class="hw-pill-cta">${f(`start`)}</button>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `,n.querySelector(`#btn-prog-back`)?.addEventListener(`click`,()=>o.navigate(`today`)),n.querySelector(`#btn-prog-custom-edit`)?.addEventListener(`click`,()=>o.openBuilder(r.id)),n.querySelector(`#btn-open-settings`)?.addEventListener(`click`,()=>{this.settingsOpen=!0,this.renderModals(n,r,o)}),n.querySelector(`#btn-open-edit`)?.addEventListener(`click`,()=>{this.viewMode=`edit`,this.render(n,r,o)}),n.querySelector(`#btn-prog-start-bottom`)?.addEventListener(`click`,()=>{o.voiceCoach.unlock(),this.viewMode=`playing`,this.playIdx=0,this.startedAtMs=Date.now(),this.totalCameraValid=0,this.totalCameraRejected=0,this.completedCount=0,this.render(n,r,o)});for(let e of n.querySelectorAll(`[data-inspect-idx]`))e.addEventListener(`click`,()=>{this.inspectIdx=Number(e.dataset.inspectIdx),this.inspectTab=`demo`,this.renderModals(n,r,o)});for(let e of n.querySelectorAll(`[data-replace-idx]`))e.addEventListener(`click`,()=>{this.replaceIdx=Number(e.dataset.replaceIdx),this.renderModals(n,r,o)});this.renderModals(n,r,o)}renderEditMode(n,r,i){let a=this.steps.map((n,r)=>{let i=A(n,this.forceMode),a=t(n);return`
          <div class="hw-ex-row">
            <div class="hw-ex-drag">
              <button class="hw-ex-move-btn" data-move-up="${r}" ${r===0?`disabled`:``} aria-label="Up">&#9650;</button>
              <button class="hw-ex-move-btn" data-move-dn="${r}" ${r===this.steps.length-1?`disabled`:``} aria-label="Down">&#9660;</button>
            </div>
            ${e(n.name,a)}
            <div class="hw-ex-main" style="cursor:default">
              <span class="hw-ex-name">${n.name}</span>
              <div class="hw-stepper">
                <button class="hw-step-btn" data-edit-minus="${r}" aria-label="Decrease">&minus;</button>
                <span class="hw-step-val tabular" id="edit-val-${r}">${i}</span>
                <button class="hw-step-btn" data-edit-plus="${r}" aria-label="Increase">+</button>
              </div>
            </div>
            <button class="hw-ex-replace" data-replace-idx="${r}" aria-label="${f(`replace`)}" title="${f(`replace`)}">${C}</button>
          </div>
        `}).join(``);n.innerHTML=`
      <div class="stack-sm" style="padding-bottom:84px">
        <div class="hw-edit-header">
          <div class="row">
            <button id="btn-edit-back" class="hw-icon-btn-plain" aria-label="Back">${b}</button>
            <h2 style="margin:0;font-size:18px;font-weight:800">${f(`edit_plan`)}</h2>
          </div>
          <div class="row">
            <button id="btn-edit-reset" class="btn btn-sm btn-pill">${f(`reset`)}</button>
            <button id="btn-edit-done" class="btn btn-primary btn-sm btn-pill">${f(`done`)}</button>
          </div>
        </div>

        <div class="panel" style="padding:4px 16px">
          <div class="hw-ex-list">${a}</div>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `;let o=()=>{this.viewMode=`list`,this.render(n,r,i)};n.querySelector(`#btn-edit-back`)?.addEventListener(`click`,o),n.querySelector(`#btn-edit-done`)?.addEventListener(`click`,o),n.querySelector(`#btn-edit-reset`)?.addEventListener(`click`,()=>{this.resetCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-move-up]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.moveUp);if(t<=0)return;let a=this.steps[t-1];this.steps[t-1]=this.steps[t],this.steps[t]=a,this.persistCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-move-dn]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.moveDn);if(t>=this.steps.length-1)return;let a=this.steps[t+1];this.steps[t+1]=this.steps[t],this.steps[t]=a,this.persistCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-edit-minus]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.editMinus);this.adjustStepValue(t,-1,r);let i=n.querySelector(`#edit-val-${t}`),a=this.steps[t];i&&a&&(i.textContent=A(a,this.forceMode))});for(let e of n.querySelectorAll(`[data-edit-plus]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.editPlus);this.adjustStepValue(t,1,r);let i=n.querySelector(`#edit-val-${t}`),a=this.steps[t];i&&a&&(i.textContent=A(a,this.forceMode))});for(let e of n.querySelectorAll(`[data-replace-idx]`))e.addEventListener(`click`,()=>{this.replaceIdx=Number(e.dataset.replaceIdx),this.renderModals(n,r,i)});this.renderModals(n,r,i)}renderModals(e,t,n){let r=e.querySelector(`#hw-modal-host`);r&&(this.modalRaf!==null&&(cancelAnimationFrame(this.modalRaf),this.modalRaf=null),this.settingsOpen?(u(!0),this.renderSettingsSheet(r,e,t,n)):this.replaceIdx===null?this.inspectIdx===null?(u(!1),r.innerHTML=``):(u(!0),this.renderHowToModal(r,e,t,n)):(u(!0),this.renderReplaceSheet(r,e,t,n)))}renderSettingsSheet(e,t,n,r){let a=[10,15,30,45,60],o=i();e.innerHTML=`
      <div class="hw-sheet-backdrop" id="hw-settings-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${f(`workout_settings`)}">
          <div class="row-between">
            <h2 style="margin:0;font-size:20px;font-weight:800">${f(`workout_settings`)}</h2>
            <button id="btn-set-close" class="hw-icon-btn-plain" aria-label="Close">${O}</button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${f(`sound_options`)}</span>
            <button id="btn-set-voice" class="btn btn-sm btn-pill ${r.voiceCoach.isEnabled()?`btn-primary`:``}">
              ${r.voiceCoach.isEnabled()?o===`id`?`Aktif`:`On`:o===`id`?`Mati`:`Off`}
            </button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${f(`reps_time_mode`)}</span>
            <div class="hw-seg-tabs">
              <button class="hw-seg-tab ${this.forceMode===`auto`?`is-active`:``}" data-fmode="auto">Auto</button>
              <button class="hw-seg-tab ${this.forceMode===`reps`?`is-active`:``}" data-fmode="reps">${o===`id`?`Rep`:`Reps`}</button>
              <button class="hw-seg-tab ${this.forceMode===`time`?`is-active`:``}" data-fmode="time">${o===`id`?`Waktu`:`Time`}</button>
            </div>
          </div>

          <div class="hw-sheet-row" style="flex-direction:column;align-items:stretch;gap:10px">
            <div class="row-between">
              <span style="font-weight:600">${f(`rest_timer`)}</span>
              <span class="accent-text tabular" style="font-weight:700">${this.restTimerSec} ${o===`id`?`detik`:`secs`}</span>
            </div>
            <div class="row">
              ${a.map(e=>`<button class="btn btn-sm btn-pill ${this.restTimerSec===e?`btn-primary`:``}" data-rest-opt="${e}">${e}s</button>`).join(``)}
            </div>
          </div>

          <button id="btn-set-done" class="hw-pill-cta" style="margin-top:6px">${f(`done`).toUpperCase()}</button>
        </div>
      </div>
    `;let s=()=>{this.settingsOpen=!1,this.persistCustomization(n),this.render(t,n,r)};e.querySelector(`#btn-set-close`)?.addEventListener(`click`,s),e.querySelector(`#btn-set-done`)?.addEventListener(`click`,s),e.querySelector(`#hw-settings-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&s()}),e.querySelector(`#btn-set-voice`)?.addEventListener(`click`,()=>{let i=!r.voiceCoach.isEnabled();r.voiceCoach.setEnabled(i),i&&r.voiceCoach.speakImmediate(`Voice guide on.`),this.renderSettingsSheet(e,t,n,r)});for(let i of e.querySelectorAll(`[data-fmode]`))i.addEventListener(`click`,()=>{this.forceMode=i.dataset.fmode,this.persistCustomization(n),this.renderSettingsSheet(e,t,n,r)});for(let i of e.querySelectorAll(`[data-rest-opt]`))i.addEventListener(`click`,()=>{this.restTimerSec=Number(i.dataset.restOpt),this.persistCustomization(n),this.renderSettingsSheet(e,t,n,r)})}renderReplaceSheet(n,i,a,o){let c=this.replaceIdx;if(c===null)return;let l=this.steps[c];if(!l)return;let u=function(e){let t=new Set([e.toLowerCase()]),n=[];for(let e of s)for(let r of e.exercises){let e=r.name.toLowerCase();t.has(e)||(t.add(e),n.push({...r}))}return n}(l.name);n.innerHTML=`
      <div class="hw-sheet-backdrop" id="hw-replace-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${f(`replace`)}">
          <div class="row-between">
            <h2 style="margin:0;font-size:18px;font-weight:800">${f(`replace`)} "${l.name}"</h2>
            <button id="btn-rep-close" class="hw-icon-btn-plain" aria-label="Close">${O}</button>
          </div>
          <div class="hw-ex-list" style="max-height:58dvh;overflow-y:auto">
            ${u.map((n,i)=>{let a=t(n);return`
                  <button class="hw-ex-row" data-pick-alt="${i}" style="border-left:none;border-right:none;border-top:none;cursor:pointer">
                    ${e(n.name,a)}
                    <div class="hw-ex-main">
                      <span class="hw-ex-name">${n.name}</span>
                      <span class="hw-ex-sub">${n.focusAreas.map(e=>r(e)).join(` • `)}</span>
                    </div>
                    <span class="accent-text small" style="font-weight:700">${f(`use_ex`)}</span>
                  </button>
                `}).join(``)}
          </div>
        </div>
      </div>
    `;let d=()=>{this.replaceIdx=null,this.renderModals(i,a,o)};n.querySelector(`#btn-rep-close`)?.addEventListener(`click`,d),n.querySelector(`#hw-replace-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&d()});for(let e of n.querySelectorAll(`[data-pick-alt]`))e.addEventListener(`click`,()=>{let t=u[Number(e.dataset.pickAlt)];t&&(this.steps[c]={...t,instructions:[...t.instructions],focusAreas:[...t.focusAreas],section:l.section??`Training`},this.persistCustomization(a)),this.replaceIdx=null,this.render(i,a,o)})}renderHowToModal(e,a,s,c){let l=this.inspectIdx;if(l===null)return;let u=this.steps[l];if(!u)return;let d=i(),h=this.effectiveMode(u),g=A(u,this.forceMode),_=o(u.name,u.instructions),m=x(u.name),b=y(h),p=t(u),S=v(u.name,u.focusAreas);if(e.innerHTML=`
      <div class="hw-howto-backdrop" id="hw-howto-backdrop">
        <div class="hw-howto-sheet" role="dialog" aria-label="${u.name}">
          <div class="hw-howto-header">
            <h2 class="hw-howto-title">${u.name}</h2>
            <button id="btn-howto-replace" class="hw-link-btn">${C} ${f(`replace`)}</button>
          </div>

          <div class="hw-howto-body">
            ${this.inspectTab===`demo`?`<div class="hw-preview-box hw-preview-wide">
                    <canvas id="inspect-demo-canvas" width="640" height="360" class="hw-preview-canvas"></canvas>
                  </div>`:this.inspectTab===`muscle`?S:`<div class="hw-preview-box" style="padding:18px;align-items:flex-start;flex-direction:column;gap:8px;justify-content:center">
                      <div class="hw-section-kicker" style="margin:0">${f(`instructions`)}</div>
                      ${_.map(e=>`<div class="small" style="color:var(--ink)">&bull; ${e}</div>`).join(``)}
                    </div>`}

            <div class="hw-seg-tabs">
              <button id="tab-howto-demo" class="hw-seg-tab ${this.inspectTab===`demo`?`is-active`:``}">${f(`tab_animation`)}</button>
              <button id="tab-howto-muscle" class="hw-seg-tab ${this.inspectTab===`muscle`?`is-active`:``}">${f(`tab_muscle`)}</button>
              <button id="tab-howto-guide" class="hw-seg-tab ${this.inspectTab===`howto`?`is-active`:``}">${f(`tab_howto`)}</button>
            </div>

            <div class="row-between" style="padding:4px 0">
              <span class="hw-section-kicker" style="margin:0">${f(h===`time`?`duration_lbl`:`reps_lbl`)}</span>
              <div class="hw-stepper">
                <button id="btn-rep-minus" class="hw-step-btn" aria-label="Decrease">&minus;</button>
                <span id="val-rep-num" class="hw-step-val tabular">${g}</span>
                <button id="btn-rep-plus" class="hw-step-btn" aria-label="Increase">+</button>
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${f(`instructions`)}</div>
              <div class="stack-sm">
                ${_.map(e=>`<p class="small" style="margin:0;color:var(--ink)">${e}</p>`).join(``)}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${d===`id`?`OTOT TERDAMPAK`:`AFFECTED MUSCLES`}</div>
              <div class="hw-focus-pills" style="margin-bottom:10px">
                ${u.focusAreas.map(e=>`<span class="hw-focus-pill"><span class="hw-focus-dot"></span>${r(e)}</span>`).join(``)}
              </div>
              ${this.inspectTab===`muscle`?``:v(u.name,u.focusAreas)}
            </div>

            <div>
              <div class="hw-section-kicker">${f(`common_mistakes`)}</div>
              <div class="hw-mistake-list">
                ${m.map((e,t)=>`
                  <div class="hw-mistake-row">
                    <span class="hw-mistake-num">${t+1}</span>
                    <div>
                      <div class="hw-mistake-title">${e.title}</div>
                      <div class="hw-mistake-desc">${e.desc}</div>
                    </div>
                  </div>`).join(``)}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${f(`breathing_tips`)}</div>
              <ul class="clean-list">
                ${b.map(e=>`<li class="small">${e}</li>`).join(``)}
              </ul>
            </div>
          </div>

          <div class="hw-howto-footer">
            <div class="hw-nav-pair">
              <button id="btn-mod-prev" class="hw-circle-nav" ${l===0?`disabled`:``} aria-label="Previous">${E}</button>
              <span class="small muted tabular" style="font-weight:700;min-width:34px;text-align:center">${l+1}/${this.steps.length}</span>
              <button id="btn-mod-next" class="hw-circle-nav" ${l>=this.steps.length-1?`disabled`:``} aria-label="Next">${D}</button>
            </div>
            <button id="btn-mod-close" class="hw-pill-cta" style="height:44px;font-size:14.5px">${f(`close`)}</button>
          </div>
        </div>
      </div>
    `,this.inspectTab===`demo`){let t=e.querySelector(`#inspect-demo-canvas`),r=t?.getContext(`2d`),i=performance.now(),a=e=>{if(!t||!r||this.inspectIdx!==l||this.inspectTab!==`demo`)return;let o=(e-i)%2800/2800;n(r,t.width,t.height,u.name,p,o,!1),this.modalRaf=requestAnimationFrame(a)};this.modalRaf=requestAnimationFrame(a)}e.querySelector(`#tab-howto-demo`)?.addEventListener(`click`,()=>{this.inspectTab=`demo`,this.renderHowToModal(e,a,s,c)}),e.querySelector(`#tab-howto-muscle`)?.addEventListener(`click`,()=>{this.inspectTab=`muscle`,this.renderHowToModal(e,a,s,c)}),e.querySelector(`#tab-howto-guide`)?.addEventListener(`click`,()=>{this.inspectTab=`howto`,this.renderHowToModal(e,a,s,c)}),e.querySelector(`#btn-howto-replace`)?.addEventListener(`click`,()=>{this.replaceIdx=l,this.renderModals(a,s,c)}),e.querySelector(`#btn-rep-minus`)?.addEventListener(`click`,()=>{this.adjustStepValue(l,-1,s);let t=e.querySelector(`#val-rep-num`);t&&(t.textContent=A(u,this.forceMode))}),e.querySelector(`#btn-rep-plus`)?.addEventListener(`click`,()=>{this.adjustStepValue(l,1,s);let t=e.querySelector(`#val-rep-num`);t&&(t.textContent=A(u,this.forceMode))}),e.querySelector(`#btn-mod-prev`)?.addEventListener(`click`,()=>{this.inspectIdx=Math.max(0,l-1),this.renderHowToModal(e,a,s,c)}),e.querySelector(`#btn-mod-next`)?.addEventListener(`click`,()=>{this.inspectIdx=Math.min(this.steps.length-1,l+1),this.renderHowToModal(e,a,s,c)});let w=()=>{this.inspectIdx=null,this.render(a,s,c)};e.querySelector(`#btn-mod-close`)?.addEventListener(`click`,w),e.querySelector(`#hw-howto-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&w()})}advanceOrRest(e,t,n){this.completedCount+=1,this.playIdx+=1,this.playIdx<this.steps.length&&this.restTimerSec>0?(this.viewMode=`rest`,this.restTimerLeft=this.restTimerSec):this.viewMode=`playing`,this.render(e,t,n)}renderRest(n,r,i){let a=this.steps[this.playIdx],o=a?t(a):null;n.innerHTML=`
      <div class="panel hw-rest-overlay">
        <div class="kicker">${f(`rest_heading`)}</div>
        <div id="rest-countdown" class="hw-rest-timer tabular">${k(this.restTimerLeft)}</div>
        ${a&&o?`<div class="stack-sm" style="align-items:center">
                ${e(a.name,o,`width:128px;height:86px`)}
                <div class="small muted">${f(`next_up`)} <strong style="color:var(--ink)">${a.name}</strong> (${A(a,this.forceMode)})</div>
              </div>`:``}
        <div class="row" style="margin-top:8px">
          <button id="btn-rest-add" class="btn btn-pill">+15s</button>
          <button id="btn-rest-skip" class="btn btn-primary btn-pill">${f(`skip_rest`)}</button>
        </div>
      </div>
    `,this.timerInterval=window.setInterval(()=>{--this.restTimerLeft;let e=n.querySelector(`#rest-countdown`);e&&(e.textContent=k(Math.max(0,this.restTimerLeft))),this.restTimerLeft<=0&&(this.timerInterval!==null&&window.clearInterval(this.timerInterval),this.timerInterval=null,i.voiceCoach.announce({key:`go_${this.playIdx}`,priority:`setup`,text:`Next exercise.`},Date.now()),this.viewMode=`playing`,this.render(n,r,i))},1e3),n.querySelector(`#btn-rest-add`)?.addEventListener(`click`,()=>{this.restTimerLeft+=15;let e=n.querySelector(`#rest-countdown`);e&&(e.textContent=k(this.restTimerLeft))}),n.querySelector(`#btn-rest-skip`)?.addEventListener(`click`,()=>{this.viewMode=`playing`,this.render(n,r,i)})}renderPlayer(e,n,r,a){let o=this.steps[this.playIdx];if(!o){this.finishWorkout(e,n,r,a);return}let s=i(),l=this.effectiveMode(o),u=o.targetValue,d=`
      <div class="panel row-between">
        <div>
          <div class="kicker">${c(n.title)} &nbsp;|&nbsp; ${this.playIdx+1}/${this.steps.length}</div>
          <h2 style="margin:0">${c(o.name)}</h2>
        </div>
        <button id="btn-quit-player" class="btn btn-sm btn-pill">${f(`exit`)}</button>
      </div>
    `,x=t(o);e.innerHTML=`<div class="stack">${d}<div id="player-cam-host"></div></div>`,e.querySelector(`#btn-quit-player`)?.addEventListener(`click`,()=>{let t=s===`id`?`Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.`:`Exit this workout now? Current session progress will not be saved.`;window.confirm(t)&&(this.viewMode=`list`,this.render(e,n,a))});let y=e.querySelector(`#player-cam-host`);this.cameraPanel=new h({container:y,exerciseId:x,exerciseTitle:o.name,targetRepsLabel:l===`time`?`${u}s ${s===`id`?`tahan benar`:`clean hold`}`:`${u} ${s===`id`?`rep`:`reps`}${o.sets&&o.sets>1?` × ${o.sets}`:``}`,voiceCoach:a.voiceCoach,debugDefault:a.profile.debugOverlayDefault,guideDefault:a.profile.targetGuideDefault,onCompleteSet:t=>{this.totalCameraValid+=t.validReps,this.totalCameraRejected+=t.rejectedReps,this.advanceOrRest(e,n,a)},onCancel:()=>{let t=s===`id`?`Keluar dari sesi latihan sekarang?`:`Exit this workout now?`;window.confirm(t)&&(this.viewMode=`list`,this.render(e,n,a))}})}async finishWorkout(e,t,n,r){let i=Math.max(60,Math.round((Date.now()-this.startedAtMs)/1e3)),a=Math.round(this.steps.reduce((e,t)=>e+t.kcalEstimate,0)*Math.max(.3,this.completedCount/Math.max(1,this.steps.length))),o={id:`wk_${Date.now()}`,dateISO:r.todayISO,title:t.isChallenge?`Day ${n} — ${t.title}`:t.title,programId:t.id,dayNumber:n,durationSec:i,kcal:a,completedExercises:this.completedCount,totalExercises:this.steps.length,cameraValidReps:this.totalCameraValid,cameraRejectedReps:this.totalCameraRejected,createdAtISO:new Date().toISOString()};await r.store.saveHistory(o);let s=structuredClone(r.profile);t.isChallenge&&(s.challengeProgress={...s.challengeProgress??{},[t.id]:Math.min(t.daysTotal,n+1)},await r.store.saveProfile(s));let c=r.dayLogs[r.todayISO],l={dateISO:r.todayISO,planWeek:r.prescribedToday.planWeek,dayType:r.prescribedToday.dayType,status:r.activeMinimumMode?`completed_minimum`:`completed`,reducedModeUsed:r.profile.reducedMode.active,minimumModeUsed:r.activeMinimumMode,setLogs:c?.setLogs??[],progressionMessages:c?.progressionMessages??[],notes:o.title,updatedAtISO:new Date().toISOString()};await r.store.saveDayLog(l),await r.refreshState(!0),this.viewMode=`summary`,this.render(e,t,r)}renderSummary(e,t,n,r){let a=Math.max(1,Math.round((Date.now()-this.startedAtMs)/6e4)),o=i(),s=t.isChallenge?n>=t.daysTotal?`<p class="small muted">${o===`id`?`Luar biasa! Seluruh tantangan 28 hari telah tuntas.`:`Awesome! Full 28-day challenge completed.`}</p>`:`<p class="small muted">${o===`id`?`Berikutnya: Hari`:`Next: Day`} ${n}.</p>`:``;e.innerHTML=`
      <div class="panel stack-sm">
        <div class="kicker">${f(`workout_saved`)}</div>
        <h1>${c(t.title)} — ${f(`workout_complete`)}</h1>
        <div class="home-metrics">
          <div class="metric-item">
            <span class="metric-label">${o===`id`?`Selesai`:`Completed`}</span>
            <span class="metric-value tabular">${this.completedCount}/${this.steps.length}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${o===`id`?`Durasi`:`Duration`}</span>
            <span class="metric-value tabular">${a} ${f(`mins`)}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${o===`id`?`AI Benar / Salah`:`AI Clean / Faults`}</span>
            <span class="metric-value tabular">${this.totalCameraValid} / ${this.totalCameraRejected}</span>
          </div>
        </div>
        ${s}
        <div class="row">
          <button id="btn-sum-report" class="hw-pill-cta" style="flex:1;height:46px">${f(`view_report`)}</button>
          <button id="btn-sum-home" class="btn btn-pill">${f(`done`)}</button>
        </div>
      </div>
    `,e.querySelector(`#btn-sum-report`)?.addEventListener(`click`,()=>r.navigate(`report`)),e.querySelector(`#btn-sum-home`)?.addEventListener(`click`,()=>r.navigate(`today`))}};export{j as ProgramDetailController};
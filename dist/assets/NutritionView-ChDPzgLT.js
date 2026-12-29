import{I as e,T as t,a as n,c,n as s,v as a}from"./index-aIMqDDXZ.js";import{a as l,i,n as u,o,r,t as d}from"./nutrition-CAHW0Vk8.js";var f=[{id:`power_bowl`,nameId:`Power Bowl Dada Ayam, Quinoa & Alpukat`,nameEn:`Grilled Chicken, Quinoa & Avocado Bowl`,kcal:482,proteinG:42,carbsG:48,fatG:14,confidencePct:96,tags:[{labelId:`Dada Ayam`,labelEn:`Chicken Breast`,grams:120,macroId:`33g protein`,macroEn:`33g protein`,tone:`lime`,xPct:16,yPct:18},{labelId:`Quinoa / Nasi`,labelEn:`Quinoa`,grams:85,macroId:`18g karbo`,macroEn:`18g carbs`,tone:`cyan`,xPct:58,yPct:30},{labelId:`Alpukat Segar`,labelEn:`Avocado`,grams:70,macroId:`11g lemak`,macroEn:`11g fat`,tone:`amber`,xPct:8,yPct:52}]},{id:`nasi_ayam_tempe`,nameId:`Nasi Merah, Ayam Bakar & Tempe`,nameEn:`Brown Rice, Grilled Chicken & Tempeh`,kcal:540,proteinG:46,carbsG:56,fatG:13,confidencePct:94,tags:[{labelId:`Ayam Bakar`,labelEn:`Grilled Chicken`,grams:135,macroId:`36g protein`,macroEn:`36g protein`,tone:`lime`,xPct:8,yPct:18},{labelId:`Nasi Merah`,labelEn:`Brown Rice`,grams:150,macroId:`42g karbo`,macroEn:`42g carbs`,tone:`cyan`,xPct:52,yPct:28},{labelId:`Tempe Panggang`,labelEn:`Grilled Tempeh`,grams:75,macroId:`10g protein`,macroEn:`10g protein`,tone:`amber`,xPct:8,yPct:52}]},{id:`telur_oat_pisang`,nameId:`Oatmeal, 3 Telur Rebus & Pisang`,nameEn:`Oats, 3 Boiled Eggs & Banana`,kcal:465,proteinG:26,carbsG:58,fatG:14,confidencePct:95,tags:[{labelId:`3 Telur Rebus`,labelEn:`3 Boiled Eggs`,grams:150,macroId:`18g protein`,macroEn:`18g protein`,tone:`lime`,xPct:8,yPct:18},{labelId:`Oatmeal`,labelEn:`Rolled Oats`,grams:60,macroId:`38g karbo`,macroEn:`38g carbs`,tone:`cyan`,xPct:52,yPct:28},{labelId:`Pisang`,labelEn:`Banana`,grams:95,macroId:`20g karbo`,macroEn:`20g carbs`,tone:`amber`,xPct:8,yPct:52}]},{id:`ikan_kembung_sayur`,nameId:`Ikan Kembung Bakar, Nasi & Tumis Bayam`,nameEn:`Grilled Mackerel, Rice & Spinach`,kcal:510,proteinG:38,carbsG:52,fatG:16,confidencePct:93,tags:[{labelId:`Ikan Kembung`,labelEn:`Mackerel`,grams:140,macroId:`32g protein`,macroEn:`32g protein`,tone:`lime`,xPct:8,yPct:18},{labelId:`Nasi Putih`,labelEn:`Steamed Rice`,grams:150,macroId:`44g karbo`,macroEn:`44g carbs`,tone:`cyan`,xPct:52,yPct:28},{labelId:`Omega-3 & Sayur`,labelEn:`Omega-3 & Greens`,grams:90,macroId:`14g lemak`,macroEn:`14g fat`,tone:`amber`,xPct:8,yPct:52}]},{id:`gado_gado_telur`,nameId:`Gado-Gado Sayur, Tahu, Tempe & Telur`,nameEn:`Gado-Gado Salad, Tofu, Tempeh & Egg`,kcal:430,proteinG:24,carbsG:36,fatG:21,confidencePct:92,tags:[{labelId:`Telur & Tahu`,labelEn:`Egg & Tofu`,grams:130,macroId:`17g protein`,macroEn:`17g protein`,tone:`lime`,xPct:8,yPct:18},{labelId:`Sayur Rebus`,labelEn:`Steamed Greens`,grams:160,macroId:`22g karbo`,macroEn:`22g carbs`,tone:`cyan`,xPct:52,yPct:28},{labelId:`Bumbu Kacang`,labelEn:`Peanut Sauce`,grams:50,macroId:`16g lemak`,macroEn:`16g fat`,tone:`amber`,xPct:8,yPct:52}]}];function p(p,m){let h=`analytics`;try{sessionStorage.getItem(`saitama_nut_tab`)===`scanner`&&(h=`scanner`,sessionStorage.removeItem(`saitama_nut_tab`))}catch{}let g=`all`,_=!1,v=!1,y=0,b=!1,x=``,S=null,C=null,w=!1,T=()=>{if(C){for(let e of C.getTracks())e.stop();C=null}w=!1},E=()=>{window.location.hash.startsWith(`#/nutrition`)||(T(),window.removeEventListener(`hashchange`,E))};window.addEventListener(`hashchange`,E);let D=()=>{let e=m.wellnessLogs[m.todayISO];return e?{...e,meals:[...e.meals??[]],jointPainAreas:[...e.jointPainAreas??[]]}:{dateISO:m.todayISO,waterMl:0,meals:[],jointPainAreas:[],updatedAtISO:new Date().toISOString()}},O=async e=>{await m.store.saveWellness(e),await m.refreshState(!0),k()},k=()=>{let T=e()===`id`,E=D(),M=m.weightLogs.length>0?m.weightLogs[m.weightLogs.length-1].weightKg:m.profile.weightKg??65,N=m.dayLogs[m.todayISO]?.status===`completed`||m.dayLogs[m.todayISO]?.status===`completed_minimum`||m.workoutHistory.some(e=>e.dateISO===m.todayISO),P=u(m.profile,M,N),F=o(E),I=c(E,m.profile),L=i(m.profile.fastingMode??`none`,E.fastingStartISO),R=l(m.measurements),z=Math.min(100,Math.round(F.proteinG/Math.max(1,P.proteinG)*100)),B=Math.min(100,Math.round(F.carbsG/Math.max(1,P.carbsG)*100)),V=Math.min(100,Math.round(F.fatG/Math.max(1,P.fatG)*100)),H=Math.min(100,Math.round(F.waterMl/Math.max(1,P.waterMl)*100)),U=Math.max(0,P.calories-F.kcal),W=m.profile.nutritionGoal===`cut`?T?`Defisit / Cutting`:`Fat Loss / Cut`:m.profile.nutritionGoal===`lean_bulk`?T?`Surplus / Lean Bulk`:`Lean Bulk`:T?`Jaga Berat / Recomp`:`Maintain / Recomp`,G=`
      <div class="fm-mode-switch" role="tablist">
        <button id="nut-tab-analytics" class="fm-mode-btn ${h===`analytics`?`is-active`:``}" type="button" role="tab" aria-selected="${h===`analytics`}">
          ${s(`activity`,15)}
          <span>${T?`Analitik Makro`:`Macro Analytics`}</span>
        </button>
        <button id="nut-tab-scanner" class="fm-mode-btn ${h===`scanner`?`is-active`:``}" type="button" role="tab" aria-selected="${h===`scanner`}">
          ${s(`camera`,15)}
          <span>${T?`AI Scan Makanan`:`AI Food Scanner`}</span>
        </button>
      </div>
    `;if(h===`scanner`){let e=f[y]??f[0],t=e.tags.map(e=>`
            <div class="fm-ar-tag is-${e.tone}" style="left:${e.xPct}%;top:${e.yPct}%">
              <span class="fm-ar-dot"></span>
              <div class="fm-ar-tag-copy">
                <div class="fm-ar-tag-name">${a(T?e.labelId:e.labelEn)} <span>${e.grams}g</span></div>
                <div class="fm-ar-tag-macro">${a(T?e.macroId:e.macroEn)}</div>
              </div>
            </div>
          `).join(``);if(p.innerHTML=`
        <div class="stack">
          ${G}

          <div class="fm-glass-card fm-scanner-shell stack-sm">
            <div class="row-between">
              <div>
                <div class="kicker" style="margin:0">${T?`AR Volumetrik Nutrisi`:`AR 3D Volumetric Nutrition`}</div>
                <h1 style="margin:2px 0 0;font-size:20px">AI Food Scanner</h1>
              </div>
              <div class="row" style="gap:6px">
                <button id="btn-toggle-live-foodcam" class="btn btn-sm btn-pill ${w?`btn-active`:``}" type="button">
                  ${s(`camera`,13)} ${w?T?`Stop Kamera`:`Stop Cam`:T?`Kamera Live`:`Live Cam`}
                </button>
                <label class="btn btn-sm btn-pill" style="cursor:pointer;margin:0">
                  ${T?`Foto`:`Photo`}
                  <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
                </label>
              </div>
            </div>

            <!-- AR Viewfinder Stage (Screen 3 + Board 2 Volumetric Boxes) -->
            <div class="fm-scanner-stage ${b?`is-scanning`:``}">
              <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${w?``:`display:none`}"></video>
              <img id="food-scan-img" class="fm-scanner-media" src="${a(S??`./images/food-scanner-bowl.jpg`)}" alt="${a(T?e.nameId:e.nameEn)}" style="${w?`display:none`:``}" />
              <div class="fm-scanner-vignette"></div>

              <!-- Glowing 4-Corner AR Reticle + Laser Scanline -->
              <div class="fm-ar-reticle" aria-hidden="true">
                <span class="fm-ret-c tl"></span>
                <span class="fm-ret-c tr"></span>
                <span class="fm-ret-c bl"></span>
                <span class="fm-ret-c br"></span>
                <div class="fm-ar-scanline"></div>
              </div>

              <!-- Floating Volumetric Macro Tags -->
              ${t}

              <!-- Top Confidence Pill -->
              <div class="fm-scanner-conf tabular">
                <span class="fm-live-dot"></span>
                ${T?`Terdeteksi ${e.confidencePct}%`:`Detected ${e.confidencePct}%`}
              </div>

              <!-- Bottom Shutter Bar inside Viewfinder -->
              <div class="fm-scanner-controls">
                <button id="btn-scan-analyze" class="fm-shutter-btn" type="button" aria-label="${T?`Pindai Makanan`:`Scan Meal`}">
                  <span class="fm-shutter-inner">${s(`sparkles`,20)}</span>
                </button>
              </div>
            </div>

            <!-- Detected Meal Title + Quick Preset Switcher -->
            <div class="row-between">
              <div>
                <div class="small muted">${T?`Estimasi Menu Terdeteksi`:`Detected Meal Breakdown`}</div>
                <div style="font-weight:800;font-size:15px">${a(T?e.nameId:e.nameEn)}</div>
              </div>
              <span class="fm-chip-cyan tabular">${e.kcal} kkal</span>
            </div>

            <!-- 4-Card Macro Breakdown Grid (Exact Screen 3 Bottom Row) -->
            <div class="fm-macro-stat-grid">
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-lime"></span>
                <div class="fm-stat-num tabular">${e.kcal}</div>
                <div class="fm-stat-lbl">${T?`Kalori`:`Calories`}</div>
              </div>
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-emerald"></span>
                <div class="fm-stat-num tabular">${e.proteinG}g</div>
                <div class="fm-stat-lbl">Protein</div>
              </div>
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-cyan"></span>
                <div class="fm-stat-num tabular">${e.carbsG}g</div>
                <div class="fm-stat-lbl">${T?`Karbo`:`Carbs`}</div>
              </div>
              <div class="fm-macro-stat-card">
                <span class="fm-stat-dot is-amber"></span>
                <div class="fm-stat-num tabular">${e.fatG}g</div>
                <div class="fm-stat-lbl">${T?`Lemak`:`Fats`}</div>
              </div>
            </div>

            <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
              ${s(`check`,16)}
              <span>${T?`Catat Makanan Ini ke Nutrisi Hari Ini`:`Log Scanned Meal to Today's Intake`}</span>
            </button>
            ${x?`<div class="small accent-text" style="text-align:center;font-weight:700">${a(x)}</div>`:``}

            <!-- Preset Selector Strip for Accurate Indonesian Meal Matching -->
            <div class="stack-sm" style="margin-top:4px">
              <div class="small muted">${T?`Cocokkan porsi / menu lokal:`:`Match local meal profile:`}</div>
              <div class="hw2-pill-strip">
                ${f.map((e,t)=>`
                    <button class="fm-pill-tab ${t===y?`is-active`:``}" type="button" data-scan-tpl="${t}">
                      ${a(T?e.nameId.split(`,`)[0]:e.nameEn.split(`,`)[0])}
                    </button>
                  `).join(``)}
              </div>
            </div>
          </div>

          <div class="fm-glass-card row-between" style="padding:14px 16px">
            <div>
              <div class="small muted">${T?`Total Hari Ini`:`Today Logged`}</div>
              <div class="tabular" style="font-weight:800;font-size:16px">${F.kcal} / ${P.calories} kkal &bull; P ${F.proteinG}g</div>
            </div>
            <button id="btn-jump-analytics" class="btn btn-sm btn-pill" type="button">${T?`Lihat Analitik`:`View Analytics`}</button>
          </div>
        </div>
      `,A(),j(E,e,T),w&&C){let e=p.querySelector(`#food-scan-video`);e&&(e.srcObject=C,e.play().catch(()=>{}))}return}let K=d.filter(e=>g===`all`||e.category===g),q=E.jointPainAreas??[],J=q.map(e=>{let t=n[e];return`
          <div class="panel-alt small" style="border-left:3px solid var(--amber)">
            <strong>${T?t.labelId:t.labelEn}</strong>
            <div class="muted">${T?t.avoidId:t.avoidEn}</div>
            <div style="margin-top:3px;font-weight:600">${T?t.swapId:t.swapEn}</div>
          </div>
        `}).join(``),Y=R?r({sex:m.profile.sex??`male`,heightCm:m.profile.heightCm,weightKg:M,waistCm:R.waistCm,neckCm:R.neckCm,...R.hipCm?{hipCm:R.hipCm}:{}}):null;p.innerHTML=`
      <div class="stack">
        ${G}

        <!-- 1. Screen 4: Multi-Color Daily Calorie Donut & Macro Progress -->
        <div class="fm-glass-card stack-sm" style="padding:18px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Analitik Makro • Mifflin-St Jeor`:`Macro Analytics • Mifflin-St Jeor`}</div>
              <h1 style="margin:2px 0 0;font-size:21px">${T?`Kalori & Makro`:`Calories & Macros`}</h1>
            </div>
            <span class="fm-chip-cyan">${a(W)}</span>
          </div>

          <div class="fm-macro-hero">
            ${function(e,t,n,c,s,a){let l=2*Math.PI*46,i=n*4,u=c*4,o=s*9,r=Math.max(1,i+u+o),d=l*Math.min(1,e/Math.max(1,t)),f=i/r*d,p=u/r*d,m=Math.max(0,d-f-p),h=-f,g=-(f+p);return`
    <div class="fm-donut-wrap">
      <svg viewBox="0 0 120 120" class="fm-donut-svg" aria-label="${e} / ${t} kkal">
        <defs>
          <filter id="fm-glow-donut" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <circle cx="60" cy="60" r="46" class="fm-donut-track" />
        ${e>0?`
          <circle cx="60" cy="60" r="46" class="fm-donut-seg" stroke="#a3e635"
            stroke-dasharray="${f.toFixed(1)} ${l.toFixed(1)}" stroke-dashoffset="${0 .toFixed(1)}" filter="url(#fm-glow-donut)" />
          <circle cx="60" cy="60" r="46" class="fm-donut-seg" stroke="#22d3ee"
            stroke-dasharray="${p.toFixed(1)} ${l.toFixed(1)}" stroke-dashoffset="${h.toFixed(1)}" />
          <circle cx="60" cy="60" r="46" class="fm-donut-seg" stroke="#f59e0b"
            stroke-dasharray="${m.toFixed(1)} ${l.toFixed(1)}" stroke-dashoffset="${g.toFixed(1)}" />
        `:``}
      </svg>
      <div class="fm-donut-center">
        <div class="fm-donut-val tabular">${e.toLocaleString()}</div>
        <div class="fm-donut-sub tabular">/ ${t.toLocaleString()} ${a?`kkal`:`kcal`}</div>
      </div>
    </div>
  `}(F.kcal,P.calories,F.proteinG,F.carbsG,F.fatG,T)}
            <div class="stack-sm" style="flex:1;min-width:160px">
              <div class="progress-item">
                <div class="row-between small">
                  <span class="fm-macro-lbl"><i class="fm-dot is-lime"></i>Protein</span>
                  <span class="tabular"><strong>${F.proteinG}g</strong> / ${P.proteinG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${z}%;background:linear-gradient(90deg,#84cc16,#22c55e)"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <span class="fm-macro-lbl"><i class="fm-dot is-cyan"></i>${T?`Karbohidrat`:`Carbs`}</span>
                  <span class="tabular"><strong>${F.carbsG}g</strong> / ${P.carbsG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${B}%;background:linear-gradient(90deg,#06b6d4,#22d3ee)"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <span class="fm-macro-lbl"><i class="fm-dot is-amber"></i>${T?`Lemak Sehat`:`Healthy Fat`}</span>
                  <span class="tabular"><strong>${F.fatG}g</strong> / ${P.fatG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${V}%;background:linear-gradient(90deg,#f59e0b,#fbbf24)"></div></div>
              </div>
              <div class="row-between small muted tabular">
                <span>BMR ${P.bmr} &bull; TDEE ${P.tdee}</span>
                <span>${T?`Sisa`:`Left`}: <strong>${U}</strong></span>
              </div>
            </div>
          </div>

          <button id="btn-open-scanner-cta" class="btn btn-sm" type="button" style="width:100%">
            ${s(`camera`,15)} <span>${T?`Buka AI Food Scanner untuk Pindai Makanan`:`Open AI Food Scanner to Scan a Meal`}</span>
          </button>
        </div>

        <!-- 2. Screen 4: 7-Day Calorie Trend Bar Chart -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Tren Mingguan`:`Weekly Intake Trend`}</div>
              <h2 style="margin:2px 0 0">${T?`Kalori 7 Hari Terakhir`:`7-Day Calorie Trend`}</h2>
            </div>
            <span class="small muted tabular">${T?`Target`:`Goal`} ${P.calories}</span>
          </div>
          ${function(e,n,c,s){let a=Array.from({length:7},(c,a)=>{let l=t(n,a-6),i=e[l]??null,u=o(i),r=new Date(`${l}T12:00:00`);return{iso:l,lbl:s?[`Min`,`Sen`,`Sel`,`Rab`,`Kam`,`Jum`,`Sab`][r.getDay()]:[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`][r.getDay()],kcal:u.kcal,isToday:l===n}}),l=Math.max(c*1.1,...a.map(e=>e.kcal),500),i=25.280000000000005,u=110-c/l*94,r=a.map((e,t)=>{let n=12+t*45.142857142857146+9.93142857142857,c=Math.max(e.kcal>0?6:3,e.kcal/l*94),s=110-c,a=e.isToday?`url(#fm-bar-lime)`:e.kcal>0?`url(#fm-bar-cyan)`:`rgba(148,163,184,0.16)`;return`
        <g>
          <rect x="${n.toFixed(1)}" y="${s.toFixed(1)}" width="${i.toFixed(1)}" height="${c.toFixed(1)}" rx="6" fill="${a}" />
          ${e.kcal>0?`<text x="${(n+i/2).toFixed(1)}" y="${(s-4).toFixed(1)}" text-anchor="middle" class="fm-chart-val">${e.kcal}</text>`:``}
          <text x="${(n+i/2).toFixed(1)}" y="127" text-anchor="middle" class="fm-chart-lbl ${e.isToday?`is-today`:``}">${e.lbl}</text>
        </g>
      `}).join(``);return`
    <svg viewBox="0 0 340 132" class="fm-trend-svg" aria-label="${s?`Tren Kalori 7 Hari`:`7-Day Calorie Trend`}">
      <defs>
        <linearGradient id="fm-bar-lime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a3e635" />
          <stop offset="100%" stop-color="#22c55e" />
        </linearGradient>
        <linearGradient id="fm-bar-cyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22d3ee" />
          <stop offset="100%" stop-color="#0284c7" />
        </linearGradient>
      </defs>
      <line x1="12" y1="${u.toFixed(1)}" x2="328" y2="${u.toFixed(1)}"
        stroke="rgba(163,230,53,0.38)" stroke-dasharray="4 4" stroke-width="1" />
      ${r}
    </svg>
  `}(m.wellnessLogs,m.todayISO,P.calories,T)}
        </div>

        <!-- 3. Smart Hydration Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Hidrasi Pintar`:`Smart Hydration`}</div>
              <h2 style="margin:2px 0 0" class="tabular">${F.waterMl} / ${P.waterMl} ml <span class="small muted">(${H}%)</span></h2>
            </div>
            ${P.workoutWaterBonusMl>0?`<span class="fm-chip-cyan">+${P.workoutWaterBonusMl}ml</span>`:`<span class="fm-qa-ico is-cyan" style="width:34px;height:34px">${s(`droplet`,17)}</span>`}
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${H}%;background:linear-gradient(90deg,#06b6d4,#22d3ee)"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml</button>
            ${F.waterMl>=250?`<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>`:``}
          </div>
        </div>

        <!-- 4. 1-Tap Indonesian Meal Quick-Log -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Catat Cepat (1 Ketukan)`:`1-Tap Meal Quick-Log`}</div>
              <h2 style="margin:2px 0 0">${T?`Makanan Indonesia Harian`:`Everyday Indonesian Foods`}</h2>
            </div>
            <button id="btn-toggle-custom-meal" class="btn btn-sm btn-pill">${_?T?`Tutup`:`Close`:T?`+ Manual`:`+ Custom`}</button>
          </div>

          ${_?`<div class="panel-alt stack-sm">
                  <div class="field">
                    <label for="cm-name">${T?`Nama Makanan`:`Food Name`}</label>
                    <input id="cm-name" class="input" type="text" maxlength="40" placeholder="${T?`contoh: Soto Ayam / Gado-gado`:`e.g. Grilled Salmon Bowl`}" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label for="cm-kcal">Kalori (kkal)</label><input id="cm-kcal" class="input tabular" type="number" min="0" max="2500" value="350" /></div>
                    <div class="field"><label for="cm-prot">Protein (g)</label><input id="cm-prot" class="input tabular" type="number" min="0" max="150" value="25" /></div>
                    <div class="field"><label for="cm-carb">${T?`Karbo (g)`:`Carbs (g)`}</label><input id="cm-carb" class="input tabular" type="number" min="0" max="300" value="35" /></div>
                    <div class="field"><label for="cm-fat">${T?`Lemak (g)`:`Fat (g)`}</label><input id="cm-fat" class="input tabular" type="number" min="0" max="120" value="10" /></div>
                  </div>
                  <button id="btn-save-custom-meal" class="btn btn-primary btn-sm">${T?`Tambahkan ke Catatan Hari Ini`:`Add to Today`}</button>
                </div>`:``}

          <div class="scroll-strip">
            ${[[`all`,T?`Semua`:`All`],[`protein`,`Protein`],[`carb`,T?`Karbo`:`Carbs`],[`snack`,T?`Camilan/Buah`:`Snacks`],[`drink`,T?`Minuman`:`Drinks`]].map(([e,t])=>`<button class="fm-pill-tab ${g===e?`is-active`:``}" data-meal-cat="${e}">${t}</button>`).join(``)}
          </div>

          <div class="meal-preset-grid">
            ${K.map(e=>`
                  <button class="meal-chip-btn" data-add-preset="${a(e.id)}">
                    <div class="meal-chip-title">${a(T?e.nameId:e.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${a(e.portion)} &bull; ${e.kcal} kkal &bull; <strong>${e.proteinG}g P</strong></div>
                  </button>
                `).join(``)}
          </div>

          <hr class="divider" />
          <h3 style="margin:0">${T?`Catatan Makan Hari Ini`:`Today's Logged Meals`} (${E.meals.length})</h3>
          ${E.meals.length>0?`<div class="stack-sm">
                  ${E.meals.map(e=>`
                        <div class="panel-alt row-between small">
                          <div>
                            <strong>${a(e.name)}</strong>
                            <div class="muted tabular">${e.kcal} kkal &bull; P ${e.proteinG}g &bull; K ${e.carbsG}g &bull; L ${e.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `).join(``)}
                </div>`:`<p class="small muted" style="margin:0">${T?`Belum ada makanan dicatat hari ini. Ketuk makanan di atas atau gunakan AI Food Scanner.`:`No meals logged yet today. Tap any preset above or open AI Food Scanner.`}</p>`}
        </div>

        <!-- 5. Intermittent Fasting / Mode Puasa Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Puasa & Intermittent Fasting`:`Fasting & IF 16:8`}</div>
              <h2 style="margin:2px 0 0">${a(T?L.phaseId:L.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800;color:var(--cyan)">${L.elapsedHours}h / ${L.targetHours}h</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${L.pct}%;background:linear-gradient(90deg,#06b6d4,#84cc16)"></div></div>
          <p class="small muted" style="margin:0">${a(T?L.tipId:L.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${E.fastingStartISO?T?`Akhiri Puasa (Buka)`:`End Fast`:T?`Mulai Timer Puasa`:`Start Fast Timer`}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${T?`Atur Mode Puasa`:`Fasting Settings`}</button>
          </div>
        </div>

        <!-- 6. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Kesiapan Tubuh & Tidur`:`Daily Readiness & Sleep`}</div>
              <h2 style="margin:2px 0 0">${I.score}/100 — ${a(T?I.labelId:I.labelEn)}</h2>
            </div>
            <span class="readiness-dot is-${I.level}"></span>
          </div>
          <p class="small muted" style="margin:0">${a(T?I.adviceId:I.adviceEn)}</p>

          <div class="grid-2">
            <div class="field">
              <label for="wl-sleep">${T?`Durasi Tidur (jam)`:`Sleep Hours`}</label>
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${E.sleepHours??7.5}" />
            </div>
            <div class="field">
              <label for="wl-sore">${T?`Tingkat Pegal (1–5)`:`Soreness (1–5)`}</label>
              <select id="wl-sore" class="select">
                ${[1,2,3,4,5].map(e=>`<option value="${e}" ${(E.soreness??2)===e?`selected`:``}>${e} — ${e===1?T?`Sangat Segar`:`Very Fresh`:e===2?T?`Ringan`:`Mild`:e===3?T?`Sedang`:`Moderate`:e===4?T?`Cukup Pegal`:`Sore`:T?`Sangat Lelah`:`Very Sore`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="field">
            <label>${T?`Ketidaknyamanan sendi hari ini (saran gerakan aman):`:`Joint discomfort today (safe exercise swaps):`}</label>
            <div class="row">
              ${[[`knee`,T?`Lutut`:`Knee`],[`shoulder`,T?`Bahu`:`Shoulder`],[`lower_back`,T?`Pinggang`:`Lower Back`],[`wrist`,T?`Pergelangan`:`Wrist`]].map(([e,t])=>`<button type="button" class="fm-pill-tab ${q.includes(e)?`is-active`:``}" data-pain-chip="${e}">${t}</button>`).join(``)}
            </div>
          </div>

          ${J}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${T?`Simpan Check-in Kesiapan`:`Save Readiness Check-in`}</button>
        </div>

        <!-- 7. Body Measurements & US Navy Body Fat % -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Komposisi Tubuh • Metode US Navy`:`Body Composition • US Navy Method`}</div>
              <h2 style="margin:2px 0 0">${Y?`${Y.bodyFatPct}% ${T?`Lemak Tubuh`:`Body Fat`}`:T?`Ukur Lingkar Tubuh`:`Body Measurements`}</h2>
            </div>
            <button id="btn-toggle-meas" class="btn btn-sm btn-pill">${v?T?`Tutup`:`Close`:T?`Catat Ukuran`:`Log Tape`}</button>
          </div>

          ${Y&&R?`<div class="report-top-3 panel-alt" style="padding:10px 8px">
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${Y.bodyFatPct}%</div>
                    <div class="small muted">${a(T?Y.categoryId:Y.categoryEn)}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${Y.leanMassKg} kg</div>
                    <div class="small muted">${T?`Massa Otot`:`Lean Mass`}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${R.waistCm} cm</div>
                    <div class="small muted">${T?`Pinggang`:`Waist`}</div>
                  </div>
                </div>`:`<p class="small muted" style="margin:0">${T?`Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang jauh lebih akurat daripada timbangan saja.`:`Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.`}</p>`}

          ${v?`<div class="panel-alt stack-sm">
                  <div class="grid-2">
                    <div class="field"><label for="ms-waist">${T?`Lingkar Pinggang (cm)`:`Waist (cm)`}</label><input id="ms-waist" class="input tabular" type="number" step="0.5" min="45" max="160" value="${R?.waistCm??78}" /></div>
                    <div class="field"><label for="ms-neck">${T?`Lingkar Leher (cm)`:`Neck (cm)`}</label><input id="ms-neck" class="input tabular" type="number" step="0.5" min="24" max="60" value="${R?.neckCm??36}" /></div>
                    ${m.profile.sex===`female`?`<div class="field"><label for="ms-hip">${T?`Lingkar Pinggul (cm)`:`Hip (cm)`}</label><input id="ms-hip" class="input tabular" type="number" step="0.5" min="60" max="160" value="${R?.hipCm??95}" /></div>`:``}
                    <div class="field"><label for="ms-arm">${T?`Lingkar Lengan (cm, opsional)`:`Arm (cm, opt)`}</label><input id="ms-arm" class="input tabular" type="number" step="0.5" min="18" max="65" value="${R?.armCm??``}" /></div>
                  </div>
                  <button id="btn-save-meas" class="btn btn-primary btn-sm">${T?`Hitung & Simpan`:`Calculate & Save`}</button>
                </div>`:``}
        </div>
      </div>
    `,A(),p.querySelector(`#btn-open-scanner-cta`)?.addEventListener(`click`,()=>{h=`scanner`,x=``,k()}),p.querySelector(`#btn-water-250`)?.addEventListener(`click`,()=>{E.waterMl=Math.min(8e3,(E.waterMl??0)+250),O(E)}),p.querySelector(`#btn-water-500`)?.addEventListener(`click`,()=>{E.waterMl=Math.min(8e3,(E.waterMl??0)+500),O(E)}),p.querySelector(`#btn-water-minus`)?.addEventListener(`click`,()=>{E.waterMl=Math.max(0,(E.waterMl??0)-250),O(E)});for(let e of p.querySelectorAll(`[data-meal-cat]`))e.addEventListener(`click`,()=>{g=e.dataset.mealCat,k()});for(let e of p.querySelectorAll(`[data-add-preset]`))e.addEventListener(`click`,()=>{let t=d.find(t=>t.id===e.dataset.addPreset);if(!t)return;let n={id:`ml_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:T?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};E.meals.unshift(n),O(E)});for(let e of p.querySelectorAll(`[data-del-meal]`))e.addEventListener(`click`,()=>{let t=e.dataset.delMeal;E.meals=E.meals.filter(e=>e.id!==t),O(E)});p.querySelector(`#btn-toggle-custom-meal`)?.addEventListener(`click`,()=>{_=!_,k()}),p.querySelector(`#btn-save-custom-meal`)?.addEventListener(`click`,()=>{let e=p.querySelector(`#cm-name`)?.value.trim();if(!e)return;let t={id:`ml_${Date.now()}`,name:e,kcal:Math.max(0,Number(p.querySelector(`#cm-kcal`)?.value??0)),proteinG:Math.max(0,Number(p.querySelector(`#cm-prot`)?.value??0)),carbsG:Math.max(0,Number(p.querySelector(`#cm-carb`)?.value??0)),fatG:Math.max(0,Number(p.querySelector(`#cm-fat`)?.value??0)),loggedAtISO:new Date().toISOString()};E.meals.unshift(t),_=!1,O(E)}),p.querySelector(`#btn-fast-toggle`)?.addEventListener(`click`,async()=>{if((m.profile.fastingMode??`none`)===`none`){let e={...m.profile,fastingMode:`if_16_8`};await m.store.saveProfile(e)}E.fastingStartISO?delete E.fastingStartISO:E.fastingStartISO=new Date().toISOString(),await O(E)}),p.querySelector(`#btn-fast-settings`)?.addEventListener(`click`,()=>{m.navigate(`settings`)});for(let e of p.querySelectorAll(`[data-pain-chip]`))e.addEventListener(`click`,()=>{let t=e.dataset.painChip,n=new Set(E.jointPainAreas??[]);n.has(t)?n.delete(t):n.add(t),E.jointPainAreas=Array.from(n),O(E)});p.querySelector(`#btn-save-readiness`)?.addEventListener(`click`,()=>{E.sleepHours=Math.max(2,Math.min(14,Number(p.querySelector(`#wl-sleep`)?.value??7.5))),E.soreness=Number(p.querySelector(`#wl-sore`)?.value??2),O(E)}),p.querySelector(`#btn-toggle-meas`)?.addEventListener(`click`,()=>{v=!v,k()}),p.querySelector(`#btn-save-meas`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#ms-waist`)?.value??0),t=Number(p.querySelector(`#ms-neck`)?.value??0),n=p.querySelector(`#ms-hip`)?.value,c=p.querySelector(`#ms-arm`)?.value;if(e<45||t<24)return;let s=n?Number(n):void 0,a=c?Number(c):void 0,l=r({sex:m.profile.sex??`male`,heightCm:m.profile.heightCm,weightKg:M,waistCm:e,neckCm:t,...s?{hipCm:s}:{}}),i={dateISO:m.todayISO,waistCm:e,neckCm:t,...s?{hipCm:s}:{},...a?{armCm:a}:{},...l?{bodyFatPct:l.bodyFatPct,leanMassKg:l.leanMassKg}:{},updatedAtISO:new Date().toISOString()};await m.store.saveMeasurement(i),v=!1,await m.refreshState(!0),k()})},A=()=>{p.querySelector(`#nut-tab-analytics`)?.addEventListener(`click`,()=>{T(),h=`analytics`,k()}),p.querySelector(`#nut-tab-scanner`)?.addEventListener(`click`,()=>{h=`scanner`,x=``,k()})},j=(e,t,n)=>{p.querySelector(`#btn-jump-analytics`)?.addEventListener(`click`,()=>{T(),h=`analytics`,k()}),p.querySelector(`#btn-toggle-live-foodcam`)?.addEventListener(`click`,async()=>{if(w)T(),k();else if(!navigator.mediaDevices?.getUserMedia)x=n?`Kamera live tidak tersedia — gunakan tombol Foto atau Pratinjau AR.`:`Live camera unavailable — use Photo upload or AR preview.`,k();else try{C=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:`environment`}},audio:!1}),w=!0,x=n?`Arahkan kotak AR ke piring lalu tekan tombol pindai.`:`Align the AR reticle over your plate and tap Scan.`,k()}catch{x=n?`Izin kamera ditolak — pilih Foto atau gunakan Pratinjau AR.`:`Camera permission denied — choose Photo or AR preview.`,k()}}),p.querySelector(`#input-food-photo`)?.addEventListener(`change`,e=>{let t=e.currentTarget.files?.[0];if(!t)return;T();let c=new FileReader;c.onload=()=>{typeof c.result==`string`&&(S=c.result,b=!0,x=n?`Menganalisis porsi & makronutrisi dari foto...`:`Analyzing portions & macros from photo...`,k(),window.setTimeout(()=>{b=!1,x=n?`Analisa selesai! Sesuaikan profil menu jika perlu lalu simpan.`:`Scan complete! Adjust meal profile if needed and log.`,k()},850))},c.readAsDataURL(t)}),p.querySelector(`#btn-scan-analyze`)?.addEventListener(`click`,()=>{b=!0,x=n?`Memindai komposisi volumetrik makanan...`:`Scanning volumetric food composition...`,k(),window.setTimeout(()=>{b=!1,x=n?`Teridentifikasi: ${t.nameId} (${t.kcal} kkal • ${t.proteinG}g protein)`:`Identified: ${t.nameEn} (${t.kcal} kcal • ${t.proteinG}g protein)`,k()},750)});for(let e of p.querySelectorAll(`[data-scan-tpl]`))e.addEventListener(`click`,()=>{y=Number(e.dataset.scanTpl??0),x=``,k()});p.querySelector(`#btn-log-scanned-meal`)?.addEventListener(`click`,async()=>{let c={id:`ml_scan_${Date.now()}`,name:n?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};e.meals.unshift(c),x=n?`Berhasil dicatat! +${t.kcal} kkal & +${t.proteinG}g protein masuk ke log hari ini.`:`Logged! +${t.kcal} kcal & +${t.proteinG}g protein added to today.`,await O(e)})};k()}export{p as renderNutritionView};
import{I as e,T as t,a as n,c,n as i,v as a}from"./index-D1ZZxrMR.js";import{a as l,i as s,n as u,o,r,t as d}from"./nutrition-CAHW0Vk8.js";var f=[{id:`salmon_power_bowl`,nameId:`Salmon Panggang, Ubi, Sayur Hijau & Alpukat`,nameEn:`Grilled Salmon, Sweet Potato, Greens & Avocado`,kcal:540,proteinG:44,carbsG:42,fatG:18,items:[{labelId:`Salmon`,labelEn:`Salmon`,grams:150,iconName:`flame`,boxLeft:13,boxTop:22,boxW:41,boxH:38,pillLeft:6,pillTop:6},{labelId:`Sayur Hijau`,labelEn:`Greens`,grams:80,iconName:`leaf`,boxLeft:56,boxTop:20,boxW:32,boxH:32,pillLeft:58,pillTop:6},{labelId:`Ubi Panggang`,labelEn:`Sweet Potato`,grams:100,iconName:`sparkles`,boxLeft:15,boxTop:62,boxW:36,boxH:25,pillLeft:5,pillTop:84},{labelId:`Alpukat`,labelEn:`Avocado`,grams:70,iconName:`droplet`,boxLeft:53,boxTop:52,boxW:36,boxH:33,pillLeft:57,pillTop:84}]},{id:`chicken_quinoa_bowl`,nameId:`Dada Ayam Panggang, Quinoa, Bayam & Alpukat`,nameEn:`Grilled Chicken, Quinoa, Spinach & Avocado`,kcal:482,proteinG:42,carbsG:48,fatG:14,items:[{labelId:`Dada Ayam`,labelEn:`Chicken`,grams:140,iconName:`flame`,boxLeft:14,boxTop:22,boxW:40,boxH:37,pillLeft:6,pillTop:6},{labelId:`Bayam Segar`,labelEn:`Greens`,grams:80,iconName:`leaf`,boxLeft:56,boxTop:20,boxW:32,boxH:32,pillLeft:58,pillTop:6},{labelId:`Quinoa / Nasi`,labelEn:`Quinoa`,grams:110,iconName:`sparkles`,boxLeft:15,boxTop:62,boxW:36,boxH:25,pillLeft:5,pillTop:84},{labelId:`Alpukat`,labelEn:`Avocado`,grams:70,iconName:`droplet`,boxLeft:53,boxTop:52,boxW:36,boxH:33,pillLeft:57,pillTop:84}]},{id:`nasi_ayam_tempe`,nameId:`Ayam Bakar, Nasi Merah, Lalap & Tempe`,nameEn:`Grilled Chicken, Brown Rice, Greens & Tempeh`,kcal:520,proteinG:46,carbsG:54,fatG:13,items:[{labelId:`Ayam Bakar`,labelEn:`Chicken`,grams:135,iconName:`flame`,boxLeft:13,boxTop:22,boxW:41,boxH:38,pillLeft:6,pillTop:6},{labelId:`Lalap Hijau`,labelEn:`Greens`,grams:75,iconName:`leaf`,boxLeft:56,boxTop:20,boxW:32,boxH:32,pillLeft:58,pillTop:6},{labelId:`Nasi Merah`,labelEn:`Brown Rice`,grams:150,iconName:`sparkles`,boxLeft:15,boxTop:62,boxW:36,boxH:25,pillLeft:5,pillTop:84},{labelId:`Tempe`,labelEn:`Tempeh`,grams:75,iconName:`droplet`,boxLeft:53,boxTop:52,boxW:36,boxH:33,pillLeft:57,pillTop:84}]}];function p(p,m){let h=`analytics`;try{sessionStorage.getItem(`saitama_nut_tab`)===`scanner`&&(h=`scanner`,sessionStorage.removeItem(`saitama_nut_tab`))}catch{}let g=`all`,_=!1,v=!1,y=!1,b=0,x=!1,S=``,C=null,w=null,T=!1,E=()=>{if(w){for(let e of w.getTracks())e.stop();w=null}T=!1},D=()=>{window.location.hash.startsWith(`#/nutrition`)||(E(),window.removeEventListener(`hashchange`,D))};window.addEventListener(`hashchange`,D);let O=()=>{let e=m.wellnessLogs[m.todayISO];return e?{...e,meals:[...e.meals??[]],jointPainAreas:[...e.jointPainAreas??[]]}:{dateISO:m.todayISO,waterMl:0,meals:[],jointPainAreas:[],updatedAtISO:new Date().toISOString()}},k=async e=>{await m.store.saveWellness(e),await m.refreshState(!0),A()},A=()=>{let E=e()===`id`,D=O(),N=m.weightLogs.length>0?m.weightLogs[m.weightLogs.length-1].weightKg:m.profile.weightKg??65,P=m.dayLogs[m.todayISO]?.status===`completed`||m.dayLogs[m.todayISO]?.status===`completed_minimum`||m.workoutHistory.some(e=>e.dateISO===m.todayISO),F=u(m.profile,N,P),I=o(D),L=c(D,m.profile),R=s(m.profile.fastingMode??`none`,D.fastingStartISO),z=l(m.measurements),B=Math.min(100,Math.round(I.proteinG/Math.max(1,F.proteinG)*100)),V=Math.min(100,Math.round(I.carbsG/Math.max(1,F.carbsG)*100)),H=Math.min(100,Math.round(I.fatG/Math.max(1,F.fatG)*100)),U=Math.min(100,Math.round(I.waterMl/Math.max(1,F.waterMl)*100)),W=Math.max(0,F.calories-I.kcal),G=Math.min(1.25,Math.max(.2,I.kcal/Math.max(1,F.calories))),K=[{name:`Vitamin A`,pct:Math.min(120,Math.round(G*96+14)),val:Math.round(Math.min(1200,G*960+140)),goal:`1,000 µg`},{name:`Vitamin C`,pct:Math.min(130,Math.round(G*115+18)),val:Math.round(Math.min(130,G*115+18)),goal:`100 mg`},{name:E?`Kalsium`:`Calcium`,pct:Math.min(100,Math.round(G*82+10)),val:Math.round(Math.min(1e3,G*820+100)),goal:`1,000 mg`},{name:E?`Zat Besi`:`Iron`,pct:Math.min(100,Math.round(I.proteinG/Math.max(1,F.proteinG)*88+12)),val:Number(Math.min(15,I.proteinG/Math.max(1,F.proteinG)*13.2+1.8).toFixed(1)),goal:`15 mg`},{name:`Magnesium`,pct:Math.min(100,Math.round(G*78+12)),val:Math.round(Math.min(300,G*234+36)),goal:`300 mg`}],q=`
      <div class="fm-mode-switch" role="tablist">
        <button id="nut-tab-scanner" class="fm-mode-btn ${h===`scanner`?`is-active`:``}" type="button" role="tab" aria-selected="${h===`scanner`}">
          ${i(`camera`,15)}
          <span>AI Food Scanner</span>
        </button>
        <button id="nut-tab-analytics" class="fm-mode-btn ${h===`analytics`?`is-active`:``}" type="button" role="tab" aria-selected="${h===`analytics`}">
          ${i(`activity`,15)}
          <span>Nutrition Analytics</span>
        </button>
      </div>
    `;if(h===`scanner`){let e=f[b]??f[0],t=Math.max(1,e.proteinG*4+e.carbsG*4+e.fatG*9),n=Math.round(e.proteinG*4/t*100),c=Math.round(e.carbsG*4/t*100),l=Math.max(1,100-n-c),s=e.items.map(e=>`
            <div class="fm-s3-box" style="left:${e.boxLeft}%;top:${e.boxTop}%;width:${e.boxW}%;height:${e.boxH}%"></div>
            <div class="fm-s3-pill" style="left:${e.pillLeft}%;top:${e.pillTop}%">
              <span class="fm-s3-pill-ico">${i(e.iconName,11)}</span>
              <span>${a(E?e.labelId:e.labelEn)} ${e.grams}g</span>
            </div>
          `).join(``);if(p.innerHTML=`
        <div class="stack">
          ${q}

          <!-- Screen 3 Top Header (Exact Image 2 Left) -->
          <div class="fm-s3-header">
            <div>
              <h1 class="fm-s1-title" style="margin:0">AI Food Scanner</h1>
              <div class="small muted">${E?`Arahkan kamera ke makananmu`:`Point camera at your meal`}</div>
            </div>
            <button id="btn-toggle-live-foodcam" class="fm-s3-icon-circle ${T?`is-on`:``}" type="button" aria-label="Toggle live camera">
              ${i(`bolt`,17)}
            </button>
          </div>

          <!-- AR Multi-Item Cyan Reticle Viewfinder (Zero Overlap with Bottom Card) -->
          <div class="fm-s3-viewfinder ${x?`is-scanning`:``}">
            <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${T?``:`display:none`}"></video>
            <img id="food-scan-img" class="fm-scanner-media" src="${a(C??`./images/food-scanner-bowl.jpg`)}" alt="${a(E?e.nameId:e.nameEn)}" style="${T?`display:none`:``}" />
            <div class="fm-s3-vignette"></div>
            ${s}
            ${x?`<div class="fm-ar-scanline"></div>`:``}
          </div>

          <!-- AI Analysis Complete Card (Exact Image 2 Left Middle) -->
          <div class="fm-glass-card fm-s3-analysis stack-sm">
            <div class="row-between">
              <div class="row" style="gap:9px">
                <span class="fm-s3-spark">${i(`sparkles`,18)}</span>
                <div>
                  <div class="fm-s3-done-title">
                    <span>AI Analysis Complete</span>
                    <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                  </div>
                  <div class="small muted" style="font-size:11px">${E?`Bahan makanan teridentifikasi • Makro dihitung`:`Food items identified • Macros calculated`}</div>
                </div>
              </div>
              <span style="color:var(--accent);font-weight:800">&#10003;</span>
            </div>

            <div class="fm-s3-kcal-hero">
              <span class="fm-s3-flame">${i(`flame`,22)}</span>
              <div>
                <div class="small muted" style="font-size:11px">${E?`Total Estimasi Kalori`:`Total Estimated Calories`}</div>
                <div class="fm-s3-kcal-val tabular"><strong>${e.kcal}</strong> <span>kcal</span></div>
              </div>
            </div>

            <!-- 3 Color-Coded Framed Macro Breakdown Cards (Cyan / Amber / Purple) -->
            <div class="fm-s3-macro-3">
              <div class="fm-s3-mcard is-cyan">
                <div class="fm-s3-mhead"><span class="fm-s3-mring is-cyan">${i(`dumbbell`,12)}</span><span>Protein</span></div>
                <div class="fm-s3-mval tabular">${e.proteinG}g</div>
                <div class="fm-s3-mpct tabular">${n}%</div>
              </div>
              <div class="fm-s3-mcard is-amber">
                <div class="fm-s3-mhead"><span class="fm-s3-mring is-amber">${i(`leaf`,12)}</span><span>Carbs</span></div>
                <div class="fm-s3-mval tabular">${e.carbsG}g</div>
                <div class="fm-s3-mpct tabular">${c}%</div>
              </div>
              <div class="fm-s3-mcard is-purple">
                <div class="fm-s3-mhead"><span class="fm-s3-mring is-purple">${i(`droplet`,12)}</span><span>Fats</span></div>
                <div class="fm-s3-mval tabular">${e.fatG}g</div>
                <div class="fm-s3-mpct tabular">${l}%</div>
              </div>
            </div>

            <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
              ${i(`check`,16)}
              <span>${E?`Simpan ke Nutrisi Hari Ini`:`Log to Today's Nutrition`}</span>
            </button>
            ${S?`<div class="small accent-text" style="text-align:center;font-weight:700">${a(S)}</div>`:``}
          </div>

          <!-- Exact Image 2 Bottom Shutter Bar: Gallery | Neon Shutter | Scan History -->
          <div class="fm-s3-shutter-bar">
            <label class="fm-s3-sub-btn" style="cursor:pointer" aria-label="Upload from gallery">
              ${i(`image`,19)}
              <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
            </label>

            <button id="btn-scan-analyze" class="fm-s3-shutter-main" type="button" aria-label="Scan meal">
              <span class="fm-s3-shutter-core"></span>
            </button>

            <button id="btn-toggle-scan-history" class="fm-s3-sub-btn ${y?`is-on`:``}" type="button" aria-label="Scan history">
              ${i(`history`,19)}
            </button>
          </div>

          <!-- Preset Meal Switcher Pills -->
          <div class="hw2-pill-strip">
            ${f.map((e,t)=>`
                <button class="fm-pill-tab ${t===b?`is-active`:``}" type="button" data-scan-tpl="${t}">
                  ${a(E?e.nameId.split(`,`)[0]:e.nameEn.split(`,`)[0])}
                </button>
              `).join(``)}
          </div>

          ${y?`<div class="fm-glass-card stack-sm" style="padding:14px">
                  <div class="row-between">
                    <h3 style="margin:0">${E?`Riwayat Scan & Makan Hari Ini`:`Today's Scan & Meal History`} (${D.meals.length})</h3>
                    <button id="btn-jump-analytics" class="fm-link-btn" type="button">${E?`Analitik ›`:`Analytics ›`}</button>
                  </div>
                  ${D.meals.length>0?D.meals.map(e=>`
                              <div class="panel-alt row-between small">
                                <div>
                                  <strong>${a(e.name)}</strong>
                                  <div class="muted tabular">${e.kcal} kcal &bull; P ${e.proteinG}g &bull; C ${e.carbsG}g &bull; F ${e.fatG}g</div>
                                </div>
                                <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                              </div>
                            `).join(``):`<p class="small muted" style="margin:0">${E?`Belum ada riwayat scan hari ini.`:`No meals logged yet today.`}</p>`}
                </div>`:``}
        </div>
      `,j(),M(D,e,E),T&&w){let e=p.querySelector(`#food-scan-video`);e&&(e.srcObject=w,e.play().catch(()=>{}))}return}let J=d.filter(e=>g===`all`||e.category===g),Y=D.jointPainAreas??[],X=Y.map(e=>{let t=n[e];return`
          <div class="panel-alt small" style="border-left:3px solid var(--amber)">
            <strong>${E?t.labelId:t.labelEn}</strong>
            <div class="muted">${E?t.avoidId:t.avoidEn}</div>
            <div style="margin-top:3px;font-weight:600">${E?t.swapId:t.swapEn}</div>
          </div>
        `}).join(``),Z=z?r({sex:m.profile.sex??`male`,heightCm:m.profile.heightCm,weightKg:N,waistCm:z.waistCm,neckCm:z.neckCm,...z.hipCm?{hipCm:z.hipCm}:{}}):null,Q=new Date(`${m.todayISO}T12:00:00`).toLocaleDateString(E?`id-ID`:`en-US`,{month:`short`,day:`numeric`,year:`numeric`});p.innerHTML=`
      <div class="stack">
        ${q}

        <!-- Exact Screen 4 Header -->
        <div class="fm-s3-header">
          <div>
            <h1 class="fm-s1-title" style="margin:0">Nutrition Analytics</h1>
            <div class="small muted">${E?`Asupan harian & progres makronutrisi`:`Your daily intake & progress`}</div>
          </div>
          <span class="fm-s3-icon-circle">${i(`calendar`,16)}</span>
        </div>

        <!-- 1. Daily Caloric Dial + Remaining / Goal / Today Side Card (Exact Image 2 Right Top) -->
        <div class="fm-s4-hero-grid">
          <div class="fm-glass-card fm-s4-dial-card">
            ${function(e,t,n){let c=Math.min(100,Math.round(e/Math.max(1,t)*100)),i=2*Math.PI*46,a=i*(1-c/100);return`
    <div class="fm-s4-dial-wrap">
      <svg viewBox="0 0 120 120" class="fm-s4-dial-svg" aria-label="${e} / ${t} kcal">
        <defs>
          <linearGradient id="fmCalDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#39FF14" />
            <stop offset="55%" stop-color="#22C55E" />
            <stop offset="100%" stop-color="#00E5FF" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="9.5" />
        <circle cx="60" cy="60" r="46" fill="none" stroke="url(#fmCalDialGrad)" stroke-width="9.5"
          stroke-linecap="round" transform="rotate(-90 60 60)"
          stroke-dasharray="${i.toFixed(1)}" stroke-dashoffset="${a.toFixed(1)}" />
      </svg>
      <div class="fm-s4-dial-center">
        <div class="fm-s4-dial-kicker">${n?`Kalori Harian`:`Daily Calories`}</div>
        <div class="fm-s4-dial-val tabular">${e.toLocaleString()}</div>
        <div class="fm-s4-dial-sub tabular">/ ${t.toLocaleString()} kcal</div>
        <div class="fm-s4-dial-pct tabular">${c}%</div>
      </div>
    </div>
  `}(I.kcal,F.calories,E)}
          </div>
          <div class="fm-glass-card fm-s4-summary-card">
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${i(`flame`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${E?`Sisa`:`Remaining`}</div>
                <div class="fm-s4-sum-val tabular">${W.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${i(`utensils`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${E?`Target`:`Goal`}</div>
                <div class="fm-s4-sum-val tabular">${F.calories.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-cyan">${i(`target`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${E?`Hari Ini`:`Today`}</div>
                <div class="fm-s4-sum-val">${a(Q)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Macronutrient Progress Bars (Exact Image 2 Colors: Cyan / Amber / Purple) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Macronutrient Progress</h2>
            <span class="small muted">Grams (g)</span>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-cyan">${i(`dumbbell`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#00E5FF">Protein</strong>
                <span class="tabular muted">${I.proteinG} / ${F.proteinG}g</span>
                <strong class="tabular">${B}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${B}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-amber">${i(`leaf`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#F59E0B">Carbohydrates</strong>
                <span class="tabular muted">${I.carbsG} / ${F.carbsG}g</span>
                <strong class="tabular">${V}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-amber" style="width:${V}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-purple">${i(`droplet`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#A855F7">Fats</strong>
                <span class="tabular muted">${I.fatG} / ${F.fatG}g</span>
                <strong class="tabular">${H}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-purple" style="width:${H}%"></div></div>
            </div>
          </div>
        </div>

        <!-- 3. Micronutrients Daily Goal Checklist (Exact Image 2 Right!) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Micronutrients</h2>
            <span class="small muted">${E?`Target Harian`:`Daily Goal`}</span>
          </div>
          <div class="fm-micro-list">
            ${K.map(e=>`
                  <div class="fm-micro-row tabular">
                    <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                    <span class="fm-micro-name">${a(e.name)}</span>
                    <span class="fm-micro-pct">${e.pct}%</span>
                    <span class="fm-micro-goal muted">${e.val} / ${e.goal}</span>
                  </div>
                `).join(``)}
          </div>
        </div>

        <!-- 4. Weekly Intake Vertical Bar Chart (Exact Image 2 Right Bottom!) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Weekly Intake</h2>
            <span class="small muted">Calories (kcal)</span>
          </div>
          ${function(e,n,c,i){let a=Array.from({length:7},(c,a)=>{let l=t(n,a-6),s=e[l]??null,u=o(s),r=new Date(`${l}T12:00:00`);return{iso:l,lbl:i?[`Min`,`Sen`,`Sel`,`Rab`,`Kam`,`Jum`,`Sab`][r.getDay()]:[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`][r.getDay()],kcal:u.kcal,isToday:l===n}}),l=Math.max(c*1.05,...a.map(e=>e.kcal),600),s=a.map((e,t)=>{let n=10+t*45.714285714285715+11.857142857142858,c=Math.max(e.kcal>0?10:5,e.kcal/l*90),i=110-c,a=e.isToday?`url(#fmWeekLime)`:e.kcal>0?`url(#fmWeekCyan)`:`rgba(0, 229, 255, 0.22)`;return`
        <g>
          <rect x="${n.toFixed(1)}" y="${i.toFixed(1)}" width="${22 .toFixed(1)}" height="${c.toFixed(1)}" rx="5" fill="${a}" />
          ${e.kcal>0?`<text x="${(n+11).toFixed(1)}" y="${(i-5).toFixed(1)}" text-anchor="middle" class="fm-chart-val">${e.kcal.toLocaleString()}</text>`:``}
          <text x="${(n+11).toFixed(1)}" y="127" text-anchor="middle" class="fm-chart-lbl ${e.isToday?`is-today`:``}">${e.lbl}</text>
        </g>
      `}).join(``);return`
    <svg viewBox="0 0 340 132" class="fm-trend-svg" aria-label="${i?`Asupan Mingguan`:`Weekly Intake`}">
      <defs>
        <linearGradient id="fmWeekLime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#39FF14" />
          <stop offset="100%" stop-color="#16A34A" />
        </linearGradient>
        <linearGradient id="fmWeekCyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#00E5FF" />
          <stop offset="100%" stop-color="#0284C7" />
        </linearGradient>
      </defs>
      ${s}
    </svg>
  `}(m.wellnessLogs,m.todayISO,F.calories,E)}
        </div>

        <!-- 5. Smart Hydration Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${E?`Hidrasi Pintar`:`Smart Hydration`}</div>
              <h2 style="margin:2px 0 0" class="tabular">${I.waterMl} / ${F.waterMl} ml <span class="small muted">(${U}%)</span></h2>
            </div>
            ${F.workoutWaterBonusMl>0?`<span class="fm-chip-cyan">+${F.workoutWaterBonusMl}ml</span>`:`<span class="fm-qa-ico is-cyan" style="width:34px;height:34px">${i(`droplet`,17)}</span>`}
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${U}%"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml</button>
            ${I.waterMl>=250?`<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>`:``}
          </div>
        </div>

        <!-- 6. 1-Tap Indonesian Meal Quick-Log -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${E?`Catat Cepat (1 Ketukan)`:`1-Tap Meal Quick-Log`}</div>
              <h2 style="margin:2px 0 0">${E?`Makanan Indonesia Harian`:`Everyday Indonesian Foods`}</h2>
            </div>
            <button id="btn-toggle-custom-meal" class="btn btn-sm btn-pill">${_?E?`Tutup`:`Close`:E?`+ Manual`:`+ Custom`}</button>
          </div>

          ${_?`<div class="panel-alt stack-sm">
                  <div class="field">
                    <label for="cm-name">${E?`Nama Makanan`:`Food Name`}</label>
                    <input id="cm-name" class="input" type="text" maxlength="40" placeholder="${E?`contoh: Soto Ayam / Gado-gado`:`e.g. Grilled Salmon Bowl`}" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label for="cm-kcal">Kalori (kkal)</label><input id="cm-kcal" class="input tabular" type="number" min="0" max="2500" value="350" /></div>
                    <div class="field"><label for="cm-prot">Protein (g)</label><input id="cm-prot" class="input tabular" type="number" min="0" max="150" value="25" /></div>
                    <div class="field"><label for="cm-carb">${E?`Karbo (g)`:`Carbs (g)`}</label><input id="cm-carb" class="input tabular" type="number" min="0" max="300" value="35" /></div>
                    <div class="field"><label for="cm-fat">${E?`Lemak (g)`:`Fat (g)`}</label><input id="cm-fat" class="input tabular" type="number" min="0" max="120" value="10" /></div>
                  </div>
                  <button id="btn-save-custom-meal" class="btn btn-primary btn-sm">${E?`Tambahkan ke Catatan Hari Ini`:`Add to Today`}</button>
                </div>`:``}

          <div class="scroll-strip">
            ${[[`all`,E?`Semua`:`All`],[`protein`,`Protein`],[`carb`,E?`Karbo`:`Carbs`],[`snack`,E?`Camilan/Buah`:`Snacks`],[`drink`,E?`Minuman`:`Drinks`]].map(([e,t])=>`<button class="fm-pill-tab ${g===e?`is-active`:``}" data-meal-cat="${e}">${t}</button>`).join(``)}
          </div>

          <div class="meal-preset-grid">
            ${J.map(e=>`
                  <button class="meal-chip-btn" data-add-preset="${a(e.id)}">
                    <div class="meal-chip-title">${a(E?e.nameId:e.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${a(e.portion)} &bull; ${e.kcal} kkal &bull; <strong>${e.proteinG}g P</strong></div>
                  </button>
                `).join(``)}
          </div>

          <hr class="divider" />
          <h3 style="margin:0">${E?`Catatan Makan Hari Ini`:`Today's Logged Meals`} (${D.meals.length})</h3>
          ${D.meals.length>0?`<div class="stack-sm">
                  ${D.meals.map(e=>`
                        <div class="panel-alt row-between small">
                          <div>
                            <strong>${a(e.name)}</strong>
                            <div class="muted tabular">${e.kcal} kkal &bull; P ${e.proteinG}g &bull; K ${e.carbsG}g &bull; L ${e.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `).join(``)}
                </div>`:`<p class="small muted" style="margin:0">${E?`Belum ada makanan dicatat hari ini. Ketuk makanan di atas atau gunakan AI Food Scanner.`:`No meals logged yet today. Tap any preset above or open AI Food Scanner.`}</p>`}
        </div>

        <!-- 7. Intermittent Fasting Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${E?`Puasa & Intermittent Fasting`:`Fasting & IF 16:8`}</div>
              <h2 style="margin:2px 0 0">${a(E?R.phaseId:R.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800;color:var(--cyan)">${R.elapsedHours}h / ${R.targetHours}h</span>
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${R.pct}%"></div></div>
          <p class="small muted" style="margin:0">${a(E?R.tipId:R.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${D.fastingStartISO?E?`Akhiri Puasa (Buka)`:`End Fast`:E?`Mulai Timer Puasa`:`Start Fast Timer`}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${E?`Atur Mode Puasa`:`Fasting Settings`}</button>
          </div>
        </div>

        <!-- 8. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${E?`Kesiapan Tubuh & Tidur`:`Daily Readiness & Sleep`}</div>
              <h2 style="margin:2px 0 0">${L.score}/100 — ${a(E?L.labelId:L.labelEn)}</h2>
            </div>
            <span class="readiness-dot is-${L.level}"></span>
          </div>
          <p class="small muted" style="margin:0">${a(E?L.adviceId:L.adviceEn)}</p>

          <div class="grid-2">
            <div class="field">
              <label for="wl-sleep">${E?`Durasi Tidur (jam)`:`Sleep Hours`}</label>
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${D.sleepHours??7.8}" />
            </div>
            <div class="field">
              <label for="wl-sore">${E?`Tingkat Pegal (1–5)`:`Soreness (1–5)`}</label>
              <select id="wl-sore" class="select">
                ${[1,2,3,4,5].map(e=>`<option value="${e}" ${(D.soreness??2)===e?`selected`:``}>${e} — ${e===1?E?`Sangat Segar`:`Very Fresh`:e===2?E?`Ringan`:`Mild`:e===3?E?`Sedang`:`Moderate`:e===4?E?`Cukup Pegal`:`Sore`:E?`Sangat Lelah`:`Very Sore`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="field">
            <label>${E?`Ketidaknyamanan sendi hari ini (saran gerakan aman):`:`Joint discomfort today (safe exercise swaps):`}</label>
            <div class="row">
              ${[[`knee`,E?`Lutut`:`Knee`],[`shoulder`,E?`Bahu`:`Shoulder`],[`lower_back`,E?`Pinggang`:`Lower Back`],[`wrist`,E?`Pergelangan`:`Wrist`]].map(([e,t])=>`<button type="button" class="fm-pill-tab ${Y.includes(e)?`is-active`:``}" data-pain-chip="${e}">${t}</button>`).join(``)}
            </div>
          </div>

          ${X}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${E?`Simpan Check-in Kesiapan`:`Save Readiness Check-in`}</button>
        </div>

        <!-- 9. Body Measurements & US Navy Body Fat % -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${E?`Komposisi Tubuh • Metode US Navy`:`Body Composition • US Navy Method`}</div>
              <h2 style="margin:2px 0 0">${Z?`${Z.bodyFatPct}% ${E?`Lemak Tubuh`:`Body Fat`}`:E?`Ukur Lingkar Tubuh`:`Body Measurements`}</h2>
            </div>
            <button id="btn-toggle-meas" class="btn btn-sm btn-pill">${v?E?`Tutup`:`Close`:E?`Catat Ukuran`:`Log Tape`}</button>
          </div>

          ${Z&&z?`<div class="report-top-3 panel-alt" style="padding:10px 8px">
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${Z.bodyFatPct}%</div>
                    <div class="small muted">${a(E?Z.categoryId:Z.categoryEn)}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${Z.leanMassKg} kg</div>
                    <div class="small muted">${E?`Massa Otot`:`Lean Mass`}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${z.waistCm} cm</div>
                    <div class="small muted">${E?`Pinggang`:`Waist`}</div>
                  </div>
                </div>`:`<p class="small muted" style="margin:0">${E?`Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang akurat.`:`Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.`}</p>`}

          ${v?`<div class="panel-alt stack-sm">
                  <div class="grid-2">
                    <div class="field"><label for="ms-waist">${E?`Lingkar Pinggang (cm)`:`Waist (cm)`}</label><input id="ms-waist" class="input tabular" type="number" step="0.5" min="45" max="160" value="${z?.waistCm??78}" /></div>
                    <div class="field"><label for="ms-neck">${E?`Lingkar Leher (cm)`:`Neck (cm)`}</label><input id="ms-neck" class="input tabular" type="number" step="0.5" min="24" max="60" value="${z?.neckCm??36}" /></div>
                    ${m.profile.sex===`female`?`<div class="field"><label for="ms-hip">${E?`Lingkar Pinggul (cm)`:`Hip (cm)`}</label><input id="ms-hip" class="input tabular" type="number" step="0.5" min="60" max="160" value="${z?.hipCm??95}" /></div>`:``}
                    <div class="field"><label for="ms-arm">${E?`Lingkar Lengan (cm, opsional)`:`Arm (cm, opt)`}</label><input id="ms-arm" class="input tabular" type="number" step="0.5" min="18" max="65" value="${z?.armCm??``}" /></div>
                  </div>
                  <button id="btn-save-meas" class="btn btn-primary btn-sm">${E?`Hitung & Simpan`:`Calculate & Save`}</button>
                </div>`:``}
        </div>
      </div>
    `,j(),p.querySelector(`#btn-water-250`)?.addEventListener(`click`,()=>{D.waterMl=Math.min(8e3,(D.waterMl??0)+250),k(D)}),p.querySelector(`#btn-water-500`)?.addEventListener(`click`,()=>{D.waterMl=Math.min(8e3,(D.waterMl??0)+500),k(D)}),p.querySelector(`#btn-water-minus`)?.addEventListener(`click`,()=>{D.waterMl=Math.max(0,(D.waterMl??0)-250),k(D)});for(let e of p.querySelectorAll(`[data-meal-cat]`))e.addEventListener(`click`,()=>{g=e.dataset.mealCat,A()});for(let e of p.querySelectorAll(`[data-add-preset]`))e.addEventListener(`click`,()=>{let t=d.find(t=>t.id===e.dataset.addPreset);if(!t)return;let n={id:`ml_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:E?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};D.meals.unshift(n),k(D)});for(let e of p.querySelectorAll(`[data-del-meal]`))e.addEventListener(`click`,()=>{let t=e.dataset.delMeal;D.meals=D.meals.filter(e=>e.id!==t),k(D)});p.querySelector(`#btn-toggle-custom-meal`)?.addEventListener(`click`,()=>{_=!_,A()}),p.querySelector(`#btn-save-custom-meal`)?.addEventListener(`click`,()=>{let e=p.querySelector(`#cm-name`)?.value.trim();if(!e)return;let t={id:`ml_${Date.now()}`,name:e,kcal:Math.max(0,Number(p.querySelector(`#cm-kcal`)?.value??0)),proteinG:Math.max(0,Number(p.querySelector(`#cm-prot`)?.value??0)),carbsG:Math.max(0,Number(p.querySelector(`#cm-carb`)?.value??0)),fatG:Math.max(0,Number(p.querySelector(`#cm-fat`)?.value??0)),loggedAtISO:new Date().toISOString()};D.meals.unshift(t),_=!1,k(D)}),p.querySelector(`#btn-fast-toggle`)?.addEventListener(`click`,async()=>{if((m.profile.fastingMode??`none`)===`none`){let e={...m.profile,fastingMode:`if_16_8`};await m.store.saveProfile(e)}D.fastingStartISO?delete D.fastingStartISO:D.fastingStartISO=new Date().toISOString(),await k(D)}),p.querySelector(`#btn-fast-settings`)?.addEventListener(`click`,()=>m.navigate(`settings`));for(let e of p.querySelectorAll(`[data-pain-chip]`))e.addEventListener(`click`,()=>{let t=e.dataset.painChip,n=new Set(D.jointPainAreas??[]);n.has(t)?n.delete(t):n.add(t),D.jointPainAreas=Array.from(n),k(D)});p.querySelector(`#btn-save-readiness`)?.addEventListener(`click`,()=>{D.sleepHours=Math.max(2,Math.min(14,Number(p.querySelector(`#wl-sleep`)?.value??7.8))),D.soreness=Number(p.querySelector(`#wl-sore`)?.value??2),k(D)}),p.querySelector(`#btn-toggle-meas`)?.addEventListener(`click`,()=>{v=!v,A()}),p.querySelector(`#btn-save-meas`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#ms-waist`)?.value??0),t=Number(p.querySelector(`#ms-neck`)?.value??0),n=p.querySelector(`#ms-hip`)?.value,c=p.querySelector(`#ms-arm`)?.value;if(e<45||t<24)return;let i=n?Number(n):void 0,a=c?Number(c):void 0,l=r({sex:m.profile.sex??`male`,heightCm:m.profile.heightCm,weightKg:N,waistCm:e,neckCm:t,...i?{hipCm:i}:{}}),s={dateISO:m.todayISO,waistCm:e,neckCm:t,...i?{hipCm:i}:{},...a?{armCm:a}:{},...l?{bodyFatPct:l.bodyFatPct,leanMassKg:l.leanMassKg}:{},updatedAtISO:new Date().toISOString()};await m.store.saveMeasurement(s),v=!1,await m.refreshState(!0),A()})},j=()=>{p.querySelector(`#nut-tab-analytics`)?.addEventListener(`click`,()=>{E(),h=`analytics`,A()}),p.querySelector(`#nut-tab-scanner`)?.addEventListener(`click`,()=>{h=`scanner`,S=``,A()})},M=(e,t,n)=>{p.querySelector(`#btn-jump-analytics`)?.addEventListener(`click`,()=>{E(),h=`analytics`,A()}),p.querySelector(`#btn-toggle-scan-history`)?.addEventListener(`click`,()=>{y=!y,A()});for(let t of p.querySelectorAll(`[data-del-meal]`))t.addEventListener(`click`,()=>{let n=t.dataset.delMeal;e.meals=e.meals.filter(e=>e.id!==n),k(e)});p.querySelector(`#btn-toggle-live-foodcam`)?.addEventListener(`click`,async()=>{if(T)E(),A();else if(!navigator.mediaDevices?.getUserMedia)S=n?`Kamera live tidak tersedia — pilih tombol Galeri atau Pratinjau AR.`:`Live camera unavailable — use Gallery upload or AR preview.`,A();else try{w=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:`environment`}},audio:!1}),T=!0,S=n?`Arahkan kotak AR ke piring lalu tekan tombol shutter.`:`Aim AR boxes at your plate and tap shutter.`,A()}catch{S=n?`Izin kamera ditolak — pilih tombol Galeri atau Pratinjau AR.`:`Camera permission denied — choose Gallery or AR preview.`,A()}}),p.querySelector(`#input-food-photo`)?.addEventListener(`change`,e=>{let t=e.currentTarget.files?.[0];if(!t)return;E();let c=new FileReader;c.onload=()=>{typeof c.result==`string`&&(C=c.result,x=!0,S=n?`Menganalisis bahan & makronutrisi dari foto...`:`Analyzing food items & macros from photo...`,A(),window.setTimeout(()=>{x=!1,S=n?`Analisis selesai! Tekan Simpan untuk mencatat.`:`Analysis complete! Tap Log to save.`,A()},800))},c.readAsDataURL(t)}),p.querySelector(`#btn-scan-analyze`)?.addEventListener(`click`,()=>{x=!0,S=n?`Memindai bahan makanan secara volumetrik...`:`Scanning volumetric food items...`,A(),window.setTimeout(()=>{x=!1,S=n?`Terdeteksi: ${t.kcal} kcal • Protein ${t.proteinG}g • Karbo ${t.carbsG}g • Lemak ${t.fatG}g`:`Detected: ${t.kcal} kcal • Protein ${t.proteinG}g • Carbs ${t.carbsG}g • Fats ${t.fatG}g`,A()},700)});for(let e of p.querySelectorAll(`[data-scan-tpl]`))e.addEventListener(`click`,()=>{b=Number(e.dataset.scanTpl??0),S=``,A()});p.querySelector(`#btn-log-scanned-meal`)?.addEventListener(`click`,async()=>{let c={id:`ml_scan_${Date.now()}`,name:n?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};e.meals.unshift(c),S=n?`Tersimpan! +${t.kcal} kcal (+${t.proteinG}g protein) masuk ke Nutrition Analytics.`:`Saved! +${t.kcal} kcal (+${t.proteinG}g protein) added to Nutrition Analytics.`,await k(e)})};A()}export{p as renderNutritionView};
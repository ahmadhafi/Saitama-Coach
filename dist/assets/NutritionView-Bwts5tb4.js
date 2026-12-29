import{L as e,a as t,c,i,l,o,p,s,u as n,y}from"./index-CgKJ9VWU.js";function u(u,d){let f=`all`,a=!1,m=!1,h=()=>{let e=d.wellnessLogs[d.todayISO];return e?{...e,meals:[...e.meals??[]],jointPainAreas:[...e.jointPainAreas??[]]}:{dateISO:d.todayISO,waterMl:0,meals:[],jointPainAreas:[],updatedAtISO:new Date().toISOString()}},g=async e=>{await d.store.saveWellness(e),await d.refreshState(!0),_()},_=()=>{let v=e()===`id`,r=h(),b=d.weightLogs.length>0?d.weightLogs[d.weightLogs.length-1].weightKg:d.profile.weightKg??65,x=d.dayLogs[d.todayISO]?.status===`completed`||d.dayLogs[d.todayISO]?.status===`completed_minimum`||d.workoutHistory.some(e=>e.dateISO===d.todayISO),S=t(d.profile,b,x),C=l(r),w=p(r,d.profile),T=s(d.profile.fastingMode??`none`,r.fastingStartISO),E=c(d.measurements),D=Math.round(C.kcal/Math.max(1,S.calories)*100),O=Math.min(100,Math.round(C.proteinG/Math.max(1,S.proteinG)*100)),k=Math.min(100,Math.round(C.carbsG/Math.max(1,S.carbsG)*100)),A=Math.min(100,Math.round(C.fatG/Math.max(1,S.fatG)*100)),j=Math.min(100,Math.round(C.waterMl/Math.max(1,S.waterMl)*100)),M=d.profile.nutritionGoal===`cut`?v?`Defisit / Cutting`:`Fat Loss / Cut`:d.profile.nutritionGoal===`lean_bulk`?v?`Surplus / Lean Bulk`:`Lean Bulk`:v?`Jaga Berat / Recomp`:`Maintain / Recomp`,N=i.filter(e=>f===`all`||e.category===f),P=r.jointPainAreas??[],F=P.map(e=>{let t=n[e];return`
          <div class="panel-alt small" style="border-left:3px solid #f59e0b">
            <strong>${v?t.labelId:t.labelEn}</strong>
            <div class="muted">${v?t.avoidId:t.avoidEn}</div>
            <div style="margin-top:3px;font-weight:600">${v?t.swapId:t.swapEn}</div>
          </div>
        `}).join(``),I=E?o({sex:d.profile.sex??`male`,heightCm:d.profile.heightCm,weightKg:b,waistCm:E.waistCm,neckCm:E.neckCm,...E.hipCm?{hipCm:E.hipCm}:{}}):null;u.innerHTML=`
      <div class="stack">
        <!-- 1. Daily Macro & TDEE Ring Card -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${v?`Nutrisi Harian • Mifflin-St Jeor`:`Daily Nutrition • Mifflin-St Jeor`}</div>
              <h1 style="margin:0">${v?`Kalori & Makro`:`Calories & Macros`}</h1>
            </div>
            <span class="pro-badge-soft">${y(M)}</span>
          </div>

          <div class="pro-macro-hero">
            ${function(e,t,c,i){let l=Math.max(0,Math.min(100,e)),o=2*Math.PI*42,p=o*(1-l/100);return`
    <div class="pro-ring-wrap">
      <svg viewBox="0 0 100 100" class="pro-ring-svg" aria-label="${y(t)} ${l}%">
        <circle cx="50" cy="50" r="42" class="pro-ring-track" />
        <circle cx="50" cy="50" r="42" class="pro-ring-fill" style="stroke:${i};stroke-dasharray:${o.toFixed(1)};stroke-dashoffset:${p.toFixed(1)}" />
      </svg>
      <div class="pro-ring-center">
        <div class="pro-ring-val tabular">${y(t)}</div>
        <div class="pro-ring-sub">${y(c)}</div>
      </div>
    </div>
  `}(D,`${C.kcal}`,`/ ${S.calories} kkal`,`var(--accent)`)}
            <div class="stack-sm" style="flex:1;min-width:160px">
              <div class="progress-item">
                <div class="row-between small">
                  <strong>Protein</strong>
                  <span class="tabular"><strong>${C.proteinG}g</strong> / ${S.proteinG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${O}%;background:#10b981"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <strong>${v?`Karbohidrat`:`Carbs`}</strong>
                  <span class="tabular"><strong>${C.carbsG}g</strong> / ${S.carbsG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${k}%;background:#3b82f6"></div></div>
              </div>
              <div class="progress-item">
                <div class="row-between small">
                  <strong>${v?`Lemak Sehat`:`Healthy Fat`}</strong>
                  <span class="tabular"><strong>${C.fatG}g</strong> / ${S.fatG}g</span>
                </div>
                <div class="progress-track"><div class="progress-fill" style="width:${A}%;background:#f59e0b"></div></div>
              </div>
              <div class="small muted tabular">BMR ${S.bmr} • TDEE ${S.tdee} kkal</div>
            </div>
          </div>
        </div>

        <!-- 2. Smart Hydration Card -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${v?`Hidrasi Pintar`:`Smart Hydration`}</div>
              <h2 style="margin:0">${C.waterMl} / ${S.waterMl} ml <span class="small muted">(${j}%)</span></h2>
            </div>
            ${S.workoutWaterBonusMl>0?`<span class="pro-badge-soft">+${S.workoutWaterBonusMl}ml ${v?`bonus latihan`:`workout bonus`}</span>`:``}
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${j}%;background:linear-gradient(90deg,#0ea5e9,#38bdf8)"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml (${v?`1 Gelas`:`1 Glass`})</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml (${v?`Botol`:`Bottle`})</button>
            ${C.waterMl>=250?`<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>`:``}
          </div>
        </div>

        <!-- 3. 1-Tap Indonesian Meal Quick-Log -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${v?`Catat Cepat (1 Ketukan)`:`1-Tap Meal Quick-Log`}</div>
              <h2 style="margin:0">${v?`Makanan Indonesia Harian`:`Everyday Indonesian Foods`}</h2>
            </div>
            <button id="btn-toggle-custom-meal" class="btn btn-sm btn-pill">${a?v?`Tutup`:`Close`:v?`+ Manual`:`+ Custom`}</button>
          </div>

          ${a?`<div class="panel-alt stack-sm">
                  <div class="field">
                    <label for="cm-name">${v?`Nama Makanan`:`Food Name`}</label>
                    <input id="cm-name" class="input" type="text" maxlength="40" placeholder="${v?`contoh: Soto Ayam / Gado-gado`:`e.g. Grilled Salmon Bowl`}" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label for="cm-kcal">Kalori (kkal)</label><input id="cm-kcal" class="input tabular" type="number" min="0" max="2500" value="350" /></div>
                    <div class="field"><label for="cm-prot">Protein (g)</label><input id="cm-prot" class="input tabular" type="number" min="0" max="150" value="25" /></div>
                    <div class="field"><label for="cm-carb">${v?`Karbo (g)`:`Carbs (g)`}</label><input id="cm-carb" class="input tabular" type="number" min="0" max="300" value="35" /></div>
                    <div class="field"><label for="cm-fat">${v?`Lemak (g)`:`Fat (g)`}</label><input id="cm-fat" class="input tabular" type="number" min="0" max="120" value="10" /></div>
                  </div>
                  <button id="btn-save-custom-meal" class="btn btn-primary btn-sm">${v?`Tambahkan ke Catatan Hari Ini`:`Add to Today`}</button>
                </div>`:``}

          <div class="scroll-strip">
            ${[[`all`,v?`Semua`:`All`],[`protein`,`Protein`],[`carb`,v?`Karbo`:`Carbs`],[`snack`,v?`Camilan/Buah`:`Snacks`],[`drink`,v?`Minuman`:`Drinks`]].map(([e,t])=>`<button class="pill-tab ${f===e?`is-active`:``}" data-meal-cat="${e}">${t}</button>`).join(``)}
          </div>

          <div class="meal-preset-grid">
            ${N.map(e=>`
                  <button class="meal-chip-btn" data-add-preset="${y(e.id)}">
                    <div class="meal-chip-title">${y(v?e.nameId:e.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${y(e.portion)} • ${e.kcal} kkal • <strong>${e.proteinG}g P</strong></div>
                  </button>
                `).join(``)}
          </div>

          <hr class="divider" />
          <h3 style="margin:0">${v?`Catatan Makan Hari Ini`:`Today's Logged Meals`} (${r.meals.length})</h3>
          ${r.meals.length>0?`<div class="stack-sm">
                  ${r.meals.map(e=>`
                        <div class="panel-alt row-between small">
                          <div>
                            <strong>${y(e.name)}</strong>
                            <div class="muted tabular">${e.kcal} kkal • P ${e.proteinG}g • K ${e.carbsG}g • L ${e.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${y(e.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `).join(``)}
                </div>`:`<p class="small muted" style="margin:0">${v?`Belum ada makanan dicatat hari ini. Ketuk makanan di atas untuk langsung mencatat.`:`No meals logged yet today. Tap any preset above to quick-log.`}</p>`}
        </div>

        <!-- 4. Intermittent Fasting / Mode Puasa Card -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${v?`Puasa & Intermittent Fasting`:`Fasting & IF 16:8`}</div>
              <h2 style="margin:0">${y(v?T.phaseId:T.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800">${T.elapsedHours}h / ${T.targetHours}h</span>
          </div>
          <div class="progress-track"><div class="progress-fill" style="width:${T.pct}%;background:linear-gradient(90deg,#8b5cf6,#6366f1)"></div></div>
          <p class="small muted" style="margin:0">${y(v?T.tipId:T.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${r.fastingStartISO?v?`Akhiri Puasa (Buka)`:`End Fast`:v?`Mulai Timer Puasa`:`Start Fast Timer`}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${v?`Atur Mode Puasa`:`Fasting Settings`}</button>
          </div>
        </div>

        <!-- 5. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${v?`Kesiapan Tubuh & Tidur`:`Daily Readiness & Sleep`}</div>
              <h2 style="margin:0">${w.score}/100 — ${y(v?w.labelId:w.labelEn)}</h2>
            </div>
            <span class="readiness-dot is-${w.level}"></span>
          </div>
          <p class="small muted" style="margin:0">${y(v?w.adviceId:w.adviceEn)}</p>

          <div class="grid-2">
            <div class="field">
              <label for="wl-sleep">${v?`Durasi Tidur (jam)`:`Sleep Hours`}</label>
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${r.sleepHours??7.5}" />
            </div>
            <div class="field">
              <label for="wl-sore">${v?`Tingkat Pegal (1 segar – 5 berat)`:`Soreness (1 fresh – 5 sore)`}</label>
              <select id="wl-sore" class="select">
                ${[1,2,3,4,5].map(e=>`<option value="${e}" ${(r.soreness??2)===e?`selected`:``}>${e} — ${e===1?v?`Sangat Segar`:`Very Fresh`:e===2?v?`Ringan`:`Mild`:e===3?v?`Sedang`:`Moderate`:e===4?v?`Cukup Pegal`:`Sore`:v?`Sangat Lelah`:`Very Sore`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="field">
            <label>${v?`Ada ketidaknyamanan sendi hari ini? (Opsional — saran gerakan aman)`:`Any joint discomfort today? (Optional — safe swaps)`}</label>
            <div class="row">
              ${[[`knee`,v?`Lutut`:`Knee`],[`shoulder`,v?`Bahu`:`Shoulder`],[`lower_back`,v?`Pinggang`:`Lower Back`],[`wrist`,v?`Pergelangan`:`Wrist`]].map(([e,t])=>`<button type="button" class="pill-tab ${P.includes(e)?`is-active`:``}" data-pain-chip="${e}">${t}</button>`).join(``)}
            </div>
          </div>

          ${F}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${v?`Simpan Check-in Kesiapan`:`Save Readiness Check-in`}</button>
        </div>

        <!-- 6. Body Measurements & US Navy Body Fat % -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${v?`Komposisi Tubuh • Metode US Navy`:`Body Composition • US Navy Method`}</div>
              <h2 style="margin:0">${I?`${I.bodyFatPct}% ${v?`Lemak Tubuh`:`Body Fat`}`:v?`Ukur Lingkar Tubuh`:`Body Measurements`}</h2>
            </div>
            <button id="btn-toggle-meas" class="btn btn-sm btn-pill">${m?v?`Tutup`:`Close`:v?`Catat Ukuran`:`Log Tape`}</button>
          </div>

          ${I&&E?`<div class="report-top-3 panel-alt" style="padding:10px 8px">
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${I.bodyFatPct}%</div>
                    <div class="small muted">${y(v?I.categoryId:I.categoryEn)}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${I.leanMassKg} kg</div>
                    <div class="small muted">${v?`Massa Otot/Lean`:`Lean Mass`}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${E.waistCm} cm</div>
                    <div class="small muted">${v?`Pinggang`:`Waist`}</div>
                  </div>
                </div>`:`<p class="small muted" style="margin:0">${v?`Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang jauh lebih akurat daripada timbangan saja.`:`Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.`}</p>`}

          ${m?`<div class="panel-alt stack-sm">
                  <div class="grid-2">
                    <div class="field"><label for="ms-waist">${v?`Lingkar Pinggang (cm)`:`Waist (cm)`}</label><input id="ms-waist" class="input tabular" type="number" step="0.5" min="45" max="160" value="${E?.waistCm??78}" /></div>
                    <div class="field"><label for="ms-neck">${v?`Lingkar Leher (cm)`:`Neck (cm)`}</label><input id="ms-neck" class="input tabular" type="number" step="0.5" min="24" max="60" value="${E?.neckCm??36}" /></div>
                    ${d.profile.sex===`female`?`<div class="field"><label for="ms-hip">${v?`Lingkar Pinggul (cm)`:`Hip (cm)`}</label><input id="ms-hip" class="input tabular" type="number" step="0.5" min="60" max="160" value="${E?.hipCm??95}" /></div>`:``}
                    <div class="field"><label for="ms-arm">${v?`Lingkar Lengan (cm, opsional)`:`Arm (cm, opt)`}</label><input id="ms-arm" class="input tabular" type="number" step="0.5" min="18" max="65" value="${E?.armCm??``}" /></div>
                  </div>
                  <button id="btn-save-meas" class="btn btn-primary btn-sm">${v?`Hitung & Simpan`:`Calculate & Save`}</button>
                </div>`:``}
        </div>
      </div>
    `,u.querySelector(`#btn-water-250`)?.addEventListener(`click`,()=>{r.waterMl=Math.min(8e3,(r.waterMl??0)+250),g(r)}),u.querySelector(`#btn-water-500`)?.addEventListener(`click`,()=>{r.waterMl=Math.min(8e3,(r.waterMl??0)+500),g(r)}),u.querySelector(`#btn-water-minus`)?.addEventListener(`click`,()=>{r.waterMl=Math.max(0,(r.waterMl??0)-250),g(r)});for(let e of u.querySelectorAll(`[data-meal-cat]`))e.addEventListener(`click`,()=>{f=e.dataset.mealCat,_()});for(let e of u.querySelectorAll(`[data-add-preset]`))e.addEventListener(`click`,()=>{let t=i.find(t=>t.id===e.dataset.addPreset);if(!t)return;let c={id:`ml_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:v?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};r.meals.unshift(c),g(r)});for(let e of u.querySelectorAll(`[data-del-meal]`))e.addEventListener(`click`,()=>{let t=e.dataset.delMeal;r.meals=r.meals.filter(e=>e.id!==t),g(r)});u.querySelector(`#btn-toggle-custom-meal`)?.addEventListener(`click`,()=>{a=!a,_()}),u.querySelector(`#btn-save-custom-meal`)?.addEventListener(`click`,()=>{let e=u.querySelector(`#cm-name`)?.value.trim();if(!e)return;let t={id:`ml_${Date.now()}`,name:e,kcal:Math.max(0,Number(u.querySelector(`#cm-kcal`)?.value??0)),proteinG:Math.max(0,Number(u.querySelector(`#cm-prot`)?.value??0)),carbsG:Math.max(0,Number(u.querySelector(`#cm-carb`)?.value??0)),fatG:Math.max(0,Number(u.querySelector(`#cm-fat`)?.value??0)),loggedAtISO:new Date().toISOString()};r.meals.unshift(t),a=!1,g(r)}),u.querySelector(`#btn-fast-toggle`)?.addEventListener(`click`,async()=>{if((d.profile.fastingMode??`none`)===`none`){let e={...d.profile,fastingMode:`if_16_8`};await d.store.saveProfile(e)}r.fastingStartISO?delete r.fastingStartISO:r.fastingStartISO=new Date().toISOString(),await g(r)}),u.querySelector(`#btn-fast-settings`)?.addEventListener(`click`,()=>{d.navigate(`settings`)});for(let e of u.querySelectorAll(`[data-pain-chip]`))e.addEventListener(`click`,()=>{let t=e.dataset.painChip,c=new Set(r.jointPainAreas??[]);c.has(t)?c.delete(t):c.add(t),r.jointPainAreas=Array.from(c),g(r)});u.querySelector(`#btn-save-readiness`)?.addEventListener(`click`,()=>{r.sleepHours=Math.max(2,Math.min(14,Number(u.querySelector(`#wl-sleep`)?.value??7.5))),r.soreness=Number(u.querySelector(`#wl-sore`)?.value??2),g(r)}),u.querySelector(`#btn-toggle-meas`)?.addEventListener(`click`,()=>{m=!m,_()}),u.querySelector(`#btn-save-meas`)?.addEventListener(`click`,async()=>{let e=Number(u.querySelector(`#ms-waist`)?.value??0),t=Number(u.querySelector(`#ms-neck`)?.value??0),c=u.querySelector(`#ms-hip`)?.value,i=u.querySelector(`#ms-arm`)?.value;if(e<45||t<24)return;let l=c?Number(c):void 0,p=i?Number(i):void 0,s=o({sex:d.profile.sex??`male`,heightCm:d.profile.heightCm,weightKg:b,waistCm:e,neckCm:t,...l?{hipCm:l}:{}}),n={dateISO:d.todayISO,waistCm:e,neckCm:t,...l?{hipCm:l}:{},...p?{armCm:p}:{},...s?{bodyFatPct:s.bodyFatPct,leanMassKg:s.leanMassKg}:{},updatedAtISO:new Date().toISOString()};await d.store.saveMeasurement(n),m=!1,await d.refreshState(!0),_()})};_()}export{u as renderNutritionView};
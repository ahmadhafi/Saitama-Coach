import{A as e,C as t,D as n,E as r,I as i,M as a,S as o,T as d,c,h,k,l,m as ee,n as f,o as p,p as m,s,u,v as _}from"./index-pEoUbsPz.js";import{n as v,o as y}from"./nutrition-CAHW0Vk8.js";function b(e,t=10){let n=t,r=2,a=()=>{let t=i()===`id`,o=p(n,r),d=o.platesPerSideKg.length>0?o.platesPerSideKg.map(e=>`<span class="plate-pill tabular">${e} kg</span>`).join(``):`<span class="small muted">${t?`Batang kosong saja`:`Empty bar only`}</span>`;e.innerHTML=`
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${t?`Alat Bantu Dumbbell Rumah`:`Home Dumbbell Helper`}</div>
            <h2 style="margin:2px 0 0">${t?`Kalkulator Piringan Spinlock`:`Spinlock Plate Calculator`}</h2>
          </div>
          <span class="fm-chip-cyan tabular">${o.actualKg} kg / DB</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="calc-target-kg">${t?`Target Berat (kg / dumbbell)`:`Target per Dumbbell (kg)`}</label>
            <input id="calc-target-kg" class="input tabular" type="number" step="0.5" min="2" max="50" value="${n}" />
          </div>
          <div class="field">
            <label for="calc-bar-kg">${t?`Berat Stik + Pengunci (kg)`:`Bar + Collars (kg)`}</label>
            <select id="calc-bar-kg" class="select">
              <option value="1.5" ${r===1.5?`selected`:``}>1.5 kg</option>
              <option value="2" ${r===2?`selected`:``}>2.0 kg (${t?`Standar`:`Standard`})</option>
              <option value="2.5" ${r===2.5?`selected`:``}>2.5 kg</option>
            </select>
          </div>
        </div>

        <div class="panel-alt stack-sm">
          <div class="small muted">${t?`Pasang di MASING-MASING sisi (kiri & kanan):`:`Load on EACH side (left & right):`}</div>
          <div class="row" style="flex-wrap:wrap;gap:6px">${d}</div>
          ${o.diffKg>.05?`<div class="small muted">${t?`Terdekat: ${o.actualKg} kg (selisih ${o.diffKg} kg)`:`Closest match: ${o.actualKg} kg (diff ${o.diffKg} kg)`}</div>`:``}
        </div>
      </div>
    `,e.querySelector(`#calc-target-kg`)?.addEventListener(`change`,e=>{n=Math.max(2,Math.min(50,Number(e.currentTarget.value||10))),a()}),e.querySelector(`#calc-bar-kg`)?.addEventListener(`change`,e=>{r=Number(e.currentTarget.value||2),a()})};a()}function x(e=`#00E5FF`,t=`#39FF14`){return`
    <svg viewBox="0 0 92 36" class="fm-mini-spark" aria-hidden="true">
      <polyline fill="none" stroke="${e}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
        points="2,24 12,18 22,22 34,11 46,20 58,9 70,17 80,12 90,15" />
      <polyline fill="none" stroke="${t}" stroke-width="1.3" stroke-linecap="round" opacity="0.72"
        points="2,28 16,23 28,25 40,17 52,24 64,14 78,21 90,19" />
    </svg>
  `}function S(e,t,n,r){let i=Math.min(100,Math.round(t/n*100));return`
    <div class="progress-item">
      <div class="row-between small">
        <strong>${_(e)}</strong>
        <span class="tabular muted">${t} / ${n} ${_(r)} (${i}%)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${i}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${i}%"></div>
      </div>
    </div>
  `}function C(e,t){let n=442/Math.max(1,e.length),r=Math.max(14,n*.56),i=t===`adherence`?5:Math.max(5,Math.ceil(Math.max(...e.map(e=>e.runKm),0)/5)*5);return`
    <svg viewBox="0 0 480 136" class="trend-svg">
      <line x1="28" y1="114" x2="472" y2="114" class="chart-axis" />
      <text x="24" y="18" text-anchor="end" class="chart-lbl">${i}</text>
      <text x="24" y="114" text-anchor="end" class="chart-lbl">0</text>
      ${e.map((e,a)=>{let o=t===`adherence`?e.completedSessions:e.runKm,d=Math.max(o>0?4:0,o/i*102),c=28+a*n+(n-r)*.5,h=114-d,k=t===`adherence`?String(o):o>0?o.toFixed(1):`0`;return`
        <g>
          <rect x="${c.toFixed(1)}" y="${h.toFixed(1)}" width="${r.toFixed(1)}" height="${d.toFixed(1)}" rx="5" class="chart-bar" />
          <text x="${(c+r/2).toFixed(1)}" y="${(h-4).toFixed(1)}" text-anchor="middle" class="chart-val">${k}</text>
          <text x="${(c+r/2).toFixed(1)}" y="131" text-anchor="middle" class="chart-lbl">${_(e.label)}</text>
        </g>
      `}).join(``)}
    </svg>
  `}function w(p,w,T=`dashboard`){let E=T,D=`readiness`;try{sessionStorage.getItem(`saitama_report_tab`)===`companion`&&(E=`companion`,sessionStorage.removeItem(`saitama_report_tab`))}catch{}let O=!1,g=!1,A=!1,j=null,te=!1,ne=``,M=142,N=!1,P=``,F=``,I=`active`,L=756,R=!1,z=null,B=()=>{z!==null&&(window.clearInterval(z),z=null)},V=()=>{!window.location.hash.startsWith(`#/report`)&&!window.location.hash.startsWith(`#/insights`)&&(B(),window.removeEventListener(`hashchange`,V))};window.addEventListener(`hashchange`,V);let re=(e,t)=>{let n=Math.max(165,220-(w.profile.ageYears??25)),r=Math.round(e/n*100);return r>=85?{zone:`Zone 4–5`,range:`85–100%`,label:t?`Puncak`:`Peak`,color:`#EF4444`}:r>=68?{zone:`Zone 3`,range:`70–80%`,label:t?`Moderat`:`Moderate`,color:`#F59E0B`}:r>=55?{zone:`Zone 2`,range:`60–70%`,label:t?`Bakar Lemak`:`Fat Burn`,color:`#39FF14`}:{zone:`Zone 1`,range:`50–60%`,label:t?`Pemulihan`:`Recovery`,color:`#00E5FF`}},H=async()=>{let e=w.syncClient.getStatus();if(!e.available||!e.signedIn)return;te=!0;let t=await w.syncClient.fetchLeaderboard(w.todayISO);te=!1,t&&(j=t,U())},U=()=>{let T=i()===`id`,V=m({profile:w.profile,dayLogs:w.dayLogs,runs:w.runs,todayISO:w.todayISO}),ie=w.syncClient.getStatus(),G=Math.max(V.totalCompleted,w.workoutHistory.length),K=w.workoutHistory.reduce((e,t)=>e+t.kcal,0)+Math.round(V.totalRunKm*60),ae=Math.round(w.workoutHistory.reduce((e,t)=>e+t.durationSec,0)/60)+Math.round(w.runs.reduce((e,t)=>e+t.durationSec,0)/60),q=w.weightLogs.length>0?w.weightLogs[w.weightLogs.length-1].weightKg:w.profile.weightKg??68,oe=w.weightLogs.length>0?Math.max(...w.weightLogs.map(e=>e.weightKg)):q,se=w.weightLogs.length>0?Math.min(...w.weightLogs.map(e=>e.weightKg)):q,J=t(q,w.profile.heightCm),ce=Math.max(2,Math.min(98,(J.bmi-15)/25*100)),Y=w.wellnessLogs[w.todayISO]??null,X=c(Y,w.profile),le=l(w.workoutHistory),ue=Math.round(le.reduce((e,t)=>e+t.recoveryPct,0)/Math.max(1,le.length)),Z=Y?.sleepHours??7.8,de=Math.max(40,Math.min(98,Math.round(Z/8.5*96))),et=v(w.profile,q,G>0),tt=y(Y),nt=Math.max(52,Math.min(96,Math.round(X.score*.7+26))),rt=Math.max(50,Math.min(96,Math.round(X.score*.85+8))),it=Math.round(52+rt/100*34),at=Math.max(40,Math.min(95,96-(Y?.soreness??2)*10)),ot=[{label:`Sleep`,score:de},{label:`Recovery`,score:ue},{label:`Energy`,score:nt},{label:`HRV`,score:rt},{label:`Stress`,score:at}],st=Math.floor(Z),ct=Math.round((Z-st)*60),lt=2*Math.PI*32,ut=lt*(1-X.score/100),Q=`
      <div class="fm-mode-switch-3" role="tablist">
        <button id="tab-dashboard" class="fm-mode-btn ${E===`dashboard`?`is-active`:``}" type="button">
          <span>Biometrics</span>
        </button>
        <button id="tab-companion" class="fm-mode-btn ${E===`companion`?`is-active`:``}" type="button">
          <span>Live Watch</span>
        </button>
        <button id="tab-report" class="fm-mode-btn ${E===`report`?`is-active`:``}" type="button">
          <span>${T?`Laporan`:`Report`}</span>
        </button>
      </div>
    `;if(E===`companion`){let e=re(M,T),t=Math.max(312,K>0?K:312),n=String(Math.floor(L/60)).padStart(2,`0`),r=String(L%60).padStart(2,`0`),i=o.find(e=>e.isChallenge)??o[0];p.innerHTML=`
        <div class="stack">
          ${Q}

          <!-- Screen 6 Header -->
          <div class="fm-s1-topbar">
            <h1 class="fm-s1-title" style="margin:0">Live Workout</h1>
            <span class="fm-conn-pill"><span class="fm-live-dot"></span>${N?_(P||`BLE HR`):`Connected`}</span>
          </div>

          <!-- 1. Primary Multi-Color HR Zone Dial + Zone 3 & Active Burn Rate Card (Exact Image 3 Right) -->
          <div class="fm-glass-card fm-s6-hero">
            <div class="fm-s6-ring-wrap">
              <svg viewBox="0 0 140 140" class="fm-s6-ring-svg" aria-label="${M} bpm">
                <defs>
                  <linearGradient id="fmS6Ring" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stop-color="#FF6B35" />
                    <stop offset="35%" stop-color="#F59E0B" />
                    <stop offset="68%" stop-color="#39FF14" />
                    <stop offset="100%" stop-color="#00E5FF" />
                  </linearGradient>
                </defs>
                <circle cx="70" cy="70" r="54" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="11" />
                <circle cx="70" cy="70" r="54" fill="none" stroke="url(#fmS6Ring)" stroke-width="11"
                  stroke-linecap="round" transform="rotate(-120 70 70)" stroke-dasharray="285 340" />
              </svg>
              <div class="fm-s6-ring-center">
                <span class="fm-heart-red">${f(`heart`,17)}</span>
                <div class="fm-s6-bpm tabular">${M}</div>
                <div class="fm-s6-bpm-unit">bpm</div>
              </div>
            </div>

            <div class="fm-s6-right-stats">
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${f(`heart`,17)}</span>
                <div>
                  <div class="fm-s6-stat-title">${e.zone}</div>
                  <div class="small muted tabular">${e.range}</div>
                </div>
              </div>
              <hr class="divider" style="margin:2px 0" />
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${f(`flame`,17)}</span>
                <div>
                  <div class="fm-s6-stat-title tabular">${t}</div>
                  <div class="small muted">kcal</div>
                </div>
              </div>
            </div>
          </div>

          <!-- 2. 2-Column Rep Cadence & Time Elapsed Cards (Exact Image 3 Right) -->
          <div class="grid-2">
            <div class="fm-glass-card fm-s6-mini">
              <div class="small muted" style="font-weight:600">Rep Cadence</div>
              <div class="fm-s6-mini-row">
                <span style="color:#00E5FF">${f(`activity`,20)}</span>
                <div>
                  <div class="fm-s6-mini-val tabular">2.4</div>
                  <div class="small muted">reps/sec</div>
                </div>
              </div>
              ${x(`#39FF14`,`#00E5FF`)}
            </div>

            <div class="fm-glass-card fm-s6-mini">
              <div class="small muted" style="font-weight:600">Time Elapsed</div>
              <div class="fm-s6-mini-row" style="margin-top:8px">
                <span style="color:#818cf8">${f(`clock`,20)}</span>
                <div class="fm-s6-mini-val tabular" id="fm-s6-timer-1">${n}:${r}</div>
              </div>
              <button id="btn-toggle-s6-timer" class="btn btn-sm btn-pill" type="button" style="margin-top:8px;width:100%">
                ${f(R?`pause`:`play`,12)}
                <span>${R?T?`Jeda`:`Pause`:T?`Mulai Timer`:`Start Timer`}</span>
              </button>
            </div>
          </div>

          <!-- 3. Session Pace & Rhythm Waveform Card -->
          <div class="fm-glass-card fm-s6-wave-card">
            <div>
              <div class="small muted" style="font-weight:600">${T?`Ritme Sesi`:`Session Rhythm`}</div>
              <div class="fm-s6-mini-row" style="margin-top:4px">
                <span style="color:#39FF14">${f(`activity`,18)}</span>
                <div class="fm-s6-mini-val tabular" id="fm-s6-timer-2">${n}:${r}</div>
              </div>
            </div>
            <div style="width:140px">${x(`#00E5FF`,`#39FF14`)}</div>
          </div>

          <!-- 4. Primary Bright Electric Lime CTA (Exact Image 3 Right Bottom) -->
          <button id="btn-s6-view-workout" class="fm-s6-cta" type="button">
            <span>View Full Workout</span>
            ${f(`arrowRight`,18)}
          </button>

          <!-- BLE Sensor Pairing & Zone Simulation Controls -->
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <div class="row" style="gap:8px">
              <button id="btn-ble-hr" class="btn btn-primary btn-sm btn-pill" type="button" style="flex:1">
                ${f(`heartPulse`,14)} <span>${N?T?`Putus Sensor BLE`:`Disconnect BLE`:T?`Pair Smartwatch / HR`:`Pair HR Sensor`}</span>
              </button>
              <button id="btn-hr-sim" class="btn btn-sm btn-pill" type="button">
                ${I===`active`?T?`Mode Istirahat`:`Rest HR`:T?`Mode Latihan`:`Workout HR`}
              </button>
            </div>
            ${F?`<div class="small muted">${_(F)}</div>`:``}
          </div>
        </div>
      `,W(),p.querySelector(`#btn-s6-view-workout`)?.addEventListener(`click`,()=>{w.openProgram(i.id)}),p.querySelector(`#btn-toggle-s6-timer`)?.addEventListener(`click`,()=>{(R=!R)?(B(),z=window.setInterval(()=>{L+=1;let e=String(Math.floor(L/60)).padStart(2,`0`),t=String(L%60).padStart(2,`0`),n=p.querySelector(`#fm-s6-timer-1`),r=p.querySelector(`#fm-s6-timer-2`);n&&(n.textContent=`${e}:${t}`),r&&(r.textContent=`${e}:${t}`)},1e3)):B(),U()}),function(e){p.querySelector(`#btn-hr-sim`)?.addEventListener(`click`,()=>{I===`active`?(I=`rest`,M=72):(I=`active`,M=142),F=e?`Zona detak jantung: ${M} BPM.`:`Heart rate preview: ${M} BPM.`,U()}),p.querySelector(`#btn-ble-hr`)?.addEventListener(`click`,async()=>{if(N){N=!1,P=``,M=142,F=e?`Sensor HR diputuskan.`:`HR sensor disconnected.`,U();return}let t=navigator;if(!t.bluetooth)F=e?`Web Bluetooth hanya tersedia di Chrome Android/Desktop.`:`Web Bluetooth requires Chrome on Android/Desktop.`,U();else try{let n=await t.bluetooth.requestDevice({filters:[{services:[`heart_rate`]}]}),r=await(await(await n.gatt?.connect())?.getPrimaryService(`heart_rate`))?.getCharacteristic(`heart_rate_measurement`);r&&(await r.startNotifications(),r.addEventListener(`characteristicvaluechanged`,e=>{let t=e.target.value;M=t.getUint8(0)&1?t.getUint16(1,!0):t.getUint8(1),U()})),N=!0,P=n.name??`HR Sensor`,F=e?`Terhubung ke ${P}.`:`Connected to ${P}.`,U()}catch{F=e?`Pairing dibatalkan atau sensor tidak ditemukan.`:`Pairing cancelled or no sensor found.`,U()}})}(T);return}if(E===`report`){let t=function(t){let{referenceDateISO:i,profile:a,dayLogs:o,runs:c,weekStates:l}=t,f=n(i),p=d(f,6),m=l.get(f),s=0,u=0,_=0,v=0,y=0,b=0,x=0,S=0,C=[],w=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`];for(let t=0;t<7;t+=1){let n=d(f,t),a=e(n).getUTCDay(),c=r(a),h=`${w[a]} ${n.slice(5)}`,l=o[n];if(k(c)&&(v+=1),!k(c))C.push(`- ${h}: Rest`);else if(!l)C.push(`- ${h}: ${n<i?`Missed`:`Pending`}`),n<i&&n>=`2027-01-04`&&(_+=1);else{if(l.status===`missed`)_+=1,C.push(`- ${h}: Missed`);else if(l.status===`completed_minimum`)s+=1,u+=1,C.push(`- ${h}: Completed (10-min minimum)`);else if(l.status===`completed`){s+=1;let e=l.reducedModeUsed?` [Reduced Mode]`:``;C.push(`- ${h}: Completed${e}`)}else C.push(`- ${h}: Rest`);for(let e of l.setLogs)e.exerciseId===`pushup`&&(y+=e.actualReps),e.exerciseId===`squat`&&(b+=e.actualReps),e.exerciseId===`situp`&&(x+=e.actualReps),S+=e.rejectedReps}}let T=c.filter(e=>e.dateISO>=f&&e.dateISO<=p),E=Math.round(T.reduce((e,t)=>e+t.actualKm,0)*100)/100,D=T.reduce((e,t)=>e+t.durationSec,0),O=E>0&&D>0?D/E:0,g=m?.planWeek??0,A=!!(m?.repeatedNextWeek||_>=2),j=[`SAITAMA PROJECT — WEEKLY REPORT`,`Week: ${f} to ${p}${g>0?` (Plan Week ${g}/52)`:` (Pre-Start)`}`,`Adherence: ${s}/${v} sessions completed${u>0?` (${u} min-mode)`:``}, ${_} missed`,`Next Week Rule: ${A?`REPEAT current week (>= 2 misses)`:`Advance to next week`}`,``,`Sessions:`,...C,``,`Running: ${E.toFixed(2)} km across ${T.length} run(s)${D>0?` | ${ee(D)} @ ${h(O)}`:``}`,`Bodyweight Totals: ${y} push-ups | ${b} squats | ${x} sit-ups`,`Form Coach Rejections (uncounted faults): ${S}`,`Current Dumbbell Cap/Step: max ${a.maxDumbbellKg} kg, step ${a.dumbbellIncrementKg} kg`];return{weekStartISO:f,weekEndISO:p,planWeek:g,completedCount:s,minimumCount:u,missedCount:_,plannedTrainingDays:v,repeatedNextWeek:A,totalRunKm:E,totalPushups:y,totalSquats:b,totalSitups:x,rejectedCameraReps:S,text:j.join(`
`)}}({referenceDateISO:w.todayISO,profile:w.profile,dayLogs:w.dayLogs,runs:w.runs,weekStates:w.weekStates});p.innerHTML=`
        <div class="stack">
          ${Q}
          <div class="fm-glass-card stack-sm" style="padding:16px">
            <div class="row-between">
              <div>
                <div class="kicker" style="margin:0">${T?`Ringkasan Mingguan Siap Bagikan`:`Shareable Sunday Summary`}</div>
                <h2 style="margin:2px 0 0">${T?`Minggu`:`Week`} ${t.weekStartISO} — ${t.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${f(`share`,14)} ${T?`Bagikan`:`Share`}</button>
                <button id="btn-copy-report" class="btn btn-sm">${T?`Salin`:`Copy`}</button>
              </div>
            </div>
            <pre class="pre-report">${_(t.text)}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `,W();let i=p.querySelector(`#report-status`);p.querySelector(`#btn-copy-report`)?.addEventListener(`click`,async()=>{try{await navigator.clipboard.writeText(t.text),i&&(i.textContent=T?`Laporan disalin ke clipboard.`:`Report copied to clipboard.`)}catch{i&&(i.textContent=T?`Salin teks di atas secara manual.`:`Select and copy manually.`)}}),p.querySelector(`#btn-share-report`)?.addEventListener(`click`,async()=>{if(navigator.share)try{await navigator.share({title:`Saitama Coach Report (${t.weekStartISO})`,text:t.text}),i&&(i.textContent=T?`Laporan dibagikan.`:`Report shared.`);return}catch{}try{await navigator.clipboard.writeText(t.text),i&&(i.textContent=T?`Teks laporan disalin.`:`Copied to clipboard.`)}catch{i&&(i.textContent=T?`Salin teks di atas secara manual.`:`Copy manually.`)}});return}let $=n(w.todayISO),dt=w.profile.streakFreezesUsedWeekISO===$,en=T?[`S`,`S`,`R`,`K`,`J`,`S`,`M`]:[`M`,`T`,`W`,`T`,`F`,`S`,`S`],tn=Array.from({length:7},(e,t)=>{let n=d($,t),r=Number(n.slice(8,10)),i=w.dayLogs[n],a=i?.status===`completed`||i?.status===`completed_minimum`||w.workoutHistory.some(e=>e.dateISO===n),o=n===w.todayISO;return`
        <div class="goal-day-cell">
          <span class="small muted">${en[t]}</span>
          <div class="goal-day-circle ${a?`is-done`:``} ${o?`is-today`:``}">${r}</div>
        </div>
      `}).join(``),nn=w.workoutHistory.reduce((e,t)=>e+t.cameraValidReps,0),rn=w.profile.coupleWeeklyGoal??8,an=s({totalWorkouts:G,streakDays:V.currentStreakDays,totalCameraValidReps:nn,formAccuracyPct:V.formAccuracyPct,customCount:(w.profile.customPrograms??[]).length,waterHitToday:tt.waterMl>=et.waterMl,proteinHitToday:tt.proteinG>=et.proteinG,coupleCombinedWeek:j?.team.combinedWorkoutsThisWeek??0,coupleGoal:rn}),on=an.filter(e=>e.unlocked).length,sn=T?[`Sen`,`Sel`,`Rab`,`Kam`,`Jum`,`Sab`,`Min`]:[`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`,`Sun`],cn=[78,72,68,74,80,86,82];p.innerHTML=`
      <div class="stack">
        ${Q}

        <!-- Exact Screen 5 Header: Biometrics & Recovery + Connected -->
        <div class="fm-s1-topbar">
          <h1 class="fm-s1-title" style="margin:0">Biometrics &amp; Recovery</h1>
          <span class="fm-conn-pill"><span class="fm-live-dot"></span>Connected</span>
        </div>

        <!-- Exact Screen 5 Segmented Tabs: Readiness | Sleep | HRV -->
        <div class="fm-bio-seg-bar">
          <button class="fm-bio-seg ${D===`readiness`?`is-active`:``}" type="button" data-bio-tab="readiness">Readiness</button>
          <button class="fm-bio-seg ${D===`sleep`?`is-active`:``}" type="button" data-bio-tab="sleep">Sleep</button>
          <button class="fm-bio-seg ${D===`hrv`?`is-active`:``}" type="button" data-bio-tab="hrv">HRV</button>
        </div>

        <!-- 1. 5-Axis Glowing Cyan Spider/Radar Chart with % Under Each Axis (Exact Image 3 Left) -->
        <div class="fm-glass-card fm-radar-wrap" style="padding:10px 6px">
          ${function(e){let t=e.length,n=(e,n)=>{let r=-Math.PI/2+e*2*Math.PI/t;return{x:172+Math.cos(r)*n,y:128+Math.sin(r)*n}};return`
    <svg viewBox="0 0 344 256" class="fm-radar-svg" aria-label="Biometrics 5-axis radar chart">
      <defs>
        <radialGradient id="fmRadarGlow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stop-color="#00E5FF" stop-opacity="0.46" />
          <stop offset="100%" stop-color="#06B6D4" stop-opacity="0.18" />
        </radialGradient>
      </defs>
      ${[.25,.5,.75,1].map(t=>`<polygon points="${e.map((e,r)=>{let i=n(r,68*t);return`${i.x.toFixed(1)},${i.y.toFixed(1)}`}).join(` `)}" class="fm-radar-grid" />`).join(``)}
      ${e.map((e,t)=>{let r=n(t,68);return`<line x1="172" y1="128" x2="${r.x.toFixed(1)}" y2="${r.y.toFixed(1)}" class="fm-radar-spoke" />`}).join(``)}
      <polygon points="${e.map((e,t)=>n(t,Math.max(18,Math.min(100,e.score))/100*68)).map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `)}" fill="url(#fmRadarGlow)" stroke="#00E5FF" stroke-width="2" stroke-linejoin="round" />
      ${e.map((e,t)=>{let r=n(t,73);return`<circle cx="${r.x.toFixed(1)}" cy="${r.y.toFixed(1)}" r="2.6" fill="#39FF14" />`}).join(``)}
      ${e.map((e,t)=>{let r=n(t,92),i=Math.abs(r.x-172)<12?`middle`:r.x>172?`start`:`end`,a=t===0?-12:t===2||t===3?6:-3;return`
        <g>
          <text x="${r.x.toFixed(1)}" y="${(r.y+a).toFixed(1)}" text-anchor="${i}" class="fm-radar-lbl">
            ${_(e.label)}
          </text>
          <text x="${r.x.toFixed(1)}" y="${(r.y+a+15).toFixed(1)}" text-anchor="${i}" class="fm-radar-pct">
            ${e.score}%
          </text>
        </g>
      `}).join(``)}
    </svg>
  `}(ot)}
        </div>

        <!-- 2. Recovery Readiness Score Card (Exact Image 3 Left) -->
        <div class="fm-glass-card fm-s5-readiness">
          <div class="fm-s5-ready-ring">
            <svg viewBox="0 0 80 80" width="76" height="76">
              <defs>
                <linearGradient id="fmReadyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#39FF14" />
                  <stop offset="100%" stop-color="#00E5FF" />
                </linearGradient>
              </defs>
              <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="7" />
              <circle cx="40" cy="40" r="32" fill="none" stroke="url(#fmReadyGrad)" stroke-width="7"
                stroke-linecap="round" transform="rotate(-90 40 40)"
                stroke-dasharray="${lt.toFixed(1)}" stroke-dashoffset="${ut.toFixed(1)}" />
            </svg>
            <div class="fm-s5-ready-center">
              <strong class="tabular">${X.score}%</strong>
              <span>${X.score>=75?`High`:`Steady`}</span>
            </div>
          </div>

          <div class="fm-s5-ready-copy">
            <div class="small muted" style="font-weight:700">Recovery Readiness</div>
            <div style="color:var(--accent);font-weight:800;font-size:15px">${X.score>=75?`High`:_(T?X.labelId:X.labelEn)}</div>
            <div class="small muted">${_(T?X.adviceId:`You're ready for a great workout today!`)}</div>
          </div>

          <div class="fm-s5-ready-spark">${x(`#00E5FF`,`#39FF14`)}</div>
        </div>

        <!-- 3. Sleep Tracking Card with Phase Bars 10 PM - 7 AM (Exact Image 3 Left) -->
        <div class="fm-glass-card fm-s5-sleep">
          <div>
            <div class="small muted" style="font-weight:700">Sleep Tracking</div>
            <div class="fm-s5-sleep-val tabular">
              <span style="color:#00E5FF">${f(`moon`,18)}</span>
              <strong>${st}h ${ct}m</strong>
            </div>
            <div class="small muted">Quality / ${Z>=7?`Good`:`Fair`}</div>
          </div>
          <div style="flex:1;max-width:170px">
    <svg viewBox="0 0 156 68" class="fm-sleep-svg" aria-label="Sleep phase quality chart">
      ${[{x:6,h:14,c:`#38bdf8`},{x:18,h:28,c:`#6366f1`},{x:30,h:36,c:`#818cf8`},{x:42,h:22,c:`#22d3ee`},{x:54,h:42,c:`#6366f1`},{x:66,h:34,c:`#38bdf8`},{x:78,h:18,c:`#818cf8`},{x:90,h:38,c:`#6366f1`},{x:102,h:44,c:`#22d3ee`},{x:114,h:32,c:`#818cf8`},{x:126,h:26,c:`#38bdf8`},{x:138,h:16,c:`#6366f1`}].map(e=>`<rect x="${e.x}" y="${50-e.h}" width="8" height="${e.h}" rx="3" fill="${e.c}" opacity="0.88" />`).join(``)}
      <text x="6" y="64" class="fm-sleep-tick">10 PM</text>
      <text x="58" y="64" text-anchor="middle" class="fm-sleep-tick">2 AM</text>
      <text x="100" y="64" text-anchor="middle" class="fm-sleep-tick">4 AM</text>
      <text x="150" y="64" text-anchor="end" class="fm-sleep-tick">7 AM</text>
    </svg>
  </div>
        </div>

        <!-- 4. Weekly Trend 2-Column Card (Exact Image 3 Left Bottom) -->
        <div class="fm-s5-week-grid">
          <div class="fm-glass-card fm-s5-week-bars">
            <div class="small" style="font-weight:700;margin-bottom:10px">Weekly Trend</div>
            <div class="fm-s5-pills-row">
              ${sn.map((e,t)=>`
                    <div class="fm-s5-pill-col">
                      <div class="fm-s5-pill-track"><div class="fm-s5-pill-fill" style="height:${cn[t]}%"></div></div>
                      <span>${e}</span>
                    </div>
                  `).join(``)}
            </div>
          </div>
          <div class="fm-glass-card fm-s5-week-avg">
            <div class="row-between small" style="font-weight:700;margin-bottom:6px">
              <span>7 Days</span><span>›</span>
            </div>
            <div class="fm-s5-avg-line"><span>Avg. Sleep</span><strong class="tabular">7h 32m</strong></div>
            <div class="fm-s5-avg-line"><span>Avg. HRV</span><strong class="tabular">${it}ms</strong></div>
            <div class="fm-s5-avg-line"><span>Avg. Recovery</span><strong class="tabular">${ue}%</strong></div>
          </div>
        </div>

        <!-- 5. Image 4 Panel 2: 3D Muscle Activation & Fatigue Heatmap -->
        ${function(e){let t=i()===`id`,n=l(e.workoutHistory),r=n.filter(e=>e.status===`fresh`).length,a=[`quads`,`glutes`,`hamstrings`,`core`].map(e=>{let r=n.find(t=>t.id===e),i=r?t?r.labelId:r.labelEn:e,a=r?r.recoveryPct<100?100-r.recoveryPct+35:86:78,o=Math.min(96,Math.max(58,a));return`
        <div class="row-between small tabular">
          <span style="font-weight:700">${_(i)}</span>
          <strong style="color:var(--accent)">${o}%</strong>
        </div>
      `}).join(``),o=n.map(e=>`
        <div class="recovery-tile ${e.status===`fresh`?`is-fresh`:e.status===`recovering`?`is-recovering`:`is-fatigued`}">
          <div class="row-between">
            <span class="recovery-name">${_(t?e.labelId:e.labelEn)}</span>
            <span class="tabular recovery-pct">${e.recoveryPct}%</span>
          </div>
          <div class="recovery-bar-track"><div class="recovery-bar-fill" style="width:${e.recoveryPct}%"></div></div>
        </div>
      `).join(``);return`
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">3D MUSCLE ACTIVATION & FATIGUE</div>
          <h2 style="margin:2px 0 0">${r}/12 ${t?`Otot Siap Latihan`:`Muscles Ready`}</h2>
        </div>
        <span class="fm-chip-cyan">48–72h</span>
      </div>

      <!-- Exact Image 4 Panel 2: 3D Dual Front/Back Anatomy + Activation Level Legend + Targeted Muscles -->
      <div class="fm-anatomy-grid">
        <div class="fm-anatomy-stage">
          <img
            src="./images/anatomy-3d-heatmap.jpg"
            alt="${t?`Peta Anatomi Aktivasi Otot 3D`:`3D Anatomical Muscle Activation Heatmap`}"
            class="fm-anatomy-img"
            loading="lazy"
          />
        </div>
        <div class="fm-anatomy-side stack-sm">
          <div>
            <div class="small muted" style="font-weight:700;margin-bottom:5px">Activation Level</div>
            <div class="fm-act-legend">
              <span><i class="fm-act-dot is-red"></i>High</span>
              <span><i class="fm-act-dot is-amber"></i>Medium</span>
              <span><i class="fm-act-dot is-lime"></i>Low</span>
              <span><i class="fm-act-dot is-cyan"></i>Rest</span>
            </div>
          </div>
          <div>
            <div class="small muted" style="font-weight:700;margin-bottom:5px">Targeted Muscles</div>
            <div class="stack-sm" style="gap:4px">${a}</div>
          </div>
        </div>
      </div>

      <!-- Fatigue Level Thermal Scale Bar (Exact Image 4 Panel 2 Bottom) -->
      <div class="fm-thermal-wrap">
        <div class="row-between small muted" style="margin-bottom:4px">
          <span style="font-weight:700">Fatigue Level</span>
          <span>Low &rarr; High</span>
        </div>
        <div class="fm-thermal-bar"></div>
      </div>

      <div class="recovery-grid">${o}</div>
    </div>
  `}(w)}

        <!-- 6. Couple Challenge & Partner Nudge -->
        ${function(e,t,n,r,i,a,o){if(!n)return``;if(!t)return`
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${i?`Latihan Bersama — Progres Tim`:`Together — Overall Progress`}</div>
            <h2 style="margin:2px 0 0">${i?`Saling Semangati`:`Push Each Other`}</h2>
          </div>
          <button id="btn-together-signin" class="btn btn-primary btn-sm">${i?`Masuk`:`Sign In`}</button>
        </div>
        <p class="small muted" style="margin:0">${i?`Masuk dengan akun masing-masing agar progres mingguan, streak, dan target kalian tampil berdampingan.`:`Sign in with your own account so both of you see each other's weekly sessions, streaks, and Saitama goal progress side by side.`}</p>
      </div>
    `;if(r&&!e)return`
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="kicker" style="margin:0">${i?`Latihan Bersama`:`Together — Overall Progress`}</div>
        <p class="small muted" style="margin:0">${i?`Memuat progres pasangan...`:`Loading partner progress...`}</p>
      </div>
    `;if(!e)return``;let d=Math.min(100,Math.round(e.team.combinedWorkoutsThisWeek/Math.max(2,a)*100)),c=e.members.find(e=>!e.isCurrentUser)??null,h=(e.nudges??[]).slice(0,3),k=e.members.map((e,t)=>{let n=Math.min(100,Math.round(e.workoutsThisWeek/Math.max(1,e.weeklyGoalDays)*100));return`
        <div class="together-member-card ${e.isCurrentUser?`is-me`:``}">
          <div class="row-between">
            <div class="row" style="gap:8px">
              <span class="member-rank-pill tabular">#${t+1}</span>
              <div>
                <div style="font-weight:800;font-size:15px">
                  ${_(e.displayName)} ${e.isCurrentUser?`<span class="small accent-text">(${i?`Kamu`:`You`})</span>`:``}
                </div>
                <div class="small muted">@${_(e.username)}${e.lastActiveDateISO?` &bull; ${i?`Aktif`:`Last active`} ${_(e.lastActiveDateISO)}`:` &bull; ${i?`Siap mulai`:`Ready to start`}`}</div>
              </div>
            </div>
            <div style="text-align:right">
              <div class="tabular" style="font-weight:800;font-size:16px">${e.workoutsThisWeek}/${e.weeklyGoalDays}</div>
              <div class="small muted">${i?`minggu ini`:`this week`}</div>
            </div>
          </div>

          <div class="progress-track" style="margin:8px 0">
            <div class="progress-fill" style="width:${n}%"></div>
          </div>

          <div class="together-stats-row tabular small">
            <span>${i?`Latihan`:`Workouts`}: <strong>${e.totalWorkouts}</strong></span>
            <span>Streak: <strong>${e.currentStreakDays}${i?`h`:`d`}</strong></span>
            <span>${i?`Lari`:`Runs`}: <strong>${e.totalRunKm} km</strong></span>
            <span>Kcal: <strong>${e.totalKcal}</strong></span>
            <span>Target: <strong>${e.goalReadinessPct}%</strong></span>
          </div>
        </div>
      `}).join(``);return`
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${i?`Latihan Bersama — Tantangan Pasangan`:`Together — Couple Challenge`}</div>
          <h2 style="margin:2px 0 0">${i?`Progres Tim`:`Team Progress`} (${e.team.memberCount})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${i?`Muat Ulang`:`Refresh`}</button>
      </div>

      <div class="panel-alt stack-sm">
        <div class="row-between small">
          <strong class="row" style="gap:6px">${f(`users`,14)} ${i?`Target Mingguan Berdua`:`Shared Weekly Goal`}</strong>
          <span class="tabular"><strong>${e.team.combinedWorkoutsThisWeek} / ${a}</strong> ${i?`sesi`:`sessions`} (${d}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${d}%;background:linear-gradient(90deg,#39FF14,#00E5FF)"></div></div>
      </div>

      <div class="stack-sm">${k}</div>

      ${c?`<div class="panel-alt stack-sm">
              <div class="small row" style="font-weight:700;gap:6px">${f(`send`,13)} ${i?`Kirim Semangat ke ${_(c.displayName)}`:`Send Nudge to ${_(c.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${_(c.id)}" data-nudge-tag="FIRE" data-nudge-msg="${i?`Ayo latihan hari ini, semangat!`:`Let's crush today's workout!`}">${f(`flame`,13)} ${i?`Ayo Latihan`:`Let's Go`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${_(c.id)}" data-nudge-tag="PRO" data-nudge-msg="${i?`Keren banget progresmu minggu ini!`:`Proud of your progress this week!`}">${f(`trophy`,13)} ${i?`Keren Banget`:`Great Job`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${_(c.id)}" data-nudge-tag="H2O" data-nudge-msg="${i?`Jangan lupa minum air & cukup protein ya!`:`Remember hydration & protein today!`}">${f(`droplet`,13)} ${i?`Minum & Protein`:`Hydrate`}</button>
              </div>
              ${o?`<div class="small accent-text">${_(o)}</div>`:``}
            </div>`:``}

      ${h.length>0?`<div class="stack-sm">
              ${h.map(e=>`<div class="nudge-pill small"><span>${f(`send`,12)} <strong>${_(e.fromDisplayName)}:</strong> ${_(e.message)}</span></div>`).join(``)}
            </div>`:``}
    </div>
  `}(j,ie.signedIn,ie.available,te,T,rn,ne)}

        <!-- 7. History & Streak Freeze -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${T?`Riwayat & Streak`:`History & Streak`}</h2>
            <div class="row" style="gap:6px">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${dt?`disabled`:``}>
                ${f(`snowflake`,13)} <span>${dt?T?`Freeze Terpakai`:`Freeze Used`:`Streak Freeze`}</span>
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${A?T?`Tutup`:`Hide`:T?`Semua`:`All`}</button>
            </div>
          </div>
          <div class="goal-strip">${tn}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${T?`Latihan`:`Workouts`}: <strong class="tabular">${G}</strong></span>
            <span>Kcal: <strong class="tabular">${K}</strong></span>
            <span>${T?`Menit`:`Mins`}: <strong class="tabular">${ae}</strong></span>
            <span>AI Form: <strong class="tabular">${V.formAccuracyPct===null?`--`:`${V.formAccuracyPct}%`}</strong></span>
          </div>
          ${A?`<div class="stack-sm" style="margin-top:6px">
                  ${w.workoutHistory.length>0?w.workoutHistory.slice(0,15).map(e=>`<div class="panel-alt row-between small">
                                <div><strong>${_(e.title)}</strong><div class="muted tabular">${_(e.dateISO)} &bull; ${Math.round(e.durationSec/60)} ${T?`mnt`:`min`} &bull; ${e.kcal} kcal</div></div>
                                <span class="tabular muted">${e.cameraValidReps} ${T?`benar`:`clean`} / ${e.cameraRejectedReps} ${T?`salah`:`fault`}</span>
                              </div>`).join(``):`<p class="small muted" style="margin:0">${T?`Belum ada latihan selesai tercatat.`:`No completed workouts logged yet.`}</p>`}
                </div>`:``}
        </div>

        <!-- 8. Healthy Achievement Badges -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${T?`Lencana Pencapaian Sehat`:`Healthy Achievement Badges`}</div>
              <h2 style="margin:2px 0 0">${on}/${an.length} ${T?`Terbuka`:`Unlocked`}</h2>
            </div>
          </div>
          <div class="badge-grid">
            ${an.map(e=>`
                  <div class="badge-tile ${e.unlocked?`is-unlocked`:`is-locked`}">
                    <div class="badge-icon">${f(e.icon||`trophy`,20)}</div>
                    <div class="badge-title">${_(T?e.titleId:e.titleEn)}</div>
                    <div class="badge-desc">${_(T?e.descId:e.descEn)}</div>
                  </div>
                `).join(``)}
          </div>
        </div>

        <!-- 9. PRs, Spinlock Calculator, Weight, BMI, Saitama 2027 Goal & Charts -->
        ${function(e){let t=i()===`id`,n=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`].map(t=>{let n=e.profile.workingWeightsKg[t]??0,r=u(n,10);return`
        <tr>
          <td>${_(a[t].name)}</td>
          <td class="tabular nowrap"><strong>${n} kg</strong></td>
          <td class="tabular nowrap accent-text"><strong>${r} kg</strong></td>
        </tr>
      `}).join(``);return`
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${t?`Rekor Pribadi & Estimasi 1RM (Epley)`:`Personal Records & Est. 1RM (Epley)`}</div>
          <h2 style="margin:2px 0 0">${t?`Kekuatan Dumbbell`:`Dumbbell Strength PRs`}</h2>
        </div>
        <span class="fm-chip-cyan">${f(`dumbbell`,12)} per DB</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${t?`Gerakan`:`Exercise`}</th>
              <th>${t?`Beban Kerja`:`Working`}</th>
              <th>Est. 1RM</th>
            </tr>
          </thead>
          <tbody>${n}</tbody>
        </table>
      </div>
    </div>
  `}(w)}
        <div id="spinlock-calc-host"></div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${T?`Berat Badan`:`Weight`}</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">${T?`Catat`:`Log`}</button>
          </div>
          ${O?`<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${q}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">${T?`Simpan kg`:`Save kg`}</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">${T?`Batal`:`Cancel`}</button>
                </div>`:``}
          <div class="row-between">
            <div>
              <div class="small muted">${T?`Saat Ini`:`Current`}</div>
              <div class="kpi-value tabular">${q.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>${T?`Tertinggi`:`Heaviest`}: <strong>${oe.toFixed(1)} kg</strong></div>
              <div>${T?`Terendah`:`Lightest`}: <strong>${se.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${function(e,t){let n=e.length>0?e.slice(-10):[{dateISO:i()===`id`?`Hari Ini`:`Today`,weightKg:t,updatedAtISO:``}],r=n.map(e=>e.weightKg),a=Math.floor(Math.min(...r)-1),o=Math.ceil(Math.max(...r)+1),d=Math.max(1,o-a),c=n.map((e,t)=>({x:n.length===1?240:34+t/(n.length-1)*412,y:108-(e.weightKg-a)/d*92,label:e.dateISO.length>=10?e.dateISO.slice(5):e.dateISO,kg:e.weightKg})),h=c.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `),k=c.map(e=>`
      <circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${e.x.toFixed(1)}" y="${(e.y-7).toFixed(1)}" text-anchor="middle" class="chart-val">${e.kg.toFixed(1)}</text>
      <text x="${e.x.toFixed(1)}" y="125" text-anchor="middle" class="chart-lbl">${_(e.label)}</text>
    `).join(``);return`
    <svg viewBox="0 0 460 130" class="trend-svg" aria-label="Weight history chart">
      <line x1="34" y1="108" x2="446" y2="108" class="chart-axis" />
      <text x="29" y="21" text-anchor="end" class="chart-lbl">${o}</text>
      <text x="29" y="108" text-anchor="end" class="chart-lbl">${a}</text>
      ${n.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${h}" />`:``}
      ${k}
    </svg>
  `}(w.weightLogs,q)}
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">${T?`Ubah`:`Edit`}</button>
          </div>
          ${g?`<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">${T?`Tinggi (cm)`:`Height (cm)`}</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${w.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">${T?`Berat (kg)`:`Weight (kg)`}</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${q}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">${T?`Simpan`:`Save`}</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">${T?`Batal`:`Cancel`}</button>
                  </div>
                </div>`:``}
          <div class="row-between">
            <div class="kpi-value tabular">${J.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${_(J.label)}</div>
          </div>
          <div class="bmi-scale-wrap">
            <div class="bmi-marker" style="left:${ce.toFixed(1)}%"></div>
            <div class="bmi-bar">
              <span class="bmi-seg seg-under" style="flex:3.5"></span>
              <span class="bmi-seg seg-normal" style="flex:6.5"></span>
              <span class="bmi-seg seg-over" style="flex:5"></span>
              <span class="bmi-seg seg-obese" style="flex:10"></span>
            </div>
            <div class="bmi-ticks tabular">
              <span>15</span><span>18.5</span><span>25</span><span>30</span><span>40</span>
            </div>
          </div>
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${T?`Target Saitama Des 2027`:`December 2027 Saitama Goal`} (${V.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${S(T?`Push-up`:`Push-ups`,V.bestPushupsSession,100,`reps`)}
            ${S(T?`Squat`:`Squats`,V.bestSquatsSession,100,`reps`)}
            ${S(T?`Sit-up`:`Sit-ups`,V.bestSitupsSession,100,`reps`)}
            ${S(T?`Lari 10 km`:`10 km Run`,V.longestRunKm,10,`km`)}
          </div>
          <hr class="divider" />
          <h3>${T?`Saran Pelatih AI`:`Actionable Insights`}</h3>
          <ul class="clean-list">
            ${V.coachingInsights.map(e=>`<li>${_(e)}</li>`).join(``)}
          </ul>
        </div>

        <div class="grid-2">
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${T?`Sesi Mingguan`:`Weekly Sessions`}</h3>
            ${C(V.weeklySeries,`adherence`)}
          </div>
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${T?`Jarak Lari (km)`:`Weekly Run (km)`}</h3>
            ${C(V.weeklySeries,`running`)}
          </div>
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${T?`Progres Beban Dumbbell`:`Dumbbell Strength Progression`}</h2>
            <span class="small muted">${T?`Maks`:`Cap`} ${w.profile.maxDumbbellKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>${T?`Gerakan`:`Lift`}</th><th>${T?`Beban`:`Weight`}</th><th>${T?`Target`:`Next`}</th><th>${T?`Maks`:`Cap`}</th></tr>
              </thead>
              <tbody>
                ${V.strengthRows.map(e=>`
                    <tr>
                      <td>${_(e.name)}</td>
                      <td class="tabular nowrap"><strong>${e.currentKg} kg</strong></td>
                      <td class="tabular nowrap muted">${e.atCap?`Tempo/Pause`:`${e.nextKg} kg`}</td>
                      <td class="tabular nowrap">${e.pctOfCap}%</td>
                    </tr>`).join(``)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;let ln=p.querySelector(`#spinlock-calc-host`);ln&&b(ln,w.profile.workingWeightsKg.floor_press||10),W();for(let e of p.querySelectorAll(`[data-bio-tab]`))e.addEventListener(`click`,()=>{D=e.dataset.bioTab,U()});for(let e of p.querySelectorAll(`[data-nudge-to]`))e.addEventListener(`click`,async()=>{let t=e.dataset.nudgeTo??``,n=e.dataset.nudgeMsg??``,r=e.dataset.nudgeTag??`GO`;if(!t||!n)return;let i=await w.syncClient.sendPartnerNudge(t,n,r);ne=i.ok?T?`Semangat terkirim ke pasangan!`:`Nudge sent to partner!`:i.error??(T?`Gagal mengirim.`:`Failed to send.`),await H(),U()});p.querySelector(`#btn-streak-freeze`)?.addEventListener(`click`,async()=>{if(dt)return;let e={...w.profile,streakFreezesUsedWeekISO:$};await w.store.saveProfile(e),await w.store.saveDayLog({dateISO:w.todayISO,planWeek:w.prescribedToday.planWeek,dayType:w.prescribedToday.dayType,status:`completed_minimum`,reducedModeUsed:!0,minimumModeUsed:!0,setLogs:w.dayLogs[w.todayISO]?.setLogs??[],progressionMessages:[],notes:`Streak Freeze (Recovery Day)`,updatedAtISO:new Date().toISOString()}),await w.refreshState(!0),U()}),p.querySelector(`#btn-toggle-history`)?.addEventListener(`click`,()=>{A=!A,U()}),p.querySelector(`#btn-toggle-weight`)?.addEventListener(`click`,()=>{O=!O,U()}),p.querySelector(`#btn-cancel-weight`)?.addEventListener(`click`,()=>{O=!1,U()}),p.querySelector(`#btn-save-weight`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#input-log-weight`)?.value??0);if(e>=30&&e<=250){let t=Math.round(e*10)/10;await w.store.saveWeight({dateISO:w.todayISO,weightKg:t,updatedAtISO:new Date().toISOString()}),await w.store.saveProfile({...w.profile,weightKg:t}),await w.refreshState(!0),O=!1,U()}}),p.querySelector(`#btn-toggle-bmi`)?.addEventListener(`click`,()=>{g=!g,U()}),p.querySelector(`#btn-cancel-bmi`)?.addEventListener(`click`,()=>{g=!1,U()}),p.querySelector(`#btn-save-bmi`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#bmi-height`)?.value??w.profile.heightCm),t=Number(p.querySelector(`#bmi-weight`)?.value??q);if(e>=100&&e<=230&&t>=30&&t<=250){let n=Math.round(t*10)/10;await w.store.saveWeight({dateISO:w.todayISO,weightKg:n,updatedAtISO:new Date().toISOString()}),await w.store.saveProfile({...w.profile,heightCm:Math.round(e),weightKg:n}),await w.refreshState(!0),g=!1,U()}})};function W(){p.querySelector(`#tab-dashboard`)?.addEventListener(`click`,()=>{B(),R=!1,E=`dashboard`,U()}),p.querySelector(`#tab-companion`)?.addEventListener(`click`,()=>{E=`companion`,U()}),p.querySelector(`#tab-report`)?.addEventListener(`click`,()=>{B(),R=!1,E=`report`,U()}),p.querySelector(`#btn-together-signin`)?.addEventListener(`click`,()=>w.navigate(`settings`)),p.querySelector(`#btn-refresh-together`)?.addEventListener(`click`,()=>{H()})}U(),H()}export{w as renderInsightsView};
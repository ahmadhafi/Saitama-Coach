import{A as e,C as t,D as n,E as r,I as i,M as a,T as o,c,h,k,l,m,n as f,o as p,p as d,s,u,v as _}from"./index-aIMqDDXZ.js";import{n as v,o as y}from"./nutrition-CAHW0Vk8.js";function b(e,t=10){let n=t,r=2,a=()=>{let t=i()===`id`,o=p(n,r),c=o.platesPerSideKg.length>0?o.platesPerSideKg.map(e=>`<span class="plate-pill tabular">${e} kg</span>`).join(``):`<span class="small muted">${t?`Batang kosong saja`:`Empty bar only`}</span>`;e.innerHTML=`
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
          <div class="row" style="flex-wrap:wrap;gap:6px">${c}</div>
          ${o.diffKg>.05?`<div class="small muted">${t?`Terdekat: ${o.actualKg} kg (selisih ${o.diffKg} kg)`:`Closest match: ${o.actualKg} kg (diff ${o.diffKg} kg)`}</div>`:``}
        </div>
      </div>
    `,e.querySelector(`#calc-target-kg`)?.addEventListener(`change`,e=>{n=Math.max(2,Math.min(50,Number(e.currentTarget.value||10))),a()}),e.querySelector(`#calc-bar-kg`)?.addEventListener(`change`,e=>{r=Number(e.currentTarget.value||2),a()})};a()}function x(e,t,n,r){let i=Math.min(100,Math.round(t/n*100));return`
    <div class="progress-item">
      <div class="row-between small">
        <strong>${_(e)}</strong>
        <span class="tabular muted">${t} / ${n} ${_(r)} (${i}%)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${i}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${i}%"></div>
      </div>
    </div>
  `}function S(e,t){let n=442/Math.max(1,e.length),r=Math.max(14,n*.56),i=t===`adherence`?5:Math.max(5,Math.ceil(Math.max(...e.map(e=>e.runKm),0)/5)*5);return`
    <svg viewBox="0 0 480 136" class="trend-svg">
      <line x1="28" y1="114" x2="472" y2="114" class="chart-axis" />
      <text x="24" y="18" text-anchor="end" class="chart-lbl">${i}</text>
      <text x="24" y="114" text-anchor="end" class="chart-lbl">0</text>
      ${e.map((e,a)=>{let o=t===`adherence`?e.completedSessions:e.runKm,c=Math.max(o>0?4:0,o/i*102),h=28+a*n+(n-r)*.5,k=114-c,l=t===`adherence`?String(o):o>0?o.toFixed(1):`0`;return`
        <g>
          <rect x="${h.toFixed(1)}" y="${k.toFixed(1)}" width="${r.toFixed(1)}" height="${c.toFixed(1)}" rx="5" class="chart-bar" />
          <text x="${(h+r/2).toFixed(1)}" y="${(k-4).toFixed(1)}" text-anchor="middle" class="chart-val">${l}</text>
          <text x="${(h+r/2).toFixed(1)}" y="131" text-anchor="middle" class="chart-lbl">${_(e.label)}</text>
        </g>
      `}).join(``)}
    </svg>
  `}function C(p,C,w=`dashboard`){let T=w,E=!1,D=!1,O=!1,g=null,A=!1,j=``,M=72,N=!1,P=``,F=``,I=`rest`,ee=(e,t)=>{let n=Math.max(165,220-(C.profile.ageYears??25)),r=Math.round(e/n*100);return r>=85?{zone:`Z4–Z5`,label:t?`Puncak Anaerobik`:`Peak Power`,color:`#ef4444`}:r>=70?{zone:`Z3`,label:t?`Aerobik / Bakar Lemak`:`Aerobic Zone`,color:`#a3e635`}:r>=55?{zone:`Z2`,label:t?`Ketahanan Ringan`:`Fat Burn Light`,color:`#22d3ee`}:{zone:`Z1`,label:t?`Pemulihan / Istirahat`:`Recovery / Rest`,color:`#38bdf8`}},L=async()=>{let e=C.syncClient.getStatus();if(!e.available||!e.signedIn)return;A=!0;let t=await C.syncClient.fetchLeaderboard(C.todayISO);A=!1,t&&(g=t,R())},R=()=>{let w=i()===`id`,z=d({profile:C.profile,dayLogs:C.dayLogs,runs:C.runs,todayISO:C.todayISO}),B=C.syncClient.getStatus(),V=Math.max(z.totalCompleted,C.workoutHistory.length),ne=C.workoutHistory.reduce((e,t)=>e+t.kcal,0)+Math.round(z.totalRunKm*60),re=Math.round(C.workoutHistory.reduce((e,t)=>e+t.durationSec,0)/60)+Math.round(C.runs.reduce((e,t)=>e+t.durationSec,0)/60),H=C.weightLogs.length>0?C.weightLogs[C.weightLogs.length-1].weightKg:C.profile.weightKg??68,ie=C.weightLogs.length>0?Math.max(...C.weightLogs.map(e=>e.weightKg)):H,ae=C.weightLogs.length>0?Math.min(...C.weightLogs.map(e=>e.weightKg)):H,U=t(H,C.profile.heightCm),oe=Math.max(2,Math.min(98,(U.bmi-15)/25*100)),W=C.wellnessLogs[C.todayISO]??null,G=c(W,C.profile),se=l(C.workoutHistory),ce=Math.round(se.reduce((e,t)=>e+t.recoveryPct,0)/Math.max(1,se.length)),K=W?.sleepHours??7.5,le=Math.max(25,Math.min(100,Math.round(K/8*100))),q=v(C.profile,H,V>0),J=y(W),ue=Math.min(100,Math.round(J.waterMl/Math.max(1,q.waterMl)*100)),de=Math.round(G.score*.65+Math.max(45,ue)*.35),et=Math.max(20,100-((W?.soreness??2)-1)*18),tt=[{label:w?`Tidur`:`Sleep`,score:le},{label:w?`Pemulihan`:`Recovery`,score:ce},{label:w?`Energi`:`Energy`,score:de},{label:w?`Kesiapan`:`Readiness`,score:G.score},{label:w?`Stres`:`Stress`,score:et}],nt=Math.floor(K),rt=Math.round((K-nt)*60),it=Math.min(100,Math.round(K/8*100)),Y=n(C.todayISO),X=C.profile.streakFreezesUsedWeekISO===Y,at=w?[`S`,`S`,`R`,`K`,`J`,`S`,`M`]:[`M`,`T`,`W`,`T`,`F`,`S`,`S`],ot=Array.from({length:7},(e,t)=>{let n=o(Y,t),r=Number(n.slice(8,10)),i=C.dayLogs[n],a=i?.status===`completed`||i?.status===`completed_minimum`||C.workoutHistory.some(e=>e.dateISO===n),c=n===C.todayISO;return`
        <div class="goal-day-cell">
          <span class="small muted">${at[t]}</span>
          <div class="goal-day-circle ${a?`is-done`:``} ${c?`is-today`:``}">${r}</div>
        </div>
      `}).join(``),Z=C.workoutHistory.reduce((e,t)=>e+t.cameraValidReps,0),st=C.profile.coupleWeeklyGoal??8,Q=s({totalWorkouts:V,streakDays:z.currentStreakDays,totalCameraValidReps:Z,formAccuracyPct:z.formAccuracyPct,customCount:(C.profile.customPrograms??[]).length,waterHitToday:J.waterMl>=q.waterMl,proteinHitToday:J.proteinG>=q.proteinG,coupleCombinedWeek:g?.team.combinedWorkoutsThisWeek??0,coupleGoal:st}),ct=Q.filter(e=>e.unlocked).length,$=ee(M,w),lt=Math.min(100,Math.max(20,Math.round(M/190*100))),ut=2*Math.PI*34,dt=ut*(1-lt/100),en=V>0?Math.min(34,Math.max(14,18+Z%12)):20,tn=`
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${w?`Biometrik & Analitik Progres`:`Biometrics & Progress Analytics`}</div>
            <h1 style="margin:2px 0 0;font-size:21px">${w?`Progres & Biometrik`:`Progress & Biometrics`}</h1>
          </div>
          <div class="row" style="gap:6px">
            <button id="tab-dashboard" class="btn btn-sm btn-pill ${T===`dashboard`?`btn-active`:``}">${w?`Biometrik`:`Biometrics`}</button>
            <button id="tab-report" class="btn btn-sm btn-pill ${T===`report`?`btn-active`:``}">${w?`Laporan`:`Report`}</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>${w?`Akun`:`Account`}: <strong>${B.available?B.signedIn&&B.user?`${_(B.user.displayName)} (@${_(B.user.username)})`:w?`Belum masuk`:`Not signed in`:w?`Lokal Perangkat`:`Local Device`}</strong></span>
          ${B.available&&B.signedIn?`<button id="btn-sync-now" class="btn btn-sm btn-pill">${w?`Sinkron`:`Sync`}</button>`:`<button id="btn-open-sync-settings" class="btn btn-sm btn-pill">${w?`Akun`:`Account`}</button>`}
        </div>
      </div>
    `;if(T===`report`){let t=function(t){let{referenceDateISO:i,profile:a,dayLogs:c,runs:l,weekStates:f}=t,p=n(i),d=o(p,6),s=f.get(p),u=0,_=0,v=0,y=0,b=0,x=0,S=0,C=0,w=[],T=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`];for(let t=0;t<7;t+=1){let n=o(p,t),a=e(n).getUTCDay(),h=r(a),l=`${T[a]} ${n.slice(5)}`,m=c[n];if(k(h)&&(y+=1),!k(h))w.push(`- ${l}: Rest`);else if(!m)w.push(`- ${l}: ${n<i?`Missed`:`Pending`}`),n<i&&n>=`2027-01-04`&&(v+=1);else{if(m.status===`missed`)v+=1,w.push(`- ${l}: Missed`);else if(m.status===`completed_minimum`)u+=1,_+=1,w.push(`- ${l}: Completed (10-min minimum)`);else if(m.status===`completed`){u+=1;let e=m.reducedModeUsed?` [Reduced Mode]`:``;w.push(`- ${l}: Completed${e}`)}else w.push(`- ${l}: Rest`);for(let e of m.setLogs)e.exerciseId===`pushup`&&(b+=e.actualReps),e.exerciseId===`squat`&&(x+=e.actualReps),e.exerciseId===`situp`&&(S+=e.actualReps),C+=e.rejectedReps}}let E=l.filter(e=>e.dateISO>=p&&e.dateISO<=d),D=Math.round(E.reduce((e,t)=>e+t.actualKm,0)*100)/100,O=E.reduce((e,t)=>e+t.durationSec,0),g=D>0&&O>0?O/D:0,A=s?.planWeek??0,j=!!(s?.repeatedNextWeek||v>=2),M=[`SAITAMA PROJECT — WEEKLY REPORT`,`Week: ${p} to ${d}${A>0?` (Plan Week ${A}/52)`:` (Pre-Start)`}`,`Adherence: ${u}/${y} sessions completed${_>0?` (${_} min-mode)`:``}, ${v} missed`,`Next Week Rule: ${j?`REPEAT current week (>= 2 misses)`:`Advance to next week`}`,``,`Sessions:`,...w,``,`Running: ${D.toFixed(2)} km across ${E.length} run(s)${O>0?` | ${m(O)} @ ${h(g)}`:``}`,`Bodyweight Totals: ${b} push-ups | ${x} squats | ${S} sit-ups`,`Form Coach Rejections (uncounted faults): ${C}`,`Current Dumbbell Cap/Step: max ${a.maxDumbbellKg} kg, step ${a.dumbbellIncrementKg} kg`];return{weekStartISO:p,weekEndISO:d,planWeek:A,completedCount:u,minimumCount:_,missedCount:v,plannedTrainingDays:y,repeatedNextWeek:j,totalRunKm:D,totalPushups:b,totalSquats:x,totalSitups:S,rejectedCameraReps:C,text:M.join(`
`)}}({referenceDateISO:C.todayISO,profile:C.profile,dayLogs:C.dayLogs,runs:C.runs,weekStates:C.weekStates});p.innerHTML=`
        <div class="stack">
          ${tn}
          <div class="fm-glass-card stack-sm" style="padding:16px">
            <div class="row-between">
              <div>
                <div class="kicker" style="margin:0">${w?`Ringkasan Mingguan Siap Bagikan`:`Shareable Sunday Summary`}</div>
                <h2 style="margin:2px 0 0">${w?`Minggu`:`Week`} ${t.weekStartISO} — ${t.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${f(`share`,14)} ${w?`Bagikan`:`Share`}</button>
                <button id="btn-copy-report" class="btn btn-sm">${w?`Salin`:`Copy`}</button>
              </div>
            </div>
            <pre class="pre-report">${_(t.text)}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `,te();let i=p.querySelector(`#report-status`);p.querySelector(`#btn-copy-report`)?.addEventListener(`click`,async()=>{try{await navigator.clipboard.writeText(t.text),i&&(i.textContent=w?`Laporan disalin ke clipboard.`:`Report copied to clipboard.`)}catch{i&&(i.textContent=w?`Salin teks di atas secara manual.`:`Select and copy the text above manually.`)}}),p.querySelector(`#btn-share-report`)?.addEventListener(`click`,async()=>{if(navigator.share)try{await navigator.share({title:`Saitama Coach Report (${t.weekStartISO})`,text:t.text}),i&&(i.textContent=w?`Laporan dibagikan.`:`Report shared.`);return}catch{}try{await navigator.clipboard.writeText(t.text),i&&(i.textContent=w?`Teks laporan disalin.`:`Copied report text to clipboard.`)}catch{i&&(i.textContent=w?`Salin teks di atas untuk dibagikan.`:`Select and copy the text above to share.`)}});return}p.innerHTML=`
      <div class="stack">
        ${tn}

        <!-- SCREEN 5: Biometrics & Recovery Matrix (5-Axis Cyan Pentagon Radar + Sleep Bar) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${w?`Matriks Biometrik & Pemulihan`:`Biometrics & Recovery Matrix`}</div>
              <h2 style="margin:2px 0 0">${w?`Kesiapan Tubuh`:`Recovery Readiness`} <span style="color:var(--accent)">${G.score}%</span></h2>
            </div>
            <button id="btn-edit-biometrics" class="btn btn-sm btn-pill" type="button">Check-in</button>
          </div>

          <div class="fm-radar-wrap">
            ${function(e){let t=e.length,n=(e,n)=>{let r=-Math.PI/2+e*2*Math.PI/t;return{x:163+Math.cos(r)*n,y:118+Math.sin(r)*n}},r=[.25,.5,.75,1].map(t=>`<polygon points="${e.map((e,r)=>{let i=n(r,68*t);return`${i.x.toFixed(1)},${i.y.toFixed(1)}`}).join(` `)}" class="fm-radar-grid" />`).join(``),i=e.map((e,t)=>{let r=n(t,68);return`<line x1="163" y1="118" x2="${r.x.toFixed(1)}" y2="${r.y.toFixed(1)}" class="fm-radar-spoke" />`}).join(``),a=e.map((e,t)=>n(t,Math.max(12,Math.min(100,e.score))/100*68));return`
    <svg viewBox="0 0 326 236" class="fm-radar-svg" aria-label="Biometrics 5-axis radar chart">
      <defs>
        <linearGradient id="fm-radar-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#22d3ee" stop-opacity="0.42" />
          <stop offset="100%" stop-color="#a3e635" stop-opacity="0.28" />
        </linearGradient>
      </defs>
      ${r}
      ${i}
      <polygon points="${a.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `)}" fill="url(#fm-radar-fill)" stroke="#22d3ee" stroke-width="2.2" stroke-linejoin="round" />
      ${a.map(e=>`<circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" fill="#a3e635" stroke="#080c12" stroke-width="1.5" />`).join(``)}
      ${e.map((e,t)=>{let r=n(t,86),i=Math.abs(r.x-163)<10?`middle`:r.x>163?`start`:`end`;return`
        <text x="${r.x.toFixed(1)}" y="${(r.y+3).toFixed(1)}" text-anchor="${i}" class="fm-radar-lbl">
          ${_(e.label)}
        </text>
      `}).join(``)}
    </svg>
  `}(tt)}
          </div>

          <div class="fm-bio-sleep-card">
            <div class="row-between small">
              <span class="row" style="gap:6px;font-weight:700">${f(`moon`,14)} ${w?`Pelacakan Tidur`:`Sleep Tracking`}</span>
              <span class="tabular" style="font-weight:800;color:var(--cyan)">${nt}j ${rt}m <span class="muted">/ 8j</span></span>
            </div>
            <div class="progress-track" style="margin-top:6px"><div class="progress-fill" style="width:${it}%;background:linear-gradient(90deg,#22d3ee,#a3e635)"></div></div>
            <div class="small muted" style="margin-top:6px">${_(w?G.adviceId:G.adviceEn)}</div>
          </div>
        </div>

        <!-- BOARD 2 BOTTOM: 3D Muscle Activation & Fatigue Heatmap -->
        ${function(e){let t=i()===`id`,n=l(e.workoutHistory),r=n.filter(e=>e.status===`fresh`).length,a=n.map(e=>{let n=e.status===`fresh`?`is-fresh`:e.status===`recovering`?`is-recovering`:`is-fatigued`,r=Math.max(8,100-e.recoveryPct);return`
        <div class="recovery-tile ${n}">
          <div class="row-between">
            <span class="recovery-name">${_(t?e.labelId:e.labelEn)}</span>
            <span class="tabular recovery-pct">${e.recoveryPct}%</span>
          </div>
          <div class="recovery-bar-track"><div class="recovery-bar-fill" style="width:${e.recoveryPct}%"></div></div>
          <div class="small muted tabular" style="font-size:10px;margin-top:3px">
            ${t?`Beban ${r}%`:`Load ${r}%`}
          </div>
        </div>
      `}).join(``);return`
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${t?`Peta Aktivasi & Pemulihan Otot 3D`:`3D Muscle Activation & Fatigue Map`}</div>
          <h2 style="margin:2px 0 0">${r}/12 ${t?`Otot Pulih & Siap`:`Muscles Fresh & Ready`}</h2>
        </div>
        <span class="fm-chip-cyan">48–72h</span>
      </div>

      <!-- Bespoke Nano Banana 3 Dual Front/Back 3D Anatomical Heatmap -->
      <div class="fm-anatomy-stage">
        <img
          src="./images/anatomy-3d-heatmap.jpg"
          alt="${t?`Peta Anatomi Aktivasi Otot 3D`:`3D Anatomical Muscle Activation Heatmap`}"
          class="fm-anatomy-img"
          loading="lazy"
        />
        <div class="fm-anatomy-legend">
          <span>${t?`Pulih`:`Fresh`}</span>
          <div class="fm-thermal-bar"></div>
          <span>${t?`Lelah`:`Fatigue`}</span>
        </div>
      </div>

      <div class="recovery-grid">${a}</div>
    </div>
  `}(C)}

        <!-- SCREEN 6: Wearable Integration & Live Companion HUD -->
        <div class="fm-glass-card fm-companion-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${w?`Pendamping Wearable & Telemetri`:`Wearable Companion & Telemetry`}</div>
              <h2 style="margin:2px 0 0">${w?`Detak Jantung & Sinkronisasi`:`Heart Rate & Live Sync`}</h2>
            </div>
            <span class="fm-live-pill" style="${N?``:`border-color:rgba(34,211,238,0.4);color:var(--cyan)`}">
              <span class="fm-live-dot" style="${N?``:`background:var(--cyan)`}"></span>
              ${N?_(P||`BLE HR`):w?`Siap Sync`:`Sync Ready`}
            </span>
          </div>

          <div class="fm-companion-grid">
            <div class="fm-watch-face">
              <svg viewBox="0 0 88 88" class="fm-watch-svg" aria-label="Heart rate zone">
                <circle cx="44" cy="44" r="34" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="7" />
                <circle cx="44" cy="44" r="34" fill="none" stroke="${$.color}" stroke-width="7" stroke-linecap="round"
                  transform="rotate(-90 44 44)"
                  stroke-dasharray="${ut.toFixed(1)}" stroke-dashoffset="${dt.toFixed(1)}" />
              </svg>
              <div class="fm-watch-center">
                <div class="fm-watch-bpm tabular">${M}</div>
                <div class="fm-watch-unit">BPM</div>
              </div>
            </div>

            <div class="stack-sm" style="flex:1">
              <div class="row-between small">
                <span class="muted">${w?`Zona Jantung`:`HR Zone`}</span>
                <strong style="color:${$.color}">${$.zone} &bull; ${_($.label)}</strong>
              </div>
              <div class="row-between small">
                <span class="muted">${w?`Irama Repetisi`:`Rep Cadence`}</span>
                <strong class="tabular">${en} ${w?`rep/mnt`:`reps/min`}</strong>
              </div>
              <div class="row-between small">
                <span class="muted">${w?`Status Cloud`:`Cloud Telemetry`}</span>
                <strong style="color:var(--accent)">${B.signedIn?w?`Tersinkron`:`Synced`:w?`Lokal Aktif`:`Local Active`}</strong>
              </div>
              <div class="row" style="gap:6px;margin-top:2px">
                <button id="btn-ble-hr" class="btn btn-primary btn-sm btn-pill" type="button">${f(`heartPulse`,13)} ${N?w?`Putus BLE`:`Disconnect`:w?`Hubungkan HR`:`Pair HR Sensor`}</button>
                <button id="btn-hr-sim" class="btn btn-sm btn-pill" type="button">${I===`rest`?w?`Mode Latihan`:`Workout HR`:w?`Mode Istirahat`:`Rest HR`}</button>
              </div>
            </div>
          </div>
          ${F?`<div class="small muted">${_(F)}</div>`:``}
        </div>

        <!-- Couple Challenge & Partner Nudge -->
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
    `;if(!e)return``;let c=Math.min(100,Math.round(e.team.combinedWorkoutsThisWeek/Math.max(2,a)*100)),h=e.members.find(e=>!e.isCurrentUser)??null,k=(e.nudges??[]).slice(0,3),l=e.members.map((e,t)=>{let n=Math.min(100,Math.round(e.workoutsThisWeek/Math.max(1,e.weeklyGoalDays)*100));return`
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
          ${e.lastWorkoutTitle?`<div class="small muted" style="margin-top:4px">${i?`Terakhir`:`Latest`}: ${_(e.lastWorkoutTitle)}</div>`:``}
        </div>
      `}).join(``);return`
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${i?`Latihan Bersama — Tantangan Pasangan`:`Together — Couple Challenge`}</div>
          <h2 style="margin:2px 0 0">${i?`Progres Tim`:`Team Progress`} (${e.team.memberCount} ${i?`Anggota`:e.team.memberCount===1?`Member`:`Members`})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${i?`Muat Ulang`:`Refresh`}</button>
      </div>

      <!-- Shared Weekly Couple Challenge Bar -->
      <div class="panel-alt stack-sm">
        <div class="row-between small">
          <strong class="row" style="gap:6px">${f(`users`,14)} ${i?`Target Mingguan Berdua`:`Shared Weekly Goal`}</strong>
          <span class="tabular"><strong>${e.team.combinedWorkoutsThisWeek} / ${a}</strong> ${i?`sesi`:`sessions`} (${c}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${c}%;background:linear-gradient(90deg,#84cc16,#22d3ee)"></div></div>
      </div>

      <div class="report-top-3 panel-alt" style="padding:10px 8px">
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${e.team.combinedWorkouts}</div>
          <div class="small muted">${i?`Total Latihan`:`Combined Workouts`}</div>
        </div>
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${e.team.combinedRunKm} km</div>
          <div class="small muted">${i?`Total Lari`:`Combined Runs`}</div>
        </div>
        <div class="report-top-cell">
          <div style="font-size:19px;font-weight:800" class="tabular">${e.team.combinedKcal}</div>
          <div class="small muted">${i?`Total Kcal`:`Combined Kcal`}</div>
        </div>
      </div>

      <div class="stack-sm">
        ${l}
      </div>

      ${h?`<div class="panel-alt stack-sm">
              <div class="small row" style="font-weight:700;gap:6px">${f(`send`,13)} ${i?`Kirim Semangat ke ${_(h.displayName)}`:`Send Nudge to ${_(h.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${_(h.id)}" data-nudge-tag="FIRE" data-nudge-msg="${i?`Ayo latihan hari ini, semangat!`:`Let's crush today's workout!`}">${f(`flame`,13)} ${i?`Ayo Latihan`:`Let's Go`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${_(h.id)}" data-nudge-tag="PRO" data-nudge-msg="${i?`Keren banget progresmu minggu ini!`:`Proud of your progress this week!`}">${f(`trophy`,13)} ${i?`Keren Banget`:`Great Job`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${_(h.id)}" data-nudge-tag="H2O" data-nudge-msg="${i?`Jangan lupa minum air & cukup protein ya!`:`Remember hydration & protein today!`}">${f(`droplet`,13)} ${i?`Minum & Protein`:`Hydrate`}</button>
              </div>
              ${o?`<div class="small accent-text">${_(o)}</div>`:``}
            </div>`:`<p class="small muted" style="margin:2px 0 0">${i?`Ajak pasanganmu buka aplikasi dan pilih <strong>Buat Akun</strong> — progresnya & fitur kirim semangat akan tampil otomatis di sini.`:`Invite your partner to open the app and tap <strong>Create Account</strong> — shared progress & nudges will appear here automatically.`}</p>`}

      ${k.length>0?`<div class="stack-sm">
              ${k.map(e=>`<div class="nudge-pill small"><span>${f(`send`,12)} <strong>${_(e.fromDisplayName)}:</strong> ${_(e.message)}</span></div>`).join(``)}
            </div>`:``}
    </div>
  `}(g,B.signedIn,B.available,A,w,st,j)}

        <!-- Top 3 Summary KPIs -->
        <div class="fm-glass-card report-top-3" style="padding:14px 8px">
          <div class="report-top-cell">
            <div class="kpi-value tabular">${V}</div>
            <div class="small muted">${w?`Latihan`:`Workouts`}</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${ne}</div>
            <div class="small muted">Kcal</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${re}</div>
            <div class="small muted">${w?`Menit`:`Minutes`}</div>
          </div>
        </div>

        <!-- History & Streak Freeze -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${w?`Riwayat & Streak`:`History & Streak`}</h2>
            <div class="row" style="gap:6px">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${X?`disabled`:``}>
                ${f(`snowflake`,13)} ${X?w?`Freeze Terpakai`:`Freeze Used`:`Streak Freeze`}
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${O?w?`Tutup`:`Hide`:w?`Semua`:`All`}</button>
            </div>
          </div>
          <div class="goal-strip">${ot}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${w?`Streak Hari`:`Day Streak`}: <strong class="tabular">${z.currentStreakDays}</strong></span>
            <span>${w?`Konsistensi`:`Adherence`}: <strong class="tabular">${z.adherencePct}%</strong></span>
            <span>${w?`Form AI`:`AI Form`}: <strong class="tabular">${z.formAccuracyPct===null?`--`:`${z.formAccuracyPct}%`}</strong></span>
          </div>
          ${O?`<div class="stack-sm" style="margin-top:6px">
                  ${C.workoutHistory.length>0?C.workoutHistory.slice(0,15).map(e=>`<div class="panel-alt row-between small">
                                <div><strong>${_(e.title)}</strong><div class="muted tabular">${_(e.dateISO)} &bull; ${Math.round(e.durationSec/60)} ${w?`mnt`:`min`} &bull; ${e.kcal} kcal</div></div>
                                <span class="tabular muted">${e.cameraValidReps} ${w?`benar`:`clean`} / ${e.cameraRejectedReps} ${w?`salah`:`fault`}</span>
                              </div>`).join(``):`<p class="small muted" style="margin:0">${w?`Belum ada latihan selesai tercatat.`:`No completed workouts logged yet.`}</p>`}
                </div>`:``}
        </div>

        <!-- Healthy Achievement Badges (Crisp SVG Icons) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${w?`Lencana Pencapaian Sehat`:`Healthy Achievement Badges`}</div>
              <h2 style="margin:2px 0 0">${ct}/${Q.length} ${w?`Terbuka`:`Unlocked`}</h2>
            </div>
          </div>
          <div class="badge-grid">
            ${Q.map(e=>`
                  <div class="badge-tile ${e.unlocked?`is-unlocked`:`is-locked`}">
                    <div class="badge-icon">${f(e.icon||`trophy`,20)}</div>
                    <div class="badge-title">${_(w?e.titleId:e.titleEn)}</div>
                    <div class="badge-desc">${_(w?e.descId:e.descEn)}</div>
                  </div>
                `).join(``)}
          </div>
        </div>

        <!-- Personal Records & Est 1RM + Spinlock Plate Calculator -->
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
  `}(C)}
        <div id="spinlock-calc-host"></div>

        <!-- Weight History -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${w?`Berat Badan`:`Weight`}</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">${w?`Catat`:`Log`}</button>
          </div>
          ${E?`<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${H}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">${w?`Simpan kg`:`Save kg`}</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">${w?`Batal`:`Cancel`}</button>
                </div>`:``}
          <div class="row-between">
            <div>
              <div class="small muted">${w?`Saat Ini`:`Current`}</div>
              <div class="kpi-value tabular">${H.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>${w?`Tertinggi`:`Heaviest`}: <strong>${ie.toFixed(1)} kg</strong></div>
              <div>${w?`Terendah`:`Lightest`}: <strong>${ae.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${function(e,t){let n=e.length>0?e.slice(-10):[{dateISO:i()===`id`?`Hari Ini`:`Today`,weightKg:t,updatedAtISO:``}],r=n.map(e=>e.weightKg),a=Math.floor(Math.min(...r)-1),o=Math.ceil(Math.max(...r)+1),c=Math.max(1,o-a),h=n.map((e,t)=>({x:n.length===1?240:34+t/(n.length-1)*412,y:108-(e.weightKg-a)/c*92,label:e.dateISO.length>=10?e.dateISO.slice(5):e.dateISO,kg:e.weightKg})),k=h.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `),l=h.map(e=>`
      <circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${e.x.toFixed(1)}" y="${(e.y-7).toFixed(1)}" text-anchor="middle" class="chart-val">${e.kg.toFixed(1)}</text>
      <text x="${e.x.toFixed(1)}" y="125" text-anchor="middle" class="chart-lbl">${_(e.label)}</text>
    `).join(``);return`
    <svg viewBox="0 0 460 130" class="trend-svg" aria-label="Weight history chart">
      <line x1="34" y1="108" x2="446" y2="108" class="chart-axis" />
      <text x="29" y="21" text-anchor="end" class="chart-lbl">${o}</text>
      <text x="29" y="108" text-anchor="end" class="chart-lbl">${a}</text>
      ${n.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${k}" />`:``}
      ${l}
    </svg>
  `}(C.weightLogs,H)}
        </div>

        <!-- BMI -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">${w?`Ubah`:`Edit`}</button>
          </div>
          ${D?`<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">${w?`Tinggi (cm)`:`Height (cm)`}</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${C.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">${w?`Berat (kg)`:`Weight (kg)`}</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${H}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">${w?`Simpan`:`Save`}</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">${w?`Batal`:`Cancel`}</button>
                  </div>
                </div>`:``}
          <div class="row-between">
            <div class="kpi-value tabular">${U.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${_(U.label)}</div>
          </div>
          <div class="bmi-scale-wrap">
            <div class="bmi-marker" style="left:${oe.toFixed(1)}%"></div>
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
          <div class="row-between small muted">
            <span>${w?`Tinggi Badan`:`Height`}</span>
            <strong class="tabular">${C.profile.heightCm} cm</strong>
          </div>
        </div>

        <!-- December 2027 Saitama Goal -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${w?`Target Saitama Des 2027`:`December 2027 Saitama Goal`} (${z.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${x(w?`Push-up (terbaik / baseline)`:`Push-ups (best session / baseline)`,z.bestPushupsSession,100,w?`rep`:`reps`)}
            ${x(w?`Squat (terbaik / baseline)`:`Squats (best session / baseline)`,z.bestSquatsSession,100,w?`rep`:`reps`)}
            ${x(w?`Sit-up (terbaik / baseline)`:`Sit-ups (best session / baseline)`,z.bestSitupsSession,100,w?`rep`:`reps`)}
            ${x(w?`Lari 10 km (jarak terjauh)`:`10 km Run (longest logged)`,z.longestRunKm,10,`km`)}
          </div>
          <hr class="divider" />
          <h3>${w?`Saran Pelatih AI`:`Actionable Insights`}</h3>
          <ul class="clean-list">
            ${z.coachingInsights.map(e=>`<li>${_(e)}</li>`).join(``)}
          </ul>
        </div>

        <!-- 8-Week Adherence & Running Charts -->
        <div class="grid-2">
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${w?`Sesi Mingguan (8 Mg)`:`Weekly Sessions (8 Wks)`}</h3>
            ${S(z.weeklySeries,`adherence`)}
          </div>
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${w?`Jarak Lari (km)`:`Weekly Run (km)`}</h3>
            ${S(z.weeklySeries,`running`)}
          </div>
        </div>

        <!-- Dumbbell Strength Progression -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${w?`Progres Beban Dumbbell`:`Dumbbell Strength Progression`}</h2>
            <span class="small muted">${w?`Maks`:`Cap`} ${C.profile.maxDumbbellKg} kg | +${C.profile.dumbbellIncrementKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>${w?`Gerakan`:`Lift`}</th><th>${w?`Beban`:`Weight`}</th><th>${w?`Target`:`Next`}</th><th>${w?`Maks`:`Cap`}</th></tr>
              </thead>
              <tbody>
                ${z.strengthRows.map(e=>`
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
    `;let nn=p.querySelector(`#spinlock-calc-host`);nn&&b(nn,C.profile.workingWeightsKg.floor_press||10),te(),p.querySelector(`#btn-edit-biometrics`)?.addEventListener(`click`,()=>{C.navigate(`nutrition`)}),p.querySelector(`#btn-hr-sim`)?.addEventListener(`click`,()=>{I===`rest`?(I=`active`,M=142):(I=`rest`,M=72),F=w?`Pratinjau zona detak jantung: ${M} BPM.`:`Heart rate zone preview: ${M} BPM.`,R()}),p.querySelector(`#btn-ble-hr`)?.addEventListener(`click`,async()=>{if(N){N=!1,P=``,M=72,F=w?`Sensor HR diputuskan.`:`HR sensor disconnected.`,R();return}let e=navigator;if(!e.bluetooth)F=w?`Web Bluetooth hanya tersedia di Chrome Android/Desktop. Gunakan tombol Mode Latihan untuk simulasi zona.`:`Web Bluetooth requires Chrome on Android/Desktop. Use Workout HR to preview heart-rate zones.`,R();else try{let t=await e.bluetooth.requestDevice({filters:[{services:[`heart_rate`]}]}),n=await(await(await t.gatt?.connect())?.getPrimaryService(`heart_rate`))?.getCharacteristic(`heart_rate_measurement`);n&&(await n.startNotifications(),n.addEventListener(`characteristicvaluechanged`,e=>{let t=e.target.value;M=t.getUint8(0)&1?t.getUint16(1,!0):t.getUint8(1),R()})),N=!0,P=t.name??`HR Sensor`,F=w?`Terhubung ke ${P}.`:`Connected to ${P}.`,R()}catch{F=w?`Pairing Bluetooth dibatalkan atau tidak ada sensor aktif.`:`Bluetooth pairing cancelled or no sensor found.`,R()}});for(let e of p.querySelectorAll(`[data-nudge-to]`))e.addEventListener(`click`,async()=>{let t=e.dataset.nudgeTo??``,n=e.dataset.nudgeMsg??``,r=e.dataset.nudgeTag??`GO`;if(!t||!n)return;let i=await C.syncClient.sendPartnerNudge(t,n,r);j=i.ok?w?`Semangat terkirim ke pasangan!`:`Nudge sent to partner!`:i.error??(w?`Gagal mengirim.`:`Failed to send.`),await L(),R()});p.querySelector(`#btn-streak-freeze`)?.addEventListener(`click`,async()=>{if(X)return;let e={...C.profile,streakFreezesUsedWeekISO:Y};await C.store.saveProfile(e),await C.store.saveDayLog({dateISO:C.todayISO,planWeek:C.prescribedToday.planWeek,dayType:C.prescribedToday.dayType,status:`completed_minimum`,reducedModeUsed:!0,minimumModeUsed:!0,setLogs:C.dayLogs[C.todayISO]?.setLogs??[],progressionMessages:[],notes:`Streak Freeze (Recovery Day)`,updatedAtISO:new Date().toISOString()}),await C.refreshState(!0),R()}),p.querySelector(`#btn-toggle-history`)?.addEventListener(`click`,()=>{O=!O,R()}),p.querySelector(`#btn-toggle-weight`)?.addEventListener(`click`,()=>{E=!E,R()}),p.querySelector(`#btn-cancel-weight`)?.addEventListener(`click`,()=>{E=!1,R()}),p.querySelector(`#btn-save-weight`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#input-log-weight`)?.value??0);if(e>=30&&e<=250){let t=Math.round(e*10)/10;await C.store.saveWeight({dateISO:C.todayISO,weightKg:t,updatedAtISO:new Date().toISOString()}),await C.store.saveProfile({...C.profile,weightKg:t}),await C.refreshState(!0),E=!1,R()}}),p.querySelector(`#btn-toggle-bmi`)?.addEventListener(`click`,()=>{D=!D,R()}),p.querySelector(`#btn-cancel-bmi`)?.addEventListener(`click`,()=>{D=!1,R()}),p.querySelector(`#btn-save-bmi`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#bmi-height`)?.value??C.profile.heightCm),t=Number(p.querySelector(`#bmi-weight`)?.value??H);if(e>=100&&e<=230&&t>=30&&t<=250){let n=Math.round(t*10)/10;await C.store.saveWeight({dateISO:C.todayISO,weightKg:n,updatedAtISO:new Date().toISOString()}),await C.store.saveProfile({...C.profile,heightCm:Math.round(e),weightKg:n}),await C.refreshState(!0),D=!1,R()}})};function te(){p.querySelector(`#tab-dashboard`)?.addEventListener(`click`,()=>{T=`dashboard`,R()}),p.querySelector(`#tab-report`)?.addEventListener(`click`,()=>{T=`report`,R()}),p.querySelector(`#btn-open-sync-settings`)?.addEventListener(`click`,()=>{C.navigate(`settings`)}),p.querySelector(`#btn-together-signin`)?.addEventListener(`click`,()=>{C.navigate(`settings`)}),p.querySelector(`#btn-refresh-together`)?.addEventListener(`click`,()=>{L()}),p.querySelector(`#btn-sync-now`)?.addEventListener(`click`,async()=>{await C.syncClient.pushNow(C.store),await C.refreshState(!1),await L(),R()})}R(),L()}export{C as renderInsightsView};
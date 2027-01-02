import{A as e,B as t,F as n,L as r,N as i,P as a,R,S,T,W,_,a as d,c,i as p,j,l as ee,n as h,p as g,r as u,u as te,w,x as y}from"./index-CaqIoBGY.js";import{n as b,o}from"./nutrition-CAHW0Vk8.js";function s(e,t=10){let n=t,r=2,i=()=>{let t=W()===`id`,a=y(n,r),R=a.platesPerSideKg.length>0?a.platesPerSideKg.map(e=>`<span class="plate-pill tabular">${e} kg</span>`).join(``):`<span class="small muted">${t?`Batang kosong saja`:`Empty bar only`}</span>`;e.innerHTML=`
      <div class="fm-glass-card stack-sm" style="padding:16px">
        <div class="row-between">
          <div>
            <div class="kicker" style="margin:0">${t?`Alat Bantu Dumbbell Rumah`:`Home Dumbbell Helper`}</div>
            <h2 style="margin:2px 0 0">${t?`Kalkulator Piringan Spinlock`:`Spinlock Plate Calculator`}</h2>
          </div>
          <span class="fm-chip-cyan tabular">${a.actualKg} kg / DB</span>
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
          <div class="row" style="flex-wrap:wrap;gap:6px">${R}</div>
          ${a.diffKg>.05?`<div class="small muted">${t?`Terdekat: ${a.actualKg} kg (selisih ${a.diffKg} kg)`:`Closest match: ${a.actualKg} kg (diff ${a.diffKg} kg)`}</div>`:``}
        </div>
      </div>
    `,e.querySelector(`#calc-target-kg`)?.addEventListener(`change`,e=>{n=Math.max(2,Math.min(50,Number(e.currentTarget.value||10))),i()}),e.querySelector(`#calc-bar-kg`)?.addEventListener(`change`,e=>{r=Number(e.currentTarget.value||2),i()})};i()}function C(e){if(e===null||!Number.isFinite(e)||e<=0)return`—`;let t=Math.floor(e);return`${t}h ${Math.round((e-t)*60)}m`}function v(e,t,n,r){let i=Math.min(100,Math.round(t/n*100));return`
    <div class="progress-item">
      <div class="row-between small">
        <strong>${g(e)}</strong>
        <span class="tabular muted">${t} / ${n} ${g(r)} (${i}%)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${i}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${i}%"></div>
      </div>
    </div>
  `}function f(e,t){let n=442/Math.max(1,e.length),r=Math.max(14,n*.56),i=t===`adherence`?5:Math.max(5,Math.ceil(Math.max(...e.map(e=>e.runKm),0)/5)*5);return`
    <svg viewBox="0 0 480 136" class="trend-svg">
      <line x1="28" y1="114" x2="472" y2="114" class="chart-axis" />
      <text x="24" y="18" text-anchor="end" class="chart-lbl">${i}</text>
      <text x="24" y="114" text-anchor="end" class="chart-lbl">0</text>
      ${e.map((e,a)=>{let R=t===`adherence`?e.completedSessions:e.runKm,S=Math.max(R>0?4:0,R/i*102),T=28+a*n+(n-r)*.5,W=114-S,_=t===`adherence`?String(R):R>0?R.toFixed(1):`0`;return`
        <g>
          <rect x="${T.toFixed(1)}" y="${W.toFixed(1)}" width="${r.toFixed(1)}" height="${S.toFixed(1)}" rx="5" class="chart-bar" />
          <text x="${(T+r/2).toFixed(1)}" y="${(W-4).toFixed(1)}" text-anchor="middle" class="chart-val">${_}</text>
          <text x="${(T+r/2).toFixed(1)}" y="131" text-anchor="middle" class="chart-lbl">${g(e.label)}</text>
        </g>
      `}).join(``)}
    </svg>
  `}function E(y,E,D=`dashboard`){let O=D,k=`readiness`;try{sessionStorage.getItem(`saitama_report_tab`)===`companion`&&(O=`companion`,sessionStorage.removeItem(`saitama_report_tab`))}catch{}let A=!1,m=!1,M=!1,ne=null,N=!1,re=``,P=``,F=!1,I=0,L=!1,x=null,z=null,B=null,V=()=>{x!==null&&(window.clearInterval(x),x=null)},H=()=>{z&&=(z(),null),B!==null&&(window.clearInterval(B),B=null)},U=()=>{!window.location.hash.startsWith(`#/report`)&&!window.location.hash.startsWith(`#/insights`)&&(V(),H(),window.removeEventListener(`hashchange`,U))};window.addEventListener(`hashchange`,U);let l=async()=>{let e=E.syncClient.getStatus();if(!e.available||!e.signedIn)return;N=!0;let t=await E.syncClient.fetchLeaderboard(E.todayISO);N=!1,t&&(ne=t,G())},G=()=>{let D=W()===`id`,U=c({profile:E.profile,dayLogs:E.dayLogs,runs:E.runs,todayISO:E.todayISO}),ie=E.syncClient.getStatus(),q=Math.max(U.totalCompleted,E.workoutHistory.length),ae=E.workoutHistory.reduce((e,t)=>e+t.kcal,0)+Math.round(U.totalRunKm*60),oe=Math.round(E.workoutHistory.reduce((e,t)=>e+t.durationSec,0)/60)+Math.round(E.runs.reduce((e,t)=>e+t.durationSec,0)/60),J=E.weightLogs.length>0?E.weightLogs[E.weightLogs.length-1].weightKg:E.profile.weightKg??68,se=E.weightLogs.length>0?Math.max(...E.weightLogs.map(e=>e.weightKg)):J,ce=E.weightLogs.length>0?Math.min(...E.weightLogs.map(e=>e.weightKg)):J,Y=j(J,E.profile.heightCm),le=Math.max(2,Math.min(98,(Y.bmi-15)/25*100)),ue=E.wellnessLogs[E.todayISO]??null,de=w(E.workoutHistory),et=E.workoutHistory.length>0?Math.round(de.reduce((e,t)=>e+t.recoveryPct,0)/Math.max(1,de.length)):null,tt=b(E.profile,J,q>0),nt=o(ue),rt=E.syncClient.getStatus().user?.id??`local_user`,it=Array.from({length:7},(e,t)=>i(n(E.todayISO),t)),X=_(E.wearable,rt,ue,E.wellnessLogs,E.profile,it),Z=X.internalReadiness,Q=2*Math.PI*32,at=Z?Q*(1-Z.score/100):Q,$=`
      <div class="fm-mode-switch-3" role="tablist">
        <button id="tab-dashboard" class="fm-mode-btn ${O===`dashboard`?`is-active`:``}" type="button">
          <span>Biometrics</span>
        </button>
        <button id="tab-companion" class="fm-mode-btn ${O===`companion`?`is-active`:``}" type="button">
          <span>Live Watch</span>
        </button>
        <button id="tab-report" class="fm-mode-btn ${O===`report`?`is-active`:``}" type="button">
          <span>${D?`Laporan`:`Report`}</span>
        </button>
      </div>
    `;if(O===`companion`){let t=E.wearable.liveHeartRate.getSnapshot(),n=t.connectionStatus===`live`&&t.currentBpm!==null,r=t.connectionStatus===`connection_lost`||t.connectionStatus===`reconnecting`,i=t.connectionStatus===`connected`||t.connectionStatus===`waiting_for_data`||t.connectionStatus===`connecting`,a=n||i||r,R=h(t.currentBpm,E.profile.ageYears,D),S=t.currentBpm===null?`--`:String(t.currentBpm),T=t.averageBpm===null?`--`:`${t.averageBpm}`,W=t.maxBpm===null?`--`:`${t.maxBpm}`,_=u(t.lastReceivedAtMs,Date.now(),D),c=t.deviceName||(D?`Belum ada perangkat`:`No device connected`),j=n?`LIVE`:r?D?`Sinyal terputus`:`Signal lost`:i?D?`Menunggu data`:`Waiting`:D?`Belum terhubung`:`Not connected`,ee=n?`${c} • ${D?`Data aktif`:`Live stream active`}`:r?D?`Sinyal perangkat terputus.`:`Device signal lost.`:i?D?`Menunggu data detak jantung.`:`Waiting for heart rate data.`:D?`Menunggu data detak jantung. Hubungkan smartwatch BLE melalui Perangkat Terhubung.`:`Waiting for heart rate data. Connect a BLE smartwatch in Connected Devices.`,te=String(Math.floor(I/60)).padStart(2,`0`),w=String(I%60).padStart(2,`0`),b=e.find(e=>e.isChallenge)??e[0],o=n&&t.currentBpm!==null?`${Math.min(340,Math.max(40,Math.round(t.currentBpm/200*340)))} 340`:`0 340`;y.innerHTML=`
        <div class="stack">
          ${$}

          <!-- Screen 6 Header -->
          <div class="fm-s1-topbar">
            <div style="min-width:0">
              <h1 class="fm-s1-title" style="margin:0">${D?`Detak Jantung Langsung`:`Live Heart Rate`}</h1>
              <div class="small muted" style="overflow-wrap:anywhere">${g(c)}</div>
            </div>
            <span class="fm-conn-pill ${n?`cd-is-live`:``}">
              ${n?`<span class="fm-live-dot"></span>`:``}
              <span>${g(j)}</span>
            </span>
          </div>

          <!-- 1. Primary Real HR Dial + Zone / Avg / Max Stats -->
          <div class="fm-glass-card fm-s6-hero">
            <div class="fm-s6-ring-wrap">
              <svg viewBox="0 0 140 140" class="fm-s6-ring-svg" aria-label="${S} BPM">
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
                  stroke-linecap="round" transform="rotate(-120 70 70)" stroke-dasharray="${o}" />
              </svg>
              <div class="fm-s6-ring-center">
                <span class="fm-heart-red">${d(`heart`,17)}</span>
                <div class="fm-s6-bpm tabular">${g(S)}</div>
                <div class="fm-s6-bpm-unit">BPM</div>
              </div>
            </div>

            <div class="fm-s6-right-stats">
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${d(`heart`,17)}</span>
                <div style="min-width:0">
                  <div class="fm-s6-stat-title">${g(R?R.label:`—`)}</div>
                  <div class="small muted tabular">${g(R?R.range:D?`Zona belum tersedia`:`Zone unavailable`)}</div>
                </div>
              </div>
              <hr class="divider" style="margin:2px 0" />
              <div class="fm-s6-stat-item">
                <span class="fm-s6-ico-amber">${d(`flame`,17)}</span>
                <div>
                  <div class="fm-s6-stat-title tabular">${ae}</div>
                  <div class="small muted">${D?`kcal tercatat`:`logged kcal`}</div>
                </div>
              </div>
            </div>
          </div>

          <div class="small muted" style="padding:0 4px">${g(ee)}</div>

          <!-- 2. Real Live Line Graph (Zero fake curves) -->
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <div class="row-between">
              <span class="small muted" style="font-weight:700">${D?`Grafik Detak Jantung Langsung`:`Live Heart Rate Graph`}</span>
              <span id="fm-s6-age" class="small muted tabular">${g(_)}</span>
            </div>
            ${p(t.chartData,D)}
            <div class="cd-status-grid">
              <div class="cd-stat-box">
                <div class="small muted">${D?`Rata-rata`:`Average`}</div>
                <div class="tabular" style="font-weight:800;font-size:18px">${T} <span class="small muted">BPM</span></div>
              </div>
              <div class="cd-stat-box">
                <div class="small muted">${D?`Maksimum`:`Maximum`}</div>
                <div class="tabular" style="font-weight:800;font-size:18px">${W} <span class="small muted">BPM</span></div>
              </div>
            </div>
          </div>

          <!-- 3. Session Timer Card -->
          <div class="fm-glass-card fm-s6-mini">
            <div class="row-between" style="gap:10px;flex-wrap:wrap">
              <div>
                <div class="small muted" style="font-weight:600">${D?`Durasi Sesi`:`Session Timer`}</div>
                <div class="fm-s6-mini-row" style="margin-top:4px">
                  <span style="color:#818cf8">${d(`clock`,18)}</span>
                  <div class="fm-s6-mini-val tabular" id="fm-s6-timer-1">${te}:${w}</div>
                </div>
              </div>
              <button id="btn-toggle-s6-timer" class="btn btn-sm btn-pill cd-touch-btn" type="button">
                ${d(L?`pause`:`play`,12)}
                <span>${L?D?`Jeda`:`Pause`:D?`Mulai Timer`:`Start Timer`}</span>
              </button>
            </div>
          </div>

          <!-- 4. Real BLE Controls (Reconnect / Disconnect with Confirm / Manage Connected Devices) -->
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <div class="cd-action-wrap">
              <button id="btn-s6-manage-devices" class="btn btn-primary btn-sm btn-pill cd-touch-btn" type="button">
                ${d(`heartPulse`,14)}
                <span>${D?`Kelola Perangkat Terhubung`:`Manage Connected Devices`}</span>
              </button>
              ${r?`<button id="btn-s6-reconnect" class="btn btn-sm btn-pill cd-touch-btn" type="button">${D?`Hubungkan Ulang`:`Reconnect`}</button>`:``}
              ${a?`<button id="btn-s6-disconnect" class="btn btn-sm btn-pill cd-touch-btn" type="button">${D?`Putuskan`:`Disconnect`}</button>`:``}
            </div>
            ${P?`<div class="small muted">${g(P)}</div>`:``}
          </div>

          <!-- 5. Primary Workout CTA -->
          <button id="btn-s6-view-workout" class="fm-s6-cta" type="button">
            <span>${D?`Lihat Latihan Penuh`:`View Full Workout`}</span>
            ${d(`arrowRight`,18)}
          </button>

          ${F?`
                <div class="cd-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="s6-disc-title">
                  <div class="panel cd-modal-card stack-sm">
                    <h3 id="s6-disc-title" style="margin:0">${D?`Putuskan sensor detak jantung?`:`Disconnect heart rate sensor?`}</h3>
                    <p class="small muted" style="margin:0">${D?`Pemantauan detak jantung langsung akan dihentikan dan aplikasi tidak akan menyambungkan ulang secara otomatis.`:`Live heart rate monitoring will stop and the app will not auto-reconnect.`}</p>
                    <div class="cd-action-wrap">
                      <button id="btn-s6-disc-cancel" class="btn btn-sm cd-touch-btn" type="button">${D?`Batal`:`Cancel`}</button>
                      <button id="btn-s6-disc-confirm" class="btn btn-primary btn-sm cd-touch-btn" type="button">${D?`Ya, Putuskan`:`Yes, Disconnect`}</button>
                    </div>
                  </div>
                </div>
              `:``}
        </div>
      `,z||=E.wearable.liveHeartRate.subscribe(()=>{O===`companion`&&y.isConnected?G():H()}),B===null&&(B=window.setInterval(()=>{if(O!==`companion`||!y.isConnected){H();return}let e=y.querySelector(`#fm-s6-age`);if(e){let t=E.wearable.liveHeartRate.getSnapshot();e.textContent=u(t.lastReceivedAtMs,Date.now(),D)}},1e3)),K(),y.querySelector(`#btn-s6-view-workout`)?.addEventListener(`click`,()=>{E.openProgram(b.id)}),y.querySelector(`#btn-toggle-s6-timer`)?.addEventListener(`click`,()=>{(L=!L)?(V(),x=window.setInterval(()=>{I+=1;let e=String(Math.floor(I/60)).padStart(2,`0`),t=String(I%60).padStart(2,`0`),n=y.querySelector(`#fm-s6-timer-1`);n&&(n.textContent=`${e}:${t}`)},1e3)):V(),G()}),function(e){y.querySelector(`#btn-s6-manage-devices`)?.addEventListener(`click`,()=>{V(),H(),E.navigate(`devices`)}),y.querySelector(`#btn-s6-reconnect`)?.addEventListener(`click`,async()=>{P=e?`Menghubungkan ulang...`:`Reconnecting...`,G();try{await E.wearable.bluetooth.manualReconnect(),P=``}catch{P=e?`Gagal menyambung ulang. Buka Perangkat Terhubung untuk memindai ulang.`:`Reconnect failed. Open Connected Devices to scan again.`}G()}),y.querySelector(`#btn-s6-disconnect`)?.addEventListener(`click`,()=>{F=!0,G()}),y.querySelector(`#btn-s6-disc-cancel`)?.addEventListener(`click`,()=>{F=!1,G()}),y.querySelector(`#btn-s6-disc-confirm`)?.addEventListener(`click`,async()=>{F=!1,await E.wearable.bluetooth.disconnect(),P=e?`Sensor detak jantung diputuskan.`:`Heart rate sensor disconnected.`,G()})}(D);return}if(O===`report`){let e=function(e){let{referenceDateISO:t,profile:S,dayLogs:T,runs:W,weekStates:_}=e,d=n(t),c=i(d,6),p=_.get(d),j=0,h=0,g=0,u=0,w=0,y=0,b=0,o=0,s=[],C=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`];for(let e=0;e<7;e+=1){let n=i(d,e),S=R(n).getUTCDay(),W=a(S),_=`${C[S]} ${n.slice(5)}`,c=T[n];if(r(W)&&(u+=1),!r(W))s.push(`- ${_}: Rest`);else if(!c)s.push(`- ${_}: ${n<t?`Missed`:`Pending`}`),n<t&&n>=`2027-01-04`&&(g+=1);else{if(c.status===`missed`)g+=1,s.push(`- ${_}: Missed`);else if(c.status===`completed_minimum`)j+=1,h+=1,s.push(`- ${_}: Completed (10-min minimum)`);else if(c.status===`completed`){j+=1;let e=c.reducedModeUsed?` [Reduced Mode]`:``;s.push(`- ${_}: Completed${e}`)}else s.push(`- ${_}: Rest`);for(let e of c.setLogs)e.exerciseId===`pushup`&&(w+=e.actualReps),e.exerciseId===`squat`&&(y+=e.actualReps),e.exerciseId===`situp`&&(b+=e.actualReps),o+=e.rejectedReps}}let v=W.filter(e=>e.dateISO>=d&&e.dateISO<=c),f=Math.round(v.reduce((e,t)=>e+t.actualKm,0)*100)/100,E=v.reduce((e,t)=>e+t.durationSec,0),D=f>0&&E>0?E/f:0,O=p?.planWeek??0,k=!!(p?.repeatedNextWeek||g>=2),A=[`SAITAMA PROJECT — WEEKLY REPORT`,`Week: ${d} to ${c}${O>0?` (Plan Week ${O}/52)`:` (Pre-Start)`}`,`Adherence: ${j}/${u} sessions completed${h>0?` (${h} min-mode)`:``}, ${g} missed`,`Next Week Rule: ${k?`REPEAT current week (>= 2 misses)`:`Advance to next week`}`,``,`Sessions:`,...s,``,`Running: ${f.toFixed(2)} km across ${v.length} run(s)${E>0?` | ${ee(E)} @ ${te(D)}`:``}`,`Bodyweight Totals: ${w} push-ups | ${y} squats | ${b} sit-ups`,`Form Coach Rejections (uncounted faults): ${o}`,`Current Dumbbell Cap/Step: max ${S.maxDumbbellKg} kg, step ${S.dumbbellIncrementKg} kg`];return{weekStartISO:d,weekEndISO:c,planWeek:O,completedCount:j,minimumCount:h,missedCount:g,plannedTrainingDays:u,repeatedNextWeek:k,totalRunKm:f,totalPushups:w,totalSquats:y,totalSitups:b,rejectedCameraReps:o,text:A.join(`
`)}}({referenceDateISO:E.todayISO,profile:E.profile,dayLogs:E.dayLogs,runs:E.runs,weekStates:E.weekStates});y.innerHTML=`
        <div class="stack">
          ${$}
          <div class="fm-glass-card stack-sm" style="padding:16px">
            <div class="row-between">
              <div>
                <div class="kicker" style="margin:0">${D?`Ringkasan Mingguan Siap Bagikan`:`Shareable Sunday Summary`}</div>
                <h2 style="margin:2px 0 0">${D?`Minggu`:`Week`} ${e.weekStartISO} — ${e.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${d(`share`,14)} ${D?`Bagikan`:`Share`}</button>
                <button id="btn-copy-report" class="btn btn-sm">${D?`Salin`:`Copy`}</button>
              </div>
            </div>
            <pre class="pre-report">${g(e.text)}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `,K();let t=y.querySelector(`#report-status`);y.querySelector(`#btn-copy-report`)?.addEventListener(`click`,async()=>{try{await navigator.clipboard.writeText(e.text),t&&(t.textContent=D?`Laporan disalin ke clipboard.`:`Report copied to clipboard.`)}catch{t&&(t.textContent=D?`Salin teks di atas secara manual.`:`Select and copy manually.`)}}),y.querySelector(`#btn-share-report`)?.addEventListener(`click`,async()=>{if(navigator.share)try{await navigator.share({title:`Saitama Coach Report (${e.weekStartISO})`,text:e.text}),t&&(t.textContent=D?`Laporan dibagikan.`:`Report shared.`);return}catch{}try{await navigator.clipboard.writeText(e.text),t&&(t.textContent=D?`Teks laporan disalin.`:`Copied to clipboard.`)}catch{t&&(t.textContent=D?`Salin teks di atas secara manual.`:`Copy manually.`)}});return}let ot=n(E.todayISO),st=E.profile.streakFreezesUsedWeekISO===ot,ct=D?[`S`,`S`,`R`,`K`,`J`,`S`,`M`]:[`M`,`T`,`W`,`T`,`F`,`S`,`S`],lt=Array.from({length:7},(e,t)=>{let n=i(ot,t),r=Number(n.slice(8,10)),a=E.dayLogs[n],R=a?.status===`completed`||a?.status===`completed_minimum`||E.workoutHistory.some(e=>e.dateISO===n),S=n===E.todayISO;return`
        <div class="goal-day-cell">
          <span class="small muted">${ct[t]}</span>
          <div class="goal-day-circle ${R?`is-done`:``} ${S?`is-today`:``}">${r}</div>
        </div>
      `}).join(``),ut=E.workoutHistory.reduce((e,t)=>e+t.cameraValidReps,0),dt=E.profile.coupleWeeklyGoal??8,en=S({totalWorkouts:q,streakDays:U.currentStreakDays,totalCameraValidReps:ut,formAccuracyPct:U.formAccuracyPct,customCount:(E.profile.customPrograms??[]).length,waterHitToday:nt.waterMl>=tt.waterMl,proteinHitToday:nt.proteinG>=tt.proteinG,coupleCombinedWeek:ne?.team.combinedWorkoutsThisWeek??0,coupleGoal:dt}),tn=en.filter(e=>e.unlocked).length,nn=D?[`Sen`,`Sel`,`Rab`,`Kam`,`Jum`,`Sab`,`Min`]:[`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`,`Sun`],rn=D?X.connectionLabelId:X.connectionLabelEn;y.innerHTML=`
      <div class="stack">
        ${$}

        <!-- Screen 5 Header: Biometrics & Recovery + Honest Wearable Status -->
        <div class="fm-s1-topbar">
          <h1 class="fm-s1-title" style="margin:0">Biometrics &amp; Recovery</h1>
          <button id="btn-bio-devices" type="button" class="fm-conn-pill ${X.isDeviceConnected?`cd-is-live`:``}" style="cursor:pointer">
            ${X.isDeviceConnected?`<span class="fm-live-dot"></span>`:``}
            <span>${g(rn)}</span>
          </button>
        </div>

        <!-- Segmented Tabs: Readiness | Sleep | HRV -->
        <div class="fm-bio-seg-bar">
          <button class="fm-bio-seg ${k===`readiness`?`is-active`:``}" type="button" data-bio-tab="readiness">Readiness</button>
          <button class="fm-bio-seg ${k===`sleep`?`is-active`:``}" type="button" data-bio-tab="sleep">Sleep</button>
          <button class="fm-bio-seg ${k===`hrv`?`is-active`:``}" type="button" data-bio-tab="hrv">HRV &amp; SpO2</button>
        </div>

        <!-- 1. Real Wearable Biometrics Grid (HR History, Resting HR, HRV, SpO2) -->
        <div class="fm-glass-card stack-sm" style="padding:14px">
          <div class="row-between" style="gap:8px;flex-wrap:wrap">
            <strong class="small">${D?`Metrik Biometrik Nyata (Health Connect)`:`Real Wearable Biometrics (Health Connect)`}</strong>
            <span class="small muted tabular">${X.lastSyncAtISO?`${D?`Sinkron`:`Synced`} ${g(X.lastSyncAtISO.slice(11,16))}`:D?`Belum disinkronkan`:`Not synced`}</span>
          </div>
          <div class="cd-status-grid">
            <div class="cd-stat-box">
              <span class="small muted">${D?`Riwayat Detak Jantung`:`Heart Rate History`}</span>
              <strong class="tabular">${X.heartRateHistory.averageBpm===null?X.heartRateHistory.latestBpm===null?`—`:`${Math.round(X.heartRateHistory.latestBpm)} BPM`:`${Math.round(X.heartRateHistory.averageBpm)} BPM (${X.heartRateHistory.minBpm??`--`}–${X.heartRateHistory.maxBpm??`--`})`}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${D?`Detak Jantung Istirahat`:`Resting Heart Rate`}</span>
              <strong class="tabular">${X.restingHeartRateBpm===null?`—`:`${Math.round(X.restingHeartRateBpm)} BPM`}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">HRV (RMSSD)</span>
              <strong class="tabular">${X.hrvMs===null?`—`:`${Math.round(X.hrvMs)} ms`}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">SpO2</span>
              <strong class="tabular">${X.spo2Pct===null?`—`:`${X.spo2Pct}%`}</strong>
            </div>
          </div>
        </div>

        <!-- 2. Internal Coach Saitama Readiness Card (ONLY computed when valid recovery inputs exist) -->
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
                stroke-dasharray="${Q.toFixed(1)}" stroke-dashoffset="${at.toFixed(1)}" />
            </svg>
            <div class="fm-s5-ready-center">
              <strong class="tabular">${Z?`${Z.score}%`:`--`}</strong>
              <span>${Z?Z.score>=75?`High`:`Steady`:D?`Kosong`:`No data`}</span>
            </div>
          </div>

          <div class="fm-s5-ready-copy">
            <div class="small muted" style="font-weight:700">${D?`Kesiapan Internal Coach Saitama`:`Coach Saitama Wellness Readiness`}</div>
            ${Z?`
                  <div style="color:var(--accent);font-weight:800;font-size:15px">${g(D?Z.labelId:Z.labelEn)}</div>
                  <div class="small muted">${g(D?Z.adviceId:Z.adviceEn)}</div>
                `:`
                  <div style="font-weight:700;font-size:14px">${D?`Belum cukup data pemulihan`:`Not enough recovery data yet`}</div>
                  <div class="small muted">${D?`Catat tidur/kondisi harian atau sinkronkan Health Connect untuk melihat kesiapan latihan.`:`Log your daily sleep/check-in or sync Health Connect to compute readiness.`}</div>
                `}
          </div>
        </div>

        <!-- 3. Real Sleep Tracking & Sleep Stages Card -->
        <div class="fm-glass-card stack-sm" style="padding:14px">
          <div class="row-between" style="gap:8px;flex-wrap:wrap">
            <div>
              <div class="small muted" style="font-weight:700">${D?`Durasi & Tahap Tidur`:`Sleep Duration & Stages`}</div>
              <div class="fm-s5-sleep-val tabular">
                <span style="color:#00E5FF">${d(`moon`,18)}</span>
                <strong>${g(C(X.sleepDurationHours))}</strong>
              </div>
            </div>
            <span class="small muted">${X.sleepSource===`health_connect`?`Health Connect`:X.sleepSource===`manual`?D?`Catatan Manual`:`Manual Log`:D?`Belum ada data tidur`:`No sleep data`}</span>
          </div>
          ${function(e,t){if(!e||e.actualSleepMinutes<=0)return`<div class="small muted">${t?`Tahapan tidur (Deep/Light/REM) belum tersedia dari Health Connect.`:`Sleep stages (Deep/Light/REM) not yet available from Health Connect.`}</div>`;let n=Math.max(1,e.deepMinutes+e.lightMinutes+e.remMinutes+e.awakeMinutes),r=e=>Math.max(0,Math.round(e/n*100));return`
    <div class="stack-sm">
      <div style="display:flex;height:10px;border-radius:999px;overflow:hidden;gap:2px;background:var(--surface-alt)">
        <div style="width:${r(e.deepMinutes)}%;background:#6366f1" title="Deep"></div>
        <div style="width:${r(e.remMinutes)}%;background:#00e5ff" title="REM"></div>
        <div style="width:${r(e.lightMinutes)}%;background:#38bdf8" title="Light"></div>
        <div style="width:${r(e.awakeMinutes)}%;background:#f59e0b" title="Awake"></div>
      </div>
      <div class="small muted tabular" style="display:flex;flex-wrap:wrap;gap:8px">
        <span>Deep ${Math.round(e.deepMinutes)}m</span>
        <span>REM ${Math.round(e.remMinutes)}m</span>
        <span>Light ${Math.round(e.lightMinutes)}m</span>
        <span>${t?`Terjaga`:`Awake`} ${Math.round(e.awakeMinutes)}m</span>
      </div>
    </div>
  `}(X.sleepStages,D)}
        </div>

        <!-- 4. Weekly Trend 2-Column Card (Strictly from real logs; '—' when missing) -->
        <div class="fm-s5-week-grid">
          <div class="fm-glass-card fm-s5-week-bars">
            <div class="small" style="font-weight:700;margin-bottom:10px">${D?`Tren Tidur 7 Hari`:`Weekly Sleep Trend`}</div>
            <div class="fm-s5-pills-row">
              ${nn.map((e,t)=>`
                    <div class="fm-s5-pill-col">
                      <div class="fm-s5-pill-track"><div class="fm-s5-pill-fill" style="height:${X.weeklyDayBars[t]?.pct??0}%"></div></div>
                      <span>${e}</span>
                    </div>
                  `).join(``)}
            </div>
          </div>
          <div class="fm-glass-card fm-s5-week-avg">
            <div class="row-between small" style="font-weight:700;margin-bottom:6px">
              <span>${D?`7 Hari`:`7 Days`}</span><span>›</span>
            </div>
            <div class="fm-s5-avg-line"><span>${D?`Rata-rata Tidur`:`Avg. Sleep`}</span><strong class="tabular">${g(C(X.weeklySleepAvgHours))}</strong></div>
            <div class="fm-s5-avg-line"><span>HRV</span><strong class="tabular">${X.weeklyHrvAvgMs===null?`—`:`${Math.round(X.weeklyHrvAvgMs)} ms`}</strong></div>
            <div class="fm-s5-avg-line"><span>${D?`Pemulihan Otot`:`Muscle Rec.`}</span><strong class="tabular">${et===null?`—`:`${et}%`}</strong></div>
          </div>
        </div>

        <!-- 5. 3D Muscle Activation & Fatigue Heatmap -->
        ${function(e){let t=W()===`id`,n=w(e.workoutHistory),r=n.filter(e=>e.status===`fresh`).length,i=[`quads`,`glutes`,`hamstrings`,`core`].map(e=>{let r=n.find(t=>t.id===e),i=r?t?r.labelId:r.labelEn:e,a=r?r.recoveryPct<100?100-r.recoveryPct+35:86:78,R=Math.min(96,Math.max(58,a));return`
        <div class="row-between small tabular">
          <span style="font-weight:700">${g(i)}</span>
          <strong style="color:var(--accent)">${R}%</strong>
        </div>
      `}).join(``),a=n.map(e=>`
        <div class="recovery-tile ${e.status===`fresh`?`is-fresh`:e.status===`recovering`?`is-recovering`:`is-fatigued`}">
          <div class="row-between">
            <span class="recovery-name">${g(t?e.labelId:e.labelEn)}</span>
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
            <div class="stack-sm" style="gap:4px">${i}</div>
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

      <div class="recovery-grid">${a}</div>
    </div>
  `}(E)}

        <!-- 6. Couple Challenge & Partner Nudge -->
        ${function(e,t,n,r,i,a,R){if(!n)return``;if(!t)return`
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
    `;if(!e)return``;let S=Math.min(100,Math.round(e.team.combinedWorkoutsThisWeek/Math.max(2,a)*100)),T=e.members.find(e=>!e.isCurrentUser)??null,W=(e.nudges??[]).slice(0,3),_=e.members.map((e,t)=>{let n=Math.min(100,Math.round(e.workoutsThisWeek/Math.max(1,e.weeklyGoalDays)*100));return`
        <div class="together-member-card ${e.isCurrentUser?`is-me`:``}">
          <div class="row-between">
            <div class="row" style="gap:8px">
              <span class="member-rank-pill tabular">#${t+1}</span>
              <div>
                <div style="font-weight:800;font-size:15px">
                  ${g(e.displayName)} ${e.isCurrentUser?`<span class="small accent-text">(${i?`Kamu`:`You`})</span>`:``}
                </div>
                <div class="small muted">@${g(e.username)}${e.lastActiveDateISO?` &bull; ${i?`Aktif`:`Last active`} ${g(e.lastActiveDateISO)}`:` &bull; ${i?`Siap mulai`:`Ready to start`}`}</div>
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
          <strong class="row" style="gap:6px">${d(`users`,14)} ${i?`Target Mingguan Berdua`:`Shared Weekly Goal`}</strong>
          <span class="tabular"><strong>${e.team.combinedWorkoutsThisWeek} / ${a}</strong> ${i?`sesi`:`sessions`} (${S}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${S}%;background:linear-gradient(90deg,#39FF14,#00E5FF)"></div></div>
      </div>

      <div class="stack-sm">${_}</div>

      ${T?`<div class="panel-alt stack-sm">
              <div class="small row" style="font-weight:700;gap:6px">${d(`send`,13)} ${i?`Kirim Semangat ke ${g(T.displayName)}`:`Send Nudge to ${g(T.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${g(T.id)}" data-nudge-tag="FIRE" data-nudge-msg="${i?`Ayo latihan hari ini, semangat!`:`Let's crush today's workout!`}">${d(`flame`,13)} ${i?`Ayo Latihan`:`Let's Go`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${g(T.id)}" data-nudge-tag="PRO" data-nudge-msg="${i?`Keren banget progresmu minggu ini!`:`Proud of your progress this week!`}">${d(`trophy`,13)} ${i?`Keren Banget`:`Great Job`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${g(T.id)}" data-nudge-tag="H2O" data-nudge-msg="${i?`Jangan lupa minum air & cukup protein ya!`:`Remember hydration & protein today!`}">${d(`droplet`,13)} ${i?`Minum & Protein`:`Hydrate`}</button>
              </div>
              ${R?`<div class="small accent-text">${g(R)}</div>`:``}
            </div>`:``}

      ${W.length>0?`<div class="stack-sm">
              ${W.map(e=>`<div class="nudge-pill small"><span>${d(`send`,12)} <strong>${g(e.fromDisplayName)}:</strong> ${g(e.message)}</span></div>`).join(``)}
            </div>`:``}
    </div>
  `}(ne,ie.signedIn,ie.available,N,D,dt,re)}

        <!-- 7. History & Streak Freeze -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${D?`Riwayat & Streak`:`History & Streak`}</h2>
            <div class="row" style="gap:6px">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${st?`disabled`:``}>
                ${d(`snowflake`,13)} <span>${st?D?`Freeze Terpakai`:`Freeze Used`:`Streak Freeze`}</span>
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${M?D?`Tutup`:`Hide`:D?`Semua`:`All`}</button>
            </div>
          </div>
          <div class="goal-strip">${lt}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${D?`Latihan`:`Workouts`}: <strong class="tabular">${q}</strong></span>
            <span>Kcal: <strong class="tabular">${ae}</strong></span>
            <span>${D?`Menit`:`Mins`}: <strong class="tabular">${oe}</strong></span>
            <span>AI Form: <strong class="tabular">${U.formAccuracyPct===null?`--`:`${U.formAccuracyPct}%`}</strong></span>
          </div>
          ${M?`<div class="stack-sm" style="margin-top:6px">
                  ${E.workoutHistory.length>0?E.workoutHistory.slice(0,15).map(e=>`<div class="panel-alt row-between small" style="gap:8px;flex-wrap:wrap">
                                <div>
                                  <strong>${g(e.title)}</strong>
                                  <div class="muted tabular">${g(e.dateISO)} &bull; ${Math.round(e.durationSec/60)} ${D?`mnt`:`min`} &bull; ${e.kcal} kcal${e.heartRateAverage?` &bull; Avg ${e.heartRateAverage} BPM${e.heartRateMaximum?` (Max ${e.heartRateMaximum})`:``}`:``}</div>
                                </div>
                                <span class="tabular muted">${e.cameraValidReps} ${D?`benar`:`clean`} / ${e.cameraRejectedReps} ${D?`salah`:`fault`}</span>
                              </div>`).join(``):`<p class="small muted" style="margin:0">${D?`Belum ada latihan selesai tercatat.`:`No completed workouts logged yet.`}</p>`}
                </div>`:``}
        </div>

        <!-- 8. Healthy Achievement Badges -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${D?`Lencana Pencapaian Sehat`:`Healthy Achievement Badges`}</div>
              <h2 style="margin:2px 0 0">${tn}/${en.length} ${D?`Terbuka`:`Unlocked`}</h2>
            </div>
          </div>
          <div class="badge-grid">
            ${en.map(e=>`
                  <div class="badge-tile ${e.unlocked?`is-unlocked`:`is-locked`}">
                    <div class="badge-icon">${d(e.icon||`trophy`,20)}</div>
                    <div class="badge-title">${g(D?e.titleId:e.titleEn)}</div>
                    <div class="badge-desc">${g(D?e.descId:e.descEn)}</div>
                  </div>
                `).join(``)}
          </div>
        </div>

        <!-- 9. PRs, Spinlock Calculator, Weight, BMI, Saitama 2027 Goal & Charts -->
        ${function(e){let n=W()===`id`,r=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`].map(n=>{let r=e.profile.workingWeightsKg[n]??0,i=T(r,10);return`
        <tr>
          <td>${g(t[n].name)}</td>
          <td class="tabular nowrap"><strong>${r} kg</strong></td>
          <td class="tabular nowrap accent-text"><strong>${i} kg</strong></td>
        </tr>
      `}).join(``);return`
    <div class="fm-glass-card stack-sm" style="padding:16px">
      <div class="row-between">
        <div>
          <div class="kicker" style="margin:0">${n?`Rekor Pribadi & Estimasi 1RM (Epley)`:`Personal Records & Est. 1RM (Epley)`}</div>
          <h2 style="margin:2px 0 0">${n?`Kekuatan Dumbbell`:`Dumbbell Strength PRs`}</h2>
        </div>
        <span class="fm-chip-cyan">${d(`dumbbell`,12)} per DB</span>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>${n?`Gerakan`:`Exercise`}</th>
              <th>${n?`Beban Kerja`:`Working`}</th>
              <th>Est. 1RM</th>
            </tr>
          </thead>
          <tbody>${r}</tbody>
        </table>
      </div>
    </div>
  `}(E)}
        <div id="spinlock-calc-host"></div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${D?`Berat Badan`:`Weight`}</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">${D?`Catat`:`Log`}</button>
          </div>
          ${A?`<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${J}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">${D?`Simpan kg`:`Save kg`}</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">${D?`Batal`:`Cancel`}</button>
                </div>`:``}
          <div class="row-between">
            <div>
              <div class="small muted">${D?`Saat Ini`:`Current`}</div>
              <div class="kpi-value tabular">${J.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>${D?`Tertinggi`:`Heaviest`}: <strong>${se.toFixed(1)} kg</strong></div>
              <div>${D?`Terendah`:`Lightest`}: <strong>${ce.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${function(e,t){let n=e.length>0?e.slice(-10):[{dateISO:W()===`id`?`Hari Ini`:`Today`,weightKg:t,updatedAtISO:``}],r=n.map(e=>e.weightKg),i=Math.floor(Math.min(...r)-1),a=Math.ceil(Math.max(...r)+1),R=Math.max(1,a-i),S=n.map((e,t)=>({x:n.length===1?240:34+t/(n.length-1)*412,y:108-(e.weightKg-i)/R*92,label:e.dateISO.length>=10?e.dateISO.slice(5):e.dateISO,kg:e.weightKg})),T=S.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `),_=S.map(e=>`
      <circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${e.x.toFixed(1)}" y="${(e.y-7).toFixed(1)}" text-anchor="middle" class="chart-val">${e.kg.toFixed(1)}</text>
      <text x="${e.x.toFixed(1)}" y="125" text-anchor="middle" class="chart-lbl">${g(e.label)}</text>
    `).join(``);return`
    <svg viewBox="0 0 460 130" class="trend-svg" aria-label="Weight history chart">
      <line x1="34" y1="108" x2="446" y2="108" class="chart-axis" />
      <text x="29" y="21" text-anchor="end" class="chart-lbl">${a}</text>
      <text x="29" y="108" text-anchor="end" class="chart-lbl">${i}</text>
      ${n.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${T}" />`:``}
      ${_}
    </svg>
  `}(E.weightLogs,J)}
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">${D?`Ubah`:`Edit`}</button>
          </div>
          ${m?`<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">${D?`Tinggi (cm)`:`Height (cm)`}</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${E.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">${D?`Berat (kg)`:`Weight (kg)`}</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${J}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">${D?`Simpan`:`Save`}</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">${D?`Batal`:`Cancel`}</button>
                  </div>
                </div>`:``}
          <div class="row-between">
            <div class="kpi-value tabular">${Y.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${g(Y.label)}</div>
          </div>
          <div class="bmi-scale-wrap">
            <div class="bmi-marker" style="left:${le.toFixed(1)}%"></div>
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
            <h2 style="margin:0">${D?`Target Saitama Des 2027`:`December 2027 Saitama Goal`} (${U.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${v(D?`Push-up`:`Push-ups`,U.bestPushupsSession,100,`reps`)}
            ${v(D?`Squat`:`Squats`,U.bestSquatsSession,100,`reps`)}
            ${v(D?`Sit-up`:`Sit-ups`,U.bestSitupsSession,100,`reps`)}
            ${v(D?`Lari 10 km`:`10 km Run`,U.longestRunKm,10,`km`)}
          </div>
          <hr class="divider" />
          <h3>${D?`Saran Pelatih AI`:`Actionable Insights`}</h3>
          <ul class="clean-list">
            ${U.coachingInsights.map(e=>`<li>${g(e)}</li>`).join(``)}
          </ul>
        </div>

        <div class="grid-2">
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${D?`Sesi Mingguan`:`Weekly Sessions`}</h3>
            ${f(U.weeklySeries,`adherence`)}
          </div>
          <div class="fm-glass-card stack-sm" style="padding:14px">
            <h3>${D?`Jarak Lari (km)`:`Weekly Run (km)`}</h3>
            ${f(U.weeklySeries,`running`)}
          </div>
        </div>

        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0">${D?`Progres Beban Dumbbell`:`Dumbbell Strength Progression`}</h2>
            <span class="small muted">${D?`Maks`:`Cap`} ${E.profile.maxDumbbellKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>${D?`Gerakan`:`Lift`}</th><th>${D?`Beban`:`Weight`}</th><th>${D?`Target`:`Next`}</th><th>${D?`Maks`:`Cap`}</th></tr>
              </thead>
              <tbody>
                ${U.strengthRows.map(e=>`
                    <tr>
                      <td>${g(e.name)}</td>
                      <td class="tabular nowrap"><strong>${e.currentKg} kg</strong></td>
                      <td class="tabular nowrap muted">${e.atCap?`Tempo/Pause`:`${e.nextKg} kg`}</td>
                      <td class="tabular nowrap">${e.pctOfCap}%</td>
                    </tr>`).join(``)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;let an=y.querySelector(`#spinlock-calc-host`);an&&s(an,E.profile.workingWeightsKg.floor_press||10),K();for(let e of y.querySelectorAll(`[data-bio-tab]`))e.addEventListener(`click`,()=>{k=e.dataset.bioTab,G()});for(let e of y.querySelectorAll(`[data-nudge-to]`))e.addEventListener(`click`,async()=>{let t=e.dataset.nudgeTo??``,n=e.dataset.nudgeMsg??``,r=e.dataset.nudgeTag??`GO`;if(!t||!n)return;let i=await E.syncClient.sendPartnerNudge(t,n,r);re=i.ok?D?`Semangat terkirim ke pasangan!`:`Nudge sent to partner!`:i.error??(D?`Gagal mengirim.`:`Failed to send.`),await l(),G()});y.querySelector(`#btn-streak-freeze`)?.addEventListener(`click`,async()=>{if(st)return;let e={...E.profile,streakFreezesUsedWeekISO:ot};await E.store.saveProfile(e),await E.store.saveDayLog({dateISO:E.todayISO,planWeek:E.prescribedToday.planWeek,dayType:E.prescribedToday.dayType,status:`completed_minimum`,reducedModeUsed:!0,minimumModeUsed:!0,setLogs:E.dayLogs[E.todayISO]?.setLogs??[],progressionMessages:[],notes:`Streak Freeze (Recovery Day)`,updatedAtISO:new Date().toISOString()}),await E.refreshState(!0),G()}),y.querySelector(`#btn-toggle-history`)?.addEventListener(`click`,()=>{M=!M,G()}),y.querySelector(`#btn-toggle-weight`)?.addEventListener(`click`,()=>{A=!A,G()}),y.querySelector(`#btn-cancel-weight`)?.addEventListener(`click`,()=>{A=!1,G()}),y.querySelector(`#btn-save-weight`)?.addEventListener(`click`,async()=>{let e=Number(y.querySelector(`#input-log-weight`)?.value??0);if(e>=30&&e<=250){let t=Math.round(e*10)/10;await E.store.saveWeight({dateISO:E.todayISO,weightKg:t,updatedAtISO:new Date().toISOString()}),await E.store.saveProfile({...E.profile,weightKg:t}),await E.refreshState(!0),A=!1,G()}}),y.querySelector(`#btn-toggle-bmi`)?.addEventListener(`click`,()=>{m=!m,G()}),y.querySelector(`#btn-cancel-bmi`)?.addEventListener(`click`,()=>{m=!1,G()}),y.querySelector(`#btn-save-bmi`)?.addEventListener(`click`,async()=>{let e=Number(y.querySelector(`#bmi-height`)?.value??E.profile.heightCm),t=Number(y.querySelector(`#bmi-weight`)?.value??J);if(e>=100&&e<=230&&t>=30&&t<=250){let n=Math.round(t*10)/10;await E.store.saveWeight({dateISO:E.todayISO,weightKg:n,updatedAtISO:new Date().toISOString()}),await E.store.saveProfile({...E.profile,heightCm:Math.round(e),weightKg:n}),await E.refreshState(!0),m=!1,G()}})};function K(){y.querySelector(`#tab-dashboard`)?.addEventListener(`click`,()=>{V(),H(),L=!1,O=`dashboard`,G()}),y.querySelector(`#tab-companion`)?.addEventListener(`click`,()=>{O=`companion`,G()}),y.querySelector(`#tab-report`)?.addEventListener(`click`,()=>{V(),H(),L=!1,O=`report`,G()}),y.querySelector(`#btn-bio-devices`)?.addEventListener(`click`,()=>{V(),H(),E.navigate(`devices`)}),y.querySelector(`#btn-together-signin`)?.addEventListener(`click`,()=>E.navigate(`settings`)),y.querySelector(`#btn-refresh-together`)?.addEventListener(`click`,()=>{l()})}G(),l()}export{E as renderInsightsView};
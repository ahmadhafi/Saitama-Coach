import{A as e,D as t,E as n,L as r,N as i,O as a,a as o,d as s,f as c,h as l,j,l as d,m as f,w,y as m}from"./index-BRhR8Iy2.js";import{n as h,t as g}from"./gpx-B7IjeHes.js";var _=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`];function v(e,t=10){let n=t,i=2,a=()=>{let t=r()===`id`,o=s(n,i),c=o.platesPerSideKg.length>0?o.platesPerSideKg.map(e=>`<span class="plate-pill tabular">${e} kg</span>`).join(``):`<span class="small muted">${t?`Batang kosong saja`:`Empty bar only`}</span>`;e.innerHTML=`
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${t?`Alat Bantu Dumbbell Rumah`:`Home Dumbbell Helper`}</div>
            <h2 style="margin:0">${t?`Kalkulator Piringan Spinlock`:`Spinlock Plate Calculator`}</h2>
          </div>
          <span class="pro-badge-soft tabular">${o.actualKg} kg / DB</span>
        </div>

        <div class="grid-2">
          <div class="field">
            <label for="calc-target-kg">${t?`Target Berat (kg per dumbbell)`:`Target per Dumbbell (kg)`}</label>
            <input id="calc-target-kg" class="input tabular" type="number" step="0.5" min="2" max="50" value="${n}" />
          </div>
          <div class="field">
            <label for="calc-bar-kg">${t?`Berat Stik + Pengunci (kg)`:`Bar + Collars (kg)`}</label>
            <select id="calc-bar-kg" class="select">
              <option value="1.5" ${i===1.5?`selected`:``}>1.5 kg</option>
              <option value="2" ${i===2?`selected`:``}>2.0 kg (${t?`Standar`:`Standard`})</option>
              <option value="2.5" ${i===2.5?`selected`:``}>2.5 kg</option>
            </select>
          </div>
        </div>

        <div class="panel-alt stack-sm">
          <div class="small muted">${t?`Pasang di MASING-MASING sisi (kiri & kanan):`:`Load on EACH side (left & right):`}</div>
          <div class="row" style="flex-wrap:wrap;gap:6px">${c}</div>
          ${o.diffKg>.05?`<div class="small muted">${t?`Terdekat: ${o.actualKg} kg (selisih ${o.diffKg} kg)`:`Closest match: ${o.actualKg} kg (diff ${o.diffKg} kg)`}</div>`:``}
        </div>
      </div>
    `,e.querySelector(`#calc-target-kg`)?.addEventListener(`change`,e=>{n=Math.max(2,Math.min(50,Number(e.currentTarget.value||10))),a()}),e.querySelector(`#calc-bar-kg`)?.addEventListener(`change`,e=>{i=Number(e.currentTarget.value||2),a()})};a()}function y(e,t,n,r){let i=Math.min(100,Math.round(t/n*100));return`
    <div class="progress-item">
      <div class="row-between small">
        <strong>${m(e)}</strong>
        <span class="tabular muted">${t} / ${n} ${m(r)} (${i}%)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${i}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${i}%"></div>
      </div>
    </div>
  `}function b(e,t){let n=442/Math.max(1,e.length),r=Math.max(14,n*.56),i=t===`adherence`?5:Math.max(5,Math.ceil(Math.max(...e.map(e=>e.runKm),0)/5)*5);return`
    <svg viewBox="0 0 480 136" class="trend-svg">
      <line x1="28" y1="114" x2="472" y2="114" class="chart-axis" />
      <text x="24" y="18" text-anchor="end" class="chart-lbl">${i}</text>
      <text x="24" y="114" text-anchor="end" class="chart-lbl">0</text>
      ${e.map((e,a)=>{let o=t===`adherence`?e.completedSessions:e.runKm,s=Math.max(o>0?4:0,o/i*102),c=28+a*n+(n-r)*.5,l=114-s,j=t===`adherence`?String(o):o>0?o.toFixed(1):`0`;return`
        <g>
          <rect x="${c.toFixed(1)}" y="${l.toFixed(1)}" width="${r.toFixed(1)}" height="${s.toFixed(1)}" class="chart-bar" />
          <text x="${(c+r/2).toFixed(1)}" y="${(l-4).toFixed(1)}" text-anchor="middle" class="chart-val">${j}</text>
          <text x="${(c+r/2).toFixed(1)}" y="131" text-anchor="middle" class="chart-lbl">${m(e.label)}</text>
        </g>
      `}).join(``)}
    </svg>
  `}function x(s,x,S=`dashboard`){let C=S,p=!1,T=!1,E=!1,D=null,O=!1,k=``,A=async()=>{let e=x.syncClient.getStatus();if(!e.available||!e.signedIn)return;O=!0;let t=await x.syncClient.fetchLeaderboard(x.todayISO);O=!1,t&&(D=t,u())},u=()=>{let S=r()===`id`,N=function(e){let{profile:t,dayLogs:r,runs:o,todayISO:s}=e,c=Object.values(r).sort((e,t)=>e.dateISO.localeCompare(t.dateISO)),l=0,j=0,d=0,f=0,w=0,m=0,g=t.baseline?.maxPushups??0,v=t.baseline?.maxSquats??0,y=t.baseline?.maxSitups??0;for(let e of c){e.status===`completed`?l+=1:e.status===`completed_minimum`?(l+=1,j+=1):e.status===`missed`&&(d+=1);let t=0,n=0,r=0;for(let i of e.setLogs)m+=1,i.loggedVia===`camera`&&(f+=i.actualReps,w+=i.rejectedReps),i.exerciseId===`pushup`&&(t+=i.actualReps),i.exerciseId===`squat`&&(n+=i.actualReps),i.exerciseId===`situp`&&(r+=i.actualReps);t>g&&(g=t),n>v&&(v=n),r>y&&(y=r)}let b=0;for(let e=c.length-1;e>=0;--e){let t=c[e];if(t.status!==`rest`){if(t.status===`completed`||t.status===`completed_minimum`)b+=1;else if(t.status===`missed`)break}}let x=l+d,S=x>0?Math.round(l/x*100):100,C=f+w,p=C>0?Math.round(f/C*100):null,T=o.length,E=Math.round(o.reduce((e,t)=>e+t.actualKm,0)*100)/100,D=o.reduce((e,t)=>e+t.durationSec,0),O=o.length>0?Math.round(Math.max(...o.map(e=>e.actualKm))*100)/100:0,k=E>0&&D>0?Math.round(D/E):0,A=Math.min(1,g/100),u=Math.min(1,v/100),M=Math.min(1,y/100),N=Math.min(1,O/10),P=Math.round((A+u+M+N)/4*100),F=_.map(e=>{let n=t.workingWeightsKg[e]??0,r=t.maxDumbbellKg,a=n>=r,o=a?r:Math.min(r,Math.round((n+t.dumbbellIncrementKg)*100)/100);return{exerciseId:e,name:i[e].name,currentKg:n,maxKg:r,pctOfCap:r>0?Math.min(100,Math.round(n/r*100)):0,nextKg:o,atCap:a}}),I=a(s),L=[];for(let e=7;e>=0;--e){let t=n(I,-e*7),i=n(t,6),a=0,s=0;for(let e=0;e<7;e+=1){let i=r[n(t,e)];i&&(i.status===`completed`||i.status===`completed_minimum`?a+=1:i.status===`missed`&&(s+=1))}let c=Math.round(o.filter(e=>e.dateISO>=t&&e.dateISO<=i).reduce((e,t)=>e+t.actualKm,0)*10)/10;L.push({weekStartISO:t,label:t.slice(5),completedSessions:a,missedSessions:s,runKm:c})}let R=[];l===0&&T===0?R.push(`Log your first camera session or run to populate adherence streaks, form accuracy, and weekly volume charts.`):R.push(`Adherence is ${S}% (${l} completed${j>0?`, ${j} min-mode`:``}, ${d} missed). Current streak: ${b} session(s).`),p!==null&&(p>=85?R.push(`Camera form accuracy is strong at ${p}% (${f} clean reps, ${w} uncounted faults).`):R.push(`Form focus needed: ${p}% clean reps (${w} uncounted faults). Slow the lowering phase and match the Lead-by-Example target guide.`));let z=Math.max(0,Math.round((10-O)*10)/10);O>=10?R.push(`10 km distance milestone achieved (longest logged run: ${O.toFixed(1)} km).`):R.push(`Longest run is ${O.toFixed(1)} km — ${z.toFixed(1)} km left to reach the 10 km December 2027 benchmark.`);let B=Math.min(g,v,y),V=B===g?`Push-ups`:B===v?`Squats`:`Sit-ups`;return R.push(`Current bodyweight bottleneck: ${V} (best session/baseline: ${B}/100 reps).`),{bestPushupsSession:g,bestSquatsSession:v,bestSitupsSession:y,longestRunKm:O,goalReadinessPct:P,totalCompleted:l,totalMinimum:j,totalMissed:d,adherencePct:S,currentStreakDays:b,totalCameraValidReps:f,totalCameraRejectedReps:w,formAccuracyPct:p,totalLoggedSets:m,totalRuns:T,totalRunKm:E,avgPaceSecPerKm:k,avgPaceLabel:h(k),strengthRows:F,weeklySeries:L,coachingInsights:R}}({profile:x.profile,dayLogs:x.dayLogs,runs:x.runs,todayISO:x.todayISO}),P=x.syncClient.getStatus(),F=Math.max(N.totalCompleted,x.workoutHistory.length),I=x.workoutHistory.reduce((e,t)=>e+t.kcal,0)+Math.round(N.totalRunKm*60),L=Math.round(x.workoutHistory.reduce((e,t)=>e+t.durationSec,0)/60)+Math.round(x.runs.reduce((e,t)=>e+t.durationSec,0)/60),R=x.weightLogs.length>0?x.weightLogs[x.weightLogs.length-1].weightKg:x.profile.weightKg??68,z=x.weightLogs.length>0?Math.max(...x.weightLogs.map(e=>e.weightKg)):R,B=x.weightLogs.length>0?Math.min(...x.weightLogs.map(e=>e.weightKg)):R,V=w(R,x.profile.heightCm),H=Math.max(2,Math.min(98,(V.bmi-15)/25*100)),U=a(x.todayISO),W=x.profile.streakFreezesUsedWeekISO===U,G=S?[`S`,`S`,`R`,`K`,`J`,`S`,`M`]:[`M`,`T`,`W`,`T`,`F`,`S`,`S`],K=Array.from({length:7},(e,t)=>{let r=n(U,t),i=Number(r.slice(8,10)),a=x.dayLogs[r],o=a?.status===`completed`||a?.status===`completed_minimum`||x.workoutHistory.some(e=>e.dateISO===r),s=r===x.todayISO;return`
        <div class="goal-day-cell">
          <span class="small muted">${G[t]}</span>
          <div class="goal-day-circle ${o?`is-done`:``} ${s?`is-today`:``}">${i}</div>
        </div>
      `}).join(``),q=x.wellnessLogs[x.todayISO]??null,J=o(x.profile,R,F>0),Y=d(q),ee=x.workoutHistory.reduce((e,t)=>e+t.cameraValidReps,0),X=x.profile.coupleWeeklyGoal??8,Z=c({totalWorkouts:F,streakDays:N.currentStreakDays,totalCameraValidReps:ee,formAccuracyPct:N.formAccuracyPct,customCount:(x.profile.customPrograms??[]).length,waterHitToday:Y.waterMl>=J.waterMl,proteinHitToday:Y.proteinG>=J.proteinG,coupleCombinedWeek:D?.team.combinedWorkoutsThisWeek??0,coupleGoal:X}),te=Z.filter(e=>e.unlocked).length,Q=`
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${S?`Laporan & Wawasan Progres`:`Report & Progress Insights`}</div>
            <h1 style="margin:0">${S?`Laporan`:`Report`}</h1>
          </div>
          <div class="row">
            <button id="tab-dashboard" class="btn btn-sm btn-pill ${C===`dashboard`?`btn-active`:``}">${S?`Ringkasan`:`Dashboard`}</button>
            <button id="tab-report" class="btn btn-sm btn-pill ${C===`report`?`btn-active`:``}">${S?`Laporan Mingguan`:`Sunday Report`}</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>${S?`Akun`:`Account`}: <strong>${P.available?P.signedIn&&P.user?`${m(P.user.displayName)} (@${m(P.user.username)})`:S?`Belum masuk — Masuk di Pengaturan`:`Not signed in — Sign in in Settings`:S?`Penyimpanan Lokal Perangkat`:`Local Device Storage`}</strong></span>
          ${P.available&&P.signedIn?`<button id="btn-sync-now" class="btn btn-sm btn-pill">${S?`Sinkron`:`Sync Now`}</button>`:`<button id="btn-open-sync-settings" class="btn btn-sm btn-pill">${S?`Akun`:`Account`}</button>`}
        </div>
      </div>
    `;if(C===`report`){let r=function(r){let{referenceDateISO:i,profile:o,dayLogs:s,runs:c,weekStates:l}=r,d=a(i),f=n(d,6),w=l.get(d),m=0,_=0,v=0,y=0,b=0,x=0,S=0,C=0,p=[],T=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`];for(let r=0;r<7;r+=1){let a=n(d,r),o=j(a).getUTCDay(),c=t(o),l=`${T[o]} ${a.slice(5)}`,f=s[a];if(e(c)&&(y+=1),!e(c))p.push(`- ${l}: Rest`);else if(!f)p.push(`- ${l}: ${a<i?`Missed`:`Pending`}`),a<i&&a>=`2027-01-04`&&(v+=1);else{if(f.status===`missed`)v+=1,p.push(`- ${l}: Missed`);else if(f.status===`completed_minimum`)m+=1,_+=1,p.push(`- ${l}: Completed (10-min minimum)`);else if(f.status===`completed`){m+=1;let e=f.reducedModeUsed?` [Reduced Mode]`:``;p.push(`- ${l}: Completed${e}`)}else p.push(`- ${l}: Rest`);for(let e of f.setLogs)e.exerciseId===`pushup`&&(b+=e.actualReps),e.exerciseId===`squat`&&(x+=e.actualReps),e.exerciseId===`situp`&&(S+=e.actualReps),C+=e.rejectedReps}}let E=c.filter(e=>e.dateISO>=d&&e.dateISO<=f),D=Math.round(E.reduce((e,t)=>e+t.actualKm,0)*100)/100,O=E.reduce((e,t)=>e+t.durationSec,0),k=D>0&&O>0?O/D:0,A=w?.planWeek??0,u=!!(w?.repeatedNextWeek||v>=2),M=[`SAITAMA PROJECT — WEEKLY REPORT`,`Week: ${d} to ${f}${A>0?` (Plan Week ${A}/52)`:` (Pre-Start)`}`,`Adherence: ${m}/${y} sessions completed${_>0?` (${_} min-mode)`:``}, ${v} missed`,`Next Week Rule: ${u?`REPEAT current week (>= 2 misses)`:`Advance to next week`}`,``,`Sessions:`,...p,``,`Running: ${D.toFixed(2)} km across ${E.length} run(s)${O>0?` | ${g(O)} @ ${h(k)}`:``}`,`Bodyweight Totals: ${b} push-ups | ${x} squats | ${S} sit-ups`,`Form Coach Rejections (uncounted faults): ${C}`,`Current Dumbbell Cap/Step: max ${o.maxDumbbellKg} kg, step ${o.dumbbellIncrementKg} kg`];return{weekStartISO:d,weekEndISO:f,planWeek:A,completedCount:m,minimumCount:_,missedCount:v,plannedTrainingDays:y,repeatedNextWeek:u,totalRunKm:D,totalPushups:b,totalSquats:x,totalSitups:S,rejectedCameraReps:C,text:M.join(`
`)}}({referenceDateISO:x.todayISO,profile:x.profile,dayLogs:x.dayLogs,runs:x.runs,weekStates:x.weekStates});s.innerHTML=`
        <div class="stack">
          ${Q}
          <div class="panel stack-sm">
            <div class="row-between">
              <div>
                <div class="kicker">${S?`Ringkasan Mingguan Siap Bagikan`:`Shareable Sunday Summary`}</div>
                <h2>${S?`Minggu`:`Week`} ${r.weekStartISO} — ${r.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${S?`Bagikan`:`Share Report`}</button>
                <button id="btn-copy-report" class="btn btn-sm">${S?`Salin Teks`:`Copy Text`}</button>
              </div>
            </div>
            <pre class="pre-report">${m(r.text)}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `,M();let i=s.querySelector(`#report-status`);s.querySelector(`#btn-copy-report`)?.addEventListener(`click`,async()=>{try{await navigator.clipboard.writeText(r.text),i&&(i.textContent=S?`Laporan disalin ke clipboard.`:`Report copied to clipboard.`)}catch{i&&(i.textContent=S?`Salin teks di atas secara manual.`:`Select and copy the text above manually.`)}}),s.querySelector(`#btn-share-report`)?.addEventListener(`click`,async()=>{if(navigator.share)try{await navigator.share({title:`Saitama Coach Report (${r.weekStartISO})`,text:r.text}),i&&(i.textContent=S?`Laporan dibagikan.`:`Report shared.`);return}catch{}try{await navigator.clipboard.writeText(r.text),i&&(i.textContent=S?`Teks laporan disalin.`:`Copied report text to clipboard.`)}catch{i&&(i.textContent=S?`Salin teks di atas untuk dibagikan.`:`Select and copy the text above to share.`)}});return}s.innerHTML=`
      <div class="stack">
        ${Q}

        ${function(e,t,n,r,i,a,o){if(!n)return``;if(!t)return`
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${i?`Latihan Bersama — Progres Tim`:`Together — Overall Progress`}</div>
            <h2 style="margin:0">${i?`Saling Semangati`:`Push Each Other`}</h2>
          </div>
          <button id="btn-together-signin" class="btn btn-primary btn-sm">${i?`Masuk`:`Sign In`}</button>
        </div>
        <p class="small muted" style="margin:0">${i?`Masuk dengan akun masing-masing agar progres mingguan, streak, dan target kalian tampil berdampingan.`:`Sign in with your own account so both of you see each other's weekly sessions, streaks, and Saitama goal progress side by side.`}</p>
      </div>
    `;if(r&&!e)return`
      <div class="panel stack-sm">
        <div class="kicker">${i?`Latihan Bersama`:`Together — Overall Progress`}</div>
        <p class="small muted" style="margin:0">${i?`Memuat progres pasangan...`:`Loading partner progress...`}</p>
      </div>
    `;if(!e)return``;let s=Math.min(100,Math.round(e.team.combinedWorkoutsThisWeek/Math.max(2,a)*100)),c=e.members.find(e=>!e.isCurrentUser)??null,l=(e.nudges??[]).slice(0,3),j=e.members.map((e,t)=>{let n=Math.min(100,Math.round(e.workoutsThisWeek/Math.max(1,e.weeklyGoalDays)*100));return`
        <div class="together-member-card ${e.isCurrentUser?`is-me`:``}">
          <div class="row-between">
            <div class="row" style="gap:8px">
              <span class="member-rank-pill tabular">#${t+1}</span>
              <div>
                <div style="font-weight:800;font-size:15px">
                  ${m(e.displayName)} ${e.isCurrentUser?`<span class="small accent-text">(${i?`Kamu`:`You`})</span>`:``}
                </div>
                <div class="small muted">@${m(e.username)}${e.lastActiveDateISO?` &bull; ${i?`Aktif`:`Last active`} ${m(e.lastActiveDateISO)}`:` &bull; ${i?`Siap mulai`:`Ready to start`}`}</div>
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
          ${e.lastWorkoutTitle?`<div class="small muted" style="margin-top:4px">${i?`Terakhir`:`Latest`}: ${m(e.lastWorkoutTitle)}</div>`:``}
        </div>
      `}).join(``);return`
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">${i?`Latihan Bersama — Tantangan Pasangan`:`Together — Couple Challenge`}</div>
          <h2 style="margin:0">${i?`Progres Tim`:`Team Progress`} (${e.team.memberCount} ${i?`Anggota`:e.team.memberCount===1?`Member`:`Members`})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${i?`Muat Ulang`:`Refresh`}</button>
      </div>

      <!-- Shared Weekly Couple Challenge Bar -->
      <div class="panel-alt stack-sm">
        <div class="row-between small">
          <strong>🤝 ${i?`Target Mingguan Berdua`:`Shared Weekly Goal`}</strong>
          <span class="tabular"><strong>${e.team.combinedWorkoutsThisWeek} / ${a}</strong> ${i?`sesi`:`sessions`} (${s}%)</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${s}%;background:linear-gradient(90deg,#1d63ff,#10b981)"></div></div>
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
        ${j}
      </div>

      ${c?`<div class="panel-alt stack-sm">
              <div class="small" style="font-weight:700">💬 ${i?`Kirim Semangat ke ${m(c.displayName)}`:`Send Nudge to ${m(c.displayName)}`}</div>
              <div class="row">
                <button class="btn btn-sm btn-pill" data-nudge-to="${m(c.id)}" data-nudge-emoji="🔥" data-nudge-msg="${i?`Ayo latihan hari ini, semangat!`:`Let's crush today's workout!`}">🔥 ${i?`Ayo Latihan!`:`Let's Go!`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${m(c.id)}" data-nudge-emoji="👏" data-nudge-msg="${i?`Keren banget progresmu minggu ini!`:`Proud of your progress this week!`}">👏 ${i?`Keren Banget!`:`High Five!`}</button>
                <button class="btn btn-sm btn-pill" data-nudge-to="${m(c.id)}" data-nudge-emoji="💧" data-nudge-msg="${i?`Jangan lupa minum air & cukup protein ya!`:`Remember hydration & protein today!`}">💧 ${i?`Ingat Minum & Protein`:`Hydrate!`}</button>
              </div>
              ${o?`<div class="small accent-text">${m(o)}</div>`:``}
            </div>`:`<p class="small muted" style="margin:2px 0 0">${i?`Ajak pasanganmu buka aplikasi dan pilih <strong>Buat Akun</strong> — progresnya & fitur kirim semangat akan tampil otomatis di sini.`:`Invite your partner to open the app and tap <strong>Create Account</strong> — shared progress & nudges will appear here automatically.`}</p>`}

      ${l.length>0?`<div class="stack-sm">
              ${l.map(e=>`<div class="nudge-pill small"><span>${m(e.emoji)} <strong>${m(e.fromDisplayName)}:</strong> ${m(e.message)}</span></div>`).join(``)}
            </div>`:``}
    </div>
  `}(D,P.signedIn,P.available,O,S,X,k)}

        <div class="panel report-top-3">
          <div class="report-top-cell">
            <div class="kpi-value tabular">${F}</div>
            <div class="small muted">${S?`Latihan`:`Workouts`}</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${I}</div>
            <div class="small muted">Kcal</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${L}</div>
            <div class="small muted">${S?`Menit`:`Minutes`}</div>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${S?`Riwayat & Streak`:`History & Streak`}</h2>
            <div class="row">
              <button id="btn-streak-freeze" class="btn btn-sm btn-pill" ${W?`disabled`:``}>
                ❄️ ${W?S?`Freeze Terpakai`:`Freeze Used`:S?`Streak Freeze (1×/mg)`:`Streak Freeze`}
              </button>
              <button id="btn-toggle-history" class="btn btn-sm">${E?S?`Tutup`:`Hide`:S?`Semua`:`All`}</button>
            </div>
          </div>
          <div class="goal-strip">${K}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${S?`Streak Hari`:`Day Streak`}: <strong class="tabular">${N.currentStreakDays}</strong></span>
            <span>${S?`Konsistensi`:`Adherence`}: <strong class="tabular">${N.adherencePct}%</strong></span>
            <span>${S?`Form AI Benar`:`AI Form Clean`}: <strong class="tabular">${N.formAccuracyPct===null?`--`:`${N.formAccuracyPct}%`}</strong></span>
          </div>
          ${E?`<div class="stack-sm" style="margin-top:6px">
                  ${x.workoutHistory.length>0?x.workoutHistory.slice(0,15).map(e=>`<div class="panel-alt row-between small">
                                <div><strong>${m(e.title)}</strong><div class="muted tabular">${m(e.dateISO)} &nbsp;|&nbsp; ${Math.round(e.durationSec/60)} ${S?`mnt`:`min`} &nbsp;|&nbsp; ${e.kcal} kcal</div></div>
                                <span class="tabular muted">${e.cameraValidReps} ${S?`benar`:`clean`} / ${e.cameraRejectedReps} ${S?`salah`:`fault`}</span>
                              </div>`).join(``):`<p class="small muted" style="margin:0">${S?`Belum ada latihan selesai tercatat.`:`No completed workouts logged yet.`}</p>`}
                </div>`:``}
        </div>

        <!-- 48-72h Muscle Recovery Heatmap -->
        ${function(e){let t=r()===`id`,n=f(e.workoutHistory),i=n.filter(e=>e.status===`fresh`).length,a=n.map(e=>`
        <div class="recovery-tile ${e.status===`fresh`?`is-fresh`:e.status===`recovering`?`is-recovering`:`is-fatigued`}">
          <div class="row-between">
            <span class="recovery-name">${m(t?e.labelId:e.labelEn)}</span>
            <span class="tabular recovery-pct">${e.recoveryPct}%</span>
          </div>
          <div class="recovery-bar-track"><div class="recovery-bar-fill" style="width:${e.recoveryPct}%"></div></div>
        </div>
      `).join(``);return`
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">${t?`Pemulihan Otot 48–72 Jam`:`48–72h Muscle Recovery Map`}</div>
          <h2 style="margin:0">${i}/12 ${t?`Otot Siap Latihan`:`Muscles Fresh`}</h2>
        </div>
        <span class="small muted">${t?`Hijau = Pulih • Merah = Istirahat`:`Green = Fresh • Red = Rest`}</span>
      </div>
      <div class="recovery-grid">${a}</div>
    </div>
  `}(x)}

        <!-- Achievement Badges -->
        <div class="panel stack-sm">
          <div class="row-between">
            <div>
              <div class="kicker">${S?`Lencana Pencapaian Sehat`:`Healthy Achievement Badges`}</div>
              <h2 style="margin:0">${te}/${Z.length} ${S?`Terbuka`:`Unlocked`}</h2>
            </div>
          </div>
          <div class="badge-grid">
            ${Z.map(e=>`
                  <div class="badge-tile ${e.unlocked?`is-unlocked`:`is-locked`}">
                    <div class="badge-icon">${e.icon}</div>
                    <div class="badge-title">${m(S?e.titleId:e.titleEn)}</div>
                    <div class="badge-desc">${m(S?e.descId:e.descEn)}</div>
                  </div>
                `).join(``)}
          </div>
        </div>

        <!-- Personal Records & Est 1RM + Spinlock Plate Calculator -->
        ${function(e){let t=r()===`id`,n=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`].map(t=>{let n=e.profile.workingWeightsKg[t]??0,r=l(n,10);return`
        <tr>
          <td>${m(i[t].name)}</td>
          <td class="tabular nowrap"><strong>${n} kg</strong></td>
          <td class="tabular nowrap accent-text"><strong>${r} kg</strong></td>
        </tr>
      `}).join(``);return`
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">${t?`Rekor Pribadi & Estimasi 1RM (Epley)`:`Personal Records & Est. 1RM (Epley)`}</div>
          <h2 style="margin:0">${t?`Kekuatan Dumbbell`:`Dumbbell Strength PRs`}</h2>
        </div>
        <span class="small muted">per dumbbell</span>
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
  `}(x)}
        <div id="spinlock-calc-host"></div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${S?`Berat Badan`:`Weight`}</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">${S?`Catat`:`Log`}</button>
          </div>
          ${p?`<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${R}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">${S?`Simpan kg`:`Save kg`}</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">${S?`Batal`:`Cancel`}</button>
                </div>`:``}
          <div class="row-between">
            <div>
              <div class="small muted">${S?`Saat Ini`:`Current`}</div>
              <div class="kpi-value tabular">${R.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>${S?`Tertinggi`:`Heaviest`}: <strong>${z.toFixed(1)} kg</strong></div>
              <div>${S?`Terendah`:`Lightest`}: <strong>${B.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${function(e,t){let n=e.length>0?e.slice(-10):[{dateISO:r()===`id`?`Hari Ini`:`Today`,weightKg:t,updatedAtISO:``}],i=n.map(e=>e.weightKg),a=Math.floor(Math.min(...i)-1),o=Math.ceil(Math.max(...i)+1),s=Math.max(1,o-a),c=n.map((e,t)=>({x:n.length===1?240:34+t/(n.length-1)*412,y:108-(e.weightKg-a)/s*92,label:e.dateISO.length>=10?e.dateISO.slice(5):e.dateISO,kg:e.weightKg})),l=c.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `),j=c.map(e=>`
      <circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${e.x.toFixed(1)}" y="${(e.y-7).toFixed(1)}" text-anchor="middle" class="chart-val">${e.kg.toFixed(1)}</text>
      <text x="${e.x.toFixed(1)}" y="125" text-anchor="middle" class="chart-lbl">${m(e.label)}</text>
    `).join(``);return`
    <svg viewBox="0 0 460 130" class="trend-svg" aria-label="Weight history chart">
      <line x1="34" y1="108" x2="446" y2="108" class="chart-axis" />
      <text x="29" y="21" text-anchor="end" class="chart-lbl">${o}</text>
      <text x="29" y="108" text-anchor="end" class="chart-lbl">${a}</text>
      ${n.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${l}" />`:``}
      ${j}
    </svg>
  `}(x.weightLogs,R)}
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">${S?`Ubah`:`Edit`}</button>
          </div>
          ${T?`<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">${S?`Tinggi (cm)`:`Height (cm)`}</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${x.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">${S?`Berat (kg)`:`Weight (kg)`}</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${R}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">${S?`Simpan`:`Save`}</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">${S?`Batal`:`Cancel`}</button>
                  </div>
                </div>`:``}
          <div class="row-between">
            <div class="kpi-value tabular">${V.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${m(V.label)}</div>
          </div>
          <div class="bmi-scale-wrap">
            <div class="bmi-marker" style="left:${H.toFixed(1)}%"></div>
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
            <span>${S?`Tinggi Badan`:`Height`}</span>
            <strong class="tabular">${x.profile.heightCm} cm</strong>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${S?`Target Saitama Des 2027`:`December 2027 Saitama Goal`} (${N.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${y(S?`Push-up (terbaik / baseline)`:`Push-ups (best session / baseline)`,N.bestPushupsSession,100,S?`rep`:`reps`)}
            ${y(S?`Squat (terbaik / baseline)`:`Squats (best session / baseline)`,N.bestSquatsSession,100,S?`rep`:`reps`)}
            ${y(S?`Sit-up (terbaik / baseline)`:`Sit-ups (best session / baseline)`,N.bestSitupsSession,100,S?`rep`:`reps`)}
            ${y(S?`Lari 10 km (jarak terjauh)`:`10 km Run (longest logged)`,N.longestRunKm,10,`km`)}
          </div>
          <hr class="divider" />
          <h3>${S?`Saran Pelatih AI`:`Actionable Insights`}</h3>
          <ul class="clean-list">
            ${N.coachingInsights.map(e=>`<li>${m(e)}</li>`).join(``)}
          </ul>
        </div>

        <div class="grid-2">
          <div class="panel stack-sm">
            <h3>${S?`Sesi Selesai Mingguan (8 Minggu)`:`Weekly Completed Sessions (8 Weeks)`}</h3>
            ${b(N.weeklySeries,`adherence`)}
          </div>
          <div class="panel stack-sm">
            <h3>${S?`Jarak Lari Mingguan (km)`:`Weekly Run Distance (km)`}</h3>
            ${b(N.weeklySeries,`running`)}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${S?`Progres Beban Dumbbell`:`Dumbbell Strength Progression`}</h2>
            <span class="small muted">${S?`Maks`:`Cap`} ${x.profile.maxDumbbellKg} kg | +${x.profile.dumbbellIncrementKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>${S?`Gerakan`:`Lift`}</th><th>${S?`Beban`:`Weight`}</th><th>${S?`Target`:`Next`}</th><th>${S?`Maks`:`Cap`}</th></tr>
              </thead>
              <tbody>
                ${N.strengthRows.map(e=>`
                    <tr>
                      <td>${m(e.name)}</td>
                      <td class="tabular nowrap"><strong>${e.currentKg} kg</strong></td>
                      <td class="tabular nowrap muted">${e.atCap?`Tempo/Pause`:`${e.nextKg} kg`}</td>
                      <td class="tabular nowrap">${e.pctOfCap}%</td>
                    </tr>`).join(``)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;let $=s.querySelector(`#spinlock-calc-host`);$&&v($,x.profile.workingWeightsKg.floor_press||10),M();for(let e of s.querySelectorAll(`[data-nudge-to]`))e.addEventListener(`click`,async()=>{let t=e.dataset.nudgeTo??``,n=e.dataset.nudgeMsg??``,r=e.dataset.nudgeEmoji??`💪`;if(!t||!n)return;let i=await x.syncClient.sendPartnerNudge(t,n,r);k=i.ok?S?`Semangat terkirim ke pasangan!`:`Nudge sent to partner!`:i.error??(S?`Gagal mengirim.`:`Failed to send.`),await A(),u()});s.querySelector(`#btn-streak-freeze`)?.addEventListener(`click`,async()=>{if(W)return;let e={...x.profile,streakFreezesUsedWeekISO:U};await x.store.saveProfile(e),await x.store.saveDayLog({dateISO:x.todayISO,planWeek:x.prescribedToday.planWeek,dayType:x.prescribedToday.dayType,status:`completed_minimum`,reducedModeUsed:!0,minimumModeUsed:!0,setLogs:x.dayLogs[x.todayISO]?.setLogs??[],progressionMessages:[],notes:`Streak Freeze (Recovery Day)`,updatedAtISO:new Date().toISOString()}),await x.refreshState(!0),u()}),s.querySelector(`#btn-toggle-history`)?.addEventListener(`click`,()=>{E=!E,u()}),s.querySelector(`#btn-toggle-weight`)?.addEventListener(`click`,()=>{p=!p,u()}),s.querySelector(`#btn-cancel-weight`)?.addEventListener(`click`,()=>{p=!1,u()}),s.querySelector(`#btn-save-weight`)?.addEventListener(`click`,async()=>{let e=Number(s.querySelector(`#input-log-weight`)?.value??0);if(e>=30&&e<=250){let t=Math.round(e*10)/10;await x.store.saveWeight({dateISO:x.todayISO,weightKg:t,updatedAtISO:new Date().toISOString()}),await x.store.saveProfile({...x.profile,weightKg:t}),await x.refreshState(!0),p=!1,u()}}),s.querySelector(`#btn-toggle-bmi`)?.addEventListener(`click`,()=>{T=!T,u()}),s.querySelector(`#btn-cancel-bmi`)?.addEventListener(`click`,()=>{T=!1,u()}),s.querySelector(`#btn-save-bmi`)?.addEventListener(`click`,async()=>{let e=Number(s.querySelector(`#bmi-height`)?.value??x.profile.heightCm),t=Number(s.querySelector(`#bmi-weight`)?.value??R);if(e>=100&&e<=230&&t>=30&&t<=250){let n=Math.round(t*10)/10;await x.store.saveWeight({dateISO:x.todayISO,weightKg:n,updatedAtISO:new Date().toISOString()}),await x.store.saveProfile({...x.profile,heightCm:Math.round(e),weightKg:n}),await x.refreshState(!0),T=!1,u()}})};function M(){s.querySelector(`#tab-dashboard`)?.addEventListener(`click`,()=>{C=`dashboard`,u()}),s.querySelector(`#tab-report`)?.addEventListener(`click`,()=>{C=`report`,u()}),s.querySelector(`#btn-open-sync-settings`)?.addEventListener(`click`,()=>{x.navigate(`settings`)}),s.querySelector(`#btn-together-signin`)?.addEventListener(`click`,()=>{x.navigate(`settings`)}),s.querySelector(`#btn-refresh-together`)?.addEventListener(`click`,()=>{A()}),s.querySelector(`#btn-sync-now`)?.addEventListener(`click`,async()=>{await x.syncClient.pullAndMerge(x.store),await x.syncClient.pushNow(x.store),await x.refreshState(!1),await A(),u()})}u(),A()}export{x as renderInsightsView};
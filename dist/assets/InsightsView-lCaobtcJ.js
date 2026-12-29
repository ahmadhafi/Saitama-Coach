import{S as e,d as t,f as n,g as r,h as i,i as a,l as o,p,v}from"./index-Di8uH-IM.js";import{n as l,t as u}from"./gpx-B7IjeHes.js";var d=[`goblet_squat`,`floor_press`,`one_arm_row`,`rdl`,`reverse_lunge`,`overhead_press`,`glute_bridge`];function f(e,t,n,r){let i=Math.min(100,Math.round(t/n*100));return`
    <div class="progress-item">
      <div class="row-between small">
        <strong>${a(e)}</strong>
        <span class="tabular muted">${t} / ${n} ${a(r)} (${i}%)</span>
      </div>
      <div class="progress-track" role="progressbar" aria-valuenow="${i}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress-fill" style="width:${i}%"></div>
      </div>
    </div>
  `}function s(e,t){let n=442/Math.max(1,e.length),r=Math.max(14,n*.56),i=t===`adherence`?5:Math.max(5,Math.ceil(Math.max(...e.map(e=>e.runKm),0)/5)*5);return`
    <svg viewBox="0 0 480 136" class="trend-svg">
      <line x1="28" y1="114" x2="472" y2="114" class="chart-axis" />
      <text x="24" y="18" text-anchor="end" class="chart-lbl">${i}</text>
      <text x="24" y="114" text-anchor="end" class="chart-lbl">0</text>
      ${e.map((e,o)=>{let p=t===`adherence`?e.completedSessions:e.runKm,v=Math.max(p>0?4:0,p/i*102),l=28+o*n+(n-r)*.5,u=114-v,d=t===`adherence`?String(p):p>0?p.toFixed(1):`0`;return`
        <g>
          <rect x="${l.toFixed(1)}" y="${u.toFixed(1)}" width="${r.toFixed(1)}" height="${v.toFixed(1)}" class="chart-bar" />
          <text x="${(l+r/2).toFixed(1)}" y="${(u-4).toFixed(1)}" text-anchor="middle" class="chart-val">${d}</text>
          <text x="${(l+r/2).toFixed(1)}" y="131" text-anchor="middle" class="chart-lbl">${a(e.label)}</text>
        </g>
      `}).join(``)}
    </svg>
  `}function m(m,h,g=`dashboard`){let _=g,c=!1,y=!1,b=!1,x=null,S=!1,C=async()=>{let e=h.syncClient.getStatus();if(!e.available||!e.signedIn)return;S=!0;let t=await h.syncClient.fetchLeaderboard(h.todayISO);S=!1,t&&(x=t,w())},w=()=>{let g=e()===`id`,C=function(e){let{profile:n,dayLogs:r,runs:i,todayISO:a}=e,o=Object.values(r).sort((e,t)=>e.dateISO.localeCompare(t.dateISO)),u=0,f=0,s=0,m=0,h=0,g=0,_=n.baseline?.maxPushups??0,c=n.baseline?.maxSquats??0,y=n.baseline?.maxSitups??0;for(let e of o){e.status===`completed`?u+=1:e.status===`completed_minimum`?(u+=1,f+=1):e.status===`missed`&&(s+=1);let t=0,n=0,r=0;for(let i of e.setLogs)g+=1,i.loggedVia===`camera`&&(m+=i.actualReps,h+=i.rejectedReps),i.exerciseId===`pushup`&&(t+=i.actualReps),i.exerciseId===`squat`&&(n+=i.actualReps),i.exerciseId===`situp`&&(r+=i.actualReps);t>_&&(_=t),n>c&&(c=n),r>y&&(y=r)}let b=0;for(let e=o.length-1;e>=0;--e){let t=o[e];if(t.status!==`rest`){if(t.status===`completed`||t.status===`completed_minimum`)b+=1;else if(t.status===`missed`)break}}let x=u+s,S=x>0?Math.round(u/x*100):100,C=m+h,w=C>0?Math.round(m/C*100):null,T=i.length,E=Math.round(i.reduce((e,t)=>e+t.actualKm,0)*100)/100,D=i.reduce((e,t)=>e+t.durationSec,0),O=i.length>0?Math.round(Math.max(...i.map(e=>e.actualKm))*100)/100:0,k=E>0&&D>0?Math.round(D/E):0,A=Math.min(1,_/100),j=Math.min(1,c/100),M=Math.min(1,y/100),N=Math.min(1,O/10),P=Math.round((A+j+M+N)/4*100),F=d.map(e=>{let t=n.workingWeightsKg[e]??0,r=n.maxDumbbellKg,i=t>=r,a=i?r:Math.min(r,Math.round((t+n.dumbbellIncrementKg)*100)/100);return{exerciseId:e,name:v[e].name,currentKg:t,maxKg:r,pctOfCap:r>0?Math.min(100,Math.round(t/r*100)):0,nextKg:a,atCap:i}}),I=p(a),L=[];for(let e=7;e>=0;--e){let n=t(I,-e*7),a=t(n,6),o=0,p=0;for(let e=0;e<7;e+=1){let i=r[t(n,e)];i&&(i.status===`completed`||i.status===`completed_minimum`?o+=1:i.status===`missed`&&(p+=1))}let v=Math.round(i.filter(e=>e.dateISO>=n&&e.dateISO<=a).reduce((e,t)=>e+t.actualKm,0)*10)/10;L.push({weekStartISO:n,label:n.slice(5),completedSessions:o,missedSessions:p,runKm:v})}let R=[];u===0&&T===0?R.push(`Log your first camera session or run to populate adherence streaks, form accuracy, and weekly volume charts.`):R.push(`Adherence is ${S}% (${u} completed${f>0?`, ${f} min-mode`:``}, ${s} missed). Current streak: ${b} session(s).`),w!==null&&(w>=85?R.push(`Camera form accuracy is strong at ${w}% (${m} clean reps, ${h} uncounted faults).`):R.push(`Form focus needed: ${w}% clean reps (${h} uncounted faults). Slow the lowering phase and match the Lead-by-Example target guide.`));let z=Math.max(0,Math.round((10-O)*10)/10);O>=10?R.push(`10 km distance milestone achieved (longest logged run: ${O.toFixed(1)} km).`):R.push(`Longest run is ${O.toFixed(1)} km — ${z.toFixed(1)} km left to reach the 10 km December 2027 benchmark.`);let B=Math.min(_,c,y),V=B===_?`Push-ups`:B===c?`Squats`:`Sit-ups`;return R.push(`Current bodyweight bottleneck: ${V} (best session/baseline: ${B}/100 reps).`),{bestPushupsSession:_,bestSquatsSession:c,bestSitupsSession:y,longestRunKm:O,goalReadinessPct:P,totalCompleted:u,totalMinimum:f,totalMissed:s,adherencePct:S,currentStreakDays:b,totalCameraValidReps:m,totalCameraRejectedReps:h,formAccuracyPct:w,totalLoggedSets:g,totalRuns:T,totalRunKm:E,avgPaceSecPerKm:k,avgPaceLabel:l(k),strengthRows:F,weeklySeries:L,coachingInsights:R}}({profile:h.profile,dayLogs:h.dayLogs,runs:h.runs,todayISO:h.todayISO}),E=h.syncClient.getStatus(),D=Math.max(C.totalCompleted,h.workoutHistory.length),O=h.workoutHistory.reduce((e,t)=>e+t.kcal,0)+Math.round(C.totalRunKm*60),k=Math.round(h.workoutHistory.reduce((e,t)=>e+t.durationSec,0)/60)+Math.round(h.runs.reduce((e,t)=>e+t.durationSec,0)/60),A=h.weightLogs.length>0?h.weightLogs[h.weightLogs.length-1].weightKg:h.profile.weightKg??68,j=h.weightLogs.length>0?Math.max(...h.weightLogs.map(e=>e.weightKg)):A,M=h.weightLogs.length>0?Math.min(...h.weightLogs.map(e=>e.weightKg)):A,N=o(A,h.profile.heightCm),P=Math.max(2,Math.min(98,(N.bmi-15)/25*100)),F=p(h.todayISO),I=g?[`S`,`S`,`R`,`K`,`J`,`S`,`M`]:[`M`,`T`,`W`,`T`,`F`,`S`,`S`],L=Array.from({length:7},(e,n)=>{let r=t(F,n),i=Number(r.slice(8,10)),a=h.dayLogs[r],o=a?.status===`completed`||a?.status===`completed_minimum`||h.workoutHistory.some(e=>e.dateISO===r),p=r===h.todayISO;return`
        <div class="goal-day-cell">
          <span class="small muted">${I[n]}</span>
          <div class="goal-day-circle ${o?`is-done`:``} ${p?`is-today`:``}">${i}</div>
        </div>
      `}).join(``),R=`
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${g?`Laporan & Wawasan Progres`:`Report & Progress Insights`}</div>
            <h1 style="margin:0">${g?`Laporan`:`Report`}</h1>
          </div>
          <div class="row">
            <button id="tab-dashboard" class="btn btn-sm btn-pill ${_===`dashboard`?`btn-active`:``}">${g?`Ringkasan`:`Dashboard`}</button>
            <button id="tab-report" class="btn btn-sm btn-pill ${_===`report`?`btn-active`:``}">${g?`Laporan Mingguan`:`Sunday Report`}</button>
          </div>
        </div>
        <div class="row-between small muted">
          <span>${g?`Akun`:`Account`}: <strong>${E.available?E.signedIn&&E.user?`${a(E.user.displayName)} (@${a(E.user.username)})`:g?`Belum masuk — Masuk di Pengaturan`:`Not signed in — Sign in in Settings`:g?`Penyimpanan Lokal Perangkat`:`Local Device Storage`}</strong></span>
          ${E.available&&E.signedIn?`<button id="btn-sync-now" class="btn btn-sm btn-pill">${g?`Sinkron`:`Sync Now`}</button>`:`<button id="btn-open-sync-settings" class="btn btn-sm btn-pill">${g?`Akun`:`Account`}</button>`}
        </div>
      </div>
    `;if(_===`report`){let e=function(e){let{referenceDateISO:a,profile:o,dayLogs:v,runs:d,weekStates:f}=e,s=p(a),m=t(s,6),h=f.get(s),g=0,_=0,c=0,y=0,b=0,x=0,S=0,C=0,w=[],T=[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`];for(let e=0;e<7;e+=1){let o=t(s,e),p=r(o).getUTCDay(),l=n(p),u=`${T[p]} ${o.slice(5)}`,d=v[o];if(i(l)&&(y+=1),!i(l))w.push(`- ${u}: Rest`);else if(!d)w.push(`- ${u}: ${o<a?`Missed`:`Pending`}`),o<a&&o>=`2027-01-04`&&(c+=1);else{if(d.status===`missed`)c+=1,w.push(`- ${u}: Missed`);else if(d.status===`completed_minimum`)g+=1,_+=1,w.push(`- ${u}: Completed (10-min minimum)`);else if(d.status===`completed`){g+=1;let e=d.reducedModeUsed?` [Reduced Mode]`:``;w.push(`- ${u}: Completed${e}`)}else w.push(`- ${u}: Rest`);for(let e of d.setLogs)e.exerciseId===`pushup`&&(b+=e.actualReps),e.exerciseId===`squat`&&(x+=e.actualReps),e.exerciseId===`situp`&&(S+=e.actualReps),C+=e.rejectedReps}}let E=d.filter(e=>e.dateISO>=s&&e.dateISO<=m),D=Math.round(E.reduce((e,t)=>e+t.actualKm,0)*100)/100,O=E.reduce((e,t)=>e+t.durationSec,0),k=D>0&&O>0?O/D:0,A=h?.planWeek??0,j=!!(h?.repeatedNextWeek||c>=2),M=[`SAITAMA PROJECT — WEEKLY REPORT`,`Week: ${s} to ${m}${A>0?` (Plan Week ${A}/52)`:` (Pre-Start)`}`,`Adherence: ${g}/${y} sessions completed${_>0?` (${_} min-mode)`:``}, ${c} missed`,`Next Week Rule: ${j?`REPEAT current week (>= 2 misses)`:`Advance to next week`}`,``,`Sessions:`,...w,``,`Running: ${D.toFixed(2)} km across ${E.length} run(s)${O>0?` | ${u(O)} @ ${l(k)}`:``}`,`Bodyweight Totals: ${b} push-ups | ${x} squats | ${S} sit-ups`,`Form Coach Rejections (uncounted faults): ${C}`,`Current Dumbbell Cap/Step: max ${o.maxDumbbellKg} kg, step ${o.dumbbellIncrementKg} kg`];return{weekStartISO:s,weekEndISO:m,planWeek:A,completedCount:g,minimumCount:_,missedCount:c,plannedTrainingDays:y,repeatedNextWeek:j,totalRunKm:D,totalPushups:b,totalSquats:x,totalSitups:S,rejectedCameraReps:C,text:M.join(`
`)}}({referenceDateISO:h.todayISO,profile:h.profile,dayLogs:h.dayLogs,runs:h.runs,weekStates:h.weekStates});m.innerHTML=`
        <div class="stack">
          ${R}
          <div class="panel stack-sm">
            <div class="row-between">
              <div>
                <div class="kicker">${g?`Ringkasan Mingguan Siap Bagikan`:`Shareable Sunday Summary`}</div>
                <h2>${g?`Minggu`:`Week`} ${e.weekStartISO} — ${e.weekEndISO}</h2>
              </div>
              <div class="row">
                <button id="btn-share-report" class="btn btn-primary btn-sm">${g?`Bagikan`:`Share Report`}</button>
                <button id="btn-copy-report" class="btn btn-sm">${g?`Salin Teks`:`Copy Text`}</button>
              </div>
            </div>
            <pre class="pre-report">${a(e.text)}</pre>
            <div id="report-status" class="small muted"></div>
          </div>
        </div>
      `,T();let o=m.querySelector(`#report-status`);m.querySelector(`#btn-copy-report`)?.addEventListener(`click`,async()=>{try{await navigator.clipboard.writeText(e.text),o&&(o.textContent=g?`Laporan disalin ke clipboard.`:`Report copied to clipboard.`)}catch{o&&(o.textContent=g?`Salin teks di atas secara manual.`:`Select and copy the text above manually.`)}}),m.querySelector(`#btn-share-report`)?.addEventListener(`click`,async()=>{if(navigator.share)try{await navigator.share({title:`Saitama Coach Report (${e.weekStartISO})`,text:e.text}),o&&(o.textContent=g?`Laporan dibagikan.`:`Report shared.`);return}catch{}try{await navigator.clipboard.writeText(e.text),o&&(o.textContent=g?`Teks laporan disalin.`:`Copied report text to clipboard.`)}catch{o&&(o.textContent=g?`Salin teks di atas untuk dibagikan.`:`Select and copy the text above to share.`)}})}else m.innerHTML=`
      <div class="stack">
        ${R}

        ${function(e,t,n,r,i){if(!n)return``;if(!t)return`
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
    `;if(!e)return``;let o=e.members.map((e,t)=>{let n=Math.min(100,Math.round(e.workoutsThisWeek/Math.max(1,e.weeklyGoalDays)*100));return`
        <div class="together-member-card ${e.isCurrentUser?`is-me`:``}">
          <div class="row-between">
            <div class="row" style="gap:8px">
              <span class="member-rank-pill tabular">#${t+1}</span>
              <div>
                <div style="font-weight:800;font-size:15px">
                  ${a(e.displayName)} ${e.isCurrentUser?`<span class="small accent-text">(${i?`Kamu`:`You`})</span>`:``}
                </div>
                <div class="small muted">@${a(e.username)}${e.lastActiveDateISO?` &bull; ${i?`Aktif`:`Last active`} ${a(e.lastActiveDateISO)}`:` &bull; ${i?`Siap mulai`:`Ready to start`}`}</div>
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
          ${e.lastWorkoutTitle?`<div class="small muted" style="margin-top:4px">${i?`Terakhir`:`Latest`}: ${a(e.lastWorkoutTitle)}</div>`:``}
        </div>
      `}).join(``);return`
    <div class="panel stack-sm">
      <div class="row-between">
        <div>
          <div class="kicker">${i?`Latihan Bersama — Dashboard Tim`:`Together — Overall Dashboard`}</div>
          <h2 style="margin:0">${i?`Progres Tim`:`Team Progress`} (${e.team.memberCount} ${i?`Anggota`:e.team.memberCount===1?`Member`:`Members`})</h2>
        </div>
        <button id="btn-refresh-together" class="btn btn-sm btn-pill">${i?`Muat Ulang`:`Refresh`}</button>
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
        ${o}
      </div>

      ${e.members.length===1?`<p class="small muted" style="margin:2px 0 0">${i?`Ajak pasanganmu buka aplikasi dan pilih <strong>Buat Akun</strong> — progresnya akan tampil otomatis di sini.`:`Invite your partner to open the app on their phone and tap <strong>Create Account</strong> — their progress will appear right here automatically.`}</p>`:``}
    </div>
  `}(x,E.signedIn,E.available,S,g)}

        <div class="panel report-top-3">
          <div class="report-top-cell">
            <div class="kpi-value tabular">${D}</div>
            <div class="small muted">${g?`Latihan`:`Workouts`}</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${O}</div>
            <div class="small muted">Kcal</div>
          </div>
          <div class="report-top-cell">
            <div class="kpi-value tabular">${k}</div>
            <div class="small muted">${g?`Menit`:`Minutes`}</div>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${g?`Riwayat`:`History`}</h2>
            <button id="btn-toggle-history" class="btn btn-sm">${b?g?`Sembunyikan`:`Hide records`:g?`Semua catatan`:`All records`}</button>
          </div>
          <div class="goal-strip">${L}</div>
          <div class="row-between small" style="padding-top:8px;border-top:1px solid var(--border)">
            <span>${g?`Streak Hari`:`Day Streak`}: <strong class="tabular">${C.currentStreakDays}</strong></span>
            <span>${g?`Konsistensi`:`Adherence`}: <strong class="tabular">${C.adherencePct}%</strong></span>
            <span>${g?`Form AI Benar`:`AI Form Clean`}: <strong class="tabular">${C.formAccuracyPct===null?`--`:`${C.formAccuracyPct}%`}</strong></span>
          </div>
          ${b?`<div class="stack-sm" style="margin-top:6px">
                  ${h.workoutHistory.length>0?h.workoutHistory.slice(0,15).map(e=>`<div class="panel-alt row-between small">
                                <div><strong>${a(e.title)}</strong><div class="muted tabular">${a(e.dateISO)} &nbsp;|&nbsp; ${Math.round(e.durationSec/60)} ${g?`mnt`:`min`} &nbsp;|&nbsp; ${e.kcal} kcal</div></div>
                                <span class="tabular muted">${e.cameraValidReps} ${g?`benar`:`clean`} / ${e.cameraRejectedReps} ${g?`salah`:`fault`}</span>
                              </div>`).join(``):`<p class="small muted" style="margin:0">${g?`Belum ada latihan selesai tercatat.`:`No completed workouts logged yet.`}</p>`}
                </div>`:``}
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${g?`Berat Badan`:`Weight`}</h2>
            <button id="btn-toggle-weight" class="btn btn-primary btn-sm">${g?`Catat`:`Log`}</button>
          </div>
          ${c?`<div class="panel-alt row">
                  <input id="input-log-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${A}" style="max-width:130px" />
                  <button id="btn-save-weight" class="btn btn-primary btn-sm">${g?`Simpan kg`:`Save kg`}</button>
                  <button id="btn-cancel-weight" class="btn btn-sm">${g?`Batal`:`Cancel`}</button>
                </div>`:``}
          <div class="row-between">
            <div>
              <div class="small muted">${g?`Saat Ini`:`Current`}</div>
              <div class="kpi-value tabular">${A.toFixed(1)} kg</div>
            </div>
            <div class="small muted tabular" style="text-align:right">
              <div>${g?`Tertinggi`:`Heaviest`}: <strong>${j.toFixed(1)} kg</strong></div>
              <div>${g?`Terendah`:`Lightest`}: <strong>${M.toFixed(1)} kg</strong></div>
            </div>
          </div>
          ${function(t,n){let r=t.length>0?t.slice(-10):[{dateISO:e()===`id`?`Hari Ini`:`Today`,weightKg:n,updatedAtISO:``}],i=r.map(e=>e.weightKg),o=Math.floor(Math.min(...i)-1),p=Math.ceil(Math.max(...i)+1),v=Math.max(1,p-o),l=r.map((e,t)=>({x:r.length===1?240:34+t/(r.length-1)*412,y:108-(e.weightKg-o)/v*92,label:e.dateISO.length>=10?e.dateISO.slice(5):e.dateISO,kg:e.weightKg})),u=l.map(e=>`${e.x.toFixed(1)},${e.y.toFixed(1)}`).join(` `),d=l.map(e=>`
      <circle cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="4" class="chart-bar" />
      <text x="${e.x.toFixed(1)}" y="${(e.y-7).toFixed(1)}" text-anchor="middle" class="chart-val">${e.kg.toFixed(1)}</text>
      <text x="${e.x.toFixed(1)}" y="125" text-anchor="middle" class="chart-lbl">${a(e.label)}</text>
    `).join(``);return`
    <svg viewBox="0 0 460 130" class="trend-svg" aria-label="Weight history chart">
      <line x1="34" y1="108" x2="446" y2="108" class="chart-axis" />
      <text x="29" y="21" text-anchor="end" class="chart-lbl">${p}</text>
      <text x="29" y="108" text-anchor="end" class="chart-lbl">${o}</text>
      ${r.length>1?`<polyline fill="none" stroke="var(--accent)" stroke-width="2.5" points="${u}" />`:``}
      ${d}
    </svg>
  `}(h.weightLogs,A)}
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">BMI</h2>
            <button id="btn-toggle-bmi" class="btn btn-sm">${g?`Ubah`:`Edit`}</button>
          </div>
          ${y?`<div class="panel-alt grid-2">
                  <div class="field">
                    <label for="bmi-height">${g?`Tinggi (cm)`:`Height (cm)`}</label>
                    <input id="bmi-height" class="input tabular" type="number" min="100" max="230" value="${h.profile.heightCm}" />
                  </div>
                  <div class="field">
                    <label for="bmi-weight">${g?`Berat (kg)`:`Weight (kg)`}</label>
                    <input id="bmi-weight" class="input tabular" type="number" step="0.1" min="30" max="250" value="${A}" />
                  </div>
                  <div class="row">
                    <button id="btn-save-bmi" class="btn btn-primary btn-sm">${g?`Simpan`:`Save`}</button>
                    <button id="btn-cancel-bmi" class="btn btn-sm">${g?`Batal`:`Cancel`}</button>
                  </div>
                </div>`:``}
          <div class="row-between">
            <div class="kpi-value tabular">${N.bmi.toFixed(1)}</div>
            <div class="small" style="font-weight:700">${a(N.label)}</div>
          </div>
          <div class="bmi-scale-wrap">
            <div class="bmi-marker" style="left:${P.toFixed(1)}%"></div>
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
            <span>${g?`Tinggi Badan`:`Height`}</span>
            <strong class="tabular">${h.profile.heightCm} cm</strong>
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${g?`Target Saitama Des 2027`:`December 2027 Saitama Goal`} (${C.goalReadinessPct}%)</h2>
            <span class="small muted">100 / 100 / 100 + 10 km</span>
          </div>
          <div class="stack-sm">
            ${f(g?`Push-up (terbaik / baseline)`:`Push-ups (best session / baseline)`,C.bestPushupsSession,100,g?`rep`:`reps`)}
            ${f(g?`Squat (terbaik / baseline)`:`Squats (best session / baseline)`,C.bestSquatsSession,100,g?`rep`:`reps`)}
            ${f(g?`Sit-up (terbaik / baseline)`:`Sit-ups (best session / baseline)`,C.bestSitupsSession,100,g?`rep`:`reps`)}
            ${f(g?`Lari 10 km (jarak terjauh)`:`10 km Run (longest logged)`,C.longestRunKm,10,`km`)}
          </div>
          <hr class="divider" />
          <h3>${g?`Saran Pelatih AI`:`Actionable Insights`}</h3>
          <ul class="clean-list">
            ${C.coachingInsights.map(e=>`<li>${a(e)}</li>`).join(``)}
          </ul>
        </div>

        <div class="grid-2">
          <div class="panel stack-sm">
            <h3>${g?`Sesi Selesai Mingguan (8 Minggu)`:`Weekly Completed Sessions (8 Weeks)`}</h3>
            ${s(C.weeklySeries,`adherence`)}
          </div>
          <div class="panel stack-sm">
            <h3>${g?`Jarak Lari Mingguan (km)`:`Weekly Run Distance (km)`}</h3>
            ${s(C.weeklySeries,`running`)}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${g?`Progres Beban Dumbbell`:`Dumbbell Strength Progression`}</h2>
            <span class="small muted">${g?`Maks`:`Cap`} ${h.profile.maxDumbbellKg} kg | +${h.profile.dumbbellIncrementKg} kg</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr><th>${g?`Gerakan`:`Lift`}</th><th>${g?`Beban`:`Weight`}</th><th>${g?`Target`:`Next`}</th><th>${g?`Maks`:`Cap`}</th></tr>
              </thead>
              <tbody>
                ${C.strengthRows.map(e=>`
                    <tr>
                      <td>${a(e.name)}</td>
                      <td class="tabular nowrap"><strong>${e.currentKg} kg</strong></td>
                      <td class="tabular nowrap muted">${e.atCap?`Tempo/Pause`:`${e.nextKg} kg`}</td>
                      <td class="tabular nowrap">${e.pctOfCap}%</td>
                    </tr>`).join(``)}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `,T(),m.querySelector(`#btn-toggle-history`)?.addEventListener(`click`,()=>{b=!b,w()}),m.querySelector(`#btn-toggle-weight`)?.addEventListener(`click`,()=>{c=!c,w()}),m.querySelector(`#btn-cancel-weight`)?.addEventListener(`click`,()=>{c=!1,w()}),m.querySelector(`#btn-save-weight`)?.addEventListener(`click`,async()=>{let e=Number(m.querySelector(`#input-log-weight`)?.value??0);if(e>=30&&e<=250){let t=Math.round(e*10)/10;await h.store.saveWeight({dateISO:h.todayISO,weightKg:t,updatedAtISO:new Date().toISOString()}),await h.store.saveProfile({...h.profile,weightKg:t}),await h.refreshState(!0),c=!1,w()}}),m.querySelector(`#btn-toggle-bmi`)?.addEventListener(`click`,()=>{y=!y,w()}),m.querySelector(`#btn-cancel-bmi`)?.addEventListener(`click`,()=>{y=!1,w()}),m.querySelector(`#btn-save-bmi`)?.addEventListener(`click`,async()=>{let e=Number(m.querySelector(`#bmi-height`)?.value??h.profile.heightCm),t=Number(m.querySelector(`#bmi-weight`)?.value??A);if(e>=100&&e<=230&&t>=30&&t<=250){let n=Math.round(t*10)/10;await h.store.saveWeight({dateISO:h.todayISO,weightKg:n,updatedAtISO:new Date().toISOString()}),await h.store.saveProfile({...h.profile,heightCm:Math.round(e),weightKg:n}),await h.refreshState(!0),y=!1,w()}})};function T(){m.querySelector(`#tab-dashboard`)?.addEventListener(`click`,()=>{_=`dashboard`,w()}),m.querySelector(`#tab-report`)?.addEventListener(`click`,()=>{_=`report`,w()}),m.querySelector(`#btn-open-sync-settings`)?.addEventListener(`click`,()=>{h.navigate(`settings`)}),m.querySelector(`#btn-together-signin`)?.addEventListener(`click`,()=>{h.navigate(`settings`)}),m.querySelector(`#btn-refresh-together`)?.addEventListener(`click`,()=>{C()}),m.querySelector(`#btn-sync-now`)?.addEventListener(`click`,async()=>{await h.syncClient.pullAndMerge(h.store),await h.syncClient.pushNow(h.store),await h.refreshState(!1),await C(),w()})}w(),C()}export{m as renderInsightsView};
import{O as e,T as t,_ as n,w as r}from"./index-pEoUbsPz.js";function i(e){return e.replace(/\\/g,`\\\\`).replace(/\n/g,`\\n`).replace(/,/g,`\\,`).replace(/;/g,`\\;`)}function a(e,t,n=0){let[r,i,a]=e.split(`-`).map(Number),[o,s]=t.split(`:`).map(Number),c=new Date(Date.UTC(r??2027,(i??1)-1,a??1,o??6,(s??30)+n));return`${c.getUTCFullYear()}${String(c.getUTCMonth()+1).padStart(2,`0`)}${String(c.getUTCDate()).padStart(2,`0`)}T${String(c.getUTCHours()).padStart(2,`0`)}${String(c.getUTCMinutes()).padStart(2,`0`)}00`}function o(n,o=52){let s=[`BEGIN:VCALENDAR`,`VERSION:2.0`,`PRODID:-//Saitama Project//Home Coach PWA//EN`,`CALSCALE:GREGORIAN`,`METHOD:PUBLISH`,`X-WR-CALNAME:Saitama Project 2027`],c=/^\d{2}:\d{2}$/.test(n.reminderTimeHHMM)?n.reminderTimeHHMM:`06:30`,l=Math.max(5,Math.min(180,Math.round(n.reminderMinutesBefore||30))),u=new Map,d=Math.max(1,Math.min(52,o))*7;for(let o=0;o<d;o+=1){let d=t(r,o),f=e(d,n,u);if(f.dayType===`rest`&&f.weekdayIndex!==0)continue;let p=`saitama-${d}-${f.dayType}@saitama-project.local`,m=f.dayType===`rest`?15:f.dayType===`long_run`?75:f.dayType===`strength_a`||f.dayType===`strength_b`?60:45,h=f.summary;f.strength.length>0?h=`Strength: ${f.strength.map(e=>`${e.name} ${e.sets}x${e.minReps===e.maxReps?e.maxReps:`${e.minReps}-${e.maxReps}`} ${e.unit}${e.targetWeightKg?` @ ${e.targetWeightKg}kg`:``}`).join(`, `)}. Finisher: ${f.finishers.map(e=>`${e.name} ${e.totalTargetReps} total`).join(`, `)}.`:f.run?h=`${f.run.title} — ${f.run.distanceKm.toFixed(1)} km. ${f.run.effortNotes}`:f.weekdayIndex===0&&(h=`Open Saitama Project Report tab to review and share your weekly adherence summary.`);let g=f.dayType===`rest`?`Saitama W${f.planWeek}: Weekly Report`:`Saitama W${f.planWeek}: ${f.title}`;s.push(`BEGIN:VEVENT`,`UID:${p}`,`DTSTAMP:${a(`2026-12-27`,`00:00`)}Z`,`DTSTART:${a(d,c,0)}`,`DTEND:${a(d,c,m)}`,`SUMMARY:${i(g)}`,`DESCRIPTION:${i(h)}`,`BEGIN:VALARM`,`ACTION:DISPLAY`,`DESCRIPTION:${i(g)}`,`TRIGGER:-PT${l}M`,`END:VALARM`,`END:VEVENT`)}return s.push(`END:VCALENDAR`),`${s.join(`\r
`)}\r
`}var s=[{day:`Mon`,title:`Upper Push & Pull`,setup:`2 Dumbbells (Floor)`,focus:`Floor Press, Single-Arm Row, OHP, Squeeze Press, Lateral Raise, Arms`,programId:`nogym_upper_max`},{day:`Tue`,title:`Lower Power & Glutes`,setup:`1 Heavy DB + Connector Barbell`,focus:`Heavy Goblet Squat, Connector-Barbell RDL, Reverse Lunge, Glute Bridge, Calves`,programId:`nogym_lower_max`},{day:`Wed`,title:`Active Recovery / Easy Run`,setup:`Bodyweight / Walk or Run`,focus:`20-30 min easy jog or brisk walk + hip & shoulder mobility`,programId:null},{day:`Thu`,title:`Full Body Hypertrophy`,setup:`Connector Barbell + Bodyweight`,focus:`Front/Goblet Squat, Connector-Barbell Row, Tempo Push-up, Sit-up, Plank`,programId:`nogym_fullbody_max`},{day:`Fri`,title:`Lean Conditioning & Core`,setup:`Light-Medium Dumbbells`,focus:`Fast Clean Squats, OHP, Strict Push-ups, Mountain Climbers, Dead Bug`,programId:`nogym_metabolic_max`},{day:`Sat`,title:`Long Run / Outdoor Cardio`,setup:`No Equipment`,focus:`Build aerobic engine (3 km -> 10+ km) & log via Runs / GPX`,programId:null},{day:`Sun`,title:`Full Rest & Report Review`,setup:`Recovery`,focus:`Sleep 7-8 hrs, check Together Dashboard, prepare next week weights`,programId:null}];function c(i,a){let c=[],l=new Map;for(let n=0;n<52;n+=1){let i=t(r,n*7),o=t(i,3),s=t(i,5),u=e(i,a.profile,l),d=e(o,a.profile,l),f=e(s,a.profile,l),p=u.finishers[0]?.totalTargetReps??0,m=u.finishers[1]?.totalTargetReps??0,h=u.finishers[2]?.totalTargetReps??0;c.push(`
      <tr>
        <td class="tabular"><strong>W${u.planWeek}</strong><br/><span class="small muted">${i.slice(5)}</span></td>
        <td>${u.isDeload?`<strong>Deload (-33%)</strong>`:u.planWeek===52?`<strong>Goal Test</strong>`:`Build`}</td>
        <td class="tabular">${p} / ${m} / ${h}</td>
        <td>${d.run?.title??`-`} (${d.run?.distanceKm.toFixed(1)??`-`} km)</td>
        <td class="tabular">${f.run?.distanceKm.toFixed(1)??`-`} km</td>
      </tr>
    `)}i.innerHTML=`
    <div class="stack">
      <!-- Dedicated No-Gym Adjustable Dumbbell Max-Results Blueprint -->
      <div class="hw-hero tone-cobalt">
        <img class="hw-card-bg" src="./images/challenge-dumbbell.jpg" alt="No-Gym Adjustable Dumbbell Plan" />
        <div class="hw-card-scrim"></div>
        <div class="hw-card-content">
          <div class="hw-hero-kicker">NO GYM MEMBERSHIP REQUIRED &nbsp;|&nbsp; 10-40 KG ADJUSTABLE SET</div>
          <div>
            <h1 style="margin:0;color:#fff">No-Gym Max Results Blueprint</h1>
            <p class="hw-card-sub">Built for training at home with only an adjustable spinlock dumbbell set (1.25 / 1.5 / 2.0 kg plates + foam barbell connector) and zero machines.</p>
          </div>
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">Weekly Split — Maximum Hypertrophy & Fat Loss</div>
            <h2 style="margin:0">4-Day Dumbbell + Connector Schedule</h2>
          </div>
        </div>
        <p class="small muted" style="margin:0">Every major muscle group is trained 2x per week using floor presses, unilateral leg work, and the foam barbell connector for heavy pulls & hinges. Tap any training day to start with AI Posture coaching.</p>
        <div class="stack-sm">
          ${s.map(e=>`
              <div class="panel-alt row-between" style="gap:10px">
                <div style="flex:1;min-width:180px">
                  <div class="small accent-text" style="font-weight:800">${e.day.toUpperCase()} &nbsp;&bull;&nbsp; ${e.setup}</div>
                  <div style="font-weight:700;font-size:14.5px;margin-top:2px">${e.title}</div>
                  <div class="small muted" style="margin-top:2px">${e.focus}</div>
                </div>
                ${e.programId?`<button class="btn btn-primary btn-sm" data-open-nogym="${e.programId}">Start</button>`:`<span class="small muted" style="font-weight:600">${e.day===`Sun`?`Rest`:`Cardio`}</span>`}
              </div>
            `).join(``)}
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="kicker">Exact Plate-Loading Guide (1.25 kg / 1.50 kg / 2.0 kg Plates)</div>
        <h2 style="margin:0">How to Load Your Adjustable Set</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Exercise Tier</th>
                <th>Bar Setup</th>
                <th>Plates Per Side</th>
                <th>Total Load</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>Isolation</strong><br/><span class="small muted">Lateral raise, curls</span></td>
                <td>2 Dumbbells</td>
                <td class="tabular">1x 1.25 kg or 1.5 kg</td>
                <td class="tabular"><strong>3.5 - 4.0 kg</strong> / hand</td>
              </tr>
              <tr>
                <td><strong>Upper Compound</strong><br/><span class="small muted">Floor press, OHP, rows</span></td>
                <td>2 Dumbbells</td>
                <td class="tabular">1x 2 kg + 1x 1.5 kg (+ 1.25 kg)</td>
                <td class="tabular"><strong>8.0 - 14.5 kg</strong> / hand</td>
              </tr>
              <tr>
                <td><strong>Unilateral Legs</strong><br/><span class="small muted">Reverse lunge, 1-arm row</span></td>
                <td>1 or 2 Dumbbells</td>
                <td class="tabular">2x 2 kg + 1x 1.5 kg</td>
                <td class="tabular"><strong>10.0 - 15.0 kg</strong> / hand</td>
              </tr>
              <tr>
                <td><strong>Heavy Goblet / Hinge</strong><br/><span class="small muted">Goblet squat, RDL, glute bridge</span></td>
                <td>1 Heavy DB or Foam Barbell Connector</td>
                <td class="tabular">Stack 2 kg + 1.5 kg + 1.25 kg</td>
                <td class="tabular"><strong>16.0 - 35.0 kg</strong> total</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel stack-sm">
        <div class="kicker">Science-Backed Home Growth Principles</div>
        <h2 style="margin:0">4 Rules to Match Gym Results at Home</h2>
        <ul class="clean-list">
          <li><strong>1. Double Progression:</strong> Keep the same plates until every set reaches the top rep (e.g. 4x12) with clean AI posture — then add just +1.25 kg or +1.5 kg per side.</li>
          <li><strong>2. 3-1-1 Slow Tempo:</strong> Once plates feel lighter, lower every rep for 3 full seconds and pause 1 second at the bottom. This doubles muscle tension with the exact same dumbbell set.</li>
          <li><strong>3. Unilateral & Connector Barbell Leverage:</strong> Single-leg lunges and single-arm rows double load per limb; screwing both handles into the padded connector tube unlocks heavy RDLs, rows, and hip thrusts.</li>
          <li><strong>4. Budget Nutrition & Deloads:</strong> Hit daily protein with affordable staples (eggs, tempeh, tofu, chicken, sardines/fish), rest 60-90s between compound sets, and take every 4th week as a -33% deload.</li>
        </ul>
      </div>

      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">2027 Macrocycle — Starts Mon 4 Jan 2027</div>
            <h2 style="margin:0">52-Week Saitama Plan & Calendar Export</h2>
          </div>
          <button id="btn-export-ics" class="btn btn-primary btn-sm">Export .ics</button>
        </div>
        <p class="small muted">Mon Strength A, Tue Easy Run, Wed Strength B, Thu Quality Run (Strides -> Intervals -> Tempo), Sat Long Run, Fri & Sun Rest. Every 4th week cuts volume by one third. Two misses in a week repeats that week automatically.</p>
        <div class="grid-2">
          <div class="field">
            <label for="ics-time">Reminder time (local floating time)</label>
            <input id="ics-time" class="input tabular" type="time" value="${a.profile.reminderTimeHHMM}" />
          </div>
          <div class="field">
            <label for="ics-lead">Alarm lead time (minutes before)</label>
            <input id="ics-lead" class="input tabular" type="number" min="5" max="180" step="5" value="${a.profile.reminderMinutesBefore}" />
          </div>
        </div>
        <div id="ics-status" class="small muted"></div>
      </div>

      <div class="panel stack-sm">
        <h2>Weekly Progression Schedule (Push-up / Squat / Sit-up Totals)</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Week</th>
                <th>Type</th>
                <th>Finisher (PU/SQ/SU)</th>
                <th>Thursday Quality</th>
                <th>Saturday Long</th>
              </tr>
            </thead>
            <tbody>${c.join(``)}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;for(let e of i.querySelectorAll(`[data-open-nogym]`))e.addEventListener(`click`,()=>{let t=e.dataset.openNogym;t&&a.openProgram(t)});i.querySelector(`#btn-export-ics`)?.addEventListener(`click`,async()=>{let e=i.querySelector(`#ics-time`)?.value??a.profile.reminderTimeHHMM,t=Math.max(5,Math.min(180,Number(i.querySelector(`#ics-lead`)?.value??30))),r={...a.profile,reminderTimeHHMM:e,reminderMinutesBefore:t};await a.store.saveProfile(r),await a.refreshState();let s=o(r,52);n(`saitama-project-2027.ics`,s,`text/calendar;charset=utf-8`);let c=i.querySelector(`#ics-status`);c&&(c.textContent=`Exported saitama-project-2027.ics (${e}, ${t} min reminder).`)})}export{c as renderPlanView};
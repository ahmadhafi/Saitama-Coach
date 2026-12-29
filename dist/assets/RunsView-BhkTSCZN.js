import{n,r,t}from"./gpx-B7IjeHes.js";import{L as e,y as i}from"./index-DKXy4HbZ.js";function a(o,s){let c=s.prescribedToday.run,l=e()===`id`,u=null,d=s.runs.map(r=>`
        <tr>
          <td class="tabular">${i(r.dateISO)}</td>
          <td>${i(r.runType.replace(`_`,` `))}</td>
          <td class="tabular">${r.actualKm.toFixed(2)} km</td>
          <td class="tabular">${t(r.durationSec)}</td>
          <td class="tabular">${n(r.paceSecPerKm)}</td>
          <td class="muted">${i(r.source.toUpperCase())}</td>
          <td><button class="btn btn-sm" data-del-run="${i(r.id)}">${l?`Hapus`:`Delete`}</button></td>
        </tr>
      `).join(``);async function f(n){await s.store.saveRun(n);let r=n.dateISO===s.todayISO,t=r&&s.activeMinimumMode,e={dateISO:n.dateISO,planWeek:s.prescribedToday.planWeek,dayType:r?s.prescribedToday.dayType:`easy_run`,status:t?`completed_minimum`:`completed`,reducedModeUsed:s.profile.reducedMode.active,...s.profile.reducedMode.active?{reducedReason:s.profile.reducedMode.reason}:{},minimumModeUsed:t,setLogs:s.dayLogs[n.dateISO]?.setLogs??[],runId:n.id,progressionMessages:[],notes:n.notes,updatedAtISO:new Date().toISOString()};await s.store.saveDayLog(e),await s.refreshState(!0),a(o,s)}o.innerHTML=`
    <div class="stack">
      <div class="panel stack-sm">
        <div class="kicker">${l?`Catatan Lari — Manual atau Impor GPX`:`Running Log — Manual or GPX Import`}</div>
        <h1>${c?`${l?`Hari Ini`:`Today`}: ${i(c.title)} (${c.distanceKm.toFixed(1)} km)`:l?`Catat atau Impor Lari`:`Log or Import a Run`}</h1>
        <p class="small muted">${c?i(c.effortNotes):l?`Catat lari santai, interval, tempo, atau unggah file .gpx dari jam/HP kamu.`:`Log any easy, strides, interval, tempo, or long run manually or upload a .gpx file exported from your watch/phone app.`}</p>

        <div class="panel-alt stack-sm">
          <h3>${l?`Impor File GPX`:`Import GPX File`}</h3>
          <input id="gpx-file-input" type="file" accept=".gpx,application/gpx+xml,text/xml" class="input" />
          <div id="gpx-preview" class="small muted">${l?`Belum ada file GPX dipilih. Jarak, pace, elevasi, dan split 1 km dihitung langsung di HP.`:`No GPX file selected yet. Distance, pace, elevation gain, and 1 km splits are computed locally.`}</div>
          <div id="gpx-actions" style="display:none" class="row">
            <button id="btn-save-gpx" class="btn btn-primary btn-sm">${l?`Simpan Hasil GPX`:`Save Imported Run`}</button>
          </div>
        </div>

        <hr class="divider" />

        <h3>${l?`Catat Lari Manual`:`Manual Run Entry`}</h3>
        <div class="grid-2">
          <div class="field">
            <label for="run-date">${l?`Tanggal`:`Date`}</label>
            <input id="run-date" class="input tabular" type="date" value="${s.todayISO}" />
          </div>
          <div class="field">
            <label for="run-type">${l?`Tipe Sesi`:`Session Type`}</label>
            <select id="run-type" class="select">
              <option value="easy" ${c?.runType===`easy`?`selected`:``}>${l?`Lari Santai (Easy)`:`Easy Run`}</option>
              <option value="easy_strides" ${c?.runType===`easy_strides`?`selected`:``}>${l?`Santai + Strides`:`Easy + Strides`}</option>
              <option value="intervals" ${c?.runType===`intervals`?`selected`:``}>Interval</option>
              <option value="tempo" ${c?.runType===`tempo`?`selected`:``}>Tempo Run</option>
              <option value="long" ${c?.runType===`long`?`selected`:``}>${l?`Lari Jarak Jauh`:`Long Run`}</option>
              <option value="goal_test" ${c?.runType===`goal_test`?`selected`:``}>${l?`Tes Target 10 km`:`10 km Goal Test`}</option>
            </select>
          </div>
          <div class="field">
            <label for="run-km">${l?`Jarak (km)`:`Distance (km)`}</label>
            <input id="run-km" class="input tabular" type="number" step="0.1" min="0.1" max="100" value="${c?c.distanceKm.toFixed(1):`3.0`}" />
          </div>
          <div class="field">
            <label for="run-min">${l?`Durasi (menit)`:`Duration (minutes)`}</label>
            <input id="run-min" class="input tabular" type="number" step="0.5" min="1" max="600" value="${c?Math.round(c.distanceKm*7):22}" />
          </div>
        </div>
        <div class="field">
          <label for="run-notes">${l?`Catatan (opsional)`:`Notes (optional)`}</label>
          <input id="run-notes" class="input" type="text" placeholder="${l?`Kondisi tubuh, cuaca, rasa kaki`:`Effort, weather, legs feeling`}" />
        </div>
        <div class="row">
          <button id="btn-save-run" class="btn btn-primary">${l?`Simpan Lari`:`Save Manual Run`}</button>
          <span id="run-save-msg" class="small muted"></span>
        </div>
      </div>

      <div class="panel stack-sm">
        <h2>${l?`Riwayat Lari`:`Run History`}</h2>
        ${d?`<div class="table-wrap"><table class="data-table"><thead><tr><th>${l?`Tanggal`:`Date`}</th><th>${l?`Tipe`:`Type`}</th><th>${l?`Jarak`:`Distance`}</th><th>${l?`Waktu`:`Time`}</th><th>Pace</th><th>${l?`Sumber`:`Source`}</th><th></th></tr></thead><tbody>${d}</tbody></table></div>`:`<p class="small muted">${l?`Belum ada catatan lari.`:`No runs logged yet.`}</p>`}
      </div>
    </div>
  `,o.querySelector(`#gpx-file-input`)?.addEventListener(`change`,async e=>{let a=e.currentTarget.files?.[0],s=o.querySelector(`#gpx-preview`),c=o.querySelector(`#gpx-actions`);if(a&&s&&c)try{let e=await a.text(),o=r(e);u=o;let l=o.splits.map(r=>`km ${r.km}: ${n(r.paceSecPerKm)}`).join(` | `);s.innerHTML=`<strong>${i(a.name)}</strong> — ${o.distanceKm.toFixed(2)} km | ${t(o.durationSec)} | ${n(o.paceSecPerKm)} | +${o.elevationGainM} m (${o.pointCount} pts)${l?`<br/><span class="tabular">${i(l)}</span>`:``}`,c.style.display=`flex`}catch(n){u=null,s.textContent=n instanceof Error?n.message:l?`Gagal membaca file GPX.`:`Failed to parse GPX file.`,c.style.display=`none`}}),o.querySelector(`#btn-save-gpx`)?.addEventListener(`click`,async()=>{if(!u)return;let n=o.querySelector(`#run-type`)?.value??`easy`;await f({id:`run_${Date.now()}`,dateISO:u.dateISO??s.todayISO,runType:n,prescribedKm:c?.distanceKm??u.distanceKm,actualKm:u.distanceKm,durationSec:u.durationSec,paceSecPerKm:u.paceSecPerKm,elevationGainM:u.elevationGainM,source:`gpx`,splits:u.splits,notes:o.querySelector(`#run-notes`)?.value??``,createdAtISO:new Date().toISOString()})}),o.querySelector(`#btn-save-run`)?.addEventListener(`click`,async()=>{let n=o.querySelector(`#run-date`)?.value||s.todayISO,r=o.querySelector(`#run-type`)?.value??`easy`,t=Math.max(.1,Number(o.querySelector(`#run-km`)?.value??0)),e=Math.max(1,Number(o.querySelector(`#run-min`)?.value??0)),i=Math.round(e*60),a=o.querySelector(`#run-notes`)?.value??``;await f({id:`run_${Date.now()}`,dateISO:n,runType:r,prescribedKm:c?.distanceKm??t,actualKm:t,durationSec:i,paceSecPerKm:Math.round(i/t),elevationGainM:0,source:`manual`,splits:[],notes:a,createdAtISO:new Date().toISOString()})});for(let n of o.querySelectorAll(`[data-del-run]`))n.addEventListener(`click`,async()=>{let r=n.dataset.delRun;r&&(await s.store.deleteRun(r),s.syncClient.markRunDeleted(r),await s.refreshState(!0),a(o,s))})}export{a as renderRunsView};
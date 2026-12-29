import{B as e,C as t,L as i,n,r,y as a,z as o}from"./index-BRhR8Iy2.js";import{renderPlanView as s}from"./PlanView-oMZL8KRQ.js";import{n as c,r as l,t as u}from"./CameraCoachPanel-ngmzMtHi.js";import{renderRunsView as d}from"./RunsView-B7RQGVNQ.js";var f=class{panel=null;selectedId=`jumping_jacks`;render(e,t){this.dispose();let n=i()===`id`,r=c.map(e=>l(e));e.innerHTML=`
      <div class="stack">
        <div class="panel stack-sm">
          <div class="kicker">${n?`Pelatih Kamera AI (${r.length} Gerakan)`:`AI Camera Form Coach (${r.length} Movements)`}</div>
          <h1 style="margin:0">${n?`Latihan & Uji Postur Kamera AI`:`Practice AI Posture Analysis`}</h1>
          <p class="small muted" style="margin:0">${n?`Setiap gerakan menampilkan contoh postur benar terlebih dahulu, lalu AI hanya menghitung repetisi penuh yang akurat dan memberi koreksi suara instan bila postur salah.`:`Every movement demonstrates clean form first, then strictly counts only full-range valid reps with instant voice corrections.`}</p>
          <div class="scroll-strip">
            ${r.map(e=>`<button class="btn btn-sm ${e.id===this.selectedId?`btn-active`:``}" data-ex-id="${e.id}">${e.name}</button>`).join(``)}
          </div>
          <div id="practice-last-result" class="small muted"></div>
        </div>
        <div id="practice-panel-host"></div>
      </div>
    `;for(let i of e.querySelectorAll(`[data-ex-id]`))i.addEventListener(`click`,()=>{let n=i.dataset.exId;n&&(this.selectedId=n,this.render(e,t))});let a=e.querySelector(`#practice-panel-host`),o=e.querySelector(`#practice-last-result`);a&&(this.panel=new u({container:a,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:t.voiceCoach,debugDefault:t.profile.debugOverlayDefault,guideDefault:t.profile.targetGuideDefault,onCompleteSet:e=>{o&&(o.textContent=`Saved practice summary (${l(this.selectedId).name}): ${e.validReps} valid rep(s), ${e.rejectedReps} uncounted fault(s), logged via ${e.loggedVia}.`),this.mountPanel(a,o,t)}}))}mountPanel(e,t,i){this.panel?.dispose(),this.panel=new u({container:e,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:i.voiceCoach,debugDefault:i.profile.debugOverlayDefault,guideDefault:i.profile.targetGuideDefault,onCompleteSet:n=>{t&&(t.textContent=`Saved practice summary (${l(this.selectedId).name}): ${n.validReps} valid rep(s), ${n.rejectedReps} uncounted fault(s), logged via ${n.loggedVia}.`),this.mountPanel(e,t,i)}})}dispose(){this.panel?.dispose(),this.panel=null}},p=[`All`,`Build Muscle`,`Lose Weight`,`Full Body`],m=class{subTab=`challenges`;category=`All`;practiceCtrl=new f;dispose(){this.practiceCtrl.dispose()}render(c,l,u){u&&(this.subTab=u),this.dispose();let f=i()===`id`;c.innerHTML=`<div class="stack">
      <div class="panel stack-sm">
        <div class="kicker">${f?`Jelajah Program & Fitur AI`:`Discover Programs & Tools`}</div>
        <div class="scroll-strip">
          <button class="pill-tab ${this.subTab===`challenges`?`is-active`:``}" data-disc-tab="challenges">${f?`Program`:`Challenges`}</button>
          <button class="pill-tab ${this.subTab===`plan`?`is-active`:``}" data-disc-tab="plan">${f?`Rencana 52 Minggu`:`No-Gym Plan`}</button>
          <button class="pill-tab ${this.subTab===`ai_coach`?`is-active`:``}" data-disc-tab="ai_coach">${f?`AI Kamera Postur`:`AI Form Coach`}</button>
          <button class="pill-tab ${this.subTab===`runs`?`is-active`:``}" data-disc-tab="runs">${f?`Lari & GPX`:`Runs & GPX`}</button>
        </div>
      </div>
    <div id="discover-body"></div></div>`;for(let e of c.querySelectorAll(`[data-disc-tab]`))e.addEventListener(`click`,()=>{let t=e.dataset.discTab;this.subTab=t,this.render(c,l)});let m=c.querySelector(`#discover-body`);if(this.subTab===`ai_coach`){this.practiceCtrl.render(m,l);return}if(this.subTab===`plan`){s(m,l);return}if(this.subTab===`runs`){d(m,l);return}let h=t.filter(e=>this.category===`All`||e.category===this.category);m.innerHTML=`
      <div class="stack">
        <div class="scroll-strip">
          ${p.map(e=>`<button class="pill-tab ${e===this.category?`is-active`:``}" data-cat="${e}">${function(e,t){return t?e===`All`?`Semua`:e===`Build Muscle`?`Bangun Otot`:e===`Lose Weight`?`Bakar Lemak`:`Seluruh Tubuh`:e}(e,f)}</button>`).join(``)}
        </div>

        <div class="grid-2">
          ${h.map(t=>{let i=l.profile.challengeProgress?.[t.id]??1,s=n(t),c=r(s),u=t.isChallenge?`${t.daysTotal} ${f?`HARI`:`DAYS`}`:e(t.bodyFocus??t.category);return`
                <div class="hw-challenge-card tone-${t.cardTone}" style="min-width:0;max-width:none;width:100%">
                  <img class="hw-card-bg" src="${a(t.image)}" alt="${a(t.title)}" loading="lazy" />
                  <div class="hw-card-scrim"></div>
                  <div class="hw-card-content">
                    <div>
                      <div class="hw-hero-kicker">${a(u)} &nbsp;|&nbsp; ${a(t.equipment)}</div>
                      <div class="hw-card-title">${a(t.title)}</div>
                      <p class="hw-card-sub">${a(t.subtitle)}</p>
                      <div class="small tabular" style="margin-top:8px;color:rgba(255,255,255,0.88)">${c} ${o(`mins`)} &nbsp;&bull;&nbsp; ${s.length} ${o(`exercises`)}</div>
                    </div>
                    <button class="hw-card-cta hw-card-cta-full" data-open-prog="${a(t.id)}">${t.isChallenge?`${o(`start_day`)} ${i}`:f?`MULAI LATIHAN`:`START WORKOUT`} &rarr;</button>
                  </div>
                </div>
              `}).join(``)}
        </div>
      </div>
    `;for(let e of m.querySelectorAll(`[data-cat]`))e.addEventListener(`click`,()=>{this.category=e.dataset.cat,this.render(c,l)});for(let e of m.querySelectorAll(`[data-open-prog]`))e.addEventListener(`click`,()=>{let t=e.dataset.openProg;t&&l.openProgram(t)})}};export{m as DiscoverViewController};
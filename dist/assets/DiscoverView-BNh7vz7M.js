import{A as e,K as u,W as c,o,p,q as a,s}from"./index-CaqIoBGY.js";import{renderPlanView as l}from"./PlanView-BUuJjEla.js";import{n,r,t}from"./CameraCoachPanel-CKgywyO7.js";import{renderRunsView as d}from"./RunsView-KOeKjdBT.js";var f=class{panel=null;selectedId=`jumping_jacks`;render(e,u){this.dispose();let o=c()===`id`,p=n.map(e=>r(e));e.innerHTML=`
      <div class="stack">
        <div class="panel stack-sm">
          <div class="kicker">${o?`Pelatih Kamera AI (${p.length} Gerakan)`:`AI Camera Form Coach (${p.length} Movements)`}</div>
          <h1 style="margin:0">${o?`Latihan & Uji Postur Kamera AI`:`Practice AI Posture Analysis`}</h1>
          <p class="small muted" style="margin:0">${o?`Setiap gerakan menampilkan contoh postur benar terlebih dahulu, lalu AI hanya menghitung repetisi penuh yang akurat dan memberi koreksi suara instan bila postur salah.`:`Every movement demonstrates clean form first, then strictly counts only full-range valid reps with instant voice corrections.`}</p>
          <div class="scroll-strip">
            ${p.map(e=>`<button class="btn btn-sm ${e.id===this.selectedId?`btn-active`:``}" data-ex-id="${e.id}">${e.name}</button>`).join(``)}
          </div>
          <div id="practice-last-result" class="small muted"></div>
        </div>
        <div id="practice-panel-host"></div>
      </div>
    `;for(let c of e.querySelectorAll(`[data-ex-id]`))c.addEventListener(`click`,()=>{let o=c.dataset.exId;o&&(this.selectedId=o,this.render(e,u))});let a=e.querySelector(`#practice-panel-host`),s=e.querySelector(`#practice-last-result`);a&&(this.panel=new t({container:a,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:u.voiceCoach,debugDefault:u.profile.debugOverlayDefault,guideDefault:u.profile.targetGuideDefault,wearable:u.wearable,userAgeYears:u.profile.ageYears,onCompleteSet:e=>{s&&(s.textContent=`Saved practice summary (${r(this.selectedId).name}): ${e.validReps} valid rep(s), ${e.rejectedReps} uncounted fault(s), logged via ${e.loggedVia}.`),this.mountPanel(a,s,u)}}))}mountPanel(e,u,c){this.panel?.dispose(),this.panel=new t({container:e,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:c.voiceCoach,debugDefault:c.profile.debugOverlayDefault,guideDefault:c.profile.targetGuideDefault,wearable:c.wearable,userAgeYears:c.profile.ageYears,onCompleteSet:o=>{u&&(u.textContent=`Saved practice summary (${r(this.selectedId).name}): ${o.validReps} valid rep(s), ${o.rejectedReps} uncounted fault(s), logged via ${o.loggedVia}.`),this.mountPanel(e,u,c)}})}dispose(){this.panel?.dispose(),this.panel=null}},i=[`All`,`Build Muscle`,`Lose Weight`,`Full Body`],m=class{subTab=`challenges`;category=`All`;practiceCtrl=new f;dispose(){this.practiceCtrl.dispose()}render(n,r,t){t&&(this.subTab=t),this.dispose();let f=c()===`id`;n.innerHTML=`<div class="stack">
      <div class="panel stack-sm">
        <div class="kicker">${f?`Jelajah Program & Fitur AI`:`Discover Programs & Tools`}</div>
        <div class="scroll-strip">
          <button class="pill-tab ${this.subTab===`challenges`?`is-active`:``}" data-disc-tab="challenges">${f?`Program`:`Challenges`}</button>
          <button class="pill-tab ${this.subTab===`plan`?`is-active`:``}" data-disc-tab="plan">${f?`Rencana 52 Minggu`:`No-Gym Plan`}</button>
          <button class="pill-tab ${this.subTab===`ai_coach`?`is-active`:``}" data-disc-tab="ai_coach">${f?`AI Kamera Postur`:`AI Form Coach`}</button>
          <button class="pill-tab ${this.subTab===`runs`?`is-active`:``}" data-disc-tab="runs">${f?`Lari & GPX`:`Runs & GPX`}</button>
        </div>
      </div>
    <div id="discover-body"></div></div>`;for(let e of n.querySelectorAll(`[data-disc-tab]`))e.addEventListener(`click`,()=>{let u=e.dataset.discTab;this.subTab=u,this.render(n,r)});let m=n.querySelector(`#discover-body`);if(this.subTab===`ai_coach`){this.practiceCtrl.render(m,r);return}if(this.subTab===`plan`){l(m,r);return}if(this.subTab===`runs`){d(m,r);return}let h=e.filter(e=>this.category===`All`||e.category===this.category);m.innerHTML=`
      <div class="stack">
        <div class="scroll-strip">
          ${i.map(e=>`<button class="pill-tab ${e===this.category?`is-active`:``}" data-cat="${e}">${function(e,u){return u?e===`All`?`Semua`:e===`Build Muscle`?`Bangun Otot`:e===`Lose Weight`?`Bakar Lemak`:`Seluruh Tubuh`:e}(e,f)}</button>`).join(``)}
        </div>

        <div class="grid-2">
          ${h.map(e=>{let c=r.profile.challengeProgress?.[e.id]??1,l=o(e),n=s(l),t=e.isChallenge?`${e.daysTotal} ${f?`HARI`:`DAYS`}`:a(e.bodyFocus??e.category);return`
                <div class="hw-challenge-card tone-${e.cardTone}" style="min-width:0;max-width:none;width:100%">
                  <img class="hw-card-bg" src="${p(e.image)}" alt="${p(e.title)}" loading="lazy" />
                  <div class="hw-card-scrim"></div>
                  <div class="hw-card-content">
                    <div>
                      <div class="hw-hero-kicker">${p(t)} &nbsp;|&nbsp; ${p(e.equipment)}</div>
                      <div class="hw-card-title">${p(e.title)}</div>
                      <p class="hw-card-sub">${p(e.subtitle)}</p>
                      <div class="small tabular" style="margin-top:8px;color:rgba(255,255,255,0.88)">${n} ${u(`mins`)} &nbsp;&bull;&nbsp; ${l.length} ${u(`exercises`)}</div>
                    </div>
                    <button class="hw-card-cta hw-card-cta-full" data-open-prog="${p(e.id)}">${e.isChallenge?`${u(`start_day`)} ${c}`:f?`MULAI LATIHAN`:`START WORKOUT`} &rarr;</button>
                  </div>
                </div>
              `}).join(``)}
        </div>
      </div>
    `;for(let e of m.querySelectorAll(`[data-cat]`))e.addEventListener(`click`,()=>{this.category=e.dataset.cat,this.render(n,r)});for(let e of m.querySelectorAll(`[data-open-prog]`))e.addEventListener(`click`,()=>{let u=e.dataset.openProg;u&&r.openProgram(u)})}};export{m as DiscoverViewController};
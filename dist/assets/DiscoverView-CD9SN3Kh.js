import{I as e,R as u,S as c,i,r,v as a,z as o}from"./index-D1ZZxrMR.js";import{renderPlanView as s}from"./PlanView-_yyF5Dva.js";import{n,r as l,t}from"./CameraCoachPanel-BO0p4QOB.js";import{renderRunsView as d}from"./RunsView-DIKaBHsX.js";var f=class{panel=null;selectedId=`jumping_jacks`;render(u,c){this.dispose();let i=e()===`id`,r=n.map(e=>l(e));u.innerHTML=`
      <div class="stack">
        <div class="panel stack-sm">
          <div class="kicker">${i?`Pelatih Kamera AI (${r.length} Gerakan)`:`AI Camera Form Coach (${r.length} Movements)`}</div>
          <h1 style="margin:0">${i?`Latihan & Uji Postur Kamera AI`:`Practice AI Posture Analysis`}</h1>
          <p class="small muted" style="margin:0">${i?`Setiap gerakan menampilkan contoh postur benar terlebih dahulu, lalu AI hanya menghitung repetisi penuh yang akurat dan memberi koreksi suara instan bila postur salah.`:`Every movement demonstrates clean form first, then strictly counts only full-range valid reps with instant voice corrections.`}</p>
          <div class="scroll-strip">
            ${r.map(e=>`<button class="btn btn-sm ${e.id===this.selectedId?`btn-active`:``}" data-ex-id="${e.id}">${e.name}</button>`).join(``)}
          </div>
          <div id="practice-last-result" class="small muted"></div>
        </div>
        <div id="practice-panel-host"></div>
      </div>
    `;for(let e of u.querySelectorAll(`[data-ex-id]`))e.addEventListener(`click`,()=>{let i=e.dataset.exId;i&&(this.selectedId=i,this.render(u,c))});let a=u.querySelector(`#practice-panel-host`),o=u.querySelector(`#practice-last-result`);a&&(this.panel=new t({container:a,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:c.voiceCoach,debugDefault:c.profile.debugOverlayDefault,guideDefault:c.profile.targetGuideDefault,onCompleteSet:e=>{o&&(o.textContent=`Saved practice summary (${l(this.selectedId).name}): ${e.validReps} valid rep(s), ${e.rejectedReps} uncounted fault(s), logged via ${e.loggedVia}.`),this.mountPanel(a,o,c)}}))}mountPanel(e,u,c){this.panel?.dispose(),this.panel=new t({container:e,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:c.voiceCoach,debugDefault:c.profile.debugOverlayDefault,guideDefault:c.profile.targetGuideDefault,onCompleteSet:i=>{u&&(u.textContent=`Saved practice summary (${l(this.selectedId).name}): ${i.validReps} valid rep(s), ${i.rejectedReps} uncounted fault(s), logged via ${i.loggedVia}.`),this.mountPanel(e,u,c)}})}dispose(){this.panel?.dispose(),this.panel=null}},p=[`All`,`Build Muscle`,`Lose Weight`,`Full Body`],m=class{subTab=`challenges`;category=`All`;practiceCtrl=new f;dispose(){this.practiceCtrl.dispose()}render(n,l,t){t&&(this.subTab=t),this.dispose();let f=e()===`id`;n.innerHTML=`<div class="stack">
      <div class="panel stack-sm">
        <div class="kicker">${f?`Jelajah Program & Fitur AI`:`Discover Programs & Tools`}</div>
        <div class="scroll-strip">
          <button class="pill-tab ${this.subTab===`challenges`?`is-active`:``}" data-disc-tab="challenges">${f?`Program`:`Challenges`}</button>
          <button class="pill-tab ${this.subTab===`plan`?`is-active`:``}" data-disc-tab="plan">${f?`Rencana 52 Minggu`:`No-Gym Plan`}</button>
          <button class="pill-tab ${this.subTab===`ai_coach`?`is-active`:``}" data-disc-tab="ai_coach">${f?`AI Kamera Postur`:`AI Form Coach`}</button>
          <button class="pill-tab ${this.subTab===`runs`?`is-active`:``}" data-disc-tab="runs">${f?`Lari & GPX`:`Runs & GPX`}</button>
        </div>
      </div>
    <div id="discover-body"></div></div>`;for(let e of n.querySelectorAll(`[data-disc-tab]`))e.addEventListener(`click`,()=>{let u=e.dataset.discTab;this.subTab=u,this.render(n,l)});let m=n.querySelector(`#discover-body`);if(this.subTab===`ai_coach`){this.practiceCtrl.render(m,l);return}if(this.subTab===`plan`){s(m,l);return}if(this.subTab===`runs`){d(m,l);return}let h=c.filter(e=>this.category===`All`||e.category===this.category);m.innerHTML=`
      <div class="stack">
        <div class="scroll-strip">
          ${p.map(e=>`<button class="pill-tab ${e===this.category?`is-active`:``}" data-cat="${e}">${function(e,u){return u?e===`All`?`Semua`:e===`Build Muscle`?`Bangun Otot`:e===`Lose Weight`?`Bakar Lemak`:`Seluruh Tubuh`:e}(e,f)}</button>`).join(``)}
        </div>

        <div class="grid-2">
          ${h.map(e=>{let c=l.profile.challengeProgress?.[e.id]??1,s=r(e),n=i(s),t=e.isChallenge?`${e.daysTotal} ${f?`HARI`:`DAYS`}`:o(e.bodyFocus??e.category);return`
                <div class="hw-challenge-card tone-${e.cardTone}" style="min-width:0;max-width:none;width:100%">
                  <img class="hw-card-bg" src="${a(e.image)}" alt="${a(e.title)}" loading="lazy" />
                  <div class="hw-card-scrim"></div>
                  <div class="hw-card-content">
                    <div>
                      <div class="hw-hero-kicker">${a(t)} &nbsp;|&nbsp; ${a(e.equipment)}</div>
                      <div class="hw-card-title">${a(e.title)}</div>
                      <p class="hw-card-sub">${a(e.subtitle)}</p>
                      <div class="small tabular" style="margin-top:8px;color:rgba(255,255,255,0.88)">${n} ${u(`mins`)} &nbsp;&bull;&nbsp; ${s.length} ${u(`exercises`)}</div>
                    </div>
                    <button class="hw-card-cta hw-card-cta-full" data-open-prog="${a(e.id)}">${e.isChallenge?`${u(`start_day`)} ${c}`:f?`MULAI LATIHAN`:`START WORKOUT`} &rarr;</button>
                  </div>
                </div>
              `}).join(``)}
        </div>
      </div>
    `;for(let e of m.querySelectorAll(`[data-cat]`))e.addEventListener(`click`,()=>{this.category=e.dataset.cat,this.render(n,l)});for(let e of m.querySelectorAll(`[data-open-prog]`))e.addEventListener(`click`,()=>{let u=e.dataset.openProg;u&&l.openProgram(u)})}};export{m as DiscoverViewController};
import{S as e,T as a,c,i,n,t,w as o}from"./index-Di8uH-IM.js";import{renderPlanView as s}from"./PlanView-FKI4m-n8.js";import{n as l,r,t as u}from"./CameraCoachPanel-BFP82Iuv.js";import{renderRunsView as d}from"./RunsView-_Uy51hck.js";var f=class{panel=null;selectedId=`squat`;render(e,a){this.dispose(),e.innerHTML=`
      <div class="stack">
        <div class="panel stack-sm">
          <div class="kicker">Camera Form Coach (All 7 Exercises)</div>
          <h1>Practice & Test Camera Analysis</h1>
          <p class="small muted">Every exercise demonstrates textbook form first, then strictly counts only full-range reps without major errors. Toggle Debug: On to inspect joint angles, FPS, state transitions, and simulator triggers.</p>
          <div class="scroll-strip">
            ${l.map(e=>r(e)).map(e=>`<button class="btn btn-sm ${e.id===this.selectedId?`btn-active`:``}" data-ex-id="${e.id}">${e.name}</button>`).join(``)}
          </div>
          <div id="practice-last-result" class="small muted"></div>
        </div>
        <div id="practice-panel-host"></div>
      </div>
    `;for(let c of e.querySelectorAll(`[data-ex-id]`))c.addEventListener(`click`,()=>{let i=c.dataset.exId;i&&(this.selectedId=i,this.render(e,a))});let c=e.querySelector(`#practice-panel-host`),i=e.querySelector(`#practice-last-result`);c&&(this.panel=new u({container:c,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:a.voiceCoach,debugDefault:a.profile.debugOverlayDefault,guideDefault:a.profile.targetGuideDefault,onCompleteSet:e=>{i&&(i.textContent=`Saved practice summary (${r(this.selectedId).name}): ${e.validReps} valid rep(s), ${e.rejectedReps} uncounted fault(s), logged via ${e.loggedVia}.`),this.mountPanel(c,i,a)}}))}mountPanel(e,a,c){this.panel?.dispose(),this.panel=new u({container:e,exerciseId:this.selectedId,targetRepsLabel:`Practice set (unlimited)`,voiceCoach:c.voiceCoach,debugDefault:c.profile.debugOverlayDefault,guideDefault:c.profile.targetGuideDefault,onCompleteSet:i=>{a&&(a.textContent=`Saved practice summary (${r(this.selectedId).name}): ${i.validReps} valid rep(s), ${i.rejectedReps} uncounted fault(s), logged via ${i.loggedVia}.`),this.mountPanel(e,a,c)}})}dispose(){this.panel?.dispose(),this.panel=null}},p=[`All`,`Build Muscle`,`Lose Weight`,`Full Body`],m=class{subTab=`challenges`;category=`All`;practiceCtrl=new f;dispose(){this.practiceCtrl.dispose()}render(l,r,u){u&&(this.subTab=u),this.dispose();let f=e()===`id`;l.innerHTML=`<div class="stack">
      <div class="panel stack-sm">
        <div class="kicker">${f?`Jelajah Program & Fitur AI`:`Discover Programs & Tools`}</div>
        <div class="scroll-strip">
          <button class="pill-tab ${this.subTab===`challenges`?`is-active`:``}" data-disc-tab="challenges">${f?`Program`:`Challenges`}</button>
          <button class="pill-tab ${this.subTab===`plan`?`is-active`:``}" data-disc-tab="plan">${f?`Rencana 52 Minggu`:`No-Gym Plan`}</button>
          <button class="pill-tab ${this.subTab===`ai_coach`?`is-active`:``}" data-disc-tab="ai_coach">${f?`AI Kamera Postur`:`AI Form Coach`}</button>
          <button class="pill-tab ${this.subTab===`runs`?`is-active`:``}" data-disc-tab="runs">${f?`Lari & GPX`:`Runs & GPX`}</button>
        </div>
      </div>
    <div id="discover-body"></div></div>`;for(let e of l.querySelectorAll(`[data-disc-tab]`))e.addEventListener(`click`,()=>{let a=e.dataset.discTab;this.subTab=a,this.render(l,r)});let m=l.querySelector(`#discover-body`);if(this.subTab===`ai_coach`){this.practiceCtrl.render(m,r);return}if(this.subTab===`plan`){s(m,r);return}if(this.subTab===`runs`){d(m,r);return}let h=c.filter(e=>this.category===`All`||e.category===this.category);m.innerHTML=`
      <div class="stack">
        <div class="scroll-strip">
          ${p.map(e=>`<button class="pill-tab ${e===this.category?`is-active`:``}" data-cat="${e}">${function(e,a){return a?e===`All`?`Semua`:e===`Build Muscle`?`Bangun Otot`:e===`Lose Weight`?`Bakar Lemak`:`Seluruh Tubuh`:e}(e,f)}</button>`).join(``)}
        </div>

        <div class="grid-2">
          ${h.map(e=>{let c=r.profile.challengeProgress?.[e.id]??1,s=t(e),l=n(s),u=e.isChallenge?`${e.daysTotal} ${f?`HARI`:`DAYS`}`:a(e.bodyFocus??e.category);return`
                <div class="hw-challenge-card tone-${e.cardTone}" style="min-width:0;max-width:none;width:100%">
                  <img class="hw-card-bg" src="${i(e.image)}" alt="${i(e.title)}" loading="lazy" />
                  <div class="hw-card-scrim"></div>
                  <div class="hw-card-content">
                    <div>
                      <div class="hw-hero-kicker">${i(u)} &nbsp;|&nbsp; ${i(e.equipment)}</div>
                      <div class="hw-card-title">${i(e.title)}</div>
                      <p class="hw-card-sub">${i(e.subtitle)}</p>
                      <div class="small tabular" style="margin-top:8px;color:rgba(255,255,255,0.88)">${l} ${o(`mins`)} &nbsp;&bull;&nbsp; ${s.length} ${o(`exercises`)}</div>
                    </div>
                    <button class="hw-card-cta hw-card-cta-full" data-open-prog="${i(e.id)}">${e.isChallenge?`${o(`start_day`)} ${c}`:f?`MULAI LATIHAN`:`START WORKOUT`} &rarr;</button>
                  </div>
                </div>
              `}).join(``)}
        </div>
      </div>
    `;for(let e of m.querySelectorAll(`[data-cat]`))e.addEventListener(`click`,()=>{this.category=e.dataset.cat,this.render(l,r)});for(let e of m.querySelectorAll(`[data-open-prog]`))e.addEventListener(`click`,()=>{let a=e.dataset.openProg;a&&r.openProgram(a)})}};export{m as DiscoverViewController};
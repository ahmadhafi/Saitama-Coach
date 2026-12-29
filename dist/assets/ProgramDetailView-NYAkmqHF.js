const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./ShareCardGenerator-BYL3Hz1B.js","./index-D1ZZxrMR.js","./index-A9OhwngT.css"])))=>i.map(i=>d[i]);
import{_ as e,c as t,v as n}from"./universal-DqUNkiiX.js";import{F as r,I as i,N as a,P as o,R as s,S as c,V as l,b as u,d,f,i as p,r as m,t as h,v,y}from"./index-D1ZZxrMR.js";import{t as g}from"./CameraCoachPanel-BO0p4QOB.js";var _=class{audioCtx=null;timerId=null;running=!1;pattern=`3-1-1`;tickIdx=0;ensureContext(){if(typeof window>`u`)return null;try{let e=window.AudioContext||window.webkitAudioContext;return e?(this.audioCtx||=new e,this.audioCtx.state===`suspended`&&this.audioCtx.resume(),this.audioCtx):null}catch{return null}}click(e,t,n=.2){let r=this.ensureContext();if(r)try{let i=r.createOscillator(),a=r.createGain();i.type=`triangle`,i.frequency.value=e;let o=r.currentTime;a.gain.setValueAtTime(.001,o),a.gain.linearRampToValueAtTime(n,o+.008),a.gain.exponentialRampToValueAtTime(.001,o+t/1e3),i.connect(a),a.connect(r.destination),i.start(o),i.stop(o+t/1e3+.02)}catch{}}playCountdownBeep(e){e===0?this.click(1046,180,.28):this.click(660,90,.2)}isRunning(){return this.running}getPattern(){return this.pattern}setPattern(e){this.pattern=e,this.tickIdx=0}start(e){this.stop(),this.running=!0,this.tickIdx=0;let t=()=>this.pattern===`2-1-2`?[`lower`,`lower`,`pause`,`lift`,`lift`]:this.pattern===`1-0-1`?[`lower`,`lift`]:[`lower`,`lower`,`lower`,`pause`,`lift`],n=()=>{if(!this.running)return;let n=t(),r=n[this.tickIdx%n.length];this.tickIdx+=1,r===`lower`?this.click(440,65,.16):r===`pause`?this.click(587,75,.2):this.click(880,95,.24),e?.(r)};n(),this.timerId=window.setInterval(n,1e3)}stop(){this.running=!1,this.timerId!==null&&(window.clearInterval(this.timerId),this.timerId=null)}},b=`saitama_prog_custom_v2_`,x=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,S=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="17" x2="11" y2="17"/><circle cx="17.5" cy="15.5" r="2.5"/><path d="M17.5 11.5V13M17.5 18v1.5M13.5 15.5H15M20 15.5h1.5"/></svg>`,C=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="9" x2="19" y2="9"/><line x1="5" y1="15" x2="19" y2="15"/></svg>`,w=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,T=`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,E=`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,D=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="5" x2="6" y2="19"/><polygon points="18 5 9 12 18 19 18 5" fill="currentColor"/></svg>`,O=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="5" x2="18" y2="19"/><polygon points="6 5 15 12 6 19 6 5" fill="currentColor"/></svg>`,k=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;function A(e){let t=Math.max(5,Math.round(e));return`${String(Math.floor(t/60)).padStart(2,`0`)}:${String(t%60).padStart(2,`0`)}`}function j(e,t){return(t===`auto`?e.mode:t)===`time`?A(e.targetValue):`x${e.targetValue}${e.sets&&e.sets>1?` × ${e.sets}`:``}`}var M=class{cameraPanel=null;modalRaf=null;timerInterval=null;viewMode=`list`;inspectIdx=null;inspectTab=`demo`;settingsOpen=!1;replaceIdx=null;playIdx=0;restTimerLeft=0;startedAtMs=0;totalCameraValid=0;totalCameraRejected=0;completedCount=0;loadedProgramId=null;steps=[];restTimerSec=15;forceMode=`auto`;cleanupBack=null;cleanupEsc=null;metronome=new _;selectedRpe=8;isWorkoutActive(){return this.viewMode===`playing`||this.viewMode===`rest`}dispose(){this.cameraPanel?.dispose(),this.cameraPanel=null,this.metronome.stop(),this.modalRaf!==null&&(cancelAnimationFrame(this.modalRaf),this.modalRaf=null),this.timerInterval!==null&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.cleanupBack?.(),this.cleanupBack=null,this.cleanupEsc?.(),this.cleanupEsc=null,u(!1)}resetForProgram(){this.dispose(),this.viewMode=`list`,this.inspectIdx=null,this.inspectTab=`demo`,this.settingsOpen=!1,this.replaceIdx=null,this.playIdx=0,this.loadedProgramId=null,this.totalCameraValid=0,this.totalCameraRejected=0,this.completedCount=0}ensureProgramLoaded(e){if(!(this.loadedProgramId===e.id&&this.steps.length>0)){if(this.loadedProgramId=e.id,!e.isCustom)try{let t=localStorage.getItem(b+e.id);if(t){let e=JSON.parse(t);if(Array.isArray(e.steps)&&e.steps.length>0){this.steps=e.steps,this.restTimerSec=typeof e.restTimerSec==`number`?e.restTimerSec:15,this.forceMode=e.forceMode??`auto`;return}}}catch{}this.steps=m(e),this.restTimerSec=e.defaultRestSec??15,this.forceMode=`auto`}}persistCustomization(e){if(!e.isCustom)try{let t={steps:this.steps,restTimerSec:this.restTimerSec,forceMode:this.forceMode};localStorage.setItem(b+e.id,JSON.stringify(t))}catch{}}resetCustomization(e){this.steps=m(e),this.restTimerSec=e.defaultRestSec??15,this.forceMode=`auto`;try{localStorage.removeItem(b+e.id)}catch{}}effectiveMode(e){return this.forceMode===`auto`?e.mode:this.forceMode}adjustStepValue(e,t,n){let r=this.steps[e];if(!r)return 0;let i=this.effectiveMode(r),a=i===`time`?5*t:t;return r.targetValue=Math.min(i===`time`?300:200,Math.max(i===`time`?10:1,r.targetValue+a)),this.persistCustomization(n),r.targetValue}render(n,r,a){this.dispose(),this.ensureProgramLoaded(r);let o=a.profile.challengeProgress?.[r.id]??1,c=()=>{if(this.settingsOpen||this.replaceIdx!==null||this.inspectIdx!==null)return this.settingsOpen=!1,this.replaceIdx=null,this.inspectIdx=null,this.renderModals(n,r,a),!0;if(this.viewMode===`edit`)return this.viewMode=`list`,this.render(n,r,a),!0;if(this.viewMode===`playing`||this.viewMode===`rest`){let e=i()===`id`?`Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.`:`Exit this workout now? Current session progress will not be saved.`;return window.confirm(e)&&(this.viewMode=`list`,this.render(n,r,a)),!0}return!1};this.cleanupBack=y(c);let l=e=>{e.key===`Escape`&&(this.settingsOpen||this.replaceIdx!==null||this.inspectIdx!==null)&&(e.preventDefault(),c())};if(window.addEventListener(`keydown`,l),this.cleanupEsc=()=>window.removeEventListener(`keydown`,l),this.viewMode===`summary`){window.scrollTo({top:0}),this.renderSummary(n,r,o,a);return}if(this.viewMode===`rest`){window.scrollTo({top:0}),this.renderRest(n,r,a);return}if(this.viewMode===`playing`){window.scrollTo({top:0}),this.renderPlayer(n,r,o,a);return}if(this.viewMode===`edit`){window.scrollTo({top:0}),this.renderEditMode(n,r,a);return}let u=i(),d=[`Warm Up`,`Training`,`Cool Down`],f=p(this.steps),m=d.map(n=>{let r=this.steps.map((e,t)=>({ex:e,i:t})).filter(e=>(e.ex.section??`Training`)===n);if(r.length===0)return``;let i=r.map(({ex:n,i:r})=>{let i=j(n,this.forceMode),a=t(n);return`
              <div class="hw-ex-row">
                <div class="hw-ex-drag" aria-hidden="true">${C}</div>
                <button class="hw-ex-thumb-btn" data-inspect-idx="${r}" aria-label="View ${v(n.name)}">
                  ${e(n.name,a)}
                </button>
                <button class="hw-ex-main" data-inspect-idx="${r}">
                  <span class="hw-ex-name">${v(n.name)}</span>
                  <span class="hw-ex-sub tabular">${v(i)}</span>
                </button>
                <button class="hw-ex-replace" data-replace-idx="${r}" aria-label="${s(`replace`)}" title="${s(`replace`)}">${w}</button>
              </div>
            `}).join(``);return`<div class="hw-ex-sec-title">${s(n===`Warm Up`?`sec_warm_up`:n===`Cool Down`?`sec_cool_down`:`sec_training`)}</div>${i}`}).join(``);n.innerHTML=`
      <div class="hw-detail-wrap">
        <div class="hw-detail-hero">
          <img src="${v(r.image)}" alt="${v(r.title)}" />
          <div class="hw-detail-hero-scrim"></div>
          <div class="hw-detail-hero-top">
            <button id="btn-prog-back" class="hw-icon-btn" aria-label="Back">${x}</button>
            ${r.isCustom?`<button id="btn-prog-custom-edit" class="btn btn-sm btn-pill hw-ghost-btn">${u===`id`?`Edit Program`:`Edit Custom`}</button>`:``}
          </div>
        </div>

        <div class="hw-detail-sheet">
          <div class="hw-detail-title-row">
            <h1 class="hw-detail-title">${r.isChallenge?`${u===`id`?`HARI`:`DAY`} ${o}`:v(r.title)}</h1>
            <button id="btn-open-settings" class="hw-icon-btn-plain" aria-label="${s(`workout_settings`)}" title="${s(`workout_settings`)}">${S}</button>
          </div>

          <div class="hw-detail-meta tabular">
            <span class="hw-meta-item">${T} ${f} ${s(`mins`)}</span>
            <span class="hw-meta-item">${E} ${this.steps.length} ${s(`exercises`)}</span>
          </div>

          <div class="hw-ex-header">
            <h2>${s(`exercises`)}</h2>
            <button id="btn-open-edit" class="hw-link-btn">${s(`edit_link`)}</button>
          </div>

          <div class="hw-ex-list">${m}</div>
        </div>

        <div class="hw-sticky-start">
          <button id="btn-prog-start-bottom" class="hw-pill-cta">${s(`start`)}</button>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `,n.querySelector(`#btn-prog-back`)?.addEventListener(`click`,()=>a.navigate(`today`)),n.querySelector(`#btn-prog-custom-edit`)?.addEventListener(`click`,()=>a.openBuilder(r.id)),n.querySelector(`#btn-open-settings`)?.addEventListener(`click`,()=>{this.settingsOpen=!0,this.renderModals(n,r,a)}),n.querySelector(`#btn-open-edit`)?.addEventListener(`click`,()=>{this.viewMode=`edit`,this.render(n,r,a)}),n.querySelector(`#btn-prog-start-bottom`)?.addEventListener(`click`,()=>{a.voiceCoach.unlock(),this.viewMode=`playing`,this.playIdx=0,this.startedAtMs=Date.now(),this.totalCameraValid=0,this.totalCameraRejected=0,this.completedCount=0,this.render(n,r,a)});for(let e of n.querySelectorAll(`[data-inspect-idx]`))e.addEventListener(`click`,()=>{this.inspectIdx=Number(e.dataset.inspectIdx),this.inspectTab=`demo`,this.renderModals(n,r,a)});for(let e of n.querySelectorAll(`[data-replace-idx]`))e.addEventListener(`click`,()=>{this.replaceIdx=Number(e.dataset.replaceIdx),this.renderModals(n,r,a)});this.renderModals(n,r,a)}renderEditMode(n,r,i){let a=this.steps.map((n,r)=>{let i=j(n,this.forceMode),a=t(n);return`
          <div class="hw-ex-row">
            <div class="hw-ex-drag">
              <button class="hw-ex-move-btn" data-move-up="${r}" ${r===0?`disabled`:``} aria-label="Up">&#9650;</button>
              <button class="hw-ex-move-btn" data-move-dn="${r}" ${r===this.steps.length-1?`disabled`:``} aria-label="Down">&#9660;</button>
            </div>
            ${e(n.name,a)}
            <div class="hw-ex-main" style="cursor:default">
              <span class="hw-ex-name">${n.name}</span>
              <div class="hw-stepper">
                <button class="hw-step-btn" data-edit-minus="${r}" aria-label="Decrease">&minus;</button>
                <span class="hw-step-val tabular" id="edit-val-${r}">${i}</span>
                <button class="hw-step-btn" data-edit-plus="${r}" aria-label="Increase">+</button>
              </div>
            </div>
            <button class="hw-ex-replace" data-replace-idx="${r}" aria-label="${s(`replace`)}" title="${s(`replace`)}">${w}</button>
          </div>
        `}).join(``);n.innerHTML=`
      <div class="stack-sm" style="padding-bottom:84px">
        <div class="hw-edit-header">
          <div class="row">
            <button id="btn-edit-back" class="hw-icon-btn-plain" aria-label="Back">${x}</button>
            <h2 style="margin:0;font-size:18px;font-weight:800">${s(`edit_plan`)}</h2>
          </div>
          <div class="row">
            <button id="btn-edit-reset" class="btn btn-sm btn-pill">${s(`reset`)}</button>
            <button id="btn-edit-done" class="btn btn-primary btn-sm btn-pill">${s(`done`)}</button>
          </div>
        </div>

        <div class="panel" style="padding:4px 16px">
          <div class="hw-ex-list">${a}</div>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `;let o=()=>{this.viewMode=`list`,this.render(n,r,i)};n.querySelector(`#btn-edit-back`)?.addEventListener(`click`,o),n.querySelector(`#btn-edit-done`)?.addEventListener(`click`,o),n.querySelector(`#btn-edit-reset`)?.addEventListener(`click`,()=>{this.resetCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-move-up]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.moveUp);if(t<=0)return;let a=this.steps[t-1];this.steps[t-1]=this.steps[t],this.steps[t]=a,this.persistCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-move-dn]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.moveDn);if(t>=this.steps.length-1)return;let a=this.steps[t+1];this.steps[t+1]=this.steps[t],this.steps[t]=a,this.persistCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-edit-minus]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.editMinus);this.adjustStepValue(t,-1,r);let i=n.querySelector(`#edit-val-${t}`),a=this.steps[t];i&&a&&(i.textContent=j(a,this.forceMode))});for(let e of n.querySelectorAll(`[data-edit-plus]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.editPlus);this.adjustStepValue(t,1,r);let i=n.querySelector(`#edit-val-${t}`),a=this.steps[t];i&&a&&(i.textContent=j(a,this.forceMode))});for(let e of n.querySelectorAll(`[data-replace-idx]`))e.addEventListener(`click`,()=>{this.replaceIdx=Number(e.dataset.replaceIdx),this.renderModals(n,r,i)});this.renderModals(n,r,i)}renderModals(e,t,n){let r=e.querySelector(`#hw-modal-host`);r&&(this.modalRaf!==null&&(cancelAnimationFrame(this.modalRaf),this.modalRaf=null),this.settingsOpen?(u(!0),this.renderSettingsSheet(r,e,t,n)):this.replaceIdx===null?this.inspectIdx===null?(u(!1),r.innerHTML=``):(u(!0),this.renderHowToModal(r,e,t,n)):(u(!0),this.renderReplaceSheet(r,e,t,n)))}renderSettingsSheet(e,t,n,r){let a=[10,15,30,45,60],o=i();e.innerHTML=`
      <div class="hw-sheet-backdrop" id="hw-settings-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${s(`workout_settings`)}">
          <div class="row-between">
            <h2 style="margin:0;font-size:20px;font-weight:800">${s(`workout_settings`)}</h2>
            <button id="btn-set-close" class="hw-icon-btn-plain" aria-label="Close">${k}</button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${s(`sound_options`)}</span>
            <button id="btn-set-voice" class="btn btn-sm btn-pill ${r.voiceCoach.isEnabled()?`btn-primary`:``}">
              ${r.voiceCoach.isEnabled()?o===`id`?`Aktif`:`On`:o===`id`?`Mati`:`Off`}
            </button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${s(`reps_time_mode`)}</span>
            <div class="hw-seg-tabs">
              <button class="hw-seg-tab ${this.forceMode===`auto`?`is-active`:``}" data-fmode="auto">Auto</button>
              <button class="hw-seg-tab ${this.forceMode===`reps`?`is-active`:``}" data-fmode="reps">${o===`id`?`Rep`:`Reps`}</button>
              <button class="hw-seg-tab ${this.forceMode===`time`?`is-active`:``}" data-fmode="time">${o===`id`?`Waktu`:`Time`}</button>
            </div>
          </div>

          <div class="hw-sheet-row" style="flex-direction:column;align-items:stretch;gap:10px">
            <div class="row-between">
              <span style="font-weight:600">${s(`rest_timer`)}</span>
              <span class="accent-text tabular" style="font-weight:700">${this.restTimerSec} ${o===`id`?`detik`:`secs`}</span>
            </div>
            <div class="row">
              ${a.map(e=>`<button class="btn btn-sm btn-pill ${this.restTimerSec===e?`btn-primary`:``}" data-rest-opt="${e}">${e}s</button>`).join(``)}
            </div>
          </div>

          <button id="btn-set-done" class="hw-pill-cta" style="margin-top:6px">${s(`done`).toUpperCase()}</button>
        </div>
      </div>
    `;let c=()=>{this.settingsOpen=!1,this.persistCustomization(n),this.render(t,n,r)};e.querySelector(`#btn-set-close`)?.addEventListener(`click`,c),e.querySelector(`#btn-set-done`)?.addEventListener(`click`,c),e.querySelector(`#hw-settings-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&c()}),e.querySelector(`#btn-set-voice`)?.addEventListener(`click`,()=>{let i=!r.voiceCoach.isEnabled();r.voiceCoach.setEnabled(i),i&&r.voiceCoach.speakImmediate(`Voice guide on.`),this.renderSettingsSheet(e,t,n,r)});for(let i of e.querySelectorAll(`[data-fmode]`))i.addEventListener(`click`,()=>{this.forceMode=i.dataset.fmode,this.persistCustomization(n),this.renderSettingsSheet(e,t,n,r)});for(let i of e.querySelectorAll(`[data-rest-opt]`))i.addEventListener(`click`,()=>{this.restTimerSec=Number(i.dataset.restOpt),this.persistCustomization(n),this.renderSettingsSheet(e,t,n,r)})}renderReplaceSheet(n,r,i,a){let o=this.replaceIdx;if(o===null)return;let u=this.steps[o];if(!u)return;let d=function(e){let t=new Set([e.toLowerCase()]),n=[];for(let e of c)for(let r of e.exercises){let e=r.name.toLowerCase();t.has(e)||(t.add(e),n.push({...r}))}return n}(u.name);n.innerHTML=`
      <div class="hw-sheet-backdrop" id="hw-replace-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${s(`replace`)}">
          <div class="row-between">
            <h2 style="margin:0;font-size:18px;font-weight:800">${s(`replace`)} "${u.name}"</h2>
            <button id="btn-rep-close" class="hw-icon-btn-plain" aria-label="Close">${k}</button>
          </div>
          <div class="hw-ex-list" style="max-height:58dvh;overflow-y:auto">
            ${d.map((n,r)=>{let i=t(n);return`
                  <button class="hw-ex-row" data-pick-alt="${r}" style="border-left:none;border-right:none;border-top:none;cursor:pointer">
                    ${e(n.name,i)}
                    <div class="hw-ex-main">
                      <span class="hw-ex-name">${n.name}</span>
                      <span class="hw-ex-sub">${n.focusAreas.map(e=>l(e)).join(` • `)}</span>
                    </div>
                    <span class="accent-text small" style="font-weight:700">${s(`use_ex`)}</span>
                  </button>
                `}).join(``)}
          </div>
        </div>
      </div>
    `;let f=()=>{this.replaceIdx=null,this.renderModals(r,i,a)};n.querySelector(`#btn-rep-close`)?.addEventListener(`click`,f),n.querySelector(`#hw-replace-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&f()});for(let e of n.querySelectorAll(`[data-pick-alt]`))e.addEventListener(`click`,()=>{let t=d[Number(e.dataset.pickAlt)];t&&(this.steps[o]={...t,instructions:[...t.instructions],focusAreas:[...t.focusAreas],section:u.section??`Training`},this.persistCustomization(i)),this.replaceIdx=null,this.render(r,i,a)})}renderHowToModal(e,c,u,d){let p=this.inspectIdx;if(p===null)return;let m=this.steps[p];if(!m)return;let h=i(),v=this.effectiveMode(m),y=j(m,this.forceMode),g=o(m.name,m.instructions),_=r(m.name),b=a(v),x=t(m),S=f(m.name,m.focusAreas);if(e.innerHTML=`
      <div class="hw-howto-backdrop" id="hw-howto-backdrop">
        <div class="hw-howto-sheet" role="dialog" aria-label="${m.name}">
          <div class="hw-howto-header">
            <h2 class="hw-howto-title">${m.name}</h2>
            <button id="btn-howto-replace" class="hw-link-btn">${w} ${s(`replace`)}</button>
          </div>

          <div class="hw-howto-body">
            ${this.inspectTab===`demo`?`<div class="hw-preview-box hw-preview-wide">
                    <canvas id="inspect-demo-canvas" width="640" height="360" class="hw-preview-canvas"></canvas>
                  </div>`:this.inspectTab===`muscle`?S:`<div class="hw-preview-box" style="padding:18px;align-items:flex-start;flex-direction:column;gap:8px;justify-content:center">
                      <div class="hw-section-kicker" style="margin:0">${s(`instructions`)}</div>
                      ${g.map(e=>`<div class="small" style="color:var(--ink)">&bull; ${e}</div>`).join(``)}
                    </div>`}

            <div class="hw-seg-tabs">
              <button id="tab-howto-demo" class="hw-seg-tab ${this.inspectTab===`demo`?`is-active`:``}">${s(`tab_animation`)}</button>
              <button id="tab-howto-muscle" class="hw-seg-tab ${this.inspectTab===`muscle`?`is-active`:``}">${s(`tab_muscle`)}</button>
              <button id="tab-howto-guide" class="hw-seg-tab ${this.inspectTab===`howto`?`is-active`:``}">${s(`tab_howto`)}</button>
            </div>

            <div class="row-between" style="padding:4px 0">
              <span class="hw-section-kicker" style="margin:0">${s(v===`time`?`duration_lbl`:`reps_lbl`)}</span>
              <div class="hw-stepper">
                <button id="btn-rep-minus" class="hw-step-btn" aria-label="Decrease">&minus;</button>
                <span id="val-rep-num" class="hw-step-val tabular">${y}</span>
                <button id="btn-rep-plus" class="hw-step-btn" aria-label="Increase">+</button>
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${s(`instructions`)}</div>
              <div class="stack-sm">
                ${g.map(e=>`<p class="small" style="margin:0;color:var(--ink)">${e}</p>`).join(``)}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${h===`id`?`OTOT TERDAMPAK`:`AFFECTED MUSCLES`}</div>
              <div class="hw-focus-pills" style="margin-bottom:10px">
                ${m.focusAreas.map(e=>`<span class="hw-focus-pill"><span class="hw-focus-dot"></span>${l(e)}</span>`).join(``)}
              </div>
              ${this.inspectTab===`muscle`?``:f(m.name,m.focusAreas)}
            </div>

            <div>
              <div class="hw-section-kicker">${s(`common_mistakes`)}</div>
              <div class="hw-mistake-list">
                ${_.map((e,t)=>`
                  <div class="hw-mistake-row">
                    <span class="hw-mistake-num">${t+1}</span>
                    <div>
                      <div class="hw-mistake-title">${e.title}</div>
                      <div class="hw-mistake-desc">${e.desc}</div>
                    </div>
                  </div>`).join(``)}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${s(`breathing_tips`)}</div>
              <ul class="clean-list">
                ${b.map(e=>`<li class="small">${e}</li>`).join(``)}
              </ul>
            </div>
          </div>

          <div class="hw-howto-footer">
            <div class="hw-nav-pair">
              <button id="btn-mod-prev" class="hw-circle-nav" ${p===0?`disabled`:``} aria-label="Previous">${D}</button>
              <span class="small muted tabular" style="font-weight:700;min-width:34px;text-align:center">${p+1}/${this.steps.length}</span>
              <button id="btn-mod-next" class="hw-circle-nav" ${p>=this.steps.length-1?`disabled`:``} aria-label="Next">${O}</button>
            </div>
            <button id="btn-mod-close" class="hw-pill-cta" style="height:44px;font-size:14.5px">${s(`close`)}</button>
          </div>
        </div>
      </div>
    `,this.inspectTab===`demo`){let t=e.querySelector(`#inspect-demo-canvas`),r=t?.getContext(`2d`),i=performance.now(),a=e=>{if(!t||!r||this.inspectIdx!==p||this.inspectTab!==`demo`)return;let o=(e-i)%2800/2800;n(r,t.width,t.height,m.name,x,o,!1),this.modalRaf=requestAnimationFrame(a)};this.modalRaf=requestAnimationFrame(a)}e.querySelector(`#tab-howto-demo`)?.addEventListener(`click`,()=>{this.inspectTab=`demo`,this.renderHowToModal(e,c,u,d)}),e.querySelector(`#tab-howto-muscle`)?.addEventListener(`click`,()=>{this.inspectTab=`muscle`,this.renderHowToModal(e,c,u,d)}),e.querySelector(`#tab-howto-guide`)?.addEventListener(`click`,()=>{this.inspectTab=`howto`,this.renderHowToModal(e,c,u,d)}),e.querySelector(`#btn-howto-replace`)?.addEventListener(`click`,()=>{this.replaceIdx=p,this.renderModals(c,u,d)}),e.querySelector(`#btn-rep-minus`)?.addEventListener(`click`,()=>{this.adjustStepValue(p,-1,u);let t=e.querySelector(`#val-rep-num`);t&&(t.textContent=j(m,this.forceMode))}),e.querySelector(`#btn-rep-plus`)?.addEventListener(`click`,()=>{this.adjustStepValue(p,1,u);let t=e.querySelector(`#val-rep-num`);t&&(t.textContent=j(m,this.forceMode))}),e.querySelector(`#btn-mod-prev`)?.addEventListener(`click`,()=>{this.inspectIdx=Math.max(0,p-1),this.renderHowToModal(e,c,u,d)}),e.querySelector(`#btn-mod-next`)?.addEventListener(`click`,()=>{this.inspectIdx=Math.min(this.steps.length-1,p+1),this.renderHowToModal(e,c,u,d)});let C=()=>{this.inspectIdx=null,this.render(c,u,d)};e.querySelector(`#btn-mod-close`)?.addEventListener(`click`,C),e.querySelector(`#hw-howto-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&C()})}advanceOrRest(e,t,n){this.completedCount+=1,this.playIdx+=1,this.playIdx<this.steps.length&&this.restTimerSec>0?(this.viewMode=`rest`,this.restTimerLeft=this.restTimerSec):this.viewMode=`playing`,this.render(e,t,n)}renderRest(n,r,a){let o=this.steps[this.playIdx],c=o?t(o):null,l=i()===`id`;o&&a.voiceCoach.announce({key:`rest_next_${this.playIdx}`,priority:`setup`,text:l?`Istirahat. Siapkan ${o.name}.`:`Rest. Next up: ${o.name}.`},Date.now()),n.innerHTML=`
      <div class="panel hw-rest-overlay">
        <div class="kicker">${s(`rest_heading`)}</div>
        <div id="rest-countdown" class="hw-rest-timer tabular">${A(this.restTimerLeft)}</div>
        ${o&&c?`<div class="stack-sm" style="align-items:center">
                ${e(o.name,c,`width:128px;height:86px`)}
                <div class="small muted">${s(`next_up`)} <strong style="color:var(--ink)">${v(o.name)}</strong> (${v(j(o,this.forceMode))})</div>
              </div>`:``}
        <div class="row" style="margin-top:8px">
          <button id="btn-rest-add" class="btn btn-pill">+15s</button>
          <button id="btn-rest-skip" class="btn btn-primary btn-pill">${s(`skip_rest`)}</button>
        </div>
      </div>
    `,this.timerInterval=window.setInterval(()=>{--this.restTimerLeft;let e=n.querySelector(`#rest-countdown`);e&&(e.textContent=A(Math.max(0,this.restTimerLeft))),this.restTimerLeft>0&&this.restTimerLeft<=3&&(this.metronome.playCountdownBeep(this.restTimerLeft),a.voiceCoach.announce({key:`cd_${this.playIdx}_${this.restTimerLeft}`,priority:`rep`,text:String(this.restTimerLeft)},Date.now())),this.restTimerLeft<=0&&(this.timerInterval!==null&&window.clearInterval(this.timerInterval),this.timerInterval=null,this.metronome.playCountdownBeep(0),a.voiceCoach.announce({key:`go_${this.playIdx}`,priority:`setup`,text:`Next exercise.`},Date.now()),this.viewMode=`playing`,this.render(n,r,a))},1e3),n.querySelector(`#btn-rest-add`)?.addEventListener(`click`,()=>{this.restTimerLeft+=15;let e=n.querySelector(`#rest-countdown`);e&&(e.textContent=A(this.restTimerLeft))}),n.querySelector(`#btn-rest-skip`)?.addEventListener(`click`,()=>{this.viewMode=`playing`,this.render(n,r,a)})}renderPlayer(e,n,r,a){let o=this.steps[this.playIdx];if(!o){this.finishWorkout(e,n,r,a);return}let c=i(),l=c===`id`,u=this.effectiveMode(o),d=o.targetValue,f=`
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${v(n.title)} &nbsp;|&nbsp; ${this.playIdx+1}/${this.steps.length}</div>
            <h2 style="margin:0">${v(o.name)}</h2>
          </div>
          <button id="btn-quit-player" class="btn btn-sm btn-pill">${s(`exit`)}</button>
        </div>
        <div class="row-between">
          <button id="btn-tempo-toggle" class="btn btn-sm btn-pill">Tempo 3-1-1: ${l?`Mati`:`Off`}</button>
          <span id="tempo-phase-pill" class="small muted tabular">${l?`Ritme kontrol otot`:`Controlled tempo`}</span>
        </div>
      </div>
    `,p=t(o),m=o.sets??(o.section===`Training`&&u===`reps`?3:1);e.innerHTML=`<div class="stack">${f}<div id="player-cam-host"></div></div>`;let h=e.querySelector(`#btn-tempo-toggle`),y=e.querySelector(`#tempo-phase-pill`);h?.addEventListener(`click`,()=>{this.metronome.isRunning()?(this.metronome.stop(),h.textContent=`Tempo 3-1-1: ${l?`Mati`:`Off`}`,h.classList.remove(`btn-active`),y&&(y.textContent=l?`Ritme kontrol otot`:`Controlled tempo`)):(this.metronome.setPattern(`3-1-1`),h.textContent=`Tempo 3-1-1: ${l?`Aktif`:`On`}`,h.classList.add(`btn-active`),this.metronome.start(e=>{y&&(y.textContent=e===`lower`?l?`TURUN PERLAHAN (3s)`:`LOWER SLOWLY (3s)`:e===`pause`?l?`TAHAN (1s)`:`PAUSE (1s)`:l?`ANGKAT / DORONG (1s)`:`DRIVE UP (1s)`)}))}),e.querySelector(`#btn-quit-player`)?.addEventListener(`click`,()=>{let t=c===`id`?`Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.`:`Exit this workout now? Current session progress will not be saved.`;window.confirm(t)&&(this.viewMode=`list`,this.render(e,n,a))});let _=e.querySelector(`#player-cam-host`);this.cameraPanel=new g({container:_,exerciseId:p,exerciseTitle:o.name,totalSets:m,targetRepsPerSet:d,targetMode:u,restBetweenSetsSec:35,targetRepsLabel:u===`time`?`${d}s ${c===`id`?`tahan benar`:`clean hold`}`:`${d} ${c===`id`?`rep`:`reps`}${m>1?` × ${m} set`:``}`,voiceCoach:a.voiceCoach,debugDefault:a.profile.debugOverlayDefault,guideDefault:a.profile.targetGuideDefault,onCompleteSet:t=>{this.metronome.stop(),this.totalCameraValid+=t.validReps,this.totalCameraRejected+=t.rejectedReps,this.advanceOrRest(e,n,a)},onCancel:()=>{let t=c===`id`?`Keluar dari sesi latihan sekarang?`:`Exit this workout now?`;window.confirm(t)&&(this.viewMode=`list`,this.render(e,n,a))}})}async finishWorkout(e,t,n,r){let i=Math.max(60,Math.round((Date.now()-this.startedAtMs)/1e3)),a=Math.round(this.steps.reduce((e,t)=>e+t.kcalEstimate,0)*Math.max(.3,this.completedCount/Math.max(1,this.steps.length))),o={id:`wk_${Date.now()}`,dateISO:r.todayISO,title:t.isChallenge?`Day ${n} — ${t.title}`:t.title,programId:t.id,dayNumber:n,durationSec:i,kcal:a,completedExercises:this.completedCount,totalExercises:this.steps.length,cameraValidReps:this.totalCameraValid,cameraRejectedReps:this.totalCameraRejected,createdAtISO:new Date().toISOString()};await r.store.saveHistory(o);let s=structuredClone(r.profile);t.isChallenge&&(s.challengeProgress={...s.challengeProgress??{},[t.id]:Math.min(t.daysTotal,n+1)},await r.store.saveProfile(s));let c=r.dayLogs[r.todayISO],l={dateISO:r.todayISO,planWeek:r.prescribedToday.planWeek,dayType:r.prescribedToday.dayType,status:r.activeMinimumMode?`completed_minimum`:`completed`,reducedModeUsed:r.profile.reducedMode.active,minimumModeUsed:r.activeMinimumMode,setLogs:c?.setLogs??[],progressionMessages:c?.progressionMessages??[],notes:o.title,updatedAtISO:new Date().toISOString()};await r.store.saveDayLog(l),await r.refreshState(!0),this.viewMode=`summary`,this.render(e,t,r)}renderSummary(e,t,n,r){let a=Math.max(1,Math.round((Date.now()-this.startedAtMs)/6e4)),o=Math.round(this.steps.reduce((e,t)=>e+t.kcalEstimate,0)*Math.max(.3,this.completedCount/Math.max(1,this.steps.length))),c=i(),l=c===`id`,u=d(this.selectedRpe,r.profile.dumbbellIncrementKg,c),f=t.isChallenge?n>=t.daysTotal?`<p class="small muted">${l?`Luar biasa! Seluruh tantangan 28 hari telah tuntas.`:`Awesome! Full 28-day challenge completed.`}</p>`:`<p class="small muted">${l?`Berikutnya: Hari`:`Next: Day`} ${n}.</p>`:``;e.innerHTML=`
      <div class="panel stack-sm">
        <div class="kicker">${s(`workout_saved`)}</div>
        <h1>${v(t.title)} — ${s(`workout_complete`)}</h1>
        <div class="home-metrics">
          <div class="metric-item">
            <span class="metric-label">${l?`Selesai`:`Completed`}</span>
            <span class="metric-value tabular">${this.completedCount}/${this.steps.length}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${l?`Durasi`:`Duration`}</span>
            <span class="metric-value tabular">${a} ${s(`mins`)}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${l?`AI Benar / Salah`:`AI Clean / Faults`}</span>
            <span class="metric-value tabular">${this.totalCameraValid} / ${this.totalCameraRejected}</span>
          </div>
        </div>

        <div class="panel-alt stack-sm">
          <div class="row-between">
            <strong class="small">${l?`Seberapa berat sesi ini? (RPE 6–10)`:`Session Effort Rating (RPE 6–10)`}</strong>
            <span class="pro-badge-soft tabular">RPE ${this.selectedRpe}</span>
          </div>
          <div class="row">
            ${[6,7,8,9,10].map(e=>`<button class="pill-tab ${this.selectedRpe===e?`is-active`:``}" data-rpe-pick="${e}">${e}</button>`).join(``)}
          </div>
          <p id="rpe-advice-txt" class="small muted" style="margin:0">${v(u.message)}</p>
        </div>

        ${f}
        <button id="btn-share-card" class="btn btn-full">${l?`Buat & Bagikan Kartu Latihan (PNG)`:`Create & Share Workout Card (PNG)`}</button>
        <div id="share-card-status" class="small muted" style="text-align:center"></div>
        <div class="row">
          <button id="btn-sum-report" class="hw-pill-cta" style="flex:1;height:46px">${s(`view_report`)}</button>
          <button id="btn-sum-home" class="btn btn-pill">${s(`done`)}</button>
        </div>
      </div>
    `;for(let i of e.querySelectorAll(`[data-rpe-pick]`))i.addEventListener(`click`,()=>{this.selectedRpe=Number(i.dataset.rpePick),this.renderSummary(e,t,n,r)});e.querySelector(`#btn-share-card`)?.addEventListener(`click`,async()=>{let n=e.querySelector(`#share-card-status`);n&&(n.textContent=l?`Membuat kartu latihan...`:`Generating share card...`);let{generateAndShareWorkoutCard:i}=await h(async()=>{let{generateAndShareWorkoutCard:e}=await import(`./ShareCardGenerator-BYL3Hz1B.js`);return{generateAndShareWorkoutCard:e}},__vite__mapDeps([0,1,2]),import.meta.url),s=await i({userName:r.syncClient.getStatus().user?.displayName??`Saitama Athlete`,workoutTitle:t.title,dateISO:r.todayISO,durationMin:a,kcal:o,completedExercises:this.completedCount,totalExercises:this.steps.length,aiCleanReps:this.totalCameraValid,aiFaultReps:this.totalCameraRejected,rpe:this.selectedRpe});n&&(n.textContent=s===`shared`?l?`Kartu latihan berhasil dibagikan!`:`Workout card shared!`:l?`Kartu latihan PNG berhasil diunduh!`:`Workout card PNG downloaded!`)}),e.querySelector(`#btn-sum-report`)?.addEventListener(`click`,()=>r.navigate(`report`)),e.querySelector(`#btn-sum-home`)?.addEventListener(`click`,()=>r.navigate(`today`))}};export{M as ProgramDetailController};
const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./ShareCardGenerator-DRCIZBH-.js","./index-CaqIoBGY.js","./index-BZKKDLVf.css"])))=>i.map(i=>d[i]);
import{_ as e,c as t,v as n}from"./universal-BguwPggP.js";import{A as r,D as i,E as a,H as o,K as s,U as c,V as l,W as u,Y as d,h as f,i as _,m,n as h,o as g,p,s as v,t as b,y}from"./index-CaqIoBGY.js";import{t as x}from"./CameraCoachPanel-CKgywyO7.js";var S=class{audioCtx=null;timerId=null;running=!1;pattern=`3-1-1`;tickIdx=0;ensureContext(){if(typeof window>`u`)return null;try{let e=window.AudioContext||window.webkitAudioContext;return e?(this.audioCtx||=new e,this.audioCtx.state===`suspended`&&this.audioCtx.resume(),this.audioCtx):null}catch{return null}}click(e,t,n=.2){let r=this.ensureContext();if(r)try{let i=r.createOscillator(),a=r.createGain();i.type=`triangle`,i.frequency.value=e;let o=r.currentTime;a.gain.setValueAtTime(.001,o),a.gain.linearRampToValueAtTime(n,o+.008),a.gain.exponentialRampToValueAtTime(.001,o+t/1e3),i.connect(a),a.connect(r.destination),i.start(o),i.stop(o+t/1e3+.02)}catch{}}playCountdownBeep(e){e===0?this.click(1046,180,.28):this.click(660,90,.2)}isRunning(){return this.running}getPattern(){return this.pattern}setPattern(e){this.pattern=e,this.tickIdx=0}start(e){this.stop(),this.running=!0,this.tickIdx=0;let t=()=>this.pattern===`2-1-2`?[`lower`,`lower`,`pause`,`lift`,`lift`]:this.pattern===`1-0-1`?[`lower`,`lift`]:[`lower`,`lower`,`lower`,`pause`,`lift`],n=()=>{if(!this.running)return;let n=t(),r=n[this.tickIdx%n.length];this.tickIdx+=1,r===`lower`?this.click(440,65,.16):r===`pause`?this.click(587,75,.2):this.click(880,95,.24),e?.(r)};n(),this.timerId=window.setInterval(n,1e3)}stop(){this.running=!1,this.timerId!==null&&(window.clearInterval(this.timerId),this.timerId=null)}},C=`saitama_prog_custom_v2_`,w=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>`,T=`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="14" y2="12"/><line x1="4" y1="17" x2="11" y2="17"/><circle cx="17.5" cy="15.5" r="2.5"/><path d="M17.5 11.5V13M17.5 18v1.5M13.5 15.5H15M20 15.5h1.5"/></svg>`,E=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="5" y1="9" x2="19" y2="9"/><line x1="5" y1="15" x2="19" y2="15"/></svg>`,D=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>`,O=`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>`,k=`<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>`,A=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="5" x2="6" y2="19"/><polygon points="18 5 9 12 18 19 18 5" fill="currentColor"/></svg>`,j=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="5" x2="18" y2="19"/><polygon points="6 5 15 12 6 19 6 5" fill="currentColor"/></svg>`,M=`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;function N(e){let t=Math.max(5,Math.round(e));return`${String(Math.floor(t/60)).padStart(2,`0`)}:${String(t%60).padStart(2,`0`)}`}function P(e,t){return(t===`auto`?e.mode:t)===`time`?N(e.targetValue):`x${e.targetValue}${e.sets&&e.sets>1?` × ${e.sets}`:``}`}var F=class{cameraPanel=null;modalRaf=null;timerInterval=null;viewMode=`list`;inspectIdx=null;inspectTab=`demo`;settingsOpen=!1;replaceIdx=null;playIdx=0;restTimerLeft=0;startedAtMs=0;totalCameraValid=0;totalCameraRejected=0;completedCount=0;loadedProgramId=null;steps=[];restTimerSec=15;forceMode=`auto`;cleanupBack=null;cleanupEsc=null;metronome=new S;selectedRpe=8;hrMonitorExpanded=!1;hrUnsub=null;lastHrUiUpdateMs=0;lastSessionHrMeta={};isWorkoutActive(){return this.viewMode===`playing`||this.viewMode===`rest`}dispose(){this.cameraPanel?.dispose(),this.cameraPanel=null,this.metronome.stop(),this.hrUnsub&&=(this.hrUnsub(),null),this.modalRaf!==null&&(cancelAnimationFrame(this.modalRaf),this.modalRaf=null),this.timerInterval!==null&&(window.clearInterval(this.timerInterval),this.timerInterval=null),this.cleanupBack?.(),this.cleanupBack=null,this.cleanupEsc?.(),this.cleanupEsc=null,f(!1)}resetForProgram(){this.dispose(),this.viewMode=`list`,this.inspectIdx=null,this.inspectTab=`demo`,this.settingsOpen=!1,this.replaceIdx=null,this.playIdx=0,this.loadedProgramId=null,this.totalCameraValid=0,this.totalCameraRejected=0,this.completedCount=0,this.hrMonitorExpanded=!1,this.lastSessionHrMeta={}}ensureProgramLoaded(e){if(!(this.loadedProgramId===e.id&&this.steps.length>0)){if(this.loadedProgramId=e.id,!e.isCustom)try{let t=localStorage.getItem(C+e.id);if(t){let e=JSON.parse(t);if(Array.isArray(e.steps)&&e.steps.length>0){this.steps=e.steps,this.restTimerSec=typeof e.restTimerSec==`number`?e.restTimerSec:15,this.forceMode=e.forceMode??`auto`;return}}}catch{}this.steps=g(e),this.restTimerSec=e.defaultRestSec??15,this.forceMode=`auto`}}persistCustomization(e){if(!e.isCustom)try{let t={steps:this.steps,restTimerSec:this.restTimerSec,forceMode:this.forceMode};localStorage.setItem(C+e.id,JSON.stringify(t))}catch{}}resetCustomization(e){this.steps=g(e),this.restTimerSec=e.defaultRestSec??15,this.forceMode=`auto`;try{localStorage.removeItem(C+e.id)}catch{}}effectiveMode(e){return this.forceMode===`auto`?e.mode:this.forceMode}adjustStepValue(e,t,n){let r=this.steps[e];if(!r)return 0;let i=this.effectiveMode(r),a=i===`time`?5*t:t;return r.targetValue=Math.min(i===`time`?300:200,Math.max(i===`time`?10:1,r.targetValue+a)),this.persistCustomization(n),r.targetValue}render(n,r,i){this.dispose(),this.ensureProgramLoaded(r);let a=i.profile.challengeProgress?.[r.id]??1,o=()=>{if(this.settingsOpen||this.replaceIdx!==null||this.inspectIdx!==null)return this.settingsOpen=!1,this.replaceIdx=null,this.inspectIdx=null,this.renderModals(n,r,i),!0;if(this.viewMode===`edit`)return this.viewMode=`list`,this.render(n,r,i),!0;if(this.viewMode===`playing`||this.viewMode===`rest`){let e=u()===`id`?`Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.`:`Exit this workout now? Current session progress will not be saved.`;return window.confirm(e)&&(this.viewMode=`list`,this.render(n,r,i)),!0}return!1};this.cleanupBack=m(o);let c=e=>{e.key===`Escape`&&(this.settingsOpen||this.replaceIdx!==null||this.inspectIdx!==null)&&(e.preventDefault(),o())};if(window.addEventListener(`keydown`,c),this.cleanupEsc=()=>window.removeEventListener(`keydown`,c),this.viewMode===`summary`){window.scrollTo({top:0}),this.renderSummary(n,r,a,i);return}if(this.viewMode===`rest`){window.scrollTo({top:0}),this.renderRest(n,r,i);return}if(this.viewMode===`playing`){window.scrollTo({top:0}),this.renderPlayer(n,r,a,i);return}if(this.viewMode===`edit`){window.scrollTo({top:0}),this.renderEditMode(n,r,i);return}let l=u(),d=[`Warm Up`,`Training`,`Cool Down`],f=v(this.steps),_=d.map(n=>{let r=this.steps.map((e,t)=>({ex:e,i:t})).filter(e=>(e.ex.section??`Training`)===n);if(r.length===0)return``;let i=r.map(({ex:n,i:r})=>{let i=P(n,this.forceMode),a=t(n);return`
              <div class="hw-ex-row">
                <div class="hw-ex-drag" aria-hidden="true">${E}</div>
                <button class="hw-ex-thumb-btn" data-inspect-idx="${r}" aria-label="View ${p(n.name)}">
                  ${e(n.name,a)}
                </button>
                <button class="hw-ex-main" data-inspect-idx="${r}">
                  <span class="hw-ex-name">${p(n.name)}</span>
                  <span class="hw-ex-sub tabular">${p(i)}</span>
                </button>
                <button class="hw-ex-replace" data-replace-idx="${r}" aria-label="${s(`replace`)}" title="${s(`replace`)}">${D}</button>
              </div>
            `}).join(``);return`<div class="hw-ex-sec-title">${s(n===`Warm Up`?`sec_warm_up`:n===`Cool Down`?`sec_cool_down`:`sec_training`)}</div>${i}`}).join(``);n.innerHTML=`
      <div class="hw-detail-wrap">
        <div class="hw-detail-hero">
          <img src="${p(r.image)}" alt="${p(r.title)}" />
          <div class="hw-detail-hero-scrim"></div>
          <div class="hw-detail-hero-top">
            <button id="btn-prog-back" class="hw-icon-btn" aria-label="Back">${w}</button>
            ${r.isCustom?`<button id="btn-prog-custom-edit" class="btn btn-sm btn-pill hw-ghost-btn">${l===`id`?`Edit Program`:`Edit Custom`}</button>`:``}
          </div>
        </div>

        <div class="hw-detail-sheet">
          <div class="hw-detail-title-row">
            <h1 class="hw-detail-title">${r.isChallenge?`${l===`id`?`HARI`:`DAY`} ${a}`:p(r.title)}</h1>
            <button id="btn-open-settings" class="hw-icon-btn-plain" aria-label="${s(`workout_settings`)}" title="${s(`workout_settings`)}">${T}</button>
          </div>

          <div class="hw-detail-meta tabular">
            <span class="hw-meta-item">${O} ${f} ${s(`mins`)}</span>
            <span class="hw-meta-item">${k} ${this.steps.length} ${s(`exercises`)}</span>
          </div>

          <div class="hw-ex-header">
            <h2>${s(`exercises`)}</h2>
            <button id="btn-open-edit" class="hw-link-btn">${s(`edit_link`)}</button>
          </div>

          <div class="hw-ex-list">${_}</div>
        </div>

        <div class="hw-sticky-start">
          <button id="btn-prog-start-bottom" class="hw-pill-cta">${s(`start`)}</button>
        </div>

        <div id="hw-modal-host"></div>
      </div>
    `,n.querySelector(`#btn-prog-back`)?.addEventListener(`click`,()=>i.navigate(`today`)),n.querySelector(`#btn-prog-custom-edit`)?.addEventListener(`click`,()=>i.openBuilder(r.id)),n.querySelector(`#btn-open-settings`)?.addEventListener(`click`,()=>{this.settingsOpen=!0,this.renderModals(n,r,i)}),n.querySelector(`#btn-open-edit`)?.addEventListener(`click`,()=>{this.viewMode=`edit`,this.render(n,r,i)}),n.querySelector(`#btn-prog-start-bottom`)?.addEventListener(`click`,()=>{i.voiceCoach.unlock(),this.viewMode=`playing`,this.playIdx=0,this.startedAtMs=Date.now(),this.totalCameraValid=0,this.totalCameraRejected=0,this.completedCount=0,this.render(n,r,i)});for(let e of n.querySelectorAll(`[data-inspect-idx]`))e.addEventListener(`click`,()=>{this.inspectIdx=Number(e.dataset.inspectIdx),this.inspectTab=`demo`,this.renderModals(n,r,i)});for(let e of n.querySelectorAll(`[data-replace-idx]`))e.addEventListener(`click`,()=>{this.replaceIdx=Number(e.dataset.replaceIdx),this.renderModals(n,r,i)});this.renderModals(n,r,i)}renderEditMode(n,r,i){let a=this.steps.map((n,r)=>{let i=P(n,this.forceMode),a=t(n);return`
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
            <button class="hw-ex-replace" data-replace-idx="${r}" aria-label="${s(`replace`)}" title="${s(`replace`)}">${D}</button>
          </div>
        `}).join(``);n.innerHTML=`
      <div class="stack-sm" style="padding-bottom:84px">
        <div class="hw-edit-header">
          <div class="row">
            <button id="btn-edit-back" class="hw-icon-btn-plain" aria-label="Back">${w}</button>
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
    `;let o=()=>{this.viewMode=`list`,this.render(n,r,i)};n.querySelector(`#btn-edit-back`)?.addEventListener(`click`,o),n.querySelector(`#btn-edit-done`)?.addEventListener(`click`,o),n.querySelector(`#btn-edit-reset`)?.addEventListener(`click`,()=>{this.resetCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-move-up]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.moveUp);if(t<=0)return;let a=this.steps[t-1];this.steps[t-1]=this.steps[t],this.steps[t]=a,this.persistCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-move-dn]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.moveDn);if(t>=this.steps.length-1)return;let a=this.steps[t+1];this.steps[t+1]=this.steps[t],this.steps[t]=a,this.persistCustomization(r),this.renderEditMode(n,r,i)});for(let e of n.querySelectorAll(`[data-edit-minus]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.editMinus);this.adjustStepValue(t,-1,r);let i=n.querySelector(`#edit-val-${t}`),a=this.steps[t];i&&a&&(i.textContent=P(a,this.forceMode))});for(let e of n.querySelectorAll(`[data-edit-plus]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.editPlus);this.adjustStepValue(t,1,r);let i=n.querySelector(`#edit-val-${t}`),a=this.steps[t];i&&a&&(i.textContent=P(a,this.forceMode))});for(let e of n.querySelectorAll(`[data-replace-idx]`))e.addEventListener(`click`,()=>{this.replaceIdx=Number(e.dataset.replaceIdx),this.renderModals(n,r,i)});this.renderModals(n,r,i)}renderModals(e,t,n){let r=e.querySelector(`#hw-modal-host`);r&&(this.modalRaf!==null&&(cancelAnimationFrame(this.modalRaf),this.modalRaf=null),this.settingsOpen?(f(!0),this.renderSettingsSheet(r,e,t,n)):this.replaceIdx===null?this.inspectIdx===null?(f(!1),r.innerHTML=``):(f(!0),this.renderHowToModal(r,e,t,n)):(f(!0),this.renderReplaceSheet(r,e,t,n)))}renderSettingsSheet(e,t,n,r){let i=[10,15,30,45,60],a=u();e.innerHTML=`
      <div class="hw-sheet-backdrop" id="hw-settings-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${s(`workout_settings`)}">
          <div class="row-between">
            <h2 style="margin:0;font-size:20px;font-weight:800">${s(`workout_settings`)}</h2>
            <button id="btn-set-close" class="hw-icon-btn-plain" aria-label="Close">${M}</button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${s(`sound_options`)}</span>
            <button id="btn-set-voice" class="btn btn-sm btn-pill ${r.voiceCoach.isEnabled()?`btn-primary`:``}">
              ${r.voiceCoach.isEnabled()?a===`id`?`Aktif`:`On`:a===`id`?`Mati`:`Off`}
            </button>
          </div>

          <div class="hw-sheet-row">
            <span style="font-weight:600">${s(`reps_time_mode`)}</span>
            <div class="hw-seg-tabs">
              <button class="hw-seg-tab ${this.forceMode===`auto`?`is-active`:``}" data-fmode="auto">Auto</button>
              <button class="hw-seg-tab ${this.forceMode===`reps`?`is-active`:``}" data-fmode="reps">${a===`id`?`Rep`:`Reps`}</button>
              <button class="hw-seg-tab ${this.forceMode===`time`?`is-active`:``}" data-fmode="time">${a===`id`?`Waktu`:`Time`}</button>
            </div>
          </div>

          <div class="hw-sheet-row" style="flex-direction:column;align-items:stretch;gap:10px">
            <div class="row-between">
              <span style="font-weight:600">${s(`rest_timer`)}</span>
              <span class="accent-text tabular" style="font-weight:700">${this.restTimerSec} ${a===`id`?`detik`:`secs`}</span>
            </div>
            <div class="row">
              ${i.map(e=>`<button class="btn btn-sm btn-pill ${this.restTimerSec===e?`btn-primary`:``}" data-rest-opt="${e}">${e}s</button>`).join(``)}
            </div>
          </div>

          <button id="btn-set-done" class="hw-pill-cta" style="margin-top:6px">${s(`done`).toUpperCase()}</button>
        </div>
      </div>
    `;let o=()=>{this.settingsOpen=!1,this.persistCustomization(n),this.render(t,n,r)};e.querySelector(`#btn-set-close`)?.addEventListener(`click`,o),e.querySelector(`#btn-set-done`)?.addEventListener(`click`,o),e.querySelector(`#hw-settings-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&o()}),e.querySelector(`#btn-set-voice`)?.addEventListener(`click`,()=>{let i=!r.voiceCoach.isEnabled();r.voiceCoach.setEnabled(i),i&&r.voiceCoach.speakImmediate(`Voice guide on.`),this.renderSettingsSheet(e,t,n,r)});for(let i of e.querySelectorAll(`[data-fmode]`))i.addEventListener(`click`,()=>{this.forceMode=i.dataset.fmode,this.persistCustomization(n),this.renderSettingsSheet(e,t,n,r)});for(let i of e.querySelectorAll(`[data-rest-opt]`))i.addEventListener(`click`,()=>{this.restTimerSec=Number(i.dataset.restOpt),this.persistCustomization(n),this.renderSettingsSheet(e,t,n,r)})}renderReplaceSheet(n,i,a,o){let c=this.replaceIdx;if(c===null)return;let l=this.steps[c];if(!l)return;let u=function(e){let t=new Set([e.toLowerCase()]),n=[];for(let e of r)for(let r of e.exercises){let e=r.name.toLowerCase();t.has(e)||(t.add(e),n.push({...r}))}return n}(l.name);n.innerHTML=`
      <div class="hw-sheet-backdrop" id="hw-replace-backdrop">
        <div class="hw-settings-sheet" role="dialog" aria-label="${s(`replace`)}">
          <div class="row-between">
            <h2 style="margin:0;font-size:18px;font-weight:800">${s(`replace`)} "${l.name}"</h2>
            <button id="btn-rep-close" class="hw-icon-btn-plain" aria-label="Close">${M}</button>
          </div>
          <div class="hw-ex-list" style="max-height:58dvh;overflow-y:auto">
            ${u.map((n,r)=>{let i=t(n);return`
                  <button class="hw-ex-row" data-pick-alt="${r}" style="border-left:none;border-right:none;border-top:none;cursor:pointer">
                    ${e(n.name,i)}
                    <div class="hw-ex-main">
                      <span class="hw-ex-name">${n.name}</span>
                      <span class="hw-ex-sub">${n.focusAreas.map(e=>d(e)).join(` • `)}</span>
                    </div>
                    <span class="accent-text small" style="font-weight:700">${s(`use_ex`)}</span>
                  </button>
                `}).join(``)}
          </div>
        </div>
      </div>
    `;let f=()=>{this.replaceIdx=null,this.renderModals(i,a,o)};n.querySelector(`#btn-rep-close`)?.addEventListener(`click`,f),n.querySelector(`#hw-replace-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&f()});for(let e of n.querySelectorAll(`[data-pick-alt]`))e.addEventListener(`click`,()=>{let t=u[Number(e.dataset.pickAlt)];t&&(this.steps[c]={...t,instructions:[...t.instructions],focusAreas:[...t.focusAreas],section:l.section??`Training`},this.persistCustomization(a)),this.replaceIdx=null,this.render(i,a,o)})}renderHowToModal(e,r,a,f){let _=this.inspectIdx;if(_===null)return;let m=this.steps[_];if(!m)return;let h=u(),g=this.effectiveMode(m),p=P(m,this.forceMode),v=o(m.name,m.instructions),b=c(m.name),y=l(g),x=t(m),S=i(m.name,m.focusAreas);if(e.innerHTML=`
      <div class="hw-howto-backdrop" id="hw-howto-backdrop">
        <div class="hw-howto-sheet" role="dialog" aria-label="${m.name}">
          <div class="hw-howto-header">
            <h2 class="hw-howto-title">${m.name}</h2>
            <button id="btn-howto-replace" class="hw-link-btn">${D} ${s(`replace`)}</button>
          </div>

          <div class="hw-howto-body">
            ${this.inspectTab===`demo`?`<div class="hw-preview-box hw-preview-wide">
                    <canvas id="inspect-demo-canvas" width="640" height="360" class="hw-preview-canvas"></canvas>
                  </div>`:this.inspectTab===`muscle`?S:`<div class="hw-preview-box" style="padding:18px;align-items:flex-start;flex-direction:column;gap:8px;justify-content:center">
                      <div class="hw-section-kicker" style="margin:0">${s(`instructions`)}</div>
                      ${v.map(e=>`<div class="small" style="color:var(--ink)">&bull; ${e}</div>`).join(``)}
                    </div>`}

            <div class="hw-seg-tabs">
              <button id="tab-howto-demo" class="hw-seg-tab ${this.inspectTab===`demo`?`is-active`:``}">${s(`tab_animation`)}</button>
              <button id="tab-howto-muscle" class="hw-seg-tab ${this.inspectTab===`muscle`?`is-active`:``}">${s(`tab_muscle`)}</button>
              <button id="tab-howto-guide" class="hw-seg-tab ${this.inspectTab===`howto`?`is-active`:``}">${s(`tab_howto`)}</button>
            </div>

            <div class="row-between" style="padding:4px 0">
              <span class="hw-section-kicker" style="margin:0">${s(g===`time`?`duration_lbl`:`reps_lbl`)}</span>
              <div class="hw-stepper">
                <button id="btn-rep-minus" class="hw-step-btn" aria-label="Decrease">&minus;</button>
                <span id="val-rep-num" class="hw-step-val tabular">${p}</span>
                <button id="btn-rep-plus" class="hw-step-btn" aria-label="Increase">+</button>
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${s(`instructions`)}</div>
              <div class="stack-sm">
                ${v.map(e=>`<p class="small" style="margin:0;color:var(--ink)">${e}</p>`).join(``)}
              </div>
            </div>

            <div>
              <div class="hw-section-kicker">${h===`id`?`OTOT TERDAMPAK`:`AFFECTED MUSCLES`}</div>
              <div class="hw-focus-pills" style="margin-bottom:10px">
                ${m.focusAreas.map(e=>`<span class="hw-focus-pill"><span class="hw-focus-dot"></span>${d(e)}</span>`).join(``)}
              </div>
              ${this.inspectTab===`muscle`?``:i(m.name,m.focusAreas)}
            </div>

            <div>
              <div class="hw-section-kicker">${s(`common_mistakes`)}</div>
              <div class="hw-mistake-list">
                ${b.map((e,t)=>`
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
                ${y.map(e=>`<li class="small">${e}</li>`).join(``)}
              </ul>
            </div>
          </div>

          <div class="hw-howto-footer">
            <div class="hw-nav-pair">
              <button id="btn-mod-prev" class="hw-circle-nav" ${_===0?`disabled`:``} aria-label="Previous">${A}</button>
              <span class="small muted tabular" style="font-weight:700;min-width:34px;text-align:center">${_+1}/${this.steps.length}</span>
              <button id="btn-mod-next" class="hw-circle-nav" ${_>=this.steps.length-1?`disabled`:``} aria-label="Next">${j}</button>
            </div>
            <button id="btn-mod-close" class="hw-pill-cta" style="height:44px;font-size:14.5px">${s(`close`)}</button>
          </div>
        </div>
      </div>
    `,this.inspectTab===`demo`){let t=e.querySelector(`#inspect-demo-canvas`),r=t?.getContext(`2d`),i=performance.now(),a=e=>{if(!t||!r||this.inspectIdx!==_||this.inspectTab!==`demo`)return;let o=(e-i)%2800/2800;n(r,t.width,t.height,m.name,x,o,!1),this.modalRaf=requestAnimationFrame(a)};this.modalRaf=requestAnimationFrame(a)}e.querySelector(`#tab-howto-demo`)?.addEventListener(`click`,()=>{this.inspectTab=`demo`,this.renderHowToModal(e,r,a,f)}),e.querySelector(`#tab-howto-muscle`)?.addEventListener(`click`,()=>{this.inspectTab=`muscle`,this.renderHowToModal(e,r,a,f)}),e.querySelector(`#tab-howto-guide`)?.addEventListener(`click`,()=>{this.inspectTab=`howto`,this.renderHowToModal(e,r,a,f)}),e.querySelector(`#btn-howto-replace`)?.addEventListener(`click`,()=>{this.replaceIdx=_,this.renderModals(r,a,f)}),e.querySelector(`#btn-rep-minus`)?.addEventListener(`click`,()=>{this.adjustStepValue(_,-1,a);let t=e.querySelector(`#val-rep-num`);t&&(t.textContent=P(m,this.forceMode))}),e.querySelector(`#btn-rep-plus`)?.addEventListener(`click`,()=>{this.adjustStepValue(_,1,a);let t=e.querySelector(`#val-rep-num`);t&&(t.textContent=P(m,this.forceMode))}),e.querySelector(`#btn-mod-prev`)?.addEventListener(`click`,()=>{this.inspectIdx=Math.max(0,_-1),this.renderHowToModal(e,r,a,f)}),e.querySelector(`#btn-mod-next`)?.addEventListener(`click`,()=>{this.inspectIdx=Math.min(this.steps.length-1,_+1),this.renderHowToModal(e,r,a,f)});let C=()=>{this.inspectIdx=null,this.render(r,a,f)};e.querySelector(`#btn-mod-close`)?.addEventListener(`click`,C),e.querySelector(`#hw-howto-backdrop`)?.addEventListener(`click`,e=>{e.target===e.currentTarget&&C()})}advanceOrRest(e,t,n){this.completedCount+=1,this.playIdx+=1,this.playIdx<this.steps.length&&this.restTimerSec>0?(this.viewMode=`rest`,this.restTimerLeft=this.restTimerSec):this.viewMode=`playing`,this.render(e,t,n)}renderRest(n,r,i){let a=this.steps[this.playIdx],o=a?t(a):null,c=u()===`id`;a&&i.voiceCoach.announce({key:`rest_next_${this.playIdx}`,priority:`setup`,text:c?`Istirahat. Siapkan ${a.name}.`:`Rest. Next up: ${a.name}.`},Date.now()),n.innerHTML=`
      <div class="panel hw-rest-overlay">
        <div class="kicker">${s(`rest_heading`)}</div>
        <div id="rest-countdown" class="hw-rest-timer tabular">${N(this.restTimerLeft)}</div>
        ${a&&o?`<div class="stack-sm" style="align-items:center">
                ${e(a.name,o,`width:128px;height:86px`)}
                <div class="small muted">${s(`next_up`)} <strong style="color:var(--ink)">${p(a.name)}</strong> (${p(P(a,this.forceMode))})</div>
              </div>`:``}
        <div class="row" style="margin-top:8px">
          <button id="btn-rest-add" class="btn btn-pill">+15s</button>
          <button id="btn-rest-skip" class="btn btn-primary btn-pill">${s(`skip_rest`)}</button>
        </div>
      </div>
    `,this.timerInterval=window.setInterval(()=>{--this.restTimerLeft;let e=n.querySelector(`#rest-countdown`);e&&(e.textContent=N(Math.max(0,this.restTimerLeft))),this.restTimerLeft>0&&this.restTimerLeft<=3&&(this.metronome.playCountdownBeep(this.restTimerLeft),i.voiceCoach.announce({key:`cd_${this.playIdx}_${this.restTimerLeft}`,priority:`rep`,text:String(this.restTimerLeft)},Date.now())),this.restTimerLeft<=0&&(this.timerInterval!==null&&window.clearInterval(this.timerInterval),this.timerInterval=null,this.metronome.playCountdownBeep(0),i.voiceCoach.announce({key:`go_${this.playIdx}`,priority:`setup`,text:`Next exercise.`},Date.now()),this.viewMode=`playing`,this.render(n,r,i))},1e3),n.querySelector(`#btn-rest-add`)?.addEventListener(`click`,()=>{this.restTimerLeft+=15;let e=n.querySelector(`#rest-countdown`);e&&(e.textContent=N(this.restTimerLeft))}),n.querySelector(`#btn-rest-skip`)?.addEventListener(`click`,()=>{this.viewMode=`playing`,this.render(n,r,i)})}renderPlayer(e,n,r,i){let a=this.steps[this.playIdx];if(!a){this.finishWorkout(e,n,r,i);return}let o=u(),c=o===`id`,l=this.effectiveMode(a),d=a.targetValue,f=i.wearable.liveHeartRate.getSnapshot(),m=f.isLiveIndicatorVisible&&f.currentBpm!==null,g=this.hrMonitorExpanded||m,v=m?h(f.currentBpm,i.profile.ageYears,c):null,b=m?`${f.deviceName||`BLE HR`} • LIVE`:f.signalFreshness===`signal_lost`?c?`Sinyal perangkat terputus`:`Signal lost`:f.signalFreshness===`waiting_for_data`?c?`Menunggu data`:`Waiting`:c?`Belum aktif`:`Not active`,y=`
      <div class="panel stack-sm">
        <div class="row-between">
          <div>
            <div class="kicker">${p(n.title)} &nbsp;|&nbsp; ${this.playIdx+1}/${this.steps.length}</div>
            <h2 style="margin:0">${p(a.name)}</h2>
          </div>
          <button id="btn-quit-player" class="btn btn-sm btn-pill">${s(`exit`)}</button>
        </div>
        <div class="row-between" style="gap:8px;flex-wrap:wrap">
          <button id="btn-tempo-toggle" class="btn btn-sm btn-pill">Tempo 3-1-1: ${c?`Mati`:`Off`}</button>
          <button id="btn-workout-hr-toggle" class="btn btn-sm btn-pill ${g?`btn-active`:``}" type="button">
            ${g?c?`Monitor HR: Aktif`:`HR Monitor: On`:c?`Aktifkan Monitor HR`:`Enable HR Monitor`}
          </button>
          <span id="tempo-phase-pill" class="small muted tabular">${c?`Ritme kontrol otot`:`Controlled tempo`}</span>
        </div>
        ${g?`
              <div id="wk-hr-card" class="panel-alt stack-sm">
                <div class="row-between" style="gap:8px;flex-wrap:wrap">
                  <strong class="small">${c?`Monitor Detak Jantung (BLE)`:`Heart Rate Monitor (BLE)`}</strong>
                  <span id="wk-hr-conn" class="fm-chip-cyan ${m?`cd-is-live`:``}">${p(b)}</span>
                </div>
                <div class="cd-status-grid">
                  <div class="cd-stat-box">
                    <span class="small muted">${c?`Saat Ini`:`Current`}</span>
                    <strong id="wk-hr-cur" class="tabular">${m?`${f.currentBpm} BPM`:`-- BPM`}</strong>
                  </div>
                  <div class="cd-stat-box">
                    <span class="small muted">${c?`Rata-rata / Maks`:`Avg / Max`}</span>
                    <strong id="wk-hr-avgmax" class="tabular">${f.averageBpm===null?`--`:f.averageBpm} / ${f.maxBpm===null?`--`:f.maxBpm} BPM</strong>
                  </div>
                  <div class="cd-stat-box">
                    <span class="small muted">${c?`Zona HR`:`HR Zone`}</span>
                    <strong id="wk-hr-zone">${p(v?v.label:`—`)}</strong>
                  </div>
                  <div class="cd-stat-box">
                    <span class="small muted">${c?`Durasi Sesi`:`Workout Duration`}</span>
                    <strong id="wk-hr-dur" class="tabular">${N(Math.max(0,Math.round((Date.now()-this.startedAtMs)/1e3)))}</strong>
                  </div>
                </div>
                <div id="wk-hr-graph">${_(f.chartData,c)}</div>
                <div class="cd-action-wrap">
                  <button id="btn-wk-hr-devices" type="button" class="btn btn-sm btn-pill">
                    ${c?`Hubungkan / Kelola Sensor BLE`:`Connect / Manage BLE Sensor`}
                  </button>
                </div>
              </div>
            `:``}
      </div>
    `,S=t(a),C=a.sets??(a.section===`Training`&&l===`reps`?3:1);if(e.innerHTML=`<div class="stack">${y}<div id="player-cam-host"></div></div>`,e.querySelector(`#btn-workout-hr-toggle`)?.addEventListener(`click`,()=>{this.hrMonitorExpanded=!g,this.renderPlayer(e,n,r,i)}),e.querySelector(`#btn-wk-hr-devices`)?.addEventListener(`click`,()=>{i.navigate(`devices`)}),this.hrUnsub&&=(this.hrUnsub(),null),g){let t=(t=!1)=>{let n=Date.now();if(!t&&n-this.lastHrUiUpdateMs<500)return;this.lastHrUiUpdateMs=n;let r=i.wearable.liveHeartRate.getSnapshot(),a=r.isLiveIndicatorVisible&&r.currentBpm!==null,o=a?h(r.currentBpm,i.profile.ageYears,c):null,s=e.querySelector(`#wk-hr-cur`),l=e.querySelector(`#wk-hr-avgmax`),u=e.querySelector(`#wk-hr-zone`),d=e.querySelector(`#wk-hr-dur`),f=e.querySelector(`#wk-hr-conn`),m=e.querySelector(`#wk-hr-graph`);s&&(s.textContent=a?`${r.currentBpm} BPM`:`-- BPM`),l&&(l.textContent=`${r.averageBpm===null?`--`:r.averageBpm} / ${r.maxBpm===null?`--`:r.maxBpm} BPM`),u&&(u.textContent=o?o.label:`—`),d&&(d.textContent=N(Math.max(0,Math.round((n-this.startedAtMs)/1e3)))),f&&(f.textContent=a?`${r.deviceName||`BLE HR`} • LIVE`:r.signalFreshness===`signal_lost`?c?`Sinyal perangkat terputus`:`Signal lost`:r.signalFreshness===`waiting_for_data`?c?`Menunggu data`:`Waiting`:c?`Belum aktif`:`Not active`,f.classList.toggle(`cd-is-live`,a)),m&&(m.innerHTML=_(r.chartData,c))};this.hrUnsub=i.wearable.liveHeartRate.subscribe(()=>t(!1))}let w=e.querySelector(`#btn-tempo-toggle`),T=e.querySelector(`#tempo-phase-pill`);w?.addEventListener(`click`,()=>{this.metronome.isRunning()?(this.metronome.stop(),w.textContent=`Tempo 3-1-1: ${c?`Mati`:`Off`}`,w.classList.remove(`btn-active`),T&&(T.textContent=c?`Ritme kontrol otot`:`Controlled tempo`)):(this.metronome.setPattern(`3-1-1`),w.textContent=`Tempo 3-1-1: ${c?`Aktif`:`On`}`,w.classList.add(`btn-active`),this.metronome.start(e=>{T&&(T.textContent=e===`lower`?c?`TURUN PERLAHAN (3s)`:`LOWER SLOWLY (3s)`:e===`pause`?c?`TAHAN (1s)`:`PAUSE (1s)`:c?`ANGKAT / DORONG (1s)`:`DRIVE UP (1s)`)}))}),e.querySelector(`#btn-quit-player`)?.addEventListener(`click`,()=>{let t=o===`id`?`Keluar dari sesi latihan sekarang? Progres sesi ini belum tersimpan.`:`Exit this workout now? Current session progress will not be saved.`;window.confirm(t)&&(this.viewMode=`list`,this.render(e,n,i))});let E=e.querySelector(`#player-cam-host`);this.cameraPanel=new x({container:E,exerciseId:S,exerciseTitle:a.name,totalSets:C,targetRepsPerSet:d,targetMode:l,restBetweenSetsSec:35,targetRepsLabel:l===`time`?`${d}s ${o===`id`?`tahan benar`:`clean hold`}`:`${d} ${o===`id`?`rep`:`reps`}${C>1?` × ${C} set`:``}`,voiceCoach:i.voiceCoach,debugDefault:i.profile.debugOverlayDefault,guideDefault:i.profile.targetGuideDefault,wearable:i.wearable,userAgeYears:i.profile.ageYears,onCompleteSet:t=>{this.metronome.stop(),this.totalCameraValid+=t.validReps,this.totalCameraRejected+=t.rejectedReps,this.advanceOrRest(e,n,i)},onCancel:()=>{let t=o===`id`?`Keluar dari sesi latihan sekarang?`:`Exit this workout now?`;window.confirm(t)&&(this.viewMode=`list`,this.render(e,n,i))}})}async finishWorkout(e,t,n,r){let i=Math.max(60,Math.round((Date.now()-this.startedAtMs)/1e3)),a=Math.round(this.steps.reduce((e,t)=>e+t.kcalEstimate,0)*Math.max(.3,this.completedCount/Math.max(1,this.steps.length)));this.lastSessionHrMeta=y(r.wearable);let o={id:`wk_${Date.now()}`,dateISO:r.todayISO,title:t.isChallenge?`Day ${n} — ${t.title}`:t.title,programId:t.id,dayNumber:n,durationSec:i,kcal:a,completedExercises:this.completedCount,totalExercises:this.steps.length,cameraValidReps:this.totalCameraValid,cameraRejectedReps:this.totalCameraRejected,createdAtISO:new Date().toISOString(),...this.lastSessionHrMeta};await r.store.saveHistory(o);let s=r.wearable.healthConnect.checkAvailability();if(s.authorizationState===`authorized`||s.authorizationState===`partial`){let e=r.syncClient.getStatus().user?.id??`local_user`;r.wearable.healthSync.onWorkoutCompleted(e)}let c=structuredClone(r.profile);t.isChallenge&&(c.challengeProgress={...c.challengeProgress??{},[t.id]:Math.min(t.daysTotal,n+1)},await r.store.saveProfile(c));let l=r.dayLogs[r.todayISO],u={dateISO:r.todayISO,planWeek:r.prescribedToday.planWeek,dayType:r.prescribedToday.dayType,status:r.activeMinimumMode?`completed_minimum`:`completed`,reducedModeUsed:r.profile.reducedMode.active,minimumModeUsed:r.activeMinimumMode,setLogs:l?.setLogs??[],progressionMessages:l?.progressionMessages??[],notes:o.title,updatedAtISO:new Date().toISOString()};await r.store.saveDayLog(u),await r.refreshState(!0),this.viewMode=`summary`,this.render(e,t,r)}renderSummary(e,t,n,r){let i=Math.max(1,Math.round((Date.now()-this.startedAtMs)/6e4)),o=Math.round(this.steps.reduce((e,t)=>e+t.kcalEstimate,0)*Math.max(.3,this.completedCount/Math.max(1,this.steps.length))),c=u(),l=c===`id`,d=a(this.selectedRpe,r.profile.dumbbellIncrementKg,c),f=this.lastSessionHrMeta,_=f.heartRateAverage===void 0?``:`
          <div class="panel-alt stack-sm">
            <div class="row-between">
              <strong class="small">${l?`Ringkasan Detak Jantung Sesi`:`Session Heart Rate Summary`}</strong>
              <span class="small muted">${p(f.heartRateSource??`BLE HR`)}</span>
            </div>
            <div class="cd-status-grid">
              <div class="cd-stat-box">
                <span class="small muted">${l?`Rata-rata BPM`:`Average BPM`}</span>
                <strong class="tabular">${f.heartRateAverage} BPM</strong>
              </div>
              <div class="cd-stat-box">
                <span class="small muted">${l?`Maks / Min BPM`:`Max / Min BPM`}</span>
                <strong class="tabular">${f.heartRateMaximum??`--`} / ${f.heartRateMinimum??`--`} BPM</strong>
              </div>
            </div>
          </div>
        `,m=t.isChallenge?n>=t.daysTotal?`<p class="small muted">${l?`Luar biasa! Seluruh tantangan 28 hari telah tuntas.`:`Awesome! Full 28-day challenge completed.`}</p>`:`<p class="small muted">${l?`Berikutnya: Hari`:`Next: Day`} ${n}.</p>`:``;e.innerHTML=`
      <div class="panel stack-sm">
        <div class="kicker">${s(`workout_saved`)}</div>
        <h1>${p(t.title)} — ${s(`workout_complete`)}</h1>
        <div class="home-metrics">
          <div class="metric-item">
            <span class="metric-label">${l?`Selesai`:`Completed`}</span>
            <span class="metric-value tabular">${this.completedCount}/${this.steps.length}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${l?`Durasi`:`Duration`}</span>
            <span class="metric-value tabular">${i} ${s(`mins`)}</span>
          </div>
          <div class="metric-item">
            <span class="metric-label">${l?`AI Benar / Salah`:`AI Clean / Faults`}</span>
            <span class="metric-value tabular">${this.totalCameraValid} / ${this.totalCameraRejected}</span>
          </div>
        </div>

        ${_}

        <div class="panel-alt stack-sm">
          <div class="row-between">
            <strong class="small">${l?`Seberapa berat sesi ini? (RPE 6–10)`:`Session Effort Rating (RPE 6–10)`}</strong>
            <span class="pro-badge-soft tabular">RPE ${this.selectedRpe}</span>
          </div>
          <div class="row">
            ${[6,7,8,9,10].map(e=>`<button class="pill-tab ${this.selectedRpe===e?`is-active`:``}" data-rpe-pick="${e}">${e}</button>`).join(``)}
          </div>
          <p id="rpe-advice-txt" class="small muted" style="margin:0">${p(d.message)}</p>
        </div>

        ${m}
        <button id="btn-share-card" class="btn btn-full">${l?`Buat & Bagikan Kartu Latihan (PNG)`:`Create & Share Workout Card (PNG)`}</button>
        <div id="share-card-status" class="small muted" style="text-align:center"></div>
        <div class="row">
          <button id="btn-sum-report" class="hw-pill-cta" style="flex:1;height:46px">${s(`view_report`)}</button>
          <button id="btn-sum-home" class="btn btn-pill">${s(`done`)}</button>
        </div>
      </div>
    `;for(let i of e.querySelectorAll(`[data-rpe-pick]`))i.addEventListener(`click`,()=>{this.selectedRpe=Number(i.dataset.rpePick),this.renderSummary(e,t,n,r)});e.querySelector(`#btn-share-card`)?.addEventListener(`click`,async()=>{let n=e.querySelector(`#share-card-status`);n&&(n.textContent=l?`Membuat kartu latihan...`:`Generating share card...`);let{generateAndShareWorkoutCard:a}=await b(async()=>{let{generateAndShareWorkoutCard:e}=await import(`./ShareCardGenerator-DRCIZBH-.js`);return{generateAndShareWorkoutCard:e}},__vite__mapDeps([0,1,2]),import.meta.url),s=await a({userName:r.syncClient.getStatus().user?.displayName??`Saitama Athlete`,workoutTitle:t.title,dateISO:r.todayISO,durationMin:i,kcal:o,completedExercises:this.completedCount,totalExercises:this.steps.length,aiCleanReps:this.totalCameraValid,aiFaultReps:this.totalCameraRejected,rpe:this.selectedRpe});n&&(n.textContent=s===`shared`?l?`Kartu latihan berhasil dibagikan!`:`Workout card shared!`:l?`Kartu latihan PNG berhasil diunduh!`:`Workout card PNG downloaded!`)}),e.querySelector(`#btn-sum-report`)?.addEventListener(`click`,()=>r.navigate(`report`)),e.querySelector(`#btn-sum-home`)?.addEventListener(`click`,()=>r.navigate(`today`))}};export{F as ProgramDetailController};
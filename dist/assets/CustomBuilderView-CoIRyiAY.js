import{_ as e,c as t}from"./universal-BguwPggP.js";import{A as n,K as r,W as i,Y as a,o,p,q as c}from"./index-CaqIoBGY.js";var l=[`Aerobic`,`Full Body`,`Abs`,`Arm`,`Forearm`,`Chest`,`Leg`,`Glutes`,`Back`,`Shoulder`,`Fat Burn`,`Mobility`];function u(u,d,f){let s=f?d.profile.customPrograms?.find(e=>e.id===f)??null:null,m=function(){let e=new Set,t=[];for(let r of n)for(let n of r.exercises){let i=n.name.toLowerCase();e.has(i)||(e.add(i),t.push({...n,instructions:[...n.instructions],focusAreas:[...n.focusAreas],equip:r.equipment}))}return t}(),h=s?.title??``,g=s?.category??`Build Muscle`,_=s?.bodyFocus??`Full Body`,v=s?.equipment??`Dumbbells (<=20 kg)`,y=s?.level??2,b=s?.restTimerSec??20,x=s?s.exercises.map(e=>({...e,instructions:[...e.instructions],focusAreas:[...e.focusAreas]})):[],S=``,C=`All`,w=``,T=()=>{let e=n.find(e=>!e.isChallenge&&e.bodyFocus===_&&e.level===y)??n.find(e=>!e.isChallenge&&e.bodyFocus===_)??n[0],t=o(e),r=v===`No Equipment`?t.filter(e=>!e.name.toLowerCase().includes(`dumbbell`)&&!e.name.toLowerCase().includes(`barbell`)):t;x=(r.length>=8?r:t).slice(0,14).map(e=>({...e,instructions:[...e.instructions],focusAreas:[...e.focusAreas]})),h.trim()||(h=i()===`id`?`Program ${c(_)} (${v===`No Equipment`?`Tanpa Alat`:`Dumbbell`})`:`My ${_} Plan`),w=``,O()},E=()=>{let e=S.trim().toLowerCase();return m.filter(t=>v===`No Equipment`&&/dumbbell|barbell|plate/i.test(t.name)||C!==`All`&&!t.focusAreas.join(` `).toLowerCase().includes(C.toLowerCase())&&!t.name.toLowerCase().includes(C.toLowerCase())?!1:!e||t.name.toLowerCase().includes(e)||t.focusAreas.some(t=>t.toLowerCase().includes(e))).slice(0,32)},D=()=>{let n=i(),o=E(),c=u.querySelector(`#cb-lib-list`);if(c){c.innerHTML=o.length>0?o.map((r,i)=>{let o=t(r),c=x.some(e=>e.name.toLowerCase()===r.name.toLowerCase());return`
                <div class="hw-ex-row">
                  ${e(r.name,o)}
                  <div class="hw-ex-main" style="cursor:default">
                    <span class="hw-ex-name">${p(r.name)}</span>
                    <span class="hw-ex-sub">${p(r.focusAreas.map(e=>a(e)).join(` • `))}</span>
                  </div>
                  <button class="btn btn-sm btn-pill ${c?``:`btn-primary`}" data-lib-add="${i}">
                    ${c?n===`id`?`+ Lagi`:`+ Again`:n===`id`?`+ Tambah`:`+ Add`}
                  </button>
                </div>
              `}).join(``):`<p class="small muted">${r(`no_matches`)}</p>`;for(let e of c.querySelectorAll(`[data-lib-add]`))e.addEventListener(`click`,()=>{let t=o[Number(e.dataset.libAdd)];t&&(x.push({id:`${t.id}_${Date.now()}_${x.length}`,name:t.name,mode:t.mode,targetValue:t.targetValue,focusAreas:[...t.focusAreas],instructions:[...t.instructions],kcalEstimate:t.kcalEstimate,...t.cameraId?{cameraId:t.cameraId}:{},...t.sets?{sets:t.sets}:{}}),w=``,O())})}},O=()=>{let n=i(),o=x.length>=3,f=x.length===0?`<p class="small muted">${r(`builder_empty`)}</p>`:x.map((r,i)=>{let a=t(r),o=r.mode===`time`?`${r.targetValue}s`:`x${r.targetValue}`;return`
                <div class="hw-ex-row">
                  <div class="hw-ex-drag">
                    <button class="hw-ex-move-btn" data-mv-up="${i}" ${i===0?`disabled`:``}>&#9650;</button>
                    <button class="hw-ex-move-btn" data-mv-dn="${i}" ${i===x.length-1?`disabled`:``}>&#9660;</button>
                  </div>
                  ${e(r.name,a)}
                  <div class="hw-ex-main" style="cursor:default">
                    <span class="hw-ex-name">${p(r.name)}</span>
                    <div class="hw-stepper">
                      <button class="hw-step-btn" data-b-minus="${i}">&minus;</button>
                      <span class="hw-step-val tabular">${o}</span>
                      <button class="hw-step-btn" data-b-plus="${i}">+</button>
                    </div>
                  </div>
                  <button class="hw-ex-replace" data-b-rem="${i}" title="${n===`id`?`Hapus`:`Remove`}">&times;</button>
                </div>
              `}).join(``);u.innerHTML=`
      <div class="stack" style="padding-bottom:28px">
        <div class="panel stack-sm">
          <div class="row-between">
            <h1 style="margin:0">${r(`builder_title`)}</h1>
            <button id="btn-builder-back" class="btn btn-sm btn-pill">&larr; ${n===`id`?`Kembali`:`Back`}</button>
          </div>

          <div class="field">
            <label for="cb-title">${r(`builder_name`)}</label>
            <input id="cb-title" class="input" type="text" maxlength="48" placeholder="${p(r(`builder_name_ph`))}" value="${p(h)}" />
          </div>

          <div class="builder-grid">
            <div class="field">
              <label for="cb-focus">${r(`focus_area`)}</label>
              <select id="cb-focus" class="input">
                ${l.map(e=>`<option value="${e}" ${e===_?`selected`:``}>${c(e)}</option>`).join(``)}
              </select>
            </div>
            <div class="field">
              <label for="cb-goal">${r(`builder_goal`)}</label>
              <select id="cb-goal" class="input">
                <option value="Build Muscle" ${g===`Build Muscle`?`selected`:``}>${n===`id`?`Bangun Otot`:`Build Muscle`}</option>
                <option value="Lose Weight" ${g===`Lose Weight`?`selected`:``}>${n===`id`?`Bakar Lemak / Lean`:`Lose Weight / Lean`}</option>
                <option value="Full Body" ${g===`Full Body`?`selected`:``}>${n===`id`?`Kebugaran Total`:`Full Body Fitness`}</option>
              </select>
            </div>
            <div class="field">
              <label for="cb-equip">${r(`builder_equip`)}</label>
              <select id="cb-equip" class="input">
                <option value="Dumbbells (<=20 kg)" ${v===`Dumbbells (<=20 kg)`?`selected`:``}>${n===`id`?`Hanya Dumbbell (<=20 kg)`:`Dumbbells Only (<=20 kg)`}</option>
                <option value="Mixed" ${v===`Mixed`?`selected`:``}>${n===`id`?`Dumbbell + Berat Badan`:`Dumbbells + Bodyweight`}</option>
                <option value="No Equipment" ${v===`No Equipment`?`selected`:``}>${n===`id`?`Tanpa Alat (Bodyweight)`:`No Equipment (Bodyweight)`}</option>
              </select>
            </div>
            <div class="field">
              <label for="cb-rest">${r(`rest_timer`)}</label>
              <select id="cb-rest" class="input">
                ${[10,15,20,30,45,60].map(e=>`<option value="${e}" ${e===b?`selected`:``}>${e} ${n===`id`?`detik`:`secs`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="row">
            <button id="btn-cb-auto" class="btn btn-sm btn-pill btn-primary">${r(`builder_auto_btn`)}</button>
            ${s?`<button id="btn-cb-delete" class="btn btn-sm btn-pill">${n===`id`?`Hapus Program`:`Delete Plan`}</button>`:``}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${r(`builder_selected`)} (${x.length})</h2>
            <span class="small muted">${n===`id`?`Semua gerakan aktif AI Kamera`:`All moves AI Camera enabled`}</span>
          </div>
          <div class="hw-ex-list">${f}</div>
          ${w?`<div class="panel-fault small">${p(w)}</div>`:``}
          <button id="btn-cb-save" class="hw-pill-cta" ${o?``:`disabled style="opacity:0.5;cursor:not-allowed"`}>
            ${o?r(`builder_save`):`${n===`id`?`Pilih min. 3 gerakan`:`Pick at least 3 moves`} (${x.length}/3)`}
          </button>
        </div>

        <div class="panel stack-sm">
          <h2 style="margin:0">${r(`builder_library`)}</h2>
          <input id="cb-lib-search" class="input" type="search" placeholder="${n===`id`?`Cari gerakan (squat, curl, row, plank...)`:`Search exercise (squat, curl, row, plank...)`}" value="${p(S)}" />
          <div class="scroll-strip">
            ${[`All`,`Aerobic`,`Chest`,`Back`,`Shoulders`,`Biceps`,`Triceps`,`Forearms`,`Abs`,`Quads`,`Glutes`,`Cardio`].map(e=>`<button class="pill-tab ${C===e?`is-active`:``}" data-lib-tag="${e}">${e===`All`?n===`id`?`Semua`:`All`:a(e)}</button>`).join(``)}
          </div>
          <div id="cb-lib-list" class="hw-ex-list"></div>
        </div>
      </div>
    `,D(),u.querySelector(`#btn-builder-back`)?.addEventListener(`click`,()=>d.navigate(`today`)),u.querySelector(`#cb-title`)?.addEventListener(`input`,e=>{h=e.currentTarget.value}),u.querySelector(`#cb-focus`)?.addEventListener(`change`,e=>{_=e.currentTarget.value}),u.querySelector(`#cb-goal`)?.addEventListener(`change`,e=>{g=e.currentTarget.value}),u.querySelector(`#cb-equip`)?.addEventListener(`change`,e=>{v=e.currentTarget.value,D()}),u.querySelector(`#cb-rest`)?.addEventListener(`change`,e=>{b=Number(e.currentTarget.value)}),u.querySelector(`#btn-cb-auto`)?.addEventListener(`click`,T);let m=u.querySelector(`#cb-lib-search`);m?.addEventListener(`input`,()=>{S=m.value,D()});for(let e of u.querySelectorAll(`[data-lib-tag]`))e.addEventListener(`click`,()=>{C=e.dataset.libTag??`All`;for(let e of u.querySelectorAll(`[data-lib-tag]`))e.classList.toggle(`is-active`,(e.dataset.libTag??`All`)===C);D()});for(let e of u.querySelectorAll(`[data-mv-up]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.mvUp);if(t<=0)return;let n=x[t-1];x[t-1]=x[t],x[t]=n,O()});for(let e of u.querySelectorAll(`[data-mv-dn]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.mvDn);if(t>=x.length-1)return;let n=x[t+1];x[t+1]=x[t],x[t]=n,O()});for(let e of u.querySelectorAll(`[data-b-minus]`))e.addEventListener(`click`,()=>{let t=x[Number(e.dataset.bMinus)];if(!t)return;let n=t.mode===`time`?5:1;t.targetValue=Math.max(t.mode===`time`?10:1,t.targetValue-n),O()});for(let e of u.querySelectorAll(`[data-b-plus]`))e.addEventListener(`click`,()=>{let t=x[Number(e.dataset.bPlus)];if(!t)return;let n=t.mode===`time`?5:1;t.targetValue=Math.min(t.mode===`time`?300:200,t.targetValue+n),O()});for(let e of u.querySelectorAll(`[data-b-rem]`))e.addEventListener(`click`,()=>{x.splice(Number(e.dataset.bRem),1),O()});u.querySelector(`#btn-cb-delete`)?.addEventListener(`click`,async()=>{if(!s)return;let e=structuredClone(d.profile);e.customPrograms=(e.customPrograms??[]).filter(e=>e.id!==s.id),await d.store.saveProfile(e),await d.refreshState(!0),d.navigate(`today`)}),u.querySelector(`#btn-cb-save`)?.addEventListener(`click`,async()=>{if(x.length<3){w=r(`builder_empty`),O();return}let e=h.trim()||(i()===`id`?`Latihan Kustom ${c(_)}`:`Custom ${_} Plan`),t=s?.id??`custom_${Date.now()}`,n={id:t,title:e,subtitle:i()===`id`?`${x.length} gerakan kustom • ${v}`:`${x.length} custom moves • ${v}`,category:g,bodyFocus:_,level:y,equipment:v,restTimerSec:b,exercises:x,createdAtISO:s?.createdAtISO??new Date().toISOString(),updatedAtISO:new Date().toISOString()},a=structuredClone(d.profile),o=(a.customPrograms??[]).filter(e=>e.id!==t);o.unshift(n),a.customPrograms=o,await d.store.saveProfile(a),await d.refreshState(!0),d.openProgram(t)})};O()}export{u as renderCustomBuilderView};
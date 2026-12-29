import{_ as e,c as t}from"./universal-BS13BLNJ.js";import{I as n,R as r,S as i,V as a,r as o,v,z as c}from"./index-aIMqDDXZ.js";var l=[`Aerobic`,`Full Body`,`Abs`,`Arm`,`Forearm`,`Chest`,`Leg`,`Glutes`,`Back`,`Shoulder`,`Fat Burn`,`Mobility`];function u(u,d,f){let p=f?d.profile.customPrograms?.find(e=>e.id===f)??null:null,m=function(){let e=new Set,t=[];for(let n of i)for(let r of n.exercises){let i=r.name.toLowerCase();e.has(i)||(e.add(i),t.push({...r,instructions:[...r.instructions],focusAreas:[...r.focusAreas],equip:n.equipment}))}return t}(),h=p?.title??``,g=p?.category??`Build Muscle`,_=p?.bodyFocus??`Full Body`,s=p?.equipment??`Dumbbells (<=20 kg)`,y=p?.level??2,b=p?.restTimerSec??20,x=p?p.exercises.map(e=>({...e,instructions:[...e.instructions],focusAreas:[...e.focusAreas]})):[],S=``,C=`All`,w=``,T=()=>{let e=i.find(e=>!e.isChallenge&&e.bodyFocus===_&&e.level===y)??i.find(e=>!e.isChallenge&&e.bodyFocus===_)??i[0],t=o(e),r=s===`No Equipment`?t.filter(e=>!e.name.toLowerCase().includes(`dumbbell`)&&!e.name.toLowerCase().includes(`barbell`)):t;x=(r.length>=8?r:t).slice(0,14).map(e=>({...e,instructions:[...e.instructions],focusAreas:[...e.focusAreas]})),h.trim()||(h=n()===`id`?`Program ${c(_)} (${s===`No Equipment`?`Tanpa Alat`:`Dumbbell`})`:`My ${_} Plan`),w=``,O()},E=()=>{let e=S.trim().toLowerCase();return m.filter(t=>s===`No Equipment`&&/dumbbell|barbell|plate/i.test(t.name)||C!==`All`&&!t.focusAreas.join(` `).toLowerCase().includes(C.toLowerCase())&&!t.name.toLowerCase().includes(C.toLowerCase())?!1:!e||t.name.toLowerCase().includes(e)||t.focusAreas.some(t=>t.toLowerCase().includes(e))).slice(0,32)},D=()=>{let i=n(),o=E(),c=u.querySelector(`#cb-lib-list`);if(c){c.innerHTML=o.length>0?o.map((n,r)=>{let o=t(n),c=x.some(e=>e.name.toLowerCase()===n.name.toLowerCase());return`
                <div class="hw-ex-row">
                  ${e(n.name,o)}
                  <div class="hw-ex-main" style="cursor:default">
                    <span class="hw-ex-name">${v(n.name)}</span>
                    <span class="hw-ex-sub">${v(n.focusAreas.map(e=>a(e)).join(` • `))}</span>
                  </div>
                  <button class="btn btn-sm btn-pill ${c?``:`btn-primary`}" data-lib-add="${r}">
                    ${c?i===`id`?`+ Lagi`:`+ Again`:i===`id`?`+ Tambah`:`+ Add`}
                  </button>
                </div>
              `}).join(``):`<p class="small muted">${r(`no_matches`)}</p>`;for(let e of c.querySelectorAll(`[data-lib-add]`))e.addEventListener(`click`,()=>{let t=o[Number(e.dataset.libAdd)];t&&(x.push({id:`${t.id}_${Date.now()}_${x.length}`,name:t.name,mode:t.mode,targetValue:t.targetValue,focusAreas:[...t.focusAreas],instructions:[...t.instructions],kcalEstimate:t.kcalEstimate,...t.cameraId?{cameraId:t.cameraId}:{},...t.sets?{sets:t.sets}:{}}),w=``,O())})}},O=()=>{let i=n(),o=x.length>=3,f=x.length===0?`<p class="small muted">${r(`builder_empty`)}</p>`:x.map((n,r)=>{let a=t(n),o=n.mode===`time`?`${n.targetValue}s`:`x${n.targetValue}`;return`
                <div class="hw-ex-row">
                  <div class="hw-ex-drag">
                    <button class="hw-ex-move-btn" data-mv-up="${r}" ${r===0?`disabled`:``}>&#9650;</button>
                    <button class="hw-ex-move-btn" data-mv-dn="${r}" ${r===x.length-1?`disabled`:``}>&#9660;</button>
                  </div>
                  ${e(n.name,a)}
                  <div class="hw-ex-main" style="cursor:default">
                    <span class="hw-ex-name">${v(n.name)}</span>
                    <div class="hw-stepper">
                      <button class="hw-step-btn" data-b-minus="${r}">&minus;</button>
                      <span class="hw-step-val tabular">${o}</span>
                      <button class="hw-step-btn" data-b-plus="${r}">+</button>
                    </div>
                  </div>
                  <button class="hw-ex-replace" data-b-rem="${r}" title="${i===`id`?`Hapus`:`Remove`}">&times;</button>
                </div>
              `}).join(``);u.innerHTML=`
      <div class="stack" style="padding-bottom:28px">
        <div class="panel stack-sm">
          <div class="row-between">
            <h1 style="margin:0">${r(`builder_title`)}</h1>
            <button id="btn-builder-back" class="btn btn-sm btn-pill">&larr; ${i===`id`?`Kembali`:`Back`}</button>
          </div>

          <div class="field">
            <label for="cb-title">${r(`builder_name`)}</label>
            <input id="cb-title" class="input" type="text" maxlength="48" placeholder="${v(r(`builder_name_ph`))}" value="${v(h)}" />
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
                <option value="Build Muscle" ${g===`Build Muscle`?`selected`:``}>${i===`id`?`Bangun Otot`:`Build Muscle`}</option>
                <option value="Lose Weight" ${g===`Lose Weight`?`selected`:``}>${i===`id`?`Bakar Lemak / Lean`:`Lose Weight / Lean`}</option>
                <option value="Full Body" ${g===`Full Body`?`selected`:``}>${i===`id`?`Kebugaran Total`:`Full Body Fitness`}</option>
              </select>
            </div>
            <div class="field">
              <label for="cb-equip">${r(`builder_equip`)}</label>
              <select id="cb-equip" class="input">
                <option value="Dumbbells (<=20 kg)" ${s===`Dumbbells (<=20 kg)`?`selected`:``}>${i===`id`?`Hanya Dumbbell (<=20 kg)`:`Dumbbells Only (<=20 kg)`}</option>
                <option value="Mixed" ${s===`Mixed`?`selected`:``}>${i===`id`?`Dumbbell + Berat Badan`:`Dumbbells + Bodyweight`}</option>
                <option value="No Equipment" ${s===`No Equipment`?`selected`:``}>${i===`id`?`Tanpa Alat (Bodyweight)`:`No Equipment (Bodyweight)`}</option>
              </select>
            </div>
            <div class="field">
              <label for="cb-rest">${r(`rest_timer`)}</label>
              <select id="cb-rest" class="input">
                ${[10,15,20,30,45,60].map(e=>`<option value="${e}" ${e===b?`selected`:``}>${e} ${i===`id`?`detik`:`secs`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="row">
            <button id="btn-cb-auto" class="btn btn-sm btn-pill btn-primary">${r(`builder_auto_btn`)}</button>
            ${p?`<button id="btn-cb-delete" class="btn btn-sm btn-pill">${i===`id`?`Hapus Program`:`Delete Plan`}</button>`:``}
          </div>
        </div>

        <div class="panel stack-sm">
          <div class="row-between">
            <h2 style="margin:0">${r(`builder_selected`)} (${x.length})</h2>
            <span class="small muted">${i===`id`?`Semua gerakan aktif AI Kamera`:`All moves AI Camera enabled`}</span>
          </div>
          <div class="hw-ex-list">${f}</div>
          ${w?`<div class="panel-fault small">${v(w)}</div>`:``}
          <button id="btn-cb-save" class="hw-pill-cta" ${o?``:`disabled style="opacity:0.5;cursor:not-allowed"`}>
            ${o?r(`builder_save`):`${i===`id`?`Pilih min. 3 gerakan`:`Pick at least 3 moves`} (${x.length}/3)`}
          </button>
        </div>

        <div class="panel stack-sm">
          <h2 style="margin:0">${r(`builder_library`)}</h2>
          <input id="cb-lib-search" class="input" type="search" placeholder="${i===`id`?`Cari gerakan (squat, curl, row, plank...)`:`Search exercise (squat, curl, row, plank...)`}" value="${v(S)}" />
          <div class="scroll-strip">
            ${[`All`,`Aerobic`,`Chest`,`Back`,`Shoulders`,`Biceps`,`Triceps`,`Forearms`,`Abs`,`Quads`,`Glutes`,`Cardio`].map(e=>`<button class="pill-tab ${C===e?`is-active`:``}" data-lib-tag="${e}">${e===`All`?i===`id`?`Semua`:`All`:a(e)}</button>`).join(``)}
          </div>
          <div id="cb-lib-list" class="hw-ex-list"></div>
        </div>
      </div>
    `,D(),u.querySelector(`#btn-builder-back`)?.addEventListener(`click`,()=>d.navigate(`today`)),u.querySelector(`#cb-title`)?.addEventListener(`input`,e=>{h=e.currentTarget.value}),u.querySelector(`#cb-focus`)?.addEventListener(`change`,e=>{_=e.currentTarget.value}),u.querySelector(`#cb-goal`)?.addEventListener(`change`,e=>{g=e.currentTarget.value}),u.querySelector(`#cb-equip`)?.addEventListener(`change`,e=>{s=e.currentTarget.value,D()}),u.querySelector(`#cb-rest`)?.addEventListener(`change`,e=>{b=Number(e.currentTarget.value)}),u.querySelector(`#btn-cb-auto`)?.addEventListener(`click`,T);let m=u.querySelector(`#cb-lib-search`);m?.addEventListener(`input`,()=>{S=m.value,D()});for(let e of u.querySelectorAll(`[data-lib-tag]`))e.addEventListener(`click`,()=>{C=e.dataset.libTag??`All`;for(let e of u.querySelectorAll(`[data-lib-tag]`))e.classList.toggle(`is-active`,(e.dataset.libTag??`All`)===C);D()});for(let e of u.querySelectorAll(`[data-mv-up]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.mvUp);if(t<=0)return;let n=x[t-1];x[t-1]=x[t],x[t]=n,O()});for(let e of u.querySelectorAll(`[data-mv-dn]`))e.addEventListener(`click`,()=>{let t=Number(e.dataset.mvDn);if(t>=x.length-1)return;let n=x[t+1];x[t+1]=x[t],x[t]=n,O()});for(let e of u.querySelectorAll(`[data-b-minus]`))e.addEventListener(`click`,()=>{let t=x[Number(e.dataset.bMinus)];if(!t)return;let n=t.mode===`time`?5:1;t.targetValue=Math.max(t.mode===`time`?10:1,t.targetValue-n),O()});for(let e of u.querySelectorAll(`[data-b-plus]`))e.addEventListener(`click`,()=>{let t=x[Number(e.dataset.bPlus)];if(!t)return;let n=t.mode===`time`?5:1;t.targetValue=Math.min(t.mode===`time`?300:200,t.targetValue+n),O()});for(let e of u.querySelectorAll(`[data-b-rem]`))e.addEventListener(`click`,()=>{x.splice(Number(e.dataset.bRem),1),O()});u.querySelector(`#btn-cb-delete`)?.addEventListener(`click`,async()=>{if(!p)return;let e=structuredClone(d.profile);e.customPrograms=(e.customPrograms??[]).filter(e=>e.id!==p.id),await d.store.saveProfile(e),await d.refreshState(!0),d.navigate(`today`)}),u.querySelector(`#btn-cb-save`)?.addEventListener(`click`,async()=>{if(x.length<3){w=r(`builder_empty`),O();return}let e=h.trim()||(n()===`id`?`Latihan Kustom ${c(_)}`:`Custom ${_} Plan`),t=p?.id??`custom_${Date.now()}`,i={id:t,title:e,subtitle:n()===`id`?`${x.length} gerakan kustom • ${s}`:`${x.length} custom moves • ${s}`,category:g,bodyFocus:_,level:y,equipment:s,restTimerSec:b,exercises:x,createdAtISO:p?.createdAtISO??new Date().toISOString(),updatedAtISO:new Date().toISOString()},a=structuredClone(d.profile),o=(a.customPrograms??[]).filter(e=>e.id!==t);o.unshift(i),a.customPrograms=o,await d.store.saveProfile(a),await d.refreshState(!0),d.openProgram(t)})};O()}export{u as renderCustomBuilderView};
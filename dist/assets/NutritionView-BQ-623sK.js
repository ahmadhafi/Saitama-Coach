import{I as e,T as t,a as n,c as r,n as i,v as a}from"./index-pEoUbsPz.js";import{a as o,i as s,n as c,o as l,r as u,t as d}from"./nutrition-CAHW0Vk8.js";function f(e,t=768){let n=e instanceof HTMLVideoElement?e.videoWidth:e.naturalWidth||e.width,r=e instanceof HTMLVideoElement?e.videoHeight:e.naturalHeight||e.height;if(!n||!r)return null;let i=Math.min(1,t/Math.max(n,r)),a=Math.max(160,Math.round(n*i)),o=Math.max(120,Math.round(r*i)),s=document.createElement(`canvas`);s.width=a,s.height=o;let c=s.getContext(`2d`);if(!c)return null;c.drawImage(e,0,0,a,o);let l=s.toDataURL(`image/jpeg`,.8);return{dataUrl:l,base64:l.split(`,`)[1]??``,width:a,height:o}}function p(p,m){let h=`analytics`;try{sessionStorage.getItem(`saitama_nut_tab`)===`scanner`&&(h=`scanner`,sessionStorage.removeItem(`saitama_nut_tab`))}catch{}let g=`all`,_=!1,v=!1,y=!1,b=null,x=!1,S=`environment`,C=``,w=null,T=!1,E=null,D=1,O=``,k={checked:!1,configured:!1,isAdmin:!!m.syncClient.getStatus().user?.isAdmin},A=``,j=!1,M=()=>{if(b){for(let e of b.getTracks())e.stop();b=null}x=!1},N=()=>{window.location.hash.startsWith(`#/nutrition`)||(M(),window.removeEventListener(`hashchange`,N))};window.addEventListener(`hashchange`,N);let P=()=>{k.checked||(k.checked=!0,m.syncClient.fetchAiVisionStatus().then(e=>{k={checked:!0,configured:!!e.configured,isAdmin:!!(e.isAdmin??m.syncClient.getStatus().user?.isAdmin)},h===`scanner`&&R()}))},F=async(t=S)=>{let n=e()===`id`;if(M(),C=``,!navigator.mediaDevices?.getUserMedia)C=n?`Browser ini tidak mendukung kamera live. Gunakan tombol Galeri / Ambil Foto di bawah.`:`Live camera unavailable in this browser. Use the Gallery / Take Photo button below.`,R();else try{b=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:t},width:{ideal:1280},height:{ideal:960}},audio:!1}),S=t,x=!0,w=null,E=null,O=``,R()}catch{C=n?`Izin kamera belum aktif atau kamera tidak terdeteksi. Ketuk "Aktifkan Kamera" atau gunakan tombol Galeri/Foto.`:`Camera permission denied or no camera detected. Tap "Enable Camera" or use Gallery/Photo.`,R()}},I=async(t,n)=>{let r=e(),i=r===`id`;w=t,M(),T=!0,E=null,D=1,O=i?`AI Vision sedang menganalisis bahan makanan, porsi gram & makronutrisi...`:`AI Vision is analyzing food items, portion weights & macros...`,R();let a=await m.syncClient.analyzeFoodPhoto(n,`image/jpeg`,r);T=!1,E=a,O=a.ok?a.isFood===!1?i?`Tidak ada makanan terdeteksi pada foto ini. Arahkan kamera ke makanan lalu scan ulang.`:`No food detected in this photo. Point the camera at your meal and rescan.`:``:a.error??(i?`Analisis gagal.`:`Analysis failed.`),R()},ee=()=>{let e=m.wellnessLogs[m.todayISO];return e?{...e,meals:[...e.meals??[]],jointPainAreas:[...e.jointPainAreas??[]]}:{dateISO:m.todayISO,waterMl:0,meals:[],jointPainAreas:[],updatedAtISO:new Date().toISOString()}},L=async e=>{await m.store.saveWellness(e),await m.refreshState(!0),R()},R=()=>{let f=e()===`id`,S=ee(),M=m.weightLogs.length>0?m.weightLogs[m.weightLogs.length-1].weightKg:m.profile.weightKg??65,N=m.dayLogs[m.todayISO]?.status===`completed`||m.dayLogs[m.todayISO]?.status===`completed_minimum`||m.workoutHistory.some(e=>e.dateISO===m.todayISO),I=c(m.profile,M,N),B=l(S),H=r(S,m.profile),U=s(m.profile.fastingMode??`none`,S.fastingStartISO),W=o(m.measurements),G=Math.min(100,Math.round(B.proteinG/Math.max(1,I.proteinG)*100)),K=Math.min(100,Math.round(B.carbsG/Math.max(1,I.carbsG)*100)),q=Math.min(100,Math.round(B.fatG/Math.max(1,I.fatG)*100)),J=Math.min(100,Math.round(B.waterMl/Math.max(1,I.waterMl)*100)),Y=Math.max(0,I.calories-B.kcal),X=Math.min(1.25,Math.max(.2,B.kcal/Math.max(1,I.calories))),te=[{name:`Vitamin A`,pct:Math.min(120,Math.round(X*96+14)),val:Math.round(Math.min(1200,X*960+140)),goal:`1,000 µg`},{name:`Vitamin C`,pct:Math.min(130,Math.round(X*115+18)),val:Math.round(Math.min(130,X*115+18)),goal:`100 mg`},{name:f?`Kalsium`:`Calcium`,pct:Math.min(100,Math.round(X*82+10)),val:Math.round(Math.min(1e3,X*820+100)),goal:`1,000 mg`},{name:f?`Zat Besi`:`Iron`,pct:Math.min(100,Math.round(B.proteinG/Math.max(1,I.proteinG)*88+12)),val:Number(Math.min(15,B.proteinG/Math.max(1,I.proteinG)*13.2+1.8).toFixed(1)),goal:`15 mg`},{name:`Magnesium`,pct:Math.min(100,Math.round(X*78+12)),val:Math.round(Math.min(300,X*234+36)),goal:`300 mg`}],Z=`
      <div class="fm-mode-switch" role="tablist">
        <button id="nut-tab-scanner" class="fm-mode-btn ${h===`scanner`?`is-active`:``}" type="button" role="tab" aria-selected="${h===`scanner`}">
          ${i(`camera`,15)}
          <span>AI Food Scanner</span>
        </button>
        <button id="nut-tab-analytics" class="fm-mode-btn ${h===`analytics`?`is-active`:``}" type="button" role="tab" aria-selected="${h===`analytics`}">
          ${i(`activity`,15)}
          <span>Nutrition Analytics</span>
        </button>
      </div>
    `;if(h===`scanner`){P(),j||x||w||(j=!0,F(`environment`));let e=!!(E?.ok&&E.isFood!==!1),t=e?Math.round((E.totalKcal??0)*D):0,n=e?Math.round((E.proteinG??0)*D):0,r=e?Math.round((E.carbsG??0)*D):0,o=e?Math.round((E.fatG??0)*D):0,s=Math.max(1,n*4+r*4+o*9),c=Math.round(n*4/s*100),l=Math.round(r*4/s*100),u=Math.max(0,100-c-l),m=E?.items??[],h=A.trim().toLowerCase(),g=d.filter(e=>!h||e.nameId.toLowerCase().includes(h)||e.nameEn.toLowerCase().includes(h)).slice(0,8);if(p.innerHTML=`
        <div class="stack">
          ${Z}

          <!-- Screen 3 Top Header -->
          <div class="fm-s3-header">
            <div>
              <h1 class="fm-s1-title" style="margin:0">AI Food Scanner</h1>
              <div class="small muted">${x?f?`Kamera Live aktif — arahkan ke makanan lalu tekan shutter`:`Live camera active — aim at your meal and tap shutter`:w?f?`Foto tertangkap — analisis makronutrisi nyata`:`Photo captured — real macro analysis`:f?`Buka kamera live atau ambil foto makananmu`:`Open live camera or take a meal photo`}</div>
            </div>
            <button id="btn-flip-foodcam" class="fm-s3-icon-circle ${x?`is-on`:``}" type="button" title="${f?`Aktifkan / Balik Kamera`:`Enable / Flip Camera`}">
              ${i(`camera`,17)}
            </button>
          </div>

          <!-- LIVE CAMERA / REAL CAPTURED PHOTO VIEWFINDER -->
          <div class="fm-s3-viewfinder ${T?`is-scanning`:``}">
            <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${x&&!w?``:`display:none`}"></video>
            ${w?`<img id="food-scan-img" class="fm-scanner-media" src="${a(w)}" alt="${f?`Foto makanan yang dipindai`:`Captured meal photo`}" />`:x?``:`<div class="fm-s3-empty-cam">
                      <div class="fm-s3-empty-ico">${i(`camera`,30)}</div>
                      <div style="font-weight:800;font-size:15px">${f?`Kamera AI Food Vision`:`Live AI Food Vision Camera`}</div>
                      <div class="small muted" style="max-width:260px">${C?a(C):f?`Ketuk tombol di bawah untuk membuka kamera belakang secara langsung dan memindai makanan asli di depan Anda.`:`Tap below to open your rear camera live and scan the actual food in front of you.`}</div>
                      <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center">
                        <button id="btn-enable-live-cam" class="fm-lime-btn" type="button" style="padding:9px 16px;font-size:13px">
                          ${i(`camera`,15)} <span>${f?`Buka Kamera Live`:`Open Live Camera`}</span>
                        </button>
                        <label class="btn btn-sm btn-pill" style="cursor:pointer;margin:0">
                          ${i(`image`,14)} <span>${f?`Ambil / Pilih Foto`:`Take / Pick Photo`}</span>
                          <input id="input-food-photo-inline" type="file" accept="image/*" capture="environment" style="display:none" />
                        </label>
                      </div>
                    </div>`}
            <div class="fm-s3-vignette"></div>

            <!-- Live AR Crosshair while camera is live (before capture) -->
            ${x&&!w?`<div class="fm-ar-reticle" aria-hidden="true">
                    <span class="fm-ret-c tl"></span>
                    <span class="fm-ret-c tr"></span>
                    <span class="fm-ret-c bl"></span>
                    <span class="fm-ret-c br"></span>
                  </div>
                  <div class="fm-scanner-conf">
                    <span class="fm-live-dot"></span>
                    <span>${k.configured?`LIVE • GEMINI AI VISION`:`LIVE CAMERA`}</span>
                  </div>`:``}

            <!-- Real Gemini Vision Cyan AR Bounding Boxes over Captured Photo -->
            ${e?m.map((e,t)=>{let n=``,r=``;if(e.box_2d){let[t,i,a,o]=e.box_2d,s=Math.max(2,Math.min(92,i/10)),c=Math.max(2,Math.min(90,t/10)),l=Math.max(10,Math.min(96-s,(o-i)/10)),u=Math.max(10,Math.min(94-c,(a-t)/10)),d=c>14?c-9:Math.min(86,c+u+2),f=Math.min(58,s);n=`left:${s.toFixed(1)}%;top:${c.toFixed(1)}%;width:${l.toFixed(1)}%;height:${u.toFixed(1)}%`,r=`left:${f.toFixed(1)}%;top:${d.toFixed(1)}%`}else{let e=10+t%4*20;r=`left:${t%2==0?6:52}%;top:${e}%`}let o=Math.round(e.grams*D);return`
          ${n?`<div class="fm-s3-box" style="${n}"></div>`:``}
          <div class="fm-s3-pill" style="${r}">
            <span class="fm-s3-pill-ico">${i(`sparkles`,11)}</span>
            <span>${a(e.name)} ${o}g</span>
          </div>
        `}).join(``):``}

            <!-- Animated Laser Scanline while AI Vision is analyzing -->
            ${T?`<div class="fm-ar-reticle" aria-hidden="true">
                    <span class="fm-ret-c tl"></span><span class="fm-ret-c tr"></span>
                    <span class="fm-ret-c bl"></span><span class="fm-ret-c br"></span>
                    <div class="fm-ar-scanline"></div>
                  </div>
                  <div class="fm-scanner-conf"><span class="fm-live-dot"></span><span>${f?`Menganalisis AI Vision...`:`Analyzing with AI Vision...`}</span></div>`:``}
          </div>

          <!-- Exact Image 2 Bottom Shutter Bar: Gallery | Neon Shutter | Scan History -->
          <div class="fm-s3-shutter-bar">
            <label class="fm-s3-sub-btn" style="cursor:pointer" title="${f?`Ambil foto / pilih dari galeri`:`Take photo / gallery`}">
              ${i(`image`,19)}
              <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
            </label>

            <button id="btn-scan-analyze" class="fm-s3-shutter-main" type="button" ${T?`disabled`:``} title="${f?`Foto & Analisis Makanan`:`Capture & Analyze Meal`}">
              <span class="fm-s3-shutter-core"></span>
            </button>

            <button id="btn-toggle-scan-history" class="fm-s3-sub-btn ${y?`is-on`:``}" type="button" title="${f?`Riwayat Scan`:`Scan History`}">
              ${i(`history`,19)}
            </button>
          </div>

          <!-- REAL ANALYSIS RESULT CARD -->
          ${T?`<div class="fm-glass-card fm-s3-analysis stack-sm" style="text-align:center">
                  <div class="fm-s3-done-title" style="justify-content:center">
                    <span class="fm-s3-spark">${i(`sparkles`,18)}</span>
                    <span>${f?`AI Vision Sedang Menganalisis Foto Anda...`:`AI Vision Analyzing Your Food Photo...`}</span>
                  </div>
                  <div class="small muted">${f?`Mendeteksi setiap jenis makanan, estimasi gram, kalori & makronutrisi.`:`Detecting every visible food item, gram portion, calories & macros.`}</div>
                </div>`:e?`<div class="fm-glass-card fm-s3-analysis stack-sm">
                    <div class="row-between">
                      <div class="row" style="gap:9px">
                        <span class="fm-s3-spark">${i(`sparkles`,18)}</span>
                        <div>
                          <div class="fm-s3-done-title">
                            <span>AI Analysis Complete</span>
                            <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                          </div>
                          <div class="small muted" style="font-size:11.5px">${a(E.dishName??``)} &bull; ${E.confidencePct??92}%</div>
                        </div>
                      </div>
                      <button id="btn-rescan-live" class="btn btn-sm btn-pill" type="button">${f?`Scan Ulang`:`Rescan`}</button>
                    </div>

                    <div class="fm-s3-kcal-hero">
                      <span class="fm-s3-flame">${i(`flame`,22)}</span>
                      <div>
                        <div class="small muted" style="font-size:11px">${f?`Total Estimasi Kalori`:`Total Estimated Calories`}</div>
                        <div class="fm-s3-kcal-val tabular"><strong>${t}</strong> <span>kcal</span></div>
                      </div>
                    </div>

                    <div class="fm-s3-macro-3">
                      <div class="fm-s3-mcard is-cyan">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-cyan">${i(`dumbbell`,12)}</span><span>Protein</span></div>
                        <div class="fm-s3-mval tabular">${n}g</div>
                        <div class="fm-s3-mpct tabular">${c}%</div>
                      </div>
                      <div class="fm-s3-mcard is-amber">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-amber">${i(`leaf`,12)}</span><span>Carbs</span></div>
                        <div class="fm-s3-mval tabular">${r}g</div>
                        <div class="fm-s3-mpct tabular">${l}%</div>
                      </div>
                      <div class="fm-s3-mcard is-purple">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-purple">${i(`droplet`,12)}</span><span>Fats</span></div>
                        <div class="fm-s3-mval tabular">${o}g</div>
                        <div class="fm-s3-mpct tabular">${u}%</div>
                      </div>
                    </div>

                    <!-- Portion Multiplier -->
                    <div class="row-between small" style="padding-top:4px">
                      <span class="muted">${f?`Sesuaikan Porsi:`:`Adjust Portion:`}</span>
                      <div class="row" style="gap:5px">
                        ${[.5,1,1.5,2].map(e=>`<button class="fm-pill-tab ${D===e?`is-active`:``}" style="min-height:28px;padding:3px 10px;font-size:11.5px" type="button" data-portion-scale="${e}">${e}x</button>`).join(``)}
                      </div>
                    </div>

                    ${m.length>0?`<div class="stack-sm" style="gap:5px;padding-top:4px">
                            ${m.map(e=>`
                                  <div class="panel-alt row-between small tabular" style="padding:7px 10px">
                                    <strong>${a(e.name)} (${Math.round(e.grams*D)}g)</strong>
                                    <span class="muted">${Math.round(e.kcal*D)} kcal &bull; P ${Math.round(e.proteinG*D)}g</span>
                                  </div>
                                `).join(``)}
                          </div>`:``}

                    ${E?.notes?`<div class="small muted">${a(E.notes)}</div>`:``}

                    <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
                      ${i(`check`,16)}
                      <span>${f?`Simpan Hasil Scan ke Nutrisi Hari Ini`:`Save Scanned Meal to Today's Log`}</span>
                    </button>
                  </div>`:E&&!E.ok?`<div class="fm-glass-card fm-s3-analysis stack-sm">
                      <div class="row-between">
                        <strong style="color:var(--amber)">${E.code===`AI_KEY_NOT_CONFIGURED`?f?`Aktifkan Gemini AI Vision (1 Menit, Gratis)`:`Enable Gemini AI Vision (Free)`:f?`Mode Pencocokan Cepat`:`Quick Meal Match`}</strong>
                        <button id="btn-rescan-live" class="btn btn-sm btn-pill" type="button">${f?`Buka Kamera`:`Camera`}</button>
                      </div>
                      <p class="small muted" style="margin:0">${a(O)}</p>
                      ${E.code===`AI_KEY_NOT_CONFIGURED`?`<button id="btn-goto-ai-settings" class="fm-lime-btn" type="button" style="width:100%">
                              ${i(`sliders`,15)} <span>${f?`Buka Profil → Masukkan Gemini API Key`:`Open Profile → Set Gemini API Key`}</span>
                            </button>`:``}
                      <hr class="divider" />
                      <div class="small" style="font-weight:700">${f?`Atau catat makanan dari foto Anda sekarang:`:`Or quick-log the meal from your photo now:`}</div>
                      <input id="scan-quick-search" class="input" type="search" placeholder="${f?`Cari nasi, ayam, telur, tempe, salmon...`:`Search rice, chicken, eggs, salmon...`}" value="${a(A)}" />
                      <div class="meal-preset-grid">
                        ${g.map(e=>`
                              <button class="meal-chip-btn" type="button" data-quick-scan-log="${a(e.id)}">
                                <div class="meal-chip-title">${a(f?e.nameId:e.nameEn)}</div>
                                <div class="meal-chip-meta tabular">${a(e.portion)} &bull; ${e.kcal} kcal &bull; <strong>${e.proteinG}g P</strong></div>
                              </button>
                            `).join(``)}
                      </div>
                    </div>`:E?.ok&&E.isFood===!1?`<div class="fm-glass-card fm-s3-analysis stack-sm" style="text-align:center">
                        <strong style="color:var(--amber)">${f?`Makanan Tidak Terdeteksi`:`No Food Detected`}</strong>
                        <p class="small muted" style="margin:0">${a(O)}</p>
                        <button id="btn-rescan-live" class="fm-lime-btn" type="button" style="width:100%">
                          ${i(`camera`,16)} <span>${f?`Buka Kamera & Scan Ulang`:`Open Camera & Rescan`}</span>
                        </button>
                      </div>`:`<div class="fm-glass-card fm-s3-analysis stack-sm">
                        <div class="row-between">
                          <div class="row" style="gap:8px">
                            <span class="fm-s3-spark">${i(`sparkles`,17)}</span>
                            <strong>${f?`Siap Memindai Makanan Asli`:`Ready to Scan Real Food`}</strong>
                          </div>
                          <span class="fm-chip-cyan">${k.configured?`Gemini Vision ON`:`Live Cam`}</span>
                        </div>
                        <p class="small muted" style="margin:0">${f?`Arahkan kamera ke piring makanan Anda lalu tekan tombol shutter hijau-cyan di atas. AI Vision akan mendeteksi setiap bahan makanan, estimasi gram, kalori, dan makronutrisi secara otomatis.`:`Point your camera at your meal and tap the neon shutter above. AI Vision detects every visible ingredient, gram weight, calories, and macros automatically.`}</p>
                        ${!k.configured&&k.checked?`<button id="btn-goto-ai-settings" class="btn btn-sm" type="button" style="width:100%">
                                ${i(`sliders`,14)} <span>${f?`Atur Gemini API Key Gratis di Profil (Admin)`:`Configure Free Gemini API Key in Profile (Admin)`}</span>
                              </button>`:``}
                        ${O?`<div class="small accent-text" style="font-weight:700">${a(O)}</div>`:``}
                      </div>`}

          ${y?`<div class="fm-glass-card stack-sm" style="padding:14px">
                  <div class="row-between">
                    <h3 style="margin:0">${f?`Riwayat Scan & Makan Hari Ini`:`Today's Scan & Meal History`} (${S.meals.length})</h3>
                    <button id="btn-jump-analytics" class="fm-link-btn" type="button">${f?`Analitik ›`:`Analytics ›`}</button>
                  </div>
                  ${S.meals.length>0?S.meals.map(e=>`
                              <div class="panel-alt row-between small">
                                <div>
                                  <strong>${a(e.name)}</strong>
                                  <div class="muted tabular">${e.kcal} kcal &bull; P ${e.proteinG}g &bull; C ${e.carbsG}g &bull; F ${e.fatG}g</div>
                                </div>
                                <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                              </div>
                            `).join(``):`<p class="small muted" style="margin:0">${f?`Belum ada riwayat scan hari ini.`:`No meals logged yet today.`}</p>`}
                </div>`:``}
        </div>
      `,z(),V(S,f),x&&b&&!w){let e=p.querySelector(`#food-scan-video`);e&&(e.srcObject=b,e.play().catch(()=>{}))}return}let ne=d.filter(e=>g===`all`||e.category===g),Q=S.jointPainAreas??[],re=Q.map(e=>{let t=n[e];return`
          <div class="panel-alt small" style="border-left:3px solid var(--amber)">
            <strong>${f?t.labelId:t.labelEn}</strong>
            <div class="muted">${f?t.avoidId:t.avoidEn}</div>
            <div style="margin-top:3px;font-weight:600">${f?t.swapId:t.swapEn}</div>
          </div>
        `}).join(``),$=W?u({sex:m.profile.sex??`male`,heightCm:m.profile.heightCm,weightKg:M,waistCm:W.waistCm,neckCm:W.neckCm,...W.hipCm?{hipCm:W.hipCm}:{}}):null,ie=new Date(`${m.todayISO}T12:00:00`).toLocaleDateString(f?`id-ID`:`en-US`,{month:`short`,day:`numeric`,year:`numeric`});p.innerHTML=`
      <div class="stack">
        ${Z}

        <!-- Exact Screen 4 Header -->
        <div class="fm-s3-header">
          <div>
            <h1 class="fm-s1-title" style="margin:0">Nutrition Analytics</h1>
            <div class="small muted">${f?`Asupan harian & progres makronutrisi`:`Your daily intake & progress`}</div>
          </div>
          <span class="fm-s3-icon-circle">${i(`calendar`,16)}</span>
        </div>

        <!-- 1. Daily Caloric Dial + Remaining / Goal / Today Side Card -->
        <div class="fm-s4-hero-grid">
          <div class="fm-glass-card fm-s4-dial-card">
            ${function(e,t,n){let r=Math.min(100,Math.round(e/Math.max(1,t)*100)),i=2*Math.PI*46,a=i*(1-r/100);return`
    <div class="fm-s4-dial-wrap">
      <svg viewBox="0 0 120 120" class="fm-s4-dial-svg" aria-label="${e} / ${t} kcal">
        <defs>
          <linearGradient id="fmCalDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#39FF14" />
            <stop offset="55%" stop-color="#22C55E" />
            <stop offset="100%" stop-color="#00E5FF" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.09)" stroke-width="9.5" />
        <circle cx="60" cy="60" r="46" fill="none" stroke="url(#fmCalDialGrad)" stroke-width="9.5"
          stroke-linecap="round" transform="rotate(-90 60 60)"
          stroke-dasharray="${i.toFixed(1)}" stroke-dashoffset="${a.toFixed(1)}" />
      </svg>
      <div class="fm-s4-dial-center">
        <div class="fm-s4-dial-kicker">${n?`Kalori Harian`:`Daily Calories`}</div>
        <div class="fm-s4-dial-val tabular">${e.toLocaleString()}</div>
        <div class="fm-s4-dial-sub tabular">/ ${t.toLocaleString()} kcal</div>
        <div class="fm-s4-dial-pct tabular">${r}%</div>
      </div>
    </div>
  `}(B.kcal,I.calories,f)}
          </div>
          <div class="fm-glass-card fm-s4-summary-card">
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${i(`flame`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${f?`Sisa`:`Remaining`}</div>
                <div class="fm-s4-sum-val tabular">${Y.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${i(`utensils`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${f?`Target`:`Goal`}</div>
                <div class="fm-s4-sum-val tabular">${I.calories.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-cyan">${i(`target`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${f?`Hari Ini`:`Today`}</div>
                <div class="fm-s4-sum-val">${a(ie)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 2. Macronutrient Progress Bars (Cyan / Amber / Purple) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Macronutrient Progress</h2>
            <span class="small muted">Grams (g)</span>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-cyan">${i(`dumbbell`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#00E5FF">Protein</strong>
                <span class="tabular muted">${B.proteinG} / ${I.proteinG}g</span>
                <strong class="tabular">${G}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${G}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-amber">${i(`leaf`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#F59E0B">Carbohydrates</strong>
                <span class="tabular muted">${B.carbsG} / ${I.carbsG}g</span>
                <strong class="tabular">${K}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-amber" style="width:${K}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-purple">${i(`droplet`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#A855F7">Fats</strong>
                <span class="tabular muted">${B.fatG} / ${I.fatG}g</span>
                <strong class="tabular">${q}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-purple" style="width:${q}%"></div></div>
            </div>
          </div>
        </div>

        <!-- 3. Micronutrients Daily Goal Checklist -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Micronutrients</h2>
            <span class="small muted">${f?`Target Harian`:`Daily Goal`}</span>
          </div>
          <div class="fm-micro-list">
            ${te.map(e=>`
                  <div class="fm-micro-row tabular">
                    <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                    <span class="fm-micro-name">${a(e.name)}</span>
                    <span class="fm-micro-pct">${e.pct}%</span>
                    <span class="fm-micro-goal muted">${e.val} / ${e.goal}</span>
                  </div>
                `).join(``)}
          </div>
        </div>

        <!-- 4. Weekly Intake Vertical Bar Chart -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Weekly Intake</h2>
            <span class="small muted">Calories (kcal)</span>
          </div>
          ${function(e,n,r,i){let a=Array.from({length:7},(r,a)=>{let o=t(n,a-6),s=e[o]??null,c=l(s),u=new Date(`${o}T12:00:00`);return{iso:o,lbl:i?[`Min`,`Sen`,`Sel`,`Rab`,`Kam`,`Jum`,`Sab`][u.getDay()]:[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`][u.getDay()],kcal:c.kcal,isToday:o===n}}),o=Math.max(r*1.05,...a.map(e=>e.kcal),600),s=a.map((e,t)=>{let n=10+t*45.714285714285715+11.857142857142858,r=Math.max(e.kcal>0?10:5,e.kcal/o*90),i=110-r,a=e.isToday?`url(#fmWeekLime)`:e.kcal>0?`url(#fmWeekCyan)`:`rgba(0, 229, 255, 0.22)`;return`
        <g>
          <rect x="${n.toFixed(1)}" y="${i.toFixed(1)}" width="${22 .toFixed(1)}" height="${r.toFixed(1)}" rx="5" fill="${a}" />
          ${e.kcal>0?`<text x="${(n+11).toFixed(1)}" y="${(i-5).toFixed(1)}" text-anchor="middle" class="fm-chart-val">${e.kcal.toLocaleString()}</text>`:``}
          <text x="${(n+11).toFixed(1)}" y="127" text-anchor="middle" class="fm-chart-lbl ${e.isToday?`is-today`:``}">${e.lbl}</text>
        </g>
      `}).join(``);return`
    <svg viewBox="0 0 340 132" class="fm-trend-svg" aria-label="${i?`Asupan Mingguan`:`Weekly Intake`}">
      <defs>
        <linearGradient id="fmWeekLime" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#39FF14" />
          <stop offset="100%" stop-color="#16A34A" />
        </linearGradient>
        <linearGradient id="fmWeekCyan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#00E5FF" />
          <stop offset="100%" stop-color="#0284C7" />
        </linearGradient>
      </defs>
      ${s}
    </svg>
  `}(m.wellnessLogs,m.todayISO,I.calories,f)}
        </div>

        <!-- 5. Smart Hydration Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${f?`Hidrasi Pintar`:`Smart Hydration`}</div>
              <h2 style="margin:2px 0 0" class="tabular">${B.waterMl} / ${I.waterMl} ml <span class="small muted">(${J}%)</span></h2>
            </div>
            ${I.workoutWaterBonusMl>0?`<span class="fm-chip-cyan">+${I.workoutWaterBonusMl}ml</span>`:`<span class="fm-qa-ico is-cyan" style="width:34px;height:34px">${i(`droplet`,17)}</span>`}
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${J}%"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml</button>
            ${B.waterMl>=250?`<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>`:``}
          </div>
        </div>

        <!-- 6. 1-Tap Indonesian Meal Quick-Log -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${f?`Catat Cepat (1 Ketukan)`:`1-Tap Meal Quick-Log`}</div>
              <h2 style="margin:2px 0 0">${f?`Makanan Indonesia Harian`:`Everyday Indonesian Foods`}</h2>
            </div>
            <button id="btn-toggle-custom-meal" class="btn btn-sm btn-pill">${_?f?`Tutup`:`Close`:f?`+ Manual`:`+ Custom`}</button>
          </div>

          ${_?`<div class="panel-alt stack-sm">
                  <div class="field">
                    <label for="cm-name">${f?`Nama Makanan`:`Food Name`}</label>
                    <input id="cm-name" class="input" type="text" maxlength="40" placeholder="${f?`contoh: Soto Ayam / Gado-gado`:`e.g. Grilled Salmon Bowl`}" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label for="cm-kcal">Kalori (kkal)</label><input id="cm-kcal" class="input tabular" type="number" min="0" max="2500" value="350" /></div>
                    <div class="field"><label for="cm-prot">Protein (g)</label><input id="cm-prot" class="input tabular" type="number" min="0" max="150" value="25" /></div>
                    <div class="field"><label for="cm-carb">${f?`Karbo (g)`:`Carbs (g)`}</label><input id="cm-carb" class="input tabular" type="number" min="0" max="300" value="35" /></div>
                    <div class="field"><label for="cm-fat">${f?`Lemak (g)`:`Fat (g)`}</label><input id="cm-fat" class="input tabular" type="number" min="0" max="120" value="10" /></div>
                  </div>
                  <button id="btn-save-custom-meal" class="btn btn-primary btn-sm">${f?`Tambahkan ke Catatan Hari Ini`:`Add to Today`}</button>
                </div>`:``}

          <div class="scroll-strip">
            ${[[`all`,f?`Semua`:`All`],[`protein`,`Protein`],[`carb`,f?`Karbo`:`Carbs`],[`snack`,f?`Camilan/Buah`:`Snacks`],[`drink`,f?`Minuman`:`Drinks`]].map(([e,t])=>`<button class="fm-pill-tab ${g===e?`is-active`:``}" data-meal-cat="${e}">${t}</button>`).join(``)}
          </div>

          <div class="meal-preset-grid">
            ${ne.map(e=>`
                  <button class="meal-chip-btn" data-add-preset="${a(e.id)}">
                    <div class="meal-chip-title">${a(f?e.nameId:e.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${a(e.portion)} &bull; ${e.kcal} kkal &bull; <strong>${e.proteinG}g P</strong></div>
                  </button>
                `).join(``)}
          </div>

          <hr class="divider" />
          <h3 style="margin:0">${f?`Catatan Makan Hari Ini`:`Today's Logged Meals`} (${S.meals.length})</h3>
          ${S.meals.length>0?`<div class="stack-sm">
                  ${S.meals.map(e=>`
                        <div class="panel-alt row-between small">
                          <div>
                            <strong>${a(e.name)}</strong>
                            <div class="muted tabular">${e.kcal} kkal &bull; P ${e.proteinG}g &bull; K ${e.carbsG}g &bull; L ${e.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `).join(``)}
                </div>`:`<p class="small muted" style="margin:0">${f?`Belum ada makanan dicatat hari ini. Ketuk makanan di atas atau gunakan AI Food Scanner.`:`No meals logged yet today. Tap any preset above or open AI Food Scanner.`}</p>`}
        </div>

        <!-- 7. Intermittent Fasting Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${f?`Puasa & Intermittent Fasting`:`Fasting & IF 16:8`}</div>
              <h2 style="margin:2px 0 0">${a(f?U.phaseId:U.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800;color:var(--cyan)">${U.elapsedHours}h / ${U.targetHours}h</span>
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${U.pct}%"></div></div>
          <p class="small muted" style="margin:0">${a(f?U.tipId:U.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${S.fastingStartISO?f?`Akhiri Puasa (Buka)`:`End Fast`:f?`Mulai Timer Puasa`:`Start Fast Timer`}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${f?`Atur Mode Puasa`:`Fasting Settings`}</button>
          </div>
        </div>

        <!-- 8. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${f?`Kesiapan Tubuh & Tidur`:`Daily Readiness & Sleep`}</div>
              <h2 style="margin:2px 0 0">${H.score}/100 — ${a(f?H.labelId:H.labelEn)}</h2>
            </div>
            <span class="readiness-dot is-${H.level}"></span>
          </div>
          <p class="small muted" style="margin:0">${a(f?H.adviceId:H.adviceEn)}</p>

          <div class="grid-2">
            <div class="field">
              <label for="wl-sleep">${f?`Durasi Tidur (jam)`:`Sleep Hours`}</label>
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${S.sleepHours??7.8}" />
            </div>
            <div class="field">
              <label for="wl-sore">${f?`Tingkat Pegal (1–5)`:`Soreness (1–5)`}</label>
              <select id="wl-sore" class="select">
                ${[1,2,3,4,5].map(e=>`<option value="${e}" ${(S.soreness??2)===e?`selected`:``}>${e} — ${e===1?f?`Sangat Segar`:`Very Fresh`:e===2?f?`Ringan`:`Mild`:e===3?f?`Sedang`:`Moderate`:e===4?f?`Cukup Pegal`:`Sore`:f?`Sangat Lelah`:`Very Sore`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="field">
            <label>${f?`Ketidaknyamanan sendi hari ini (saran gerakan aman):`:`Joint discomfort today (safe exercise swaps):`}</label>
            <div class="row">
              ${[[`knee`,f?`Lutut`:`Knee`],[`shoulder`,f?`Bahu`:`Shoulder`],[`lower_back`,f?`Pinggang`:`Lower Back`],[`wrist`,f?`Pergelangan`:`Wrist`]].map(([e,t])=>`<button type="button" class="fm-pill-tab ${Q.includes(e)?`is-active`:``}" data-pain-chip="${e}">${t}</button>`).join(``)}
            </div>
          </div>

          ${re}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${f?`Simpan Check-in Kesiapan`:`Save Readiness Check-in`}</button>
        </div>

        <!-- 9. Body Measurements & US Navy Body Fat % -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${f?`Komposisi Tubuh • Metode US Navy`:`Body Composition • US Navy Method`}</div>
              <h2 style="margin:2px 0 0">${$?`${$.bodyFatPct}% ${f?`Lemak Tubuh`:`Body Fat`}`:f?`Ukur Lingkar Tubuh`:`Body Measurements`}</h2>
            </div>
            <button id="btn-toggle-meas" class="btn btn-sm btn-pill">${v?f?`Tutup`:`Close`:f?`Catat Ukuran`:`Log Tape`}</button>
          </div>

          ${$&&W?`<div class="report-top-3 panel-alt" style="padding:10px 8px">
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${$.bodyFatPct}%</div>
                    <div class="small muted">${a(f?$.categoryId:$.categoryEn)}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${$.leanMassKg} kg</div>
                    <div class="small muted">${f?`Massa Otot`:`Lean Mass`}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${W.waistCm} cm</div>
                    <div class="small muted">${f?`Pinggang`:`Waist`}</div>
                  </div>
                </div>`:`<p class="small muted" style="margin:0">${f?`Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang akurat.`:`Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.`}</p>`}

          ${v?`<div class="panel-alt stack-sm">
                  <div class="grid-2">
                    <div class="field"><label for="ms-waist">${f?`Lingkar Pinggang (cm)`:`Waist (cm)`}</label><input id="ms-waist" class="input tabular" type="number" step="0.5" min="45" max="160" value="${W?.waistCm??78}" /></div>
                    <div class="field"><label for="ms-neck">${f?`Lingkar Leher (cm)`:`Neck (cm)`}</label><input id="ms-neck" class="input tabular" type="number" step="0.5" min="24" max="60" value="${W?.neckCm??36}" /></div>
                    ${m.profile.sex===`female`?`<div class="field"><label for="ms-hip">${f?`Lingkar Pinggul (cm)`:`Hip (cm)`}</label><input id="ms-hip" class="input tabular" type="number" step="0.5" min="60" max="160" value="${W?.hipCm??95}" /></div>`:``}
                    <div class="field"><label for="ms-arm">${f?`Lingkar Lengan (cm, opsional)`:`Arm (cm, opt)`}</label><input id="ms-arm" class="input tabular" type="number" step="0.5" min="18" max="65" value="${W?.armCm??``}" /></div>
                  </div>
                  <button id="btn-save-meas" class="btn btn-primary btn-sm">${f?`Hitung & Simpan`:`Calculate & Save`}</button>
                </div>`:``}
        </div>
      </div>
    `,z(),p.querySelector(`#btn-water-250`)?.addEventListener(`click`,()=>{S.waterMl=Math.min(8e3,(S.waterMl??0)+250),L(S)}),p.querySelector(`#btn-water-500`)?.addEventListener(`click`,()=>{S.waterMl=Math.min(8e3,(S.waterMl??0)+500),L(S)}),p.querySelector(`#btn-water-minus`)?.addEventListener(`click`,()=>{S.waterMl=Math.max(0,(S.waterMl??0)-250),L(S)});for(let e of p.querySelectorAll(`[data-meal-cat]`))e.addEventListener(`click`,()=>{g=e.dataset.mealCat,R()});for(let e of p.querySelectorAll(`[data-add-preset]`))e.addEventListener(`click`,()=>{let t=d.find(t=>t.id===e.dataset.addPreset);if(!t)return;let n={id:`ml_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:f?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};S.meals.unshift(n),L(S)});for(let e of p.querySelectorAll(`[data-del-meal]`))e.addEventListener(`click`,()=>{let t=e.dataset.delMeal;S.meals=S.meals.filter(e=>e.id!==t),L(S)});p.querySelector(`#btn-toggle-custom-meal`)?.addEventListener(`click`,()=>{_=!_,R()}),p.querySelector(`#btn-save-custom-meal`)?.addEventListener(`click`,()=>{let e=p.querySelector(`#cm-name`)?.value.trim();if(!e)return;let t={id:`ml_${Date.now()}`,name:e,kcal:Math.max(0,Number(p.querySelector(`#cm-kcal`)?.value??0)),proteinG:Math.max(0,Number(p.querySelector(`#cm-prot`)?.value??0)),carbsG:Math.max(0,Number(p.querySelector(`#cm-carb`)?.value??0)),fatG:Math.max(0,Number(p.querySelector(`#cm-fat`)?.value??0)),loggedAtISO:new Date().toISOString()};S.meals.unshift(t),_=!1,L(S)}),p.querySelector(`#btn-fast-toggle`)?.addEventListener(`click`,async()=>{if((m.profile.fastingMode??`none`)===`none`){let e={...m.profile,fastingMode:`if_16_8`};await m.store.saveProfile(e)}S.fastingStartISO?delete S.fastingStartISO:S.fastingStartISO=new Date().toISOString(),await L(S)}),p.querySelector(`#btn-fast-settings`)?.addEventListener(`click`,()=>m.navigate(`settings`));for(let e of p.querySelectorAll(`[data-pain-chip]`))e.addEventListener(`click`,()=>{let t=e.dataset.painChip,n=new Set(S.jointPainAreas??[]);n.has(t)?n.delete(t):n.add(t),S.jointPainAreas=Array.from(n),L(S)});p.querySelector(`#btn-save-readiness`)?.addEventListener(`click`,()=>{S.sleepHours=Math.max(2,Math.min(14,Number(p.querySelector(`#wl-sleep`)?.value??7.8))),S.soreness=Number(p.querySelector(`#wl-sore`)?.value??2),L(S)}),p.querySelector(`#btn-toggle-meas`)?.addEventListener(`click`,()=>{v=!v,R()}),p.querySelector(`#btn-save-meas`)?.addEventListener(`click`,async()=>{let e=Number(p.querySelector(`#ms-waist`)?.value??0),t=Number(p.querySelector(`#ms-neck`)?.value??0),n=p.querySelector(`#ms-hip`)?.value,r=p.querySelector(`#ms-arm`)?.value;if(e<45||t<24)return;let i=n?Number(n):void 0,a=r?Number(r):void 0,o=u({sex:m.profile.sex??`male`,heightCm:m.profile.heightCm,weightKg:M,waistCm:e,neckCm:t,...i?{hipCm:i}:{}}),s={dateISO:m.todayISO,waistCm:e,neckCm:t,...i?{hipCm:i}:{},...a?{armCm:a}:{},...o?{bodyFatPct:o.bodyFatPct,leanMassKg:o.leanMassKg}:{},updatedAtISO:new Date().toISOString()};await m.store.saveMeasurement(s),v=!1,await m.refreshState(!0),R()})},z=()=>{p.querySelector(`#nut-tab-analytics`)?.addEventListener(`click`,()=>{M(),h=`analytics`,R()}),p.querySelector(`#nut-tab-scanner`)?.addEventListener(`click`,()=>{h=`scanner`,j=!1,O=``,R()})},B=e=>{let t=new FileReader;t.onload=()=>{if(typeof t.result!=`string`)return;let e=new Image;e.onload=()=>{let t=f(e,768);t&&I(t.dataUrl,t.base64)},e.src=t.result},t.readAsDataURL(e)},V=(e,t)=>{p.querySelector(`#btn-jump-analytics`)?.addEventListener(`click`,()=>{M(),h=`analytics`,R()}),p.querySelector(`#btn-goto-ai-settings`)?.addEventListener(`click`,()=>{M(),m.navigate(`settings`)}),p.querySelector(`#btn-toggle-scan-history`)?.addEventListener(`click`,()=>{y=!y,R()}),p.querySelector(`#btn-enable-live-cam`)?.addEventListener(`click`,()=>{F(`environment`)}),p.querySelector(`#btn-rescan-live`)?.addEventListener(`click`,()=>{F(S)}),p.querySelector(`#btn-flip-foodcam`)?.addEventListener(`click`,()=>{F(x&&!w&&S===`environment`?`user`:`environment`)});let n=e=>{let t=e.currentTarget.files?.[0];t&&B(t)};p.querySelector(`#input-food-photo`)?.addEventListener(`change`,n),p.querySelector(`#input-food-photo-inline`)?.addEventListener(`change`,n),p.querySelector(`#btn-scan-analyze`)?.addEventListener(`click`,()=>{if(!T){if(x&&!w){let e=p.querySelector(`#food-scan-video`);if(e&&e.videoWidth>0){let t=f(e,768);if(t){I(t.dataUrl,t.base64);return}}}F(w?S:`environment`)}});for(let e of p.querySelectorAll(`[data-portion-scale]`))e.addEventListener(`click`,()=>{D=Number(e.dataset.portionScale??1),R()});p.querySelector(`#btn-log-scanned-meal`)?.addEventListener(`click`,async()=>{if(!E?.ok)return;let n=Math.round((E.totalKcal??0)*D),r=Math.round((E.proteinG??0)*D),i=Math.round((E.carbsG??0)*D),a=Math.round((E.fatG??0)*D),o={id:`ml_ai_${Date.now()}`,name:`${E.dishName??`Scanned Meal`}${D===1?``:` (${D}x)`}`,kcal:n,proteinG:r,carbsG:i,fatG:a,loggedAtISO:new Date().toISOString()};e.meals.unshift(o),O=t?`Tersimpan! +${n} kcal (+${r}g protein) masuk ke Nutrition Analytics.`:`Saved! +${n} kcal (+${r}g protein) added to Nutrition Analytics.`,E=null,w=null,await L(e)}),p.querySelector(`#scan-quick-search`)?.addEventListener(`input`,e=>{A=e.target.value,R()});for(let n of p.querySelectorAll(`[data-quick-scan-log]`))n.addEventListener(`click`,async()=>{let r=d.find(e=>e.id===n.dataset.quickScanLog);if(!r)return;let i={id:`ml_q_${Date.now()}`,name:t?r.nameId:r.nameEn,kcal:r.kcal,proteinG:r.proteinG,carbsG:r.carbsG,fatG:r.fatG,loggedAtISO:new Date().toISOString()};e.meals.unshift(i),O=t?`Tersimpan! +${r.kcal} kcal (${r.nameId}) masuk ke log hari ini.`:`Saved! +${r.kcal} kcal (${r.nameEn}) logged for today.`,E=null,w=null,await L(e)});for(let t of p.querySelectorAll(`[data-del-meal]`))t.addEventListener(`click`,()=>{let n=t.dataset.delMeal;e.meals=e.meals.filter(e=>e.id!==n),L(e)})};R()}export{p as renderNutritionView};
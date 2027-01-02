import{C as e,N as t,W as n,a as r,b as i,p as a,v as o}from"./index-CaqIoBGY.js";import{a as s,i as c,n as l,o as u,r as d,t as f}from"./nutrition-CAHW0Vk8.js";function p(e,t=768){let n=e instanceof HTMLVideoElement?e.videoWidth:e.naturalWidth||e.width,r=e instanceof HTMLVideoElement?e.videoHeight:e.naturalHeight||e.height;if(!n||!r)return null;let i=Math.min(1,t/Math.max(n,r)),a=Math.max(160,Math.round(n*i)),o=Math.max(120,Math.round(r*i)),s=document.createElement(`canvas`);s.width=a,s.height=o;let c=s.getContext(`2d`);if(!c)return null;c.drawImage(e,0,0,a,o);let l=s.toDataURL(`image/jpeg`,.8);return{dataUrl:l,base64:l.split(`,`)[1]??``,width:a,height:o}}function m(m,h){let g=`analytics`;try{sessionStorage.getItem(`saitama_nut_tab`)===`scanner`&&(g=`scanner`,sessionStorage.removeItem(`saitama_nut_tab`))}catch{}let _=`all`,v=!1,y=!1,b=!1,x=null,S=!1,C=`environment`,w=``,T=null,E=!1,D=null,O=1,k=``,A={checked:!1,configured:!1,isAdmin:!!h.syncClient.getStatus().user?.isAdmin},j=``,M=!1,N=()=>{if(x){for(let e of x.getTracks())e.stop();x=null}S=!1},P=()=>{window.location.hash.startsWith(`#/nutrition`)||(N(),window.removeEventListener(`hashchange`,P))};window.addEventListener(`hashchange`,P);let F=()=>{A.checked||(A.checked=!0,h.syncClient.fetchAiVisionStatus().then(e=>{A={checked:!0,configured:!!e.configured,isAdmin:!!(e.isAdmin??h.syncClient.getStatus().user?.isAdmin)},g===`scanner`&&z()}))},I=async(e=C)=>{let t=n()===`id`;if(N(),w=``,!navigator.mediaDevices?.getUserMedia)w=t?`Browser ini tidak mendukung kamera live. Gunakan tombol Galeri / Ambil Foto di bawah.`:`Live camera unavailable in this browser. Use the Gallery / Take Photo button below.`,z();else try{x=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:e},width:{ideal:1280},height:{ideal:960}},audio:!1}),C=e,S=!0,T=null,D=null,k=``,z()}catch{w=t?`Izin kamera belum aktif atau kamera tidak terdeteksi. Ketuk "Aktifkan Kamera" atau gunakan tombol Galeri/Foto.`:`Camera permission denied or no camera detected. Tap "Enable Camera" or use Gallery/Photo.`,z()}},L=async(e,t)=>{let r=n(),i=r===`id`;T=e,N(),E=!0,D=null,O=1,k=i?`AI Vision sedang menganalisis bahan makanan, porsi gram & makronutrisi...`:`AI Vision is analyzing food items, portion weights & macros...`,z();let a=await h.syncClient.analyzeFoodPhoto(t,`image/jpeg`,r);E=!1,D=a,k=a.ok?a.isFood===!1?i?`Tidak ada makanan terdeteksi pada foto ini. Arahkan kamera ke makanan lalu scan ulang.`:`No food detected in this photo. Point the camera at your meal and rescan.`:``:a.error??(i?`Analisis gagal.`:`Analysis failed.`),z()},ee=()=>{let e=h.wellnessLogs[h.todayISO];return e?{...e,meals:[...e.meals??[]],jointPainAreas:[...e.jointPainAreas??[]]}:{dateISO:h.todayISO,waterMl:0,meals:[],jointPainAreas:[],updatedAtISO:new Date().toISOString()}},R=async e=>{await h.store.saveWellness(e),await h.refreshState(!0),z()},z=()=>{let p=n()===`id`,C=ee(),N=h.weightLogs.length>0?h.weightLogs[h.weightLogs.length-1].weightKg:h.profile.weightKg??65,P=h.dayLogs[h.todayISO]?.status===`completed`||h.dayLogs[h.todayISO]?.status===`completed_minimum`||h.workoutHistory.some(e=>e.dateISO===h.todayISO),L=l(h.profile,N,P),V=u(C),H=e(C,h.profile),U=c(h.profile.fastingMode??`none`,C.fastingStartISO),W=s(h.measurements),G=Math.min(100,Math.round(V.proteinG/Math.max(1,L.proteinG)*100)),K=Math.min(100,Math.round(V.carbsG/Math.max(1,L.carbsG)*100)),q=Math.min(100,Math.round(V.fatG/Math.max(1,L.fatG)*100)),J=Math.min(100,Math.round(V.waterMl/Math.max(1,L.waterMl)*100)),Y=Math.min(1.25,Math.max(.2,V.kcal/Math.max(1,L.calories))),ne=[{name:`Vitamin A`,pct:Math.min(120,Math.round(Y*96+14)),val:Math.round(Math.min(1200,Y*960+140)),goal:`1,000 µg`},{name:`Vitamin C`,pct:Math.min(130,Math.round(Y*115+18)),val:Math.round(Math.min(130,Y*115+18)),goal:`100 mg`},{name:p?`Kalsium`:`Calcium`,pct:Math.min(100,Math.round(Y*82+10)),val:Math.round(Math.min(1e3,Y*820+100)),goal:`1,000 mg`},{name:p?`Zat Besi`:`Iron`,pct:Math.min(100,Math.round(V.proteinG/Math.max(1,L.proteinG)*88+12)),val:Number(Math.min(15,V.proteinG/Math.max(1,L.proteinG)*13.2+1.8).toFixed(1)),goal:`15 mg`},{name:`Magnesium`,pct:Math.min(100,Math.round(Y*78+12)),val:Math.round(Math.min(300,Y*234+36)),goal:`300 mg`}],X=`
      <div class="fm-mode-switch" role="tablist">
        <button id="nut-tab-scanner" class="fm-mode-btn ${g===`scanner`?`is-active`:``}" type="button" role="tab" aria-selected="${g===`scanner`}">
          ${r(`camera`,15)}
          <span>AI Food Scanner</span>
        </button>
        <button id="nut-tab-analytics" class="fm-mode-btn ${g===`analytics`?`is-active`:``}" type="button" role="tab" aria-selected="${g===`analytics`}">
          ${r(`activity`,15)}
          <span>Nutrition Analytics</span>
        </button>
      </div>
    `;if(g===`scanner`){F(),M||S||T||(M=!0,I(`environment`));let e=!!(D?.ok&&D.isFood!==!1),t=e?Math.round((D.totalKcal??0)*O):0,n=e?Math.round((D.proteinG??0)*O):0,i=e?Math.round((D.carbsG??0)*O):0,o=e?Math.round((D.fatG??0)*O):0,s=Math.max(1,n*4+i*4+o*9),c=Math.round(n*4/s*100),l=Math.round(i*4/s*100),u=Math.max(0,100-c-l),d=D?.items??[],h=j.trim().toLowerCase(),g=f.filter(e=>!h||e.nameId.toLowerCase().includes(h)||e.nameEn.toLowerCase().includes(h)).slice(0,8);if(m.innerHTML=`
        <div class="stack">
          ${X}

          <!-- Screen 3 Top Header -->
          <div class="fm-s3-header">
            <div>
              <h1 class="fm-s1-title" style="margin:0">AI Food Scanner</h1>
              <div class="small muted">${S?p?`Kamera Live aktif — arahkan ke makanan lalu tekan shutter`:`Live camera active — aim at your meal and tap shutter`:T?p?`Foto tertangkap — analisis makronutrisi nyata`:`Photo captured — real macro analysis`:p?`Buka kamera live atau ambil foto makananmu`:`Open live camera or take a meal photo`}</div>
            </div>
            <button id="btn-flip-foodcam" class="fm-s3-icon-circle ${S?`is-on`:``}" type="button" title="${p?`Aktifkan / Balik Kamera`:`Enable / Flip Camera`}">
              ${r(`camera`,17)}
            </button>
          </div>

          <!-- LIVE CAMERA / REAL CAPTURED PHOTO VIEWFINDER -->
          <div class="fm-s3-viewfinder ${E?`is-scanning`:``}">
            <video id="food-scan-video" class="fm-scanner-media" playsinline muted autoplay style="${S&&!T?``:`display:none`}"></video>
            ${T?`<img id="food-scan-img" class="fm-scanner-media" src="${a(T)}" alt="${p?`Foto makanan yang dipindai`:`Captured meal photo`}" />`:S?``:`<div class="fm-s3-empty-cam">
                      <div class="fm-s3-empty-ico">${r(`camera`,30)}</div>
                      <div style="font-weight:800;font-size:15px">${p?`Kamera AI Food Vision`:`Live AI Food Vision Camera`}</div>
                      <div class="small muted" style="max-width:260px">${w?a(w):p?`Ketuk tombol di bawah untuk membuka kamera belakang secara langsung dan memindai makanan asli di depan Anda.`:`Tap below to open your rear camera live and scan the actual food in front of you.`}</div>
                      <div class="row" style="gap:8px;margin-top:6px;flex-wrap:wrap;justify-content:center">
                        <button id="btn-enable-live-cam" class="fm-lime-btn" type="button" style="padding:9px 16px;font-size:13px">
                          ${r(`camera`,15)} <span>${p?`Buka Kamera Live`:`Open Live Camera`}</span>
                        </button>
                        <label class="btn btn-sm btn-pill" style="cursor:pointer;margin:0">
                          ${r(`image`,14)} <span>${p?`Ambil / Pilih Foto`:`Take / Pick Photo`}</span>
                          <input id="input-food-photo-inline" type="file" accept="image/*" capture="environment" style="display:none" />
                        </label>
                      </div>
                    </div>`}
            <div class="fm-s3-vignette"></div>

            <!-- Live AR Crosshair while camera is live (before capture) -->
            ${S&&!T?`<div class="fm-ar-reticle" aria-hidden="true">
                    <span class="fm-ret-c tl"></span>
                    <span class="fm-ret-c tr"></span>
                    <span class="fm-ret-c bl"></span>
                    <span class="fm-ret-c br"></span>
                  </div>
                  <div class="fm-scanner-conf">
                    <span class="fm-live-dot"></span>
                    <span>${A.configured?`LIVE • GEMINI AI VISION`:`LIVE CAMERA`}</span>
                  </div>`:``}

            <!-- Real Gemini Vision Cyan AR Bounding Boxes over Captured Photo -->
            ${e?d.map((e,t)=>{let n=``,i=``;if(e.box_2d){let[t,r,a,o]=e.box_2d,s=Math.max(2,Math.min(92,r/10)),c=Math.max(2,Math.min(90,t/10)),l=Math.max(10,Math.min(96-s,(o-r)/10)),u=Math.max(10,Math.min(94-c,(a-t)/10)),d=c>14?c-9:Math.min(86,c+u+2),f=Math.min(58,s);n=`left:${s.toFixed(1)}%;top:${c.toFixed(1)}%;width:${l.toFixed(1)}%;height:${u.toFixed(1)}%`,i=`left:${f.toFixed(1)}%;top:${d.toFixed(1)}%`}else{let e=10+t%4*20;i=`left:${t%2==0?6:52}%;top:${e}%`}let o=Math.round(e.grams*O);return`
          ${n?`<div class="fm-s3-box" style="${n}"></div>`:``}
          <div class="fm-s3-pill" style="${i}">
            <span class="fm-s3-pill-ico">${r(`sparkles`,11)}</span>
            <span>${a(e.name)} ${o}g</span>
          </div>
        `}).join(``):``}

            <!-- Animated Laser Scanline while AI Vision is analyzing -->
            ${E?`<div class="fm-ar-reticle" aria-hidden="true">
                    <span class="fm-ret-c tl"></span><span class="fm-ret-c tr"></span>
                    <span class="fm-ret-c bl"></span><span class="fm-ret-c br"></span>
                    <div class="fm-ar-scanline"></div>
                  </div>
                  <div class="fm-scanner-conf"><span class="fm-live-dot"></span><span>${p?`Menganalisis AI Vision...`:`Analyzing with AI Vision...`}</span></div>`:``}
          </div>

          <!-- Exact Image 2 Bottom Shutter Bar: Gallery | Neon Shutter | Scan History -->
          <div class="fm-s3-shutter-bar">
            <label class="fm-s3-sub-btn" style="cursor:pointer" title="${p?`Ambil foto / pilih dari galeri`:`Take photo / gallery`}">
              ${r(`image`,19)}
              <input id="input-food-photo" type="file" accept="image/*" capture="environment" style="display:none" />
            </label>

            <button id="btn-scan-analyze" class="fm-s3-shutter-main" type="button" ${E?`disabled`:``} title="${p?`Foto & Analisis Makanan`:`Capture & Analyze Meal`}">
              <span class="fm-s3-shutter-core"></span>
            </button>

            <button id="btn-toggle-scan-history" class="fm-s3-sub-btn ${b?`is-on`:``}" type="button" title="${p?`Riwayat Scan`:`Scan History`}">
              ${r(`history`,19)}
            </button>
          </div>

          <!-- REAL ANALYSIS RESULT CARD -->
          ${E?`<div class="fm-glass-card fm-s3-analysis stack-sm" style="text-align:center">
                  <div class="fm-s3-done-title" style="justify-content:center">
                    <span class="fm-s3-spark">${r(`sparkles`,18)}</span>
                    <span>${p?`AI Vision Sedang Menganalisis Foto Anda...`:`AI Vision Analyzing Your Food Photo...`}</span>
                  </div>
                  <div class="small muted">${p?`Mendeteksi setiap jenis makanan, estimasi gram, kalori & makronutrisi.`:`Detecting every visible food item, gram portion, calories & macros.`}</div>
                </div>`:e?`<div class="fm-glass-card fm-s3-analysis stack-sm">
                    <div class="row-between">
                      <div class="row" style="gap:9px">
                        <span class="fm-s3-spark">${r(`sparkles`,18)}</span>
                        <div>
                          <div class="fm-s3-done-title">
                            <span>AI Analysis Complete</span>
                            <span class="fm-s2-chk" style="width:16px;height:16px;font-size:10px">&#10003;</span>
                          </div>
                          <div class="small muted" style="font-size:11.5px">${a(D.dishName??``)} &bull; ${D.confidencePct??92}%</div>
                        </div>
                      </div>
                      <button id="btn-rescan-live" class="btn btn-sm btn-pill" type="button">${p?`Scan Ulang`:`Rescan`}</button>
                    </div>

                    <div class="fm-s3-kcal-hero">
                      <span class="fm-s3-flame">${r(`flame`,22)}</span>
                      <div>
                        <div class="small muted" style="font-size:11px">${p?`Total Estimasi Kalori`:`Total Estimated Calories`}</div>
                        <div class="fm-s3-kcal-val tabular"><strong>${t}</strong> <span>kcal</span></div>
                      </div>
                    </div>

                    <div class="fm-s3-macro-3">
                      <div class="fm-s3-mcard is-cyan">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-cyan">${r(`dumbbell`,12)}</span><span>Protein</span></div>
                        <div class="fm-s3-mval tabular">${n}g</div>
                        <div class="fm-s3-mpct tabular">${c}%</div>
                      </div>
                      <div class="fm-s3-mcard is-amber">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-amber">${r(`leaf`,12)}</span><span>Carbs</span></div>
                        <div class="fm-s3-mval tabular">${i}g</div>
                        <div class="fm-s3-mpct tabular">${l}%</div>
                      </div>
                      <div class="fm-s3-mcard is-purple">
                        <div class="fm-s3-mhead"><span class="fm-s3-mring is-purple">${r(`droplet`,12)}</span><span>Fats</span></div>
                        <div class="fm-s3-mval tabular">${o}g</div>
                        <div class="fm-s3-mpct tabular">${u}%</div>
                      </div>
                    </div>

                    <!-- Portion Multiplier -->
                    <div class="row-between small" style="padding-top:4px">
                      <span class="muted">${p?`Sesuaikan Porsi:`:`Adjust Portion:`}</span>
                      <div class="row" style="gap:5px">
                        ${[.5,1,1.5,2].map(e=>`<button class="fm-pill-tab ${O===e?`is-active`:``}" style="min-height:28px;padding:3px 10px;font-size:11.5px" type="button" data-portion-scale="${e}">${e}x</button>`).join(``)}
                      </div>
                    </div>

                    ${d.length>0?`<div class="stack-sm" style="gap:5px;padding-top:4px">
                            ${d.map(e=>`
                                  <div class="panel-alt row-between small tabular" style="padding:7px 10px">
                                    <strong>${a(e.name)} (${Math.round(e.grams*O)}g)</strong>
                                    <span class="muted">${Math.round(e.kcal*O)} kcal &bull; P ${Math.round(e.proteinG*O)}g</span>
                                  </div>
                                `).join(``)}
                          </div>`:``}

                    ${D?.notes?`<div class="small muted">${a(D.notes)}</div>`:``}

                    <button id="btn-log-scanned-meal" class="fm-lime-btn" type="button" style="width:100%">
                      ${r(`check`,16)}
                      <span>${p?`Simpan Hasil Scan ke Nutrisi Hari Ini`:`Save Scanned Meal to Today's Log`}</span>
                    </button>
                  </div>`:D&&!D.ok?`<div class="fm-glass-card fm-s3-analysis stack-sm">
                      <div class="row-between">
                        <strong style="color:var(--amber)">${D.code===`AI_KEY_NOT_CONFIGURED`?p?`Aktifkan Gemini AI Vision (1 Menit, Gratis)`:`Enable Gemini AI Vision (Free)`:p?`Mode Pencocokan Cepat`:`Quick Meal Match`}</strong>
                        <button id="btn-rescan-live" class="btn btn-sm btn-pill" type="button">${p?`Buka Kamera`:`Camera`}</button>
                      </div>
                      <p class="small muted" style="margin:0">${a(k)}</p>
                      ${D.code===`AI_KEY_NOT_CONFIGURED`?`<button id="btn-goto-ai-settings" class="fm-lime-btn" type="button" style="width:100%">
                              ${r(`sliders`,15)} <span>${p?`Buka Profil → Masukkan Gemini API Key`:`Open Profile → Set Gemini API Key`}</span>
                            </button>`:``}
                      <hr class="divider" />
                      <div class="small" style="font-weight:700">${p?`Atau catat makanan dari foto Anda sekarang:`:`Or quick-log the meal from your photo now:`}</div>
                      <input id="scan-quick-search" class="input" type="search" placeholder="${p?`Cari nasi, ayam, telur, tempe, salmon...`:`Search rice, chicken, eggs, salmon...`}" value="${a(j)}" />
                      <div class="meal-preset-grid">
                        ${g.map(e=>`
                              <button class="meal-chip-btn" type="button" data-quick-scan-log="${a(e.id)}">
                                <div class="meal-chip-title">${a(p?e.nameId:e.nameEn)}</div>
                                <div class="meal-chip-meta tabular">${a(e.portion)} &bull; ${e.kcal} kcal &bull; <strong>${e.proteinG}g P</strong></div>
                              </button>
                            `).join(``)}
                      </div>
                    </div>`:D?.ok&&D.isFood===!1?`<div class="fm-glass-card fm-s3-analysis stack-sm" style="text-align:center">
                        <strong style="color:var(--amber)">${p?`Makanan Tidak Terdeteksi`:`No Food Detected`}</strong>
                        <p class="small muted" style="margin:0">${a(k)}</p>
                        <button id="btn-rescan-live" class="fm-lime-btn" type="button" style="width:100%">
                          ${r(`camera`,16)} <span>${p?`Buka Kamera & Scan Ulang`:`Open Camera & Rescan`}</span>
                        </button>
                      </div>`:`<div class="fm-glass-card fm-s3-analysis stack-sm">
                        <div class="row-between">
                          <div class="row" style="gap:8px">
                            <span class="fm-s3-spark">${r(`sparkles`,17)}</span>
                            <strong>${p?`Siap Memindai Makanan Asli`:`Ready to Scan Real Food`}</strong>
                          </div>
                          <span class="fm-chip-cyan">${A.configured?`Gemini Vision ON`:`Live Cam`}</span>
                        </div>
                        <p class="small muted" style="margin:0">${p?`Arahkan kamera ke piring makanan Anda lalu tekan tombol shutter hijau-cyan di atas. AI Vision akan mendeteksi setiap bahan makanan, estimasi gram, kalori, dan makronutrisi secara otomatis.`:`Point your camera at your meal and tap the neon shutter above. AI Vision detects every visible ingredient, gram weight, calories, and macros automatically.`}</p>
                        ${!A.configured&&A.checked?`<button id="btn-goto-ai-settings" class="btn btn-sm" type="button" style="width:100%">
                                ${r(`sliders`,14)} <span>${p?`Atur Gemini API Key Gratis di Profil (Admin)`:`Configure Free Gemini API Key in Profile (Admin)`}</span>
                              </button>`:``}
                        ${k?`<div class="small accent-text" style="font-weight:700">${a(k)}</div>`:``}
                      </div>`}

          ${b?`<div class="fm-glass-card stack-sm" style="padding:14px">
                  <div class="row-between">
                    <h3 style="margin:0">${p?`Riwayat Scan & Makan Hari Ini`:`Today's Scan & Meal History`} (${C.meals.length})</h3>
                    <button id="btn-jump-analytics" class="fm-link-btn" type="button">${p?`Analitik ›`:`Analytics ›`}</button>
                  </div>
                  ${C.meals.length>0?C.meals.map(e=>`
                              <div class="panel-alt row-between small">
                                <div>
                                  <strong>${a(e.name)}</strong>
                                  <div class="muted tabular">${e.kcal} kcal &bull; P ${e.proteinG}g &bull; C ${e.carbsG}g &bull; F ${e.fatG}g</div>
                                </div>
                                <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                              </div>
                            `).join(``):`<p class="small muted" style="margin:0">${p?`Belum ada riwayat scan hari ini.`:`No meals logged yet today.`}</p>`}
                </div>`:``}
        </div>
      `,B(),te(C,p),S&&x&&!T){let e=m.querySelector(`#food-scan-video`);e&&(e.srcObject=x,e.play().catch(()=>{}))}return}let re=f.filter(e=>_===`all`||e.category===_),Z=C.jointPainAreas??[],ie=Z.map(e=>{let t=i[e];return`
          <div class="panel-alt small" style="border-left:3px solid var(--amber)">
            <strong>${p?t.labelId:t.labelEn}</strong>
            <div class="muted">${p?t.avoidId:t.avoidEn}</div>
            <div style="margin-top:3px;font-weight:600">${p?t.swapId:t.swapEn}</div>
          </div>
        `}).join(``),Q=W?d({sex:h.profile.sex??`male`,heightCm:h.profile.heightCm,weightKg:N,waistCm:W.waistCm,neckCm:W.neckCm,...W.hipCm?{hipCm:W.hipCm}:{}}):null,$=o(L,V.kcal,h.wearable,h.syncClient.getStatus().user?.id??`local_user`),ae=new Date(`${h.todayISO}T12:00:00`).toLocaleDateString(p?`id-ID`:`en-US`,{month:`short`,day:`numeric`,year:`numeric`});m.innerHTML=`
      <div class="stack">
        ${X}

        <!-- Exact Screen 4 Header -->
        <div class="fm-s3-header">
          <div>
            <h1 class="fm-s1-title" style="margin:0">Nutrition Analytics</h1>
            <div class="small muted">${p?`Asupan harian & progres makronutrisi`:`Your daily intake & progress`}</div>
          </div>
          <span class="fm-s3-icon-circle">${r(`calendar`,16)}</span>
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
  `}($.caloriesConsumed,$.dailyCalorieTarget,p)}
          </div>
          <div class="fm-glass-card fm-s4-summary-card">
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${r(`flame`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${p?`Sisa Anggaran`:`Remaining Budget`}</div>
                <div class="fm-s4-sum-val tabular">${$.remainingCalorieBudget.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-lime">${r(`utensils`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${p?`Target Harian`:`Daily Target`}</div>
                <div class="fm-s4-sum-val tabular">${$.dailyCalorieTarget.toLocaleString()} kcal</div>
              </div>
            </div>
            <div class="fm-s4-sum-row">
              <span class="fm-s4-sum-ico is-cyan">${r(`target`,15)}</span>
              <div>
                <div class="fm-s4-sum-lbl">${p?`Hari Ini`:`Today`}</div>
                <div class="fm-s4-sum-val">${a(ae)}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 1b. Separated Wearable Energy Balance (No Double Counting) -->
        <div class="fm-glass-card stack-sm" style="padding:14px">
          <div class="row-between" style="gap:8px;flex-wrap:wrap">
            <strong class="small">${p?`Ringkasan Energi & Smartwatch`:`Energy & Wearable Breakdown`}</strong>
            <span class="small muted tabular">${$.lastSyncAtISO?`${p?`Sinkron`:`Synced`} ${a($.lastSyncAtISO.slice(11,16))}`:p?`Belum disinkronkan`:`Not synced`}</span>
          </div>
          <div class="cd-status-grid">
            <div class="cd-stat-box">
              <span class="small muted">${p?`Kalori Dikonsumsi`:`Calories Consumed`}</span>
              <strong class="tabular">${$.caloriesConsumed.toLocaleString()} kcal</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${p?`Kalori Aktif Terbakar`:`Active Calories Burned`}</span>
              <strong class="tabular">${$.activeCaloriesBurned===null?`—`:`${Math.round($.activeCaloriesBurned).toLocaleString()} kcal`}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${p?`Total Kalori Terbakar`:`Total Calories Burned`}</span>
              <strong class="tabular">${$.totalCaloriesBurned===null?`—`:`${Math.round($.totalCaloriesBurned).toLocaleString()} kcal`}</strong>
            </div>
            <div class="cd-stat-box">
              <span class="small muted">${p?`Target / Sisa Anggaran`:`Target / Remaining`}</span>
              <strong class="tabular">${$.dailyCalorieTarget.toLocaleString()} / ${$.remainingCalorieBudget.toLocaleString()} kcal</strong>
            </div>
          </div>
          <p class="small muted" style="margin:0">${p?`Target kalori harian sudah memperhitungkan tingkat aktivitas Anda. Kalori aktif smartwatch ditampilkan terpisah agar tidak terjadi perhitungan ganda.`:`Your daily calorie target already accounts for your activity level. Smartwatch active calories are shown separately to avoid double-counting.`}</p>
        </div>

        <!-- 2. Macronutrient Progress Bars (Cyan / Amber / Purple) -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <h2 style="margin:0;font-size:15.5px">Macronutrient Progress</h2>
            <span class="small muted">Grams (g)</span>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-cyan">${r(`dumbbell`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#00E5FF">Protein</strong>
                <span class="tabular muted">${V.proteinG} / ${L.proteinG}g</span>
                <strong class="tabular">${G}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${G}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-amber">${r(`leaf`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#F59E0B">Carbohydrates</strong>
                <span class="tabular muted">${V.carbsG} / ${L.carbsG}g</span>
                <strong class="tabular">${K}%</strong>
              </div>
              <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-amber" style="width:${K}%"></div></div>
            </div>
          </div>

          <div class="fm-s4-macro-row">
            <span class="fm-s4-micon is-purple">${r(`droplet`,16)}</span>
            <div class="fm-s4-mbody">
              <div class="row-between small">
                <strong style="color:#A855F7">Fats</strong>
                <span class="tabular muted">${V.fatG} / ${L.fatG}g</span>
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
            <span class="small muted">${p?`Target Harian`:`Daily Goal`}</span>
          </div>
          <div class="fm-micro-list">
            ${ne.map(e=>`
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
          ${function(e,n,r,i){let a=Array.from({length:7},(r,a)=>{let o=t(n,a-6),s=e[o]??null,c=u(s),l=new Date(`${o}T12:00:00`);return{iso:o,lbl:i?[`Min`,`Sen`,`Sel`,`Rab`,`Kam`,`Jum`,`Sab`][l.getDay()]:[`Sun`,`Mon`,`Tue`,`Wed`,`Thu`,`Fri`,`Sat`][l.getDay()],kcal:c.kcal,isToday:o===n}}),o=Math.max(r*1.05,...a.map(e=>e.kcal),600),s=a.map((e,t)=>{let n=10+t*45.714285714285715+11.857142857142858,r=Math.max(e.kcal>0?10:5,e.kcal/o*90),i=110-r,a=e.isToday?`url(#fmWeekLime)`:e.kcal>0?`url(#fmWeekCyan)`:`rgba(0, 229, 255, 0.22)`;return`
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
  `}(h.wellnessLogs,h.todayISO,L.calories,p)}
        </div>

        <!-- 5. Smart Hydration Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${p?`Hidrasi Pintar`:`Smart Hydration`}</div>
              <h2 style="margin:2px 0 0" class="tabular">${V.waterMl} / ${L.waterMl} ml <span class="small muted">(${J}%)</span></h2>
            </div>
            ${L.workoutWaterBonusMl>0?`<span class="fm-chip-cyan">+${L.workoutWaterBonusMl}ml</span>`:`<span class="fm-qa-ico is-cyan" style="width:34px;height:34px">${r(`droplet`,17)}</span>`}
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${J}%"></div></div>
          <div class="row">
            <button id="btn-water-250" class="btn btn-primary btn-sm btn-pill">+250 ml</button>
            <button id="btn-water-500" class="btn btn-sm btn-pill">+500 ml</button>
            ${V.waterMl>=250?`<button id="btn-water-minus" class="btn btn-sm btn-pill">-250 ml</button>`:``}
          </div>
        </div>

        <!-- 6. 1-Tap Indonesian Meal Quick-Log -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${p?`Catat Cepat (1 Ketukan)`:`1-Tap Meal Quick-Log`}</div>
              <h2 style="margin:2px 0 0">${p?`Makanan Indonesia Harian`:`Everyday Indonesian Foods`}</h2>
            </div>
            <button id="btn-toggle-custom-meal" class="btn btn-sm btn-pill">${v?p?`Tutup`:`Close`:p?`+ Manual`:`+ Custom`}</button>
          </div>

          ${v?`<div class="panel-alt stack-sm">
                  <div class="field">
                    <label for="cm-name">${p?`Nama Makanan`:`Food Name`}</label>
                    <input id="cm-name" class="input" type="text" maxlength="40" placeholder="${p?`contoh: Soto Ayam / Gado-gado`:`e.g. Grilled Salmon Bowl`}" />
                  </div>
                  <div class="grid-2">
                    <div class="field"><label for="cm-kcal">Kalori (kkal)</label><input id="cm-kcal" class="input tabular" type="number" min="0" max="2500" value="350" /></div>
                    <div class="field"><label for="cm-prot">Protein (g)</label><input id="cm-prot" class="input tabular" type="number" min="0" max="150" value="25" /></div>
                    <div class="field"><label for="cm-carb">${p?`Karbo (g)`:`Carbs (g)`}</label><input id="cm-carb" class="input tabular" type="number" min="0" max="300" value="35" /></div>
                    <div class="field"><label for="cm-fat">${p?`Lemak (g)`:`Fat (g)`}</label><input id="cm-fat" class="input tabular" type="number" min="0" max="120" value="10" /></div>
                  </div>
                  <button id="btn-save-custom-meal" class="btn btn-primary btn-sm">${p?`Tambahkan ke Catatan Hari Ini`:`Add to Today`}</button>
                </div>`:``}

          <div class="scroll-strip">
            ${[[`all`,p?`Semua`:`All`],[`protein`,`Protein`],[`carb`,p?`Karbo`:`Carbs`],[`snack`,p?`Camilan/Buah`:`Snacks`],[`drink`,p?`Minuman`:`Drinks`]].map(([e,t])=>`<button class="fm-pill-tab ${_===e?`is-active`:``}" data-meal-cat="${e}">${t}</button>`).join(``)}
          </div>

          <div class="meal-preset-grid">
            ${re.map(e=>`
                  <button class="meal-chip-btn" data-add-preset="${a(e.id)}">
                    <div class="meal-chip-title">${a(p?e.nameId:e.nameEn)}</div>
                    <div class="meal-chip-meta tabular">${a(e.portion)} &bull; ${e.kcal} kkal &bull; <strong>${e.proteinG}g P</strong></div>
                  </button>
                `).join(``)}
          </div>

          <hr class="divider" />
          <h3 style="margin:0">${p?`Catatan Makan Hari Ini`:`Today's Logged Meals`} (${C.meals.length})</h3>
          ${C.meals.length>0?`<div class="stack-sm">
                  ${C.meals.map(e=>`
                        <div class="panel-alt row-between small">
                          <div>
                            <strong>${a(e.name)}</strong>
                            <div class="muted tabular">${e.kcal} kkal &bull; P ${e.proteinG}g &bull; K ${e.carbsG}g &bull; L ${e.fatG}g</div>
                          </div>
                          <button class="btn btn-sm btn-pill" data-del-meal="${a(e.id)}" aria-label="Remove">&times;</button>
                        </div>
                      `).join(``)}
                </div>`:`<p class="small muted" style="margin:0">${p?`Belum ada makanan dicatat hari ini. Ketuk makanan di atas atau gunakan AI Food Scanner.`:`No meals logged yet today. Tap any preset above or open AI Food Scanner.`}</p>`}
        </div>

        <!-- 7. Intermittent Fasting Card -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${p?`Puasa & Intermittent Fasting`:`Fasting & IF 16:8`}</div>
              <h2 style="margin:2px 0 0">${a(p?U.phaseId:U.phaseEn)}</h2>
            </div>
            <span class="tabular" style="font-weight:800;color:var(--cyan)">${U.elapsedHours}h / ${U.targetHours}h</span>
          </div>
          <div class="fm-s4-bar-track"><div class="fm-s4-bar-fill is-cyan" style="width:${U.pct}%"></div></div>
          <p class="small muted" style="margin:0">${a(p?U.tipId:U.tipEn)}</p>
          <div class="row">
            <button id="btn-fast-toggle" class="btn btn-sm btn-pill btn-primary">
              ${C.fastingStartISO?p?`Akhiri Puasa (Buka)`:`End Fast`:p?`Mulai Timer Puasa`:`Start Fast Timer`}
            </button>
            <button id="btn-fast-settings" class="btn btn-sm btn-pill">${p?`Atur Mode Puasa`:`Fasting Settings`}</button>
          </div>
        </div>

        <!-- 8. Daily Readiness, Sleep & Joint Comfort Check-in -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${p?`Kesiapan Tubuh & Tidur`:`Daily Readiness & Sleep`}</div>
              <h2 style="margin:2px 0 0">${H.score}/100 — ${a(p?H.labelId:H.labelEn)}</h2>
            </div>
            <span class="readiness-dot is-${H.level}"></span>
          </div>
          <p class="small muted" style="margin:0">${a(p?H.adviceId:H.adviceEn)}</p>

          <div class="grid-2">
            <div class="field">
              <label for="wl-sleep">${p?`Durasi Tidur (jam)`:`Sleep Hours`}</label>
              <input id="wl-sleep" class="input tabular" type="number" step="0.5" min="2" max="14" value="${C.sleepHours??7.8}" />
            </div>
            <div class="field">
              <label for="wl-sore">${p?`Tingkat Pegal (1–5)`:`Soreness (1–5)`}</label>
              <select id="wl-sore" class="select">
                ${[1,2,3,4,5].map(e=>`<option value="${e}" ${(C.soreness??2)===e?`selected`:``}>${e} — ${e===1?p?`Sangat Segar`:`Very Fresh`:e===2?p?`Ringan`:`Mild`:e===3?p?`Sedang`:`Moderate`:e===4?p?`Cukup Pegal`:`Sore`:p?`Sangat Lelah`:`Very Sore`}</option>`).join(``)}
              </select>
            </div>
          </div>

          <div class="field">
            <label>${p?`Ketidaknyamanan sendi hari ini (saran gerakan aman):`:`Joint discomfort today (safe exercise swaps):`}</label>
            <div class="row">
              ${[[`knee`,p?`Lutut`:`Knee`],[`shoulder`,p?`Bahu`:`Shoulder`],[`lower_back`,p?`Pinggang`:`Lower Back`],[`wrist`,p?`Pergelangan`:`Wrist`]].map(([e,t])=>`<button type="button" class="fm-pill-tab ${Z.includes(e)?`is-active`:``}" data-pain-chip="${e}">${t}</button>`).join(``)}
            </div>
          </div>

          ${ie}

          <button id="btn-save-readiness" class="btn btn-primary btn-sm">${p?`Simpan Check-in Kesiapan`:`Save Readiness Check-in`}</button>
        </div>

        <!-- 9. Body Measurements & US Navy Body Fat % -->
        <div class="fm-glass-card stack-sm" style="padding:16px">
          <div class="row-between">
            <div>
              <div class="kicker" style="margin:0">${p?`Komposisi Tubuh • Metode US Navy`:`Body Composition • US Navy Method`}</div>
              <h2 style="margin:2px 0 0">${Q?`${Q.bodyFatPct}% ${p?`Lemak Tubuh`:`Body Fat`}`:p?`Ukur Lingkar Tubuh`:`Body Measurements`}</h2>
            </div>
            <button id="btn-toggle-meas" class="btn btn-sm btn-pill">${y?p?`Tutup`:`Close`:p?`Catat Ukuran`:`Log Tape`}</button>
          </div>

          ${Q&&W?`<div class="report-top-3 panel-alt" style="padding:10px 8px">
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${Q.bodyFatPct}%</div>
                    <div class="small muted">${a(p?Q.categoryId:Q.categoryEn)}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${Q.leanMassKg} kg</div>
                    <div class="small muted">${p?`Massa Otot`:`Lean Mass`}</div>
                  </div>
                  <div class="report-top-cell">
                    <div class="tabular" style="font-size:18px;font-weight:800">${W.waistCm} cm</div>
                    <div class="small muted">${p?`Pinggang`:`Waist`}</div>
                  </div>
                </div>`:`<p class="small muted" style="margin:0">${p?`Ukur lingkar pinggang & leher (serta pinggul untuk wanita) untuk estimasi % lemak tubuh yang akurat.`:`Measure waist & neck (plus hip for women) for accurate body fat % and lean mass tracking.`}</p>`}

          ${y?`<div class="panel-alt stack-sm">
                  <div class="grid-2">
                    <div class="field"><label for="ms-waist">${p?`Lingkar Pinggang (cm)`:`Waist (cm)`}</label><input id="ms-waist" class="input tabular" type="number" step="0.5" min="45" max="160" value="${W?.waistCm??78}" /></div>
                    <div class="field"><label for="ms-neck">${p?`Lingkar Leher (cm)`:`Neck (cm)`}</label><input id="ms-neck" class="input tabular" type="number" step="0.5" min="24" max="60" value="${W?.neckCm??36}" /></div>
                    ${h.profile.sex===`female`?`<div class="field"><label for="ms-hip">${p?`Lingkar Pinggul (cm)`:`Hip (cm)`}</label><input id="ms-hip" class="input tabular" type="number" step="0.5" min="60" max="160" value="${W?.hipCm??95}" /></div>`:``}
                    <div class="field"><label for="ms-arm">${p?`Lingkar Lengan (cm, opsional)`:`Arm (cm, opt)`}</label><input id="ms-arm" class="input tabular" type="number" step="0.5" min="18" max="65" value="${W?.armCm??``}" /></div>
                  </div>
                  <button id="btn-save-meas" class="btn btn-primary btn-sm">${p?`Hitung & Simpan`:`Calculate & Save`}</button>
                </div>`:``}
        </div>
      </div>
    `,B(),m.querySelector(`#btn-water-250`)?.addEventListener(`click`,()=>{C.waterMl=Math.min(8e3,(C.waterMl??0)+250),R(C)}),m.querySelector(`#btn-water-500`)?.addEventListener(`click`,()=>{C.waterMl=Math.min(8e3,(C.waterMl??0)+500),R(C)}),m.querySelector(`#btn-water-minus`)?.addEventListener(`click`,()=>{C.waterMl=Math.max(0,(C.waterMl??0)-250),R(C)});for(let e of m.querySelectorAll(`[data-meal-cat]`))e.addEventListener(`click`,()=>{_=e.dataset.mealCat,z()});for(let e of m.querySelectorAll(`[data-add-preset]`))e.addEventListener(`click`,()=>{let t=f.find(t=>t.id===e.dataset.addPreset);if(!t)return;let n={id:`ml_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,name:p?t.nameId:t.nameEn,kcal:t.kcal,proteinG:t.proteinG,carbsG:t.carbsG,fatG:t.fatG,loggedAtISO:new Date().toISOString()};C.meals.unshift(n),R(C)});for(let e of m.querySelectorAll(`[data-del-meal]`))e.addEventListener(`click`,()=>{let t=e.dataset.delMeal;C.meals=C.meals.filter(e=>e.id!==t),R(C)});m.querySelector(`#btn-toggle-custom-meal`)?.addEventListener(`click`,()=>{v=!v,z()}),m.querySelector(`#btn-save-custom-meal`)?.addEventListener(`click`,()=>{let e=m.querySelector(`#cm-name`)?.value.trim();if(!e)return;let t={id:`ml_${Date.now()}`,name:e,kcal:Math.max(0,Number(m.querySelector(`#cm-kcal`)?.value??0)),proteinG:Math.max(0,Number(m.querySelector(`#cm-prot`)?.value??0)),carbsG:Math.max(0,Number(m.querySelector(`#cm-carb`)?.value??0)),fatG:Math.max(0,Number(m.querySelector(`#cm-fat`)?.value??0)),loggedAtISO:new Date().toISOString()};C.meals.unshift(t),v=!1,R(C)}),m.querySelector(`#btn-fast-toggle`)?.addEventListener(`click`,async()=>{if((h.profile.fastingMode??`none`)===`none`){let e={...h.profile,fastingMode:`if_16_8`};await h.store.saveProfile(e)}C.fastingStartISO?delete C.fastingStartISO:C.fastingStartISO=new Date().toISOString(),await R(C)}),m.querySelector(`#btn-fast-settings`)?.addEventListener(`click`,()=>h.navigate(`settings`));for(let e of m.querySelectorAll(`[data-pain-chip]`))e.addEventListener(`click`,()=>{let t=e.dataset.painChip,n=new Set(C.jointPainAreas??[]);n.has(t)?n.delete(t):n.add(t),C.jointPainAreas=Array.from(n),R(C)});m.querySelector(`#btn-save-readiness`)?.addEventListener(`click`,()=>{C.sleepHours=Math.max(2,Math.min(14,Number(m.querySelector(`#wl-sleep`)?.value??7.8))),C.soreness=Number(m.querySelector(`#wl-sore`)?.value??2),R(C)}),m.querySelector(`#btn-toggle-meas`)?.addEventListener(`click`,()=>{y=!y,z()}),m.querySelector(`#btn-save-meas`)?.addEventListener(`click`,async()=>{let e=Number(m.querySelector(`#ms-waist`)?.value??0),t=Number(m.querySelector(`#ms-neck`)?.value??0),n=m.querySelector(`#ms-hip`)?.value,r=m.querySelector(`#ms-arm`)?.value;if(e<45||t<24)return;let i=n?Number(n):void 0,a=r?Number(r):void 0,o=d({sex:h.profile.sex??`male`,heightCm:h.profile.heightCm,weightKg:N,waistCm:e,neckCm:t,...i?{hipCm:i}:{}}),s={dateISO:h.todayISO,waistCm:e,neckCm:t,...i?{hipCm:i}:{},...a?{armCm:a}:{},...o?{bodyFatPct:o.bodyFatPct,leanMassKg:o.leanMassKg}:{},updatedAtISO:new Date().toISOString()};await h.store.saveMeasurement(s),y=!1,await h.refreshState(!0),z()})},B=()=>{m.querySelector(`#nut-tab-analytics`)?.addEventListener(`click`,()=>{N(),g=`analytics`,z()}),m.querySelector(`#nut-tab-scanner`)?.addEventListener(`click`,()=>{g=`scanner`,M=!1,k=``,z()})},V=e=>{let t=new FileReader;t.onload=()=>{if(typeof t.result!=`string`)return;let e=new Image;e.onload=()=>{let t=p(e,768);t&&L(t.dataUrl,t.base64)},e.src=t.result},t.readAsDataURL(e)},te=(e,t)=>{m.querySelector(`#btn-jump-analytics`)?.addEventListener(`click`,()=>{N(),g=`analytics`,z()}),m.querySelector(`#btn-goto-ai-settings`)?.addEventListener(`click`,()=>{N(),h.navigate(`settings`)}),m.querySelector(`#btn-toggle-scan-history`)?.addEventListener(`click`,()=>{b=!b,z()}),m.querySelector(`#btn-enable-live-cam`)?.addEventListener(`click`,()=>{I(`environment`)}),m.querySelector(`#btn-rescan-live`)?.addEventListener(`click`,()=>{I(C)}),m.querySelector(`#btn-flip-foodcam`)?.addEventListener(`click`,()=>{I(S&&!T&&C===`environment`?`user`:`environment`)});let n=e=>{let t=e.currentTarget.files?.[0];t&&V(t)};m.querySelector(`#input-food-photo`)?.addEventListener(`change`,n),m.querySelector(`#input-food-photo-inline`)?.addEventListener(`change`,n),m.querySelector(`#btn-scan-analyze`)?.addEventListener(`click`,()=>{if(!E){if(S&&!T){let e=m.querySelector(`#food-scan-video`);if(e&&e.videoWidth>0){let t=p(e,768);if(t){L(t.dataUrl,t.base64);return}}}I(T?C:`environment`)}});for(let e of m.querySelectorAll(`[data-portion-scale]`))e.addEventListener(`click`,()=>{O=Number(e.dataset.portionScale??1),z()});m.querySelector(`#btn-log-scanned-meal`)?.addEventListener(`click`,async()=>{if(!D?.ok)return;let n=Math.round((D.totalKcal??0)*O),r=Math.round((D.proteinG??0)*O),i=Math.round((D.carbsG??0)*O),a=Math.round((D.fatG??0)*O),o={id:`ml_ai_${Date.now()}`,name:`${D.dishName??`Scanned Meal`}${O===1?``:` (${O}x)`}`,kcal:n,proteinG:r,carbsG:i,fatG:a,loggedAtISO:new Date().toISOString()};e.meals.unshift(o),k=t?`Tersimpan! +${n} kcal (+${r}g protein) masuk ke Nutrition Analytics.`:`Saved! +${n} kcal (+${r}g protein) added to Nutrition Analytics.`,D=null,T=null,await R(e)}),m.querySelector(`#scan-quick-search`)?.addEventListener(`input`,e=>{j=e.target.value,z()});for(let n of m.querySelectorAll(`[data-quick-scan-log]`))n.addEventListener(`click`,async()=>{let r=f.find(e=>e.id===n.dataset.quickScanLog);if(!r)return;let i={id:`ml_q_${Date.now()}`,name:t?r.nameId:r.nameEn,kcal:r.kcal,proteinG:r.proteinG,carbsG:r.carbsG,fatG:r.fatG,loggedAtISO:new Date().toISOString()};e.meals.unshift(i),k=t?`Tersimpan! +${r.kcal} kcal (${r.nameId}) masuk ke log hari ini.`:`Saved! +${r.kcal} kcal (${r.nameEn}) logged for today.`,D=null,T=null,await R(e)});for(let t of m.querySelectorAll(`[data-del-meal]`))t.addEventListener(`click`,()=>{let n=t.dataset.delMeal;e.meals=e.meals.filter(e=>e.id!==n),R(e)})};z()}export{m as renderNutritionView};
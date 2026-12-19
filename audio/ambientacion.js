/* Para Mary · el eco de esta capilla · audio ambiental */
(() => {
  'use strict';
  if (document.getElementById('mary-sound-player')) return;
  const source = new URL('el-eco-de-esta-capilla.mp3', document.currentScript.src);
  const css = document.createElement('style');
  css.textContent = `
    #mary-sound-player{position:fixed;right:max(15px,env(safe-area-inset-right,0px));bottom:max(16px,calc(env(safe-area-inset-bottom,0px) + 10px));z-index:65;max-width:calc(100vw - 30px);color:#eddbc3;font-family:Georgia,serif;isolation:isolate}
    #mary-sound-player *{box-sizing:border-box}
    #mary-sound-player [hidden]{display:none!important}
    #mary-sound-player .ms-bar{display:flex;align-items:center;gap:8px;padding:6px 8px;background:#140b11f2;border:1px solid #a7865a;border-radius:40px;box-shadow:0 6px 24px #0009;backdrop-filter:blur(8px)}
    #mary-sound-player button{appearance:none;display:grid;place-items:center;flex:0 0 auto;width:40px;height:40px;margin:0;padding:0;border-radius:50%;border:1px solid #a7865a88;background:#29171d;color:#e3c178;cursor:pointer;line-height:1;font:inherit;text-transform:none;letter-spacing:normal;box-shadow:none;transform:none}
    #mary-sound-player button:hover{background:#482431;border-color:#e3c178}
    #mary-sound-player button:focus-visible,#mary-sound-player input:focus-visible{outline:2px solid #e3c178;outline-offset:3px}
    #mary-sound-player button svg{display:block;width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
    #mary-sound-player .ms-title{display:block;padding:0 3px;font-size:13px;font-style:italic;line-height:1.2;white-space:nowrap;color:#e7c895}
    #mary-sound-player .ms-status{display:block;font:11px/1.3 Georgia,serif;color:#c6b4b5;font-style:normal}
    #mary-sound-player .ms-panel{margin:0 0 8px auto;padding:14px 16px;background:#140b11fa;border:1px solid #a7865a;border-radius:12px;box-shadow:0 6px 24px #0009;width:220px}
    #mary-sound-player .ms-volume{display:flex;align-items:center;justify-content:space-between;font-size:13px;margin-bottom:8px}
    #mary-sound-player input[type=range]{display:block;accent-color:#d6b374;width:100%;margin:0;cursor:pointer;min-height:28px;appearance:auto}
    #mary-sound-player .ms-state-playing .ms-play{background:#42252c;border-color:#e3c178}
    @media(max-width:420px){#mary-sound-player{bottom:max(12px,calc(env(safe-area-inset-bottom,0px) + 8px));right:10px}#mary-sound-player .ms-bar{gap:5px;padding:4px 6px}#mary-sound-player .ms-title{font-size:12px}#mary-sound-player button{width:38px;height:38px}}
  `;
  document.head.append(css);
  const icons = {
    play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l12 7-12 7z"/></svg>',
    pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5v14M15 5v14"/></svg>',
    volume:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9zM16 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/></svg>'
  };
  const root = document.createElement('div');
  root.id = 'mary-sound-player';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', 'ambientación sonora');
  root.innerHTML = `
    <div class="ms-panel" id="mary-sound-volume-panel" hidden>
      <div class="ms-volume"><label for="mary-sound-volume">volumen</label><output id="mary-sound-level" for="mary-sound-volume">12%</output></div>
      <input id="mary-sound-volume" type="range" min="0" max="100" step="1" value="12" aria-label="volumen de la ambientación">
    </div>
    <div class="ms-bar">
      <button type="button" class="ms-play" aria-label="reproducir ambientación" title="reproducir ambientación">${icons.play}</button>
      <span class="ms-title">el eco de esta capilla<span class="ms-status" role="status" aria-live="polite">ambientación · en pausa</span></span>
      <button type="button" class="ms-settings" aria-label="ajustar volumen" aria-expanded="false" aria-controls="mary-sound-volume-panel" title="volumen">${icons.volume}</button>
    </div>`;
  document.body.append(root);
  const q = s => root.querySelector(s);
  const playBtn=q('.ms-play'), settings=q('.ms-settings'), panel=q('.ms-panel'), bar=q('.ms-bar'), status=q('.ms-status'), slider=q('input'), volumeLabel=q('output');
  const a=document.createElement('audio');
  a.id='mary-soundtrack';
  a.src=source.href; a.preload='none';a.loop=true; a.hidden=true;
  a.setAttribute('playsinline','');
  document.body.append(a);
  let volume=.12, optedOut=false, playing=false, starting=false, serial=0, ctx=null, gain=null, fadeTimer=0, pauseTimer=0, autoPending=true, autoTimer=0;
  try { const saved=localStorage.getItem('mary-ambient-volume'); if(saved!==null && Number.isFinite(+saved))volume=Math.min(1,Math.max(0,+saved)); optedOut=localStorage.getItem('mary-ambient-paused')==='1'; }catch{}
  autoPending=!optedOut;
  slider.value=Math.round(volume*100);volumeLabel.textContent=slider.value+'%';
  function rememberPause(){try{localStorage.setItem('mary-ambient-paused',optedOut?'1':'0')}catch{}}
  function paint(message){
    const active=playing||starting;
    playBtn.innerHTML=active?icons.pause:icons.play;
    playBtn.setAttribute('aria-label',active?'pausar ambientación':'reproducir ambientación');
    playBtn.title=active?'pausar ambientación':'reproducir ambientación';
    bar.classList.toggle('ms-state-playing',playing);
    status.textContent=message|| (playing?'sonando suavemente':starting?'preparando sonido':'ambientación · en pausa');
  }
  function setup(){
    if(ctx||gain) return;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    let candidate;
    try{
      candidate=new AC();
      const node=candidate.createMediaElementSource(a), g=candidate.createGain();
      g.gain.value=0;node.connect(g);g.connect(candidate.destination);
      ctx=candidate;gain=g;
    }catch(e){if(candidate) candidate.close().catch(()=>{});}
  }
  function fade(target,seconds){
    clearInterval(fadeTimer);
    if(gain&&ctx){
      const now=ctx.currentTime,p=gain.gain;
      if(p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now);
      else {const current=p.value;p.cancelScheduledValues(now);p.setValueAtTime(current,now);}
      if(seconds>0)p.linearRampToValueAtTime(target,now+seconds);else p.setValueAtTime(target,now);
    }else{
      try{
        const initial=a.volume;
        if(!seconds){a.volume=target;return;}
        const st=performance.now();
        fadeTimer=setInterval(()=>{const t=Math.min(1,(performance.now()-st)/(seconds*1000));a.volume=initial+(target-initial)*t;if(t===1)clearInterval(fadeTimer);},40);
      }catch{}
    }
  }
  function begin(manual=false, fromGesture=false){
    if(manual){optedOut=false;rememberPause();autoPending=false;}
    if(optedOut||playing||(starting&&!fromGesture))return;
    clearTimeout(pauseTimer);clearTimeout(autoTimer);
    const s=++serial;
    setup();fade(0,0);
    starting=true;paint();

    function unable(){
      if(s!==serial)return;
      clearTimeout(autoTimer);++serial;
      a.pause();starting=false;playing=false;
      paint(a.error?'audio no disponible':autoPending?'sonido al tocar la página':'toca para escuchar');
    }
    // On supported browsers this can resolve on load. If the audio context is
    // blocked, the next real click/activation retries both calls synchronously.
    let resumed, played;
    try{
      resumed=ctx?ctx.resume():Promise.resolve();
      played=a.play();
    }catch(e){unable();return;}
    if(!fromGesture && ctx){
      autoTimer=setTimeout(()=>{
        if(s===serial && ctx.state==='suspended')unable();
      },900);
    }
    Promise.all([resumed,played]).then(()=>{
      if(s!==serial)return;
      clearTimeout(autoTimer);autoPending=false;
      starting=false;playing=true;paint();fade(volume,2.7);
    }).catch(unable);
  }
  function stop(manual=false,immediate=false){
    if(manual){optedOut=true;rememberPause();}
    autoPending=false;
    ++serial;clearTimeout(pauseTimer);clearTimeout(autoTimer);
    playing=false;starting=false;paint();
    fade(0,immediate?0:.25);
    if(immediate||a.paused){a.pause();}
    else pauseTimer=setTimeout(()=>a.pause(),280);
  }
  playBtn.addEventListener('click',()=>playing||starting?stop(true):begin(true,true));
  settings.addEventListener('click',()=>{panel.hidden=!panel.hidden;settings.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)slider.focus();});
  root.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){panel.hidden=true;settings.setAttribute('aria-expanded','false');settings.focus();}});
  slider.addEventListener('input',()=>{volume=Number(slider.value)/100;volumeLabel.textContent=slider.value+'%';try{localStorage.setItem('mary-ambient-volume',String(volume))}catch{}if(playing)fade(volume,.12);});
  function spotifyLink(target){
    const link=target?.closest?.('a[href]');
    try{return !!link && new URL(link.href).hostname==='open.spotify.com';}catch{return false;}
  }
  document.addEventListener('click',e=>{
    if(spotifyLink(e.target)){stop(false,true);return;}
    if(!autoPending||optedOut||playing||root.contains(e.target))return;
    begin(false,true);
  },true);
  document.addEventListener('keydown',e=>{
    if(!autoPending||optedOut||playing||e.repeat||root.contains(e.target)||spotifyLink(e.target))return;
    if(e.key==='Enter'||e.key===' ')begin(false,true);
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden && (playing||starting))stop(false,true);
    else if(!document.hidden&&autoPending&&!playing&&!starting)begin();
  });
  a.addEventListener('error',()=>{if(playing||starting){stop(false,true);paint('audio no disponible');}});
  paint();
  if(autoPending&&!document.hidden)begin();
})();

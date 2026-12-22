(function(){
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Build-your-boil
  function pick(group){
    var chips=document.querySelectorAll('#'+group+' .chip');
    chips.forEach(function(c){c.addEventListener('click',function(){
      chips.forEach(function(o){o.classList.remove('on');o.setAttribute('aria-checked','false');});
      c.classList.add('on');c.setAttribute('aria-checked','true');render();
    });});
  }
  pick('seafood');pick('seasoning');
  document.querySelectorAll('#addons .chip').forEach(function(c){
    c.addEventListener('click',function(){
      c.setAttribute('aria-pressed',c.getAttribute('aria-pressed')==='true'?'false':'true');render();
    });
  });
  function render(){
    var s=document.querySelector('#seafood .chip.on'),
        z=document.querySelector('#seasoning .chip.on'),
        a=[].map.call(document.querySelectorAll('#addons .chip[aria-pressed="true"]'),function(x){return x.dataset.name;});
    document.getElementById('tMain').textContent=s.dataset.name;
    document.getElementById('tMeta').textContent=z.dataset.name+' seasoning'+(a.length?' + '+a.join(', '):'');
    document.getElementById('tPrice').textContent=s.dataset.price;
    var add=document.getElementById('boilAdd');
    add.hidden=!s.dataset.item;add.dataset.item=s.dataset.item||'';
    document.getElementById('boilCall').hidden=!!s.dataset.item;
  }
  render();

  // Menu tabs
  var tabs=[].slice.call(document.querySelectorAll('[role=tab]'));
  tabs.forEach(function(t,i){
    t.addEventListener('click',function(){show(t);});
    t.addEventListener('keydown',function(e){
      var n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:null;
      if(n===null)return;n=(n+tabs.length)%tabs.length;tabs[n].focus();show(tabs[n]);
    });
  });
  function show(t){
    tabs.forEach(function(o){
      var on=o===t;o.setAttribute('aria-selected',on);
      document.getElementById(o.getAttribute('aria-controls')).hidden=!on;
    });
  }

  // Hours: highlight today, show open/closed (restaurant time, America/Chicago)
  var H={0:[12,20.5],1:[15,20.5],2:[15,20.5],3:[15,20.5],4:[15,20.5],5:[15,21.5],6:[12,21.5]};
  var parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/Chicago',weekday:'short',hour:'numeric',minute:'numeric',hour12:false}).formatToParts(new Date());
  var wd={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6}[parts.find(function(p){return p.type==='weekday'}).value];
  var hr=+parts.find(function(p){return p.type==='hour'}).value%24+(+parts.find(function(p){return p.type==='minute'}).value)/60;
  document.querySelectorAll('.hours tr').forEach(function(r){
    if(r.dataset.d.split(',').indexOf(String(wd))>-1)r.classList.add('today');
  });
  var h=H[wd],open=hr>=h[0]&&hr<h[1];
  function fmt(x){var hh=Math.floor(x),m=Math.round((x-hh)*60),ap=hh>=12?'pm':'am';hh=hh%12||12;return hh+(m?':'+('0'+m).slice(-2):'')+' '+ap;}
  document.getElementById('openNow').textContent=open?'Open now · until '+fmt(h[1])+' · Cypress, TX':'Cypress, TX · Closed right now';

  // Reveal on scroll
  var els=document.querySelectorAll('.step,.combo,.menu li,.visit>*,.notice');
  els.forEach(function(e){e.classList.add('rv');});
  if('IntersectionObserver' in window&&!reduce){
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target);}});},{threshold:.12});
    els.forEach(function(e){io.observe(e);});
  }else els.forEach(function(e){e.classList.add('in');});

  // Embers
  var cv=document.getElementById('embers');
  if(!cv||reduce)return;
  var c=cv.getContext('2d'),W,Hh,P=[];
  function size(){W=cv.width=cv.offsetWidth;Hh=cv.height=cv.offsetHeight;}
  size();addEventListener('resize',size);
  var N=innerWidth<700?30:70;
  function mk(init){return{x:Math.random()*W,y:init?Math.random()*Hh:Hh+10,r:Math.random()*2.2+.6,v:Math.random()*.9+.3,d:Math.random()*2-1,a:Math.random()*.6+.3};}
  for(var i=0;i<N;i++)P.push(mk(true));
  var vis=true;new IntersectionObserver(function(e){vis=e[0].isIntersecting;}).observe(cv);
  (function loop(){
    if(vis){
      c.clearRect(0,0,W,Hh);
      P.forEach(function(p,i){
        p.y-=p.v;p.x+=Math.sin(p.y/40)*.4+p.d*.15;p.a-=.0015;
        if(p.y<-10||p.a<=0)P[i]=mk(false);
        c.beginPath();c.arc(p.x,p.y,p.r,0,6.283);
        c.fillStyle='rgba(255,'+(120+p.r*30|0)+',40,'+p.a+')';c.shadowColor='#ff5a1f';c.shadowBlur=10;c.fill();
      });
    }
    requestAnimationFrame(loop);
  })();
})();

// Scroll-driven opening: the lobster spins, the camera dives into its shell, and a curtain of sauce drains away to show the site.
// Frames are rendered in Blender (assets/renders/flight-*) and encoded by assets/encode.sh: light ones in assets/flight/{d,p} load first,
// then full-size ones from assets/flight/{dh,ph} replace them, so the opening plays sharp once they have arrived.
(function(){
  var doc=document,root=doc.documentElement,sec=doc.getElementById('flight');
  if(!sec)return;
  var N=144,CURTAIN=121,KEEP=20;
  var stick=sec.querySelector('.stick'),canvas=sec.querySelector('canvas'),open=sec.querySelector('.open'),land=sec.querySelector('.land');
  var c2=canvas.getContext('2d'),net=navigator.connection;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!c2||!('createImageBitmap' in window)||(net&&net.saveData))return;
  var done=false,saved=null,nav=(performance.getEntriesByType('navigation')[0]||{}).type;
  try{saved=JSON.parse(sessionStorage.getItem('opening'));}catch(e){}
  addEventListener('pagehide',function(){try{sessionStorage.setItem('opening',JSON.stringify({done:done,y:scrollY}));}catch(e){}});
  root.classList.add('fly');

  function ss(a,b,x){var t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}

  var set='',gen=0,blobs=[],maps=new Map(),busy={},cur=0,shown=-1,raf=0,failed=0,hd=new Map(),hdAsk=-1,hdOn=-1,rest=0,auto=0,y=0;

  function url(i,big){return 'assets/flight/'+set+(big?'h':'')+'/'+('00'+(i+1)).slice(-3)+'.webp';}
  function sharpen(){
    var i=Math.round(cur*(N-1)),g=gen;
    if(hdOn===i||hdAsk===i||!set)return;
    if(hd.has(i)){paint(hd.get(i),i);hdOn=i;return;}
    hdAsk=i;
    fetch(url(i,1)).then(function(r){if(!r.ok)throw 0;return r.blob();}).then(createImageBitmap).then(function(b){
      hdAsk=-1;
      if(g!==gen){b.close();return;}
      hd.set(i,b);
      if(hd.size>5){var k=hd.keys().next().value;hd.get(k).close();hd.delete(k);}
      if(Math.round(cur*(N-1))===i&&cur===target()){paint(b,i);hdOn=i;wake();}
    }).catch(function(){hdAsk=-1;});
  }

  function load(){
    var want=innerWidth/innerHeight<.85?'p':'d';
    if(want===set)return;
    set=want;gen++;blobs=[];failed=0;busy={};shown=-1;
    maps.forEach(function(b){b.close();});maps.clear();hd.forEach(function(b){b.close();});hd.clear();hdAsk=hdOn=-1;
    // Coarse to fine, so a fast first scroll already has a frame near every position.
    var order=[],seen={};
    [N,16,8,4,2,1].forEach(function(s){for(var i=0;i<N;i+=s)if(!seen[i]){seen[i]=1;order.push(i);}});
    var g=gen,k=0,u=1,left=N,began=performance.now();
    function next(){
      if(g!==gen||k>=order.length)return;
      var i=order[k++];
      fetch(url(i,i===0)).then(function(r){if(!r.ok)throw 0;return r.blob();})
        .then(function(b){if(g!==gen)return;blobs[i]=b;if(Math.abs(i-target()*(N-1))<10)wake();})
        .catch(function(){if(g===gen&&++failed>12)plain();}).then(function(){if(--left===0&&performance.now()-began<9000)for(var j=0;j<6;j++)better();next();});
    }
    for(var j=0;j<6;j++)next();
    // Then swap in the full-size frames, first to last. Skipped when the light set took long to arrive (browser speed estimates are unreliable).
    function better(){
      if(g!==gen||u>=N)return;
      var i=u++;
      fetch(url(i,1)).then(function(r){if(!r.ok)throw 0;return r.blob();}).then(function(b){
        if(g!==gen)return;
        blobs[i]=b;
        if(maps.has(i)&&i!==shown){maps.get(i).close();maps.delete(i);}
      }).catch(function(){}).then(better);
    }
  }
  function plain(){gen++;root.classList.remove('fly','on','day');open.removeAttribute('style');land.removeAttribute('style');removeEventListener('scroll',wake);stop();}

  function decode(i){
    if(!blobs[i]||maps.has(i)||busy[i])return;
    var g=gen,src=blobs[i];busy[i]=1;
    createImageBitmap(src).then(function(b){
      if(g!==gen){b.close();return;}
      delete busy[i];
      if(src!==blobs[i]){b.close();decode(i);return;} // a better copy arrived meanwhile
      maps.set(i,b);
      if(maps.size>KEEP){
        var far=-1,fd=-1;maps.forEach(function(_,n){var d=Math.abs(n-cur*(N-1));if(d>fd){fd=d;far=n;}});
        maps.get(far).close();maps.delete(far);
      }
      wake();
    },function(){delete busy[i];});
  }
  function target(){return clamp(((auto?y:scrollY)-sec.offsetTop)/Math.max(1,sec.offsetHeight-stick.offsetHeight)/.95,0,1);}

  function size(){
    var r=Math.min(devicePixelRatio||1,3),w=Math.min(2880,Math.round(stick.clientWidth*r)),h=Math.round(w*stick.clientHeight/stick.clientWidth);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;shown=hdOn=-1;}
  }
  function draw(i){
    if(hdOn===i)return;
    var best=-1,bd=1e9;maps.forEach(function(_,n){var d=Math.abs(n-i);if(d<bd){bd=d;best=n;}});
    if(best<0||best===shown)return;
    paint(maps.get(best),best);hdOn=-1;
  }
  function paint(b,best){
    // The opening fits the whole lobster to the screen width (frame edges match the page color); it grows to fill the screen before the dive.
    var W=canvas.width,H=canvas.height,z=ss(36,56,best),fit=W/b.width,s=fit+(Math.max(fit,H/b.height)-fit)*z,w=b.width*s,h=b.height*s,y=(H-h)*(set==='p'?1-.5*z:.5*z);
    c2.imageSmoothingQuality='high';c2.clearRect(0,0,W,H);c2.drawImage(b,(W-w)/2,y,w,h);
    shown=best;root.classList.add('on');
  }
  // Played once, the opening becomes two ordinary screens (still lobster, then the yellow page), so going back up is plain scrolling.
  function finish(to){
    if(done||!root.classList.contains('fly'))return;
    var over=Math.max(0,scrollY-end());
    done=true;if(auto)cancelAnimationFrame(auto);auto=0;gen++;clearTimeout(rest);
    root.classList.remove('fly','on');root.classList.add('done');
    open.removeAttribute('style');land.removeAttribute('style');
    maps.forEach(function(b){b.close();});maps.clear();hd.forEach(function(b){b.close();});hd.clear();blobs=[];canvas.width=canvas.height=1;
    scrollTo({top:to===undefined?landTop()+over:to,behavior:'instant'});bar();
  }
  function landTop(){return Math.round(land.getBoundingClientRect().top+scrollY);}
  function bar(){var l=landTop();root.classList.toggle('day',scrollY>l-44);root.classList.toggle('past',scrollY>l+24||(scrollY>30&&scrollY<=l-44));}
  function tick(){
    raf=0;
    if(done){bar();return;}
    var t=target(),d=t-cur;cur=Math.abs(d)<.0004?t:cur+d*.16;
    var i=Math.round(cur*(N-1)),near=[0,1,-1,2,-2,3,-3,4,-4,6,-6,8,-8];
    near.forEach(function(k){var n=i+k;if(n>=0&&n<N)decode(n);});
    draw(i);
    var o=1-ss(.02,.12,cur);
    open.style.opacity=o;open.style.visibility=o<.01?'hidden':'visible';open.style.transform='translateY('+(-50*(1-o)).toFixed(1)+'px)';
    land.style.visibility=shown>=CURTAIN-1?'visible':'hidden';
    root.classList.toggle('day',shown>CURTAIN+3);
    root.classList.toggle('past',scrollY>sec.offsetTop+sec.offsetHeight-stick.offsetHeight+24);
    clearTimeout(rest);
    if(cur!==t)wake();else if(t===1&&!auto&&shown>=N-3)finish();else rest=setTimeout(sharpen,90);
  }
  function wake(){if(!raf)raf=requestAnimationFrame(tick);}

  // One scroll down plays the whole opening. Another scroll speeds it up; scrolling up stops it and hands control back.
  // The page itself stays still while it plays (the scene is pinned, so nothing shows) and catches up when it ends or stops.
  var PLAY=2.45,y0=0,v=0,last=0,fast=1,wheelAt=0,settle=0,ty=null,fresh=false;
  function top(){return sec.offsetTop;}
  function end(){return top()+sec.offsetHeight-stick.offsetHeight;}
  function inside(){return root.classList.contains('fly')&&scrollY>=top()-2&&scrollY<end()-2;}
  function play(){if(auto)return;y=y0=scrollY;v=0;fast=1;last=0;auto=requestAnimationFrame(step);}
  function jump(to){scrollTo({top:to,behavior:'instant'});wake();}
  function stop(){if(!auto)return;cancelAnimationFrame(auto);auto=0;jump(y);}
  function step(now){
    var dt=last?Math.min(.05,(now-last)/1000):.016,e=end(),ready=0;last=now;
    if(Math.abs(scrollY-y0)>60||!root.classList.contains('fly')){auto=0;wake();return;} // something else moved the page
    for(var i=0;i<N;i+=2)if(blobs[i])ready++;
    var want=(e-top())/PLAY*fast*(ready<N/4?.5:1); // slower while frames are still arriving
    v+=(want-v)*Math.min(1,dt*6);
    y=Math.min(e,y+Math.min(v,Math.max(60,(e-y)*7))*dt);
    if(y>=e-.5){auto=0;settle=now+700;jump(e);return;}
    wake();
    auto=requestAnimationFrame(step);
  }
  sec.addEventListener('wheel',function(ev){
    if(ev.ctrlKey||Math.abs(ev.deltaX)>Math.abs(ev.deltaY))return;
    var now=performance.now(),gap=now-wheelAt;wheelAt=now;
    if(ev.deltaY<0){stop();settle=0;return;}
    if(auto){ev.preventDefault();if(gap>250)fast=1.8;return;}
    if(inside()){ev.preventDefault();play();return;}
    if(now<settle&&gap<120)ev.preventDefault(); // leftover trackpad glide should not carry past the reveal
  },{passive:false});
  sec.addEventListener('touchstart',function(ev){ty=ev.touches.length===1?ev.touches[0].clientY:null;fresh=true;},{passive:true});
  sec.addEventListener('touchmove',function(ev){
    if(ty===null||ev.touches.length>1||!ev.cancelable)return;
    var d=ty-ev.touches[0].clientY;
    if(auto){ev.preventDefault();if(d<-12)stop();else if(d>12&&fresh)fast=1.8;fresh=false;return;}
    if(d>0&&inside()){ev.preventDefault();if(d>5){fresh=false;play();}}
  },{passive:false});
  addEventListener('keydown',function(ev){
    var k=ev.key,el=ev.target;
    if(ev.metaKey||ev.ctrlKey||ev.altKey||(el&&el.closest&&el.closest('input,select,textarea,button,a,dialog,[contenteditable]')&&k===' '))return;
    if(k==='ArrowUp'||k==='PageUp'||k==='Home'||k==='End'||k==='Escape'||(k===' '&&ev.shiftKey)){stop();return;}
    if((k==='ArrowDown'||k==='PageDown'||k===' ')&&(auto||inside())){ev.preventDefault();if(auto){if(!ev.repeat)fast=1.8;}else play();}
  });
  doc.addEventListener('click',function(ev){
    var el=ev.target.closest&&ev.target.closest('a[href],button'),h=el&&el.getAttribute('href');
    if(!el||done)return;
    var at=cur;stop();
    if(h&&h.length>1&&h[0]==='#'&&h!=='#top'&&!ev.metaKey&&!ev.ctrlKey)finish(at>.15?undefined:0);
  },true);

  addEventListener('scroll',wake,{passive:true});
  var lw=innerWidth,lh=innerHeight;
  addEventListener('resize',function(){
    if(done){wake();return;}
    if(innerWidth===lw&&Math.abs(innerHeight-lh)<120)return; // phone toolbars sliding away
    lw=innerWidth;lh=innerHeight;size();load();wake();
  });
  if((location.hash.length>1&&location.hash!=='#top')||(saved&&saved.done&&saved.y>60&&(nav==='reload'||nav==='back_forward'))){
    // Arriving part-way down the page: skip the opening and keep the browser's own scroll position.
    finish(scrollY);
    var goal=location.hash.length>1&&nav==='navigate'&&doc.getElementById(location.hash.slice(1));
    if(goal)addEventListener('load',function(){goal.scrollIntoView({behavior:'instant'});});
    return;
  }
  size();wake();
  if(doc.readyState==='complete')load();else addEventListener('load',load);
})();

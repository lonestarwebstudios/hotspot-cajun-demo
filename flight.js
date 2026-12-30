// Scroll-driven opening: the lobster spins, the camera dives into its shell, and a curtain of sauce drains away to show the site.
// Frames are rendered in Blender (assets/renders/flight-*) and encoded by assets/encode.sh: light ones in assets/flight/{d,p} for moving,
// full-size ones in assets/flight/{dh,ph} that replace the current frame when scrolling stops.
(function(){
  var doc=document,root=doc.documentElement,sec=doc.getElementById('flight');
  if(!sec)return;
  var N=144,CURTAIN=121,KEEP=28;
  var stick=sec.querySelector('.stick'),canvas=sec.querySelector('canvas'),open=sec.querySelector('.open'),land=sec.querySelector('.land');
  var c2=canvas.getContext('2d'),net=navigator.connection;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!c2||!('createImageBitmap' in window)||(net&&net.saveData))return;
  root.classList.add('fly');

  function ss(a,b,x){var t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
  function clamp(x,a,b){return Math.max(a,Math.min(b,x));}

  var set='',gen=0,blobs=[],maps=new Map(),busy={},cur=0,shown=-1,raf=0,failed=0,hd=new Map(),hdAsk=-1,hdOn=-1,rest=0;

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
    var g=gen,k=0;
    function next(){
      if(g!==gen||k>=order.length)return;
      var i=order[k++];
      fetch(url(i,i===0)).then(function(r){if(!r.ok)throw 0;return r.blob();})
        .then(function(b){if(g!==gen)return;blobs[i]=b;if(Math.abs(i-target()*(N-1))<10)wake();})
        .catch(function(){if(g===gen&&++failed>12)plain();}).then(next);
    }
    for(var j=0;j<6;j++)next();
  }
  function plain(){gen++;root.classList.remove('fly','on','day');open.removeAttribute('style');land.removeAttribute('style');removeEventListener('scroll',wake);}

  function decode(i){
    if(!blobs[i]||maps.has(i)||busy[i])return;
    var g=gen;busy[i]=1;
    createImageBitmap(blobs[i]).then(function(b){
      if(g!==gen){b.close();return;}
      delete busy[i];maps.set(i,b);
      if(maps.size>KEEP){
        var far=-1,fd=-1;maps.forEach(function(_,n){var d=Math.abs(n-cur*(N-1));if(d>fd){fd=d;far=n;}});
        maps.get(far).close();maps.delete(far);
      }
      wake();
    },function(){delete busy[i];});
  }
  function target(){return clamp((scrollY-sec.offsetTop)/Math.max(1,sec.offsetHeight-stick.offsetHeight)/.95,0,1);}

  function size(){
    var r=Math.min(devicePixelRatio||1,2),w=Math.min(2880,Math.round(stick.clientWidth*r)),h=Math.round(w*stick.clientHeight/stick.clientWidth);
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
  function tick(){
    raf=0;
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
    if(cur!==t)wake();else rest=setTimeout(sharpen,90);
  }
  function wake(){if(!raf)raf=requestAnimationFrame(tick);}

  addEventListener('scroll',wake,{passive:true});
  var lw=innerWidth,lh=innerHeight;
  addEventListener('resize',function(){
    if(innerWidth===lw&&Math.abs(innerHeight-lh)<120)return; // phone toolbars sliding away
    lw=innerWidth;lh=innerHeight;size();load();wake();
  });
  size();wake();
  if(doc.readyState==='complete')load();else addEventListener('load',load);
})();

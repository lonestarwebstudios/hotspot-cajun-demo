(function(){
  var FAVOR='https://www.favordelivery.com/order-delivery/hotspot-cajun-seafood-house-20338/7955-barker-cypress-road-600-cypress-tx-77433-52431';

  // Menu and prices as listed on Favor, checked Dec 22, 2026.
  // Option: [label, extra cost]
  var SEASON={name:'Seasoning',opts:[['Cajun'],['Garlic sriracha'],['Garlic butter'],['Hotspot special'],['No seasoning']]};
  var SIDE={name:'Side',opts:[['Side of regular fries'],['Side of Cajun fries'],['No fries']]};
  var FRY={name:'Flavor',opts:[['Regular'],['Cajun']]};
  function size(a,b,x){return{name:'Size',opts:[[a],[b,x]]};}

  var CATS=[
    {panel:'p-boil',slug:'boil-food',items:[
      ['head-on','Head on shrimp',10.99,'Per pound, any seasoning',[SEASON]],
      ['headless','Headless shrimp',12.99,'Per pound, any seasoning',[SEASON]],
      ['oysters','Raw oysters',6.99,'6 pieces or a dozen',[size('6 Pieces','1 Dozen',6)]]]},
    {panel:'p-fried',slug:'fried-food',items:[
      ['cod','Fried cod fish',8.99,'With your choice of fries',[SIDE]],
      ['catfish','Fried catfish',8.99,'With your choice of fries',[SIDE]],
      ['f-shrimp','Fried shrimp',6.99,'With your choice of fries',[size('6 Pieces','12 Pieces',6),SIDE]],
      ['f-oyster','Fried oysters',6.99,'With your choice of fries',[size('6 Pieces','12 Pieces',6),SIDE]],
      ['strips','Fried chicken strips',6.99,'With your choice of fries',[SIDE]],
      ['bluecrab','Fried blue crab plate',23.99,'With your choice of fries',[SIDE]],
      ['curds','Cheese curds',5.99,'',[]],
      ['jalapeno','Fried jalapeños',5.99,'',[]]]},
    {panel:'p-platters',slug:'fried-food-sampler-platters',items:[
      ['platter1','Fried platter 1',12.99,'3 shrimp, 3 hush puppies, 3 boudin balls and 2 chicken strips, with fries',[SIDE]],
      ['platter2','Fried platter 2',10.99,'3 fried oysters, 3 fried shrimp and 1 fried cod, with fries',[SIDE]]]},
    {panel:'p-extras',slug:'extras',items:[
      ['rice-craw','Crawfish fried rice',9.99,'',[]],
      ['rice-shrimp','Shrimp fried rice',9.99,'',[]],
      ['rice-house','House special fried rice',10.99,'',[]],
      ['wings','Chicken wings',4.99,'6 or 10 pieces',[size('6 Pieces','10 Pieces',4),{name:'Flavor',opts:[['Cajun'],['Garlic sriracha'],['Mango habanero'],['Garlic parmesan'],['Lemon pepper']]}]],
      ['gumbo','Gumbo',5.99,'Shrimp, crawfish, crab meat, sausage, okra, peppers and onions',[]],
      ['fries','French fries',2.99,'Regular or Cajun',[FRY]],
      ['sweet','Sweet potato fries',4.99,'Regular or Cajun',[FRY]],
      ['edamame','Edamame',4.99,'Ask about spice levels',[{name:'Flavor',opts:[['Plain'],['Salt'],['Cajun'],['Lemon pepper'],['Garlic butter'],['Hotspot mix']]}]],
      ['hush','Hush puppies',3.49,'5 per order',[]],
      ['eggrolls','Seafood eggrolls',4.99,'3 per order',[]],
      ['boudin','Boudin balls',3.99,'3 per order',[]]]},
    {panel:'p-addons',slug:'boil-food-add-on',items:[
      ['sausage','Sausage',3.99,'Half pound or a pound',[size('1/2 lb','1 lb',3)]],
      ['corn','Corn on the cob',0.75,'',[]],
      ['potatoes','Potatoes',1.50,'3 per order',[]]]}
  ];

  var ITEMS={};
  function $(id){return document.getElementById(id);}
  function money(n){return'$'+n.toFixed(2);}
  function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}

  CATS.forEach(function(cat){
    var ul=$(cat.panel).querySelector('ul');
    cat.items.forEach(function(r){
      var it=ITEMS[r[0]]={id:r[0],name:r[1],price:r[2],desc:r[3],groups:r[4],slug:cat.slug};
      var li=el('li'),info=el('div'),buy=el('div','buy');
      info.appendChild(el('h4','',it.name));
      info.appendChild(el('p','',it.desc));
      buy.appendChild(el('span','',money(it.price)));
      var b=el('button','add','Add');b.type='button';
      b.setAttribute('aria-label','Add '+it.name+' to order');
      b.addEventListener('click',function(){choose(it);});
      buy.appendChild(b);li.appendChild(info);li.appendChild(buy);ul.appendChild(li);
    });
  });

  // Cart lines: {id, picks:[option index per group], qty}
  var KEY='hotspot-order-v1',cart=[];
  try{
    cart=(JSON.parse(localStorage.getItem(KEY))||[]).filter(function(l){
      var it=ITEMS[l.id];
      return it&&l.qty>0&&l.picks.length===it.groups.length&&l.picks.every(function(p,g){return it.groups[g].opts[p];});
    });
  }catch(e){cart=[];}

  function unit(l){
    var it=ITEMS[l.id];
    return it.groups.reduce(function(s,g,i){return s+(g.opts[l.picks[i]][1]||0);},it.price);
  }
  function detail(l){return ITEMS[l.id].groups.map(function(g,i){return g.opts[l.picks[i]][0];}).join(', ');}
  function total(){return cart.reduce(function(s,l){return s+unit(l)*l.qty;},0);}
  function count(){return cart.reduce(function(s,l){return s+l.qty;},0);}

  function add(id,picks,qty){
    var same=cart.filter(function(l){return l.id===id&&l.picks.join()===picks.join();})[0];
    if(same)same.qty+=qty;else cart.push({id:id,picks:picks,qty:qty});
    save();
    toast(ITEMS[id].name+' added');
  }
  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(cart));}catch(e){}
    render();
  }
  var timer;
  function toast(msg){
    var t=$('toast');t.textContent=msg;t.classList.add('show');
    clearTimeout(timer);timer=setTimeout(function(){t.classList.remove('show');},1800);
  }

  // Choices dialog
  var pickDlg=$('pick'),current;
  function choose(it,preset){
    if(!it.groups.length){add(it.id,[],1);return;}
    current=it;
    $('pickName').textContent=it.name;
    var body=$('pickBody');body.textContent='';
    it.groups.forEach(function(g,gi){
      var fs=el('fieldset');fs.appendChild(el('legend','',g.name));
      g.opts.forEach(function(o,oi){
        var lab=el('label'),r=el('input');
        r.type='radio';r.name='g'+gi;r.value=oi;r.required=true;
        if(preset&&preset[g.name]===o[0])r.checked=true;
        lab.appendChild(r);lab.appendChild(el('span','',o[0]));
        if(o[1])lab.appendChild(el('i','','+'+money(o[1])));
        fs.appendChild(lab);
      });
      body.appendChild(fs);
    });
    $('pickQty').value=1;price();pickDlg.showModal();
  }
  function picks(){
    return current.groups.map(function(g,i){
      var c=pickDlg.querySelector('input[name="g'+i+'"]:checked');return c?+c.value:0;
    });
  }
  function qty(){return Math.min(20,Math.max(1,parseInt($('pickQty').value,10)||1));}
  function price(){
    $('pickAdd').textContent='Add to order · '+money(unit({id:current.id,picks:picks()})*qty());
  }
  pickDlg.addEventListener('input',price);
  $('pickForm').addEventListener('submit',function(e){
    e.preventDefault();add(current.id,picks(),qty());pickDlg.close();
  });

  // Order review
  var cartDlg=$('cart');
  function summary(){
    return'HotSpot order\n'+cart.map(function(l){
      var d=detail(l);return l.qty+' x '+ITEMS[l.id].name+(d?' ('+d+')':'');
    }).join('\n')+'\nEstimated food total: '+money(total());
  }
  function render(){
    var n=count();
    $('cartBar').hidden=!n;
    document.body.classList.toggle('has-cart',!!n);
    $('cartBar').textContent='View order · '+n+(n===1?' item · ':' items · ')+money(total());
    var list=$('cartList');list.textContent='';
    cart.forEach(function(l,i){
      var it=ITEMS[l.id],li=el('li'),info=el('div'),side=el('div','buy');
      info.appendChild(el('h4','',l.qty+' × '+it.name));
      info.appendChild(el('p','',detail(l)));
      var a=el('a','','Find it on Favor ↗');a.href=FAVOR+'/name/'+it.slug;a.target='favor';
      a.setAttribute('aria-label','Find '+it.name+' on Favor');
      info.appendChild(a);
      side.appendChild(el('span','',money(unit(l)*l.qty)));
      var x=el('button','remove','Remove');x.type='button';
      x.setAttribute('aria-label','Remove '+it.name);
      x.addEventListener('click',function(){cart.splice(i,1);save();});
      side.appendChild(x);li.appendChild(info);li.appendChild(side);list.appendChild(li);
    });
    $('cartTotal').textContent=money(total());
    $('cartEmpty').hidden=!!n;$('cartFoot').hidden=!n;
    $('goFavor').href=FAVOR+(cart[0]?'/name/'+ITEMS[cart[0].id].slug:'');
    $('copyNote').textContent='';
  }
  function copy(){
    var fail=function(){$('copyNote').textContent='Could not copy. Keep this list open while you order.';};
    if(!navigator.clipboard)return fail();
    navigator.clipboard.writeText(summary()).then(function(){$('copyNote').textContent='Order copied.';},fail);
  }
  $('cartBar').addEventListener('click',function(){cartDlg.showModal();});
  $('goFavor').addEventListener('click',copy);
  $('copyOrder').addEventListener('click',copy);
  document.querySelectorAll('dialog').forEach(function(d){
    d.querySelector('.x').addEventListener('click',function(){d.close();});
    d.addEventListener('click',function(e){if(e.target===d)d.close();});
  });

  // Build-a-boil ticket
  $('boilAdd').addEventListener('click',function(){
    var id=this.dataset.item,z=document.querySelector('#seasoning .chip.on').dataset.name.toLowerCase();
    var si=SEASON.opts.map(function(o){return o[0].toLowerCase();}).indexOf(z);
    add(id,[si],1);
    document.querySelectorAll('#addons .chip[aria-pressed="true"]').forEach(function(c){
      var a=c.dataset.item;
      if(ITEMS[a].groups.length)add(a,[0],1);else add(a,[],1);
    });
    toast('Boil added to your order');
  });

  render();
})();

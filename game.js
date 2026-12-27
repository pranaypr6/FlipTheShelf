// Flip the Shelf in the browser. Rules: an action is 2 * shelf + side (0 left end, 1 right end); the rest of that shelf reverses.
// how[k] lists the shelves that turn when something leaves shelf k: itself, nothing (nailed down), or all shelves on its rope.
(function(){'use strict'
var $=function(i){return document.getElementById(i)},T=JSON.parse($('t').textContent),B=document.body.dataset,base=B.base,mode=B.mode,NAME='Flip the Shelf'
var FIRST=20808,CAST=['fox','bear','rabbit','mouse','hedgehog','owl'],calm=matchMedia('(prefers-reduced-motion:reduce)').matches
function actions(s){var a=[];s.rows.forEach(function(r,k){[0,1].forEach(function(d){if(r&&r[d?r.length-1:0]===s.orders[d][0])a.push(2*k+d)})});return a}
var how=[]
function turns(b){var k=b.k||{},w=b.r.map(function(r,i){return[i]});(k.still||[]).forEach(function(i){w[i]=[]});(k.linked||[]).forEach(function(g){g.forEach(function(i){w[i]=g})});return w}
function move(s,a){var k=a>>1,d=a&1;return{rows:s.rows.map(function(r,i){if(i===k)r=d?r.slice(0,-1):r.slice(1);return how[k].indexOf(i)>=0?r.split('').reverse().join(''):r}),orders:s.orders.map(function(o,i){return i===d?o.slice(1):o})}}
function won(s){return !s.orders[0]&&!s.orders[1]}
var dead={} // positions that are known to have no way on, for one board
function key(s){return s.rows.join('/')+'|'+s.orders.join('|')}
function route(s){ // depth first with a memory: one way to finish, or null
  if(won(s))return[];var id=key(s);if(dead[id])return null
  var a=actions(s);for(var i=0;i<a.length;i++){var r=route(move(s,a[i]));if(r)return[a[i]].concat(r)}
  dead[id]=1;return null}
function say(k,v){return(T[k]||k).replace(/\{(\w+)\}/g,function(m,n){return v&&v[n]!==undefined?v[n]:m})}
function count(k,n,v){v=v||{};v.n=n;return say(n===1&&T[k+'1']?k+'1':k,v)}
function things(v,name,x){v[name]=T['i_'+x];v['a_'+name]=T['a_'+x];v['the_'+name]=T['the_'+x];return v}
var store={done:{},days:{}};try{store=JSON.parse(localStorage.getItem('flip-the-shelf'))||store}catch(e){}
store.done=store.done||{};store.days=store.days||{}
function keep(){try{localStorage.setItem('flip-the-shelf',JSON.stringify(store))}catch(e){}}
function today(){var d=new Date();return Math.max(1,Math.round(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)-FIRST+1)}
function run(d){var n=0;if(!store.days[d])d--;while(d>0&&store.days[d]){n++;d--}return n}
function date(d){var x=new Date((FIRST+d-1)*864e5);return say('date',{d:x.getUTCDate(),m:x.getUTCMonth()+1,mon:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][x.getUTCMonth()]})}
var boards=[],at=0,level,s,past,helped,who,busy=false,cells=[],over=false,goal=0,asked=-1
function pic(n){return base+'i/'+n+'.svg'}
function open(i){
  at=i;level=boards[i];how=turns(level);s={rows:level.r.slice(),orders:level.o.slice()};past=[];helped=false;over=false;goal=0;dead={};busy=false
  var n=level.day||i+1;who=[CAST[(n-1)%6],CAST[(n+n%5)%6]];if(who[0]===who[1])who[1]=CAST[(CAST.indexOf(who[0])+1)%6]
  $('won').hidden=true;$('which').textContent=level.day?date(level.day)+' • '+T['day_'+(level.day-1)%7]:say('board',{n:n})
  var c=$('case'),ropes=(level.k||{}).linked||[];c.textContent='';cells=[];c.className=ropes.length?'tied':'';var most=4;level.r.forEach(function(r){most=Math.max(most,r.length)});c.style.setProperty('--n',most)
  level.r.forEach(function(r,k){var row=document.createElement('div');row.className='shelf'+(how[k].length?how[k].length>1?' roped g'+ropes.indexOf(how[k])%2:'':' nailed');row.dir='ltr'
    row.innerHTML='<button class="end l"><i></i></button><div class="rail"><img class="plate" src="'+base+'i/'+(how[k].length?'plate':'plank')+'.svg" alt=""></div><button class="end r"><i></i></button>';c.appendChild(row)
    row.children[0].onclick=function(){take(2*k)};row.children[2].onclick=function(){take(2*k+1)}
    cells.push({row:row,rail:row.children[1],items:[]})})
  ropes.forEach(function(g,n){['l','r'].forEach(function(d){var e=document.createElement('div');e.className='rope '+d+' g'+n%2;e.dataset.a=Math.min.apply(0,g);e.dataset.b=Math.max.apply(0,g);c.appendChild(e)})});hang()
  draw();chips();teach()}
function hang(){document.querySelectorAll('.rope').forEach(function(e){var a=cells[e.dataset.a],b=cells[e.dataset.b],f=function(c){return c.rail.offsetTop+c.rail.offsetHeight*.9};e.style.top=f(a)+'px';e.style.height=f(b)-f(a)+'px';e.style.left=a.rail.offsetLeft+(e.classList.contains('l')?-8:a.rail.offsetWidth+2)+'px'})}
if(window.ResizeObserver)new ResizeObserver(hang).observe($('case'));else addEventListener('resize',hang)
function place(k,j,n){return 50+(j-(n-1)/2)*(100/+$('case').style.getPropertyValue('--n'))}
function item(k,x){var e=document.createElement('img');e.src=pic(x);e.alt='';e.className='item';e.dataset.x=x;e.draggable=false
  e.onclick=function(ev){var c=cells[k],j=c.items.indexOf(e),n=c.items.length;if(j<0)return
    if(n===1){var a=actions(s).filter(function(q){return q>>1===k});var b=e.getBoundingClientRect();take(a.length===1?a[0]:asked>>1===k?asked:2*k+(ev.clientX>b.left+b.width/2?1:0))}
    else if(j===0)take(2*k);else if(j===n-1)take(2*k+1);else shake(e)};return e}
function draw(){s.rows.forEach(function(r,k){var c=cells[k];c.items.forEach(function(e){e.remove()});c.items=r.split('').map(function(x){var e=item(k,x);c.rail.appendChild(e);return e});seat(k)});refresh()}
function seat(k){var c=cells[k],n=c.items.length;c.items.forEach(function(e,j){e.style.left=place(k,j,n)+'%'});c.rail.firstChild.style.width=how[k].length!==1?'calc(100% + 14px)':Math.max(20,Math.min(100,(n+.5)*100/+$('case').style.getPropertyValue('--n')))+'%'}
function refresh(){asked=-1;var a=actions(s),stuck=!a.length&&!won(s)
  s.rows.forEach(function(r,k){[0,1].forEach(function(d){var b=cells[k].row.children[d?2:0],x=r&&r[d?r.length-1:0],ok=a.indexOf(2*k+d)>=0;b.className='end '+(d?'r':'l')+(ok?' ok':'');b.disabled=!r
    b.setAttribute('aria-label',r?say(d?'say_end_right':'say_end_left',{n:k+1,item:T['i_'+x]})+'. '+say(ok?'say_give':'say_not_next',{who:T['p_'+who[d]]}):say('say_empty',{n:k+1}))+(how[k].length?how[k].map(function(q){return q===k?'':'. '+say('say_roped',{n:q+1})}).join(''):'. '+T.say_nailed)})
    cells[k].row.classList.toggle('empty',!r);
    cells[k].items.forEach(function(e){e.classList.remove('ring')})})
  ;[0,1].forEach(function(d){var o=s.orders[d],t=$('t'+d);t.querySelector('.who').src=base+'p/'+who[d]+(stuck?'-worry':!o?'-joy':'')+'.svg';t.querySelector('.paws').style.setProperty('--paw','url('+new URL(base+'p/'+who[d]+'_paw.svg',location.href)+')')
    t.querySelector('b').textContent=T['p_'+who[d]];t.querySelector('u').textContent=o?o.length:'✓';var n=t.querySelector('.next');n.innerHTML=o?'<img alt="" src="'+pic(o[0])+'">':'<em>✓</em>'
    t.querySelector('.queue').innerHTML=o.slice(1).split('').map(function(x){return'<img alt="" src="'+pic(x+'0')+'">'}).join('')
    t.setAttribute('aria-label',T['p_'+who[d]]+'. '+(o?say('say_order',{list:o.split('').map(function(x){return T['i_'+x]}).join(', ')}):T.say_order_done))})
  $('undo').disabled=$('again').disabled=!past.length||over;$('hint').disabled=over
  $('undo').classList.toggle('hot',stuck||goal>0);$('undo').textContent=goal>1?say('undo_n',{n:goal}):T.undo
  return stuck}
function tip(w){$('tip').textContent=w}
function shake(e){if(!calm&&e.animate)e.animate([{transform:'translateX(-50%)'},{transform:'translateX(calc(-50% - 7px))'},{transform:'translateX(calc(-50% + 7px))'},{transform:'translateX(-50%)'}],{duration:220})}
function fly(e,d){var a=e.getBoundingClientRect(),b=$('t'+d).querySelector('.next').getBoundingClientRect(),f=e.cloneNode();f.src=pic(e.dataset.x+'-joy');f.className='fly';f.style.cssText='left:'+a.left+'px;top:'+a.top+'px;width:'+a.width+'px;height:'+a.height+'px'
  document.body.appendChild(f);var x=b.left+b.width/2-a.left-a.width/2,y=b.top+b.height/2-a.top-a.height/2
  f.animate([{transform:'none'},{transform:'translate('+x*.5+'px,'+(y*.5-46)+'px) scale(1.25) rotate('+(d?9:-9)+'deg)',offset:.55},{transform:'translate('+x+'px,'+y+'px) scale(.8)'}],{duration:430,easing:'ease-in-out'}).onfinish=function(){f.remove()}}
function take(a){
  if(over||busy)return;var k=a>>1,d=a&1,c=cells[k],r=s.rows[k];if(!r)return;var x=r[d?r.length-1:0],e=c.items[d?c.items.length-1:0]
  if(actions(s).indexOf(a)<0){shake(e);var w={who:T['p_'+who[d]]};if(x==='Z')return tip(T.cat);if(!s.orders[d])return tip(say('wants_nothing',w));things(w,'want',s.orders[d][0]);things(w,'got',x);return tip(say('wants',w))}
  past.push([s,a]);s=move(s,a);goal=0
  if(calm||!e.animate){draw();return after()}
  busy=true;fly(e,d);e.remove();c.items.splice(d?c.items.length-1:0,1)
  var turning=how[k].length?how[k]:[k];turning.forEach(function(q){spin(q,how[k].length>0,d)})
  refresh();setTimeout(function(){busy=false;after()},500)}
function spin(k,round,d){var c=cells[k],from=c.items.map(function(q){return q.offsetLeft}),n=c.items.length
  if(round){c.items.reverse();from.reverse()}
  seat(k)
  if(n&&round){var arc=document.createElement('img');arc.src=pic('turn');arc.className='arc'+(d?'':' flip');arc.alt='';c.rail.appendChild(arc);arc.animate([{opacity:0},{opacity:1,offset:.2},{opacity:1,offset:.75},{opacity:0}],{duration:620}).onfinish=function(){arc.remove()}}
  c.items.forEach(function(q,j){var dx=from[j]-q.offsetLeft,front=j>=n/2;q.style.zIndex=front?3:1
    q.animate(round?[{transform:'translateX(calc(-50% + '+dx+'px))'},{transform:'translateX(calc(-50% + '+dx/2+'px)) translateY('+(front?5:-9)+'px) scale('+(front?1.14:.8)+')',offset:.5},{transform:'translateX(-50%)'}]:[{transform:'translateX(calc(-50% + '+dx+'px))'},{transform:'translateX(-50%)'}],{duration:480,easing:'cubic-bezier(.45,.05,.4,1)'}).onfinish=function(){q.style.zIndex=''}})}
function lost(){for(var i=past.length-1;i>=0;i--)if(route(past[i][0]))return past.length-i;return 0} // steps back to where it still worked
function after(){var stuck=refresh();if(won(s))return finish();if(stuck){helped=true;goal=lost();refresh();return tip(count('jam',goal))}teach()}
function ring(a){asked=a;var c=cells[a>>1],e=c.items[a&1?c.items.length-1:0];if(e)e.classList.add('ring');c.row.children[a&1?2:0].classList.add('ask')}
function teach(){var m=past.length,p=[T['p_'+who[0]],T['p_'+who[1]]]
  if(mode==='levels'&&at===0&&m<4){var r=route(s);if(r){var d=r[0]&1;ring(r[0]);return tip(say(['first_1','first_2',d?'first_3':'first_4','first_5'][m],things({who:p[d]},'item',s.orders[d][0])))}}
  if(mode==='levels'&&at===0&&m===4)return tip(T.lesson_1)
  if(!m){var y=level.k;if(y)return tip([y.still&&T.rule_still,y.linked&&T.rule_linked].filter(Boolean).join(' '));var w=level.day?T['day_tip_'+(level.day-1)%7]:level.t&&T['tip_'+level.t];return tip(w||say('sides',{a:p[0],b:p[1]}))}
  tip(T.next_up+'   '+[0,1].filter(function(d){return s.orders[d]}).map(function(d){return p[d]+': '+T['i_'+s.orders[d][0]]}).join('   •   '))}
function finish(){over=true;var spotless=!helped
  if(level.day)store.days[level.day]=1;else store.done[level.id]=spotless?2:Math.max(1,store.done[level.id]||0);keep();refresh();chips()
  $('big').textContent=level.day||at<boards.length-1?T['praise_'+at%5]:T.praise_last
  $('small').textContent=level.day?count('run',run(level.day))+'. '+T.come_back:spotless?T.spotless:say('board_done',{n:at+1});$('won').classList.toggle('best',!level.day&&spotless)
  $('next').hidden=level.day||at>=boards.length-1;tip(T.both_packed);setTimeout(function(){$('won').hidden=false;if(!$('next').hidden)$('next').focus({preventScroll:true})},calm?0:350)}
function chips(){var c=$('levels');if(!c||mode!=='levels')return;c.textContent='';boards.forEach(function(b,i){var e=document.createElement('button');e.textContent=i+1;e.className=(store.done[b.id]?'ok':'')+(store.done[b.id]===2?' best':'')+(i===at?' now':'');e.setAttribute('aria-label',say('board',{n:i+1})+(store.done[b.id]?', '+T.say_solved:''));if(i===at)e.setAttribute('aria-current','true');e.onclick=function(){open(i)};c.appendChild(e)})}
function rewind(n){while(n-->0&&past.length)s=past.pop()[0];goal=0;draw()}
$('undo').onclick=function(){if(!past.length||over||busy)return;rewind(Math.max(1,goal));after()}
$('again').onclick=function(){if(over||busy)return;open(at)}
$('hint').onclick=function(){if(over||busy)return;helped=true
  if(!route(s)){if(!goal){goal=lost();refresh();return tip(count('go_back',goal))}rewind(goal)} // says it first, goes back when asked again
  refresh();var r=route(s)
  var a=r[0],d=a&1,n=move(s,a),w=things({who:T['p_'+who[d]]},'item',s.orders[d][0]),o=n.rows[a>>1];ring(a)
  tip(say('give',w)+(o&&o[d?o.length-1:0]!=='Z'?' '+say('give_then',things({},'item',o[d?o.length-1:0])):''))}
$('next').onclick=function(){open(at+1);$('which').scrollIntoView({block:'nearest'})}
$('share').onclick=$('share2').onclick=function(){var url=location.href.split('#')[0],w=level.day?(over&&run(level.day)>1?count('share_run',run(level.day),{name:NAME,date:date(level.day)}):say('share_day',{name:NAME,date:date(level.day)})):say('share_board',{n:at+1,name:NAME})
  if(!over)w=NAME+'. '+T.share_q
  if(navigator.share)navigator.share({text:w,url:url}).catch(function(){});else if(navigator.clipboard)navigator.clipboard.writeText(w+' '+url).then(function(){tip(T.copied)},function(){})}
fetch(base+(mode==='daily'?'daily.json':'levels.json')).then(function(r){return r.json()}).then(function(d){
  if(mode==='daily'){var t=today(),b=d[(t-1)%d.length];boards=[{day:t,r:b[0],o:b[1],k:b[2]}];open(0);if(store.days[t])tip(T.today_done+'. '+T.come_back)}
  else{boards=d;var i=0;while(i<d.length-1&&store.done[d[i].id])i++;open(i)}
}).catch(function(){tip('The puzzle could not be loaded. Please reload the page.')})
})()

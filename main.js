(() => {
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const root = document.documentElement;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function pause(value) {
    root.classList.toggle('paused', value);
    $('#motion').title = value ? 'Play animations' : 'Pause animations';
    $('#motion').setAttribute('aria-label', $('#motion').title);
    if (value) $$('.pending').forEach(el => el.classList.remove('pending'));
  }
  pause(motion.matches);
  motion.addEventListener('change', e => pause(e.matches));
  $('#motion').onclick = () => pause(!root.classList.contains('paused'));
  $('#audio').onclick = async () => {
    const on = await window.soundFX.toggle();
    $('#audio').setAttribute('aria-pressed', on);
    $('#audio span').textContent = on ? 'Sound on' : 'Sound off';
  };
  const menu = $('#menu');
  function openNav(open) {
    menu.setAttribute('aria-expanded', open);
    $('#nav').classList.toggle('open', open);
  }
  menu.onclick = () => openNav(!$('#nav').classList.contains('open'));
  document.addEventListener('click', e => {
    if (!menu.contains(e.target)) openNav(false);
    if (e.target.closest('nav a, summary, .actions a')) window.soundFX.play('click');
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && $('#nav').classList.contains('open')) {
      openNav(false);
      menu.focus();
    }
  });
  $('#header').addEventListener('focusout', e => {
    if (e.relatedTarget && !$('#header').contains(e.relatedTarget)) openNav(false);
  });

  const links = $$('#nav a');
  const chapters = links.map(a => $(a.hash));
  function syncNavigation() {
    const active = chapters.filter(el => el.getBoundingClientRect().top < innerHeight * .38).pop() || chapters[0];
    links.forEach(a => {
      if (a.hash === '#' + active.id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    root.classList.toggle('offstage', scrollY > chapters[0].offsetHeight + 80);
  }
  window.addEventListener('scroll', syncNavigation, {passive:true});
  window.addEventListener('resize', syncNavigation);
  syncNavigation();
  if ('IntersectionObserver' in window && !motion.matches) {
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove('pending');
          io.unobserve(entry.target);
        }
      }
    }, {rootMargin:'0px 0px 4% 0px'});
    for (const el of $$('.reveal')) {
      if (el.getBoundingClientRect().top > innerHeight) el.classList.add('pending');
      io.observe(el);
    }
  }

  // Price candles behind each ace. These are decorative market illustrations.
  function candles(levels, falling) {
    let bars = '';
    levels.slice(1).forEach((n,i) => {
      const prior = levels[i];
      const color = (n < prior) !== falling ? '#24d8a2' : '#fe4e67';
      const x = i*19, y = Math.min(prior,n), h = Math.abs(n-prior);
      const wick = 9 + 5*(i%4);
      bars += '<g fill="'+color+'"><rect x="'+(x+5)+'" y="'+(y-wick)+'" width="2" height="'+(h+2*wick+7)+'"/><rect x="'+x+'" y="'+y+'" width="12" height="'+h+'"/></g>';
    });
    return '<svg viewBox="0 0 560 410" preserveAspectRatio="none">'+bars+'</svg>';
  }
  $('.graphs').innerHTML =
    candles([320,295,312,260,210,234,222,186,152,143,185,156,188,128,107,152,145,97,129,95,103,69,37,64,51,114,97,111,58,61,34], false) +
    candles([330,270,310,290,242,211,256,210,190,145,121,167,156,122,97,114,78,91,121,101,73,88,60,49,72,36,64,47,90,50,20], true);
  $('#glints').innerHTML = [
    [7,23,21],[28,30,28],[28,58,16],[15,72,26],[36,7,13],[65,6,25],[70,55,22],[91,25,28],[92,61,16],[6,53,14],[82,72,18],[72,32,12],[15,9,11],[60,82,9],[33,79,10]
  ].map(([x,y,w],i) => '<svg style="left:'+x+'%;top:'+y+'%;--size:'+w+'px;color:'+(i%3?'#ffdb54':'#fff9da')+';animation-delay:-'+(i*.73)+'s"><use href="#spark"/></svg>').join('');

  const quotes = [
    ['PIXELFORGE',6.24],['STONEBANK',-2.16],['SUNGRID',4.80],['VAXON',-3.52],
    ['IRONWAVE',8.01],['DAILYBREW',2.43],['GOODMART',-5.82],['CRYPTOLINK',7.19],
    ['STEELROOT',-1.36],['DEEPWELL',4.22],['NEXFORGE',-3.72],['WINDCORE',2.87]
  ];
  const tape = document.createElement('div');
  tape.className = 'quotes';
  tape.innerHTML = quotes.map(([ticker,n],i) => {
    const points = Array.from({length:14},(_,k)=>{
      const y = 17 - k + Math.sin(k*2.2+i)*3 + Math.sin(k+i*2)*2;
      return (4*k)+','+Math.round(n>0?y:22-y);
    });
    return '<div class="quote '+(n>0?'positive':'negative')+'"><b>'+ticker+'</b><svg viewBox="0 0 52 22"><polyline points="'+points.join(' ')+'" fill="none" stroke="currentColor" stroke-width="2.2"/></svg><strong>'+Math.abs(n).toFixed(2)+'%</strong></div>';
  }).join('');
  $('.feed').append(tape, tape.cloneNode(true));

  const lessons = [
    ['Before the bell', $('#step-title').textContent, $('#step-text').textContent],
    ['Market close', 'Watch the suits.', 'Nine market moves play out from left to right. A heart improves the odds of a rise for every stock to its right. A spade does the opposite.'],
    ['Showdown', 'Cash out or bluff.', 'Mark a card. Your rival sees your pick but can’t tell if you’re bluffing. If you both cash out on it, the larger holding wins. Bluff and the smaller one wins instead.']
  ];
  const stocks = [
    ['StoneBank','spade','Long',1,-6.29],
    ['PixelForge','diamond','Long',2,14.41],
    ['SunGrid','heart','Short',1,3.83],
    ['Vaxon','club','Short',3,-9.76],
    ['IronWave','spade','Long',1,-2.08]
  ];
  const pips = {
    spade: 'M3 0h1v1h1v1h1v1h1v2H4V4H3v1H0V3h1V2h1V1h1zM3 5h1v1h1v1H2V6h1z',
    diamond: 'M3 0h1v1h1v1h1v1h1v1H6v1H5v1H4v1H3V6H2V5H1V4H0V3h1V2h1V1h1z',
    heart: 'M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z',
    club: 'M2 0h3v2H4v1h1V2h2v3H5V4H4v2h1v1H2V6h1V4H2v1H0V2h2v1h1V2H2z'
  };
  let step = 0;
  function lesson(index) {
    step = (index+lessons.length)%lessons.length;
    const [moment,title,copy] = lessons[step];
    $('#moment').textContent = moment;
    $('#step-title').textContent = title;
    $('#step-text').textContent = copy;
    $('.counter b').textContent = '0'+(step+1);
    $('.hand').innerHTML = stocks.map(([name,suit,side,leverage,change],i) => {
      const marked = step===2 && i===1;
      const color = suit==='heart'||suit==='diamond' ? 'red':'black';
      const face = step===0 ? suit : (change>0?'+':'')+change.toFixed(2)+'%';
      const move = step===1 ? change>0?' up':' down' : '';
      const call = marked?'Marked':('<img alt="" src="assets/'+side.toLowerCase()+'.png">'+side+' '+leverage+'×');
      return '<div class="stock '+color+move+(marked?' marked':'')+'"><div class="face"><span>'+name+'</span><svg viewBox="0 0 7 7"><path d="'+pips[suit]+'"/></svg><small>'+face+'</small></div><span class="call">'+call+'</span></div>';
    }).join('');
    if (!root.classList.contains('paused')) {
      $$('.face').forEach((card,i) => card.animate?.([
        {transform:'perspective(450px) rotateY(-36deg) translateY(6px)'},
        {transform:'none'}
      ],{duration:350,delay:i*45,easing:'ease-out',fill:'backwards'}));
    }
  }
  function stepBy(n) {
    window.soundFX.play('deal');
    lesson(step+n);
  }
  lesson(0);
  $('#prev').onclick = () => stepBy(-1);
  $('#next').onclick = () => stepBy(1);
  $('.lesson').onkeydown = e => {
    if (['ArrowLeft','ArrowRight'].includes(e.key)) stepBy(e.key==='ArrowLeft'?-1:1);
  };
  let touch;
  $('.felt').addEventListener('touchstart', e => { touch = e.touches[0]; }, {passive:true});
  $('.felt').addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)) stepBy(dx<0?1:-1);
    touch = null;
  });
})();

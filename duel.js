(() => {
  'use strict';
  // One shared holding. We lead and the rival always responds by cashing out.
  const $ = s => document.querySelector(s);
  const dialog = $('#duel');
  const stakes = [700000, 900000, 1100000, 1300000];
  const opening = 50000;
  const stake = 1000000;
  const won = value => '₩' + value.toLocaleString('en-US');
  const choose = list => list[Math.floor(Math.random() * list.length)];
  const sides = [...dialog.querySelectorAll('[data-side]')];
  const gears = [...dialog.querySelectorAll('#gears button')];
  let side, leverage, prices, opponent, mine, rival, timer;

  function updateOrder(direction, multiplier) {
    side = direction;
    leverage = multiplier;
    sides.forEach(el => el.setAttribute('aria-pressed', Number(el.dataset.side)===side));
    gears.forEach((el,i) => el.setAttribute('aria-pressed', i+1===leverage));
    $('#you').textContent = 'You · '+(side===1?'Long ':'Short ')+leverage+'×';
  }
  function message(title, copy, section) {
    $('#duel-title').textContent = title;
    $('#instruction').textContent = copy;
    for (const id of ['order','showdown','result']) $('#'+id).hidden = id!==section;
    if (dialog.open) $('#duel-title').focus({preventScroll:true});
  }
  function draw(step) {
    const price = prices[step];
    const delta = 100*(price-opening)/opening;
    $('#tick').textContent = 'Move '+step+' / 9';
    $('#price').textContent = won(price);
    $('#change').textContent = step ? (delta>0?'+':'')+delta.toFixed(2)+'%' : 'Opening price';
    $('#change').className = delta ? (delta>0?'positive':'negative') : '';
    const range = Math.max(5000, ...prices.slice(0,step+1).map(p=>Math.abs(p-opening)));
    const y = value => 44-Math.round(33*(value-opening)/range);
    let lines='<path d="M0 44h420" stroke="#badbcd88" stroke-dasharray="4 5" />';
    for (let i=1; i<=step; i++) {
      const x = 44*i-22, start = y(prices[i-1]), end = y(prices[i]);
      const color = start===end?'#e8dec5':start>end?'#66f2b3':'#ff6e71';
      lines+='<path d="M'+x+' '+(Math.min(start,end)-7)+'v'+(Math.abs(end-start)+14)+'" stroke="'+color+'" stroke-width="2"/>';
      lines+='<rect x="'+(x-12)+'" y="'+Math.min(start,end)+'" width="24" height="'+Math.max(Math.abs(end-start),2)+'" fill="'+color+'"/>';
    }
    $('#chart').innerHTML = lines + '<rect x="'+(step*44+2)+'" y="'+(y(price)-3)+'" width="7" height="7" fill="#ffe282"/>';
  }
  function reset() {
    window.clearInterval(timer);
    prices = [opening];
    opponent = choose(stakes);
    $('#own').textContent = won(stake);
    $('#theirs').textContent = 'Hidden';
    updateOrder(1,1);
    draw(0);
    message('Pick a side.', 'Go long for a rise or short for a fall. The multiplier boosts gains and losses alike. Your rival put in ₩700k to ₩1.3m.', 'order');
    dialog.scrollTop = 0;
    window.soundFX.play('deal');
  }

  function closeValue(amount, direction, multiple) {
    const adjusted = opening + direction*multiple*(prices[9]-opening);
    if (multiple>1 && adjusted*10<=opening) return 0;
    return Math.max(0, Math.floor(amount*adjusted/opening));
  }
  function closeMarket() {
    mine = closeValue(stake,side,leverage);
    rival = closeValue(opponent,-1,2);
    $('#own').textContent = won(mine);
    if (!mine || !rival) return resolve(false);
    message('The market closed.', 'Your rival will cash out on this card. If your holding is larger, cash out too. Think theirs is larger? Bluff to make the smaller holding win.', 'showdown');
  }
  function openMarket() {
    window.soundFX.play('click');
    // A diamond can rise 6%, fall 2%, or hold. Replay a sample sequence with
    // simplified odds. Apply leverage once at the closing bell.
    for (let i=0;i<9;i++) {
      const move = choose([6,6,-2,-2,-2,-2,0,0,0]);
      prices.push(Math.round(prices[i]*(100+move)/100));
    }
    message('Market open', 'Nine moves. Your leverage kicks in when the market closes.');
    let step=0;
    if (document.documentElement.classList.contains('paused')) {
      draw(9);
      closeMarket();
      return;
    }
    timer = window.setInterval(() => {
      draw(++step);
      if (step===9) {
        window.clearInterval(timer);
        closeMarket();
      }
    },225);
  }
  function resolve(bluff) {
    $('#theirs').textContent = won(rival);
    const tie = mine===rival;
    const wiped = !mine || !rival;
    const wonRound = wiped ? mine>0 : (bluff ? mine<rival : mine>rival);
    const title = tie ? 'You both cash out.' : wonRound ? 'You banked '+won(mine)+'.' : 'Your rival banked '+won(rival)+'.';
    let copy;
    if (tie) copy = 'You had equal holdings at the close. Each player banks their own holding.';
    else if (wiped) copy = (mine?'Your rival’s':'Your')+' leveraged position lost at least 90% and was wiped out. The other player cashes out uncontested.';
    else if (bluff) copy = 'Your bluff made the smaller holding win. '+(wonRound?'You slipped past a bigger position.':'Your rival was holding less.');
    else copy = 'You both cashed out. '+(wonRound?'You had':'Your rival had')+' the larger holding, so only that amount counts.';
    message(title,copy,'result');
    window.soundFX.play(wonRound||tie?'win':'lose');
  }
  sides.forEach(btn => btn.onclick=()=>{ updateOrder(Number(btn.dataset.side),leverage); window.soundFX.play('click'); });
  gears.forEach((btn,i) => btn.onclick=()=>{ updateOrder(side,i+1); window.soundFX.play('click'); });
  $('#open-market').onclick = openMarket;
  $('#cash').onclick = () => resolve(false);
  $('#bluff').onclick = () => resolve(true);
  $('#retry').onclick = reset;
  $('#exit').onclick = $('#leave').onclick = () => dialog.close();
  dialog.addEventListener('close', () => window.clearInterval(timer));
  dialog.addEventListener('click', e => {
    const rect=dialog.getBoundingClientRect();
    if (e.target===dialog && (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom)) dialog.close();
  });
  document.querySelectorAll('.try').forEach(btn => btn.onclick = () => {
    reset();
    dialog.showModal();
    dialog.scrollTop=0;
  });
})();

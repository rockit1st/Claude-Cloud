// Manufacturing Lab — shared activities for the modules (mfg-m2.js …). Load after sailcar-core.js.
//   MfgUI.sort(el, api, o)  tap a card, then tap the box it goes in. A right answer moves the card into the box;
//                           a wrong one stays put and says why. All cards sorted → api.done(o.doneText).
//       o = { bins: [{ id, label, icon, sub }], cards: [{ text, icon, bin, why }], doneText, prompt }
//       card.why = one short line that says why it belongs in its box (shown on a wrong try and when it is placed).
//   MfgUI.order(el, api, o) tap the steps in the right order (first to last). A wrong tap says "Not yet" + the hint.
//       o = { items: [{ text, icon, hint }] (in the RIGHT order), doneText }
// Big tap targets, words + an icon on every card (for weak readers), keyboard friendly (they are buttons).
(function () {
  'use strict';
  const h = SailLab.h;
  function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function cardBody(c) { return [c.icon ? h('span', { class: 'mf-card-ico', 'aria-hidden': 'true', text: c.icon }) : null, h('span', { text: c.text })]; }

  function sort(el, api, o) {
    const pool = h('div', { class: 'mf-pool', role: 'group', 'aria-label': 'Cards to sort' });
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: o.prompt || 'Tap a card. Then tap the box it goes in.' });
    const count = h('p', { class: 'mf-found', 'aria-live': 'polite' });
    const binsRow = h('div', { class: 'mf-bins mf-bins-' + o.bins.length });
    let picked = null, placed = 0;
    const binEls = {};
    o.bins.forEach(function (b) {
      const list = h('div', { class: 'mf-bin-list' });
      const btn = h('button', { type: 'button', class: 'mf-bin', 'aria-label': 'Put it in: ' + b.label }, [
        h('span', { class: 'mf-bin-head' }, [b.icon ? h('span', { class: 'mf-bin-ico', 'aria-hidden': 'true', text: b.icon }) : null, h('strong', { text: b.label })]),
        b.sub ? h('span', { class: 'mf-bin-sub', text: b.sub }) : null]);
      btn.addEventListener('click', function () { drop(b); });
      binEls[b.id] = list;
      binsRow.appendChild(h('div', { class: 'mf-bin-wrap' }, [btn, list]));
    });
    const cards = shuffle(o.cards).map(function (c) {
      const b = h('button', { type: 'button', class: 'mf-chip', 'aria-pressed': 'false' }, cardBody(c));
      b.addEventListener('click', function () { pick(c, b); });
      pool.appendChild(b);
      return { c: c, b: b };
    });
    function pick(c, b) {
      cards.forEach(function (x) { x.b.classList.remove('on'); x.b.setAttribute('aria-pressed', 'false'); });
      picked = { c: c, b: b };
      b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
      say.className = 'mf-say';
      say.textContent = '👉 “' + c.text + '”: now tap the box it goes in.';
    }
    function drop(bin) {
      if (!picked) { say.className = 'mf-say'; say.textContent = 'First tap a card. Then tap a box.'; return; }
      const c = picked.c, b = picked.b;
      if (c.bin === bin.id) {
        b.remove();
        binEls[bin.id].appendChild(h('div', { class: 'mf-chip placed' }, cardBody(c)));
        placed++;
        say.className = 'mf-say good';
        say.textContent = '✅ Yes! ' + (c.why || '');
        picked = null;
        update();
      } else {
        b.classList.add('shake');
        setTimeout(function () { b.classList.remove('shake'); }, 450);
        say.className = 'mf-say bad';
        say.textContent = '🤔 Not that box. ' + (c.why ? 'Hint: ' + c.why : 'Try another box.');
      }
    }
    function update() {
      count.textContent = 'Sorted: ' + placed + ' of ' + o.cards.length;
      if (placed === o.cards.length) { pool.hidden = true; api.done(o.doneText || 'All sorted!'); }
    }
    el.appendChild(pool);
    el.appendChild(say);
    el.appendChild(binsRow);
    el.appendChild(count);
    update();
  }

  function order(el, api, o) {
    const pool = h('div', { class: 'mf-pool', role: 'group', 'aria-label': 'Steps to put in order' });
    const list = h('ol', { class: 'mf-order' });
    const say = h('p', { class: 'mf-say', 'aria-live': 'polite', text: 'Tap the FIRST step.' });
    let next = 0;
    shuffle(o.items.map(function (it, i) { return { it: it, i: i }; })).forEach(function (x) {
      const b = h('button', { type: 'button', class: 'mf-chip' }, cardBody(x.it));
      b.addEventListener('click', function () {
        if (x.i === next) {
          b.remove();
          list.appendChild(h('li', { class: 'mf-chip placed' }, cardBody(x.it)));
          next++;
          say.className = 'mf-say good';
          if (next === o.items.length) { say.textContent = '✅ All in order!'; api.done(o.doneText || 'All in order!'); }
          else say.textContent = '✅ Yes! Now tap the step that comes next.';
        } else {
          b.classList.add('shake');
          setTimeout(function () { b.classList.remove('shake'); }, 450);
          say.className = 'mf-say bad';
          say.textContent = '🤔 Not yet. ' + (o.items[next].hint || 'What has to happen first?');
        }
      });
      pool.appendChild(b);
    });
    el.appendChild(list);
    el.appendChild(pool);
    el.appendChild(say);
  }

  // a row of picture cards (icon, big word, short meaning) for teaching a few terms side by side
  function terms(el, items) {
    const row = h('div', { class: 'mf-terms' });
    items.forEach(function (t) {
      row.appendChild(h('div', { class: 'mf-term' }, [
        h('div', { class: 'mf-term-ico', 'aria-hidden': 'true', text: t.icon }),
        h('div', { class: 'mf-term-word', text: t.word }),
        h('div', { class: 'mf-term-mean', text: t.meaning }),
        t.example ? h('div', { class: 'mf-term-ex' }, [h('strong', { text: 'Example: ' }), t.example]) : null]));
    });
    el.appendChild(row);
    return row;
  }

  window.MfgUI = { sort: sort, order: order, terms: terms };
})();

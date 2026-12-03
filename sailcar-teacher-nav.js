// One small row of links shared by the sail car teacher pages: Sail Car Teacher · Answer key · Quiz stats (owner only)
// · Sail Car Lab. Each page keeps its own access check and calls SailTeacherNav.mount(box, current, isOwner) once it
// knows who the teacher is. current: 'teacher' | 'key' | 'stats'. Styles come with it (one <style> tag).
(function () {
  var LINKS = [
    { id: 'teacher', href: 'sailcar-grades.html', text: '🏁 Sail Car Teacher' },
    { id: 'key', href: 'sailcar-answer-key.html', text: '📝 Answer key' },
    { id: 'stats', href: 'sailcar-quiz-stats.html', text: '📊 Quiz stats', owner: true },
    { id: 'lab', href: 'sail-car-lab.html', text: '⛵ Sail Car Lab' }
  ];
  var CSS = '.sc-tnav{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center;margin:0 0 14px;padding:0;list-style:none}' +
    '.sc-tnav a{display:inline-flex;align-items:center;gap:0 6px;min-height:44px;padding:6px 14px;border-radius:99px;border:1px solid rgba(180,79,255,0.45);color:#c8b8ea;text-decoration:none;font-weight:700;font-size:0.9rem;background:rgba(180,79,255,0.06)}' +
    '.sc-tnav a:hover{background:rgba(180,79,255,0.18);color:#f0e6ff}' +
    '.sc-tnav a[aria-current=page]{background:#7a20d0;border-color:#b44fff;color:#fff}' +
    '.sc-tnav a:focus-visible{outline:3px solid #00f5ff;outline-offset:2px}' +
    'body.light-mode .sc-tnav a{color:#3a2070;background:#fff}body.light-mode .sc-tnav a[aria-current=page]{background:#6a1fc0;color:#fff}' +
    '@media print{.sc-tnav{display:none!important}}';
  function mount(box, current, isOwner) {
    if (!box) return;
    if (!document.getElementById('sc-tnav-css')) { var st = document.createElement('style'); st.id = 'sc-tnav-css'; st.textContent = CSS; document.head.appendChild(st); }
    box.textContent = '';
    box.setAttribute('aria-label', 'Sail car teacher pages');
    var ul = document.createElement('ul'); ul.className = 'sc-tnav';
    LINKS.forEach(function (l) {
      if (l.owner && !isOwner) return;
      var li = document.createElement('li'), a = document.createElement('a');
      // the emoji is hidden from screen readers, so they read only the name (its trailing space is dropped by the flex box, so the gap above stands in)
      var sp = l.text.indexOf(' '), ic = document.createElement('span');
      ic.setAttribute('aria-hidden', 'true'); ic.textContent = l.text.slice(0, sp + 1);
      a.href = l.href; a.appendChild(ic); a.appendChild(document.createTextNode(l.text.slice(sp + 1))); a.setAttribute('data-nav', l.id);
      if (l.id === current) a.setAttribute('aria-current', 'page');
      li.appendChild(a); ul.appendChild(li);
    });
    box.appendChild(ul);
  }
  window.SailTeacherNav = { mount: mount };
})();

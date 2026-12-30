/* Keystone Collective: page behavior */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var narrow = window.matchMedia('(max-width: 980px)');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var smooth = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- Header and reveals ---------- */
  var top = $('#top');
  var onScrollHeader = function () { top.classList.toggle('solid', window.scrollY > 40); };
  window.addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  if (!reduce.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });
  }

  /* ---------- Pie chart ---------- */
  var pie = $('#pie'), lg = $('#legend');
  var PIE = [['42%', 'membership'], ['26%', 'coordination'], ['32%', 'to students']];
  function pieHot(i) {
    $$('.seg', pie).forEach(function (s) { var on = s.getAttribute('data-i') == i; s.style.opacity = i == null ? '' : (on ? '1' : '.28'); s.style.strokeWidth = on ? '36' : ''; });
    $$('button', lg).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-i') == i); });
    $('#pieN').textContent = i == null ? '100%' : PIE[i][0];
    $('#pieL').textContent = i == null ? 'goes to the project' : PIE[i][1];
  }
  pie.addEventListener('mouseover', function (e) { var s = e.target.closest('.seg'); if (s) pieHot(s.getAttribute('data-i')); });
  pie.addEventListener('mouseleave', function () { pieHot(null); });
  lg.addEventListener('mouseover', function (e) { var b = e.target.closest('button'); if (b) pieHot(b.getAttribute('data-i')); });
  lg.addEventListener('mouseleave', function () { pieHot(null); });
  lg.addEventListener('focusin', function (e) { var b = e.target.closest('button'); if (b) pieHot(b.getAttribute('data-i')); });
  lg.addEventListener('focusout', function () { pieHot(null); });
  lg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) pieHot(b.getAttribute('data-i')); });

  /* ---------- Piece descriptions ---------- */
  var PZ = {
    community: { n: 'Community', c: '#1F6F6A', soft: '#DFF0EC', h: 'Community groups bring the problem', bring: 'A real need and one person to meet the team each week.', get: 'A skilled team for a semester and the finished work. Always free.', without: 'The work has no purpose.', join: 'community', cta: 'Join as a community group' },
    company:   { n: 'Company', c: '#B94A2A', soft: '#F7E3DA', h: 'Companies fund and mentor', bring: 'The project budget and two mentors for about 2 hours a week.', get: 'A team they have watched work, a hiring pipeline and an impact report.', without: 'There is no budget and no path to a job.', join: 'company', cta: 'Join as a company' },
    campus:    { n: 'Campus', c: '#1D2433', soft: '#DCE9F4', h: 'Universities bring the talent', bring: 'Students, plus credit, faculty time, space or materials.', get: 'Placement data, employer ties and community hours they can report.', without: 'There is no one trained to do the work.', join: 'university', cta: 'Join as a university' },
    student:   { n: 'Students', c: '#F4B740', soft: '#FDF1D6', h: 'Students build the work', bring: 'Skills, energy and about 5 to 10 hours a week for one semester.', get: 'A stipend or credit, a finished project, a reference and employer contacts.', without: 'Nothing gets built.', join: 'student', cta: 'Join as a student' }
  };
  var ORDER = ['community', 'company', 'campus', 'student'];
  var card = $('#card'), selected = null, lastFocus = null;
  function openCard(k, fromKeys) {
    selected = k;
    $$('.picker button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
    $$('.pz').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-k') === k); p.setAttribute('aria-pressed', p.getAttribute('data-k') === k ? 'true' : 'false'); });
    $('#model').classList.toggle('has', !!k);
    if (!k) { card.hidden = true; if (lastFocus) lastFocus.focus(); return; }
    var p = PZ[k], i = ORDER.indexOf(k);
    $('#card-tag').innerHTML = '<i style="background:' + p.c + '"></i>' + p.n + ' · piece ' + (i + 1) + ' of 4';
    $('#card-tag').style.background = p.soft;
    $('#card-h').textContent = p.h;
    $('#card-bring').textContent = p.bring; $('#card-get').textContent = p.get; $('#card-without').textContent = p.without;
    var cta = $('#card-cta'); cta.textContent = p.cta; cta.setAttribute('href', 'app/join?type=' + p.join); cta.style.background = p.c; cta.style.color = k === 'student' ? '#1D2433' : '#fff';
    card.hidden = false;
    card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
    if (fromKeys) { lastFocus = document.activeElement; $('#card-x').focus(); }
  }
  $$('.picker button').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-k'); openCard(selected === k ? null : k, true); }); });
  $('#card-x').addEventListener('click', function () { openCard(null); });
  $$('.card .ib').forEach(function (b) { b.addEventListener('click', function () { var i = ORDER.indexOf(selected); openCard(ORDER[(i + (+b.getAttribute('data-step')) + 4) % 4]); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && selected) openCard(null); });

  /* ---------- Hero K: pieces ---------- */
  var model = $('#model');
  $$('.pz').forEach(function (p) {
    p.addEventListener('click', function () { var k = p.getAttribute('data-k'); openCard(selected === k ? null : k); });
    p.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); var k = p.getAttribute('data-k'); openCard(selected === k ? null : k, true); } });
  });
})();

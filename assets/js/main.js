/* ---------- theme toggle ---------- */
(function () {
  var btn = document.getElementById('theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
    localStorage.setItem('theme', t);
  });
})();

/* ---------- writing filters ---------- */
(function () {
  var bar = document.querySelector('.filters');
  if (!bar) return;
  var items = document.querySelectorAll('#post-list .post-item');
  var empty = document.getElementById('empty-msg');
  function apply(f) {
    var shown = 0;
    items.forEach(function (li) {
      var ok = f === 'all' || li.dataset.category === f;
      li.hidden = !ok; if (ok) shown++;
    });
    bar.querySelectorAll('button').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === f); });
    if (empty) empty.hidden = shown > 0;
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    apply(b.dataset.filter);
    history.replaceState(null, '', b.dataset.filter === 'all' ? location.pathname : '#' + b.dataset.filter);
  });
  var h = location.hash.slice(1);
  if (h && bar.querySelector('[data-filter="' + h + '"]')) apply(h);
})();

/* ---------- SQL console ---------- */
var SiteSQL = (function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cell(v, key) {
    if (Array.isArray(v)) return esc(v.join(', '));
    if ((key === 'url' || key === 'repo') && v) return '<a href="' + esc(v) + '">' + esc(v.length > 40 ? v.slice(0, 37) + '…' : v) + '</a>';
    return esc(v);
  }
  function table(rows, cols) {
    if (!rows.length) return '<span class="dim">(0 rows)</span>';
    cols = cols || Object.keys(rows[0]);
    var h = '<table><tr>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>';
    rows.forEach(function (r) { h += '<tr>' + cols.map(function (c) { return '<td>' + cell(r[c], c) + '</td>'; }).join('') + '</tr>'; });
    return h + '</table><span class="dim">(' + rows.length + ' row' + (rows.length > 1 ? 's' : '') + ')</span>';
  }
  function matches(val, op, want) {
    var list = Array.isArray(val) ? val : [val];
    return list.some(function (v) {
      v = String(v == null ? '' : v).toLowerCase();
      if (op === '=') return v === want;
      if (op === '!=' || op === '<>') return v !== want;
      var re = new RegExp('^' + want.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*').replace(/_/g, '.') + '$');
      return re.test(v);
    });
  }
  function run(raw, db) {
    var q = raw.trim().replace(/;+\s*$/, '');
    var u = q.toUpperCase().replace(/\s+/g, ' ');
    if (!q) return '';
    if (u === 'HELP' || u === '\\?') return [
      'Try:',
      '  SHOW TABLES;',
      '  DESCRIBE ' + db.owner.handle + ';',
      '  SELECT * FROM posts;',
      '  SELECT title, url FROM posts WHERE category = \'books\';',
      '  SELECT * FROM projects WHERE stack LIKE \'%snowflake%\';',
      '  SELECT * FROM posts ORDER BY date ASC LIMIT 3;',
      '  SELECT COUNT(*) FROM posts;',
      '  CONTACT;    CLEAR;'
    ].join('\n');
    if (u === 'SHOW TABLES') return table([{ table_name: 'posts', rows: db.posts.length }, { table_name: 'projects', rows: db.projects.length }, { table_name: db.owner.handle, rows: 1 }]);
    if (u === 'WHOAMI' || u === 'SELECT CURRENT_USER()') return 'visitor  (hello 👋 thanks for stopping by)';
    if (u === 'CONTACT') return table([{ channel: 'email', url: 'mailto:' + db.owner.email }, { channel: 'linkedin', url: db.owner.linkedin }, { channel: 'github', url: db.owner.github }]);
    var d = u.match(/^(DESCRIBE|DESC|SELECT \* FROM) (\w+)$/);
    if (d && d[2].toLowerCase() === db.owner.handle.toLowerCase()) {
      var o = db.owner;
      return table([
        { column: 'name', value: o.name }, { column: 'headline', value: o.headline },
        { column: 'location', value: o.location }, { column: 'skills', value: o.skills },
        { column: 'status', value: 'open to interesting data problems' }
      ]);
    }
    if (/^(DROP|DELETE|TRUNCATE|UPDATE|INSERT|ALTER)\b/.test(u)) return '<span class="err">ERROR: permission denied. This database is read-only. Nice try though 😄</span>';
    var m = q.match(/^select\s+(.+?)\s+from\s+(\w+)(?:\s+where\s+(\w+)\s*(=|!=|<>|like)\s*'([^']*)')?(?:\s+order\s+by\s+(\w+)(?:\s+(asc|desc))?)?(?:\s+limit\s+(\d+))?$/i);
    if (!m) return '<span class="err">ERROR: syntax error or unsupported query. Type HELP; for examples.</span>';
    var tbl = m[2].toLowerCase(), rows = db[tbl];
    if (tbl !== 'posts' && tbl !== 'projects') return '<span class="err">ERROR: table "' + esc(m[2]) + '" does not exist. Try SHOW TABLES;</span>';
    rows = rows.slice();
    if (m[3]) {
      var col = m[3].toLowerCase(), op = m[4].toLowerCase() === 'like' ? 'like' : m[4], want = m[5].toLowerCase();
      if (rows.length && !(col in rows[0])) return '<span class="err">ERROR: column "' + esc(col) + '" does not exist</span>';
      rows = rows.filter(function (r) { return matches(r[col], op, want); });
    }
    if (m[6]) {
      var oc = m[6].toLowerCase(), dir = (m[7] || 'asc').toLowerCase() === 'desc' ? -1 : 1;
      rows.sort(function (a, b) { return String(a[oc]).localeCompare(String(b[oc])) * dir; });
    }
    if (m[8]) rows = rows.slice(0, parseInt(m[8], 10));
    var sel = m[1].trim();
    if (/^count\(\*\)$/i.test(sel)) return table([{ 'count(*)': rows.length }]);
    var cols = null;
    if (sel !== '*') {
      cols = sel.split(',').map(function (c) { return c.trim().toLowerCase(); });
      var all = db[tbl].length ? Object.keys(db[tbl][0]) : cols;
      var bad = cols.filter(function (c) { return all.indexOf(c) < 0; });
      if (bad.length) return '<span class="err">ERROR: column "' + esc(bad[0]) + '" does not exist</span>';
    } else if (tbl === 'posts') cols = ['date', 'title', 'category', 'url'];
    else cols = ['title', 'status', 'stack', 'url'];
    return table(rows, cols);
  }
  return { run: run };
})();

(function () {
  var form = document.getElementById('console-form');
  if (!form) return;
  var out = document.getElementById('console-out'), input = document.getElementById('console-in');
  var db = null, hist = [], hi = 0;
  var base = document.querySelector('link[rel=stylesheet]').getAttribute('href').replace(/assets\/css\/style\.css$/, '');
  fetch(base + 'assets/data/site.json').then(function (r) { return r.json(); }).then(function (j) {
    db = j;
    print('<span class="dim">connected to ' + db.owner.handle + '.db · ' + db.posts.length + ' posts · ' + db.projects.length + ' projects\nType HELP; or click a query below.</span>');
  }).catch(function () { print('<span class="err">Could not load site data.</span>'); });
  function print(h) { out.insertAdjacentHTML('beforeend', '<div>' + h + '</div>'); out.scrollTop = out.scrollHeight; }
  function exec(q) {
    if (!db) return;
    if (/^\s*clear\s*;?\s*$/i.test(q)) { out.innerHTML = ''; return; }
    print('<span class="q">sql&gt; ' + q.replace(/</g, '&lt;') + '</span>');
    print(SiteSQL.run(q, db));
    hist.push(q); hi = hist.length;
  }
  form.addEventListener('submit', function (e) { e.preventDefault(); exec(input.value); input.value = ''; });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowUp' && hi > 0) { input.value = hist[--hi]; e.preventDefault(); }
    if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ''; e.preventDefault(); }
  });
  document.querySelectorAll('.console-hints button').forEach(function (b) {
    b.addEventListener('click', function () { exec(b.dataset.q); input.focus(); });
  });
})();
if (typeof module !== 'undefined') module.exports = SiteSQL;

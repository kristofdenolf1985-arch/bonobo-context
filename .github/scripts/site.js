'use strict';
// Builds the guild site for GitHub Pages: a generated index.html plus pages/, brand/ and reports/.
// Usage: node .github/scripts/site.js [repo root] [out dir]. Runs on every push to main.
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..', '..'));
const out = path.resolve(process.argv[3] || path.join(root, '_site'));
const repo = process.env.GITHUB_REPOSITORY || 'kristofdenolf1985-arch/bonobo-context';
const blob = (file) => `https://github.com/${repo}/blob/main/${file}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

function frontMatter(file) {
  const m = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---\n/);
  const fields = {};
  for (const line of m ? m[1].split('\n') : []) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].replace(/\s+#.*$/, '').replace(/^#.*$/, '').trim();
  }
  return fields;
}
const list = (dir, test) => (fs.existsSync(path.join(root, dir)) ? fs.readdirSync(path.join(root, dir)).filter(test).sort() : []);
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const title = (html, fallback) => (html.match(/<title>([^<]*)<\/title>/) || [])[1] || fallback;

const item = (href, name, note, pill) => `<li><a href="${esc(href)}"><span class="name">${esc(name)}</span>${note ? `<span class="note">${esc(note)}</span>` : ''}</a>${pill || ''}</li>`;
const pill = (kind, text) => `<span class="pill ${kind}">${text}</span>`;
const STATUS = { open: pill('open', 'Open'), decided: pill('set', 'Set'), superseded: pill('old', 'Replaced') };

const decisions = list('decisions', (n) => n.endsWith('.md')).map((n) => ({ file: `decisions/${n}`, ...frontMatter(path.join(root, 'decisions', n)) }))
  .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.title || '').localeCompare(b.title || ''));
const raids = list('raids', (n) => n.endsWith('.md')).reverse().map((n) => ({ file: `raids/${n}`, ...frontMatter(path.join(root, 'raids', n)) }));
// A night's page comes with a summary.json (raid, date, killed, bosses, pulls, wipes, deaths) from the raid report tool.
const readSummary = (n) => { try { return JSON.parse(fs.readFileSync(path.join(root, 'reports', n, 'summary.json'), 'utf8')); } catch { return {}; } };
// reports/raiders/ is the raiders compared across the nights: a link of its own, no row among the nights.
const hasRaiders = fs.existsSync(path.join(root, 'reports', 'raiders', 'index.html'));
const reports = list('reports', (n) => n !== 'raiders' && fs.existsSync(path.join(root, 'reports', n, 'index.html'))).reverse()
  .map((n) => ({ href: `reports/${n}/`, name: title(fs.readFileSync(path.join(root, 'reports', n, 'index.html'), 'utf8'), n), date: n.slice(0, 10), ...readSummary(n) }));
const night = (r) => {
  const stat = (v, l) => (v == null ? '' : `<span class="stat"><b>${esc(v)}</b><small>${l}</small></span>`);
  const progress = r.killed == null ? '' : `<span class="warbanner">${esc(r.bosses ? `${r.killed} / ${r.bosses}` : `${r.killed} killed`)}</span>`;
  return `<li class="night"><a href="${esc(r.href)}"><span class="name">${esc(r.raid || r.name)}</span><span class="note">${esc(day(r.date))}</span></a>${progress}${stat(r.pulls, 'boss pulls')}${stat(r.wipes, 'wipes')}${stat(r.deaths, 'deaths')}</li>`;
};
const pages = list('pages', (n) => n.endsWith('.html')).map((n) => ({ href: `pages/${n}`, name: title(fs.readFileSync(path.join(root, 'pages', n), 'utf8'), n) }));
// pages/class-leads/ holds what the class leads publish for their classes: a section of its own.
const classLeads = list('pages/class-leads', (n) => n.endsWith('.html')).map((n) => ({ href: `pages/class-leads/${n}`, name: title(fs.readFileSync(path.join(root, 'pages', 'class-leads', n), 'utf8'), n) }));

const sections = [
  { id: 'reports', eyebrow: 'After each raid night', title: 'Raid reports', intro: 'One page per raid night with the facts from the log, and the written summaries.',
    items: [...(hasRaiders ? [item('reports/raiders/', 'Raiders compared', 'Attendance, preparation and performance per character across the raid nights')] : []), ...reports.map(night), ...raids.map((r) => item(blob(r.file), `${r.raid}: written summary`, `${day(r.date)} · ${r.kills} kills, ${r.wipes} wipes`))],
    empty: 'No raid night has been written up yet.' },
  { id: 'pages', eyebrow: 'For members and applicants', title: 'Pages', intro: '', items: pages.map((p) => item(p.href, p.name.replace(/^Bonobo\s+/, ''))), empty: '' },
  ...(classLeads.length ? [{ id: 'class-leads', eyebrow: 'From the class leads', title: 'Class leads', intro: 'Rotation, mana and gear notes per class.', items: classLeads.map((p) => item(p.href, p.name)), empty: '' }] : []),
  { id: 'handbook', eyebrow: 'How the guild works', title: 'Handbook', intro: '', items: [
    item(blob('guild.md'), 'The guild', 'Who we are, who decides what, timeline and history'),
    item(blob('expectations.md'), 'Expectations', 'What we ask of members and raiders, and the ranks'),
    item(blob('glossary.md'), 'Glossary', 'Guild terms'),
    item(blob('welcome.md'), 'Welcome message', 'What we send new members: first steps, raid basics, who to ask'),
    item(blob('publishing.md'), 'Publishing rules', 'What may appear here and in anything made from it'),
    item(blob('brand/theme.md'), 'Theme', 'The look for anything made for the guild'),
    item(blob('README.md'), 'Propose a change', 'How to add a decision, a raid report or a fix'),
  ] },
  { id: 'decisions', eyebrow: 'Open and settled', title: 'Decisions', intro: `${decisions.filter((d) => d.status === 'open').length} open, ${decisions.filter((d) => d.status === 'decided').length} set. Newest first.`,
    items: decisions.map((d) => item(blob(d.file), d.title, day(d.date), STATUS[d.status] || '')), empty: '' },
];

const html = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bonobo</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rubik+Dirt&family=Oswald:wght@500;600;700&family=Alegreya:ital,wght@0,400;0,600;1,400&display=swap">
<style>
:root { --night: #151012; --iron: #1f191a; --rivet: #3a2e2c; --bone: #eee4d2; --ash: #b0a28f; --blood: #b8232b; --blood-deep: #7d1419; --ochre: #e0823a; --dusk: #9c7be0; --nameplate: #f4d21f; --orc: #8cbf4f;
  --f-logo: "Rubik Dirt", Impact, "Arial Black", sans-serif; --f-head: "Oswald", "Arial Narrow", Impact, sans-serif; --f-body: "Alegreya", Georgia, "Times New Roman", serif; color-scheme: dark; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--night); color: var(--bone); font-family: var(--f-body); font-size: 18px; line-height: 1.6; padding-bottom: 72px; }
.gutter { padding-inline: max(16px, env(safe-area-inset-left, 0px)) max(16px, env(safe-area-inset-right, 0px)); }
.wrap { max-width: 1000px; margin: 0 auto; display: flex; flex-direction: column; gap: 48px; }
.hero { position: relative; max-width: 1180px; margin: 0 auto; }
.hero img { display: block; width: 100%; aspect-ratio: 16 / 9; object-fit: cover; object-position: center 35%; }
.hero::after { content: ""; position: absolute; inset: 40% 0 0 0; background: linear-gradient(to bottom, transparent, var(--night)); }
.hero::before { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 120px 30px var(--night); z-index: 1; }
.intro { position: relative; z-index: 2; margin-top: -24px; display: flex; flex-direction: column; gap: 14px; }
.plate { font-family: var(--f-head); font-weight: 600; font-size: 1.15rem; color: var(--nameplate); text-shadow: 0 1px 0 #000, 0 0 12px rgba(0,0,0,.8); }
.plate span { color: var(--dusk); }
h1, h2, p, ul { margin: 0; }
h1 { font-family: var(--f-logo); font-weight: 400; font-size: clamp(2.8rem, 10vw, 5rem); line-height: 1.05; transform: skewX(-7deg); transform-origin: left; text-shadow: 3px 3px 0 var(--blood-deep), 0 0 24px rgba(0,0,0,.6); }
.lede { font-size: 1.22rem; max-width: 58ch; }
h2 { font-family: var(--f-head); font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; font-size: 1.9rem; line-height: 1.05; display: flex; align-items: center; gap: 14px; }
h2::after { content: ""; flex: 1; height: 2px; background: linear-gradient(to right, var(--blood), transparent); }
section { display: flex; flex-direction: column; gap: 16px; scroll-margin-top: 16px; }
.eyebrow { font-family: var(--f-head); font-weight: 600; text-transform: uppercase; letter-spacing: 0.16em; font-size: 0.82rem; color: var(--ochre); }
.muted { color: var(--ash); font-size: 0.98rem; }
nav { display: flex; flex-wrap: wrap; gap: 8px 20px; font-family: var(--f-head); text-transform: uppercase; letter-spacing: 0.1em; font-size: 0.95rem; }
nav a { padding: 10px 0; }
.find { display: flex; flex-direction: column; gap: 6px; }
.find label { font-family: var(--f-head); text-transform: uppercase; letter-spacing: 0.12em; font-size: 0.82rem; color: var(--ash); }
.find input { font: inherit; color: var(--bone); background: var(--iron); border: 1px solid var(--rivet); border-top: 3px solid var(--ochre); padding: 12px 14px; width: 100%; max-width: 520px; }
.find input:focus-visible, a:focus-visible { outline: 2px solid var(--nameplate); outline-offset: 2px; }
ul.links { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 10px; }
ul.links li { background: var(--iron); border: 1px solid var(--rivet); border-left: 3px solid var(--ochre); display: flex; align-items: center; gap: 12px; padding-right: 14px; min-width: 0; }
ul.links a { flex: 1; min-width: 0; min-height: 44px; padding: 12px 16px; display: flex; flex-direction: column; text-decoration: none; }
ul.links a:hover .name { text-decoration: underline; }
.name { font-family: var(--f-head); font-weight: 600; font-size: 1.08rem; letter-spacing: 0.02em; }
.note { color: var(--ash); font-size: 0.92rem; line-height: 1.35; }
.pill { font-family: var(--f-head); font-weight: 600; text-transform: uppercase; font-size: 0.74rem; letter-spacing: 0.08em; padding: 2px 9px; white-space: nowrap; border: 1px solid currentColor; }
.pill.set { color: var(--orc); } .pill.open { color: var(--dusk); } .pill.old { color: var(--ash); }
ul.links li.night { grid-column: 1 / -1; flex-wrap: wrap; gap: 6px 22px; padding-right: 18px; }
li.night .name { font-size: 1.35rem; text-transform: uppercase; letter-spacing: 0.04em; }
.warbanner { font-family: var(--f-head); font-weight: 600; letter-spacing: 0.1em; color: var(--bone); background: var(--blood); padding: 6px 14px 16px; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%); align-self: flex-start; }
.stat { display: flex; flex-direction: column; align-items: flex-end; min-width: 76px; line-height: 1.25; padding-block: 8px; }
.stat b { font-family: var(--f-head); font-weight: 600; font-size: 1.25rem; }
.stat small { color: var(--ash); font-size: 0.82rem; }
footer { display: flex; align-items: center; gap: 14px; font-size: 0.95rem; color: var(--ash); border-top: 1px solid var(--rivet); padding-top: 20px; }
footer img { width: 44px; height: 44px; border-radius: 50%; border: 2px solid var(--ochre); flex: none; }
a { color: var(--nameplate); }
[hidden] { display: none !important; }
</style>
<header>
  <div class="hero"><img src="brand/img/bonobo-banner.jpg" alt="The Bonobo chimp in a helmet and a Horde tabard, sitting on red rock in front of Orgrimmar at dusk, with the BONOBO logo"></div>
  <div class="gutter"><div class="wrap"><div class="intro">
    <div class="plate">&lt;Bonobo&gt; <span>· Horde · EU PvP · WoW Forever</span></div>
    <h1>Guild hall</h1>
    <p class="lede">Raid reports, the handbook and every decision of the guild, in one place.</p>
    <nav aria-label="Sections">${sections.map((s) => `<a href="#${s.id}">${s.title}</a>`).join('')}</nav>
  </div></div></div>
</header>
<div class="gutter" style="padding-top: 40px"><div class="wrap">
  <div class="find"><label for="find">Find a page, a decision or a raid</label><input id="find" type="search" placeholder="loot, raid days, Hyjal ..." autocomplete="off"><p class="muted" id="none" hidden>Nothing matches. Try one word.</p></div>
${sections.map((s) => `  <section id="${s.id}">
    <div class="eyebrow">${esc(s.eyebrow)}</div>
    <h2>${esc(s.title)}</h2>
    ${s.intro ? `<p class="muted">${esc(s.intro)}</p>` : ''}
    ${s.items.length ? `<ul class="links">\n      ${s.items.join('\n      ')}\n    </ul>` : `<p class="muted">${esc(s.empty)}</p>`}
  </section>`).join('\n')}
  <footer><img src="brand/img/bonobo-icon.jpg" alt="Bonobo guild icon">Something missing or wrong? Ask an officer on Discord, or propose a change.</footer>
</div></div>
<script>
const box = document.getElementById('find');
box.addEventListener('input', () => {
  const words = box.value.toLowerCase().split(/\\s+/).filter(Boolean);
  let shown = 0;
  for (const s of document.querySelectorAll('section')) {
    let any = 0;
    for (const li of s.querySelectorAll('li')) { const hit = words.every((w) => li.textContent.toLowerCase().includes(w)); li.hidden = !hit; any += hit; }
    s.hidden = words.length > 0 && !any; shown += any;
  }
  document.getElementById('none').hidden = !words.length || shown > 0;
});
</script>
</html>
`;

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const dir of ['pages', 'brand', 'reports']) if (fs.existsSync(path.join(root, dir))) fs.cpSync(path.join(root, dir), path.join(out, dir), { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log(`site written to ${path.relative(root, out) || out}: index.html, ${decisions.length} decisions, ${reports.length} report pages, ${pages.length} pages, ${classLeads.length} class lead pages`);

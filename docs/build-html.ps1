# Builds docs/index.html — a single self-contained HTML view of the layered docs.
# Re-run after editing any .md file under docs/.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

# Section order shown in the sidebar.
$sections = @(
    @{ id = 'README';                            title = 'Surface — README';              path = 'README.md';                            group = 'Start here' },
    @{ id = 'architecture';                      title = 'Architecture';                  path = 'architecture.md';                      group = 'Start here' },

    @{ id = 'components-frontend-app';           title = 'Frontend app shell';            path = 'components/frontend-app.md';           group = 'Components' },
    @{ id = 'components-auth';                   title = 'Auth';                          path = 'components/auth.md';                   group = 'Components' },
    @{ id = 'components-dashboard';              title = 'Dashboard';                     path = 'components/dashboard.md';              group = 'Components' },
    @{ id = 'components-applications';           title = 'Applications';                  path = 'components/applications.md';           group = 'Components' },
    @{ id = 'components-documents';              title = 'Documents list';                path = 'components/documents.md';              group = 'Components' },
    @{ id = 'components-document-review';        title = 'Document Review';               path = 'components/document-review.md';        group = 'Components' },
    @{ id = 'components-transactions';           title = 'Transactions';                  path = 'components/transactions.md';           group = 'Components' },
    @{ id = 'components-audit-sampling';         title = 'Audit Sampling';                path = 'components/audit-sampling.md';         group = 'Components' },
    @{ id = 'components-providers';              title = 'Providers';                     path = 'components/providers.md';              group = 'Components' },
    @{ id = 'components-reports';                title = 'Reports';                       path = 'components/reports.md';                group = 'Components' },
    @{ id = 'components-ancillary-pages';        title = 'Ancillary pages';               path = 'components/ancillary-pages.md';        group = 'Components' },
    @{ id = 'components-services';               title = 'Services layer';                path = 'components/services.md';               group = 'Components' },
    @{ id = 'components-edge-functions';         title = 'Edge functions';                path = 'components/edge-functions.md';         group = 'Components' },
    @{ id = 'components-database';               title = 'Database';                      path = 'components/database.md';               group = 'Components' },

    @{ id = 'reference-configuration';           title = 'Configuration';                 path = 'reference/configuration.md';           group = 'Reference' },
    @{ id = 'reference-environment';             title = 'Environment & secrets';         path = 'reference/environment.md';             group = 'Reference' },
    @{ id = 'reference-database-schema';         title = 'Database schema';               path = 'reference/database-schema.md';         group = 'Reference' },
    @{ id = 'reference-tuning';                  title = 'Tuning knobs';                  path = 'reference/tuning.md';                  group = 'Reference' },

    @{ id = 'decisions-0001';                    title = 'ADR-0001 — Supabase backend';   path = 'decisions/0001-supabase-as-backend.md';  group = 'Decisions (ADRs)' },
    @{ id = 'decisions-0002';                    title = 'ADR-0002 — AI Gateway';         path = 'decisions/0002-lovable-ai-gateway.md';   group = 'Decisions (ADRs)' },
    @{ id = 'decisions-0003';                    title = 'ADR-0003 — Human in the loop'; path = 'decisions/0003-human-in-the-loop.md';     group = 'Decisions (ADRs)' },
    @{ id = 'decisions-0004';                    title = 'ADR-0004 — Permissive RLS';     path = 'decisions/0004-permissive-rls-demo.md'; group = 'Decisions (ADRs)' }
)

# Map relative .md paths to section IDs so internal links rewrite cleanly.
$mdToId = @{}
foreach ($s in $sections) { $mdToId[$s.path.Replace('\','/')] = $s.id }

# Build embedded <script type="text/markdown"> blocks.
$markdownBlocks = New-Object System.Text.StringBuilder
foreach ($s in $sections) {
    $full = Join-Path $root $s.path
    if (-not (Test-Path $full)) { throw "missing: $full" }
    $md = Get-Content -Raw -Path $full
    # rewrite inter-doc links: "filename.md" or "../components/foo.md" → "#section-id"
    $md = [regex]::Replace($md, '\]\(([^)]+\.md)(#[^)]*)?\)', {
        param($m)
        $href = $m.Groups[1].Value
        $anchor = $m.Groups[2].Value
        # normalize the link relative to current file's dir
        $currentDir = Split-Path $s.path -Parent
        if ([string]::IsNullOrEmpty($currentDir)) { $currentDir = '' }
        $combined = if ($href.StartsWith('../') -or $href.StartsWith('./') -or ($currentDir -ne '')) {
            [System.IO.Path]::GetFullPath((Join-Path (Join-Path $root $currentDir) $href))
        } else {
            [System.IO.Path]::GetFullPath((Join-Path $root $href))
        }
        $rel = $combined.Substring($root.Length + 1).Replace('\','/')
        if ($mdToId.ContainsKey($rel)) {
            return "](#$($mdToId[$rel]))"
        }
        # unknown link — leave as-is (will 404 in HTML, which is honest)
        return $m.Value
    })
    # source-code links like "../../src/..." → rewrite to repo-root anchor with raw path shown
    $md = [regex]::Replace($md, '\]\(\.\./\.\./([^)]+)\)', '](source:$1)')
    $md = [regex]::Replace($md, '\]\(\.\./([^)]+)\)', '](source:$1)')

    [void]$markdownBlocks.AppendLine("<script type=`"text/markdown`" id=`"src-$($s.id)`">")
    [void]$markdownBlocks.AppendLine($md)
    [void]$markdownBlocks.AppendLine("</script>")
}

# Sidebar grouped by group.
$navHtml = New-Object System.Text.StringBuilder
$groups = $sections | Group-Object -Property { $_.group }
foreach ($g in $groups) {
    [void]$navHtml.AppendLine("<div class=`"nav-group`">")
    [void]$navHtml.AppendLine("<div class=`"nav-group-label`">$($g.Name)</div>")
    foreach ($s in $g.Group) {
        [void]$navHtml.AppendLine("<a class=`"nav-link`" data-target=`"$($s.id)`" href=`"#$($s.id)`">$($s.title)</a>")
    }
    [void]$navHtml.AppendLine("</div>")
}

$html = @"
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Guardian Ledger — Documentation</title>
<script src="https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.0/dist/mermaid.min.js"></script>
<style>
:root {
  --bg: #0f1115;
  --bg-alt: #161922;
  --panel: #1b1f2a;
  --fg: #e6e9ef;
  --fg-mute: #9aa3b2;
  --border: #2a2f3a;
  --accent: #7aa2ff;
  --accent-soft: rgba(122,162,255,0.15);
  --code-bg: #0c0e13;
  --warn: #f6b352;
}
@media (prefers-color-scheme: light) {
  :root {
    --bg: #ffffff;
    --bg-alt: #f6f7f9;
    --panel: #ffffff;
    --fg: #1c1f26;
    --fg-mute: #5a6270;
    --border: #e3e6ec;
    --accent: #2a5fdc;
    --accent-soft: rgba(42,95,220,0.10);
    --code-bg: #f3f5f9;
    --warn: #b86b1a;
  }
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--bg); color: var(--fg);
  font-family: 'Inter','Source Sans 3','Segoe UI',system-ui,sans-serif;
  font-size: 15px; line-height: 1.6; }
body { display: flex; height: 100vh; overflow: hidden; }
aside.sidebar {
  width: 280px; flex-shrink: 0; background: var(--bg-alt); border-right: 1px solid var(--border);
  overflow-y: auto; padding: 18px 14px;
}
aside.sidebar h1 { font-size: 14px; margin: 4px 6px 16px; letter-spacing: .04em; text-transform: uppercase; color: var(--fg-mute); }
.nav-group { margin-bottom: 18px; }
.nav-group-label { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; color: var(--fg-mute); padding: 4px 8px; margin-bottom: 4px; }
.nav-link { display: block; padding: 6px 10px; border-radius: 6px; color: var(--fg); text-decoration: none; font-size: 14px; }
.nav-link:hover { background: var(--accent-soft); }
.nav-link.active { background: var(--accent-soft); color: var(--accent); font-weight: 600; }
main { flex: 1; overflow-y: auto; padding: 36px 56px 96px; max-width: none; }
main .content { max-width: 880px; margin: 0 auto; }
h1,h2,h3,h4 { line-height: 1.25; }
h1 { font-size: 28px; border-bottom: 1px solid var(--border); padding-bottom: 8px; }
h2 { font-size: 22px; margin-top: 36px; }
h3 { font-size: 17px; margin-top: 28px; color: var(--fg); }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; }
a.source-link { color: var(--warn); }
a.source-link::after { content: ' ↗'; font-size: 11px; opacity: .7; }
blockquote { border-left: 3px solid var(--accent); padding: 4px 14px; color: var(--fg-mute); margin: 16px 0; background: var(--accent-soft); border-radius: 0 6px 6px 0; }
code { background: var(--code-bg); padding: 1px 6px; border-radius: 4px; font-family: 'JetBrains Mono','Fira Code',Consolas,monospace; font-size: 0.88em; }
pre { background: var(--code-bg); padding: 14px 16px; border-radius: 8px; overflow-x: auto; border: 1px solid var(--border); }
pre code { background: transparent; padding: 0; }
table { border-collapse: collapse; width: 100%; margin: 16px 0; font-size: 14px; }
th, td { border: 1px solid var(--border); padding: 8px 10px; vertical-align: top; text-align: left; }
th { background: var(--bg-alt); }
hr { border: 0; border-top: 1px solid var(--border); margin: 32px 0; }
ul, ol { padding-left: 22px; }
.mermaid { background: var(--panel); border: 1px solid var(--border); border-radius: 8px; padding: 12px; margin: 16px 0; }
.crumb { font-size: 12px; color: var(--fg-mute); text-transform: uppercase; letter-spacing: .06em; margin-bottom: 8px; }
.toc-mobile { display: none; }
@media (max-width: 800px) {
  body { flex-direction: column; }
  aside.sidebar { width: 100%; height: 200px; }
  main { padding: 20px; }
}
</style>
</head>
<body>
<aside class="sidebar">
  <h1>Guardian Ledger</h1>
  $($navHtml.ToString())
</aside>
<main>
  <div class="content">
    <div class="crumb" id="crumb">Loading…</div>
    <div id="article"></div>
  </div>
</main>

$($markdownBlocks.ToString())

<script>
mermaid.initialize({ startOnLoad: false, theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'default' });

const sections = $((ConvertTo-Json @($sections | ForEach-Object { @{ id=$_.id; title=$_.title; group=$_.group } }) -Compress));

function renderSection(id) {
  const s = sections.find(x => x.id === id) || sections[0];
  const md = document.getElementById('src-' + s.id).textContent;

  // Custom renderer: open external/source links in new tab + style source links.
  const renderer = new marked.Renderer();
  const baseLink = renderer.link.bind(renderer);
  renderer.link = (href, title, text) => {
    if (typeof href === 'object') { return baseLink(href, title, text); }
    if (href && href.startsWith('source:')) {
      const path = href.slice('source:'.length);
      return '<a class="source-link" href="#' + s.id + '" data-source="' + path + '" title="' + path + '">' + text + '</a>';
    }
    return baseLink(href, title, text);
  };

  let html = marked.parse(md, { renderer, gfm: true, breaks: false });
  // promote ```mermaid blocks to <div class="mermaid">
  html = html.replace(/<pre><code class="language-mermaid">([\s\S]*?)<\/code><\/pre>/g, (m, body) => {
    const decoded = body.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
    return '<div class="mermaid">' + decoded + '</div>';
  });

  document.getElementById('article').innerHTML = html;
  document.getElementById('crumb').textContent = s.group + ' — ' + s.title;

  document.querySelectorAll('.nav-link').forEach(a => a.classList.toggle('active', a.dataset.target === s.id));

  // (re)render mermaid in the new DOM
  mermaid.run({ nodes: document.querySelectorAll('.mermaid') });

  // scroll back to top of article
  document.querySelector('main').scrollTop = 0;
}

function routeFromHash() {
  const id = (location.hash || '#').slice(1) || sections[0].id;
  // hash may include sub-anchor (#section-id-then-heading-slug) — only first dash-segment is our id
  const found = sections.find(s => id === s.id) || sections.find(s => id.startsWith(s.id + '-'));
  if (found) {
    renderSection(found.id);
    // scroll to sub-anchor if any
    const sub = id.slice(found.id.length + 1);
    if (sub) {
      setTimeout(() => {
        const el = [...document.querySelectorAll('h1,h2,h3,h4')].find(h => slugify(h.textContent) === sub);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    }
  } else {
    renderSection(sections[0].id);
  }
}

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9 -]/g,'').trim().replace(/\s+/g,'-');
}

window.addEventListener('hashchange', routeFromHash);
routeFromHash();
</script>
</body>
</html>
"@

$outFile = Join-Path $root 'index.html'
Set-Content -Path $outFile -Value $html -Encoding UTF8
Write-Output "Wrote $outFile ($([math]::Round((Get-Item $outFile).Length / 1KB,1)) KB)"

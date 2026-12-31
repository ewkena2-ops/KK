# kleverkuche.com publisher (Cloudflare Pages, served from Addis).
#   python tools/publish.py stamp                 version every css / js / tile link (?v=<hash>), nothing sent
#   python tools/publish.py deploy [--branch B]   stamp, copy ONLY the site's files to a temp folder, deploy with wrangler
#   python tools/publish.py show                  the project, its domains and their state
#   python tools/publish.py domain <host>         add a custom domain to the project
# Credentials: wrangler's own saved login on this PC (run `node <wrangler.js> whoami` once to refresh it).
# Nothing secret is kept in this file: the repo is public.
import hashlib, json, os, re, shutil, subprocess, sys, tempfile, glob, urllib.request, urllib.error

HERE_T = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE_T)
PROJ = 'kleverkuche-site'
FILES = ['index.html', 'plan', 'work', 'render', 'rooms', 'am', 'kitchens', 'wardrobes', 'closets', 'tv-units', 'colours', 'questions', 'llms.txt', '42021b5e888a1694ff22c1c41a6d3057.txt', 'css', 'js', 'img', 'media', '_headers', 'favicon.ico', 'favicon-48x48.png', 'favicon-192x192.png',
         'favicon-512x512.png', 'apple-touch-icon.png', 'site.webmanifest', 'robots.txt', 'sitemap.xml', 'google2837aec078c12402.html']


def h(path):
    return hashlib.sha1(open(os.path.join(SITE, path), 'rb').read()).hexdigest()[:10]


def pages():   # every page of the site, both languages (tools/build_site.py writes the product pages and /am/)
    out = []
    for d, dirs, fs in os.walk(SITE):
        dirs[:] = [x for x in dirs if x not in ('.git', 'tools', 'node_modules', 'assets', 'admin', '_data', 'scripts', 'render')]
        if 'index.html' in fs:
            out.append(os.path.relpath(os.path.join(d, 'index.html'), SITE).replace(os.sep, '/'))
    return sorted(out)


PAGES = pages()


def stamp():
    v = {}
    for p in sorted(glob.glob('css/*.css', root_dir=SITE)) + sorted(glob.glob('js/*.js', root_dir=SITE)) + sorted(glob.glob('img/tex/*.jpg', root_dir=SITE)) + sorted(glob.glob('work/*.js*', root_dir=SITE)) + sorted(glob.glob('work/*.jpg', root_dir=SITE)) + sorted(glob.glob('rooms/*', root_dir=SITE)):
        p = p.replace(os.sep, '/')
        v[p] = h(p)
    dyn = {k: x for k, x in v.items() if k in ('js/three.min.js', 'js/rooms-data.js', 'js/rooms3d.js', 'js/story3d.js', 'js/story_room.js', 'js/story_walk.js', 'js/rooms-live.js', 'js/plan-live.js') or k.startswith(('img/tex/', 'work/', 'rooms/'))}
    tag = '<script>window.KK_V=' + json.dumps(dyn, separators=(',', ':')) + ';</script>'
    for page in PAGES:
        ix = os.path.join(SITE, page)
        if not os.path.exists(ix):
            continue
        s = open(ix, encoding='utf-8').read()
        s = re.sub(r'(href|src)="((?:\.\./)*)((?:css|js)/[\w.-]+\.(?:css|js))(\?v=[0-9a-f]+)?"',
                   lambda m: '%s="%s%s?v=%s"' % (m.group(1), m.group(2), m.group(3), v[m.group(3)]) if m.group(3) in v else m.group(0), s)
        if 'window.KK_V=' in s:
            s = re.sub(r'<script>window\.KK_V=.*?;</script>', lambda m: tag, s)
        else:
            s = s.replace('</head>', tag + chr(10) + '</head>', 1)
        open(ix, 'w', encoding='utf-8', newline=chr(10)).write(s)
    ix = os.path.join(SITE, 'render', 'index.html')      # the live render: its own files, versioned the same way
    if os.path.exists(ix):
        s = open(ix, encoding='utf-8').read()
        s = re.sub(r'''((?:src="|import\('\./))([a-z]+\.js)(?:\?v=[0-9a-f]+)?''', lambda m: '%s%s?v=%s' % (m.group(1), m.group(2), h('render/' + m.group(2))[:8]), s)
        open(ix, 'w', encoding='utf-8', newline='').write(s)
    print('stamped', len(v), 'files into', len(PAGES), 'pages; site.css', v.get('css/site.css'), 'plan.js', v.get('js/plan.js'))


def token():
    cfg = open(os.path.join(os.environ['APPDATA'], 'xdg.config', '.wrangler', 'config', 'default.toml'), encoding='utf-8').read()
    return re.search(r'oauth_token\s*=\s*"([^"]+)"', cfg).group(1)


def call(method, path, body=None):
    req = urllib.request.Request('https://api.cloudflare.com/client/v4' + path, method=method,
                                 data=None if body is None else json.dumps(body).encode(),
                                 headers={'Authorization': 'Bearer ' + token(), 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        return json.loads(e.read() or b'{}')


def account():
    r = call('GET', '/accounts')
    return r['result'][0]['id']


def wrangler():
    hits = glob.glob(os.path.join(os.environ['LOCALAPPDATA'], 'npm-cache', '_npx', '*', 'node_modules', 'wrangler', 'bin', 'wrangler.js'))
    if not hits:
        sys.exit('wrangler not found: run  npx wrangler --version  once')
    return hits[0]


def deploy(branch):
    # the product pages and the Amharic twins first, then every link versioned; wrangler's login refreshed
    subprocess.run([sys.executable, os.path.join(HERE_T, 'build_site.py')], check=True)
    global PAGES
    PAGES = pages()
    subprocess.run(['node', wrangler(), 'whoami'], capture_output=True, cwd=tempfile.gettempdir())
    stamp()
    acc = account()
    p = call('GET', f'/accounts/{acc}/pages/projects/{PROJ}')
    if not p.get('success'):   # created by the API: wrangler 4.145 'pages project create' turns into a Workers setup
        r = call('POST', f'/accounts/{acc}/pages/projects', {'name': PROJ, 'production_branch': 'main'})
        print('project created:', r.get('success'), (r.get('result') or {}).get('subdomain'), r.get('errors'))
    out = tempfile.mkdtemp(prefix='kk-site-')
    for f in FILES:
        src = os.path.join(SITE, f)
        if os.path.isdir(src):
            shutil.copytree(src, os.path.join(out, f))
        elif os.path.exists(src):
            shutil.copy2(src, out)
    n = sum(len(fs) for _, _, fs in os.walk(out))
    mb = sum(os.path.getsize(os.path.join(d, x)) for d, _, fs in os.walk(out) for x in fs) / 1e6
    print(f'deploying {n} files, {mb:.1f} MB, branch {branch}')
    # run from the temp folder's parent: a wrangler.toml / wrangler.jsonc in the cwd would turn this into a Workers deploy
    r = subprocess.run(['node', wrangler(), 'pages', 'deploy', out, '--project-name', PROJ, '--branch', branch, '--commit-dirty=true'],
                       cwd=os.path.dirname(out), capture_output=True, text=True, encoding='utf-8', errors='replace')
    print((r.stdout + r.stderr)[-1500:].encode('ascii', 'replace').decode('ascii'))   # wrangler's emoji vs a cp1252 console
    shutil.rmtree(out, ignore_errors=True)
    return r.returncode


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'stamp':
        stamp()
    elif cmd == 'deploy':
        b = sys.argv[sys.argv.index('--branch') + 1] if '--branch' in sys.argv else 'main'
        sys.exit(deploy(b))
    elif cmd == 'show':
        acc = account()
        p = call('GET', f'/accounts/{acc}/pages/projects/{PROJ}')
        print('project', (p.get('result') or {}).get('subdomain'), (p.get('result') or {}).get('domains'), p.get('errors'))
        for d in call('GET', f'/accounts/{acc}/pages/projects/{PROJ}/domains').get('result') or []:
            print('domain', d.get('name'), d.get('status'), (d.get('validation_data') or {}).get('status'), (d.get('verification_data') or {}).get('status'))
    elif cmd == 'domain':
        acc = account()
        r = call('POST', f'/accounts/{acc}/pages/projects/{PROJ}/domains', {'name': sys.argv[2]})
        print('domain', r.get('success'), json.dumps(r.get('result') or {})[:400], r.get('errors'))
    else:
        print(__doc__ or open(__file__, encoding='utf-8').read().split('\nimport')[0])

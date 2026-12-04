# kleverkuche.com GO-LIVE (2026-12-04): www.kleverkuche.com served by Cloudflare Pages (kleverkuche-site, from Addis);
# kleverkuche.com (the apex: Netlify DNS cannot point it at Pages) forwarded 301 to www, path kept, by the old Netlify
# site that already owns the apex. Logins: Netlify CLI config + wrangler's, read from this PC; nothing secret here.
#   python tools/golive.py snapshot   the zone's records + the Netlify sites -> ../website go-live/dns_before.json
#   python tools/golive.py www        add www.kleverkuche.com to the Pages project, point the www CNAME at it
#   python tools/golive.py forward    deploy a _redirects-only site to the old Netlify site (apex -> www, 301)
#   python tools/golive.py apex       apex A records (GitHub) -> the Netlify site (NETLIFY record)
#   python tools/golive.py check      what every address answers now
#   python tools/golive.py rollback   put back the records saved by snapshot
import hashlib, json, os, sys, time, urllib.request, urllib.error, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
OUT = os.path.join(os.path.dirname(SITE), 'website go-live')
ZONE = '6a08072ef7731f7b49b48b2d'          # Netlify DNS zone kleverkuche.com
API = 'https://api.netlify.com/api/v1'
cfg = json.load(open(os.path.join(os.environ['APPDATA'], 'netlify', 'Config', 'config.json'), encoding='utf-8'))
TOKEN = next(u['auth']['token'] for u in cfg['users'].values() if u.get('auth', {}).get('token'))


def nl(method, path, body=None, ctype='application/json', raw=False):
    data = None if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode())
    req = urllib.request.Request(API + path, data=data, method=method, headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': ctype, 'User-Agent': 'klever-golive'})
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            b = r.read()
            return b if raw else (json.loads(b) if b else None)
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{method} {path} -> {e.code} {e.read()[:300]!r}')


def records():
    return nl('GET', f'/dns_zones/{ZONE}/dns_records')


def old_site():
    for s in nl('GET', '/sites?per_page=100'):
        if s.get('custom_domain') == 'kleverkuche.com' or 'kleverkuche.com' in (s.get('domain_aliases') or []):
            return s
    return None


def snapshot():
    os.makedirs(OUT, exist_ok=True)
    recs = records()
    s = old_site()
    keep = {'zone': ZONE, 'records': recs, 'netlify_apex_site': {k: s.get(k) for k in ('id', 'name', 'url', 'ssl_url', 'custom_domain', 'domain_aliases', 'ssl')} if s else None}
    path = os.path.join(OUT, 'dns_before.json')
    if not os.path.exists(path):
        json.dump(keep, open(path, 'w', encoding='utf-8'), indent=1)
    for r in recs:
        print('%-8s %-32s -> %s' % (r['type'], r['hostname'], r['value']))
    print('apex site:', keep['netlify_apex_site'])


def www():
    sys.path.insert(0, HERE)
    import publish as P
    acc = P.account()
    r = P.call('POST', f'/accounts/{acc}/pages/projects/{P.PROJ}/domains', {'name': 'www.kleverkuche.com'})
    print('pages domain:', r.get('success'), (r.get('result') or {}).get('status'), r.get('errors'))
    for rec in records():
        if rec['hostname'] == 'www.kleverkuche.com':
            nl('DELETE', f"/dns_zones/{ZONE}/dns_records/{rec['id']}")
            print('removed', rec['type'], rec['hostname'], '->', rec['value'])
    r = nl('POST', f'/dns_zones/{ZONE}/dns_records', {'type': 'CNAME', 'hostname': 'www.kleverkuche.com', 'value': 'kleverkuche-site.pages.dev', 'ttl': 300})
    print('added', r['type'], r['hostname'], '->', r['value'])


def forward():
    s = old_site()
    if not s:
        raise SystemExit('no Netlify site owns kleverkuche.com')
    files = {'/_redirects': b'/*  https://www.kleverkuche.com/:splat  301!\n',
             '/index.html': b'<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=https://www.kleverkuche.com/"><a href="https://www.kleverkuche.com/">kleverkuche.com</a>\n'}
    digest = {p: hashlib.sha1(b).hexdigest() for p, b in files.items()}
    d = nl('POST', f"/sites/{s['id']}/deploys", {'files': digest, 'title': 'kleverkuche.com -> www (the new site on Cloudflare)'})
    need = set(d.get('required') or [])
    for p, b in files.items():
        if digest[p] in need:
            nl('PUT', f"/deploys/{d['id']}/files{urllib.parse.quote(p)}", b, ctype='application/octet-stream')
    for _ in range(60):
        d = nl('GET', f"/deploys/{d['id']}")
        if d['state'] in ('ready', 'error'):
            break
        time.sleep(2)
    print('forward site', s['name'], 'deploy', d['state'], d.get('ssl_url'))


def apex():
    s = old_site()
    for rec in records():
        if rec['hostname'] == 'kleverkuche.com' and rec['type'] in ('A', 'AAAA', 'ALIAS', 'NETLIFY'):
            nl('DELETE', f"/dns_zones/{ZONE}/dns_records/{rec['id']}")
            print('removed', rec['type'], rec['hostname'], '->', rec['value'])
    r = nl('POST', f'/dns_zones/{ZONE}/dns_records', {'type': 'NETLIFY', 'hostname': 'kleverkuche.com', 'value': s['name'] + '.netlify.app', 'ttl': 300})
    print('added', r['type'], r['hostname'], '->', r['value'])


def rollback():
    keep = json.load(open(os.path.join(OUT, 'dns_before.json'), encoding='utf-8'))
    old = {(r['type'], r['hostname'], r['value']) for r in keep['records']}
    for rec in records():
        if rec['hostname'] in ('kleverkuche.com', 'www.kleverkuche.com') and (rec['type'], rec['hostname'], rec['value']) not in old:
            nl('DELETE', f"/dns_zones/{ZONE}/dns_records/{rec['id']}")
            print('removed', rec['type'], rec['hostname'], '->', rec['value'])
    now = {(r['type'], r['hostname'], r['value']) for r in records()}
    for r in keep['records']:
        if r['hostname'] in ('kleverkuche.com', 'www.kleverkuche.com') and (r['type'], r['hostname'], r['value']) not in now:
            nl('POST', f'/dns_zones/{ZONE}/dns_records', {'type': r['type'], 'hostname': r['hostname'], 'value': r['value'], 'ttl': r.get('ttl') or 3600})
            print('put back', r['type'], r['hostname'], '->', r['value'])


if __name__ == '__main__':
    {'snapshot': snapshot, 'www': www, 'forward': forward, 'apex': apex, 'rollback': rollback}[sys.argv[1]]()

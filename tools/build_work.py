# Builds the website's "Real Klever rooms" (/work/): real KK orders the owner picked, taken out of their phone 3D
# pages (KV st:<id>, the page's <script id="kk3d-data">) and shown with the same engine (story3d.js) -- with NO name,
# NO price, NO address: amounts / total zeroed, every word left in the data checked against the client's name, "Br",
# phone numbers; each job saved as work/job-<n>.json under a neutral caption.
#   python tools/build_work.py <folder of the downloaded pages> [--engine <page id>]
# The pages are downloaded by the office (they carry the client's name and prices) and never copied into this repo.
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
# the owner's pick (2026-12-04): page id, caption (EN), caption (AM), what it is
JOBS = [
    ('HD4WCPN9DHVX', 'U-shaped kitchen with tall units', 'ዩ ቅርጽ ኩሽና ከረጃጅም ካቢኔቶች ጋር', 'kitchen'),
    ('W5JPKBHMTG6R', 'Kitchen with an island and a fridge wall', 'ደሴት ያለው ኩሽና እና የፍሪጅ ግድግዳ', 'kitchen'),
    ('QC26K3DEARDQ', 'L-shaped kitchen and a wardrobe', 'ኤል ቅርጽ ኩሽና እና ቁም ሳጥን', 'kitchen'),
    ('NYPF6KP325ND', 'Wardrobes for a family home', 'ለቤተሰብ ቤት የልብስ ቁም ሳጥኖች', 'wardrobe'),
    ('W3KWGK45X72X', 'Kitchen with an island, glass wall units and wardrobes', 'ደሴት ያለው ኩሽና፣ የመስታወት ካቢኔቶች እና ቁም ሳጥኖች', 'kitchen'),
    ('7YQ398SW9F9V', 'A whole home: kitchen, wardrobes, storage', 'ሙሉ ቤት፦ ኩሽና፣ ቁም ሳጥኖች፣ ማከማቻ', 'home'),
]
OUT = os.path.join(SITE, 'work')


def page_parts(html):
    def block(tag_id):
        a = html.index('id="%s">' % tag_id) + len('id="%s">' % tag_id)
        return html[a:html.index('</script>', a)]
    title = re.search(r'<title>(.*?)</title>', html, re.S)
    return json.loads(block('kk3d-data')), block('kk3d-js'), (title.group(1) if title else '')


def words(o, out):
    if isinstance(o, str):
        # data URIs (board photos) and long encoded runs (the baked light) are numbers, not words
        if not o.startswith('data:') and not (len(o) > 120 and re.fullmatch(r'[A-Za-z0-9+/=]+', o)):
            out.add(o)
    elif isinstance(o, list):
        for x in o:
            words(x, out)
    elif isinstance(o, dict):
        for k, v in o.items():
            out.add(k)
            words(v, out)
    return out


def main(folder, engine_id):
    os.makedirs(OUT, exist_ok=True)
    index, engine = [], None
    for n, (pid, cap, cap_am, kind) in enumerate(JOBS, 1):
        html = open(os.path.join(folder, pid + '.html'), encoding='utf-8').read()
        data, js, title = page_parts(html)
        if pid == engine_id:
            engine = js
        # the client: the page's title says "<client>'s kitchen · Proforma ..." -- every word of it is a word to refuse
        client = re.split(r'[’\'’]s |\s·\s|\s-\s', title)[0].strip()
        bad = [w for w in re.split(r'[\s,.]+', client) if len(w) >= 3 and w.lower() not in ('mr', 'mrs', 'ato', 'miss', 'ms', 'w/ro', 'the')]
        data['amounts'] = [0 for _ in data.get('amounts', [])]
        data['total'] = 0
        ws = words(data, set())
        leak = [w for w in ws if re.search(r'\bBr\b|birr|\+?251|\b09\d{8}\b', w, re.I) or any(b.lower() in w.lower() for b in bad)]
        assert not leak, (pid, leak[:5])
        path = os.path.join(OUT, 'job-%d.json' % n)
        s = json.dumps(data, separators=(',', ':'))
        open(path, 'w', encoding='utf-8', newline='\n').write(s)
        cabs = len(data.get('insts', []))
        # a job of several rooms (proforma lines): its card and its first view = the room with the most cabinets
        lines = data.get('lines') or []
        best = max(range(len(lines)), key=lambda i: len(lines[i])) if len(lines) > 1 else -1
        index.append({'n': n, 'file': 'job-%d.json' % n, 'cap': cap, 'cap_am': cap_am, 'kind': kind, 'cabs': cabs, 'kb': len(s) // 1024,
                      'parts': len(lines), 'best': best})
        print('job-%d  %-46s %3d cabinets  %4d KB  checked: %d words, no name / price / phone' % (n, cap, cabs, len(s) // 1024, len(ws)))
    json.dump(index, open(os.path.join(OUT, 'jobs.json'), 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    if engine:
        open(os.path.join(SITE, 'js', 'story3d.js'), 'w', encoding='utf-8', newline='\n').write(
            '/* Klever Kuche story3d.js -- the phone pages\' live 3D engine (KleverKuche/dialogs/shared/story3d.js), as the\n'
            '   plugin embeds it in every phone page; taken by tools/build_work.py for the website\'s real rooms. */\n' + engine)
        print('engine js/story3d.js', len(engine) // 1024, 'KB (from', engine_id + ')')


if __name__ == '__main__':
    eng = sys.argv[sys.argv.index('--engine') + 1] if '--engine' in sys.argv else 'W5JPKBHMTG6R'
    main(sys.argv[1], eng)

# kleverkuche.com builder: the product pages (from DATA below), then the Amharic twin of EVERY page under /am/,
# the EN / አማ switch, hreflang + canonical, js/am.js (the scripts' words) and sitemap.xml.
#   python tools/build_site.py            build; FAILS while any English run of a page has no Amharic in tools/am_text.py
#   python tools/build_site.py --todo     write tools/am_todo.txt: the runs still missing, one per line
# English pages are the source: index.html, plan/, work/ by hand, the product pages by this script.
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import site_text  # noqa: E402

CANON = 'https://www.kleverkuche.com'
HAND = ['index.html', 'plan/index.html', 'work/index.html']
ASSET = re.compile(r'^((?:\.\./)*)(css/|js/|img/|media/|favicon|apple-touch|site\.webmanifest|work/job-|work/jobs\.json|work/scan\.json|rooms/)')

# ---------------------------------------------------------------------------------------------------------------
# THE PRODUCT PAGES -- every fact from what the owner already checked (the company profile, the shop's terms on the
# proforma: 50% on signing + 50% before production, delivery and installation in Addis Ababa; the catalogue).
DATA = {
    'kitchens': dict(room='kitchen', img='kitchen.jpg', img2='handleless.jpg', jobs=[1, 2, 5],
        title='Kitchens made to measure in Addis Ababa | Klever Küche',
        desc='Straight, L, U and island kitchens designed in 3D around your walls, built in the Klever workshop and installed by our team in Addis Ababa. Plan yours in 3D and book a measured visit.',
        eyebrow='Kitchens', h1='Kitchens made to measure, <em>in Addis Ababa.</em>',
        lead='Straight, L-shaped, U-shaped and island kitchens, designed in 3D around your walls, built in our own workshop and installed by our own team.',
        plan='Plan your kitchen in 3D',
        items=[('Tall units', 'Pantry towers and oven + microwave towers up to the ceiling.'),
               ('Corners that work', 'Blind corners and L corner units, nothing lost in the corner.'),
               ('Drawers everywhere', 'One, two or three drawers in a unit, cutlery trays, soft-close runners.'),
               ('Handles or none', 'A handleless finger channel or push-to-open, or the handles you choose.'),
               ('Glass and light', 'Aluminium-frame glass wall units and LED light under the wall units.'),
               ('Your colours', 'More than 60 board colours: Super Matt, high gloss, wood and stone looks.')]),
    'wardrobes': dict(room='wardrobe', img='wardrobe.jpg', img2='closet.jpg', jobs=[4, 6, 3],
        title='Wardrobes made to measure in Addis Ababa | Klever Küche',
        desc='Wall-to-wall wardrobes with hinged or aluminium-glass doors, inner drawers, top boxes to the ceiling, planned inside to the last rail. Plan yours in 3D.',
        eyebrow='Wardrobes', h1='Wardrobes that fit the wall, <em>to the ceiling.</em>',
        lead='Wall-to-wall wardrobes planned inside before they are built: hanging space, shelves, drawers and racks where you need them.',
        plan='Plan your wardrobe in 3D',
        items=[('Doors your way', 'Board doors, sliding doors or aluminium-frame glass doors.'),
               ('Drawers inside or under', 'Inner drawers behind the doors, or drawers under them.'),
               ('Up to the ceiling', 'Top boxes close the space above, nothing left for dust.'),
               ('Planned inside', 'Hanging rails, shelves, shoe pull-outs, tie and trouser racks.'),
               ('Hidden places', 'A safe or a secret drawer, built into the wardrobe.'),
               ('Light inside', 'LED light in glass wardrobes and on the shelves.')]),
    'closets': dict(room='closet', img='closet.jpg', img2='wardrobe.jpg', jobs=[5, 4],
        title='Walk-in closets in Addis Ababa | Klever Küche',
        desc='Walk-in closets planned as one system: open hanging, shelves, shoe and bag display, glass doors, a drawer island and LED light. Designed in 3D, built and installed by Klever.',
        eyebrow='Walk-in closets', h1='A walk-in closet, <em>planned like a boutique.</em>',
        lead='Open hanging zones, shelves, shoe and bag display, glass doors and a drawer island, planned as one system around the room.',
        plan='Plan your closet in 3D',
        items=[('Open hanging', 'Long and short hanging zones at the heights you use.'),
               ('Shelves and shoes', 'Shelves for folded clothes, shoe and bag display.'),
               ('A drawer island', 'Drawers in the middle of the room, with a glass top if you like.'),
               ('Glass doors', 'Aluminium-frame glass doors for what you want to see.'),
               ('Light', 'LED light in the shelves and the glass units.'),
               ('Your colours', 'The body and the fronts in any of our board colours.')]),
    'tv-units': dict(room='tv', img='tv.jpg', img2='materials.jpg', jobs=[],
        title='TV units and media walls in Addis Ababa | Klever Küche',
        desc='Wall-hung TV units and media walls with louver panels, shelving, LED light and hidden cable paths, made to measure by Klever in Addis Ababa.',
        eyebrow='TV units & living', h1='TV walls that hide <em>the clutter.</em>',
        lead='Wall-hung TV units and media walls with panelling, louver slats, shelving, LED light and hidden cable paths.',
        plan='Plan your TV unit in 3D',
        items=[('Wall-hung units', 'Drawers or doors, with an open bay for the decoder.'),
               ('Louver panels', 'Board strips on a backing, behind the TV or on the whole wall.'),
               ('Light', 'LED light under the units and along the panel.'),
               ('Hidden cables', 'Cable paths planned in the drawing, not drilled on the day.'),
               ('Shelving', 'Open shelves and tall units beside the TV.'),
               ('Your colours', 'Wood, matt or gloss, in any of our board colours.')]),
}
FAQ = [('Can I see it before it is built?', 'Yes. After we measure, your room is drawn in 3D. You get a link on your phone to turn it, open the doors and read the price of every cabinet before you sign.'),
       ('How is the price made?', 'After we measure, every cabinet gets its own price on the proforma, so you can add or remove one and see the difference.'),
       ('How do I pay?', 'Half when you sign, the other half before production starts.'),
       ('Where do you work?', 'We measure, deliver and install in Addis Ababa.')]
STEPS = [('Visit & measure', 'We visit, measure every wall, window and pipe, and listen to how the room needs to work.'),
         ('3D design', 'The room is drawn in 3D with its cabinets, colours and handles.'),
         ('Clear proforma', 'A picture and a price for every cabinet, and a phone link to approve it.'),
         ('Build & install', 'Cut, edged and labelled in our workshop; installed, levelled and cleaned up by our team.')]
# THE QUESTIONS PAGE (/questions/, 2026-12-06): what a visitor -- or a search engine, or an AI chat asked "who makes
# kitchens in Addis Ababa?" -- reads as plain answers, also as FAQPage data. Only facts already on the site or the
# proforma's terms: NO years in business, NO warranty, NO delivery days, NO prices until the owner gives them.
QUESTIONS = [
    ('About Klever', 'Who we are, <em>what we make.</em>', [
        ('Who makes kitchen cabinets to measure in Addis Ababa?',
         'Klever Küche, the kitchen and furniture brand of Klever Addis Trading PLC, a licensed furniture maker in Bole, Addis Ababa. We design kitchens, wardrobes, walk-in closets and TV units in 3D, build them in our own workshop and install them with our own team.', None),
        ('What does Klever make?',
         'Straight, L-shaped, U-shaped and island kitchens; wardrobes with board, sliding or aluminium-glass doors; walk-in closets; TV units and media walls; laundry units and open shelving. Every piece is made to the measure of your walls.', None),
        ('Where is Klever, and where do you install?',
         'Our office is in Bole, Woreda 05, Addis Ababa. We measure, deliver and install in Addis Ababa.',
         ('https://maps.app.goo.gl/7geuKcKotCQ1e8WW8', 'Bole, Woreda 05, Addis Ababa · open in Google Maps')),
        ('Can I see rooms Klever has built?',
         "Yes. Real Klever orders are on this website in live 3D, cabinet by cabinet, the way our clients see them before they sign. The clients' names and prices are left out.",
         ('../work/', 'Walk through them in 3D'))]),
    ('Design and price', 'See it first, <em>then decide.</em>', [
        FAQ[0] + (None,),
        ('Can I plan my room myself online?',
         'Yes. On the planner you choose the room, type the length of your walls and pick the colours, and real Klever cabinets stand in 3D. Send us the plan and we call you to book a measured visit.',
         ('../plan/', 'Plan your room in 3D')),
        FAQ[1] + (None,),
        ('Which colours can I choose?',
         'More than 60 board colours: Super Matt, high gloss UV, wood, stone and linen looks, each with its Klever code. A screen never shows a colour exactly, so we bring the real samples to your visit.',
         ('../colours/', 'Board colours')),
        ('What about corners, drawers and handles?',
         'Blind corners and L corner units, so nothing is lost in the corner; one, two or three drawers in a unit with soft-close runners; a handleless finger channel, push-to-open, or the handles you choose.', None)]),
    ('Order and installation', 'From signing <em>to the finished room.</em>', [
        ('How do I pay?', 'Half when you sign, the other half before production starts. Production starts once both are paid.', None),
        ('What happens after I sign?',
         'You sign the drawings before production; a change after signing is priced again. Every part is then cut, edged and labelled in our workshop, and our team installs, levels and adjusts every door and drawer, cleans up and hands the room over.', None),
        ('What must be ready before installation?', 'Finished walls, a level floor, and the electricity and water points in place.', None),
        ('Are the worktop, sink and appliances included?',
         'Stone worktops, appliances, sinks, taps and LED strips are included when they are listed on your proforma.', None),
        ('How do I start?',
         'Call 0963 999 992, write to us on Telegram, or book a measured visit on this website. We come, measure every wall, window and pipe, and draw your room in 3D.',
         ('../#book', 'Book a measured visit'))]),
]


def nav(base, cur):
    links = [('#rooms', 'Live 3D', ''), ('plan/', 'Plan your room', 'plan'), ('work/', 'Real rooms', 'work'), ('#make', 'What we make', ''), ('#book', 'Contact', '')]
    a = ''.join('<a href="%s%s"%s>%s</a>' % (base, h, ' aria-current="page"' if k and k == cur else '', t) for h, t, k in links)
    b = ''.join('<a class="big" href="%s%s">%s</a>' % (base, h, t) for h, t, k in links)
    return ('<nav class="nav solid" id="nav" aria-label="Main">\n  <div class="wrap">\n'
            '    <a class="logo" href="%s" aria-label="Klever Küche, home"><img class="l-light" src="%simg/logo-light.png" alt="Klever Küche" width="112" height="48"><img class="l-dark" src="%simg/logo.png" alt="" width="112" height="48"></a>\n'
            '    <div class="links">%s</div>\n    <a class="tel" href="tel:+251963999992">0963 999 992</a>\n'
            '    <a class="btn btn-gold" href="%s#book">Book a visit <span class="ar">→</span></a>\n'
            '    <button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="sheet"><span></span><span></span></button>\n  </div>\n</nav>\n'
            '<div class="sheet" id="sheet">\n  %s\n  <div class="row"><a class="btn btn-gold" href="%s#book">Book a visit <span class="ar">→</span></a><a class="btn btn-line" href="tel:+251963999992">0963 999 992</a></div>\n</div>\n') % (base or './', base, base, a, base, b, base)


def product(slug, d, jobs):
    base = '../'
    items = ''.join('<div class="pi"><h3>%s</h3><p>%s</p></div>' % x for x in d['items'])
    js = [j for j in jobs if j['n'] in d['jobs']][:3]
    real = ''.join('<a class="rj" href="../work/#job-%d"><img src="../work/job-%d.jpg" alt="%s, a real Klever order in 3D" loading="lazy" width="900" height="675"><span><b>%s</b><small>%d cabinets</small></span></a>'
                   % (j['n'], j['n'], j['cap'], j['cap'], j['cabs']) for j in js)
    real_sec = ('<section class="pr" aria-labelledby="pr-h"><div class="wrap"><p class="eyebrow">Real Klever rooms</p><h2 class="h2 sm" id="pr-h">Built for real homes in Addis.</h2>'
                '<div class="prg">%s</div><p><a class="btn btn-ink" href="../work/">Walk through them in 3D <span class="ar">→</span></a></p></div></section>' % real) if real else ''
    steps = ''.join('<li><i>%02d</i><div><b>%s</b><small>%s</small></div></li>' % (i + 1, a, b) for i, (a, b) in enumerate(STEPS))
    faq = ''.join('<details><summary>%s</summary><p>%s</p></details>' % x for x in FAQ)
    return '''<!doctype html>
<html lang="en" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>%(title)s</title>
<meta name="description" content="%(desc)s">
<link rel="canonical" href="%(canon)s/%(slug)s/">
<meta name="theme-color" content="#0e0c0a">
<link rel="icon" href="../favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="../apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:url" content="%(canon)s/%(slug)s/">
<meta property="og:title" content="%(title)s">
<meta property="og:description" content="%(desc)s">
<meta property="og:image" content="%(canon)s/img/%(img)s">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../css/site.css">
<script>document.documentElement.classList.remove('no-js');</script>
</head>
<body class="pg">
<a class="skip" href="#main">Skip to content</a>
%(nav)s
<main id="main">
<header class="ph2"><div class="wrap ph2g">
  <div><p class="eyebrow">%(eyebrow)s</p><h1 class="h2">%(h1)s</h1><p class="lead">%(lead)s</p>
    <div class="ctas"><a class="btn btn-gold" href="../plan/#room=%(room)s">%(plan)s <span class="ar">→</span></a><a class="btn btn-line" href="../#book">Book a measured visit</a></div></div>
  <div class="phimg"><img src="../img/%(img)s" alt="" width="1000" height="1250"></div>
</div></header>
<section class="pw" aria-labelledby="pw-h"><div class="wrap">
  <p class="eyebrow">What we build</p><h2 class="h2 sm" id="pw-h">Planned for the way you live.</h2>
  <div class="pgrid2">%(items)s</div>
</div></section>
%(real)s
<section class="ps dark" aria-labelledby="ps-h"><div class="wrap psg">
  <div class="psimg"><img src="../img/%(img2)s" alt="" loading="lazy"></div>
  <div><p class="eyebrow">How we work</p><h2 class="h2 sm" id="ps-h">Clear stages. <em>No guesswork.</em></h2><ul class="psl">%(steps)s</ul></div>
</div></section>
<section class="pq" aria-labelledby="pf-h"><div class="wrap pqw">
  <div><p class="eyebrow">Questions</p><h2 class="h2 sm" id="pf-h">Good to know.</h2></div>
  <div class="faq">%(faq)s<p><a href="../questions/">All questions <span class="ar">→</span></a></p></div>
</div></section>
<section class="pc"><div class="wrap pcw"><h2 class="h2 sm">See yours <em>before it is built.</em></h2>
  <div class="ctas"><a class="btn btn-gold" href="../plan/#room=%(room)s">%(plan)s <span class="ar">→</span></a><a class="btn btn-line" href="../#book">Book a measured visit</a></div></div></section>
</main>
<footer>
  <nav class="fpages" aria-label="Pages"><a href="../kitchens/">Kitchens</a><a href="../wardrobes/">Wardrobes</a><a href="../closets/">Walk-in closets</a><a href="../tv-units/">TV units</a><a href="../colours/">Board colours</a><a href="../plan/">Plan your room</a><a href="../work/">Real rooms</a><a href="../questions/">Questions</a></nav>
  <div class="wrap row">
    <span>© 2026 Klever Addis Trading PLC · Klever Küche · TIN 0092577661</span>
    <span class="soc"><a href="https://t.me/Klever_Kuche" target="_blank" rel="noopener">Telegram</a><a href="https://www.instagram.com/klever.kuche" target="_blank" rel="noopener">Instagram</a><a href="https://www.tiktok.com/@kleverkuche24" target="_blank" rel="noopener">TikTok</a></span>
    <span>Designed to measure. Built to last.</span>
  </div>
</footer>
<script src="../js/i18n.js" defer></script>
<script src="../js/page.js" defer></script>
</body>
</html>
''' % dict(d, slug=slug, canon=CANON, nav=nav(base, ''), items=items, real=real_sec, steps=steps, faq=faq)


def colours_page():
    kd = open(os.path.join(SITE, 'js', 'kinds-data.js'), encoding='utf-8').read()
    cols = json.loads(kd[kd.index('window.KK_KINDS=') + len('window.KK_KINDS='):].rstrip().rstrip(';'))['colours']
    names = {'matt': 'Super Matt', 'gloss': 'High gloss UV', 'wood': 'Wood-look', 'stone': 'Stone-look', 'linen': 'Linen-look', 'mdf': 'MDF'}
    order = ['matt', 'gloss', 'wood', 'stone', 'linen', 'mdf']
    groups = ''
    for f in order:
        cs = sorted([c for c in cols if c[2] == f])
        if not cs:
            continue
        cells = ''.join('<figure class="cw"><span style="background:%s%s"></span><figcaption><b>%s</b></figcaption></figure>'
                        % (c[1], (" url(../img/tex/%s.jpg) center/cover" % c[0]) if c[3] else '', c[0]) for c in cs)
        groups += '<section class="cgrp"><h2 class="h3">%s</h2><div class="cgrid">%s</div></section>' % (names[f], cells)
    d = dict(title='Board colours | Klever Küche, Addis Ababa', desc='Every board colour Klever Küche builds with: Super Matt, high gloss UV, wood, stone and linen looks, each with its Klever code.',
             img='materials.jpg')
    page = product('colours', dict(DATA['kitchens'], **d), [])
    a = page.index('<main id="main">'); b = page.index('</main>')
    body = ('<main id="main"><header class="ph2"><div class="wrap"><p class="eyebrow">Board colours</p><h1 class="h2">Every colour we build with, <em>by its code.</em></h1>'
            '<p class="lead">Fronts and bodies in Super Matt, high gloss UV, wood, stone and linen looks. Tell us the code and we know the board. A screen never shows a colour exactly: we bring the real samples to your visit.</p>'
            '<div class="ctas"><a class="btn btn-gold" href="../plan/">Try them on your room in 3D <span class="ar">→</span></a><a class="btn btn-line" href="../#book">Book a measured visit</a></div></div></header>'
            '<div class="wrap cwrap">' + groups + '</div></main>')
    return page[:a] + body + page[b + len('</main>'):]


def faq_ld(pairs):
    """schema.org FAQPage of (question, answer) pairs, for the page's <head>."""
    ld = {'@context': 'https://schema.org', '@type': 'FAQPage',
          'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in pairs]}
    return '<script type="application/ld+json">%s</script>\n' % json.dumps(ld, ensure_ascii=False, separators=(',', ':'))


def qa_pairs():
    return [(q, a) for _, _, qs in QUESTIONS for q, a, _ in qs]


def questions_page():
    d = dict(title='Kitchens and wardrobes in Addis Ababa: questions answered | Klever Küche',
             desc='Straight answers about made-to-measure kitchens, wardrobes, walk-in closets and TV units in Addis Ababa: who builds them, and how the design, price, payment and installation work at Klever Küche.',
             img='kitchen.jpg')
    page = product('questions', dict(DATA['kitchens'], **d), [])
    page = page.replace('</head>', faq_ld(qa_pairs()) + '</head>', 1)
    a = page.index('<main id="main">'); b = page.index('</main>')
    secs = ''
    for eyebrow, h2, qs in QUESTIONS:
        items = ''.join('<details><summary>%s</summary><p>%s</p>%s</details>'
                        % (q, ans, '<p><a href="%s"%s>%s <span class="ar">→</span></a></p>' % (link[0], ' target="_blank" rel="noopener"' if link[0].startswith('http') else '', link[1]) if link else '')
                        for q, ans, link in qs)
        secs += ('<section class="pq" aria-label="%s"><div class="wrap pqw"><div><p class="eyebrow">%s</p><h2 class="h2 sm">%s</h2></div>'
                 '<div class="faq">%s</div></div></section>' % (eyebrow, eyebrow, h2, items))
    body = ('<main id="main"><header class="ph2"><div class="wrap"><p class="eyebrow">Questions</p>'
            '<h1 class="h2">Kitchens and wardrobes in Addis Ababa, <em>your questions answered.</em></h1>'
            '<p class="lead">What people ask before they order a kitchen, a wardrobe or a closet from Klever Küche. Your question is not here? Call 0963 999 992 or write to us on Telegram.</p>'
            '<div class="ctas"><a class="btn btn-gold" href="../plan/">Plan your room in 3D <span class="ar">→</span></a><a class="btn btn-line" href="../#book">Book a measured visit</a></div></div></header>'
            + secs +
            '<section class="pc"><div class="wrap pcw"><h2 class="h2 sm">See yours <em>before it is built.</em></h2>'
            '<div class="ctas"><a class="btn btn-gold" href="../plan/">Plan your room in 3D <span class="ar">→</span></a><a class="btn btn-line" href="../#book">Book a measured visit</a></div></div></section></main>')
    return page[:a] + body + page[b + len('</main>'):]


# ---------------------------------------------------------------------------------------------------------------
def depth(page):
    return page.count('/')


def am_path(page):
    return 'am/' + page


def url_of(page, lang):
    p = page[:-len('index.html')]
    return CANON + '/' + ('am/' if lang == 'am' else '') + p


def head_bits(page, lang, src):
    base = '../' * (depth(page) + (1 if lang == 'am' else 0))
    s = re.sub(r'<link rel="alternate" hreflang="[^"]+" href="[^"]*">\n?', '', src)
    s = re.sub(r'<script>window\.KK_BASE=.*?</script>\n?', '', s)
    s = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % url_of(page, lang), s)
    s = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="%s">' % url_of(page, lang), s)
    alt = ('<link rel="alternate" hreflang="en" href="%s">\n<link rel="alternate" hreflang="am" href="%s">\n<link rel="alternate" hreflang="x-default" href="%s">\n'
           % (url_of(page, 'en'), url_of(page, 'am'), url_of(page, 'en')))
    s = s.replace('<meta name="theme-color"', alt + '<script>window.KK_BASE=%s;</script>\n<meta name="theme-color"' % json.dumps(base), 1)
    # the switch to the other language's twin of THIS page
    other = ('../' * (depth(page) + 1)) + page[:-len('index.html')] if lang == 'am' else ('../' * depth(page)) + 'am/' + page[:-len('index.html')]
    sw = ('<a class="lang" href="%s" hreflang="en" lang="en">EN</a>' if lang == 'am' else '<a class="lang" href="%s" hreflang="am" lang="am">አማ</a>') % (other or './')
    s = re.sub(r'\n(?:[ \t]*\n)*[ \t]*<a class="lang"[^>]*>[^<]*</a>', '', s)   # its line too (a blank line a build, else)
    s = s.replace('<a class="tel" href', sw + '\n    <a class="tel" href', 1)
    return s


def to_am(page, src, D, missing):
    s = site_text.translate(src, D, missing)
    s = s.replace('<html lang="en"', '<html lang="am"', 1)
    # assets one folder deeper; links between pages stay inside the Amharic tree
    s = re.sub(r'(href|src|poster|data-src|data-src-m)="([^"#:]+)"', lambda m: '%s="%s"' % (m.group(1), ('../' + m.group(2)) if ASSET.match(m.group(2)) else m.group(2)), s)
    s = re.sub(r'url\((?!\.\./\.\./)((?:\.\./)*)(img/)', lambda m: 'url(../' + m.group(1) + m.group(2), s)
    s = s.replace('family=Inter:wght@400;500;600;700&', 'family=Noto+Sans+Ethiopic:wght@400;500;600;700&family=Noto+Serif+Ethiopic:wght@500;600&family=Inter:wght@400;500;600;700&', 1)
    base = '../' * (depth(page) + 1)
    s = s.replace('<script src="%sjs/i18n.js' % base, '<script src="%sjs/am.js" defer></script>\n<script src="%sjs/i18n.js' % (base, base), 1)
    return s


def main(todo):
    import am_text
    jobs = json.load(open(os.path.join(SITE, 'work', 'jobs.json'), encoding='utf-8'))
    pages = list(HAND)
    for slug, d in DATA.items():
        p = slug + '/index.html'
        os.makedirs(os.path.join(SITE, slug), exist_ok=True)
        open(os.path.join(SITE, p), 'w', encoding='utf-8', newline='\n').write(product(slug, d, jobs))
        pages.append(p)
    os.makedirs(os.path.join(SITE, 'colours'), exist_ok=True)
    open(os.path.join(SITE, 'colours/index.html'), 'w', encoding='utf-8', newline='\n').write(colours_page())
    pages.append('colours/index.html')
    os.makedirs(os.path.join(SITE, 'questions'), exist_ok=True)
    open(os.path.join(SITE, 'questions/index.html'), 'w', encoding='utf-8', newline='\n').write(questions_page())
    pages.append('questions/index.html')
    D = {site_text.norm(k): v for k, v in am_text.PAGES.items()}
    missing = set()
    for p in pages:
        src = open(os.path.join(SITE, p), encoding='utf-8').read()
        en = head_bits(p, 'en', src)
        open(os.path.join(SITE, p), 'w', encoding='utf-8', newline='\n').write(en)
        am = head_bits(p, 'am', to_am(p, en, D, missing))
        if p == 'questions/index.html':   # the translator leaves <script> alone: the FAQ data gets its Amharic here
            pairs = [(D.get(site_text.norm(q)), D.get(site_text.norm(a))) for q, a in qa_pairs()]
            if all(q and a for q, a in pairs):
                am = am.replace(faq_ld(qa_pairs()), faq_ld(pairs), 1)
        out = os.path.join(SITE, am_path(p))
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, 'w', encoding='utf-8', newline='\n').write(am)
    js = ('/* kleverkuche.com: the scripts\' words in Amharic (tools/am_text.py JS), read by js/i18n.js on the /am/ pages */\n'
          'window.KK_AM=' + json.dumps(am_text.JS, ensure_ascii=False, separators=(',', ':')) + ';\n')
    open(os.path.join(SITE, 'js', 'am.js'), 'w', encoding='utf-8', newline='\n').write(js)
    # sitemap: every page in both languages
    urls = ''.join('  <url><loc>%s</loc><lastmod>2026-12-04</lastmod>\n    <xhtml:link rel="alternate" hreflang="en" href="%s"/><xhtml:link rel="alternate" hreflang="am" href="%s"/></url>\n'
                   % (url_of(p, lang), url_of(p, 'en'), url_of(p, 'am')) for p in pages for lang in ('en', 'am'))
    open(os.path.join(SITE, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n').write(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls + '</urlset>\n')
    robots = 'User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n' % CANON
    open(os.path.join(SITE, 'robots.txt'), 'w', encoding='utf-8', newline='\n').write(robots)
    print('pages', len(pages), 'x 2 languages; dictionary', len(D), 'runs,', len(am_text.JS), 'script words')
    if missing:
        if todo:
            open(os.path.join(HERE, 'am_todo.txt'), 'w', encoding='utf-8', newline='\n').write('\n'.join(sorted(missing)) + '\n')
            print(len(missing), 'runs without Amharic -> tools/am_todo.txt')
        else:
            print(len(missing), 'RUNS WITHOUT AMHARIC (python tools/build_site.py --todo lists them)')
            sys.exit(1)
    return pages


if __name__ == '__main__':
    main('--todo' in sys.argv)

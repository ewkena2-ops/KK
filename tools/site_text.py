# The words of a page, for its Amharic twin: every run of text inside an element (inline em / i / b / strong / br
# kept with it), every alt / aria-label / placeholder / title / meta description, the <title>. A run is looked up
# whole in the dictionary (tools/am_text.py) and replaced whole, so the Amharic keeps its own word order.
import html as H
import re
from html.parser import HTMLParser

INLINE = {'em', 'i', 'b', 'strong', 'br'}
ATTRS = ('alt', 'aria-label', 'placeholder', 'title')
META = ('description', 'og:title', 'og:description', 'twitter:title', 'twitter:description')
# runs that are the same in both languages: names, handles, codes, numbers, symbols
KEEP = re.compile(r'^(Klever Küche|Klever K&uuml;che|KLEVER|Telegram|Instagram|TikTok|@Klever_Kuche|@klever\.kuche|@kleverkuche24|kleverkuche2@gmail\.com|'
                  r'KK[A-Z]*-\d+.*|[\d\s.,×x+/:–—-]*|[\d\s×]+mm|[^A-Za-z]*|.{1,2}|Br|MDF|LED|UV|3D|TIN \d+|0963 999 99\d.*|Blum.*TANDEM.*TIP-ON.*)$')


def norm(s):
    return re.sub(r'\s+', ' ', s).strip()


class Runs(HTMLParser):
    """[start, end, text] of every translatable run in the source, by character offset."""
    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src, self.runs, self.attrs = src, [], []
        self.lines = [0]
        for m in re.finditer('\n', src):
            self.lines.append(m.end())
        self.cur = None          # [start, end] of the open run
        self.skip = 0            # inside <script> / <style>
        self.title = False
        self.feed(src)
        self.flush()

    def pos(self):
        ln, col = self.getpos()
        return self.lines[ln - 1] + col

    def flush(self):
        if self.cur:
            a, b = self.cur
            raw = self.src[a:b]
            if re.search(r'[A-Za-z]', re.sub(r'<[^>]+>', '', raw)):
                # trim the run's outer white space
                lead = len(raw) - len(raw.lstrip()); trail = len(raw) - len(raw.rstrip())
                self.runs.append([a + lead, b - trail, raw.strip()])
        self.cur = None

    def handle_starttag(self, tag, attrs):
        p = self.pos()
        if tag in ('script', 'style'):
            self.flush(); self.skip += 1; return
        if tag in INLINE and self.cur:
            return
        if tag in INLINE and not self.cur:
            self.cur = [p, p + len(self.get_starttag_text())]
            return
        self.flush()
        text = self.get_starttag_text()
        for k, v in attrs:
            if v and (k in ATTRS or (tag == 'meta' and k == 'content' and dict(attrs).get('name', dict(attrs).get('property')) in META)):
                m = re.search(r'\s%s="([^"]*)"' % re.escape(k), text)
                if m and re.search(r'[A-Za-z]', v):
                    self.attrs.append([p + m.start(1), p + m.end(1), m.group(1)])
        if tag == 'title':
            self.title = True

    def handle_startendtag(self, tag, attrs):
        if tag in INLINE and self.cur:
            return
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        p = self.pos()
        if tag in ('script', 'style'):
            self.skip -= 1; return
        if tag in INLINE and self.cur:
            self.cur[1] = p + len('</%s>' % tag); return
        self.flush()

    def handle_data(self, data):
        if self.skip:
            return
        p = self.pos()
        if self.cur:
            self.cur[1] = p + len(data)
        else:
            self.cur = [p, p + len(data)]

    def handle_entityref(self, name):
        self.handle_data('&%s;' % name)

    def handle_charref(self, name):
        self.handle_data('&#%s;' % name)


def segments(src):
    r = Runs(src)
    out = []
    for a, b, raw in r.runs + r.attrs:
        key = norm(raw)
        if not key or KEEP.match(norm(H.unescape(re.sub(r'<[^>]+>', '', key)))):
            continue
        out.append((a, b, key))
    return sorted(out)


def translate(src, D, missing):
    """the page with every run replaced by its Amharic; runs with no entry are listed in `missing`."""
    out, last = [], 0
    for a, b, key in segments(src):
        if a < last:
            continue
        am = D.get(key)
        if am is None:
            missing.add(key)
            continue
        out.append(src[last:a]); out.append(am); last = b
    out.append(src[last:])
    return ''.join(out)

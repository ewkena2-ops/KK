# The four rooms of the home page's showroom, built by the plugin itself (the shop's own cabinet builder and the
# proforma's own road from a cabinet to its 3D, core/story_render.rb) from the catalogue's own designs -- so the home page
# shows what a client's proforma shows. Called by tools/build_showroom.py, which lights them and paints them.
#   ruby tools/rooms_live.rb <kk-light folder> <range_specs.json> <out.json> [<kinds.json>]
# <kinds.json>: every catalogue cabinet the same way, for the rooms a visitor plans on /plan/ (js/plan-live.js).
# A front (or an open closet's body) is told as the slot 'A' or 'B': the two colours a visitor picks.
require 'json'
require 'stringio'
LIGHT, SPECS, OUT, KINDS = ARGV
load File.join(LIGHT, 'tests', 'env.rb')
%w[core/hidden_shell core/license core/job_info core/shop_info].each { |f| load "#{K}/#{f}.rb" }
load "#{K}/core/cabinet_schedule_collector.rb" unless defined?(KleverKuche::CabinetScheduleCollector)
%w[core/price_book core/bom core/proforma core/qr_code core/pf_verify core/story_page core/true_shape core/story_render].each { |f| load "#{K}/#{f}.rb" }
SR = KleverKuche::StoryRender
CB = KleverKuche::CabinetBuilder
CS = KleverKuche::CabinetSpec
RANGE = JSON.parse(File.read(SPECS, encoding: 'utf-8')).to_h
FRONT = 'KKSM-01'.freeze     # stands for "the colour the visitor picks" while the cabinet is built
BODY  = 'KKMDF-000'.freeze
PARTS = { now: nil }
KleverKuche::TrueShape.define_singleton_method(:pieces) { |_i| [] }
CB.define_singleton_method(:measured_parts) { |_i, _s| PARTS[:now] }

# rows of one catalogue cabinet; what wears the picked colour carries the slot as its picture
def rows(name, slot, carcass: nil, more: {})
  spec = CS.normalize(RANGE.fetch(name).transform_keys(&:to_sym).merge(mat_front: FRONT, mat_carcass: BODY).merge(more))
  PARTS[:now] = CB.preview_parts(spec)
  out, = SR.rows_of(Object.new, spec, {})
  code = PARTS[:now].to_h { |b| [b[:n].to_s, (KleverKuche::MaterialLibrary.code_for(b[:r], spec, b[:n].to_s) rescue nil)] }
  out.each do |r|
    s = if code[r[13]] == FRONT && r[8].to_s.empty? then slot
        elsif carcass && code[r[13]] == BODY then carcass
        end
    next unless s

    r[6] = '#cccccc'
    r[11] = s
    r[14] = 'matt'
  end
  out
end

def at(x, y, z = 0, turn = 0)
  a = turn * Math::PI / 180
  c = Math.cos(a).round
  s = Math.sin(a).round
  [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, x, y, z, 1].map(&:to_f)
end

def board(x0, y0, z0, x1, y1, z1, name, hex, tile = '', fin = '', role = 'panel')
  [x0, y0, z0, x1, y1, z1].map(&:to_f) + [hex, role, '', '', 0.0, tile, '', name, fin, '', -1]
end

# a coat rail under the top of a tall unit w wide: what the engine hangs its clothes on
def rail(w, z = 2020)
  board(20, 262, z, w - 20, 287, z + 25, 'Wardrobe Rail', '#c9ccd0', '', '', 'rail')
end

def room(key, names, atelier, lines = nil)
  insts = []
  yield insts
  insts.each_with_index { |it, i| it['n'] = i + 1 }
  all = (0...insts.length).to_a
  look = [Math.sin(24 * Math::PI / 180), -Math.cos(24 * Math::PI / 180), 0.36]
  l = Math.sqrt(look.sum { |v| v * v })
  view = { 'kind' => 'persp', 'show' => all, 'walls' => [], 'dir' => look.map { |v| v / l } }
  { 'key' => key, 'insts' => insts, 'tiles' => {}, 'walls' => [], 'views' => [view.merge('id' => 'hero'), view.merge('id' => 'line0')],
    'lines' => lines || [all], 'order' => all, 'amounts' => [0], 'total' => 0, 'names' => names, 'atelier' => atelier }
end

rooms = []
tall = 2200
wz = tall - 720
wy = 550 - 320
# 1. KITCHEN, 4.4 m: larder, oven tower, four floor units, four wall units
rooms << room('kitchen', ['Kitchen'], { 'art' => 1, 'led' => 1, 'floor' => 'tiles' }) do |r|
  [['Tall Larder 3-Door 600', 0, 'B', nil], ['Tall Oven Tower 600', 600, 'B', nil], ['Base Drawers x3 600', 1200, 'A', nil],
   ['Base Sink 900', 1800, 'A', ['sink']], ['Base 2-Door 800', 2700, 'A', nil], ['Base Drawers x3 Cutlery 900', 3500, 'A', ['hob']]].each do |n, x, s, k|
    it = { 'm' => at(x, 0), 'p' => rows(n, s) }
    it['k'] = k if k
    r << it
  end
  [['Wall 1-Door 600 alu glass', 1200], ['Wall 2-Door 900 alu glass', 1800], ['Wall 2-Door 800', 2700], ['Wall 2-Door 900', 3500]].each do |n, x|
    p = rows(n, 'B')
    w = n[/\d{3}/].to_i
    p << board(25, 20, -7, w - 25, 36, -1, 'LED under', '#ff9a32', '', '', 'led')
    r << { 'm' => at(x, wy, wz), 'p' => p }
  end
end
# 2. WARDROBE WALL: inner drawers | aluminium glass | outer drawers, top boxes to 2.7 m
rooms << room('wardrobe', ['Wardrobe'], { 'art' => 1, 'led' => 1 }) do |r|
  ['Wardrobe Tall 2-Door 2-Inner 1000', 'Wardrobe Tall 2-Door 1000 alu glass', 'Wardrobe Tall 2-Door 3-Drawer 1000'].each_with_index do |n, i|
    p = rows(n, 'A', more: i == 1 ? { shelves: 1, fixed_shelves: 0 } : {})
    p << rail(1000) if i == 1
    [[24, 500], [970, 500]].each { |x, y| p << board(x, y, 140, x + 6, y + 10, 2060, 'LED strip', '#ff9a32', '', '', 'led') } if i == 1
    r << { 'm' => at(i * 1000, 0), 'p' => p }
  end
  3.times { |i| r << { 'm' => at(i * 1000, 0, 2100), 'p' => rows('Wardrobe Top Box 1000', 'B') } }
end
# 3. WALK-IN CLOSET: a U of open units in the picked colour, a glass unit in the middle, a drawer island
rooms << room('closet', ['Walk in closet'], { 'art' => 1, 'led' => 1 }) do |r|
  x = 0
  [['Wardrobe Open Shelves 500', 500], ['Wardrobe Open Hanging 900', 900], ['Wardrobe Tall 2-Door 900 alu glass', 900],
   ['Wardrobe Open Hanging 900', 900], ['Wardrobe Open Shelves 500', 500]].each do |n, w|
    p = rows(n, 'A', carcass: 'A')
    p << board(24, 500, 140, 30, 510, 2060, 'LED strip', '#ff9a32', '', '', 'led')
    p << rail(w) if n =~ /Hanging/
    r << { 'm' => at(x, 0), 'p' => p }
    x += w
  end
  2.times { |i| r << { 'm' => at(550, -20 - 800 * (i + 1), 0, 90), 'p' => rows('Wardrobe Open Hanging 800', 'A', carcass: 'A') << rail(800) } }
  2.times { |i| r << { 'm' => at(x - 550, -20 - 800 * i, 0, -90), 'p' => rows('Wardrobe Open Hanging 800', 'A', carcass: 'A') << rail(800) } }
  2.times do |i|
    p = rows('Base Drawers x3 900', 'B')
    p << board(-20, -38, 850, 1820, 570, 868, 'Island Top', '#cccccc', 'B', 'matt', 'carcass') if i.zero?
    r << { 'm' => at(x / 2 - 900 + 900 * i, -1750), 'p' => p }
  end
end
# 4. TV WALL: a louver wall of board strips, wall-hung units with light under them
# (the units are a line of their own: the television goes over them, on the louvers)
rooms << room('tv', ['TV unit', 'Louver wall'], { 'art' => 1, 'led' => 1 }, [[1, 2, 3], [0]]) do |r|
  lw = 3300
  lh = 2700
  p = [board(0, 18, 0, lw, 24, lh, 'Louver Back', '#1b1a19')]
  (lw / 45).times { |i| p << board(8 + i * 45, 0, 0, 38 + i * 45, 18, lh, "Louver Strip #{i + 1}", '#cccccc', 'B', 'matt') }
  r << { 'm' => at(-300, 376), 'p' => p }
  [['TV Drawer Unit 900', 0], ['TV Door Unit 900', 900], ['TV Drawer Unit 900', 1800]].each do |n, x|
    q = rows(n, 'A').reject { |b| b[7] =~ /leg|toe|plinth/i || b[13] =~ /\A(Leg|Toe)/ }
    q << board(30, 340, 92, 870, 356, 98, 'LED under', '#ff9a32', '', '', 'led')
    q << board(0, -18, 500, 2700, 400, 518, 'TV Top', '#cccccc', 'A', 'matt', 'carcass') if x.zero?
    r << { 'm' => at(x, -26, 250), 'p' => q }
  end
end
File.write(OUT, JSON.generate(rooms))
rooms.each { |q| puts "#{q['key'].ljust(9)} #{q['insts'].length} cabinets, #{q['insts'].sum { |i| i['p'].length }} boards, A #{q['insts'].sum { |i| i['p'].count { |b| b[11] == 'A' } }} B #{q['insts'].sum { |i| i['p'].count { |b| b[11] == 'B' } }}, opens #{q['insts'].sum { |i| i['p'].count { |b| !b[15].to_s.empty? } }}" }

if KINDS
  cut = ->(v) { v.is_a?(Float) ? (v == v.round ? v.round : v.round(1)) : v }
  kinds = RANGE.keys.to_h do |name|
    p = rows(name, 'A', carcass: 'B').reject { |b| %w[bracket catch].include?(b[7]) }
    p.each { |b| b[6], b[11] = '#efeeea', '' if b[11] == 'B' && %w[back drawer_box].include?(b[7]) }   # backs and drawer boxes stay white
    w = RANGE[name]['width'].to_f
    p << rail(w) if name =~ /Open Hanging/ && w.positive?
    [name, p.map { |b| b.map(&cut) }]
  end
  File.write(KINDS, JSON.generate(kinds))
  puts "kinds     #{kinds.length} cabinets, #{kinds.sum { |_, p| p.length }} boards"
end

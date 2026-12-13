# -*- coding: utf-8 -*-
"""Шебер класс презентациясы (16:9): python3 tools/make_deck.py <скриншоттар_қалтасы>
→ ../Шебер класс құжаттары/02_BIOSTEAM_LAB_презентация.pptx"""
import os, sys, io
from PIL import Image
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
import qrcode

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = sys.argv[1]
OUT = os.path.join(os.path.dirname(ROOT), 'Шебер класс құжаттары'); os.makedirs(OUT, exist_ok=True)
TMP = os.path.join(SHOTS, '_crop'); os.makedirs(TMP, exist_ok=True)
URL = os.environ.get('SITE_URL', 'https://nygmetolla0404-oss.github.io/biosteam/')
INK, INK2, MUTE, TEAL, BLUE, LEAF, ORG, PINK, VIO, WHITE, BG = '0D2238', '38506B', '6F8399', '0EA5B7', '2563EB', '22A35A', 'F08A24', 'E0458B', '7C4DDB', 'FFFFFF', 'EEF4F6'
STEAMC = [BLUE, TEAL, ORG, PINK, VIO]
F = 'Calibri'
rgb = RGBColor.from_string
prs = Presentation(); prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
BL = prs.slide_layouts[6]


def crop(name, box=(0, 0, 1340, 1000)):
    p = os.path.join(TMP, name + '.png')
    if not os.path.exists(p): Image.open(os.path.join(SHOTS, name + '.png')).crop(box).save(p)
    return p


def box(s, x, y, w, h, fill=None, line=None, shape=MSO_SHAPE.ROUNDED_RECTANGLE, adj=.08):
    sp = s.shapes.add_shape(shape, Inches(x), Inches(y), Inches(w), Inches(h))
    if fill: sp.fill.solid(); sp.fill.fore_color.rgb = rgb(fill)
    else: sp.fill.background()
    if line: sp.line.color.rgb = rgb(line); sp.line.width = Pt(1.25)
    else: sp.line.fill.background()
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE: sp.adjustments[0] = adj
    sp.shadow.inherit = False; return sp


def text(s, x, y, w, h, t, size=16, color=INK, bold=False, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, after=4):
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)); tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0; tf.vertical_anchor = anchor
    for i, ln in enumerate(t if isinstance(t, list) else [t]):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph(); p.alignment = align; p.space_after = Pt(after)
        parts = (ln,) if isinstance(ln, tuple) else ((ln, bold),)
        for seg, b in parts:
            r = p.add_run(); r.text = seg; r.font.size = Pt(size); r.font.bold = b; r.font.name = F; r.font.color.rgb = rgb(color)
    return tb


def hexa(s, x, y, d, fill, letter=None, size=26):
    h = box(s, x, y, d, d * .88, fill, shape=MSO_SHAPE.HEXAGON)
    if letter:
        tf = h.text_frame; tf.margin_left = tf.margin_right = 0; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER; r = p.add_run(); r.text = letter
        r.font.size = Pt(size); r.font.bold = True; r.font.color.rgb = rgb(WHITE); r.font.name = F; tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    return h


def pic(s, path, x, y, w=None, h=None, frame=True):
    if frame: box(s, x - .04, y - .04, (w or 0) + .08, (h or 0) + .08, 'FFFFFF', 'DCE6EE', adj=.03)
    return s.shapes.add_picture(path, Inches(x), Inches(y), Inches(w) if w else None, Inches(h) if h else None)


def slide(title=None, eyebrow=None, color=TEAL, num=None):
    s = prs.slides.add_slide(BL); bg = s.background.fill; bg.solid(); bg.fore_color.rgb = rgb('F6FAFB')
    box(s, 0, 0, 13.333, .12, color, shape=MSO_SHAPE.RECTANGLE)
    for i, c in enumerate(STEAMC): hexa(s, 12.05 + i * .22, 7.1, .2, c)
    text(s, .6, 7.08, 8, .3, 'BIOSTEAM LAB · Асабаева А.К. · №72 IT мектеп-лицейі', 10, MUTE)
    if eyebrow: text(s, .6, .38, 11, .3, eyebrow.upper(), 12, color, True)
    if title: text(s, .6, .68, 12.1, .9, title, 30, INK, True)
    return s


# 1 — титул
s = prs.slides.add_slide(BL); bg = s.background.fill; bg.solid(); bg.fore_color.rgb = rgb('F2F8FA')
pic(s, crop('home', (520, 60, 1340, 960)), 6.35, 0.0, 6.98, 7.5, frame=False)
box(s, 0, 0, 7.0, 7.5, 'F2F8FA', shape=MSO_SHAPE.RECTANGLE)
text(s, .7, .7, 6, .4, 'ШЕБЕР КЛАСС · 14.12.2026', 14, TEAL, True)
text(s, .7, 1.1, 6.3, 1.6, ['BIOSTEAM', 'LAB'], 60, INK, True, after=0)
for i, (c, l) in enumerate(zip(STEAMC, 'STEAM')): hexa(s, .7 + i * .78, 2.95, .7, c, l, 24)
text(s, .7, 3.75, 6.1, 1.0, 'Биологияны зерттеуден инженерлік шешімге дейін', 24, INK2, True)
pa = os.path.join(ROOT, 'assets', 'author.jpg')
s.shapes.add_picture(pa, Inches(.7), Inches(5.05), Inches(1.3), Inches(1.6))
text(s, 2.2, 5.1, 4.6, 1.6, [('Асабаева Алтынай Канатовна', True), 'биология пәні мұғалімі, педагог-сарапшы', '«Әбіш Кекілбайұлы атындағы №72 жалпы білім беретін орта IT мектеп-лицейі» КММ'], 14, INK)

# 2 — жоспар
s = slide('Шебер класс құрылымы: 3 бөлім, 55 минут', '«BIOSTEAM LAB» · №1 отырыс')
parts = [('10:00–10:15', 'Теориялық бөлім', '«BIOSTEAM» тәсілі: биологияны STEAM бағытында оқыту. Мәселені анықтау, бақылау, зерттеу сұрағы', BLUE),
         ('10:15–10:45', 'Практикалық бөлім', 'Практикум «Жасыл болашақ»: ақылды жылыжай, фотосинтез, био-сүзгі', LEAF),
         ('10:45–10:55', 'Практикалық бөлім', 'STEAM құрамдастарының биологиямен байланысы: S · T · E · A · M', PINK)]
for i, (t, k, d, c) in enumerate(parts):
    x = .6 + i * 4.1; box(s, x, 1.9, 3.85, 3.9, 'FFFFFF', 'DCE6EE')
    box(s, x, 1.9, 3.85, .16, c, shape=MSO_SHAPE.RECTANGLE)
    hexa(s, x + .3, 2.35, .9, c, str(i + 1), 28)
    text(s, x + .3, 3.4, 3.3, .4, t, 20, c, True); text(s, x + .3, 3.85, 3.3, .4, k, 13, MUTE, True); text(s, x + .3, 4.25, 3.3, 1.5, d, 15, INK)
text(s, .6, 6.1, 12, .6, 'Әр бөлім BIOSTEAM LAB 3D платформасында жүреді: қатысушылар тест емес, симулятормен жұмыс істейді.', 16, INK2)

# 3 — өзектілік
s = slide('Неге BIOSTEAM?', 'Өзектілік')
probs = [('Оқушы білімді жаттайды, бірақ мәселені өзі байқап, сұрақ қоя алмайды', 'eye'), ('Зертханалық жабдық пен уақыт шектеулі, тәжірибені қайталау қиын', 'flask'),
         ('Биология технологиямен, инженериямен, өнермен байланыспай оқытылады', 'link'), ('Әр оқушының деңгейі мен қызығушылығы ескерілмейді', 'route')]
sol = ['Зерттеу циклі: бақылау → мәселе → сұрақ → тәжірибе → шешім', '18 интерактивті 3D симулятор, кез келген құрылғыда', 'S, T, E, A, M — әрқайсысына нақты биологиялық тапсырма', 'Кіріс бақылау → жеке траектория → марапат → шығыс бақылау']
for i, ((p, _), so) in enumerate(zip(probs, sol)):
    y = 1.75 + i * 1.25
    box(s, .6, y, 5.6, 1.05, 'FFFFFF', 'F2D0D0'); text(s, .85, y + .2, 5.2, .8, p, 15, INK, anchor=MSO_ANCHOR.MIDDLE)
    a = box(s, 6.35, y + .35, .6, .35, TEAL, shape=MSO_SHAPE.RIGHT_ARROW)
    box(s, 7.1, y, 5.6, 1.05, 'E8F7F9', 'BDE7EC'); text(s, 7.35, y + .2, 5.2, .8, so, 15, INK, True, anchor=MSO_ANCHOR.MIDDLE)

# 4 — BIOSTEAM циклі
s = slide('BIOSTEAM циклі: 6 қадам', '1-бөлім · Теория', BLUE)
steps = [('Бақылау', 'сапалық және сандық', BLUE), ('Мәселе', 'норма мен шындық арасындағы айырма', TEAL), ('Зерттеу сұрағы', 'тәуелсіз → тәуелді айнымалы', VIO),
         ('Болжам және тәжірибе', '«Егер…, онда…», әділ тәжірибе', ORG), ('Дерек және талдау', 'кесте, график, модель (M)', PINK), ('Инженерлік шешім', 'жобалау (E) + таныстыру (A)', LEAF)]
for i, (t, d, c) in enumerate(steps):
    x = .6 + (i % 3) * 4.15; y = 1.8 + (i // 3) * 2.55
    hexa(s, x, y, 1.15, c, str(i + 1), 30); text(s, x + 1.35, y + .1, 2.6, .5, t, 19, INK, True); text(s, x + 1.35, y + .6, 2.6, 1, d, 14, INK2)
text(s, .6, 6.5, 12, .4, 'Бүгінгі теориялық бөлім 1–3 қадамға арналған.', 15, BLUE, True)

# 5 — бақылау/мәселе/сұрақ
s = slide('Бақылау · мәселе · зерттеу сұрағы', '1-бөлім · Теория', BLUE)
cards = [('Бақылау', ['Сапалық: «су жасыл, иісі бар»', 'Сандық: «O₂ = 3 мг/л, t = 26 °C»', 'Құралдар: микроскоп, датчик, лупа'], BLUE),
         ('Мәселе', ['«Қалыпты» күй ≠ бақыланған күй', 'Нақты, өлшенетін, оқушыға жақын', 'Мысал: «жылыжайдағы қызанақ сарғайды»'], ORG),
         ('Зерттеу сұрағы', ['«[Тәуелсіз айнымалы] [тәуелді айнымалыға] қалай әсер етеді?»', 'Мысал: «Жарық түсі элодеяның оттек бөлу жылдамдығына қалай әсер етеді?»'], VIO)]
for i, (t, items, c) in enumerate(cards):
    x = .6 + i * 4.1; box(s, x, 1.8, 3.85, 4.6, 'FFFFFF', 'DCE6EE'); box(s, x, 1.8, .14, 4.6, c, shape=MSO_SHAPE.RECTANGLE)
    text(s, x + .4, 2.05, 3.3, .5, t, 22, c, True); text(s, x + .4, 2.75, 3.25, 3.5, ['• ' + it for it in items], 15, INK, after=10)

# 6-7 — 1-бөлім симуляторлары
def two(title, eb, col, a, b, ta, tb):
    s = slide(title, eb, col)
    for i, (n, t) in enumerate(((a, ta), (b, tb))):
        x = .6 + i * 6.2; pic(s, crop(n), x, 1.75, 5.9, 4.4); text(s, x, 6.3, 5.9, .7, t, 13, INK2)
    return s
two('Цифрлық микроскоп және «Мәселе детективі»', '1-бөлім · Симуляторлар', BLUE, 'lab_microscope', 'lab_detective',
    'Фокус, үлкейту, жарық → құрылымдарды табу → плазмолизді байқап, мәселені тұжырымдау.', 'Көлді бақылау, A/B/C нүктелерінде O₂, нитрат, pH өлшеу → сұрақ пен болжам конструкторы.')
two('Зең камерасы және BioAtlas', '1-бөлім · Симуляторлар', BLUE, 'lab_fungi', 'lab_anatomy',
    'Температура, ылғалдылық, субстрат → зеңнің 10 күндік өсуі; әділ тәжірибе (бір айнымалы).', 'Қосымша: адам анатомиясы 3D, эволюция спиралі, фермент зертханасы.')

# 8 — практикум құрылымы
s = slide('Практикум «Жасыл болашақ»', '2-бөлім · 10:15–10:45', LEAF)
text(s, .6, 1.65, 12, .6, 'Мәселе: «Мектеп ауласын қалай жасылдандырамыз, суды үнемдейміз және тазартамыз?»', 18, INK, True)
roles = [('S', 'Зерттеуші', 'болжам, тәжірибе'), ('T', 'Технолог', 'датчиктер, дерек'), ('E', 'Инженер', 'жобалау, автоматика'), ('A+M', 'Дизайнер-спикер', 'график, таныстыру')]
for i, (l, r, d) in enumerate(roles):
    x = .6 + i * 3.1; box(s, x, 2.45, 2.9, 1.5, 'FFFFFF', 'DCE6EE'); hexa(s, x + .2, 2.7, .9, STEAMC[i] if l != 'A+M' else PINK, l, 16 if len(l) > 1 else 24)
    text(s, x + 1.25, 2.75, 1.6, .5, r, 15, INK, True); text(s, x + 1.25, 3.2, 1.6, .7, d, 12, INK2)
plan = [('10:15–10:20', 'Топқа бөліну, мәселені талдау'), ('10:20–10:30', 'Ақылды жылыжай: өсіру + автоматика ережелері'), ('10:30–10:37', 'Фотосинтез: элодея, шектеуші фактор'), ('10:37–10:43', 'Био-сүзгі: суды тазарту, химиялық талдау'), ('10:43–10:45', 'Нәтиже галереясы (1 минуттан)')]
for i, (t, d) in enumerate(plan):
    y = 4.25 + i * .52; box(s, .6, y, 12.1, .44, 'FFFFFF' if i % 2 else 'EEF8F1', None, adj=.2)
    text(s, .85, y + .08, 2, .3, t, 14, LEAF, True); text(s, 2.9, y + .08, 9.6, .3, d, 14, INK)

# 9 — жылыжай
s = slide('Ақылды жылыжай: өсіруден автоматикаға дейін', '2-бөлім · Симулятор', LEAF)
pic(s, crop('lab_greenhouse'), .6, 1.7, 7.4, 5.2)
text(s, 8.35, 1.8, 4.4, 5, [('Не істейді?', True), 'Дақыл таңдап, тұқым себеді (16 ұяшық).', 'Температура, LED жарық пен спектр, суару, CO₂, pH баптайды.', '30 күндік модель: биомасса, ылғал, су мен энергия шығыны, шектеуші фактор.', ('Инженерлік қадам', True), '«ЕГЕР ылғал < 40% → сорғы ҚОС»', '«ЕГЕР t < 20 °C → жылытқыш ҚОС»', 'Мақсат: өнім ≥ 80%, су мен энергия аз.'], 15, INK, after=8)

# 10 — фотосинтез + сүзгі
two('Фотосинтез және био-сүзгі', '2-бөлім · Симуляторлар', LEAF, 'lab_photo', 'lab_biofilter',
    'Шам қашықтығы, жарық түсі, NaHCO₃, температура → минуттағы O₂ көпіршіктері, график, шектеуші фактор.', 'Құм, көмір, қиыршық тас, мақта, су өсімдіктері → лайлылық, pH, нитрат сынағы, ШРК нормасы (химия).')

# 11 — STEAM кестесі
s = slide('STEAM құрамдастарының биологиямен байланысы', '3-бөлім · 10:45–10:55', PINK)
rows = [('S', 'Science', 'Жасуша құрылысы, органоидтар қызметі', 'Жасуша құрастырушы'), ('T', 'Technology', 'Датчиктер, цифрлық өлшеу', 'Пульс датчигі'),
        ('E', 'Engineering', 'Бионика: табиғаттан үйрену', 'Бионикалық қол'), ('A', 'Art', 'Симметрия, алтын бұрыш, фрактал', 'Табиғат өнері'), ('M', 'Mathematics', 'Модельдеу, ықтималдық', 'Популяция және Пеннет торы')]
for i, (l, n, d, sim) in enumerate(rows):
    y = 1.75 + i * 1.0; hexa(s, .6, y, .85, STEAMC[i], l, 26)
    box(s, 1.65, y + .02, 11.05, .78, 'FFFFFF', 'DCE6EE', adj=.15)
    text(s, 1.9, y + .2, 2.3, .4, n, 17, STEAMC[i], True); text(s, 4.3, y + .2, 4.8, .4, d, 15, INK); text(s, 9.3, y + .2, 3.3, .4, '▶ ' + sim, 15, INK2, True)

# 12 — STEAM скриншоттары
s = slide('S · T · E · A · M — 5 тірі симулятор', '3-бөлім · Симуляторлар', PINK)
for i, n in enumerate(['lab_cell3d', 'lab_pulse', 'lab_bionic', 'lab_bioart', 'lab_population']):
    x = .6 + (i % 3) * 4.1; y = 1.7 + (i // 3) * 2.75; pic(s, crop(n), x, y, 3.85, 2.55); hexa(s, x + .1, y + .1, .5, STEAMC[i], 'STEAM'[i], 16)
text(s, 8.8, 4.6, 3.9, 2.0, ['Әр симулятор — тест емес:', 'оқушы параметр таңдайды, өлшейді, болжайды, құрастырады.', 'Соңында — балл, жұлдыз, XP және органоид.'], 15, INK, after=6)

# 12b — жаңа симуляторлар (химия, жануарларға қамқорлық)
s = slide('Жаңа симуляторлар: химия және табиғатқа қамқорлық', 'Барлық бөлімдер · қосымша', LEAF)
NEWL = [('v3_foodtest', 'Тағам құрамы: йод, биурет, Бенедикт, Судан III — түс реакциялары'), ('v3_birdhouse', 'Қыстағы құстарға қамқорлық: жемсауыт жобалау, бақылау, құстарға зиянсыз'),
        ('v3_aquarium', 'Аквариум экожүйесі: температура, аэрация, азот циклі — балықтарға жайлы орта'), ('v3_yeast', 'Ашытқы: қант пен температура → CO₂, әділ тәжірибе')]
for i, (n, t) in enumerate(NEWL):
    x = .6 + (i % 2) * 6.2; y = 1.65 + (i // 2) * 2.85
    pic(s, crop(n, (264, 136, 1070, 890)), x, y, 2.45, 2.3); text(s, x + 2.65, y + .3, 3.3, 2, t, 15, INK)

# 13 — траектория
s = slide('Оқушының жеке траекториясы', 'Тіркелу → кіріс бақылау → маршрут → марапат → шығыс бақылау', VIO)
pic(s, crop('route'), .6, 1.7, 6.0, 3.75); pic(s, crop('cabinet'), 6.9, 1.7, 5.85, 3.65)
flow = ['Тіркелу', 'Кіріс бақылау (8+1)', '6 бағыт профилі', 'Жеке маршрут', 'XP · белгі · органоид', 'Шығыс бақылау', 'Сертификат']
for i, f in enumerate(flow):
    x = .6 + i * 1.75; box(s, x, 5.85, 1.6, .75, [VIO, BLUE, TEAL, LEAF, ORG, PINK, VIO][i], adj=.2)
    text(s, x + .08, 5.9, 1.44, .65, f, 12, WHITE, True, PP_ALIGN.CENTER, MSO_ANCHOR.MIDDLE)

# 14 — онлайн зертхана + мұғалім
two('Онлайн зертхана және мұғалім кабинеті', 'Кабинеттер', TEAL, 'classroom', 'teacher',
    '3D зертхана: ақ халатты оқушылар микроскоп алдында, мұғалім тақтаға тапсырма жібереді, «қол көтеру».', 'Сынып кестесі, кіріс/шығыс аналитикасы, онлайн сабақты басқару, нәтиже кодын импорттау, CSV.')

# 15 — нәтиже + кері байланыс
two('Нәтиже және «BIOSTEAM жасушасы»', 'Шығыс бақылау · Кері байланыс 11:20–11:25', VIO, 'result', 'feedback',
    'Кіріс/шығыс радар-диаграммасы, өсу динамикасы, қорытынды балл және сертификат.', 'Рефлексия: Ядро — басты идея, Митохондрия — күш берген сәт, Рибосома — қолданатын тәсіл, Хлоропласт — жасыл идея, Мембрана — сұрағым, Вакуоль — сақтайтыным.')

# 16 — қорытынды + QR
s = slide('Қорытынды', 'Зерттеуден инженерлік шешімге дейін', TEAL)
text(s, .6, 1.75, 7.6, 4.5, ['• BIOSTEAM — биологияны зерттеу циклі арқылы оқыту: бақылау → мәселе → сұрақ → тәжірибе → шешім.', '• 18 симулятор: оқушы өлшейді, болжайды, жобалайды — тест емес, әрекет.',
                              '• S, T, E, A, M әр құрамдасы биологиямен нақты тапсырма арқылы байланысады.', '• Кіріс/шығыс бақылау, жеке траектория және марапаттау оқушы ынтасын арттырады.',
                              '• Платформа сабақта, онлайн және үйде қолдануға дайын.'], 17, INK, after=12)
q = qrcode.make(URL); b = io.BytesIO(); q.save(b, format='PNG'); b.seek(0)
box(s, 8.9, 1.8, 3.8, 4.6, 'FFFFFF', 'DCE6EE'); s.shapes.add_picture(b, Inches(9.25), Inches(2.0), Inches(3.1), Inches(3.1))
text(s, 9.0, 5.3, 3.6, 1, ['BIOSTEAM LAB', URL], 12, INK2, True, PP_ALIGN.CENTER)
text(s, .6, 6.35, 8, .5, 'Назарларыңызға рахмет!', 26, TEAL, True)

prs.save(os.path.join(OUT, '02_BIOSTEAM_LAB_презентация.pptx'))
print('slides:', len(prs.slides))

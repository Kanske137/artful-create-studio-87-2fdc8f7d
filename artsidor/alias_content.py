# Artsidor för Faktaplanschen: texter på sex språk. Fakta och rolig fakta
# kommer från editorns species.ts (dumpad till alias-species.json).
import json
NB = "\u00a0"
D = json.load(open("alias-species.json"))
LANGS = ["sv", "en", "da", "fi", "de", "fr"]
PREFIX = {"sv": "", "en": "/en-eu", "da": "/da-dk", "fi": "/fi-fi", "de": "/de-de", "fr": "/fr-fr"}

SP = {
 "rav": dict(slug="rav", grp="mammal",
   sv=dict(term="räv", df="räven", subj="Rödräven", fav="Är räven ditt favoritdjur?", ex="Rävens stig vid stugan"),
   en=dict(term="Fox", df="the red fox", subj="The red fox", fav="Is the fox your favourite animal?", ex="The fox path by the cabin"),
   da=dict(term="ræv", df="ræven", subj="Ræven", fav="Er ræven dit yndlingsdyr?", ex="Rævestien ved sommerhuset"),
   fi=dict(comp="Kettujuliste", subj="Kettu", fav="Onko kettu lempieläimesi?", ex="Mökin kettu"),
   de=dict(comp="Fuchs-Poster", df="der Rotfuchs", subj="Der Rotfuchs", fav="Ist der Fuchs dein Lieblingstier?", ex="Der Fuchspfad am Ferienhaus"),
   fr=dict(term="renard", df="le renard roux", subj="Le renard roux", fav=f"Le renard est-il votre animal préféré{NB}?", ex="Le sentier du renard près de la maison")),
 "alg": dict(slug="alg", grp="mammal",
   sv=dict(term="älg", df="älgen", subj="Älgen", fav="Är älgen ditt favoritdjur?", ex="Älgen vid myren"),
   en=dict(term="Moose", df="the moose", subj="The moose", fav="Is the moose your favourite animal?", ex="The moose by the bog"),
   da=dict(term="elg", df="elgen", subj="Elgen", fav="Er elgen dit yndlingsdyr?", ex="Elgen ved mosen"),
   fi=dict(comp="Hirvijuliste", subj="Hirvi", fav="Onko hirvi lempieläimesi?", ex="Hirvi suolla"),
   de=dict(comp="Elch-Poster", df="der Elch", subj="Der Elch", fav="Ist der Elch dein Lieblingstier?", ex="Der Elch am Moor"),
   fr=dict(term="élan", df="l'élan", subj="L'élan", fav=f"L'élan est-il votre animal préféré{NB}?", ex="L'élan près de la tourbière")),
 "kattuggla": dict(slug="uggla", grp="bird",
   sv=dict(term="uggla", df="ugglan", subj="Kattugglan", fav="Är ugglan din favoritfågel?", ex="Ugglan i eken"),
   en=dict(term="Owl", df="the tawny owl", subj="The tawny owl", fav="Is the owl your favourite bird?", ex="The owl in the oak"),
   da=dict(term="ugle", df="uglen", subj="Natuglen", fav="Er uglen din yndlingsfugl?", ex="Uglen i egetræet"),
   fi=dict(comp="Pöllöjuliste", subj="Lehtopöllö", fav="Onko pöllö lempilintusi?", ex="Pöllö tammessa"),
   de=dict(comp="Eulen-Poster", df="der Waldkauz", subj="Der Waldkauz", fav="Ist die Eule dein Lieblingsvogel?", ex="Die Eule in der Eiche"),
   fr=dict(term="chouette", df="la chouette hulotte", subj="La chouette hulotte", fav=f"La chouette est-elle votre oiseau préféré{NB}?", ex="La chouette du vieux chêne")),
 "radjur": dict(slug="radjur", grp="mammal",
   sv=dict(term="rådjur", df="rådjuret", subj="Rådjuret", fav="Är rådjuret ditt favoritdjur?", ex="Rådjuren i trädgården"),
   en=dict(term="Roe Deer", df="the roe deer", subj="The roe deer", fav="Is the roe deer your favourite animal?", ex="Deer in the garden"),
   da=dict(term="rådyr", df="rådyret", subj="Rådyret", fav="Er rådyret dit yndlingsdyr?", ex="Rådyrene i haven"),
   fi=dict(comp="Kaurisjuliste", subj="Metsäkauris", fav="Onko metsäkauris lempieläimesi?", ex="Kauriit puutarhassa"),
   de=dict(comp="Reh-Poster", df="das Reh", subj="Das Reh", fav="Ist das Reh dein Lieblingstier?", ex="Die Rehe im Garten"),
   fr=dict(term="chevreuil", df="le chevreuil", subj="Le chevreuil", fav=f"Le chevreuil est-il votre animal préféré{NB}?", ex="Les chevreuils du jardin")),
 "igelkott": dict(slug="igelkott", grp="mammal",
   sv=dict(term="igelkott", df="igelkotten", subj="Igelkotten", fav="Är igelkotten ditt favoritdjur?", ex="Stugans igelkott"),
   en=dict(term="Hedgehog", df="the hedgehog", subj="The hedgehog", fav="Is the hedgehog your favourite animal?", ex="The cabin hedgehog"),
   da=dict(term="pindsvin", df="pindsvinet", subj="Pindsvinet", fav="Er pindsvinet dit yndlingsdyr?", ex="Sommerhusets pindsvin"),
   fi=dict(comp="Siilijuliste", subj="Siili", fav="Onko siili lempieläimesi?", ex="Mökin siili"),
   de=dict(comp="Igel-Poster", df="der Igel", subj="Der Igel", fav="Ist der Igel dein Lieblingstier?", ex="Der Igel vom Ferienhaus"),
   fr=dict(term="hérisson", df="le hérisson", subj="Le hérisson", fav=f"Le hérisson est-il votre animal préféré{NB}?", ex="Le hérisson de la maison de campagne")),
 "pafageloga": dict(slug="fjaril", grp="insect",
   sv=dict(term="fjäril", df="fjärilen", subj="Påfågelögat", fav="Är fjärilar din favorit?", ex="Fjärilarna i trädgården",
           note="Påfågelögat är förvalt. Vill du hellre ha en citronfjäril byter du art i editorn."),
   en=dict(term="Butterfly", df="the peacock butterfly", subj="The peacock butterfly", fav="Are butterflies your favourite?", ex="Butterflies in the garden",
           note="The peacock butterfly is selected from the start. If you'd rather have a brimstone, simply switch species in the editor."),
   da=dict(term="sommerfugl", df="sommerfuglen", subj="Dagpåfugleøjet", fav="Er sommerfugle din favorit?", ex="Sommerfuglene i haven",
           note="Dagpåfugleøjet er valgt fra start. Vil du hellere have en citronsommerfugl, skifter du art i editoren."),
   fi=dict(comp="Perhosjuliste", subj="Neitoperhonen", fav="Ovatko perhoset suosikkejasi?", ex="Perhoset puutarhassa",
           note="Neitoperhonen on valittuna valmiiksi. Jos haluat mieluummin sitruunaperhosen, vaihda laji editorissa."),
   de=dict(comp="Schmetterlings-Poster", df="das Tagpfauenauge", subj="Das Tagpfauenauge", fav="Sind Schmetterlinge deine Lieblinge?", ex="Schmetterlinge im Garten",
           note="Das Tagpfauenauge ist schon ausgewählt. Hättest du lieber einen Zitronenfalter, wechselst du im Editor einfach die Art."),
   fr=dict(term="papillon", df="le paon-du-jour", subj="Le paon-du-jour", fav=f"Les papillons sont-ils vos préférés{NB}?", ex="Les papillons du jardin",
           note="Le paon-du-jour est sélectionné d'emblée. Si vous préférez un citron, changez simplement d'espèce dans l'éditeur.")),
 "gadda": dict(slug="gadda", grp="fish",
   sv=dict(term="gädda", df="gäddan", subj="Gäddan", fav="Är gäddan din favoritfisk?", ex="Morfars gädda"),
   en=dict(term="Pike", df="the pike", subj="The pike", fav="Is the pike your favourite fish?", ex="Grandpa's pike"),
   da=dict(term="gedde", df="gedden", subj="Gedden", fav="Er gedden din yndlingsfisk?", ex="Morfars gedde"),
   fi=dict(comp="Haukijuliste", subj="Hauki", fav="Onko hauki lempikalasi?", ex="Ukin hauki"),
   de=dict(comp="Hecht-Poster", df="der Hecht", subj="Der Hecht", fav="Ist der Hecht dein Lieblingsfisch?", ex="Opas Hecht"),
   fr=dict(term="brochet", df="le brochet", subj="Le brochet", fav=f"Le brochet est-il votre poisson préféré{NB}?", ex="Le brochet de papy")),
 "ekorre": dict(slug="ekorre", grp="mammal",
   sv=dict(term="ekorre", df="ekorren", subj="Ekorren", fav="Är ekorren ditt favoritdjur?", ex="Ekorren vid fågelbordet"),
   en=dict(term="Squirrel", df="the red squirrel", subj="The red squirrel", fav="Is the squirrel your favourite animal?", ex="The squirrel at the bird table"),
   da=dict(term="egern", df="egernet", subj="Egernet", fav="Er egernet dit yndlingsdyr?", ex="Egernet ved foderbrættet"),
   fi=dict(comp="Oravajuliste", subj="Orava", fav="Onko orava lempieläimesi?", ex="Orava lintulaudalla"),
   de=dict(comp="Eichhörnchen-Poster", df="das Eichhörnchen", subj="Das Eichhörnchen", fav="Ist das Eichhörnchen dein Lieblingstier?", ex="Das Eichhörnchen am Futterhaus"),
   fr=dict(term="écureuil", df="l'écureuil roux", subj="L'écureuil roux", fav=f"L'écureuil est-il votre animal préféré{NB}?", ex="L'écureuil de la mangeoire")),
}

TITLE = {
 "sv": lambda w: f"Tavla med {w['term']} – personlig faktaplansch",
 "en": lambda w: f"Personalised {w['term']} Poster with Facts",
 "da": lambda w: f"Plakat med {w['term']} – personlig faktaplakat",
 "fi": lambda w: f"{w['comp']} – persoonallinen faktajuliste",
 "de": lambda w: f"{w['comp']} mit Namen und Steckbrief",
 "fr": lambda w: f"Affiche {w['term']} personnalisée – fiche nature",
}
META_TITLE = {
 "sv": lambda w: f"Tavla med {w['term']} – poster med namn och fakta | Arthena",
 "en": lambda w: f"Personalised {w['term']} Poster with Facts | Arthena",
 "da": lambda w: f"Plakat med {w['term']} med navn og fakta | Arthena",
 "fi": lambda w: f"{w['comp']} nimellä ja faktoilla | Arthena",
 "de": lambda w: f"{w['comp']} mit Namen und Steckbrief | Arthena",
 "fr": lambda w: f"Affiche {w['term']} personnalisée – fiche nature | Arthena",
}
META_DESC = {
 "sv": lambda w: f"{w['subj']} som personlig tavla med namn, latinskt namn och kontrollerade fakta – sju stilar, din egen text och 40 arter att välja bland.",
 "en": lambda w: f"{w['subj']} as a personalised poster with its name, Latin name and checked facts – seven styles, your own text and 40 species to choose from.",
 "da": lambda w: f"{w['subj']} som personlig plakat med navn, latinsk navn og kontrollerede fakta – syv stilarter, din egen tekst og 40 arter at vælge imellem.",
 "fi": lambda w: f"{w['subj']} persoonallisena julisteena: nimi, tieteellinen nimi ja tarkistetut faktat – seitsemän tyyliä, oma teksti ja 40 lajia.",
 "de": lambda w: f"{w['subj']} als persönliches Poster mit Namen, lateinischem Namen und geprüften Fakten – sieben Stile, eigener Text und 40 Arten zur Wahl.",
 "fr": lambda w: f"{w['subj']} en affiche personnalisée avec son nom, son nom latin et des informations vérifiées – sept styles, votre texte et 40 espèces au choix.",
}
INTRO = {
 "sv": lambda w: f"{w['subj']} som personlig faktaplansch – med namn, kontrollerade fakta, sju stilar och din egen text.",
 "en": lambda w: f"{w['subj']} as a personalised fact poster – with its name, checked facts, seven styles and your own text.",
 "da": lambda w: f"{w['subj']} som personlig faktaplakat – med navn, kontrollerede fakta, syv stilarter og din egen tekst.",
 "fi": lambda w: f"{w['subj']} persoonallisena faktajulisteena – nimi, tarkistetut faktat, seitsemän tyyliä ja oma teksti.",
 "de": lambda w: f"{w['subj']} als persönlicher Steckbrief – mit Namen, geprüften Fakten, sieben Stilen und deinem eigenen Text.",
 "fr": lambda w: f"{w['subj']} en fiche nature personnalisée – avec son nom, des informations vérifiées, sept styles et votre propre texte.",
}
BASE_TITLE = {"sv": "Faktaplansch med valfri art", "en": "Nature Fact Poster with Your Choice of Species", "da": "Faktaplakat med valgfri art",
              "fi": "Faktajuliste valitsemastasi lajista", "de": "Natur-Steckbrief mit Art nach Wahl", "fr": "Fiche nature avec l'espèce de votre choix"}
MATERIALS = {
 "sv": "Du väljer poster, canvas, metall eller plexiglas/akryl i flera storlekar, med eller utan ram, och tavlan är tryckt nära dig.",
 "en": "You choose Poster, Canvas, Metal poster or Plexiglass in several sizes, with or without a frame, and the piece is printed close to you.",
 "da": "Du vælger plakat, lærred, metal eller akryl i flere størrelser, med eller uden ramme, og plakaten er trykt tæt på dig.",
 "fi": "Valitse juliste, kangastaulu, metallitaulu tai akryylitaulu useissa koissa, kehyksillä tai ilman, ja taulu painetaan lähelläsi.",
 "de": "Du wählst Poster, Leinwand, Metallbild oder Acrylglas in mehreren Größen, mit oder ohne Rahmen, und das Bild wird in deiner Nähe gedruckt.",
 "fr": "Vous choisissez affiche, toile, poster métal ou plexiglas en plusieurs formats, avec ou sans cadre, et l'affiche est imprimée près de chez vous.",
}
GIFT_H = {
 "nature": {"sv": "En present till den som älskar naturen", "en": "A gift for nature lovers", "da": "En gave til naturelskeren", "fi": "Lahja luonnon ystävälle", "de": "Ein Geschenk für Naturliebhaber", "fr": "Un cadeau pour les amoureux de la nature"},
 "bird": {"sv": "En present till fågelvännen", "en": "A gift for bird lovers", "da": "En gave til fugleelskeren", "fi": "Lahja lintujen ystävälle", "de": "Ein Geschenk für Vogelfreunde", "fr": "Un cadeau pour les amoureux des oiseaux"},
 "fish": {"sv": "En present till fiskaren", "en": "A gift for anglers", "da": "En gave til lystfiskeren", "fi": "Lahja kalastajalle", "de": "Ein Geschenk für Angler", "fr": "Un cadeau pour les pêcheurs"},
}
GIFT = {
 "mammal": {
  "sv": "Tavlan passar i barnrummet, i stugan och hos den som älskar skogen, och som present till födelsedag, dop eller jul.",
  "en": "The poster suits a child's room, the summer cabin and anyone who loves the forest, and makes a lovely gift for a birthday, a christening or Christmas.",
  "da": "Plakaten passer til børneværelset, sommerhuset og alle, der elsker skoven, og er en fin gave til fødselsdag, barnedåb eller jul.",
  "fi": "Juliste sopii lastenhuoneeseen, mökille ja metsän ystävälle, ja se on kaunis lahja syntymäpäiväksi, ristiäisiin tai jouluksi.",
  "de": "Das Poster passt ins Kinderzimmer, ins Ferienhaus und zu allen, die den Wald lieben, und ist ein schönes Geschenk zum Geburtstag, zur Taufe oder zu Weihnachten.",
  "fr": "L'affiche trouve sa place dans une chambre d'enfant, à la maison de campagne ou chez les amoureux de la forêt, et fait un joli cadeau d'anniversaire, de baptême ou de Noël."},
 "bird": {
  "sv": "Tavlan passar i barnrummet och hos fågelskådaren, och som present till födelsedag, dop eller jul.",
  "en": "The poster suits a child's room and the birdwatcher, and makes a lovely gift for a birthday, a christening or Christmas.",
  "da": "Plakaten passer til børneværelset og fuglekiggeren og er en fin gave til fødselsdag, barnedåb eller jul.",
  "fi": "Juliste sopii lastenhuoneeseen ja lintuharrastajalle, ja se on kaunis lahja syntymäpäiväksi, ristiäisiin tai jouluksi.",
  "de": "Das Poster passt ins Kinderzimmer und zu Vogelbeobachtern und ist ein schönes Geschenk zum Geburtstag, zur Taufe oder zu Weihnachten.",
  "fr": "L'affiche trouve sa place dans une chambre d'enfant ou chez l'ornithologue amateur, et fait un joli cadeau d'anniversaire, de baptême ou de Noël."},
 "fish": {
  "sv": "Tavlan passar hos fiskaren, i stugan vid sjön och i barnrummet, och som present till födelsedag, fars dag eller jul.",
  "en": "The poster suits the angler, the cabin by the lake and a child's room, and makes a lovely gift for a birthday, Father's Day or Christmas.",
  "da": "Plakaten passer til lystfiskeren, sommerhuset ved søen og børneværelset og er en fin gave til fødselsdag, fars dag eller jul.",
  "fi": "Juliste sopii kalastajalle, järvenrantamökille ja lastenhuoneeseen, ja se on kaunis lahja syntymäpäiväksi, isänpäiväksi tai jouluksi.",
  "de": "Das Poster passt zu Anglern, ins Ferienhaus am See und ins Kinderzimmer und ist ein schönes Geschenk zum Geburtstag, zum Vatertag oder zu Weihnachten.",
  "fr": "L'affiche plaira aux pêcheurs et trouve sa place à la maison au bord du lac ou dans une chambre d'enfant ; elle fait un joli cadeau d'anniversaire, de fête des pères ou de Noël."},
 "insect": {
  "sv": "Tavlan passar i barnrummet och hos trädgårdsvännen, och som present till födelsedag, dop eller jul.",
  "en": "The poster suits a child's room and the keen gardener, and makes a lovely gift for a birthday, a christening or Christmas.",
  "da": "Plakaten passer til børneværelset og haveentusiasten og er en fin gave til fødselsdag, barnedåb eller jul.",
  "fi": "Juliste sopii lastenhuoneeseen ja puutarhaihmiselle, ja se on kaunis lahja syntymäpäiväksi, ristiäisiin tai jouluksi.",
  "de": "Das Poster passt ins Kinderzimmer und zu Gartenfreunden und ist ein schönes Geschenk zum Geburtstag, zur Taufe oder zu Weihnachten.",
  "fr": "L'affiche trouve sa place dans une chambre d'enfant ou chez le jardinier, et fait un joli cadeau d'anniversaire, de baptême ou de Noël."},
}
LBL = {  # (latinskt namn, familj, "visste du")
 "sv": ("Latinskt namn", "Familj", "Visste du?"), "en": ("Latin name", "Family", "Did you know?"),
 "da": ("Latinsk navn", "Familie", "Vidste du?"), "fi": ("Tieteellinen nimi", "Heimo", "Tiesitkö?"),
 "de": ("Lateinischer Name", "Familie", "Schon gewusst?"), "fr": ("Nom latin", "Famille", f"Le saviez-vous{NB}?"),
}
FUN_OVERRIDE = {
 ("gadda", "sv"): "Gäddan har upp till 700 tänder, de flesta bakåtriktade.",
 ("gadda", "da"): "Gedden har op til 700 tænder, de fleste bagudrettede.",
 ("gadda", "de"): "Der Hecht hat bis zu 700 Zähne, die meisten nach hinten gerichtet.",
}
COLON = {l: (f"{NB}: " if l == "fr" else ": ") for l in LANGS}


def facts_html(i, l):
    s = D[i]; p = s["per"][l]
    lat, fam, _ = LBL[l]
    rows = [(lat, f"<em>{s['latin']}</em>"), (fam, p["family"])]
    for lab, val in p["facts"]:
        if lab == fam:
            continue
        rows.append((lab, val))
    return "<ul>" + "".join(f"<li>{a}{COLON[l]}{b}</li>" for a, b in rows) + "</ul>"


def body(i, l):
    sp = SP[i]; w = sp[l]; s = D[i]; p = s["per"][l]
    grp = sp["grp"]
    gh = GIFT_H["fish" if grp == "fish" else "bird" if grp == "bird" else "nature"][l]
    link = f'<a href="{PREFIX[l]}/products/faktaplansch">{BASE_TITLE[l]}</a>'
    note = f"<p>{w['note']}</p>" if w.get("note") else ""
    fun = f"<p>{LBL[l][2]} {FUN_OVERRIDE.get((i, l), p['fun'])}</p>"
    name = p["name"]
    if l == "sv":
        return (f"<p>{w['fav']} Med Faktaplanschen blir {w['df']} en personlig tavla med namn, latinskt namn och fakta, ritad i akvarell och tusch. "
                f"Du väljer stil och skriver din egen text – faktan fyller editorn i.</p>{note}"
                f"<h2>Fakta om {w['subj'][0].lower() + w['subj'][1:]} på tavlan</h2>{facts_html(i, l)}{fun}"
                f"<h2>Sju stilar</h2><p>Faktaplansch är en klassisk plansch med {w['df']} och faktarutor. Skolplansch ser ut som en gammal skolplansch med två bilder, "
                f"och Fältguide har en månadsrad och ett måttstreck som visar storleken. Minimal låter namnet ta plats, och i Naturlig storlek ritas {w['df']} i verklig storlek "
                f"eller i skala med en linjal under. Favoritdjuret är gjord för barnrummet med en färgglad bild och tre fakta med symboler, och Linjeteckning är en ren tuschteckning.</p>"
                f"<h2>Din egen text</h2><p>Namnet och faktan fyller editorn i, och de följer med när du byter stil. Rubriker, namn, platser och datum skriver du själv, "
                f"till exempel {w['ex']} eller Elsas favoritdjur, och du ser hela tiden hur tavlan blir.</p>"
                f"<h2>40 arter att välja bland</h2><p>Vill du hellre ha en annan art? I editorn kan du byta till någon av 40 arter – däggdjur, fåglar, fiskar, insekter och blommor. "
                f"Alla finns under {link}.</p>"
                f"<h2>{gh}</h2><p>{GIFT[grp][l]} {MATERIALS[l]}</p>")
    if l == "en":
        return (f"<p>{w['fav']} With the Nature Fact Poster, {w['df']} becomes a personalised poster with its name, Latin name and facts, drawn in watercolour and ink. "
                f"You choose the style and write your own text – the editor fills in the facts.</p>{note}"
                f"<h2>Facts about {w['df']} on the poster</h2>{facts_html(i, l)}{fun}"
                f"<h2>Seven styles</h2><p>Fact poster is a classic chart with {w['df']} and fact boxes. School chart looks like an old classroom chart with two pictures, "
                f"and Field guide has a month bar and a scale bar showing the size. Minimal lets the name take centre stage, and in Life size {w['df']} is drawn at its real size "
                f"or to scale with a ruler underneath. Favourite animal is made for a child's room with a colourful scene and three facts with symbols, and Line drawing is a clean ink drawing.</p>"
                f"<h2>Your own text</h2><p>The editor fills in the name and the facts, and they carry over when you switch style. Headings, names, places and dates are up to you, "
                f"for example {w['ex']} or Elsa's favourite animal, and you can see the finished design the whole time.</p>"
                f"<h2>40 species to choose from</h2><p>Would you rather have another species? In the editor you can switch to any of 40 species – mammals, birds, fish, insects and flowers. "
                f"You'll find them all under {link}.</p>"
                f"<h2>{gh}</h2><p>{GIFT[grp][l]} {MATERIALS[l]}</p>")
    if l == "da":
        return (f"<p>{w['fav']} Med Faktaplakaten bliver {w['df']} til en personlig plakat med navn, latinsk navn og fakta, tegnet i akvarel og tusch. "
                f"Du vælger stilart og skriver din egen tekst – fakta udfylder editoren.</p>{note}"
                f"<h2>Fakta om {w['subj'][0].lower() + w['subj'][1:]} på plakaten</h2>{facts_html(i, l)}{fun}"
                f"<h2>Syv stilarter</h2><p>Faktaplakat er en klassisk planche med {w['df']} og faktabokse. Skoleplanche ligner en gammel skoleplanche med to billeder, "
                f"og Felthåndbog har en månedsrække og en målestreg, der viser størrelsen. Minimal lader navnet fylde, og i Naturlig størrelse tegnes {w['df']} i sin rigtige størrelse "
                f"eller i målestok med en lineal under. Yndlingsdyret er lavet til børneværelset med et farverigt billede og tre fakta med symboler, og Stregtegning er en ren tuschtegning.</p>"
                f"<h2>Din egen tekst</h2><p>Navnet og fakta udfylder editoren, og de følger med, når du skifter stilart. Overskrifter, navne, steder og datoer skriver du selv, "
                f"for eksempel {w['ex']} eller Elsas yndlingsdyr, og du ser hele tiden, hvordan plakaten bliver.</p>"
                f"<h2>40 arter at vælge imellem</h2><p>Vil du hellere have en anden art? I editoren kan du skifte til en af 40 arter – pattedyr, fugle, fisk, insekter og blomster. "
                f"Du finder dem alle under {link}.</p>"
                f"<h2>{gh}</h2><p>{GIFT[grp][l]} {MATERIALS[l]}</p>")
    if l == "fi":
        return (f"<p>{w['fav']} Faktajulisteella lajista tulee persoonallinen juliste, jossa on nimi, tieteellinen nimi ja faktat, piirrettynä vesiväreillä ja tussilla. "
                f"Valitset tyylin ja kirjoitat oman tekstisi – editori täyttää faktat.</p>{note}"
                f"<h2>Faktat julisteessa: {name}</h2>{facts_html(i, l)}{fun}"
                f"<h2>Seitsemän tyyliä</h2><p>Faktajuliste on klassinen opetustaulu, jossa on laji ja faktaruudut. Koulutaulu muistuttaa vanhaa koulun opetustaulua, jossa lajista on kaksi kuvaa, "
                f"ja Kenttäoppaassa on kuukausirivi ja mittajana, joka näyttää koon. Minimalistinen antaa nimelle tilaa, ja Luonnollinen koko -tyylissä laji piirretään todelliseen kokoonsa "
                f"tai mittakaavaan viivaimen kanssa. Lempieläin on tehty lastenhuoneeseen värikkäällä kuvalla ja kolmella symbolein merkityllä faktalla, ja Viivapiirros on pelkistetty tussipiirros.</p>"
                f"<h2>Oma tekstisi</h2><p>Editori täyttää nimen ja faktat, ja ne säilyvät, kun vaihdat tyyliä. Otsikot, nimet, paikat ja päivämäärät kirjoitat itse, "
                f"esimerkiksi {w['ex']} tai Elsan lempieläin, ja näet koko ajan, millainen taulusta tulee.</p>"
                f"<h2>40 lajia</h2><p>Haluatko mieluummin jonkin toisen lajin? Editorissa voit vaihtaa mihin tahansa 40 lajista – nisäkkäisiin, lintuihin, kaloihin, hyönteisiin ja kukkiin. "
                f"Löydät ne kaikki tuotteesta {link}.</p>"
                f"<h2>{gh}</h2><p>{GIFT[grp][l]} {MATERIALS[l]}</p>")
    if l == "de":
        return (f"<p>{w['fav']} Mit dem Natur-Steckbrief wird {w['df']} zu einem persönlichen Poster mit Namen, lateinischem Namen und Fakten, gezeichnet in Aquarell und Tusche. "
                f"Du wählst den Stil und schreibst deinen eigenen Text – die Fakten trägt der Editor ein.</p>{note}"
                f"<h2>Steckbrief: {name}</h2>{facts_html(i, l)}{fun}"
                f"<h2>Sieben Stile</h2><p>Steckbrief ist eine klassische Tafel mit der Art und Faktenfeldern. Schulwandbild sieht aus wie eine alte Schulwandtafel mit zwei Abbildungen, "
                f"und Naturführer hat eine Monatsleiste und einen Maßstab, der die Größe zeigt. Minimal stellt den Namen in den Mittelpunkt, und in Lebensgröße wird die Art in ihrer echten Größe "
                f"oder im Maßstab gezeichnet, mit einem Lineal darunter. Lieblingstier ist fürs Kinderzimmer gemacht, mit einem farbenfrohen Bild und drei Fakten mit Symbolen, und Strichzeichnung ist eine klare Tuschezeichnung.</p>"
                f"<h2>Dein eigener Text</h2><p>Namen und Fakten trägt der Editor ein, und sie bleiben erhalten, wenn du den Stil wechselst. Überschriften, Namen, Orte und Daten schreibst du selbst, "
                f"zum Beispiel {w['ex']} oder Elsas Lieblingstier, und du siehst die ganze Zeit, wie dein Bild aussieht.</p>"
                f"<h2>40 Arten zur Auswahl</h2><p>Lieber eine andere Art? Im Editor kannst du zu einer von 40 Arten wechseln – Säugetiere, Vögel, Fische, Insekten und Blumen. "
                f"Alle findest du unter {link}.</p>"
                f"<h2>{gh}</h2><p>{GIFT[grp][l]} {MATERIALS[l]}</p>")
    if l == "fr":
        return (f"<p>{w['fav']} Avec la Fiche nature, {w['df']} devient une affiche personnalisée avec son nom, son nom latin et ses caractéristiques, dessinée à l'aquarelle et à l'encre. "
                f"Vous choisissez le style et écrivez votre propre texte – l'éditeur remplit les informations.</p>{note}"
                f"<h2>Fiche d'identité{NB}: {name}</h2>{facts_html(i, l)}{fun}"
                f"<h2>Sept styles</h2><p>Fiche nature est une planche classique avec l'espèce et des encadrés d'informations. Planche scolaire ressemble à une ancienne planche d'école avec deux illustrations, "
                f"et Guide de terrain comporte une frise des mois et une barre d'échelle qui montre la taille. Minimal met le nom en valeur, et Taille réelle dessine l'espèce à sa vraie taille "
                f"ou à l'échelle, avec une règle en dessous. Animal préféré est pensé pour la chambre d'enfant, avec une illustration colorée et trois informations accompagnées de symboles, "
                f"et Dessin au trait est un dessin épuré à l'encre.</p>"
                f"<h2>Votre propre texte</h2><p>L'éditeur remplit le nom et les informations, et ils sont conservés quand vous changez de style. Les titres, prénoms, lieux et dates sont à écrire "
                f"vous-même, par exemple {w['ex']} ou L'animal préféré d'Elsa, et vous voyez le résultat à tout moment.</p>"
                f"<h2>40 espèces au choix</h2><p>Vous préférez une autre espèce{NB}? Dans l'éditeur, vous pouvez passer à l'une des 40 espèces – mammifères, oiseaux, poissons, insectes et fleurs. "
                f"Retrouvez-les toutes sur {link}.</p>"
                f"<h2>{gh}</h2><p>{GIFT[grp][l]} {MATERIALS[l]}</p>")


def content(i, l):
    w = SP[i][l]
    return dict(title=TITLE[l](w), meta_title=META_TITLE[l](w), meta_description=META_DESC[l](w), intro=INTRO[l](w), body=body(i, l))


if __name__ == "__main__":
    for i in SP:
        for l in LANGS:
            c = content(i, l)
            print(i, l, len(c["title"]), len(c["meta_title"]), len(c["meta_description"]), "|", c["title"], "|", c["meta_title"])

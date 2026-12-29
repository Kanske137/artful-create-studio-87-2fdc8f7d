# Texterna till sidan "Skriv ditt namn med grundämnen".
import json, html, re, sys
sys.path.insert(0,'/home/claude/utat/namn')
from rakna import alla, vikt, E, S
KAT=dict(alkali='a',alkaline='b',transition='c',post='d',metalloid='e',nonmetal='f',halogen='g',noble='h',lanthanide='i',actinide='j',unknown='k')
def massa(e):
    if e.get('massNumber'): return '[%d]'%e['massNumber']
    return ('%g'%round(e['weight'],3)) if e['weight']<1000 else str(e['weight'])
AMNEN=';'.join('|'.join((e['symbol'],e['names']['sv'],massa(e),KAT[e['category']])) for e in E)
TESTADE=re.search(r"NAMN='''(.*?)'''",open('/home/claude/utat/namn/testlista.txt',encoding='utf-8').read(),re.S).group(1).split()
VISAS='''Agnes Agneta Alba Albin Ali Alice Alina Allan Alvar Alvin Alvina Amina Amir Arne Aron Asta Barbro Benita Benny Bernice Berta Birger Bo Bosse Bruno Carin Carina Carolina Caroline Casper Catarina Celine Claes Clara Colin Conny Eric Erica Erik Erin Filip Filippa Finn Fiona Frank Frans Fritiof Hampus Ina Ines Inga Ingeborg Ingela Irene Iris Iselin Ivar Karin Karolina Katarina Kerstin Kira Klara Klas Kristin Kristina Lara Lasse Laura Liam Lina Linn Linus Lisbeth Liv Luca Lucas Lukas Luna Mona Monica Neo Nicklas Niclas Nicolas Nicole Nikita Niklas Nina Nora Ola Oliver Oscar Oskar Otis Pascal Paula Per Philip Rasmus Rebecca Rune Ruth Sam Samir Samira Seth Silas Simon Simone Siri Siv Sten Stina Sune Sverker Tage Tina Tindra Ulrik Uno Verner Veronica Vigdis Viola Vivi Yasin Yusuf Yvonne'''.split()
FEL=[n for n in VISAS if not alla(n)]
BORT='Alvina Benita Berta Bernice Birger Bosse Catarina Celine Claes Colin Conny Erin Fiona Fritiof Ingela Iselin Kira Lara Lasse Lisbeth Niclas Nicklas Nikita Otis Pascal Philip Samir Silas Simone Sten Sverker Verner Vigdis Yasin Alina Carolina Karolina Agneta'.split()
VISAS=[n for n in VISAS if alla(n) and n not in BORT]
FLICKOR='Vera Astrid Olivia Alice Elsa Alma Freja Selma Ella Alba'.split()
POJKAR='Noah Hugo Liam Nils Alfred August Oliver William Leo Otto'.split()

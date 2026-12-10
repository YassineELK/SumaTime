from pathlib import Path
from xml.sax.saxutils import escape
import json, sys
from reportlab.platypus import SimpleDocTemplate, Paragraph, Table, TableStyle, PageBreak, Spacer, KeepTogether
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.colors import HexColor, white, toColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.graphics.shapes import Drawing, Rect, String, Line, Circle, PolyLine
from pypdf import PdfReader

base=Path(__file__).parent
data=json.loads((base/'content.json').read_text(encoding='utf-8'))
out=Path(sys.argv[1]) if len(sys.argv)>1 else base
out.mkdir(parents=True,exist_ok=True)
windows=Path('C:/Windows/Fonts')
linux=Path('/usr/share/fonts/truetype/liberation')
for name,wf,lf in [('Arial','arial.ttf','LiberationSans-Regular.ttf'),('Arial-Bold','arialbd.ttf','LiberationSans-Bold.ttf'),('Arial-Italic','ariali.ttf','LiberationSans-Italic.ttf')]:
 pdfmetrics.registerFont(TTFont(name,str(windows/wf if (windows/wf).exists() else linux/lf)))
NAVY='#11283f'; BLUE='#007fa8'; CYAN='#29a7df'; MUTED='#617184'; LINE='#dce5eb'; BG='#f3f6f9'; RED='#b84b41'; AMBER='#936113'
def col(c):return toColor(c)
styles={
 'p':ParagraphStyle('normal',fontName='Arial',fontSize=10.3,leading=14,spaceAfter=7,textColor=col(NAVY)),
 'title':ParagraphStyle('title',fontName='Arial-Bold',fontSize=26,leading=31,spaceAfter=13,textColor=col(NAVY)),
 'subtitle':ParagraphStyle('sub',fontName='Arial',fontSize=11,leading=15,spaceAfter=12,textColor=col(BLUE)),
 'h1':ParagraphStyle('h1',fontName='Arial-Bold',fontSize=18.5,leading=23,spaceAfter=12,keepWithNext=True,textColor=col(NAVY)),
 'h':ParagraphStyle('h2',fontName='Arial-Bold',fontSize=12,leading=16,spaceAfter=5,spaceBefore=8,keepWithNext=True,textColor=col(NAVY)),
 'caption':ParagraphStyle('caption',fontName='Arial-Italic',fontSize=8.8,leading=11.6,spaceAfter=8,textColor=col(MUTED)),
 'cell':ParagraphStyle('cell',fontName='Arial',fontSize=9.2,leading=11.8,textColor=col(NAVY)),
 'th':ParagraphStyle('th',fontName='Arial-Bold',fontSize=9.4,leading=12.3,textColor=white),
}
def clean(t):return escape(t.replace('\u2014','-').replace('\u2013','-')).replace('\n','<br/>')
def mock(kind):
 W,H=1000,620; g=Drawing(W,H)
 def box(x,y,w,h,fill='white',stroke=LINE,r=12):g.add(Rect(x,y,w,h,rx=r,ry=r,fillColor=col(fill),strokeColor=col(stroke),strokeWidth=1))
 def text(x,y,t,size=16,c=NAVY,b=False):g.add(String(x,y,t,fontName='Arial-Bold' if b else 'Arial',fontSize=size,fillColor=col(c)))
 def line(x1,y1,x2,y2,c=LINE,width=1,dash=None):
  o=Line(x1,y1,x2,y2,strokeColor=col(c),strokeWidth=width)
  if dash:o.strokeDashArray=dash
  g.add(o)
 box(0,0,W,H,BG,BG,0)
 text(24,588,'SumaTime',23,BLUE,True)
 text(755,590,'MAQUETTE ILLUSTRATIVE',12,MUTED)
 if kind=='contract':
  text(24,548,'ARRG',32,NAVY,True); text(24,520,'Contrat - support et projets - périodes configurables',16,MUTED)
  text(24,491,'Repère : 100 k€ sur 4 ans / plafond provisoire : ~143 k€',15,MUTED)
  cards=[('Plafond global','~143 000 €','À confirmer',NAVY),('Consommé','45 000 €','Réalisé fictif',NAVY),('Restant aujourd’hui','98 000 €','Avant travail futur',NAVY),('Prévision finale','115 000 €','+15 k€ au repère',AMBER)]
 elif kind=='project':
  text(24,548,'Projet : Migration infrastructure',29,NAVY,True); text(24,520,'ARRG / contrat client / en cours / dates libres',16,MUTED)
  text(24,491,'Vue réservée au pilotage - données fictives',15,MUTED)
  cards=[('Objectif projet','10 000 €','Allocation au contrat',NAVY),('Réalisé','2 000 €','Prestations liées',NAVY),('Reste à faire','8 000 €','Estimation courante',NAVY),('Prévision finale','10 000 €','Écart : 0 €',BLUE)]
 else:
  text(24,548,'Mon projet : Migration infrastructure',28,NAVY,True); text(24,520,'Ma contribution / ARRG / en cours',16,MUTED)
  text(24,491,'Vue prestataire - uniquement les heures autorisées',15,MUTED)
  cards=[('Mon objectif','40 h','Défini par le responsable',NAVY),('Mes heures réalisées','16 h','Prestations liées',NAVY),('Mon reste à faire','24 h','Estimation courante',NAVY),('Ma prévision finale','40 h','Écart : 0 h',BLUE)]
 for i,(label,value,sub,c) in enumerate(cards):
  x=24+i*244; box(x,379,230,92); text(x+13,446,label,15,MUTED); text(x+13,411,value,25,c,True); text(x+13,391,sub,11,MUTED)
 if kind=='contract':
  box(24,202,952,158); text(40,336,'De 98 k€ disponibles aujourd’hui à 28 k€ de marge future',19,NAVY,True)
  x0,y0,x1,y1=80,229,920,307
  for v in [0,100,143]:
   y=y0+v/160*(y1-y0); line(x0,y,x1,y,RED if v==143 else ('#d49b3f' if v==100 else LINE)); text(40,y-4,str(v),11,MUTED)
  pts=[(x0,y0),(290,y0+12),(500,y0+22)]; g.add(PolyLine([z for p in pts for z in p],strokeColor=col(CYAN),strokeWidth=3))
  line(500,y0+22,x1,y0+115/160*(y1-y0),BLUE,3,[7,5]); text(420,211,'Aujourd’hui',11,MUTED); text(830,211,'Échéance',11,MUTED)
  box(24,27,952,157); text(40,158,'Après support et projets planifiés',18,NAVY,True)
  text(40,127,'Consommé 45 k€ + support futur 40 k€ + projets restants 30 k€ = 115 k€',16)
  text(40,96,'Marge future au plafond : 28 k€ / vigilance au repère : +15 k€',17,AMBER,True)
  text(40,62,'Projets restants : Migration 8 k€ / Autres projets 22 k€ à réaliser',14,MUTED)
  text(40,40,'Recalcul automatique depuis les prestations. Révision des hypothèses au besoin.',13,BLUE)
 elif kind=='project':
  box(24,222,952,138); text(40,332,'Consommation de l’objectif projet',19,NAVY,True)
  box(40,288,917,17,'#e1eaf0','#e1eaf0',6); box(40,288,183,17,CYAN,CYAN,6)
  text(40,261,'Réalisé : 20 % du budget / ce n’est pas le taux de travail terminé',15,MUTED)
  text(40,238,'2 k€ consommés + 8 k€ restants = 10 k€ prévus, sans double compte',15,BLUE,True)
  box(24,27,952,177); text(40,177,'Impact sur le contrat et prestations associées',18,NAVY,True)
  text(40,145,'Déjà consommé dans le contrat : 2 000 € / encore prévu : 8 000 €',16)
  text(40,113,'Prestations et tickets / objectifs d’heures par prestataire / historique',15,MUTED)
  box(40,47,300,42,'#e7f5fc','#b9e1f4'); text(56,62,'Voir les prestations',16,BLUE,True)
  box(360,47,350,42,'#e7f5fc','#b9e1f4'); text(376,62,'Réviser les estimations',16,BLUE,True)
 else:
  box(24,222,952,138); text(40,332,'Mon objectif d’heures : 40 % consommés',19,NAVY,True)
  box(40,288,917,17,'#e1eaf0','#e1eaf0',6); box(40,288,367,17,CYAN,CYAN,6)
  text(40,261,'16 h réalisées / 24 h estimées à venir / 40 h prévues au total',16)
  text(40,238,'Consommation du temps prévu, sans déduire un pourcentage de travail terminé.',14,MUTED)
  box(24,27,952,177); text(40,177,'Mes prestations et mon reste à faire',18,NAVY,True)
  text(40,145,'Tickets, dates et heures de mes interventions sur ce projet',16)
  text(40,113,'Synthèse d’équipe en heures : disponible seulement si autorisée',14,MUTED)
  box(40,47,270,42,'#e7f5fc','#b9e1f4'); text(56,62,'Mes prestations',16,BLUE,True)
  box(330,47,340,42,'#e7f5fc','#b9e1f4'); text(346,62,'Réviser mon reste à faire',16,BLUE,True)
 g.scale(.493,.493); g.width=W*.493; g.height=H*.493
 return g

flow=[]
for i,page in enumerate(data['pages']):
 if i:flow.append(PageBreak())
 flow.append(Paragraph('CADRAGE FONCTIONNEL - VERSION 0.2' if page.get('cover') else f'{i+1:02d} / CAHIER DES CHARGES',styles['subtitle']))
 flow.append(Paragraph(clean(page['title']),styles['title' if page.get('cover') else 'h1']))
 for b in page['blocks']:
  typ=b['type']
  if typ=='mock':flow.append(mock(b['name']));flow.append(Spacer(1,7))
  elif typ=='table':
   rows=[[Paragraph(clean(v),styles['th']) for v in b['headers']]]+[[Paragraph(clean(v),styles['cell']) for v in row] for row in b['rows']]
   t=Table(rows,colWidths=[155,338],repeatRows=1,hAlign='LEFT')
   t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),col(NAVY)),('ROWBACKGROUNDS',(0,1),(-1,-1),[col('#f2f6f9'),white]),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),9),('RIGHTPADDING',(0,0),(-1,-1),9),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),('LINEBELOW',(0,0),(-1,-1),.3,col(LINE))]))
   t.spaceAfter=8;flow.append(t)
  else:flow.append(Paragraph(clean(b['text']),styles[typ]))
def chrome(c,doc):
 c.saveState();c.setFillColor(col(BLUE));c.setFont('Arial-Bold',8);c.drawString(51,810,'SUMATIME   /   BUDGETS ET PROJETS')
 c.setStrokeColor(col(LINE));c.line(51,799,544,799)
 c.setFillColor(col(MUTED));c.setFont('Arial',8);c.drawString(51,31,'Cahier des charges v0.2 - 10 décembre 2026 - À valider avant développement');c.drawRightString(544,31,str(doc.page));c.restoreState()
pdf=out/'SumaTime-cahier-des-charges-budgets-v0.2.pdf'
SimpleDocTemplate(str(pdf),pagesize=A4,leftMargin=51,rightMargin=51,topMargin=58,bottomMargin=51,title=data['title'],author='Sumatoni').build(flow,onFirstPage=chrome,onLaterPages=chrome)
r=PdfReader(str(pdf));print('Pages:',len(r.pages))
for i,p in enumerate(r.pages): print(i+1,len(p.extract_text()),' / '.join(p.extract_text().split('\n')[3:5]))
print(pdf.resolve())

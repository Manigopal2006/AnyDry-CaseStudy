"""Render the proposal and decision document from their Markdown sources."""
from pathlib import Path
from xml.sax.saxutils import escape
import re
from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Preformatted
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT = Path(__file__).resolve().parent
OUT = ROOT / 'output' / 'pdf'
OUT.mkdir(parents=True, exist_ok=True)
for name, file in [('Arial', 'Arial.ttf'), ('ArialBold', 'Arial Bold.ttf')]:
    pdfmetrics.registerFont(TTFont(name, '/System/Library/Fonts/Supplemental/' + file))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='ArialBold')
ink = colors.HexColor('#18372f')
green = colors.HexColor('#17614f')
muted = colors.HexColor('#52665f')
line = colors.HexColor('#ccd9d0')
styles = {
    'body': ParagraphStyle('body', fontName='Arial', fontSize=10.5, leading=13.5, textColor=ink, spaceAfter=5),
    'title': ParagraphStyle('title', fontName='ArialBold', fontSize=25, leading=30, textColor=ink, spaceAfter=12),
    'h2': ParagraphStyle('h2', fontName='ArialBold', fontSize=16, leading=20, textColor=green, spaceBefore=12, spaceAfter=7, keepWithNext=True),
    'h3': ParagraphStyle('h3', fontName='ArialBold', fontSize=12, leading=16, textColor=green, spaceBefore=8, spaceAfter=5, keepWithNext=True),
    'cell': ParagraphStyle('cell', fontName='Arial', fontSize=9, leading=12, textColor=ink),
    'code': ParagraphStyle('code', fontName='Courier', fontSize=9, leading=13, textColor=green, backColor=colors.HexColor('#e8f2eb'), borderPadding=8, spaceAfter=12),
}
def inline(text):
    text = escape(text)
    text = re.sub(r'\[([^\]]+)\]\(([^)]+)\)', lambda m: '<link href="' + m.group(2).replace('"','&quot;') + '" color="#17614f">' + m.group(1) + '</link>', text)
    return re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', text)
def cells(row):
    return [v.strip() for v in row.strip().strip('|').split('|')]
def render(source, target):
    lines = (ROOT / source).read_text().splitlines()
    flow = []
    i = 0
    while i < len(lines):
        s = lines[i].strip()
        if not s:
            i += 1
            continue
        if s.startswith('```'):
            block = []
            i += 1
            while i < len(lines) and not lines[i].strip().startswith('```'):
                block.append(lines[i]); i += 1
            flow.append(Preformatted('\n'.join(block), styles['code']))
        elif s.startswith('|') and i + 1 < len(lines) and re.match(r'^\s*\|?[ :|-]+\|', lines[i+1]):
            rows = [cells(s)]
            i += 2
            while i < len(lines) and lines[i].strip().startswith('|'):
                rows.append(cells(lines[i])); i += 1
            i -= 1
            width = (A4[0] - 90) / len(rows[0])
            table = Table([[Paragraph(inline(c), styles['cell']) for c in row] for row in rows],
                          colWidths=[width] * len(rows[0]), repeatRows=1, hAlign='LEFT')
            table.setStyle(TableStyle([
                ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#e8f2eb')),
                ('VALIGN',(0,0),(-1,-1),'TOP'), ('LINEBELOW',(0,0),(-1,0),0.8,line),
                ('LINEBELOW',(0,1),(-1,-1),0.35,line),
                ('LEFTPADDING',(0,0),(-1,-1),7), ('RIGHTPADDING',(0,0),(-1,-1),7),
                ('TOPPADDING',(0,0),(-1,-1),6), ('BOTTOMPADDING',(0,0),(-1,-1),6)]))
            flow.extend([table, Spacer(1,10)])
        elif s.startswith('#'):
            level = len(s) - len(s.lstrip('#'))
            flow.append(Paragraph(inline(s[level:].strip()), styles['title' if level == 1 else 'h2' if level == 2 else 'h3']))
        else:
            match = re.match(r'^(\d+\.)\s+(.*)', s)
            if match:
                flow.append(Paragraph(inline(match.group(1) + ' ' + match.group(2)), styles['body']))
            else:
                paragraph = [s]
                while i + 1 < len(lines) and lines[i+1].strip() and not lines[i+1].strip().startswith(('#','|','```')) and not re.match(r'^\d+\.\s',lines[i+1].strip()):
                    i += 1; paragraph.append(lines[i].strip())
                flow.append(Paragraph(inline(' '.join(paragraph)), styles['body']))
        i += 1
    def decorate(c, doc):
        c.setFillColor(green); c.rect(0,A4[1]-5,A4[0],5,fill=1,stroke=0)
        c.setStrokeColor(line); c.line(45,35,A4[0]-45,35)
        c.setFont('Arial',8); c.setFillColor(muted)
        c.drawString(45,22,'AnyDry  |  Founder’s Office case study')
        c.drawRightString(A4[0]-45,22,str(doc.page))
    doc = SimpleDocTemplate(str(OUT / target), pagesize=A4, leftMargin=45, rightMargin=45,
                            topMargin=32, bottomMargin=48, title=target.replace('.pdf',''))
    doc.build(flow, onFirstPage=decorate, onLaterPages=decorate)
render('README.md', 'AnyDry_Proposal.pdf')
render('DECISION.md', 'AnyDry_Decision.pdf')

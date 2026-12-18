"""Generate fictitious document fixtures outside the source tree."""
from pathlib import Path
import sys
from PIL import Image, ImageDraw
from docx import Document
from docx.shared import Inches as WordInches
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

def main(target):
    target.mkdir(parents=True, exist_ok=True)
    art = Image.new('RGB', (340, 172), '#125655')
    draw = ImageDraw.Draw(art)
    for n, h in enumerate([45, 90, 75, 120]):
        x = 16 + 80*n
        draw.rectangle((x,150-h,x+60,150), fill='#74efdf')
    art.save(target/'example.png')
    doc = Document()
    doc.add_heading('Field notebook', 0)
    doc.add_picture(str(target/'example.png'),width=WordInches(4))
    table = doc.add_table(rows=2, cols=2)
    table.style = 'Table Grid'
    for cell, text in zip(table._cells, ['Site', 'Observations', 'East', 'Example']):
        cell.text = text
    doc.add_page_break()
    doc.add_heading('Appendix', 1)
    doc.add_paragraph('Page two with an explicit page break.')
    doc.save(target/'example.docx')
    deck = Presentation()
    for i, title in enumerate(['Study overview','A second slide']):
        slide = deck.slides.add_slide(deck.slide_layouts[6])
        fill = slide.background.fill
        fill.solid()
        fill.fore_color.rgb = RGBColor(18, 43, 66) if not i else RGBColor(126, 36, 56)
        label = slide.shapes.add_textbox(Inches(1), Inches(.7), Inches(8), Inches(1))
        run = label.text_frame.paragraphs[0].add_run()
        run.text, run.font.size, run.font.bold = title, Pt(39), True
        run.font.color.rgb = RGBColor(255,255,255)
        slide.shapes.add_picture(str(target/'example.png'), Inches(1), Inches(2), width=Inches(7))
    deck.save(target/'example.pptx')
    art.save(target/'example.pdf', save_all=True, append_images=[Image.new('RGB',(340,172),'red')])
    (target/'damaged.docx').write_bytes(b'Not a document')

if __name__ == '__main__':
    main(Path(sys.argv[1]))

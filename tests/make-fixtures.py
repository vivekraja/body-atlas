"""Write fictional test fixtures into tests/fixtures using only the Python standard library.

Every name and value is invented. The PDFs place each text fragment at its own coordinates and
store the fragments column by column, so the app has to rebuild rows from positions.
"""
import struct
import zlib
from pathlib import Path

# (x, y, size, bold, text). The origin is the lower-left corner of an A4 page.
LAYOUT = [
    (60, 800, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 770, 11, True, 'FICTIONAL HAEMATOLOGY PANEL'), (400, 770, 10, False, '21 May 2024'),
    (60, 745, 10, True, 'Test'), (260, 745, 10, True, 'Result'), (400, 745, 10, True, 'Reference Interval'),
    (60, 720, 10, False, 'Zorbium'), (260, 720, 10, False, '14.1'), (320, 720, 10, False, 'g/dL'), (400, 720, 10, False, '12.0 - 16.0'),
    (60, 700, 10, False, 'Quillate count'), (260, 700, 10, False, '110'), (320, 700, 10, False, '10^3/uL'), (400, 700, 10, False, '150 - 450'), (500, 700, 10, False, 'L'),
    (60, 680, 10, False, 'Vexin'), (260, 680, 10, False, '5.2'), (320, 680, 10, False, 'mmol/L'),
    (400, 686, 8, False, 'Male : 4.0 - 6.0'), (400, 674, 8, False, 'Female : 3.5 - 5.5'),
    (60, 650, 11, True, 'FICTIONAL LIPID PANEL'), (400, 650, 10, False, 'May 21, 2024'),
    (60, 630, 10, False, 'Plim'), (260, 630, 10, False, '6.4'), (320, 630, 10, False, 'mg/dL'), (400, 630, 10, False, '1.0 - 5.5'), (500, 630, 10, False, 'H'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

QUALIFIER = [
    (60, 800, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 760, 10, True, 'Test'), (260, 760, 10, True, 'Result'), (400, 760, 10, True, 'Reference Interval'),
    (60, 730, 10, False, 'Marker A'), (103, 732, 6, False, '(17-XY)'), (260, 730, 10, False, '3.2'), (320, 730, 10, False, 'mg/L'), (400, 728, 8, False, '20 - 80'),
    (60, 706, 10, False, 'Marker B5'), (260, 706, 10, False, '110.0'), (320, 706, 10, False, 'mg/L'), (400, 704, 8, False, '90 - 500'),
    (60, 682, 10, False, 'Marker C (9-2)'), (260, 682, 10, False, '7.0'), (320, 682, 10, False, 'U/L'), (400, 677, 8, False, '2 - 9'),
    (60, 658, 10, False, 'Marker D'), (260, 658, 10, False, '4.0'), (320, 658, 10, False, 'U/L'), (400, 658, 10, False, '1 - 6'),
    (60, 634, 10, False, 'Marker E with a very long descriptive name (17-XY)'), (260, 634, 10, False, '3.2'), (320, 634, 10, False, 'mg/L'), (400, 634, 10, False, '20 - 80'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

TRENDS = [
    (60, 810, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 785, 11, True, 'FICTIONAL ENDOCRINE PANEL'), (400, 785, 10, False, '21 May 2024'),
    (60, 760, 10, True, 'Test Name'), (230, 760, 10, True, 'Result'), (340, 760, 10, True, 'Bio. Ref. Interval'), (440, 760, 10, True, 'Trends (For last three tests)'),
    (60, 730, 10, False, 'Marker A (17-XY)'), (230, 730, 10, False, '3.2'), (259, 730, 10, False, 'mg/L'), (340, 730, 10, False, '20 - 80'),
    (60, 706, 10, False, 'Marker B5'), (230, 706, 10, False, '110.0'), (259, 706, 10, False, 'mg/L'), (340, 706, 10, False, '90 - 500'),
    (60, 682, 11, True, 'FICTIONAL VITAMIN PANEL'), (400, 682, 10, False, 'Reported 21/05/2024'),
    (60, 658, 10, False, 'Marker C'), (230, 658, 10, False, '7.0'), (259, 658, 10, False, 'U/L'), (440, 658, 10, False, '6.5'),
    (60, 634, 10, False, 'Marker D'), (230, 634, 10, False, '4.0'), (259, 634, 10, False, 'U/L'), (340, 634, 10, False, '< 9'),
    (60, 610, 10, False, 'Marker E (25-XY)'), (230, 610, 10, False, '3.2'), (259, 610, 10, False, 'mg/L'), (340, 610, 10, False, '20 - 80'),
    (440, 610, 10, False, '3.0'), (470, 610, 10, False, '2.9'), (500, 610, 10, False, '3.1'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

# Bracketed reference intervals in a table that does have a unit heading.
BRACKETS = [
    (60, 800, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 760, 10, True, 'Test'), (230, 760, 10, True, 'Result'), (300, 760, 10, True, 'Unit'), (380, 760, 10, True, 'Reference Range'),
    (60, 730, 10, False, 'Marker F'), (230, 730, 10, False, '3.2'), (300, 730, 10, False, 'mg/L'), (380, 730, 10, False, '(20 - 80)'),
    (60, 706, 10, False, 'Marker G'), (230, 706, 10, False, '45'), (300, 706, 10, False, 'mg/L'), (380, 706, 10, False, '[20 - 80]'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

# Three pages. Page 1 has column headings. Page 2 continues with no headings of its own and holds
# earlier readings after one reference. Page 3 has a trailing flag heading, with one flag printed
# before the unit. Each page carries invented report furniture that must not become a result.
MULTI_1 = [
    (60, 810, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 785, 11, True, 'FICTIONAL CHEMISTRY PANEL'), (400, 785, 10, False, '21 May 2024'),
    (60, 760, 10, True, 'Test Name'), (230, 760, 10, True, 'Result'), (300, 760, 10, True, 'Unit'), (380, 760, 10, True, 'Bio. Ref. Interval'),
    (60, 730, 10, False, 'Marker A (17-XY)'), (230, 730, 10, False, '3.2'), (300, 730, 10, False, 'mg/L'), (380, 730, 10, False, '20 - 80'),
    (60, 706, 10, False, 'Marker D'), (230, 706, 10, False, '150'), (300, 706, 10, False, 'mg/dL'), (380, 706, 10, False, '< 200'),
    (60, 682, 10, False, 'Marker L'), (230, 682, 10, False, '35'), (300, 682, 10, False, 'U/L'), (380, 682, 10, False, 'Up to 40'),
    (60, 70, 9, False, 'Reg. No. 12345'), (60, 40, 9, False, 'Page 1 of 3'),
]
MULTI_2 = [
    (60, 730, 10, False, 'Marker B5'), (230, 730, 10, False, '110.0'), (300, 730, 10, False, 'mg/L'), (380, 730, 10, False, '90 - 500'),
    (60, 706, 10, False, 'Marker E (25-XY)'), (230, 706, 10, False, '3.2'), (300, 706, 10, False, 'mg/L'), (380, 706, 10, False, '20 - 80'), (470, 706, 10, False, '3.0'), (500, 706, 10, False, '2.9'),
    (60, 682, 10, False, 'Marker W'), (230, 682, 10, False, '6.0'),
    (60, 658, 10, False, 'Urine tint'), (230, 658, 10, False, 'Pale yellow'),
    (60, 70, 9, False, 'Bill No 5678'), (60, 40, 9, False, 'Page 2 of 3'),
]
MULTI_3 = [
    (60, 760, 10, True, 'Test'), (230, 760, 10, True, 'Result'), (300, 760, 10, True, 'Unit'), (380, 760, 10, True, 'Reference Range'), (500, 760, 10, True, 'Flag'),
    (60, 730, 10, False, 'Marker Y'), (230, 730, 10, False, '7.8'), (300, 730, 10, False, 'mmol/L'), (380, 730, 10, False, '3.5 - 5.0'), (500, 730, 10, False, 'Critical High'),
    (60, 706, 10, False, 'Marker J'), (230, 706, 10, False, '3.2'), (265, 706, 10, False, 'L'), (300, 706, 10, False, 'mg/L'), (380, 706, 10, False, '20 - 80'),
    (60, 682, 10, False, 'Marker R'), (230, 682, 10, False, 'Negative'), (380, 682, 10, False, 'Negative'),
    (60, 70, 9, False, '*** End of Report ***'), (60, 40, 9, False, 'Page 3 of 3'),
]

# Interpretive reference bands printed under the reference column, a blood group and report
# furniture. Band lines and furniture must never become results.
BANDS = [
    (60, 810, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 785, 11, True, 'FICTIONAL METABOLIC PANEL'),
    (60, 770, 8, False, 'SIN No : 12345678'), (300, 770, 8, False, 'Instrument : Example Analyzer 6000'),
    (60, 750, 10, True, 'Test Name'), (250, 750, 10, True, 'Result'), (310, 750, 10, True, 'Unit'), (380, 750, 10, True, 'Bio. Ref. Interval'),
    (60, 725, 10, False, 'Glycated marker (HbZ)'), (250, 725, 10, False, '5.4'), (310, 725, 10, False, '%'), (380, 725, 10, False, 'Non-diabetic: < 5.7'),
    (380, 711, 10, False, 'Pre-diabetic: 5.7 - 6.4'),
    (380, 697, 10, False, 'Diabetic: >= 6.5'),
    (60, 672, 10, False, 'Total lipid marker'), (250, 672, 10, False, '182'), (310, 672, 10, False, 'mg/dL'), (380, 672, 10, False, 'Desirable: < 200'),
    (380, 658, 10, False, 'Borderline High: 200 - 239'),
    (380, 644, 10, False, 'High: >= 240'),
    (60, 619, 10, False, 'Vitamin marker (25-XY)'), (250, 619, 10, False, '22.4'), (310, 619, 10, False, 'ng/mL'), (380, 619, 10, False, 'Deficiency: < 20'),
    (380, 605, 10, False, 'Insufficiency: 20 - 30'),
    (380, 591, 10, False, 'Sufficiency: 30 - 100'),
    (60, 566, 10, False, 'Hormone marker'), (250, 566, 10, False, '1.8'), (310, 566, 10, False, 'mIU/L'), (380, 566, 10, False, '0.35 - 5.50'),
    (380, 552, 10, False, '1st Trimester: 0.1 - 2.5'),
    (380, 538, 10, False, '2nd Trimester: 0.2 - 3.0'),
    (60, 513, 10, False, 'Blood Group'), (250, 513, 10, False, 'B Positive'),
    (60, 488, 10, False, 'Quillate count'), (250, 488, 10, False, '240'), (310, 488, 10, False, '10^3/uL'), (380, 488, 10, False, '150 - 410'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

PDFS = {'layout.pdf': [LAYOUT], 'qualifier.pdf': [QUALIFIER], 'trends.pdf': [TRENDS], 'brackets.pdf': [BRACKETS], 'multipage.pdf': [MULTI_1, MULTI_2, MULTI_3], 'bands.pdf': [BANDS]}


def pdf(pages):
    def content(items):
        ordered = sorted(items, key=lambda item: (item[0], -item[1]))
        return '\n'.join(
            'BT\n1 0 0 1 %d %d Tm\n/%s %d Tf <%s> Tj\nET' % (x, y, 'hebo' if bold else 'helv', size, text.encode('ascii').hex())
            for x, y, size, bold, text in ordered
        ).encode('ascii')

    kids = ' '.join('%d 0 R' % (5 + 2 * i) for i in range(len(pages)))
    objects = [
        b'<</Type/Catalog/Pages 2 0 R>>',
        ('<</Type/Pages/Count %d/Kids[%s]>>' % (len(pages), kids)).encode('ascii'),
        b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
        b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>',
    ]
    for i, items in enumerate(pages):
        stream = content(items)
        objects.append(('<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<</Font<</helv 3 0 R/hebo 4 0 R>>>>/Contents %d 0 R>>' % (6 + 2 * i)).encode('ascii'))
        objects.append(b'<</Length %d>>\nstream\n' % len(stream) + stream + b'\nendstream')
    out = bytearray(b'%PDF-1.4\n')
    offsets = []
    for number, body in enumerate(objects, 1):
        offsets.append(len(out))
        out += b'%d 0 obj\n' % number + body + b'\nendobj\n'
    xref = len(out)
    out += b'xref\n0 %d\n0000000000 65535 f \n' % (len(objects) + 1)
    for offset in offsets:
        out += b'%010d 00000 n \n' % offset
    out += b'trailer\n<</Size %d/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF\n' % (len(objects) + 1, xref)
    return bytes(out)


def png(width=240, height=120):
    """A plain white image with one dark bar. It carries no text, like a scan."""
    rows = b''.join(b'\x00' + (b'\x20' if 50 <= y < 60 else b'\xff') * width for y in range(height))

    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data) & 0xffffffff)

    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 0, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress(rows)) + chunk(b'IEND', b''))


if __name__ == '__main__':
    folder = Path(__file__).resolve().parent / 'fixtures'
    folder.mkdir(exist_ok=True)
    for name, items in PDFS.items():
        (folder / name).write_bytes(pdf(items))
    (folder / 'scan.png').write_bytes(png())
    for path in sorted(folder.iterdir()):
        print(path.name, path.stat().st_size, 'bytes')

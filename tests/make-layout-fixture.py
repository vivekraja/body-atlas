"""Regenerate tests/layout.pdf and tests/qualifier.pdf with the Python standard library.

Every name and value is fictional. Each page places every text fragment at its own coordinates
and stores the fragments column by column, so a reader has to rebuild the rows from positions.

layout.pdf has two section headings followed by dates, a table whose unit column has no heading,
and one reference printed as two sex-specific lines that sit off the row's baseline.

qualifier.pdf has test names with a parenthesised qualifier such as (17-XY). In one row the
qualifier is a small raised fragment and the reference is set slightly lower in a smaller size.
One reference sits well below its row and must stay unattached. One long name runs into the
result column.
"""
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
    # Raised small qualifier, reference two points lower in a smaller size.
    (60, 730, 10, False, 'Marker A'), (103, 732, 6, False, '(17-XY)'), (260, 730, 10, False, '3.2'), (320, 730, 10, False, 'mg/L'), (400, 728, 8, False, '20 - 80'),
    # Same reference offset without a qualifier.
    (60, 706, 10, False, 'Marker B5'), (260, 706, 10, False, '110.0'), (320, 706, 10, False, 'mg/L'), (400, 704, 8, False, '90 - 500'),
    # Reference five points below its row. It belongs to no row with certainty.
    (60, 682, 10, False, 'Marker C (9-2)'), (260, 682, 10, False, '7.0'), (320, 682, 10, False, 'U/L'), (400, 677, 8, False, '2 - 9'),
    (60, 658, 10, False, 'Marker D'), (260, 658, 10, False, '4.0'), (320, 658, 10, False, 'U/L'), (400, 658, 10, False, '1 - 6'),
    # The name is long enough to run into the result column.
    (60, 634, 10, False, 'Marker E with a very long descriptive name (17-XY)'), (260, 634, 10, False, '3.2'), (320, 634, 10, False, 'mg/L'), (400, 634, 10, False, '20 - 80'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

# Four headings and no unit heading. Readings start at one position and units at another, so a
# short reading leaves a wide gap before its unit and a long reading leaves a narrow one.
TRENDS = [
    (60, 810, 14, True, 'SYNTHETIC DEMO ONLY'),
    (60, 785, 11, True, 'FICTIONAL ENDOCRINE PANEL'), (400, 785, 10, False, '21 May 2024'),
    (60, 760, 10, True, 'Test Name'), (230, 760, 10, True, 'Result'), (340, 760, 10, True, 'Bio. Ref. Interval'), (440, 760, 10, True, 'Trends (For last three tests)'),
    (60, 730, 10, False, 'Marker A (17-XY)'), (230, 730, 10, False, '3.2'), (259, 730, 10, False, 'mg/L'), (340, 730, 10, False, '20 - 80'),
    (60, 706, 10, False, 'Marker B5'), (230, 706, 10, False, '110.0'), (259, 706, 10, False, 'mg/L'), (340, 706, 10, False, '90 - 500'),
    (60, 682, 11, True, 'FICTIONAL VITAMIN PANEL'), (400, 682, 10, False, 'Reported 21/05/2024'),
    # No printed reference. The lone number is an earlier reading and must not become a range.
    (60, 658, 10, False, 'Marker C'), (230, 658, 10, False, '7.0'), (259, 658, 10, False, 'U/L'), (440, 658, 10, False, '6.5'),
    # An inequality could be a reference or an earlier reading. It stays for the reviewer.
    (60, 634, 10, False, 'Marker D'), (230, 634, 10, False, '4.0'), (259, 634, 10, False, 'U/L'), (340, 634, 10, False, '< 9'),
    # Earlier readings after the reference must not replace the current reading.
    (60, 610, 10, False, 'Marker E (25-XY)'), (230, 610, 10, False, '3.2'), (259, 610, 10, False, 'mg/L'), (340, 610, 10, False, '20 - 80'),
    (440, 610, 10, False, '3.0'), (470, 610, 10, False, '2.9'), (500, 610, 10, False, '3.1'),
    (60, 60, 9, False, 'Illustrative arbitrary values for software testing only.'),
]

FIXTURES = {'layout.pdf': LAYOUT, 'qualifier.pdf': QUALIFIER, 'trends.pdf': TRENDS}


def build(items):
    # Column order instead of reading order.
    ordered = sorted(items, key=lambda item: (item[0], -item[1]))
    stream = '\n'.join(
        'BT\n1 0 0 1 %d %d Tm\n/%s %d Tf <%s> Tj\nET' % (x, y, 'hebo' if bold else 'helv', size, text.encode('ascii').hex())
        for x, y, size, bold, text in ordered
    ).encode('ascii')
    objects = [
        b'<</Type/Catalog/Pages 2 0 R>>',
        b'<</Type/Pages/Count 1/Kids[3 0 R]>>',
        b'<</Type/Page/MediaBox[0 0 595 842]/Parent 2 0 R/Resources<</Font<</helv 4 0 R/hebo 5 0 R>>>>/Contents 6 0 R>>',
        b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>',
        b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>',
        b'<</Length %d>>\nstream\n' % len(stream) + stream + b'\nendstream',
    ]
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


if __name__ == '__main__':
    folder = Path(__file__).resolve().parent
    for name, items in FIXTURES.items():
        (folder / name).write_bytes(build(items))
        print(name, (folder / name).stat().st_size, 'bytes')

from PIL import Image
from pathlib import Path
import sys
# Assemble unmodified test captures on a dark inspection sheet.
folder=Path('output/playwright')
cols=int(sys.argv[1])
rows=[int(key) for key in sys.argv[2:]]
w,h=Image.open(folder/'frame-0-0.jpg').size
strip=Image.new('RGB', (cols*(w+2),len(rows)*(h+2)), '#414141')
for j,k in enumerate(rows):
    for i in range(cols):
        with Image.open(folder/f'frame-{k}-{i}.jpg') as f:
            strip.paste(f, (i*(w+2), j*(h+2)))
strip.save(folder/'check.png')

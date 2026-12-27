"""Optional independent scanner test. Install zxing-cpp and Pillow for this test only."""
import json
from pathlib import Path
import random
import string
import subprocess
import zxingcpp
from PIL import Image


def walk():
    r=random.Random(731)
    here=Path(__file__).resolve().parents[1]
    links=['https://passivez.github.io/ZHOU/last-train/classic.html'+tail for tail in [
        '', '?daily=1&date=2026-12-28','?match=987321#vs=3.2.1.42']]
    links += [''.join(r.choices(string.ascii_letters+string.digits,k=n)) for n in range(1,107)]
    proc="const qr=require('./ticket-qr.js'); console.log(JSON.stringify(JSON.parse(process.argv[1]).map(qr.encode)))"
    data=json.loads(subprocess.check_output(['node','-e',proc,json.dumps(links)],cwd=here))
    assert len(data)==len(links)
    for link, rows in zip(links,data):
        assert len(rows)==37 and all(len(row)==37 for row in rows)
        image=Image.new('L',(45,45),255)
        for y,row in enumerate(rows):
            for x,v in enumerate(row):
                if v:
                    image.putpixel((x+4,y+4),0)
        result=zxingcpp.read_barcode(image.resize((270,270),Image.Resampling.NEAREST))
        assert result and result.text==link,link
    print(len(links),'QR symbols independently decoded, lengths 1–106')


if __name__=='__main__':
    walk()

"""Render the A3 audition without changing the active in-game voice manifest."""
from pathlib import Path
p=Path(__file__).resolve().parent/'make.py'
ns={'__file__':str(p)}
exec(compile(p.read_text().split("if '--samples' in sys.argv:")[0],str(p),'exec'),ns)
cfg=dict(voice='af_sky',speed=0.97,fx=['pitch','470','highpass','90','treble','-4.5','lowpass','7200','gain','-n','-4'])
text='Hi! I am Wick! Look! A rabbit! Come on, let us explore!'
ns['render'](text,cfg,p.parent/'samples'/'wick-soft-girl-a3.mp3')
import json
(p.parent/'samples'/'wick-soft-girl-a3.json').write_text(json.dumps({'text':text,**cfg},indent=2)+'\n')
print('A3 sample ready')

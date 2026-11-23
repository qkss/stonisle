"""Strong childlike auditions; does not modify the active game manifest."""
from pathlib import Path
import json
p=Path(__file__).resolve().parent/'make.py'
ns={'__file__':str(p)}
exec(compile(p.read_text().split("if '--samples' in sys.argv:")[0],str(p),'exec'),ns)
text='Hi! I am Wick! Look! A rabbit! Come on, let us explore!'
candidates={
 'wick-child-a4':dict(voice='af_sky',speed=1.03,fx=['pitch','800','highpass','130','treble','-3','lowpass','8200','gain','-n','-4']),
 'wick-child-b4':dict(voice='af_nova',speed=1.05,fx=['pitch','700','highpass','130','treble','-3','lowpass','8200','gain','-n','-4']),
}
for name,cfg in candidates.items():
 ns['render'](text,cfg,p.parent/'samples'/f'{name}.mp3')
 (p.parent/'samples'/f'{name}.json').write_text(json.dumps({'text':text,**cfg},indent=2)+'\n')
 print(name,flush=True)

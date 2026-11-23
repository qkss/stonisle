"""Build approved Wick voice; resume cached clips and publish only a complete manifest."""
import concurrent.futures,hashlib,json,pathlib,subprocess,time,threading
rate_lock=threading.Lock()
last_request=0
def pace():
 global last_request
 with rate_lock:
  time.sleep(max(0,3.1-(time.monotonic()-last_request)))
  last_request=time.monotonic()
HERE=pathlib.Path(__file__).resolve().parent
CFG=dict(model='speech-2.8-hd',voice='lovely_girl',speed=0.95,pitch=0)
TAG='minimax-'+hashlib.sha1(json.dumps(CFG,sort_keys=True).encode()).hexdigest()[:8]
lines=json.loads(subprocess.check_output(['node',str(HERE/'lines.js')]))
(HERE/'lines.json').write_text(json.dumps(lines,ensure_ascii=False,indent=1)+'\n')
old=(HERE/'manifest.js').read_text();backup=HERE/'manifest-before-native-wick.js'
if not backup.exists():backup.write_text(old)
out=HERE/'wick-native';out.mkdir(exist_ok=True)
def duration(p):
 return round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)])),3)
def render(text):
 p=out/(TAG+'-'+hashlib.sha1(text.encode()).hexdigest()[:12]+'.mp3')
 if not p.exists():
  temp=p.with_suffix('.part.mp3')
  for attempt in range(8):
   args=['mmx','speech','synthesize','--text',text,'--out',str(temp),'--non-interactive','--quiet','--output','json']
   for key,val in CFG.items():args.extend(['--'+key,str(val)])
   pace()
   result=subprocess.run(args,capture_output=True,text=True,timeout=120)
   if result.returncode==0 and temp.exists() and duration(temp)>0:
    temp.replace(p);break
   if 'balance' in result.stdout+result.stderr:raise RuntimeError('Insufficient API balance; existing game manifest preserved')
   if attempt==7:raise RuntimeError('Generation failed for '+text+': '+(result.stderr+result.stdout)[-350:])
   time.sleep(65 if 'rate limit' in result.stdout+result.stderr else 3*(attempt+1))
 return text,[str(p.relative_to(HERE)),duration(p)]
entries={}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 futures=[pool.submit(render,t) for t in lines['wick']]
 for f in concurrent.futures.as_completed(futures):
  text,clip=f.result();entries[text]=clip
  print(f'{len(entries)}/{len(futures)} {text}',flush=True)
# Preserve the current narrator and any independently updated manifest fields.
current=json.loads((HERE/'manifest.js').read_text().split('=',1)[1].strip().rstrip(';'))
current['wick']={t:entries[t] for t in lines['wick']}
nextfile=HERE/'manifest.native.next.js'
nextfile.write_text('window.VOICES = '+json.dumps(current,ensure_ascii=False,indent=1)+';\n')
nextfile.replace(HERE/'manifest.js')
(out/'cast.json').write_text(json.dumps(CFG,indent=2)+'\n')
print('Published native Wick:',len(entries),flush=True)

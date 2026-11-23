"""Generate all item/quest speech with the approved Wick voice. Align batches strictly to subtitles."""
import concurrent.futures,hashlib,json,pathlib,re,subprocess,threading,time
HERE=pathlib.Path(__file__).resolve().parent
CFG=dict(model='speech-2.8-hd',voice='lovely_girl',speed=0.95,pitch=0)
TAG='minimax-'+hashlib.sha1(json.dumps(CFG,sort_keys=True).encode()).hexdigest()[:8]
OUT=HERE/'wick-native';OUT.mkdir(exist_ok=True)
BATCH=HERE/'.tts/native-batches';BATCH.mkdir(parents=True,exist_ok=True)
lock=threading.Lock();last=0

def audio_path(t):return OUT/(TAG+'-'+hashlib.sha1(t.encode()).hexdigest()[:12]+'.mp3')
def duration(p):return round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)])),3)
def norm(t):return re.sub(r'[^\w]','',t).lower()
def seconds(s):
 h,m,sec=s.replace(',','.').split(':');return int(h)*3600+int(m)*60+float(sec)
def cues(p):
 result=[]
 for block in p.read_text().strip().split('\n\n'):
  rows=block.splitlines()
  if len(rows)<3:continue
  a,b=rows[1].split(' --> ');result.append((seconds(a),seconds(b),' '.join(rows[2:])))
 return result

def request(text,p):
 global last
 for attempt in range(6):
  with lock:
   time.sleep(max(0,3.2-(time.monotonic()-last)));last=time.monotonic()
  args=['mmx','speech','synthesize','--text',text,'--out',str(p),'--subtitles','--non-interactive','--quiet','--output','json']
  for k,v in CFG.items():args.extend(['--'+k,str(v)])
  r=subprocess.run(args,capture_output=True,text=True,timeout=180)
  if r.returncode==0 and p.exists() and p.with_suffix('.srt').exists():return
  message=r.stdout+r.stderr
  if 'balance' in message:raise RuntimeError('API balance insufficient; manifest unchanged')
  if attempt==5:raise RuntimeError(message[-500:])
  time.sleep(65 if 'rate limit' in message else 5)

def generate(group):
 spoken=[t if t[-1:] in '.!?' else t+'.' for t in group]
 text=' <#0.5#> '.join(spoken)
 raw=BATCH/(hashlib.sha1(text.encode()).hexdigest()+'.mp3')
 if not raw.exists() or not raw.with_suffix('.srt').exists():request(text,raw)
 subs=cues(raw.with_suffix('.srt'));idx=0;ranges=[]
 for t in group:
  expected=norm(t);actual='';start=None;end=0
  while actual!=expected and idx<len(subs):
   a,b,words=subs[idx];idx+=1
   if start is None:start=a
   end=b;actual+=norm(words)
   if not expected.startswith(actual):raise ValueError('Subtitle alignment mismatch: '+t+' / '+actual)
  if actual!=expected:raise ValueError('Incomplete subtitles: '+t)
  ranges.append((t,start,end))
 if idx!=len(subs):raise ValueError('Unexpected extra speech in batch')
 total=duration(raw)
 for i,(t,a,b) in enumerate(ranges):
  p=audio_path(t);temp=p.with_suffix('.part.mp3');start=max(0,a-.035)
  end=min(total,b+.13,ranges[i+1][1]-.08 if i+1<len(ranges) else total)
  subprocess.run(['ffmpeg','-v','error','-y','-i',str(raw),'-ss',str(start),'-t',str(end-start),'-ac','1','-b:a','128k',str(temp)],check=True)
  if duration(temp)<=0:raise ValueError('Empty audio '+t)
  temp.replace(p)
 return len(group)

lines=json.loads(subprocess.check_output(['node',str(HERE/'lines.js')]))
all_lines=list(dict.fromkeys(lines['wick']+lines['narrator']))
missing=[t for t in all_lines if not audio_path(t).exists()]
print('Cached:',len(all_lines)-len(missing),'New:',len(missing),flush=True)
errors=[];completed=0
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
 jobs={pool.submit(generate,missing[i:i+10]):missing[i:i+10] for i in range(0,len(missing),10)}
 for f in concurrent.futures.as_completed(jobs):
  try:completed+=f.result();print(f'Generated {completed}/{len(missing)}',flush=True)
  except Exception as e:errors.append(str(e));print('Batch failed: '+str(e),flush=True)
if errors:raise RuntimeError('No manifest changes. Retry cached batches. '+str(errors))
manifest=json.loads((HERE/'manifest.js').read_text().split('=',1)[1].strip().rstrip(';'))
backup=HERE/'manifest-before-unified-wick.js'
if not backup.exists():backup.write_text((HERE/'manifest.js').read_text())
for who in ['wick','narrator']:
 manifest[who]={t:[str(audio_path(t).relative_to(HERE)),duration(audio_path(t))] for t in lines[who]}
p=HERE/'manifest.unified.next.js';p.write_text('window.VOICES = '+json.dumps(manifest,ensure_ascii=False,indent=1)+';\n');p.replace(HERE/'manifest.js')
(HERE/'lines.json').write_text(json.dumps(lines,ensure_ascii=False,indent=1)+'\n')
print('Published:',{k:len(v) for k,v in lines.items()},flush=True)

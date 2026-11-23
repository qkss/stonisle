#!/usr/bin/env python3
"""生成配音文件。

  node assets/voices/lines.js > assets/voices/lines.json            # 先从 lang.js 导出全部台词
  assets/voices/.tts/venv/bin/python assets/voices/make.py          # 再合成（已有的文件会跳过）
  assets/voices/.tts/venv/bin/python assets/voices/make.py --samples   # 只生成几种 Wick 声线的试听样本

流程：Kokoro 合成 → sox 变声（只有 Wick）→ mp3 → 写 manifest.js（游戏靠它找文件）。
换音色只改下面的 CAST；文件名里带配置的指纹，换了配置会重新生成；旧配音保留，方便回退。
"""
import hashlib, json, pathlib, subprocess, sys

import soundfile as sf
from kokoro_onnx import Kokoro

HERE = pathlib.Path(__file__).parent
CAST = {  # 谁用哪个音色、语速、sox 变声效果
    'narrator': dict(voice='af_heart', speed=0.9, fx=[]),  # 旁白：界面上的物品名、单词、例句
    'wick': dict(voice='af_sky', speed=0.98, fx=['pitch', '120', 'highpass', '90', 'treble', '-2', 'gain', '-n', '-3']),  # 轻柔声线，只升 1.2 半音，减弱齿音并留出音量余量
}
SAMPLES = {  # 试听用的候选声线
    'soft-sprite': CAST['wick'],
    'A-bella-high': dict(voice='af_bella', speed=1.05, fx=['pitch', '300']),
    'B-nova-high': dict(voice='af_nova', speed=1.05, fx=['pitch', '350']),
    'C-sky-higher': dict(voice='af_sky', speed=1.08, fx=['pitch', '450']),
    'D-puck-boy': dict(voice='am_puck', speed=1.05, fx=['pitch', '400']),
}
SAMPLE_TEXT = 'Hello! I am Wick. Look! A rabbit! You found gold! It shines like the sun.'

kokoro = Kokoro(str(HERE / '.tts/kokoro-v1.0.onnx'), str(HERE / '.tts/voices-v1.0.bin'))


def render(text, cfg, mp3):
    samples, rate = kokoro.create(text, voice=cfg['voice'], speed=cfg['speed'], lang='en-us')
    wav = mp3.with_suffix('.tmp.wav')
    sf.write(wav, samples, rate)
    src = wav
    if cfg['fx']:
        src = mp3.with_suffix('.fx.wav')
        subprocess.run(['sox', str(wav), str(src), *cfg['fx']], check=True)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), '-ac', '1', '-b:a', '48k', str(mp3)], check=True)
    for f in {wav, src}:
        f.unlink()


def duration(mp3):
    return round(float(subprocess.check_output(
        ['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(mp3)])), 2)


if '--samples' in sys.argv:
    out = HERE / 'samples'
    out.mkdir(exist_ok=True)
    for name, cfg in SAMPLES.items():
        render(SAMPLE_TEXT, cfg, out / f'kokoro-wick-{name}.mp3')
    print('samples →', out)
    sys.exit()

lines = json.load(open(HERE / 'lines.json'))
manifest = {}
for who, cfg in CAST.items():
    out = HERE / who
    out.mkdir(exist_ok=True)
    tag = hashlib.sha1(json.dumps(cfg, sort_keys=True).encode()).hexdigest()[:6]
    manifest[who] = {}
    for i, text in enumerate(lines[who]):
        mp3 = out / f'{tag}-{hashlib.sha1(text.encode()).hexdigest()[:10]}.mp3'
        if not mp3.exists():
            render(text, cfg, mp3)
            print(f'{who} {i + 1}/{len(lines[who])}  {text}', flush=True)
        manifest[who][text] = [f'{who}/{mp3.name}', duration(mp3)]
    # Retain previous takes for comparison / rollback; manifest selects the active cast.

(HERE / 'manifest.next.js').write_text('window.VOICES = ' + json.dumps(manifest, ensure_ascii=False, indent=1) + ';\n')
print('done:', {k: len(v) for k, v in manifest.items()})

(HERE / 'manifest.next.js').replace(HERE / 'manifest.js')

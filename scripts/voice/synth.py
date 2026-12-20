"""units.json의 마디를 Supertonic F1 목소리로 만들어요 (mp3 한 마디에 한 파일).

쓰기: python scripts/voice/synth.py units.json 나갈폴더 [--jobs 4] [--threads 2] [--only 파일]
이미 만든 마디는 건너뛰어요. 모델은 ~/.cache/supertonic3에 있는 것을 그대로 써요 (내려받지 않아요).
"""
import argparse, json, os, subprocess, time
from multiprocessing import Pool
from pathlib import Path

import numpy as np

from names import name_of

RATE = 24000
# 글자 이름은 한 글자만 주면 틀리게 읽을 때가 있어서 소리 나는 대로 적어요
LETTER = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ay,bee,see,dee,ee,eff,jee,aitch,eye,jay,kay,el,em,en,oh,pee,cue,are,ess,tee,you,vee,double you,ex,why,zee'.split(',')))


def words_of(u):
    if u['lang'] == 'en' and len(u['key']) == 1 and u['key'].upper() in LETTER:
        return LETTER[u['key'].upper()].capitalize() + '.'
    return u['text']


def start(threads):
    global tts, style
    from supertonic import TTS
    tts = TTS(model='supertonic-3', model_dir=os.path.expanduser('~/.cache/supertonic3'), auto_download=False, intra_op_num_threads=threads)
    style = tts.get_voice_style('F1')


def trim(x, rate):
    """앞뒤 조용한 곳을 잘라요. 첫소리가 잘리지 않게 조금 남겨요"""
    hop = rate // 100
    n = len(x) // hop
    if not n:
        return x
    rms = np.sqrt((x[: n * hop].reshape(n, hop) ** 2).mean(1))
    loud = np.flatnonzero(rms > max(0.004, rms.max() * 0.02))
    if not len(loud):
        return x
    return x[max(0, loud[0] - 3) * hop : min(n, loud[-1] + 6) * hop]


def make(job):
    u, path, take = job
    speed = 0.9 if u['lang'] == 'en' else 1.0
    if len(u['key']) <= 2:
        speed -= 0.08
    wav, _ = tts.synthesize(words_of(u), voice_style=style, lang=u['lang'], total_steps=8 + take * 4, speed=speed)
    x = trim(np.asarray(wav, dtype=np.float32).reshape(-1), tts.sample_rate)
    loud = np.sqrt((x**2).mean()) or 1
    x = x * min(0.1 / loud, 0.95 / (np.abs(x).max() or 1))
    fade = int(tts.sample_rate * 0.008)
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade)
    tmp = f'{path}.{os.getpid()}.tmp'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(tts.sample_rate), '-ac', '1', '-i', '-', '-ar', str(RATE), '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', tmp], input=x.tobytes(), check=True)
    os.replace(tmp, path)
    return len(x) / tts.sample_rate


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('units')
    ap.add_argument('out')
    ap.add_argument('--jobs', type=int, default=4)
    ap.add_argument('--threads', type=int, default=2)
    ap.add_argument('--limit', type=int, default=0)
    ap.add_argument('--takes', help='다시 만들 마디: {이름: 몇 번째}')
    a = ap.parse_args()
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    units = json.load(open(a.units))
    takes = json.load(open(a.takes)) if a.takes else {}
    jobs, seen = [], set()
    for u in units:
        base = name_of(u)
        take = takes.get(base, 0)
        p = out / f'{name_of(u, take)}.mp3'
        if p.name not in seen and not p.exists():
            jobs.append((u, str(p), take))
        seen.add(p.name)
    # 많이 나오는 마디부터
    jobs.sort(key=lambda j: -j[0]['n'])
    jobs = jobs[: a.limit or None]
    print(f'만들 마디 {len(jobs)}개 (이미 있는 것 {len(seen) - len(jobs)}개)', flush=True)
    t, sec = time.time(), 0
    with Pool(a.jobs, start, (a.threads,)) as pool:
        for i, d in enumerate(pool.imap_unordered(make, jobs, chunksize=4), 1):
            sec += d
            if i % 500 == 0 or i == len(jobs):
                print(f'{i}/{len(jobs)}  소리 {sec / 60:.0f}분  걸린 시간 {(time.time() - t) / 60:.1f}분', flush=True)

"""만든 소리를 받아쓰기(faster-whisper)로 확인하고, 잘못 들리는 마디는 다른 소리로 바꿔요.

쓰기: python scripts/voice/check.py units.json clips takes.json --model 모델폴더 [--take 0]
  1) --take 0: 한두 글자, 영어, 길이가 이상한 마디와 나머지에서 뽑은 것을 들어 봐요
     → takes.json에 '다시 만들 마디: 1'을 적어요
  2) synth.py --takes takes.json 으로 다시 만든 뒤 --take 1: 새 소리가 더 나으면 두고, 아니면 다음 번을 적거나 되돌려요
"""
import argparse, json, random, re, subprocess, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

from names import name_of

LAST = 2


def jamo(s):
    return unicodedata.normalize('NFD', re.sub(r'[^0-9a-z가-힣]', '', s.lower()))


def far(a, b):
    """글자 조각이 얼마나 다른지 (0이면 같아요)"""
    a, b = jamo(a), jamo(b)
    row = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        prev, row[0] = row[0], i
        for j, y in enumerate(b, 1):
            prev, row[j] = row[j], min(row[j] + 1, row[j - 1] + 1, prev + (x != y))
    return row[-1] / max(len(a), 1)


def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.concatenate([np.zeros(4800, np.float32), np.frombuffer(raw, np.float32), np.zeros(8000, np.float32)])


def digits(s):
    """받아쓴 '3마리'와 읽은 '세 마리'를 견줄 수 있게"""
    return re.sub(r'\d+', '', s)


def odd_length(u, size):
    sec = size / 4000
    n = len(re.sub(r'[^0-9A-Za-z가-힣]', '', u['text']))
    per = sec / max(n, 1)
    return n > 2 and (per > (0.5 if u['lang'] == 'ko' else 0.3) or per < (0.085 if u['lang'] == 'ko' else 0.035))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('units')
    ap.add_argument('clips')
    ap.add_argument('takes')
    ap.add_argument('--model', required=True)
    ap.add_argument('--take', type=int, default=0)
    ap.add_argument('--sample', type=int, default=1200)
    a = ap.parse_args()
    d, tf = Path(a.clips), Path(a.takes)
    takes = json.loads(tf.read_text()) if tf.exists() else {}
    scores = json.loads(tf.with_suffix('.scores.json').read_text()) if a.take else {}
    units = {name_of(u): u for u in json.load(open(a.units))}
    if a.take:
        todo = [k for k, t in takes.items() if t == a.take and k in units]
    else:
        short = [k for k, u in units.items() if len(u['key']) <= 2 or u['lang'] == 'en']
        odd = [k for k, u in units.items() if odd_length(u, (d / f'{k}.mp3').stat().st_size)]
        rest = sorted(set(units) - set(short) - set(odd))
        random.seed(1)
        todo = list(dict.fromkeys(odd + short + random.sample(rest, min(a.sample, len(rest)))))
        print(f'길이가 이상한 것 {len(odd)}, 짧은 것과 영어 {len(short)}, 뽑은 것 {len(todo) - len(set(odd) | set(short))}', flush=True)
    m = WhisperModel(a.model, device='cpu', compute_type='int8', cpu_threads=2, num_workers=4, local_files_only=True)

    def hear(k):
        u = units[k]
        x = load(d / f'{name_of(u, a.take)}.mp3')
        seg, _ = m.transcribe(x, language=u['lang'], beam_size=3, condition_on_previous_text=False)
        return k, ' '.join(s.text for s in seg).strip()

    with ThreadPoolExecutor(4) as ex:
        heard = list(ex.map(hear, todo))
    bad, number = [], 0
    for k, h in heard:
        u = units[k]
        # 숫자로 받아쓴 것은 소리가 맞는지 글자로 견줄 수 없어요
        if re.search(r'\d', h) and far(digits(u['text']), digits(h)) > 0.2:
            number += 1
            continue
        s = round(far(u['text'], h), 2)
        best = scores.setdefault(k, [])
        best.append([a.take, s, h])
        if s > (0.34 if len(u['key']) <= 2 else 0.3):
            bad.append((s, u['text'], h))
            takes[k] = a.take + 1 if a.take < LAST else min(best, key=lambda x: (x[1], x[0]))[0]
    tf.write_text(json.dumps(takes))
    tf.with_suffix('.scores.json').write_text(json.dumps(scores, ensure_ascii=False))
    print(f'들어 본 것 {len(heard)}, 숫자라 견주지 못한 것 {number}, 다르게 들린 것 {len(bad)}')
    for s, t, h in sorted(bad, reverse=True):
        print(f'{t} → {h} ({s})', end=' | ')
    print()

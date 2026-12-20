"""만든 mp3를 묶어서 public/voice에 넣어요. 앱은 놀이에 필요한 묶음만 내려받아요.

쓰기: python scripts/voice/pack.py units.json 소리폴더 [--takes 파일]
index.json: {packs: [[파일 이름, 크기], …], ko: {마디: [묶음, 시작, 길이]}, en: {…}}
"""
import argparse, hashlib, json, os
from collections import defaultdict
from pathlib import Path

from names import name_of

LIMIT = 1_500_000
ap = argparse.ArgumentParser()
ap.add_argument('units')
ap.add_argument('clips')
ap.add_argument('--takes')
a = ap.parse_args()
takes = json.load(open(a.takes)) if a.takes else {}
out = Path(__file__).resolve().parents[2] / 'public/voice'
out.mkdir(parents=True, exist_ok=True)
for old in out.glob('*.bin'):
    old.unlink()

groups, missing = defaultdict(list), 0
for u in json.load(open(a.units)):
    p = Path(a.clips) / f'{name_of(u, takes.get(name_of(u), 0))}.mp3'
    if p.exists():
        groups[u['group']].append((u, p))
    else:
        missing += 1

index = {'packs': [], 'ko': {}, 'en': {}}
blob, pending = bytearray(), []


def flush(group):
    global blob, pending
    if not blob:
        return
    name = f'{group}-{hashlib.sha1(blob).hexdigest()[:8]}.bin'
    (out / name).write_bytes(blob)
    for lang, key, off, size in pending:
        index[lang][key] = [len(index['packs']), off, size]
    index['packs'].append([name, len(blob)])
    blob, pending = bytearray(), []


# 여러 놀이에 나오는 묶음이 맨 앞 (가장 먼저 내려받아요)
for g in sorted(groups, key=lambda g: (g != 'common', g)):
    for u, p in sorted(groups[g], key=lambda x: -x[0]['n']):
        data = p.read_bytes()
        if len(blob) + len(data) > LIMIT:
            flush(g)
        pending.append((u['lang'], u['key'], len(blob), len(data)))
        blob += data
    flush(g)
(out / 'index.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')))
print(f"묶음 {len(index['packs'])}개, {sum(s for _, s in index['packs']) / 1e6:.1f}MB, 마디 {len(index['ko']) + len(index['en'])}개, 빠진 것 {missing}개")

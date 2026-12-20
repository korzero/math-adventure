"""마디의 소리 파일 이름. 읽는 말이 바뀌면 이름도 바뀌어서 그 마디만 다시 만들어요."""
import hashlib


def name_of(u, take=0):
    return hashlib.sha1(f"{u['lang']}|{u['text']}|{take}".encode()).hexdigest()[:16]

# korzero-browser 개선 요청: 화면 테스트(UI QA)에 쓰면서 겪은 점

작성: 2026-12-06 (3차) · 사용 버전: `~/dev/korzero-browser` 커밋 `26b8fd1` (0.16.0) · Chrome 헤드리스

## 배경

`siwoo-math-game`(숫자 모험)은 아이패드 Safari용 React SPA입니다. 3차에서는 새 놀이 16가지를
넣고(세 수 더하기, 뛰어 세기, 두 자리 더하기·빼기, 몇째일까, 어디에 있을까, 수 읽기, 분류하기,
입체 모양, 받아쓰기, 흉내 내는 말, 끝말잇기, 어려운 모음, 이야기 순서, 미로 찾기, 조각 퍼즐)
가로·세로 아이패드에서 모두 끝까지 풀어 봤습니다.

**1·2차 요청은 0.16.0에서 거의 다 반영되었습니다. 고맙습니다.** 이번에 실제로 쓴 기능:
`Browser.launch(device="iPad Air", orientation=…, seed=)`, `page.click(text=…)`, `capture_speech()`·
`speech_log()`, `console_messages()`, `layout_issues()`. 스크립트가 2차보다 절반 가까이 짧아졌고,
읽어 주는 말을 첫 화면부터 빠짐없이 받아 조사 오류("콩의 첫 글자")를 찾았습니다.

반영을 확인해서 이 문서에서 뺀 항목: 단계 실행·세션 도구, 글자·선택자 클릭, 터치·드래그,
초기 스크립트·말 기록·콘솔, 레이아웃 검사, 애니메이션 멈추기, 기기 프리셋, 난수 고정, `Element.label`,
빠른 모드(`settle=0`). (모두 커밋 `26b8fd1`의 소스에서 확인)

아래는 아직 남은 점과 이번에 새로 겪은 점입니다. 우선순위 순서입니다.

---

## P2 — 다른 프로젝트용 안정 설치가 아직 커밋되지 않음 (2차에서 이어짐)

**현상:** 이번에도 작업본에 커밋 안 된 수정이 있었습니다(`README.md`, `browser.py`, `cli.py`,
`steps.py`, `uiqa.py` 등). 그래서 다시 `git archive HEAD`로 커밋된 버전을 임시 폴더에 풀어 썼습니다.

작업본 README에는 "다른 프로젝트는 `pip install "git+file://…@v0.16.1"`로 커밋된 버전을 설치"라는
안내가 들어가는 중인데, 두 가지가 걸립니다.
- 아직 커밋되지 않아 커밋된 README에는 없습니다.
- 저장소 태그가 `v0.9.0`에서 멈춰 있습니다(`git tag`). 안내대로 `@v0.16.1`을 설치하면 실패합니다.

**제안:** 안내를 커밋할 때 버전 태그(`v0.16.0`, `v0.16.1` …)도 함께 만들어 주세요. 릴리스마다
태그를 다는 것을 CHANGELOG 절차에 넣으면 쓰는 쪽이 버전을 고정하기 쉽습니다.

## P2 — `layout_issues()`가 일부러 자른 요소도 "잘림"으로 보고함

**현상:** 조각 퍼즐은 큰 그림 하나를 `overflow: hidden` 상자로 잘라 조각을 만듭니다. 이건 의도한
모양인데 `clipped`에 조각 수만큼(가로·세로 각 4개) 올라왔습니다. 진짜 문제와 섞여서 매번 눈으로
골라내야 합니다. 실제 결과의 한 줄:

```
{"el": "div.pz-tray > button.pz-btn > span.pz-piece > span.pz-whole", "by": "…span.pz-piece",
 "cut": {"left": 98, "right": 0, "top": 98, "bottom": 0}}
```

**제안:** 둘 중 하나, 또는 둘 다.
- `layout_issues(ignore=[".pz-piece *"])`: 선택자로 뺄 요소 지정
- 페이지 쪽 표시: `data-kb-allow-clip`(또는 `data-kb-ignore="clipped"`)가 붙은 요소와 그 자손은 해당 검사에서 빼기

## P3 — 앱이 뜨기 전에 저장소(localStorage)를 넣는 간단한 방법

**현상:** 한 판 문제 수를 5로 줄이려고 앱 설정을 localStorage에 넣었습니다. `navigate` → `eval(setItem)`
→ 다시 `navigate`로 했는데, 첫 흐름 한 번은 앱이 기본값을 먼저 저장해 설정이 안 먹었습니다(10문제가
나옴). `add_init_script`로 직접 짤 수는 있지만 자주 쓰는 일이라 전용 기능이 있으면 좋겠습니다.

**제안:** `page.set_storage(origin, local={...}, session={...})` 또는 steps 파일의
`{"storage": {"math-adventure-v1": "{…}"}}`. 다음 문서가 뜰 때 앱 스크립트보다 먼저 넣어 주기.

---

## 참고: 이번에 쓴 스크립트 뼈대

```python
async with await Browser.launch(headless=True, device="iPad Air", orientation="landscape", seed=7) as b:
    page = await b.new_page()
    await page.capture_speech()
    await page.navigate(URL)
    await page.click(text="시작하기", settle=0)
    await page.click(text="놀이터", settle=0)
    await page.click(text="몇째일까?", settle=0)
    await page.screenshot("ordinal.png")
    issues = await page.layout_issues(min_target=0)   # ← ignore= 가 있으면 퍼즐 조각을 뺄 수 있음
    ...
    print(page.speech_log(), page.console_messages(level=["error", "exception"]))
```

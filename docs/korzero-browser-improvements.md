# korzero-browser 개선 요청 — 화면 테스트(UI QA)에 쓰면서 겪은 점

작성: 2026-12-06 (2차 추가 같은 날) · 사용 버전: `~/dev/korzero-browser` 0.15.0 (1차는 작업본, 2차는 커밋 `944a0ff`) · Chrome 헤드리스

## 배경

`siwoo-math-game`(숫자 모험)은 아이패드 Safari용 React SPA입니다. 새 놀이 4가지(모음 듣고 찾기,
반대말 찾기, 십 묶음 세기, 요일 놀이)를 넣고 korzero-browser로 화면을 확인했습니다.

- 대상: `vite preview`로 띄운 `http://localhost:4173/`
- 창 크기: 아이패드 가로 1180×820, 세로 820×1180
- 한 일: 홈 → 메뉴 → 놀이 시작 → 보기 누르기를 10문제 반복 → 결과 화면, 단계마다 스크린샷.
  읽어 주는 말(speechSynthesis)을 가로채 받침·조사가 맞는지 확인.

**잘 된 점:** 의존성 없이 바로 동작했습니다. `snapshot()` ref와 `click()`의 `ActionResult.dom_changed`가
정확했고, 클릭 한 번이 약 0.3초로 빨랐습니다. 이 도구로 실제 버그 2개를 찾았습니다.

- 요일 문제에서 "내일**는**"으로 읽는 조사 오류 (speech를 가로채서 발견)
- 세로 아이패드 결과 화면에서 별 줄(폭 904px)이 820px 화면 밖으로 넘쳐 친구 그림이 잘림
  (`getBoundingClientRect`로 측정해서 발견)

**2차 (같은 날):** 새 콘텐츠 6가지(10에서 빼기 단계, 똑같이 나누기, 어느 것이 더?, 쌍자음 찾기,
문장 읽기, 숨은 그림 찾기)를 가로·세로에서 끝까지 풀어 보며 버그 2개를 더 찾았습니다.

- 문장 읽기 보기 단추에 그림 두 개(🐻💤)가 들어가자, 두 번째 그림이 단추 밖으로 줄바꿈되어 잘림
- 세로 화면에서 "오리가 목욕해 / 요"처럼 낱말 중간에서 줄이 바뀜

둘 다 스크린샷을 눈으로 봐서야 알았습니다. 아래 P1 "레이아웃 자동 검사"가 있었다면 자동으로 잡혔을
경우입니다(요소 안 넘침, 낱말 중간 줄바꿈).

아래는 이 작업을 하며 막혔거나 직접 코드를 짜서 우회해야 했던 점입니다. 우선순위 순서입니다.

---

## P0 — 여러 단계 흐름을 CLI로 할 수 없음

**현상:** CLI 명령(`text`·`shot`·`snapshot`·`eval`)은 모두 "URL 하나 열기 → 한 가지 하기"로 끝납니다.
이 앱처럼 URL 경로 없이 상태로 화면이 바뀌는 SPA는 "시작하기 → 놀이터 → 십 묶음 세기"까지
눌러야 원하는 화면이 나오는데, CLI로는 그 화면에 갈 방법이 없습니다. 결국 매번 Python 스크립트를
새로 짰습니다(약 60줄).

`serve` 데몬(`/page`·`/snapshot`·`/scan`·`/audit`)과 MCP 도구(`page_text`·`snapshot`·…)에도
click·type·screenshot이 없습니다. 그래서 에이전트가 도구 호출만으로 UI를 조작할 수 없습니다.

**제안:**
1. 단계 파일 실행: `korzero-browser steps flow.json --viewport 1180x820`
   ```json
   [
     {"goto": "http://localhost:4173/"},
     {"click": {"text": "시작하기"}},
     {"click": {"text": "놀이터"}},
     {"shot": "playground.png", "wait_animations": true},
     {"eval": "document.querySelectorAll('.h-choice').length"}
   ]
   ```
2. MCP·데몬에 상태를 유지하는 세션 도구 추가: `open`, `click`, `type`, `press`, `screenshot`, `eval`, `close`.
   기본값은 읽기 전용으로 두고, `--allow-host localhost` 같은 개발 서버 범위에서만 켜지게 해도 됩니다.

## P0 — 텍스트·선택자로 클릭할 수 없음

**현상:** `Page.click(ref)`는 ref만 받습니다. 누를 때마다 `snapshot()` → 목록에서 글자 찾기 →
`click(ref)`를 직접 짜야 했습니다. 버튼 이름이 `el.text`에 있을 때도, aria-label을 쓰면 `el.name`에
있을 때도 있어서 둘 다 확인해야 했습니다.

```python
# 매번 만들어 쓴 헬퍼
idx = await page.snapshot()
for el in idx.elements:
    if text in (el.text or el.name or ""):
        return await page.click(el.ref)
```

**제안:** `page.click(text="시작하기")`, `page.click(selector=".next-btn")`, `page.click(role="button", name="다음")`.
찾지 못했으면 비슷한 후보를 담은 오류를 내 주세요(에이전트가 바로 고칠 수 있게).
`exact=`와 `nth=` 옵션도 있으면 좋겠습니다.

## P1 — 터치·드래그 입력이 없음 (태블릿 앱을 시험할 수 없음)

**현상:** `click`·`hover`는 `Input.dispatchMouseEvent`만 씁니다. 터치(`Input.dispatchTouchEvent`)와
드래그 API가 없습니다. 이 앱의 숫자 따라 쓰기·한글 따라 쓰기·색칠·그리기는 손가락으로 긋는
pointer 이벤트로 동작해서 하나도 자동으로 확인하지 못했습니다. `set_viewport(mobile=True)`는
있지만 `Emulation.setTouchEmulationEnabled`는 켜지지 않습니다.

**제안:**
- `page.tap(ref|text|selector)`: 터치 이벤트로 누르기
- `page.drag(path=[(x, y), ...], pointer="touch"|"mouse", duration=0.5)`: 선 긋기
- `page.set_viewport(..., touch=True)` 또는 기기 프리셋(아래 P2)에서 터치 에뮬레이션 켜기

## P1 — 페이지보다 먼저 실행할 스크립트를 넣는 공개 API가 없음

**현상:** 읽어 주는 말을 확인하려고 `speechSynthesis.speak`를 감쌌는데, `navigate()` 뒤에
`eval()`로 넣어야 해서 새로 고침하면 사라지고 첫 화면의 말은 놓칩니다. 내부에는
`Page.addScriptToEvaluateOnNewDocument`가 있지만(`install_instrumentation`) 보안 계측 전용이라
임의 스크립트를 넣을 수 없습니다.

**제안:** `page.add_init_script(source)`를 공개 API로 추가해 주세요. UI QA에서 자주 쓰는 관찰 기능은
기본 제공하면 더 좋습니다.
- `page.capture_speech()` → 읽어 준 문장 목록(speechSynthesis)
- `page.console_messages()` → console.error·경고 목록 (React 경고를 확인하려고)

## P1 — 화면 깨짐(레이아웃) 자동 검사가 없음

**현상:** 세로 화면에서 결과 화면 별 줄이 넘친 것을 스크린샷으로 먼저 보고, 원인은
`getBoundingClientRect`를 직접 짜서 찾았습니다. "화면 밖으로 나간 요소"는 기계적으로 찾을 수 있습니다.

**제안:** `page.layout_issues()` / CLI `korzero-browser layout <url>`이 다음을 JSON으로 돌려주기.
- 뷰포트 밖으로 나간 요소(좌우 넘침, `scrollWidth > clientWidth`)
- 글자가 잘린 요소(`text-overflow`, `overflow:hidden`에서 내용이 더 큼)
- 다른 요소에 가려진 버튼(이미 `click`의 occluded 판정이 있으니 재사용 가능)
- 너무 작은 터치 영역(예: 44×44px 미만)
- 단추 안 내용이 단추 밖으로 넘친 것(2차에서 실제로 겪음: 그림 두 개짜리 보기)
- 한글 낱말 중간에서 줄이 바뀐 글자(2차에서 실제로 겪음): `Range.getClientRects()`로 줄을 나눠
  공백이 아닌 곳에서 끊겼는지 보면 됩니다

여러 창 크기(가로·세로)를 한 번에 돌리는 옵션이 있으면 반응형 회귀 검사로 바로 쓸 수 있습니다.

## P2 — 스크린샷이 애니메이션 도중에 찍힘

**현상:** 결과 화면의 별·스티커가 pop-in 애니메이션 도중에 찍혀서 스티커 카드가 아예 안 보였습니다.
`screenshot(wait_animations=True)`가 있는 줄은 코드를 읽고서야 알았습니다. 기본값이 `False`이고,
`docs/API.md`와 CLI `shot`에는 이 옵션이 없습니다. 또 이 앱처럼 장식이 무한 반복 애니메이션
(`animation: ... infinite`)이면 끝나기를 기다리다 항상 `anim_timeout`까지 기다릴 것으로 보입니다.

**제안:**
- CLI `shot --wait-animations`, API 문서에 적기
- 기다릴 때 `iterations: Infinity` 애니메이션은 빼기
- `page.freeze_animations()`: 모든 애니메이션을 끝 상태로 건너뛰기(`animation-duration: 0s` 주입 또는
  `Animation.setPlaybackRate`). 스크린샷 비교(시각 회귀)가 안정적이 됩니다.

## P2 — 기기 프리셋이 없음

**현상:** 아이패드 크기(1180×820, 820×1180, 배율 2)를 매번 숫자로 넣었습니다. CLI `shot`은
`--width/--height`만 있고 배율·mobile·터치·UA를 함께 바꿀 수 없습니다.

**제안:** `--device "iPad Air"`, `Browser.launch(device="iPad Air", orientation="portrait")`.
크기, 배율, mobile, 터치, Safari UA를 한 번에 바꿉니다.

## P2 — 결정성: 일반 `Browser.launch`에서 난수를 고정할 수 없음

**현상:** 이 앱은 문제를 `Math.random()`으로 만듭니다. 같은 화면을 다시 보려면 같은 문제가 나와야 하는데,
시드 고정은 `install_instrumentation()`(보안 계측 묶음) 안에만 있어 UI 테스트에서 쓰기 애매합니다.

**제안:** `Browser.launch(seed=1234, clock="fixed")` 또는 `page.set_seed(1234)`처럼 난수·시계 고정만
따로 켤 수 있게 해 주세요.

## P2 — 작업본이 바뀌는 중이면 쓰는 쪽이 같이 깨짐

**현상:** 2차 테스트 도중 `~/dev/korzero-browser` 작업본에 커밋 안 된 변경이 들어왔습니다
(`__init__.py`·`browser.py`·`elements.py` 수정, 새 파일 `devices.py`·`uiqa.py`).
`__init__.py`가 아직 없는 `korzero_browser.steps`를 불러와서 `import korzero_browser` 자체가
`ModuleNotFoundError`로 실패했습니다. `.venv`가 `pip install -e .`(편집 설치)라서, 쓰는 쪽이 개발 중인
코드를 그대로 받습니다. 저는 작업본은 건드리지 않고 `git archive HEAD`로 커밋된 버전을 임시 폴더에
풀어 썼습니다.

**제안:**
- 다른 프로젝트가 쓰는 안정 설치 방법을 README에 적어 주세요. 예: `pipx install`이나 고정 wheel을
  `~/.local`에 설치하고, 개발용 편집 설치와 분리하기.
- 새 하위 모듈을 `__init__.py`에 연결하는 것은 그 모듈과 같은 커밋에 넣어 주세요.

## P3 — 소소한 점

- `ElementIndex.elements`에서 버튼 이름이 `text`에 있을 때도 `name`에 있을 때도 있습니다.
  "사람이 보는 이름"(접근성 이름)을 담은 `label` 같은 필드 하나로 통일해 주세요.
- 반복 스크립트에서 페이지 안의 `.click()`을 `eval`로 직접 부르는 편이 더 빨라서 그렇게 했습니다.
  이렇게 하면 `isTrusted` 클릭이 아니게 됩니다. `click()`에 `settle=0`이 기본이 되는 "빠른 모드"가 있으면
  실제 입력을 쓰면서도 빠를 것 같습니다.

---

## 참고: 이번에 쓴 스크립트 뼈대

```python
from korzero_browser import Browser

async with await Browser.launch(headless=True, viewport=(820, 1180)) as b:
    page = await b.new_page()
    await page.navigate("http://localhost:4173/")
    await page.eval(SPEECH_HOOK)            # ← add_init_script 가 있으면 필요 없음
    await click_text(page, "시작하기")       # ← click(text=) 가 있으면 필요 없음
    await click_text(page, "놀이터")
    await click_text(page, "십 묶음 세기")
    ...
    await asyncio.sleep(4)                  # ← 애니메이션 기다리기(freeze_animations 가 있으면 필요 없음)
    print(await page.eval(MEASURE_JS))      # ← layout_issues() 가 있으면 필요 없음
```

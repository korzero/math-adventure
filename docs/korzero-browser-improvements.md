# korzero-browser 개선 요청: 화면 테스트(UI QA)에 쓰면서 겪은 점

작성: 2026-12-06 (5차) · 사용 버전: `~/dev/korzero-browser` 커밋 `97a8fd1` (0.17.0, 태그 없음 — 아래 P2) · Chrome 헤드리스

## 배경

`siwoo-math-game`(숫자 모험)은 아이패드 Safari용 React SPA입니다. 4차에서는 새 놀이 17가지(100판,
짝수·홀수, 평면 모양, 덧셈·뺄셈 가족, 묶어 세기, 길이 재기, 계절과 달, 마음 알기, 그림 스도쿠, 거울 그림,
순서 기억하기, 문장 만들기, 문장 부호, 소리와 글자, 이야기 듣기, 고운 말, 그림자 찾기)와 받아올림 더하기
단계를 넣고, 아이패드 가로·세로에서 약 120개 화면을 찍어 확인했습니다. 스도쿠·거울 그림·순서 기억하기는
`eval`로 끝까지 풀어 결과 화면까지 가는지도 확인했습니다.

## 5차 QA

새 놀이 12가지(수 크기 비교, 그래프 읽기, 색 섞기, 과학 놀이, 하는 일, 우리나라, 누구일까?, 삼목 놀이,
가나다 순서, 세는 말, 낱말 무리, 높임말)를 아이패드 가로·세로에서 문제 화면과 맞힌 화면을 찍고
`layout_issues()`로 확인했습니다(모두 0건). 작업본에 커밋 안 된 수정이 있어 `git archive HEAD`로 뽑은
복사본을 `sys.path` 앞에 두고 썼습니다.

---

## P2 — 0.16.4·0.17.0에 버전 태그가 없음 (새 요청)

**현상:** README는 "릴리스마다 `__version__`·CHANGELOG 절과 같은 `vX.Y.Z` 태그를 단다"고 하는데,
`git tag`에는 `v0.16.3`까지만 있습니다. CHANGELOG에는 0.16.4와 0.17.0 절이 있고 HEAD(`97a8fd1`)가 0.17.0입니다.
그래서 README대로 `pip install "git+file://…@v0.17.0"`로 고정 설치를 할 수 없고, 쓰는 쪽은 커밋 해시를 직접 적어야 합니다.

**제안:** `v0.16.4`·`v0.17.0` 태그를 달고, 릴리스 스크립트(또는 CI)에서 `__version__`과 태그가 맞는지 검사해 주세요.

---

## 3차 요청: 모두 반영됨 (0.16.2)

| 3차 항목 | 확인 |
|---|---|
| P2 다른 프로젝트용 안정 설치·버전 태그 | 작업본이 깨끗하고(`git status` 비어 있음) 태그 `v0.10.0`…`v0.16.2`가 있음. 커밋된 README에 `pip install "git+file://…@v0.16.2"` 안내 |
| P2 `layout_issues()`가 일부러 자른 요소도 보고 | `layout_issues(ignore=[…])`·`{"clipped": […]}`, 페이지 쪽 `data-kb-ignore` 추가(CHANGELOG 0.16.2, 소스 확인. 이번에는 퍼즐 화면을 찍지 않아 실제로 써 보지는 않음) |
| P3 앱이 뜨기 전에 localStorage 넣기 | `Page.set_storage(local, clear=True)` 추가. 이번 QA에서 매 실행 기록을 비우는 데 실제로 써서 첫 흐름부터 잘 먹음 |

고맙습니다. 이번 4차 QA는 기능이 모자라 막힌 곳 없이 끝났습니다.

---

## P3 — 여러 스크린샷을 한 장으로 모아 보기 (4차 요청, 0.17.0에도 아직 없음)

**현상:** 화면 120장을 눈으로 확인하려면 한 장씩 열기에는 너무 많습니다. 모아 보기(contact sheet)를 만들려
했더니 이 맥에는 Pillow도 ImageMagick도 없었습니다. 결국 `<img>` 격자 HTML을 만들어 `file://`로 띄우고
그 화면을 다시 찍었습니다. 세로 화면은 열 수를 따로 맞춰야 했습니다.

**제안:** `korzero-browser sheet a.png b.png … --cols 4 --out sheet.png`(또는 `Browser.contact_sheet(paths,
cols=, width=)`). 이름표(파일 이름)를 칸 아래에 넣고, 장 수가 많으면 여러 장으로 나눠 주면 좋겠습니다.
브라우저로 그리면 의존성이 늘지 않습니다.

---

## 참고: 이번에 쓴 스크립트 뼈대

```python
async with await Browser.launch(headless=True, device="iPad Air", orientation="portrait", seed=3) as b:
    page = await b.new_page()
    await page.set_storage({"math-adventure-v1": None}, clear=True)   # 깨끗한 기록으로 시작
    await page.navigate(URL)
    await page.click(selector=".big-btn.primary", settle=0.3)
    await page.click(text="놀이터", settle=0.4)
    await page.click(text="100판", exact=True, settle=1.0)
    await page.freeze_animations()
    issues = await page.layout_issues(min_target=0)                  # 가로·세로 모두 0건
    await page.screenshot("hundred.png")
    print(page.console_messages(level=["error", "exception"]))
```

"""Place-value hints share a finite cursor between taps and wrong answers."""
import os
from playwright.sync_api import expect, sync_playwright

BASE = os.environ["BASE_URL"].split("?")[0].rstrip("/") + "/"
ENGINE = os.environ.get("BROWSER_ENGINE", "chromium")
START = ".trail-default [data-act=mission]"


def session(page):
    return page.evaluate("JSON.parse(localStorage.getItem('vuontoan-v1')).session")


def answer(page, correct):
    s = session(page)
    q = s["questions"][s["index"]]
    index = next(i for i, item in enumerate(q["choices"]) if (item == q["answer"]) == correct)
    page.locator(f'[data-answer="{index}"]').tap()


def resume(page):
    before = session(page)
    page.reload()
    expect(page.locator(START)).to_contain_text("Tiếp tục")
    page.locator(START).tap()
    expect(page.locator("#hint")).to_be_visible()
    assert session(page) == before


def exercise(page, wrong_at):
    page.goto(BASE)
    expect(page.locator(START)).to_contain_text("Ôn bài 1")
    page.locator(START).tap()
    hint = page.locator("#hint")
    feedback = page.locator(".study .feedback")
    # The third item in lesson 1 may be a number comparison; only the first
    # two are guaranteed to be composition and digit questions.
    for index, sequence in enumerate([("bó que", " + ", "hàng đơn vị bên phải"), ("đứng bên trái", "Tách ")]):
        start = session(page)
        assert start["index"] == index and start["hintLevel"] == 0 and not start["usedHint"]
        for step, expected in enumerate(sequence, 1):
            expect(hint).to_be_enabled()
            if step == wrong_at:
                answer(page, False)
            else:
                hint.tap()
            expect(feedback).to_contain_text(expected)
            saved = session(page)
            assert saved["hintLevel"] == step and saved["usedHint"] and saved["score"] == 0
            assert saved["attempts"] == int(0 < wrong_at <= step)
            if index == 0 and step == 1 and wrong_at == 2:
                resume(page)
                expect(feedback).to_contain_text(expected)

        expect(hint).to_be_disabled()
        if index == 1 and wrong_at == 1:
            resume(page)
            expect(hint).to_be_disabled()
            expect(feedback).to_contain_text(sequence[-1])
        before = session(page)
        hint.evaluate("(button) => button.click()")
        assert session(page) == before
        if wrong_at == 0:
            answer(page, False)
            expect(hint).to_be_disabled()
            expect(feedback).to_contain_text("chọn đáp án khác")
            assert session(page)["hintLevel"] == len(sequence)
        answer(page, True)
        assert session(page)["answered"] and session(page)["score"] == 0
        page.locator("#next").tap()
    # Assistance is local to one question. A fresh, correct answer still counts.
    answer(page, True)
    assert session(page)["score"] == 1


with sync_playwright() as pw:
    if ENGINE == "webkit":
        browser = pw.webkit.launch(executable_path=os.environ.get("WEBKIT_PATH"))
    else:
        chrome = os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium" if os.path.exists("/usr/bin/chromium") else None)
        browser = pw.chromium.launch(executable_path=chrome, args=["--no-sandbox", "--enable-unsafe-swiftshader"])
    try:
        errors = []
        for wrong_at in (2, 1, 0):
            page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True, reduced_motion="reduce")
            page.route("https://fonts.googleapis.com/**", lambda route: route.abort())
            page.on("pageerror", lambda error: errors.append(str(error)))
            exercise(page, wrong_at)
            page.close()
        assert not errors, errors
        print(f"PASS {ENGINE}: hint → wrong, wrong → hint, exhausted → wrong; reload and scoring")
    finally:
        browser.close()

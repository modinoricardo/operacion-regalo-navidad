"""Recorrido local en Chrome. No lee ni modifica fotografías personales."""
import asyncio
import json
import os
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import quote

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = json.loads((ROOT / "data/game-content.json").read_text(encoding="utf-8"))
CONFIG = json.loads((ROOT / "data/fotos.json").read_text(encoding="utf-8"))
CAPTURES = os.getenv("CAPTURAS")
SIZES = [(320, 568, 0), (375, 812, 1), (390, 844, 5), (430, 932, 3)]


class Server(ThreadingHTTPServer):
    request_queue_size = 128


class LocalFiles(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def do_GET(self):
        if not self.path.startswith("/navidad/"):
            return self.send_error(404)
        self.path = self.path[len("/navidad"):]
        super().do_GET()

    def log_message(self, *_):
        pass


# Mide la señal generada en el grafo de Web Audio sin grabar el dispositivo.
AUDIO = """
window.contexts = [];
const Audio = window.AudioContext;
window.AudioContext = class extends Audio {
  constructor() {
    super();
    window.contexts.push(this);
    this.meter = this.createAnalyser();
    this.meter.connect(this.destination);
    this.sources = 0;
    this.instruments = [];
  }
  createOscillator() {
    this.sources++;
    return super.createOscillator();
  }
};
const connect = AudioNode.prototype.connect;
AudioNode.prototype.connect = function (node, ...args) {
  const ctx = this.context;
  if (this instanceof OscillatorNode) ctx.instruments.push(this.type);
  if (node === ctx.destination && this !== ctx.meter) {
    return connect.call(this, ctx.meter, ...args);
  }
  return connect.call(this, node, ...args);
};
window.peak = () => {
  const data = new Float32Array(2048);
  window.contexts[0].meter.getFloatTimeDomainData(data);
  return Math.max(...data.map(Math.abs));
};
"""


async def check(browser, url, w, h, count):
    reduced = w == 430
    ctx = await browser.new_context(viewport={"width": w, "height": h}, is_mobile=True,
                                    has_touch=True, reduced_motion="reduce" if reduced else "no-preference")
    page = await ctx.new_page()
    page.set_default_timeout(5500)
    errors, tall = [], []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" else None)
    page.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    page.on("request", lambda r: errors.append(r.url) if not r.url.startswith(url) else None)
    await page.add_init_script(AUDIO if not reduced else
                               "window.AudioContext = window.webkitAudioContext = undefined;")
    # Solo en este contexto. Los colores planos permiten verificar el orden sin fotos reales.
    final = "assets/fotos/optimizadas/final.webp"
    paths = [f"assets/fotos/test-{i}.svg" for i in range(count)]
    if w in (375, 390):
        paths[0] = final
    if count > 1:
        paths[1] = "assets/fotos/día 1/Árbol #1 50%.PNG"
    config = {**CONFIG, "photos": paths + paths[:2]}
    await page.route("**/data/fotos.json", lambda route: route.fulfill(json=config))
    await page.route("**/assets/fotos/**", lambda route: route.fulfill(
        content_type="image/svg+xml",
        body='<svg xmlns="http://www.w3.org/2000/svg" width="10" height="16">'
             '<rect width="10" height="16" fill="#b9a2c6"/></svg>'))
    await page.goto(url)
    cdp = await ctx.new_cdp_session(page)
    loc = page.locator
    wait = page.wait_for_timeout

    async def until(expression):
        for _ in range(90):
            if await page.evaluate(expression):
                return
            await wait(50)
        raise AssertionError(expression)

    async def snap(name):
        if CAPTURES and w in (320, 390):
            path = Path(CAPTURES) / f"{w}-{name}.png"
            await page.screenshot(path=str(path), full_page=True)

    async def progress(expected):
        assert await loc(".track").get_attribute("aria-valuenow") == str(expected), (w, name)
        pct = await loc(".fill").evaluate("el => parseFloat(el.style.width)")
        assert abs(pct - expected * 100 / 13) < .001

    async def swipe(touch, dx, dy):
        box = await loc("dialog h2").bounding_box()
        x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
        if touch:
            for i in range(6):
                point = {"x": x + dx * i / 5, "y": y + dy * i / 5}
                await cdp.send("Input.dispatchTouchEvent", {
                    "type": "touchMove" if i else "touchStart", "touchPoints": [point]})
                await wait(32)
            await wait(100)
            await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            await page.mouse.move(x, y)
            await page.mouse.down()
            await page.mouse.move(x + dx, y + dy, steps=4)
            await page.mouse.up()

    done = 0
    for step in SCRIPT["steps"]:
        name = step["id"]
        kind = step["type"]
        try:
            await loc(f'[data-step="{name}"]').wait_for()
            await wait(275)
            await until(
                "Array.from(document.images).every(im => im.complete && im.naturalWidth)")
            layout = await page.evaluate("""() => ({
              width:document.documentElement.scrollWidth, height:document.body.scrollHeight,
              controls:[...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect())
            })""")
            assert layout["width"] == w, layout
            if layout["height"] > h + 1:
                tall.append(name)
            for box in layout["controls"]:
                assert box["height"] >= 44 and box["left"] >= 0 and box["right"] <= w, box
                assert box["bottom"] <= layout["height"] + 1, box
            if kind not in ("welcome", "gift", "montage"):
                await snap(name)
            if name == "welcome":
                assert await loc("h1").text_content() == step["title"]
                if not reduced:
                    assert await page.evaluate("contexts.length") == 0
                frames = set()
                for _ in range(10):
                    frames.add(await loc(".frame:visible").get_attribute("src"))
                    await wait(100)
                assert len(frames) == (1 if reduced else 4), frames
                await loc("button").tap()
                continue
            if name == "challenge":
                if not reduced:
                    await until("contexts.length === 1 && peak() > .001")
                    assert await page.evaluate("contexts[0].state") == "running"
                    await page.evaluate("contexts[0].suspend()")
                before = await loc(".warning").bounding_box()
                button = loc(".slot button")
                small = await button.bounding_box()
                await button.dblclick()
                await wait(300)
                assert await button.text_content() == step["secondButton"]
                assert (await button.bounding_box())["height"] > small["height"]
                assert before == await loc(".warning").bounding_box()
                if not reduced:
                    await until("contexts[0].state === 'running'")
                await button.tap()
                continue
            if kind in ("narrative", "chapter", "celebration"):
                if name == "n14" and not reduced:
                    await wait(920)
                    instruments = await page.evaluate("contexts[0].instruments")
                    assert "custom" in instruments and "custom" not in instruments[-4:]
                    assert await page.evaluate("peak()") > .0001
                if kind == "narrative":
                    assert await loc(".story p").all_text_contents() == step["paragraphs"]
                else:
                    assert await loc("h1").text_content() == step["title"]
                if kind == "chapter":
                    assert not await loc(".actor").count()
                assert await loc("button").text_content() == step["button"]
                await loc("button").tap()
                continue
            if kind == "question":
                await progress(done)
                assert await loc("h1").text_content() == step["prompt"]
                assert await loc(".label").all_text_contents() == [c["label"] for c in step["choices"]]
                if name == "q01":
                    for i in range(2):
                        await loc(".answer").first.tap()
                        await loc("dialog[open]").wait_for()
                        await page.keyboard.press("Shift+Tab")
                        assert await page.evaluate("document.activeElement.matches('dialog button')")
                        await progress(0)
                        if i == 0:
                            await swipe(True, 12, 9)
                            await wait(200)
                            assert await loc("dialog").is_visible()
                            await swipe(True, 0, -104)
                        else:
                            await swipe(False, 100, 0)
                        await loc("dialog").wait_for(state="hidden")
                        await wait(240)
                        await progress(0)
                if name == "q10":
                    await loc(".answer").nth(w % 4).tap()
                    assert await loc("#message").text_content() == step["errorMessage"]
                    await progress(9)
                    await page.keyboard.press("Escape")
                    done += 1
                    continue
                if name == "q11":
                    for i in [3, 0, 0, 2, 1]:
                        await loc(".answer").nth(i).tap()
                        assert await loc("#message").text_content() == step["errorMessages"][i]
                        await progress(10)
                        assert not await loc(".unlock").count()
                        await loc(".swipe").tap()
                        await loc("dialog").wait_for(state="hidden")
                        await wait(280)
                    assert await loc(".unlock").text_content() == step["unlockedButton"]
                    await wait(200)
                    box = await loc(".unlock").bounding_box()
                    assert box["y"] + box["height"] <= h, box
                    await snap("unlock")
                    await loc(".unlock").tap()
                else:
                    if name == "q13":
                        assert await loc("button").all_text_contents() == ["Sí ❤️", "No"]
                        yes = await loc(".proposal .answer").first.bounding_box()
                        no = loc(".proposal .evasive")

                        def center(box):
                            return {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}

                        def separate(a, b):
                            return (a["x"] + a["width"] <= b["x"] or b["x"] + b["width"] <= a["x"]
                                    or a["y"] + a["height"] <= b["y"] or b["y"] + b["height"] <= a["y"])

                        # Forzar el primer destino sobre la imagen y soltar el dedo encima del Sí.
                        await page.evaluate("window.originalRandom = Math.random; Math.random = () => .1")
                        for i in range(20):
                            before = await no.bounding_box()
                            if i == 0:
                                await cdp.send("Input.dispatchTouchEvent", {
                                    "type": "touchStart", "touchPoints": [center(before)]})
                                await page.evaluate("Math.random = window.originalRandom")
                                over_image = await no.bounding_box()
                                scene = await loc(".scene").bounding_box()
                                assert over_image["y"] + over_image["height"] <= scene["height"]
                                await cdp.send("Input.dispatchTouchEvent", {
                                    "type": "touchMove", "touchPoints": [center(yes)]})
                                await cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
                                await snap("q13-salto")
                            elif i == 1:
                                await no.press("Enter")
                            else:
                                await page.touchscreen.tap(**center(before))
                            after = await no.bounding_box()
                            assert separate(after, before) and separate(after, yes), (before, after, yes)
                            assert yes == await loc(".proposal .answer").first.bounding_box()
                            assert 0 <= after["x"] <= w - after["width"]
                            assert 0 <= after["y"] <= h - after["height"]
                            assert await no.evaluate("""el => {
                              const b = el.getBoundingClientRect();
                              return el.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2));
                            }""")
                            assert not await loc("dialog").is_visible()
                            await progress(12)
                    await loc('[data-id="' + step["correctChoiceIds"][0] + '"]').tap()
                done += 1
                await progress(done)
                assert await loc(".confetti").count()
                if name == "q01":
                    await loc(".answer").first.tap()
                    await wait(550)
                    assert not await loc("dialog").is_visible()
                    await progress(1)
                continue
            if name == "gift":
                assert done == 13
                await snap(name)
                assert await loc("#message").text_content() == step["title"]
                assert await loc("#permit").text_content() == step["message"]
                await page.keyboard.press("Escape")
                assert await loc("dialog").is_visible()
                await page.evaluate("""() => {
                  window.shown = [];
                  new MutationObserver(records => records.forEach(r => r.addedNodes.forEach(n => {
                    if (n.matches?.('.photo,.dedication')) shown.push([n.getAttribute('src'),performance.now()]);
                  }))).observe(document.querySelector('main'),{childList:true,subtree:true});
                }""")
                await loc("dialog button").tap()
                continue
            if name == "montage":
                await loc(".dedication").wait_for(timeout=9000)
                observed = await page.evaluate("shown")
                assert len(observed) == count + 1, observed
                order = [src for src, _ in observed[:-1]]
                assert sorted(order) == sorted(url + quote(path) for path in paths)
                if final in paths:
                    assert order[-1] == url + final
                if count:
                    assert observed[-1][1] - observed[-2][1] >= CONFIG["lastPhotoHoldMs"] - 10
                assert await loc(".photo").count() == min(count, 1)
                if count:
                    assert await loc(".photo").get_attribute("src") == order[-1]
                assert await loc("h1").text_content() == CONFIG["finalMessage"]
                assert await loc(".dedication p").text_content() == CONFIG["finalSubmessage"]
                await wait(940)
                await snap("end")
                if count >= 3:
                    for _ in range(3):
                        replay = await page.evaluate("""async config => {
                          const { album } = await import('./montage.js');
                          const {first, next} = await album(config);
                          const paths = [];
                          for (let photo = first; photo; photo = await next()) paths.push(photo.src);
                          return paths;
                        }""", config)
                        assert sorted(replay) == sorted(order) and replay != order
                        if final in paths:
                            assert replay[-1] == url + final
                        order = replay
                if not reduced:
                    assert await page.evaluate("contexts.length === 1 && contexts[0].sources > 100")
                await loc(".restart").tap()
                await loc(".welcome").wait_for()
                await wait(300)
                await loc(".welcome button").tap()
                await loc(".challenge").wait_for()
                assert await loc(".slot button").text_content() == SCRIPT["steps"][1]["button"]
                await page.reload()
                await loc(".welcome").wait_for()
        except Exception as exc:
            await snap("failure")
            print("Fallo", w, name, errors, repr(exc), flush=True)
            raise
    assert not errors, errors
    await ctx.close()
    print(f"OK {w}x{h}, 37 pasos, {count} fotos, scroll {tall}", flush=True)


async def main():
    with Server(("127.0.0.1", 0), LocalFiles) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/navidad/"
        try:
            async with async_playwright() as pw:
                browser = await pw.chromium.launch(channel="chrome")
                results = await asyncio.gather(*(check(browser, url, *case) for case in SIZES),
                                               return_exceptions=True)
                await browser.close()
                for result in results:
                    if isinstance(result, Exception):
                        raise result
        finally:
            server.shutdown()


if __name__ == "__main__":
    asyncio.run(main())

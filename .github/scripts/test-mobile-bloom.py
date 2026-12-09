"""Mobile regression tests against the real page, using Chromium and touch viewport emulation."""
import os
from playwright.sync_api import sync_playwright

BASE=os.environ.get("BASE_URL","http://127.0.0.1:8765")
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get("CHROME_BIN") or None,args=["--no-sandbox"])
    for width,height in [(360,640),(390,844),(430,932),(844,390)]:
        ctx=browser.new_context(viewport={"width":width,"height":height},is_mobile=True,has_touch=True,device_scale_factor=2)
        page=ctx.new_page()
        errors=[]
        page.on("pageerror",lambda e: errors.append(str(e)))
        page.route("**/*",lambda route: route.continue_() if route.request.url.startswith(BASE+"/") else route.abort())
        page.goto(BASE+"/",wait_until="load")
        page.wait_for_selector(".hero.has-bloom-motion")
        initial=page.evaluate("""() => {
          const s=document.querySelector('.bloom-visual-story'), f=s.querySelector('.hero-media');
          return {start:s.getBoundingClientRect().top+scrollY,travel:s.offsetHeight-f.offsetHeight, sticky:getComputedStyle(f).position}
        }""")
        assert initial["sticky"]=="sticky", (width,height,initial)
        assert initial["travel"]>=600, (width,height,initial)
        def scroll_and_measure(fraction):
            page.evaluate("(y)=>window.scrollTo({top:y,behavior:'instant'})",initial["start"]+initial["travel"]*fraction)
            page.wait_for_timeout(150)
            return page.evaluate("""() => {
              const h=document.querySelector('.hero'), f=h.querySelector('.hero-photo'), r=f.getBoundingClientRect(), media=h.querySelector('.hero-media').getBoundingClientRect();
              return {p:Number(h.style.getPropertyValue('--bloom-progress')),bloom:Number(h.style.getPropertyValue('--bloom-layer')),opening:Number(h.style.getPropertyValue('--opening-layer')),top:r.top,bottom:r.bottom,photoHeight:r.height,mediaTop:media.top,vh:innerHeight}
            }""")
        start=scroll_and_measure(0)
        assert start["p"]<.03,(width,height,start)
        first=scroll_and_measure(.32)
        assert .3<first["p"]<.65 and first["opening"]>.2,(width,height,first)
        final=scroll_and_measure(.78)
        assert final["p"]>.99 and final["bloom"]>.99,(width,height,final)
        hold=scroll_and_measure(.94)
        for m in [start,first,final,hold]:
            assert m["top"]>=-3 and m["bottom"]<=m["vh"]+3 and m["photoHeight"]>100,(width,height,m)
            assert abs(m["mediaTop"])<3,(width,height,m)
        back=scroll_and_measure(.20)
        assert back["p"]<.4 and back["bloom"]<.01,(width,height,back)
        # The story must show the flower alone; the regular catalog link remains available.
        for selector in [".bloom-mobile-guide", ".bloom-meta", ".hero-scroll-cue"]:
            assert not page.locator(selector).is_visible(), (width,height,selector)
        assert page.locator(".hero-photo").evaluate("(el) => getComputedStyle(el).borderRadius") == "0px"
        page.locator(".hero-catalog-link").click()
        page.wait_for_timeout(1100)
        assert page.evaluate("location.hash")== "#pick"
        assert abs(page.locator("#pick").bounding_box()["y"])<height
        assert not errors,errors
        print(f"PASS {width}x{height}: sticky photo visible, bloom completes and holds, reverse and skip work")
        ctx.close()
    ctx=browser.new_context(viewport={"width":390,"height":640},is_mobile=True,has_touch=True,reduced_motion="reduce")
    page=ctx.new_page()
    page.route("**/*",lambda route: route.continue_() if route.request.url.startswith(BASE+"/") else route.abort())
    page.goto(BASE+"/",wait_until="load")
    assert page.locator(".hero.has-bloom-motion").count()==0
    assert page.evaluate("getComputedStyle(document.querySelector('.hero-frame-bloom')).opacity")=="1"
    print("PASS reduced motion: full bloom without pinned scroll")
    browser.close()

"""Save today's BTC scenario forecast (exactly what /btc/ computes) into btc/snapshots.json.
Runs the public page in headless Chromium so the snapshot can never drift from the page's own maths."""
import asyncio, datetime, hashlib, json, pathlib, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "btc" / "snapshots.json"
PORT = 8799
JS = """(()=>{const F=forecast(DATA),m={iyi:"bull",ana:"base",kotu:"bear"},o={start:F.B.t,step:7,low:[new Date(F.B.t).toISOString().slice(0,10),Math.round(F.B.l)],tops:{}};
for(const k in m){const a=F.sc[k],v=a.filter(x=>x.v!=null),pk=v.reduce((p,q)=>q.v>p.v?q:p);o.tops[m[k]]=[Math.round(pk.v),new Date(pk.t).toISOString().slice(0,10)];o[m[k]]=a.filter((x,i)=>i%7===0).map(x=>x.v==null?null:Math.round(x.v))}
return {ver:o,px:DATA.at(-1).c,src:SRC}})()"""
async def grab():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto(f"http://127.0.0.1:{PORT}/btc/")
        await pg.wait_for_function("typeof DATA!=='undefined'&&DATA&&typeof SRC==='string'&&SRC&&!/cached/.test(SRC)&&/updated/.test(document.getElementById('upd').textContent)", timeout=90000)
        r = await pg.evaluate(JS); await b.close(); return r
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    time.sleep(1); r = asyncio.run(grab())
finally:
    srv.terminate()
ver = r["ver"]; key = hashlib.sha1(json.dumps(ver, sort_keys=True).encode()).hexdigest()[:10]
day = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
data = json.loads(OUT.read_text()) if OUT.exists() else {"versions": {}, "days": []}
data["versions"][key] = ver
data["days"] = sorted([d for d in data["days"] if d["d"] != day] + [{"d": day, "px": round(r["px"]), "v": key}], key=lambda d: d["d"])
used = {d["v"] for d in data["days"]}; data["versions"] = {k: v for k, v in data["versions"].items() if k in used}
OUT.write_text(json.dumps(data, separators=(",", ":")))
print(day, "px", round(r["px"]), "source", r["src"], "version", key, "tops", ver["tops"], "| days", len(data["days"]), "versions", len(data["versions"]))

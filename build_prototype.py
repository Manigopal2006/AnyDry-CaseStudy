"""Create a portable copy of the interactive prototype."""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
html = (ROOT / "prototype.html").read_text()
for name in ("booking.js", "custody.js", "finance.js", "client_support.js", "app.js"):
    script = (ROOT / name).read_text()
    if name == "app.js":
        script = script.replace(
            "navigator.serviceWorker.register('./sw.js').catch(()=>{});",
            "/* The portable file already contains the app shell. */",
        )
    script = script.replace("</script", "<\\/script")
    html = html.replace(f'<script src="{name}"></script>', f"<script>\n{script}\n</script>")
output = ROOT / "output" / "AnyDry_Prototype.html"
output.parent.mkdir(exist_ok=True)
output.write_text(html)

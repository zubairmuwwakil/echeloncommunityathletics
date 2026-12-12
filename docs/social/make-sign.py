"""Builds the court-night sign: QR (local, no online service) -> HTML -> PDF + PNG via headless Chrome."""
import qrcode, qrcode.image.svg, io, subprocess, pathlib, re
here = pathlib.Path(__file__).parent
URL = "https://www.pbsocial.ca/eca/schedule"
q = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_Q, border=0, box_size=10)
q.add_data(URL); q.make(fit=True)
m = q.get_matrix(); n = len(m)
rects = "".join(f'<rect x="{x}" y="{y}" width="1.02" height="1.02"/>' for y,r in enumerate(m) for x,v in enumerate(r) if v)
qr_svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n} {n}" shape-rendering="crispEdges" fill="#12382e">{rects}</svg>'
(here/"qr-schedule.svg").write_text(qr_svg)
bars = '''<svg viewBox="0 0 64 64" class="mark"><rect width="64" height="64" rx="14" fill="#12382e"/>
<rect x="10" y="38" width="7" height="16" rx="3" fill="#a7d48f"/><rect x="19" y="32" width="7" height="22" rx="3" fill="#f2c071"/>
<rect x="28" y="26" width="7" height="28" rx="3" fill="#83c8d5"/><rect x="37" y="20" width="7" height="34" rx="3" fill="#e8a6a1"/>
<rect x="46" y="13" width="7" height="41" rx="3" fill="#bdafe9"/></svg>'''
html = f'''<!DOCTYPE html><html><head><meta charset="utf-8"><title>Court-night sign</title><style>
@page {{ size: 8.5in 11in; margin: 0 }}
*{{box-sizing:border-box;margin:0}}
html,body{{width:8.5in;height:11in}}
body{{background:#fbfbf8;color:#15171a;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;display:flex;flex-direction:column;align-items:center;padding:.6in .7in;text-align:center}}
.brand{{display:flex;align-items:center;gap:.18in;color:#12382e;font-weight:800;font-size:22pt;letter-spacing:-.01em}}
.mark{{width:.8in;height:.8in}}
h1{{font-size:50pt;line-height:1.02;letter-spacing:-.03em;color:#12382e;margin-top:.45in;font-weight:800}}
.handle{{margin-top:.2in;background:#12382e;color:#fff;border-radius:.3in;padding:.14in .4in;font-size:34pt;font-weight:800;letter-spacing:-.01em}}
.rule{{display:flex;gap:6px;margin:.4in 0 .3in}} .rule i{{display:block;width:.7in;height:.1in;border-radius:.05in}}
.qrbox{{background:#fff;border:.05in solid #12382e;border-radius:.28in;padding:.3in;width:4in;height:4in}}
.qrbox svg{{width:100%;height:100%;display:block}}
h2{{font-size:36pt;margin-top:.3in;color:#12382e;font-weight:800;letter-spacing:-.02em}}
p{{font-size:18pt;color:#474c52;margin-top:.1in}}
.foot{{margin-top:auto;font-size:14pt;color:#474c52}}
</style></head><body>
<div class="brand">{bars}Echelon Community Athletics</div>
<h1>Follow us on Instagram</h1>
<div class="handle">@echeloncommunity.ca</div>
<div class="rule"><i style="background:#a7d48f"></i><i style="background:#f2c071"></i><i style="background:#83c8d5"></i><i style="background:#e8a6a1"></i><i style="background:#bdafe9"></i></div>
<div class="qrbox">{qr_svg}</div>
<h2>Book your next session</h2>
<p>Point your phone camera at the code</p>
<div class="foot">pbsocial.ca/eca/schedule &nbsp;·&nbsp; echeloncommunity.ca</div>
</body></html>'''
(here/"court-night-sign.html").write_text(html)
chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
f = (here/"court-night-sign.html").resolve().as_uri()
subprocess.run([chrome,"--headless=new","--disable-gpu","--no-pdf-header-footer",f"--print-to-pdf={here/'court-night-sign.pdf'}",f],check=True,capture_output=True)
subprocess.run([chrome,"--headless=new","--disable-gpu","--hide-scrollbars","--force-device-scale-factor=2","--window-size=816,1056",f"--screenshot={here/'court-night-sign.png'}",f],check=True,capture_output=True)

"""Renders the graphic slides for the launch kit and playbook (1080x1350, 4:5) with headless Chrome.

Run with no arguments to render everything, or pass name prefixes to render only those,
for example `python3 docs/social/make-posts.py town- tip-`.
"""
import subprocess, pathlib, sys, tempfile
ONLY = sys.argv[1:]
here = pathlib.Path(__file__).parent; out = here/"posts"; out.mkdir(exist_ok=True)
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
MARK = '''<svg viewBox="0 0 64 64" style="width:%s;height:%s"><rect width="64" height="64" rx="14" fill="%s"/>
<rect x="10" y="38" width="7" height="16" rx="3" fill="#a7d48f"/><rect x="19" y="32" width="7" height="22" rx="3" fill="#f2c071"/>
<rect x="28" y="26" width="7" height="28" rx="3" fill="#83c8d5"/><rect x="37" y="20" width="7" height="34" rx="3" fill="#e8a6a1"/>
<rect x="46" y="13" width="7" height="41" rx="3" fill="#bdafe9"/></svg>'''
BARS = '<div class="bars"><i style="background:#a7d48f"></i><i style="background:#f2c071"></i><i style="background:#83c8d5"></i><i style="background:#e8a6a1"></i><i style="background:#bdafe9"></i></div>'
CSS = '''*{box-sizing:border-box;margin:0}html,body{width:1080px;height:1350px}
body{background:#12382e;color:#fff;font-family:"Helvetica Neue",Helvetica,Arial,sans-serif;display:flex;flex-direction:column;padding:90px 80px;position:relative}
.top{display:flex;align-items:center;gap:22px;font-weight:800;font-size:34px;color:#cfe3d9}
.main{flex:1;display:flex;flex-direction:column;justify-content:center}
h1{font-size:112px;line-height:1.0;letter-spacing:-.035em;font-weight:800}
h2{font-size:64px;line-height:1.1;letter-spacing:-.02em;font-weight:800}
p{font-size:46px;line-height:1.3;color:#cfe3d9;margin-top:34px}
.bars{display:flex;gap:14px;position:absolute;left:80px;right:80px;bottom:90px}.bars i{flex:1;height:18px;border-radius:9px}
.foot{position:absolute;left:80px;bottom:140px;font-size:34px;color:#a7d48f;font-weight:700}
.big{font-size:150px;font-weight:800;color:#a7d48f;line-height:1;margin-bottom:30px}
.split{display:flex;flex-direction:column;gap:28px}.blk{border-radius:36px;padding:56px 54px}
'''
def page(body, name):
    if ONLY and not any(name.startswith(prefix) for prefix in ONLY): return
    f = pathlib.Path(tempfile.mkdtemp())/"s.html"
    f.write_text(f'<!DOCTYPE html><meta charset="utf-8"><style>{CSS}</style><body>{body}</body>')
    subprocess.run([CHROME,"--headless=new","--disable-gpu","--hide-scrollbars","--window-size=1080,1350",f"--screenshot={out/name}",f.as_uri()],check=True,capture_output=True)
top = '<div class="top">'+MARK%("78px","78px","#0c2a22")+'Echelon Community Athletics</div>'
page(top+'<div class="main"><h1>A place to play for everyone,</h1><p style="font-size:64px;color:#a7d48f;font-weight:800;margin-top:20px">in every community we reach.</p></div><div class="foot">Not-for-profit rec sport · Durham Region</div>'+BARS,"post1-who-we-are.png")
steps=[("How to join a session","Four slides. One minute.","1/4"),("Tap the link in our bio","It opens this season's schedule.","2/4"),("Pick your town and night","Learn-to-play sessions in school gyms across Durham Region.","3/4"),("Register, then show up","Bring clean indoor court shoes and water.","4/4")]
for i,(h,s,c) in enumerate(steps,1):
    num = '' if i==1 else f'<div class="big">{i-1}</div>'
    page(top+f'<div class="main">{num}<h1 style="font-size:{104 if i>1 else 118}px">{h}</h1><p>{s}</p></div><div class="foot">{c}</div>'+BARS,f"post2-how-to-join-{i}.png")
page(top+'<div class="main"><h2 style="margin-bottom:40px">Learn-to-play pickleball</h2><div class="split"><div class="blk" style="background:#17703d"><h1 style="font-size:96px">1 hour of coaching</h1></div><div class="blk" style="background:#f2c071;color:#15171a"><h1 style="font-size:96px">1 hour of real games</h1></div></div><p>Jan–Feb 2027 · 7–8 weekly sessions · school gyms</p></div>'+BARS,"post3-learn-to-play.png")
towns=[("4","bowmanville","Bowmanville","Mondays","Charles Bowman Public School","6–8 p.m. and 8:15–10 p.m.","Jan 4 – Feb 22 · $161"),
("6","port-perry","Port Perry","Tuesdays","RH Cornish Public School","6–8 p.m. and 8–10 p.m.","Jan 5 – Feb 23 · $215"),
("7","courtice","Courtice","Thursdays","Good Shepherd Elementary School","6–8 p.m. and 8–10 p.m.","Jan 7 – Feb 25 · $215"),
("9","whitby","Whitby","Thursdays","St. Leo Catholic School","8–10 p.m.","Jan 7 – Feb 25 · $215")]
for n,slug,t,day,venue,time,when in towns:
    extra = '<p style="font-size:36px;margin-top:40px;color:#a7d48f">Also: Pickering · Newcastle · Uxbridge</p>' if slug=="whitby" else ''
    page(top+f'<div class="main"><p style="margin:0 0 10px;color:#a7d48f;font-weight:700">Pickleball in</p><h1 style="font-size:130px">{t}</h1><p style="color:#fff;font-weight:800;font-size:56px">{day} · {time}</p><p>{venue}<br>{when}</p>{extra}</div><div class="foot">Link in bio for the schedule</div>'+BARS,f"post{n}-{slug}.png")

# Pre-season reminders (schedule checked 12 Dec 2026)
WEEK = [("Mon","Bowmanville · Pickering"),("Tue","Port Perry"),("Wed","Uxbridge"),("Thu","Courtice · Whitby"),("Fri","Newcastle")]
rows = "".join(f'<div style="display:flex;gap:30px;font-size:46px;padding:18px 0;border-top:2px solid #2a5a4c"><b style="width:120px;color:#a7d48f">{d}</b><span>{t}</span></div>' for d,t in WEEK)
for slug,h,sub in [("reminder-dec28","Winter season starts Jan 4","Learn-to-play and beginner pickleball, Jan–Feb 2027"),("reminder-jan2","We start this Monday","Register before your first night")]:
    page(top+f'<div class="main"><h1 style="font-size:100px">{h}</h1><p style="margin:24px 0 40px">{sub}</p>{rows}</div><div class="foot">Link in bio to register</div>'+BARS,f"{slug}.png")

# Playbook town cards (schedule checked 18 Dec 2026). Newcastle plays six nights spread between
# its first and last dates, so its card gives the range rather than "from".
more_towns=[("pickering","Pickering","Mondays","Altona Forest Public School","8–10 p.m.","8 nights from Jan 4 · $215"),
("newcastle","Newcastle","Fridays","Newcastle Public School","6–8 p.m.","6 nights, Jan 8 – Feb 26 · $161"),
("uxbridge","Uxbridge","Wednesdays","Scott Central Public School","8:15–10 p.m.","8 nights from Jan 6 · $215")]
for slug,t,day,venue,time,when in more_towns:
    page(top+f'<div class="main"><p style="margin:0 0 10px;color:#a7d48f;font-weight:700">Pickleball in</p><h1 style="font-size:130px">{t}</h1><p style="color:#fff;font-weight:800;font-size:56px">{day} · {time}</p><p>{venue}<br>{when}</p></div><div class="foot">Link in bio for the schedule</div>'+BARS,f"town-{slug}.png")

# Playbook tip cards. The wording follows the guides at echeloncommunity.ca/guides.
tips=[("serve","Serve underhand, diagonally.","The ball has to land in the service box across from you, past the kitchen."),
("two-bounce","Let it bounce once on each side.","After the serve, the ball must bounce once on each side before anyone hits it out of the air."),
("kitchen","No volleys in the kitchen.","You can’t hit the ball out of the air while touching the 7-foot zone by the net, or its line."),
("scoring","Three numbers before every serve.","In doubles: your score, their score, then server 1 or 2. Games usually go to 11, win by 2."),
("first-night","Your first night.","Bring clean indoor court shoes, water, and a paddle if you have one. We’ll show you the rest.")]
for slug,h,sub in tips:
    page(top+f'<div class="main"><p style="margin:0 0 24px;color:#a7d48f;font-weight:700">Beginner tip</p><h1 style="font-size:104px">{h}</h1><p>{sub}</p></div><div class="foot">More at echeloncommunity.ca/guides</div>'+BARS,f"tip-{slug}.png")

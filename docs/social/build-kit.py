"""Single source for the social launch kit. Emits kit.md and kit.html (the artifact page)."""
import html, base64, pathlib
here = pathlib.Path(__file__).parent
SCHED = "https://www.pbsocial.ca/eca/schedule"
SITE = "https://echeloncommunity.ca"
PB = SITE + "/programs/pickleball/"
BIO = "Link in bio 👆 for this season's schedule."
CONSENT = "Before you post: only use photos of people who have said yes. Ask on the night, and take a post down if someone asks."

posts = [
 dict(n=1, title="Who we are", kind="Graphic",
  visual="Square graphic, dark green (#12382e) background. Centre the five-bar mark from the website. Under it, in white: “A place to play for everyone, in every community we reach.” No photos of people needed.",
  caption="""Hi, we're Echelon Community Athletics 👋

We're a Canadian not-for-profit in Durham Region, Ontario. Our mission is to promote physical health, active living and community connection through accessible recreational sports.

We're starting with pickleball. Program fees pay for gyms, coaches and equipment, and any surplus goes back into programs.

A place to play for everyone, in every community we reach.

Follow along for session nights, new towns and how to join. """+BIO,
  tags="#DurhamRegion #DurhamPickleball #PickleballOntario #NotForProfit #CommunitySport #ActiveLiving #Ajax #Oshawa #Whitby #Bowmanville"),
 dict(n=2, title="How to join", kind="Carousel · 4 graphics",
  visual="Four square graphics in the same dark green. Slide 1: “How to join a session”. Slide 2: “1. Tap the link in our bio”. Slide 3: “2. Pick your town and night”. Slide 4: “3. Register, then bring clean indoor court shoes and water”. One short line per slide, large white text, a colour bar from the mark along the bottom.",
  caption="""New here? Joining takes about a minute.

1️⃣ Tap the link in our bio
2️⃣ Pick your town and night
3️⃣ Register, then bring clean indoor court shoes and water

Our learn-to-play sessions are built for people who have never picked up a paddle. """+BIO,
  tags="#DurhamPickleball #PickleballOntario #LearnToPlay #DurhamRegion #Oshawa #Whitby #Bowmanville #PortPerry #Courtice"),
 dict(n=3, title="Learn-to-play explainer", kind="Graphic",
  visual="Square graphic split in two blocks. Left block (green #17703d): “1 hour of coaching”. Right block (gold #f2c071, dark text): “1 hour of real games”. Under it: “Jan–Feb 2027 · 7–8 weekly sessions · school gyms”.",
  caption="""What is learn-to-play pickleball? 🏓

An hour of coaching, then an hour of real games. It's built for people who have never played, and for anyone who wants their game to feel easier.

📅 7–8 weekly sessions, January–February 2027
🏫 School gymnasiums across Durham Region
💲 $161–$215 per season depending on the town

Bring comfortable clothes, clean indoor court shoes and a water bottle. """+BIO,
  tags="#LearnToPlayPickleball #BeginnerPickleball #DurhamPickleball #PickleballOntario #DurhamRegion #Pickering #Oshawa #Whitby #Ajax"),
 dict(n=4, title="Town: Bowmanville", kind="Graphic or photo",
  visual="Graphic: dark green, “Bowmanville” large, “Mondays · Charles Bowman Public School” under it. If you have a consented photo of a gym net, use it with the same text over a dark overlay.",
  caption="""Bowmanville, we're coming to your gym 🏓

📍 Charles Bowman Public School
🗓 Mondays, Jan 4 – Feb 22
⏰ 6–8 p.m. and 8:15–10 p.m. (two time slots)
💲 $161 per season

Check which slot suits you at the link in our bio.""",
  tags="#Bowmanville #Clarington #DurhamRegion #DurhamPickleball #PickleballOntario #LearnToPlay #BeginnerPickleball"),
 dict(n=5, title="Session night: nets and shoes", kind="Photo",
  visual="Shoot before or between games, so nobody's face is the subject. Wide shot of a gym with nets up and lines taped, then a close shot of paddles and balls on a bench or a row of court shoes along the sideline. Portrait 4:5, shot from chest height. Natural light from the gym is fine.",
  caption="""Session night starts before the first serve 🏫

Nets up, lines down, paddles ready. Every week, a school gym becomes a pickleball court.

Come and play in one near you. """+BIO,
  tags="#PickleballNight #DurhamPickleball #PickleballOntario #DurhamRegion #CommunitySport #ActiveLiving #SchoolGym"),
 dict(n=6, title="Town: Port Perry", kind="Graphic or photo",
  visual="Same template as Bowmanville: “Port Perry” large, “Tuesdays · RH Cornish Public School” beneath.",
  caption="""Port Perry pickleball 🏓

📍 RH Cornish Public School
🗓 Tuesdays, Jan 5 – Feb 23
⏰ 6–8 p.m. and 8–10 p.m. (two time slots)
💲 $215 per season

Pick your slot at the link in our bio.""",
  tags="#PortPerry #Scugog #DurhamRegion #DurhamPickleball #PickleballOntario #LearnToPlay #BeginnerPickleball"),
 dict(n=7, title="Town: Courtice", kind="Graphic or photo",
  visual="Same template: “Courtice” large, “Thursdays · Good Shepherd Elementary School” beneath.",
  caption="""Courtice, Thursday nights are for pickleball 🏓

📍 Good Shepherd Elementary School
🗓 Thursdays, Jan 7 – Feb 25
⏰ 6–8 p.m. and 8–10 p.m. (two time slots)
💲 $215 per season

Find the right slot at the link in our bio.""",
  tags="#Courtice #Clarington #Oshawa #DurhamRegion #DurhamPickleball #PickleballOntario #LearnToPlay #BeginnerPickleball"),
 dict(n=8, title="Session night: the crowd", kind="Photo",
  visual="Shoot at the end of a night, with players' OK. Ask a group at the net to hold their paddles up, or catch a doubles rally from behind the baseline (backs and paddles, no faces needed). Portrait 4:5, shot from chest height. Say “Is it OK if I post this?” before you put it up, and tag only people who ask to be tagged.",
  caption="""This is what it's about 🧡

Neighbours meeting at the net, laughing at the one that clipped the tape, going home a little more active than they arrived.

Thanks to everyone who came out and said yes to a photo. """+BIO,
  tags="#PickleballCommunity #DurhamPickleball #PickleballOntario #DurhamRegion #ActiveLiving #CommunitySport #Ajax #Oshawa #Whitby"),
 dict(n=9, title="Town: Whitby, plus more towns", kind="Graphic or photo",
  visual="Same template: “Whitby” large, “Thursdays · St. Leo Catholic School”. Small line at the bottom: “Also: Pickering · Newcastle · Uxbridge”.",
  caption="""Whitby, there's a spot for you 🏓

📍 St. Leo Catholic School
🗓 Thursdays, Jan 7 – Feb 25
⏰ 8–10 p.m.
💲 $215 per season

We're also running sessions in Pickering, Newcastle and Uxbridge, along with Bowmanville, Port Perry and Courtice. See them all at the link in our bio.""",
  tags="#Whitby #Pickering #Newcastle #Uxbridge #DurhamRegion #DurhamPickleball #PickleballOntario #LearnToPlay #BeginnerPickleball"),
]
pins = [("#2 How to join","Answers the first question every newcomer has."),("#3 Learn-to-play explainer","Says what the program is and what it costs."),("#1 Who we are","Shows there is a real not-for-profit behind it.")]

fb_intro = "Not-for-profit rec sport in Durham Region. Learn-to-play pickleball in towns across the region."
fb_about = """Echelon Community Athletics is a Canadian not-for-profit making sport and recreation open to everyone, starting in Durham Region, Ontario.

Our mission is to promote physical health, active living and community connection through accessible recreational sports programs.

We're starting with learn-to-play pickleball: an hour of coaching, then an hour of real games, in school gymnasiums. It's built for people who have never played, and for anyone who wants their game to feel easier.

See open sessions and register: """ + SCHED + """
Website: """ + SITE + """
Instagram: @echeloncommunity.ca"""
fb_post = """Welcome to the Echelon Community Athletics page! 🏓

We're a not-for-profit offering learn-to-play pickleball in school gyms across Durham Region. You get an hour of coaching, then an hour of real games. You don't need any experience.

Winter sessions run January to February 2027 in Bowmanville, Port Perry, Courtice, Newcastle, Pickering, Uxbridge and Whitby. Pick your town and night here: """ + SCHED + """

More about us: """ + PB + """
We're also on Instagram: @echeloncommunity.ca

Questions? Ask in the comments and we'll get back to you."""
fb_steps = [
 "Open the Echelon Community Athletics Page on Facebook, switching into the Page profile if asked.",
 "Click “Edit Page info” (on a phone: the pencil or ⋯ menu, then Edit Page). Menu names move around, so look for the About or Page info screen.",
 "Paste the Intro text (101 characters max) into the short intro or “Bio” field.",
 "Paste the longer About text into Description (sometimes labelled Story or About).",
 "Website: add " + SITE + ". Add " + SCHED + " as a second website or link if there's room.",
 "Add Instagram: in the contact or social links, add the handle echeloncommunity.ca. If the Page is already linked to Instagram in Meta Business, you can leave this.",
 "Create the post: click Create post, paste the first-post text, and add a photo (the “Who we are” graphic is a good one). Facebook makes pasted links clickable, so keep the full links.",
 "Pin it: on the post, click ⋯ then “Pin post”, so it stays at the top of the Page.",
 "Optional: set the Page's action button to “Sign up” or “Learn more” and point it at " + SCHED + ".",
]
ig_steps = [
 "In Instagram, tap + then Post, and choose the photo or carousel.",
 "Paste the caption. Paste the hashtags at the end of the caption, or as the first comment.",
 "Add alt text (Advanced settings, Write alt text) describing the image in one sentence.",
 "Skip tagging people unless they asked you to.",
 "Share. Then pin: open your profile, tap the post, tap ⋯, and choose “Pin to your profile”. Pin #2, #3 and #1.",
]
rhythm_intro = "Post three times a week for the first three weeks, which gets the first nine up. After that, two feed posts a week plus Stories on session nights. Keep one town post in the mix every week so the grid keeps pointing at the schedule."
rhythm = [
 ("Weeks 1–3","Post the nine in order, about three a week (for example Monday, Wednesday, Friday). Pin #2, #3 and #1 once they're all up. Mirror each post on Facebook, in plain words with full links."),
 ("Every week after","Monday: a town post, rotating through Pickering, Newcastle, Uxbridge, then back to the towns already posted. Say which sessions are open, from the live schedule that day."),
 ("","Wednesday or Thursday: a session-night photo or a 15–30 second Reel, from a night when players have said yes to being filmed."),
 ("","Friday: one tip or explainer from the guides at echeloncommunity.ca/guides (rules, kitchen rules, scoring, beginner advice). Retell it in two or three sentences and point to the guide."),
 ("Stories","On session nights, post a Story or two of the room setting up, with the schedule link sticker. Reshare anyone who tags you, with their OK."),
 ("Before ads","Run ads only once you have nine posts and a few weeks of regular posting, so people who tap through find a living account."),
]
checks = [
 "Spots and slots change. Before each town post, open the schedule and confirm the town, night, time and price.",
 "Photo consent: ask first, post only people who said yes, remove on request.",
 "Echelon is a not-for-profit, not a registered charity, so never ask for “donations” or promise tax receipts.",
 "Ajax and Oshawa are in the bio but have no sessions on the live schedule right now. Posts #4–#9 only name towns that do.",
 "The schedule's slot names for Bowmanville (Beginner at 6, Learn-to-Play at 8:15) differ from the repo's series file. The captions avoid level names for that reason.",
]
links = [SCHED, SITE, PB, SITE+"/guides/pickleball-for-beginners/", "https://www.pbsocial.ca/o/eca", "https://www.instagram.com/echeloncommunity.ca/"]

# ---------- markdown ----------
md = ["# Instagram launch kit: @echeloncommunity.ca\n", "> "+CONSENT+"\n", "## 1. First 9 Instagram posts, in posting order\n"]
for p in posts:
    md += [f"### Post {p['n']}: {p['title']} ({p['kind']})\n", f"**Photo or graphic:** {p['visual']}\n", "**Caption:**\n", "```text", p['caption'], "```\n", "**Hashtags:** "+p['tags']+"\n"]
md += ["### Pin these 3\n"]+[f"- {a}: {b}" for a,b in pins]
md += ["\n### How to post each one\n"]+[f"{i}. {s}" for i,s in enumerate(ig_steps,1)]
md += ["\n## 2. Facebook Page copy\n", "**Intro (short, under 101 characters):**\n","```text",fb_intro,"```\n","**About / description:**\n","```text",fb_about,"```\n","**First post:**\n","```text",fb_post,"```\n","**Where to paste each:**\n"]+[f"{i}. {s}" for i,s in enumerate(fb_steps,1)]
md += ["\n## 3. Court-night sign\n","Files: `court-night-sign.pdf` (letter, print this) and `court-night-sign.png`. QR points to "+SCHED+". Regenerate with `python3 docs/social/make-sign.py`.\n","## 4. Posting rhythm\n",rhythm_intro+"\n"]+[f"- **{a}** {b}".replace("**** ","") for a,b in rhythm]
md += ["\n## Check before posting\n"]+[f"- {c}" for c in checks]
(here/"kit.md").write_text("\n".join(md)+"\n")

# ---------- html ----------
e = html.escape
def box(t, label="Copy"):
    return f'<div class="copy"><pre>{e(t)}</pre><button type="button" data-copy>{label}</button></div>'
png = base64.b64encode((here/"court-night-sign.png").read_bytes()).decode()
H = ['''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Instagram launch kit: @echeloncommunity.ca</title>
<meta name="claude:search" content="Social media launch kit for a not-for-profit pickleball organization: nine first Instagram posts with captions and hashtags, Facebook Page copy, a printable court-night QR sign and a posting rhythm. A long single-page guide with copy buttons.">
<style>
:root{--bg:#fbfbf8;--ink:#15171a;--ink2:#474c52;--green:#12382e;--line:#e2e2da;--link:#0a6a4e}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif}
main{max-width:820px;margin:0 auto;padding:24px 18px 80px}
header{background:var(--green);color:#fff;padding:28px 18px}header div{max-width:820px;margin:0 auto}
header h1{margin:0 0 6px;font-size:clamp(26px,5vw,38px);letter-spacing:-.02em}header p{margin:0;color:#cfe3d9}
.bars{display:flex;gap:6px;margin-top:14px}.bars i{width:34px;height:7px;border-radius:4px}
nav{position:sticky;top:0;background:#fffe;backdrop-filter:blur(6px);border-bottom:1px solid var(--line);z-index:5}nav div{max-width:820px;margin:0 auto;padding:8px 18px;display:flex;gap:16px;flex-wrap:wrap;font-size:14px}
a{color:var(--link)}h2{font-size:26px;letter-spacing:-.02em;margin:44px 0 8px;color:var(--green)}h3{margin:0 0 4px;font-size:19px}
.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:18px;margin:16px 0}
.num{display:inline-block;background:var(--green);color:#fff;border-radius:50%;width:28px;height:28px;text-align:center;line-height:28px;font-size:14px;margin-right:8px;font-weight:700}
.kind{color:var(--ink2);font-size:13px;margin-bottom:8px}.label{font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--ink2);margin:12px 0 4px}
.copy{position:relative}.copy pre{margin:0;white-space:pre-wrap;word-wrap:break-word;font:inherit;background:#f2f2ed;border-radius:12px;padding:14px 14px 14px;padding-right:76px}
.copy button{position:absolute;top:8px;right:8px;border:0;background:var(--green);color:#fff;border-radius:8px;padding:6px 12px;font:600 13px inherit;cursor:pointer}
.tags .copy pre{color:var(--link);font-size:14px}
.note{background:#fbf2d3;border-radius:12px;padding:12px 14px;margin:14px 0}
ol,ul{padding-left:22px}li{margin:4px 0}
.sign{display:grid;grid-template-columns:240px 1fr;gap:20px;align-items:start}.sign img{width:100%;border:1px solid var(--line);border-radius:8px}
@media(max-width:620px){.sign{grid-template-columns:1fr}}
.pin{display:flex;gap:10px;align-items:baseline}
code{background:#f2f2ed;padding:1px 5px;border-radius:5px;font-size:14px}
</style></head><body>
<header><div><h1>Instagram launch kit</h1><p>@echeloncommunity.ca · Echelon Community Athletics · Durham Pickleball</p><div class="bars"><i style="background:#a7d48f"></i><i style="background:#f2c071"></i><i style="background:#83c8d5"></i><i style="background:#e8a6a1"></i><i style="background:#bdafe9"></i></div></div></header>
<nav><div><a href="#posts">9 posts</a><a href="#facebook">Facebook</a><a href="#sign">Court sign</a><a href="#rhythm">Rhythm</a><a href="#checks">Check first</a></div></nav><main>
<div class="note"><b>Photo consent.</b> ''' + e(CONSENT) + ''' Facts come from the Echelon site data and the live PB Social schedule, checked 12 Dec 2026.</div>
<h2 id="posts">1. First 9 Instagram posts, in posting order</h2>''']
for p in posts:
    H.append(f'<div class="card"><h3><span class="num">{p["n"]}</span>{e(p["title"])}</h3><div class="kind">{e(p["kind"])}</div><div class="label">Photo or graphic</div><div>{e(p["visual"])}</div><div class="label">Caption</div>{box(p["caption"])}<div class="label">Hashtags</div><div class="tags">{box(p["tags"])}</div></div>')
H.append('<div class="card"><h3>Pin these 3</h3><ol>'+"".join(f"<li><b>{e(a)}</b>: {e(b)}</li>" for a,b in pins)+'</ol><div class="label">How to post each one</div><ol>'+"".join(f"<li>{e(s)}</li>" for s in ig_steps)+'</ol></div>')
H.append('<h2 id="facebook">2. Facebook Page copy</h2><p>For the existing “Echelon Community Athletics” Page. Many 55+ players are on Facebook more than Instagram, so the copy uses full links and plain words.</p><div class="card"><div class="label">Intro (under 101 characters)</div>'+box(fb_intro)+f'<div class="label">About / description</div>{box(fb_about)}<div class="label">First post</div>{box(fb_post)}</div><div class="card"><h3>Where to paste each</h3><ol>'+"".join(f"<li>{e(s)}</li>" for s in fb_steps)+'</ol></div>')
H.append(f'<h2 id="sign">3. Court-night sign</h2><div class="card sign"><img alt="Printable court-night sign preview" src="data:image/png;base64,{png}"><div><p>Letter size, PDF and PNG. “Follow us on Instagram @echeloncommunity.ca”, with a QR code that opens <a href="{SCHED}">{SCHED}</a> (“Book your next session”). The QR was generated locally and test-decoded.</p><p>Print on letter paper, tape it at the court or the sign-in table. The files are <code>court-night-sign.pdf</code> and <code>court-night-sign.png</code> in <code>docs/social/</code> in the Echelon repo, and have been sent to you directly.</p></div></div>')
H.append('<h2 id="rhythm">4. Posting rhythm</h2><div class="card"><p>'+e(rhythm_intro)+'</p><ul>'+"".join(f"<li>{('<b>'+e(a)+':</b> ') if a else ''}{e(b)}</li>" for a,b in rhythm)+'</ul></div>')
H.append('<h2 id="checks">Check before posting</h2><div class="card"><ul>'+"".join(f"<li>{e(c)}</li>" for c in checks)+'</ul></div><h2>Links used</h2><div class="card"><ul>'+"".join(f'<li><a href="{u}">{u}</a></li>' for u in links)+'</ul></div>')
H.append('''</main><script>
document.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){
var t=b.parentNode.querySelector('pre').textContent;
function ok(){b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1500)}
function fb(){var r=document.createRange();r.selectNodeContents(b.parentNode.querySelector('pre'));var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected'}
try{navigator.clipboard.writeText(t).then(ok,fb)}catch(e){fb()}})});
</script></body></html>''')
(here/"kit.html").write_text("".join(H))
# length checks
print("intro len",len(fb_intro))
for p in posts:
    n=len(p['tags'].split()); print(p['n'],n,len(p['caption']+"\n"+p['tags']))

const express = require('express');
const crypto = require('crypto');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Configuration ────────────────────────────────────────────────────────────
// Your actual download URL (never exposed to the client directly)
const REAL_DOWNLOAD_URL = process.env.DOWNLOAD_URL || 'https://www.dropbox.com/scl/fi/wop9wdlf9c4h44a4v5ere/NightTools.zip?rlkey=jrxwhv94ksisx09p49p8eb58l&st=rdmg10g9&dl=1';

// ─── Token store ──────────────────────────────────────────────────────────────
// Tokens expire after 10 minutes, max 500 active tokens, single-use
const tokens = new Map();
const MAX_TOKENS = 500;
const TOKEN_TTL_MS = 10 * 60 * 1000;

function cleanExpiredTokens() {
    const now = Date.now();
    for (const [key, val] of tokens) {
        if (now - val.created > TOKEN_TTL_MS) tokens.delete(key);
    }
    if (tokens.size > MAX_TOKENS) {
        const sorted = [...tokens.entries()].sort((a, b) => a[1].created - b[1].created);
        for (let i = 0; i < sorted.length - MAX_TOKENS; i++) tokens.delete(sorted[i][0]);
    }
}

// ─── Static files ─────────────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));

// ─── API: Generate a random download page URL ─────────────────────────────────
// Call this from the website. Returns a long, unguessable path like:
//   /dl/a7f3b2c1/d8e4f6a2/9c0b3e7f/<token>
// The path is random every time so no one can share/hardcode it.
app.get('/api/get-download', (req, res) => {
    cleanExpiredTokens();

    const token = crypto.randomBytes(20).toString('hex');  // 40 char token
    tokens.set(token, { created: Date.now() });

    // 5 random decoy segments + the real token = long impossible-to-guess URL
    const decoys = Array.from({ length: 5 }, () => crypto.randomBytes(6).toString('hex'));
    const obfuscatedPath = `/dl/${decoys.join('/')}/${token}`;

    res.json({ success: true, path: obfuscatedPath });
});

// ─── Download page: show a nice GUI with the download button ──────────────────
// When the browser lands on the obfuscated URL, render a styled download page.
app.get('/dl/:s1/:s2/:s3/:s4/:s5/:token', (req, res) => {
    const { token } = req.params;
    const entry = tokens.get(token);

    if (!entry) {
        return res.status(410).send(expiredPage());
    }

    res.send(downloadPage(token));
});

// ─── API: Actually serve the download ─────────────────────────────────────────
// The download page's button hits this. Redirects to the real file.
app.get('/api/grab/:token', (req, res) => {
    const { token } = req.params;
    const entry = tokens.get(token);

    if (!entry) {
        return res.status(410).send(expiredPage());
    }

    // Delete token (single-use)
    tokens.delete(token);

    // Redirect to the actual download
    res.redirect(REAL_DOWNLOAD_URL);
});

// ─── Catch-all ────────────────────────────────────────────────────────────────
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// ─── Download page HTML ───────────────────────────────────────────────────────
function downloadPage(token) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NightTools - Download</title>
    <link rel="icon" href="https://cdn.corenexis.com/f/aU38sHOF0mP.png">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Inter', system-ui, sans-serif;
            background: #0a0a0f;
            color: #e5e7eb;
            min-height: 100vh;
            display: flex;
            justify-content: center;
            align-items: center;
            overflow: hidden;
            position: relative;
        }

        /* Animated gradient background */
        .bg {
            position: fixed; inset: 0; z-index: 0; pointer-events: none;
            background:
                radial-gradient(ellipse 80% 60% at 50% 0%, rgba(124,58,237,0.12) 0%, transparent 60%),
                radial-gradient(ellipse 60% 50% at 80% 80%, rgba(96,165,250,0.06) 0%, transparent 50%);
        }

        /* Floating orbs */
        .orb {
            position: fixed; border-radius: 50%; pointer-events: none; z-index: 0;
            filter: blur(80px); opacity: 0.04;
        }
        .orb-1 { width: 400px; height: 400px; background: #a78bfa; top: -10%; left: -5%; animation: float 20s ease-in-out infinite; }
        .orb-2 { width: 300px; height: 300px; background: #60a5fa; bottom: 10%; right: -5%; animation: float 25s ease-in-out infinite reverse; }
        @keyframes float {
            0%,100% { transform: translate(0,0) scale(1); }
            50% { transform: translate(30px,-40px) scale(1.05); }
        }

        /* Particles */
        #particles { position: fixed; inset: 0; z-index: 0; pointer-events: none; }

        /* Card */
        .card {
            position: relative; z-index: 1;
            text-align: center;
            padding: 48px 44px;
            background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.07);
            border-radius: 20px;
            max-width: 440px; width: 90%;
            animation: cardIn 0.8s cubic-bezier(0.16,1,0.3,1) forwards;
            opacity: 0; transform: translateY(30px) scale(0.97);
        }
        @keyframes cardIn {
            to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .logo { width: 64px; height: 64px; border-radius: 16px; margin: 0 auto 20px; }
        .card h1 { font-size: 26px; font-weight: 800; letter-spacing: -0.03em; margin-bottom: 8px; }
        .card p { font-size: 14px; color: #9ca3af; margin-bottom: 28px; line-height: 1.6; }

        .version {
            display: inline-flex; align-items: center; gap: 6px;
            padding: 4px 12px; border-radius: 6px;
            background: rgba(167,139,250,0.1); border: 1px solid rgba(167,139,250,0.15);
            font-size: 12px; font-weight: 600; color: #a78bfa;
            margin-bottom: 24px;
        }

        /* Download button */
        .dl-btn {
            display: inline-flex; align-items: center; gap: 10px;
            padding: 16px 40px;
            background: linear-gradient(135deg, #a78bfa, #7c3aed);
            color: #fff; border: none; border-radius: 12px;
            font-family: 'Inter', system-ui, sans-serif;
            font-size: 16px; font-weight: 700;
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.16,1,0.3,1);
            animation: pulse 2.5s ease-in-out infinite;
        }
        .dl-btn:hover {
            transform: translateY(-3px);
            box-shadow: 0 12px 40px rgba(124,58,237,0.5);
        }
        .dl-btn:active { transform: translateY(0); }
        @keyframes pulse {
            0%,100% { box-shadow: 0 4px 20px rgba(124,58,237,0.3); }
            50% { box-shadow: 0 4px 40px rgba(124,58,237,0.5), 0 0 80px rgba(124,58,237,0.12); }
        }
        .dl-btn.loading { pointer-events: none; opacity: 0.7; }
        .dl-btn.loading svg { animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        .meta {
            display: flex; justify-content: center; gap: 16px;
            margin-top: 20px; font-size: 12px; color: #6b7280;
        }
        .meta span { display: flex; align-items: center; gap: 4px; }
        .dot { width: 3px; height: 3px; border-radius: 50%; background: #6b7280; }

        /* Glow behind card */
        .glow {
            position: absolute; top: -40%; left: 50%; transform: translateX(-50%);
            width: 300px; height: 300px;
            background: radial-gradient(ellipse, rgba(124,58,237,0.15) 0%, transparent 70%);
            filter: blur(50px); pointer-events: none; z-index: -1;
        }
    </style>
</head>
<body>
    <div class="bg"></div>
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <canvas id="particles"></canvas>

    <div class="card">
        <div class="glow"></div>
        <img src="https://cdn.corenexis.com/f/aU38sHOF0mP.png" alt="NightTools" class="logo">
        <h1>NightTools</h1>
        <div class="version">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M8 12l3 3 5-5"/></svg>
            v1.0 - Ready to download
        </div>
        <p>Your all-in-one Steam toolkit. Add free games, manage your library, bypass restrictions, and customize your Steam experience.</p>

        <button class="dl-btn" id="dlBtn" onclick="grabDownload()">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            Download NightTools
        </button>

        <div class="meta">
            <span>Windows 10/11</span>
            <span class="dot"></span>
            <span>~25 MB</span>
            <span class="dot"></span>
            <span>Free</span>
        </div>
    </div>

    <script>
        async function grabDownload() {
            const btn = document.getElementById('dlBtn');
            btn.classList.add('loading');
            btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="50" stroke-dashoffset="20"/></svg> Starting download...';
            setTimeout(() => { window.location.href = '/api/grab/${token}'; }, 500);
        }

        // Particles
        (function(){
            const c = document.getElementById('particles'), ctx = c.getContext('2d');
            let w, h, pts = [], mouse = {x:null,y:null};
            function resize(){ w = c.width = innerWidth; h = c.height = innerHeight; }
            resize(); addEventListener('resize', resize);
            class P {
                constructor(){ this.x = Math.random()*w; this.y = Math.random()*h; this.s = Math.random()*1.2+0.4; this.dx = (Math.random()-0.5)*0.3; this.dy = (Math.random()-0.5)*0.3; this.o = Math.random()*0.3+0.1; this.h = Math.random()>0.5?260:220; }
                update(){ this.x+=this.dx; this.y+=this.dy; if(mouse.x){const dx=mouse.x-this.x,dy=mouse.y-this.y,d=Math.sqrt(dx*dx+dy*dy);if(d<120){this.x-=dx*(120-d)/120*0.01;this.y-=dy*(120-d)/120*0.01;}} if(this.x<-10)this.x=w+10;if(this.x>w+10)this.x=-10;if(this.y<-10)this.y=h+10;if(this.y>h+10)this.y=-10; }
                draw(){ ctx.beginPath(); ctx.arc(this.x,this.y,this.s,0,Math.PI*2); ctx.fillStyle='hsla('+this.h+',70%,70%,'+this.o+')'; ctx.fill(); }
            }
            for(let i=0;i<Math.min(Math.floor(w*h/15000),60);i++) pts.push(new P());
            function loop(){ ctx.clearRect(0,0,w,h); pts.forEach(p=>{p.update();p.draw();}); for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.sqrt(dx*dx+dy*dy);if(d<150){ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.strokeStyle='rgba(167,139,250,'+(1-d/150)*0.08+')';ctx.lineWidth=0.5;ctx.stroke();}} requestAnimationFrame(loop); }
            loop();
            document.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
            document.addEventListener('mouseleave',()=>{mouse.x=null;mouse.y=null;});
        })();
    </script>
</body>
</html>`;
}

// ─── Expired page HTML ────────────────────────────────────────────────────────
function expiredPage() {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NightTools - Link Expired</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
    <style>
        *, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Inter', system-ui, sans-serif;
            background: #0a0a0f; color: #e5e7eb;
            min-height: 100vh; display: flex; justify-content: center; align-items: center;
        }
        .box {
            text-align: center; padding: 48px 40px;
            background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07);
            border-radius: 20px; max-width: 400px;
        }
        .icon { font-size: 48px; margin-bottom: 16px; }
        h2 { font-size: 22px; font-weight: 700; margin-bottom: 8px; }
        p { font-size: 14px; color: #9ca3af; margin-bottom: 24px; line-height: 1.6; }
        a {
            display: inline-block; padding: 12px 28px;
            background: rgba(167,139,250,0.1); border: 1px solid rgba(167,139,250,0.2);
            border-radius: 10px; color: #a78bfa; font-weight: 600; font-size: 14px;
            text-decoration: none; transition: all 0.2s;
        }
        a:hover { background: rgba(167,139,250,0.2); transform: translateY(-1px); }
    </style>
</head>
<body>
    <div class="box">
        <div class="icon">&#128683;</div>
        <h2>Link Expired</h2>
        <p>This download link has expired or was already used. Each link is single-use for security.</p>
        <a href="/">Go back to NightTools</a>
    </div>
</body>
</html>`;
}

// ─── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
    console.log(`\n  NightTools Website running at http://localhost:${PORT}\n`);
    console.log(`  API endpoint: http://localhost:${PORT}/api/get-download`);
    console.log(`  Download grabs: http://localhost:${PORT}/api/grab/<token>\n`);
});

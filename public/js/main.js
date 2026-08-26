/* ═══════════════════════════════════════════════════════════════════════════════
   NightTools Website - Main Script
   Particles, scroll animations, download API
   ═══════════════════════════════════════════════════════════════════════════════ */

// ── Particle Background ──────────────────────────────────────────────────────
(function initParticles() {
    const canvas = document.getElementById('particles');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    let w, h;
    let mouse = { x: null, y: null };

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
    }

    resize();
    window.addEventListener('resize', resize);

    class Particle {
        constructor() {
            this.reset();
        }
        reset() {
            this.x = Math.random() * w;
            this.y = Math.random() * h;
            this.size = Math.random() * 1.5 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.3;
            this.speedY = (Math.random() - 0.5) * 0.3;
            this.opacity = Math.random() * 0.4 + 0.1;
            this.hue = Math.random() > 0.5 ? 260 : 220; // purple or blue
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;

            // Mouse interaction
            if (mouse.x !== null) {
                const dx = mouse.x - this.x;
                const dy = mouse.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    const force = (120 - dist) / 120;
                    this.x -= dx * force * 0.01;
                    this.y -= dy * force * 0.01;
                }
            }

            // Wrap around
            if (this.x < -10) this.x = w + 10;
            if (this.x > w + 10) this.x = -10;
            if (this.y < -10) this.y = h + 10;
            if (this.y > h + 10) this.y = -10;
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = `hsla(${this.hue}, 70%, 70%, ${this.opacity})`;
            ctx.fill();
        }
    }

    // Create particles (density based on screen size)
    const count = Math.min(Math.floor((w * h) / 15000), 80);
    for (let i = 0; i < count; i++) {
        particles.push(new Particle());
    }

    // Draw connections
    function drawLines() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    const opacity = (1 - dist / 150) * 0.08;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(167, 139, 250, ${opacity})`;
                    ctx.lineWidth = 0.5;
                    ctx.stroke();
                }
            }
        }
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);
        particles.forEach(p => {
            p.update();
            p.draw();
        });
        drawLines();
        requestAnimationFrame(animate);
    }

    animate();

    // Track mouse
    document.addEventListener('mousemove', e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    document.addEventListener('mouseleave', () => {
        mouse.x = null;
        mouse.y = null;
    });
})();


// ── Scroll Animations (Intersection Observer) ────────────────────────────────
(function initScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    document.querySelectorAll('[data-animate]').forEach(el => observer.observe(el));
})();


// ── Navbar Scroll Effect ─────────────────────────────────────────────────────
(function initNavbar() {
    const navbar = document.getElementById('navbar');
    if (!navbar) return;

    let lastScroll = 0;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        if (scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
        lastScroll = scrollY;
    }, { passive: true });
})();


// ── Smooth Scroll for Nav Links ──────────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            const offset = 80;
            const top = target.getBoundingClientRect().top + window.scrollY - offset;
            window.scrollTo({ top, behavior: 'smooth' });
        }
    });
});


// ── Hero Parallax on Scroll ──────────────────────────────────────────────────
(function initParallax() {
    const hero = document.querySelector('.hero-image');
    if (!hero) return;

    window.addEventListener('scroll', () => {
        const scrollY = window.scrollY;
        const maxScroll = window.innerHeight;
        if (scrollY < maxScroll) {
            const progress = scrollY / maxScroll;
            hero.style.transform = `translateY(${progress * 40}px) scale(${1 - progress * 0.03})`;
            hero.style.opacity = 1 - progress * 0.6;
        }
    }, { passive: true });
})();


// ── Mouse Tilt on Hero Image ─────────────────────────────────────────────────
(function initTilt() {
    const hero = document.querySelector('.hero-image');
    if (!hero) return;

    hero.addEventListener('mousemove', (e) => {
        const rect = hero.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        hero.style.transform = `perspective(1000px) rotateY(${x * 5}deg) rotateX(${-y * 5}deg)`;
    });

    hero.addEventListener('mouseleave', () => {
        hero.style.transform = 'perspective(1000px) rotateY(0) rotateX(0)';
        hero.style.transition = 'transform 0.5s ease';
    });

    hero.addEventListener('mouseenter', () => {
        hero.style.transition = 'none';
    });
})();


// ── Floating Orbs (decorative, injected into body) ──────────────────────────
(function initOrbs() {
    for (let i = 1; i <= 3; i++) {
        const orb = document.createElement('div');
        orb.className = `orb orb-${i}`;
        document.body.appendChild(orb);
    }
})();


// ── Download API ─────────────────────────────────────────────────────────────
async function startDownload() {
    const btn = document.getElementById('downloadBtn');
    if (!btn) return;

    btn.classList.add('loading');
    btn.innerHTML = `
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" stroke-dasharray="50" stroke-dashoffset="20"/>
        </svg>
        Generating secure link...
    `;

    try {
        // API generates a random, long, impossible-to-guess path
        const response = await fetch('/api/get-download');
        const data = await response.json();

        if (data.success && data.path) {
            // Redirect the browser to the obfuscated URL
            // This URL is different every time — no one can hardcode or share it
            window.location.href = data.path;
        } else {
            throw new Error('Failed to generate download link');
        }
    } catch (err) {
        console.error('Download error:', err);
        btn.classList.remove('loading');
        btn.innerHTML = `
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Download NightTools
        `;
        showToast('Failed to generate download link. Please try again.');
    }
}


// ── Toast Notifications ──────────────────────────────────────────────────────
function showToast(message, duration = 4000) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 24px;
        right: 24px;
        padding: 14px 20px;
        background: rgba(20, 20, 30, 0.95);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 10px;
        color: #e5e7eb;
        font-size: 14px;
        font-family: var(--font);
        backdrop-filter: blur(20px);
        z-index: 1000;
        opacity: 0;
        transform: translateY(10px);
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
    `;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}


// ── Typing Effect for Hero (subtle) ─────────────────────────────────────────
(function initTypingEffect() {
    const badge = document.querySelector('.hero-badge');
    if (!badge) return;

    const text = badge.textContent;
    badge.textContent = '';
    badge.style.borderRight = '2px solid rgba(167, 139, 250, 0.6)';

    let i = 0;
    function type() {
        if (i < text.length) {
            badge.textContent += text[i];
            i++;
            setTimeout(type, 50 + Math.random() * 30);
        } else {
            // Blink cursor
            setInterval(() => {
                badge.style.borderRight = badge.style.borderRight === 'none'
                    ? '2px solid rgba(167, 139, 250, 0.6)'
                    : 'none';
            }, 530);
        }
    }

    // Start typing after a short delay
    setTimeout(type, 800);
})();


// ── Counter Animation for Stats ──────────────────────────────────────────────
(function initCounters() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const el = entry.target;
                const target = parseInt(el.dataset.count || '0');
                animateCounter(el, target);
                observer.unobserve(el);
            }
        });
    }, { threshold: 0.5 });

    document.querySelectorAll('[data-count]').forEach(el => observer.observe(el));

    function animateCounter(el, target) {
        let current = 0;
        const step = target / 60;
        const timer = setInterval(() => {
            current += step;
            if (current >= target) {
                current = target;
                clearInterval(timer);
            }
            el.textContent = Math.floor(current).toLocaleString();
        }, 16);
    }
})();


// ── Page Load Animation ──────────────────────────────────────────────────────
window.addEventListener('load', () => {
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.6s ease';
    requestAnimationFrame(() => {
        document.body.style.opacity = '1';
    });
});

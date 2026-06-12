/* ═══════════════════════════════════════════════════════════════
   NOURAN & MOHAMED — ENGAGEMENT INVITATION
   Interactive Script: Constellation Hook, Countdown, Scroll
   Animations, Gallery, RSVP, Wishes Wall, Music Player
   ═══════════════════════════════════════════════════════════════ */

(function () {
    'use strict';

    // ─── CONFIGURATION ───
    const CONFIG = {
        engagementDate: new Date('2026-06-16T19:00:00+02:00'), // Cairo time (EET/EEST)
        starCount: 180,
        constellationDelay: 1500,   // ms before constellation starts forming
        connectDelay: 3500,         // ms before lines connect
        buttonDelay: 5500,          // ms before button appears
        shootingStarDuration: 1200, // ms
        heartFormDuration: 2000,    // ms
        defaultWishes: [
            { name: 'Mama & Baba', text: 'ربنا يتمم على خير ويسعدكم دايماً ❤️' },
            { name: 'Dalia', text: 'أحلى خبر! مبروك عليكم وعقبال الفرح 🎉' },
            { name: 'Moataz w Rana', text: 'We are so happy for you both! Wishing you a lifetime of love 💕' },
        ]
    };

    // ─── STATE ───
    let currentLang = 'en';
    let musicPlaying = false;

    // ═══════════════════════════════════════════════════════════
    // LANGUAGE TOGGLE
    // ═══════════════════════════════════════════════════════════

    function setLanguage(lang) {
        currentLang = lang;
        const html = document.documentElement;
        html.className = lang;
        html.lang = lang === 'ar' ? 'ar' : 'en';
        html.dir = lang === 'ar' ? 'rtl' : 'ltr';

        // Update placeholders
        const placeholders = {
            'rsvp-name': { en: 'Enter your name', ar: 'اكتب اسمك' },
            'rsvp-message': { en: 'Write a special message...', ar: 'اكتب رسالة...' },
            'wish-name': { en: 'Your name', ar: 'اسمك' },
            'wish-text': { en: 'Write your wishes...', ar: 'اكتب تهنئتك...' },
        };

        Object.entries(placeholders).forEach(([id, texts]) => {
            const el = document.getElementById(id);
            if (el) el.placeholder = texts[lang];
        });
    }

    document.getElementById('lang-toggle').addEventListener('click', () => {
        setLanguage(currentLang === 'en' ? 'ar' : 'en');
    });

    // Initialize language
    setLanguage('en');

    // ═══════════════════════════════════════════════════════════
    // CONSTELLATION HOOK ANIMATION
    // ═══════════════════════════════════════════════════════════

    class ConstellationHook {
        constructor() {
            this.canvas = document.getElementById('starfield');
            this.ctx = this.canvas.getContext('2d');
            this.stars = [];
            this.constellationStars = { N: [], M: [] };
            this.connections = { N: [], M: [] };
            this.phase = 'starfield'; // starfield → forming → connecting → waiting → shooting → heart → done
            this.animationId = null;
            this.startTime = Date.now();
            this.shootingStarProgress = 0;
            this.heartProgress = 0;
            this.heartPoints = [];
            this.goldenBurst = 0;

            this.resize();
            this.createStars();
            this.createConstellations();
            this.startAnimation();
            this.schedulePhases();

            window.addEventListener('resize', () => {
                this.resize();
                this.repositionConstellations();
            });
        }

        resize() {
            this.width = this.canvas.width = window.innerWidth;
            this.height = this.canvas.height = window.innerHeight;
        }

        createStars() {
            this.stars = [];
            const count = window.innerWidth < 768 ? CONFIG.starCount * 0.6 : CONFIG.starCount;
            for (let i = 0; i < count; i++) {
                this.stars.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    baseX: 0, baseY: 0,
                    size: Math.random() * 2 + 0.5,
                    opacity: Math.random() * 0.6 + 0.2,
                    twinkleSpeed: Math.random() * 0.003 + 0.001,
                    twinkleOffset: Math.random() * Math.PI * 2,
                    targetX: 0, targetY: 0,
                    isMovingToHeart: false
                });
            }
            // Save base positions
            this.stars.forEach(s => {
                s.baseX = s.x;
                s.baseY = s.y;
                s.targetX = s.x;
                s.targetY = s.y;
            });
        }

        createConstellations() {
            this.repositionConstellations();
        }

        repositionConstellations() {
            const cx = this.width / 2;
            const cy = this.height * 0.38;
            const scale = Math.min(this.width, this.height) * 0.0012;
            const spacing = this.width * 0.18;
            const letterH = 100 * scale;
            const letterW = 60 * scale;

            // N constellation stars (left side)
            const nCx = cx - spacing;
            this.constellationStars.N = [
                { x: nCx - letterW, y: cy + letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // bottom-left
                { x: nCx - letterW, y: cy - letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // top-left
                { x: nCx + letterW, y: cy + letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // bottom-right
                { x: nCx + letterW, y: cy - letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // top-right
            ];
            // N connections: bottom-left→top-left, top-left→bottom-right, bottom-right→top-right
            this.connections.N = [
                { from: 0, to: 1, progress: 0 },
                { from: 1, to: 2, progress: 0 },
                { from: 2, to: 3, progress: 0 },
            ];

            // M constellation stars (right side)
            const mCx = cx + spacing;
            this.constellationStars.M = [
                { x: mCx - letterW * 1.2, y: cy + letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // bottom-left
                { x: mCx - letterW * 1.2, y: cy - letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // top-left
                { x: mCx, y: cy + letterH * 0.3, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 },          // middle-bottom
                { x: mCx + letterW * 1.2, y: cy - letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // top-right
                { x: mCx + letterW * 1.2, y: cy + letterH, size: 3, opacity: 0, targetOpacity: 1, glowSize: 0 }, // bottom-right
            ];
            // M connections: BL→TL, TL→MB, MB→TR, TR→BR
            this.connections.M = [
                { from: 0, to: 1, progress: 0 },
                { from: 1, to: 2, progress: 0 },
                { from: 2, to: 3, progress: 0 },
                { from: 3, to: 4, progress: 0 },
            ];

            // Generate heart points for later
            this.generateHeartPoints();
        }

        generateHeartPoints() {
            const cx = this.width / 2;
            const cy = this.height * 0.42;
            const scale = Math.min(this.width, this.height) * 0.013;
            const totalStars = this.stars.length +
                this.constellationStars.N.length +
                this.constellationStars.M.length;

            this.heartPoints = [];
            for (let i = 0; i < totalStars; i++) {
                const t = (i / totalStars) * Math.PI * 2;
                const x = 16 * Math.pow(Math.sin(t), 3);
                const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
                // Add some random scatter
                const scatter = Math.random() * 15 - 7.5;
                this.heartPoints.push({
                    x: cx + x * scale + scatter,
                    y: cy + y * scale + scatter
                });
            }
        }

        schedulePhases() {
            setTimeout(() => {
                this.phase = 'forming';
            }, CONFIG.constellationDelay);

            setTimeout(() => {
                this.phase = 'connecting';
            }, CONFIG.connectDelay);

            setTimeout(() => {
                this.phase = 'waiting';
                // Show hook text elements
                const tagline = document.getElementById('hook-tagline');
                const names = document.getElementById('hook-names');
                const btn = document.getElementById('open-invitation');

                if (tagline) { tagline.classList.add('visible'); tagline.classList.remove('hook-text-hidden'); }
                setTimeout(() => {
                    if (names) { names.classList.add('visible'); names.classList.remove('hook-text-hidden'); }
                }, 600);
                setTimeout(() => {
                    if (btn) { btn.classList.add('visible'); btn.classList.remove('hook-text-hidden'); }
                }, 1200);
            }, CONFIG.buttonDelay);
        }

        startAnimation() {
            const animate = () => {
                if (this.phase === 'done') return;
                this.update();
                this.draw();
                this.animationId = requestAnimationFrame(animate);
            };
            animate();
        }

        update() {
            const time = Date.now();

            // Update twinkling stars
            this.stars.forEach(star => {
                star.opacity = 0.2 + Math.sin(time * star.twinkleSpeed + star.twinkleOffset) * 0.4;

                // Move to heart positions if in heart phase
                if (star.isMovingToHeart) {
                    star.x += (star.targetX - star.x) * 0.03;
                    star.y += (star.targetY - star.y) * 0.03;
                }
            });

            // Update constellation stars
            if (this.phase === 'forming' || this.phase === 'connecting' || this.phase === 'waiting' || this.phase === 'shooting' || this.phase === 'heart') {
                ['N', 'M'].forEach(letter => {
                    this.constellationStars[letter].forEach(star => {
                        star.opacity += (star.targetOpacity - star.opacity) * 0.05;
                        star.glowSize += (12 - star.glowSize) * 0.03;
                    });
                });
            }

            // Update connection line progress
            if (this.phase === 'connecting' || this.phase === 'waiting' || this.phase === 'shooting' || this.phase === 'heart') {
                ['N', 'M'].forEach(letter => {
                    this.connections[letter].forEach((conn, i) => {
                        const target = 1;
                        const delay = i * 0.15; // stagger
                        conn.progress += (target - conn.progress) * 0.04;
                        conn.progress = Math.min(conn.progress, 1);
                    });
                });
            }

            // Shooting star
            if (this.phase === 'shooting') {
                this.shootingStarProgress += 1 / (CONFIG.shootingStarDuration / 16.67);
                if (this.shootingStarProgress >= 1) {
                    this.shootingStarProgress = 1;
                    this.startHeartFormation();
                }
            }

            // Heart formation
            if (this.phase === 'heart') {
                this.heartProgress += 1 / (CONFIG.heartFormDuration / 16.67);
                if (this.heartProgress >= 1) {
                    this.heartProgress = 1;
                    this.goldenBurst += 0.02;
                    if (this.goldenBurst >= 1) {
                        // Heart formation complete, auto-open invitation after brief pause
                        setTimeout(() => this.openInvitation(), 800);
                        this.phase = 'done';
                    }
                }
            }
        }

        draw() {
            const ctx = this.ctx;
            ctx.clearRect(0, 0, this.width, this.height);

            // Draw background gradient
            const bgGrad = ctx.createRadialGradient(
                this.width / 2, this.height / 2, 0,
                this.width / 2, this.height / 2, this.width * 0.7
            );
            bgGrad.addColorStop(0, '#0f1538');
            bgGrad.addColorStop(1, '#050816');
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, this.width, this.height);

            // Draw stars
            this.stars.forEach(star => {
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, star.opacity)})`;
                ctx.fill();
            });

            // Draw constellation stars and connections
            if (this.phase !== 'starfield') {
                ['N', 'M'].forEach(letter => {
                    const stars = this.constellationStars[letter];
                    const conns = this.connections[letter];

                    // Draw connection lines
                    if (this.phase !== 'forming') {
                        conns.forEach(conn => {
                            if (conn.progress <= 0) return;
                            const from = stars[conn.from];
                            const to = stars[conn.to];
                            const endX = from.x + (to.x - from.x) * conn.progress;
                            const endY = from.y + (to.y - from.y) * conn.progress;

                            ctx.beginPath();
                            ctx.moveTo(from.x, from.y);
                            ctx.lineTo(endX, endY);
                            ctx.strokeStyle = `rgba(212, 175, 55, ${0.6 * conn.progress})`;
                            ctx.lineWidth = 1.5;
                            ctx.stroke();
                        });
                    }

                    // Draw constellation stars with glow
                    stars.forEach(star => {
                        if (star.opacity <= 0) return;

                        // Outer glow
                        if (star.glowSize > 0) {
                            const glow = ctx.createRadialGradient(
                                star.x, star.y, 0,
                                star.x, star.y, star.glowSize
                            );
                            glow.addColorStop(0, `rgba(212, 175, 55, ${star.opacity * 0.4})`);
                            glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
                            ctx.beginPath();
                            ctx.arc(star.x, star.y, star.glowSize, 0, Math.PI * 2);
                            ctx.fillStyle = glow;
                            ctx.fill();
                        }

                        // Core star
                        ctx.beginPath();
                        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                        ctx.fillStyle = `rgba(255, 223, 100, ${star.opacity})`;
                        ctx.fill();
                    });
                });
            }

            // Draw shooting star
            if (this.phase === 'shooting' && this.shootingStarProgress > 0) {
                const nStars = this.constellationStars.N;
                const mStars = this.constellationStars.M;
                const startX = (nStars[1].x + nStars[3].x) / 2; // top center of N
                const startY = nStars[1].y;
                const endX = (mStars[1].x + mStars[3].x) / 2; // top center of M
                const endY = mStars[1].y;

                // Arc path
                const p = this.shootingStarProgress;
                const arcHeight = -100;
                const curX = startX + (endX - startX) * p;
                const curY = startY + (endY - startY) * p + arcHeight * Math.sin(p * Math.PI);

                // Trail
                const trailLength = 8;
                for (let i = trailLength; i >= 0; i--) {
                    const tp = Math.max(0, p - (i * 0.015));
                    const tx = startX + (endX - startX) * tp;
                    const ty = startY + (endY - startY) * tp + arcHeight * Math.sin(tp * Math.PI);
                    const size = (1 - i / trailLength) * 4;
                    const alpha = (1 - i / trailLength) * 0.8;

                    ctx.beginPath();
                    ctx.arc(tx, ty, size, 0, Math.PI * 2);
                    ctx.fillStyle = `rgba(255, 223, 100, ${alpha})`;
                    ctx.fill();
                }

                // Main star
                const mainGlow = ctx.createRadialGradient(curX, curY, 0, curX, curY, 20);
                mainGlow.addColorStop(0, 'rgba(255, 255, 220, 0.9)');
                mainGlow.addColorStop(0.5, 'rgba(212, 175, 55, 0.4)');
                mainGlow.addColorStop(1, 'rgba(212, 175, 55, 0)');
                ctx.beginPath();
                ctx.arc(curX, curY, 20, 0, Math.PI * 2);
                ctx.fillStyle = mainGlow;
                ctx.fill();
            }

            // Golden burst during heart completion
            if (this.goldenBurst > 0) {
                const cx = this.width / 2;
                const cy = this.height * 0.42;
                const radius = this.goldenBurst * Math.max(this.width, this.height);

                const burstGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
                burstGrad.addColorStop(0, `rgba(212, 175, 55, ${0.3 * (1 - this.goldenBurst)})`);
                burstGrad.addColorStop(0.5, `rgba(212, 175, 55, ${0.1 * (1 - this.goldenBurst)})`);
                burstGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
                ctx.beginPath();
                ctx.arc(cx, cy, radius, 0, Math.PI * 2);
                ctx.fillStyle = burstGrad;
                ctx.fill();
            }
        }

        triggerShootingStar() {
            if (this.phase === 'waiting') {
                this.phase = 'shooting';
                this.shootingStarProgress = 0;
            }
        }

        startHeartFormation() {
            this.phase = 'heart';
            this.heartProgress = 0;

            // Assign heart target positions to all stars
            let idx = 0;
            this.stars.forEach(star => {
                if (idx < this.heartPoints.length) {
                    star.targetX = this.heartPoints[idx].x;
                    star.targetY = this.heartPoints[idx].y;
                    star.isMovingToHeart = true;
                    idx++;
                }
            });
        }

        openInvitation() {
            const hook = document.getElementById('hook');
            const invitation = document.getElementById('invitation');

            hook.classList.add('hook-exit');

            setTimeout(() => {
                hook.classList.add('hook-gone');
                invitation.classList.remove('invitation-hidden');
                document.body.style.overflow = 'auto';

                // Initialize invitation features
                initCountdown();
                initScrollReveal();
                initParticles();

                // Stop canvas animation
                if (this.animationId) {
                    cancelAnimationFrame(this.animationId);
                }
            }, 1200);
        }
    }

    // Initialize constellation
    const constellation = new ConstellationHook();

    // Open invitation button
    document.getElementById('open-invitation').addEventListener('click', () => {
        constellation.triggerShootingStar();
    });

    // Prevent scrolling while hook is active
    document.body.style.overflow = 'hidden';

    // ═══════════════════════════════════════════════════════════
    // COUNTDOWN TIMER
    // ═══════════════════════════════════════════════════════════

    function initCountdown() {
        function updateCountdown() {
            const now = new Date();
            const diff = CONFIG.engagementDate - now;

            if (diff <= 0) {
                document.getElementById('cd-days').textContent = '🎉';
                document.getElementById('cd-hours').textContent = '🎉';
                document.getElementById('cd-minutes').textContent = '🎉';
                document.getElementById('cd-seconds').textContent = '🎉';
                return;
            }

            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);

            const pad = (n) => n.toString().padStart(2, '0');

            document.getElementById('cd-days').textContent = pad(days);
            document.getElementById('cd-hours').textContent = pad(hours);
            document.getElementById('cd-minutes').textContent = pad(minutes);
            document.getElementById('cd-seconds').textContent = pad(seconds);
        }

        updateCountdown();
        setInterval(updateCountdown, 1000);
    }

    // ═══════════════════════════════════════════════════════════
    // SCROLL REVEAL ANIMATIONS
    // ═══════════════════════════════════════════════════════════

    function initScrollReveal() {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    // Stagger children if timeline items
                    const delay = entry.target.dataset.delay || 0;
                    setTimeout(() => {
                        entry.target.classList.add('revealed');
                    }, delay);
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        });

        document.querySelectorAll('.reveal-on-scroll').forEach((el, i) => {
            el.dataset.delay = Math.min(i * 100, 400);
            observer.observe(el);
        });
    }

    // ═══════════════════════════════════════════════════════════
    // HERO PARTICLES
    // ═══════════════════════════════════════════════════════════

    function initParticles() {
        const container = document.querySelector('.hero-particles');
        if (!container) return;

        for (let i = 0; i < 30; i++) {
            const particle = document.createElement('div');
            particle.classList.add('particle');
            particle.style.left = Math.random() * 100 + '%';
            particle.style.top = Math.random() * 100 + '%';
            particle.style.width = (Math.random() * 4 + 2) + 'px';
            particle.style.height = particle.style.width;
            particle.style.animationDuration = (Math.random() * 10 + 8) + 's';
            particle.style.animationDelay = (Math.random() * 10) + 's';
            container.appendChild(particle);
        }
    }

    // ═══════════════════════════════════════════════════════════
    // GALLERY LIGHTBOX
    // ═══════════════════════════════════════════════════════════

    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxClose = document.getElementById('lightbox-close');

    document.querySelectorAll('.gallery-item').forEach(item => {
        item.addEventListener('click', () => {
            const img = item.querySelector('img');
            if (img && img.naturalWidth > 0 && !item.classList.contains('no-image')) {
                lightboxImg.src = img.src;
                lightbox.style.display = 'flex';
            }
        });
    });

    if (lightboxClose) {
        lightboxClose.addEventListener('click', () => {
            lightbox.style.display = 'none';
        });
    }

    if (lightbox) {
        lightbox.addEventListener('click', (e) => {
            if (e.target === lightbox) {
                lightbox.style.display = 'none';
            }
        });
    }

    // Close lightbox on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightbox.style.display !== 'none') {
            lightbox.style.display = 'none';
        }
    });

    // ═══════════════════════════════════════════════════════════
    // RSVP FORM
    // ═══════════════════════════════════════════════════════════

    const rsvpForm = document.getElementById('rsvp-form');
    const rsvpSuccess = document.getElementById('rsvp-success');

    if (rsvpForm) {
        rsvpForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const name = document.getElementById('rsvp-name').value.trim();
            const guests = document.getElementById('rsvp-guests').value;
            const message = document.getElementById('rsvp-message').value.trim();

            if (!name) {
                const nameInput = document.getElementById('rsvp-name');
                nameInput.style.borderColor = '#c77d83';
                nameInput.focus();
                setTimeout(() => {
                    nameInput.style.borderColor = '';
                }, 2000);
                return;
            }

            // Save to localStorage (for demo — replace with actual backend)
            const rsvps = JSON.parse(localStorage.getItem('nm_rsvps') || '[]');
            rsvps.push({ name, guests, message, date: new Date().toISOString() });
            localStorage.setItem('nm_rsvps', JSON.stringify(rsvps));

            // Show success
            rsvpForm.style.display = 'none';
            rsvpSuccess.style.display = 'block';

            // Also add to wishes if message provided
            if (message) {
                addWish(name, message);
            }
        });
    }

    // ═══════════════════════════════════════════════════════════
    // WISHES WALL
    // ═══════════════════════════════════════════════════════════

    const wishesWall = document.getElementById('wishes-wall');
    const wishesForm = document.getElementById('wishes-form');

    function addWish(name, text) {
        // Save
        const wishes = JSON.parse(localStorage.getItem('nm_wishes') || '[]');
        wishes.push({ name, text, date: new Date().toISOString() });
        localStorage.setItem('nm_wishes', JSON.stringify(wishes));

        // Render
        renderWish({ name, text });
    }

    function renderWish(wish) {
        if (!wishesWall) return;
        const card = document.createElement('div');
        card.classList.add('wish-card');
        card.innerHTML = `
            <div class="wish-text">${escapeHtml(wish.text)}</div>
            <div class="wish-divider"></div>
            <div class="wish-author">💛 ${escapeHtml(wish.name)}</div>
        `;
        wishesWall.prepend(card);
    }

    function loadWishes() {
        // Load saved wishes
        const saved = JSON.parse(localStorage.getItem('nm_wishes') || '[]');

        // If no saved wishes, show defaults
        const wishes = saved.length > 0 ? saved : CONFIG.defaultWishes;

        wishes.forEach(w => renderWish(w));

        // If we used defaults, save them
        if (saved.length === 0) {
            localStorage.setItem('nm_wishes', JSON.stringify(CONFIG.defaultWishes));
        }
    }

    loadWishes();

    if (wishesForm) {
        wishesForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('wish-name').value.trim();
            const text = document.getElementById('wish-text').value.trim();

            if (!name || !text) return;

            addWish(name, text);

            // Clear form
            document.getElementById('wish-name').value = '';
            document.getElementById('wish-text').value = '';
        });
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // ═══════════════════════════════════════════════════════════
    // MUSIC PLAYER
    // ═══════════════════════════════════════════════════════════

    const musicToggle = document.getElementById('music-toggle');
    const bgMusic = document.getElementById('bg-music');

    if (musicToggle && bgMusic) {
        musicToggle.addEventListener('click', () => {
            if (musicPlaying) {
                bgMusic.pause();
                musicToggle.classList.remove('playing');
                musicPlaying = false;
            } else {
                bgMusic.volume = 0.3;
                bgMusic.play().then(() => {
                    musicToggle.classList.add('playing');
                    musicPlaying = true;
                }).catch(() => {
                    // Autoplay blocked — will work on next user interaction
                    console.log('Music autoplay blocked. Click to retry.');
                });
            }
        });
    }

    // ═══════════════════════════════════════════════════════════
    // CALENDAR BUTTON
    // ═══════════════════════════════════════════════════════════

    document.getElementById('btn-calendar')?.addEventListener('click', (e) => {
        e.preventDefault();

        // Generate Google Calendar link
        const title = 'Nouran & Mohamed Engagement 💍';
        const date = '20260616T170000Z'; // UTC (19:00 Cairo = 17:00 UTC)
        const dateEnd = '20260616T210000Z';
        const location = 'Cairo, Egypt';
        const details = 'You are invited to celebrate the engagement of Nouran & Mohamed!';

        const gcalUrl = `https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${date}/${dateEnd}&location=${encodeURIComponent(location)}&details=${encodeURIComponent(details)}`;

        window.open(gcalUrl, '_blank');
    });

    // ═══════════════════════════════════════════════════════════
    // KEYBOARD SHORTCUTS
    // ═══════════════════════════════════════════════════════════

    document.addEventListener('keydown', (e) => {
        // Press 'L' to toggle language
        if (e.key === 'l' || e.key === 'L') {
            if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
                setLanguage(currentLang === 'en' ? 'ar' : 'en');
            }
        }
        // Press 'M' to toggle music
        if (e.key === 'm' || e.key === 'M') {
            if (document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
                musicToggle?.click();
            }
        }
    });

})();

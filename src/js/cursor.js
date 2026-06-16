class CursorEffects {
    constructor() {
        this.cursor = null;
        this.cursorGlow = null;
        this.mouseX = 0;
        this.mouseY = 0;
        this.cursorX = 0;
        this.cursorY = 0;
        this.visible = false;
        this.init();
    }

    init() {
        this.createCursorElements();
        this.bindEvents();
        this.animate();
    }

    createCursorElements() {
        this.cursor = document.createElement('div');
        this.cursor.className = 'custom-cursor';
        document.body.appendChild(this.cursor);

        this.cursorGlow = document.createElement('div');
        this.cursorGlow.className = 'cursor-glow';
        document.body.appendChild(this.cursorGlow);

        this.trailContainer = document.createElement('div');
        this.trailContainer.className = 'cursor-trail-container';
        document.body.appendChild(this.trailContainer);
    }

    bindEvents() {
        document.addEventListener('mousemove', (e) => {
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
            if (!this.visible) {
                this.visible = true;
                this.cursor.classList.add('visible');
                this.cursorGlow.classList.add('visible');
            }
            this.spawnTrail(e.clientX, e.clientY);
        });

        document.addEventListener('mouseleave', () => {
            this.visible = false;
            this.cursor.classList.remove('visible');
            this.cursorGlow.classList.remove('visible');
        });

        document.addEventListener('mouseenter', () => {
            this.visible = true;
            this.cursor.classList.add('visible');
            this.cursorGlow.classList.add('visible');
        });

        document.addEventListener('mousedown', () => {
            this.cursor.classList.add('pressed');
            this.cursorGlow.classList.add('pressed');
        });

        document.addEventListener('mouseup', () => {
            this.cursor.classList.remove('pressed');
            this.cursorGlow.classList.remove('pressed');
        });

        document.querySelectorAll('button, a, .chat-item, .tool-btn, .quick-action, .theme-card, select').forEach(el => {
            el.addEventListener('mouseenter', () => {
                this.cursor.classList.add('hovering');
                this.cursorGlow.classList.add('hovering');
            });
            el.addEventListener('mouseleave', () => {
                this.cursor.classList.remove('hovering');
                this.cursorGlow.classList.remove('hovering');
            });
        });

        this.setupTiltCards();
        this.setupMagneticButtons();
        this.setupWelcomeParallax();
    }

    spawnTrail(x, y) {
        if (!this.visible) return;
        const now = Date.now();
        if (now - (this._lastTrail || 0) < 40) return;
        this._lastTrail = now;

        const trail = document.createElement('div');
        trail.className = 'cursor-trail';
        trail.style.left = x + 'px';
        trail.style.top = y + 'px';
        this.trailContainer.appendChild(trail);
        setTimeout(() => trail.remove(), 600);
    }

    animate() {
        this.cursorX += (this.mouseX - this.cursorX) * 0.15;
        this.cursorY += (this.mouseY - this.cursorY) * 0.15;

        this.cursor.style.transform = `translate(${this.mouseX}px, ${this.mouseY}px)`;
        this.cursorGlow.style.transform = `translate(${this.cursorX}px, ${this.cursorY}px)`;

        requestAnimationFrame(() => this.animate());
    }

    setupTiltCards() {
        document.querySelectorAll('.quick-action, .welcome-icon').forEach(card => {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                const centerX = rect.width / 2;
                const centerY = rect.height / 2;
                const rotateX = ((y - centerY) / centerY) * -8;
                const rotateY = ((x - centerX) / centerX) * 8;

                card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.02)`;
                card.style.transition = 'transform 0.1s ease-out';

                const glowX = (x / rect.width) * 100;
                const glowY = (y / rect.height) * 100;
                card.style.background = `radial-gradient(circle at ${glowX}% ${glowY}%, var(--accent-dim) 0%, transparent 60%), var(--bg-card)`;
            });

            card.addEventListener('mouseleave', () => {
                card.style.transform = '';
                card.style.transition = 'transform 0.4s ease-out';
                card.style.background = '';
            });
        });
    }

    setupMagneticButtons() {
        document.querySelectorAll('.send-btn, .new-chat-btn, .btn-primary').forEach(btn => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const x = e.clientX - rect.left - rect.width / 2;
                const y = e.clientY - rect.top - rect.height / 2;
                btn.style.transform = `translate(${x * 0.2}px, ${y * 0.2}px)`;
            });

            btn.addEventListener('mouseleave', () => {
                btn.style.transform = '';
            });
        });
    }

    setupWelcomeParallax() {
        const welcomeIcon = document.querySelector('.welcome-icon');
        const welcomeH1 = document.querySelector('.welcome-message h1');
        const quickActions = document.querySelector('.quick-actions');
        const messagesContainer = document.querySelector('.messages-container');

        if (!messagesContainer) return;

        messagesContainer.addEventListener('mousemove', (e) => {
            const rect = messagesContainer.getBoundingClientRect();
            const x = (e.clientX - rect.left) / rect.width - 0.5;
            const y = (e.clientY - rect.top) / rect.height - 0.5;

            if (welcomeIcon) {
                welcomeIcon.style.transform = `translate(${x * 20}px, ${y * 20}px) scale(1)`;
                welcomeIcon.style.transition = 'transform 0.1s ease-out';
            }
            if (welcomeH1) {
                welcomeH1.style.transform = `translate(${x * 10}px, ${y * 10}px)`;
                welcomeH1.style.transition = 'transform 0.1s ease-out';
            }
            if (quickActions) {
                quickActions.style.transform = `translate(${x * -5}px, ${y * -5}px)`;
                quickActions.style.transition = 'transform 0.1s ease-out';
            }
        });

        messagesContainer.addEventListener('mouseleave', () => {
            if (welcomeIcon) {
                welcomeIcon.style.transform = '';
                welcomeIcon.style.transition = 'transform 0.5s ease-out';
            }
            if (welcomeH1) {
                welcomeH1.style.transform = '';
                welcomeH1.style.transition = 'transform 0.5s ease-out';
            }
            if (quickActions) {
                quickActions.style.transform = '';
                quickActions.style.transition = 'transform 0.5s ease-out';
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CursorEffects();
});

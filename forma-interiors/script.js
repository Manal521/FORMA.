// FORMA INTERIORS — INTERACTIVE FEATURES

// ---------- CONFIG ----------
// All inquiries are delivered to this inbox.
const INQUIRY_EMAIL = 'manal.mansoor241@gmail.com';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Smooth scrolling for in-page links ----------
document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', function (event) {
        const targetId = this.getAttribute('href');
        if (targetId === '#') return;

        const target = document.querySelector(targetId);
        if (target) {
            event.preventDefault();
            target.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth',
                block: 'start'
            });
        }
    });
});

// ---------- Scroll reveal (staggered inside [data-stagger] groups) ----------
document.querySelectorAll('[data-stagger]').forEach(group => {
    group.querySelectorAll(':scope > [data-reveal]').forEach((item, i) => {
        item.style.setProperty('--d', `${i * 0.12}s`);
    });
});

const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
        }
    });
}, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });

document.querySelectorAll('[data-reveal]').forEach(el => revealObserver.observe(el));

// ---------- Stat counters ----------
function animateCount(el) {
    const target = parseInt(el.dataset.count, 10);
    const pad = parseInt(el.dataset.pad || '0', 10);
    const suffix = el.dataset.suffix || '';
    const duration = 1600;
    const start = performance.now();

    function frame(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4); // easeOutQuart
        const value = Math.round(target * eased);
        el.textContent = String(value).padStart(pad, '0') + suffix;
        if (progress < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

if (!prefersReducedMotion) {
    const counterObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                animateCount(entry.target);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.6 });

    document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));
}

// ---------- Scroll effects: navbar, progress bar, hero parallax ----------
const navbar = document.querySelector('.navbar');
const progressBar = document.querySelector('.scroll-progress');
const heroImage = document.querySelector('.hero-image');
let ticking = false;

function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    navbar.classList.toggle('scrolled', y > 40);
    progressBar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    if (heroImage && !prefersReducedMotion && y < window.innerHeight) {
        heroImage.style.setProperty('--py', `${y * 0.08}px`);
    }
    ticking = false;
}

window.addEventListener('scroll', () => {
    if (!ticking) {
        requestAnimationFrame(onScroll);
        ticking = true;
    }
}, { passive: true });

onScroll();

// ---------- Highlight current section in nav ----------
const navAnchors = document.querySelectorAll('.nav-links a');
const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            navAnchors.forEach(a => {
                a.classList.toggle('is-current', a.getAttribute('href') === `#${entry.target.id}`);
            });
        }
    });
}, { rootMargin: '-45% 0px -50% 0px' });

['home', 'about', 'projects', 'services'].forEach(id => {
    const section = document.getElementById(id);
    if (section) sectionObserver.observe(section);
});

// ---------- Mobile menu ----------
const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

function setMenu(open) {
    navLinks.classList.toggle('active', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
}

menuToggle.addEventListener('click', () => setMenu(!navLinks.classList.contains('active')));
navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// ---------- Contact form: delivers to INQUIRY_EMAIL ----------
const contactForm = document.querySelector('#contactForm');
const formStatus = document.querySelector('#formStatus');
const submitBtn = contactForm.querySelector('button[type="submit"]');
const submitLabel = submitBtn.querySelector('b');

function showStatus(html, isError = false) {
    formStatus.innerHTML = html;
    formStatus.classList.toggle('error', isError);
    formStatus.classList.add('show');
}

function mailtoFallback(data) {
    const body = `Name: ${data.name}\nEmail: ${data.email}\nProject: ${data.subject}\n\nMessage: ${data.message}`;
    return `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent('Project Inquiry - ' + data.subject)}&body=${encodeURIComponent(body)}`;
}

// clear red state while typing
contactForm.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('input', () => input.closest('.field')?.classList.remove('invalid'));
});

contactForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    // spam trap: bots fill hidden fields
    if (document.querySelector('#honey').value) return;

    const data = {
        name: document.querySelector('#name').value.trim(),
        email: document.querySelector('#email').value.trim(),
        subject: document.querySelector('#subject').value.trim(),
        message: document.querySelector('#message').value.trim()
    };

    // validation
    let valid = true;
    ['name', 'email', 'subject', 'message'].forEach(key => {
        const input = document.querySelector('#' + key);
        const bad = !data[key] || (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data[key]));
        input.closest('.field').classList.toggle('invalid', bad);
        if (bad) valid = false;
    });

    if (!valid) {
        showStatus('Please fill in every field with a valid email address.', true);
        return;
    }

    submitBtn.disabled = true;
    submitLabel.textContent = 'Sending…';
    showStatus('Sending your inquiry…');

    try {
        const response = await fetch(`https://formsubmit.co/ajax/${INQUIRY_EMAIL}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify({
                name: data.name,
                email: data.email,
                project_type: data.subject,
                message: data.message,
                _subject: `New FORMA inquiry: ${data.subject}`,
                _replyto: data.email,
                _template: 'table',
                _captcha: 'false'
            })
        });

        const result = await response.json();

        if (!response.ok || String(result.success) !== 'true') {
            throw new Error(result.message || 'Request failed');
        }

        contactForm.reset();
        showStatus('Thank you, your inquiry has been sent. We will reply within two working days.');
    } catch (error) {
        showStatus(
            `We could not send that automatically. <a href="${mailtoFallback(data)}">Send it from your email app</a> instead.`,
            true
        );
    } finally {
        submitBtn.disabled = false;
        submitLabel.textContent = 'Send Inquiry';
    }
});

// ---------- Project cards: pre-fill the form and jump to it ----------
function enquireAbout(card) {
    const projectName = card.querySelector('h3').textContent;
    const subject = document.querySelector('#subject');
    const message = document.querySelector('#message');

    subject.value = `Similar to ${projectName}`;
    if (!message.value.trim()) {
        message.value = `Hello FORMA Interiors, I am interested in a project similar to ${projectName}. `;
    }

    document.querySelector('#contact').scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start'
    });

    setTimeout(() => {
        const name = document.querySelector('#name');
        (name.value ? message : name).focus({ preventScroll: true });
    }, prefersReducedMotion ? 0 : 700);
}

document.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('click', () => enquireAbout(card));
    card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            enquireAbout(card);
        }
    });
});
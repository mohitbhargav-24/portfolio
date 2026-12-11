/**
 * Mohit Bhargav Portfolio — Main Interactions & Animations
 * Pure vanilla JS using IntersectionObserver and requestAnimationFrame.
 */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDesktopPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ========================================================================
     Editable Projects Data Array
     Add or update projects here; cards render automatically.
     ======================================================================== */
  const PROJECTS = [
    {
      title: 'Personal Portfolio Website',
      description:
        'Responsive, animated portfolio with a certifications showcase and an interactive mini-game.',
      tags: ['HTML', 'CSS', 'JavaScript'],
      status: 'Live',
      url: 'https://github.com/mohitbhargav-24',
      buttonLabel: 'View on GitHub',
      comingSoon: false
    },
    {
      title: 'Python & AI Project',
      description:
        'Currently in development — exploring practical Python scripting and foundational AI concepts.',
      tags: ['Python', 'AI'],
      status: 'Coming soon',
      url: null,
      buttonLabel: 'Coming soon',
      comingSoon: true
    },
    {
      title: 'Interactive Web App',
      description:
        'Upcoming front-end build focused on clean UI design, accessibility, and smooth performance.',
      tags: ['HTML5', 'CSS3', 'JavaScript'],
      status: 'Coming soon',
      url: null,
      buttonLabel: 'Coming soon',
      comingSoon: true
    }
  ];

  /* ========================================================================
     Toast Notification Helper
     ======================================================================== */
  const toastEl = document.getElementById('toast');
  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 3000);
  }

  /* ========================================================================
     Short Preloader (<1s)
     ======================================================================== */
  function initPreloader() {
    const preloader = document.getElementById('preloader');
    if (!preloader) return;

    const dismiss = () => preloader.classList.add('is-done');
    if (prefersReducedMotion) {
      dismiss();
      return;
    }

    setTimeout(dismiss, 420);
  }

  /* ========================================================================
     Mobile Navigation Drawer
     ======================================================================== */
  function initNavigation() {
    const toggle = document.getElementById('nav-toggle');
    const menu = document.getElementById('nav-menu');
    if (!toggle || !menu) return;

    const closeMenu = () => {
      toggle.setAttribute('aria-expanded', 'false');
      menu.classList.remove('is-open');
    };

    toggle.addEventListener('click', () => {
      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      menu.classList.toggle('is-open', !expanded);
    });

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) {
        closeMenu();
        toggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        menu.classList.contains('is-open') &&
        !menu.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        closeMenu();
      }
    });

    // Active nav link indicator via IntersectionObserver
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    if ('IntersectionObserver' in window && sections.length) {
      const navObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = `#${entry.target.id}`;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === id);
            });
          });
        },
        { rootMargin: '-35% 0px -55% 0px' }
      );

      sections.forEach((section) => navObserver.observe(section));
    }
  }

  /* ========================================================================
     Scroll Progress Bar (rAF-throttled)
     ======================================================================== */
  function initScrollProgress() {
    const progressEl = document.getElementById('scroll-progress');
    if (!progressEl) return;

    let ticking = false;

    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;
      progressEl.style.transform = `scaleX(${ratio.toFixed(4)})`;
      ticking = false;
    };

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          requestAnimationFrame(updateProgress);
          ticking = true;
        }
      },
      { passive: true }
    );

    updateProgress();
  }

  /* ========================================================================
     Typewriter Rotating Subtitle
     ======================================================================== */
  function initTypewriter() {
    const el = document.getElementById('typewriter-text');
    if (!el) return;

    const phrases = [
      'Aspiring Software Engineer',
      'Python Developer',
      'Web Developer',
      'AI Enthusiast'
    ];

    if (prefersReducedMotion) {
      el.textContent = phrases[0];
      return;
    }

    let phraseIdx = 0;
    let charIdx = phrases[0].length;
    let isDeleting = true;

    const tick = () => {
      const current = phrases[phraseIdx];

      if (isDeleting) {
        charIdx -= 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx <= 0) {
          isDeleting = false;
          phraseIdx = (phraseIdx + 1) % phrases.length;
          setTimeout(tick, 320);
          return;
        }
        setTimeout(tick, 38);
      } else {
        charIdx += 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx >= current.length) {
          isDeleting = true;
          setTimeout(tick, 1800);
          return;
        }
        setTimeout(tick, 68);
      }
    };

    setTimeout(tick, 1600);
  }

  /* ========================================================================
     Render Projects from Array
     ======================================================================== */
  function renderProjects() {
    const grid = document.getElementById('projects-grid');
    if (!grid) return;

    const fragment = document.createDocumentFragment();

    PROJECTS.forEach((proj, index) => {
      const card = document.createElement('article');
      card.className = `project-card glass-card reveal${proj.comingSoon ? ' is-upcoming' : ''}`;
      card.style.transitionDelay = `${index * 90}ms`;

      const header = document.createElement('div');
      header.className = 'project-header';

      const status = document.createElement('span');
      status.className = `project-status${proj.comingSoon ? ' is-soon' : ''}`;
      status.textContent = proj.status;
      header.appendChild(status);

      const title = document.createElement('h3');
      title.className = 'project-title';
      title.textContent = proj.title;

      const desc = document.createElement('p');
      desc.className = 'project-desc';
      desc.textContent = proj.description;

      const tagList = document.createElement('ul');
      tagList.className = 'tag-list';
      tagList.setAttribute('aria-label', 'Technologies used');
      proj.tags.forEach((tagText) => {
        const li = document.createElement('li');
        li.className = 'tag';
        li.textContent = tagText;
        tagList.appendChild(li);
      });

      const footer = document.createElement('div');
      footer.className = 'project-footer';

      if (proj.comingSoon || !proj.url) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn btn-secondary btn-sm';
        btn.disabled = true;
        btn.setAttribute('aria-disabled', 'true');
        btn.textContent = proj.buttonLabel;
        footer.appendChild(btn);
      } else {
        const link = document.createElement('a');
        link.href = proj.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.className = 'btn btn-secondary btn-sm';
        link.innerHTML =
          `<span>${proj.buttonLabel}</span>` +
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
        footer.appendChild(link);
      }

      card.append(header, title, desc, tagList, footer);
      fragment.appendChild(card);
    });

    grid.innerHTML = '';
    grid.appendChild(fragment);
  }

  /* ========================================================================
     Scroll Reveals & Count-Up Stats (IntersectionObserver)
     ======================================================================== */
  function initRevealsAndCounts() {
    const revealEls = document.querySelectorAll('.reveal');

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach((el) => revealObserver.observe(el));

    // Count-up animation for numeric stat values
    const countEls = document.querySelectorAll('.count-up');
    const countObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number.parseInt(el.dataset.target || '0', 10);
          if (!target) return;

          const duration = 650;
          const start = performance.now();
          el.textContent = '0';

          const step = (now) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            el.textContent = String(Math.round(target * eased));
            if (progress < 1) {
              requestAnimationFrame(step);
            } else {
              el.textContent = String(target);
            }
          };

          requestAnimationFrame(step);
          observer.unobserve(el);
        });
      },
      { threshold: 0.5 }
    );

    countEls.forEach((el) => countObserver.observe(el));
  }

  /* ========================================================================
     Desktop Effects: Cursor Glow, Photo 3D Tilt (max 8deg), Card Tilt
     ======================================================================== */
  function initDesktopEffects() {
    if (!isDesktopPointer || prefersReducedMotion) return;

    // 1. Subtle Cursor Glow
    const glow = document.getElementById('cursor-glow');
    let pointerX = -500;
    let pointerY = -500;
    let glowX = -500;
    let glowY = -500;
    let glowRaf = null;

    const animateGlow = () => {
      glowX += (pointerX - glowX) * 0.14;
      glowY += (pointerY - glowY) * 0.14;
      if (glow) {
        glow.style.transform = `translate3d(${glowX.toFixed(1)}px, ${glowY.toFixed(1)}px, 0)`;
      }
      if (Math.abs(pointerX - glowX) > 0.3 || Math.abs(pointerY - glowY) > 0.3) {
        glowRaf = requestAnimationFrame(animateGlow);
      } else {
        glowRaf = null;
      }
    };

    window.addEventListener(
      'mousemove',
      (event) => {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (glow && !glow.classList.contains('is-active')) {
          glow.classList.add('is-active');
        }
        if (!glowRaf) {
          glowRaf = requestAnimationFrame(animateGlow);
        }
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      if (glow) glow.classList.remove('is-active');
    });

    // 2. Hero Photo Smooth Lerp 3D Tilt (max ~8 degrees)
    const stage = document.getElementById('hero-photo-stage');
    const tiltCard = document.getElementById('photo-tilt-card');
    if (stage && tiltCard) {
      let targetRx = 0;
      let targetRy = 0;
      let currentRx = 0;
      let currentRy = 0;
      let photoRaf = null;

      const animatePhotoTilt = () => {
        currentRx += (targetRx - currentRx) * 0.12;
        currentRy += (targetRy - currentRy) * 0.12;
        tiltCard.style.transform = `perspective(900px) rotateX(${currentRx.toFixed(2)}deg) rotateY(${currentRy.toFixed(2)}deg)`;

        if (
          Math.abs(targetRx - currentRx) > 0.04 ||
          Math.abs(targetRy - currentRy) > 0.04
        ) {
          photoRaf = requestAnimationFrame(animatePhotoTilt);
        } else {
          photoRaf = null;
        }
      };

      stage.addEventListener('mousemove', (event) => {
        const rect = stage.getBoundingClientRect();
        const normX = (event.clientX - rect.left) / rect.width - 0.5;
        const normY = (event.clientY - rect.top) / rect.height - 0.5;
        targetRy = normX * 16; // max +-8 deg
        targetRx = -normY * 16; // max +-8 deg
        if (!photoRaf) photoRaf = requestAnimationFrame(animatePhotoTilt);
      });

      stage.addEventListener('mouseleave', () => {
        targetRx = 0;
        targetRy = 0;
        if (!photoRaf) photoRaf = requestAnimationFrame(animatePhotoTilt);
      });
    }

    // 3. Gentle 3D Tilt on Certification Cards
    document.querySelectorAll('.tilt-card').forEach((card) => {
      let cardRaf = null;
      card.addEventListener('mousemove', (event) => {
        if (cardRaf) cancelAnimationFrame(cardRaf);
        cardRaf = requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          const x = (event.clientX - rect.left) / rect.width - 0.5;
          const y = (event.clientY - rect.top) / rect.height - 0.5;
          card.style.transform = `perspective(900px) translateY(-4px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg)`;
        });
      });

      card.addEventListener('mouseleave', () => {
        if (cardRaf) cancelAnimationFrame(cardRaf);
        card.style.transform = '';
      });
    });
  }

  /* ========================================================================
     Resume Toast, Copy Email & Mailto Contact Form
     ======================================================================== */
  function initActionsAndContact() {
    // Download resume feedback toast
    document.querySelectorAll('.js-download-resume').forEach((btn) => {
      btn.addEventListener('click', () => {
        showToast('Resume PDF download started!');
      });
    });

    // Copy email button
    const copyBtn = document.getElementById('copy-email-btn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const email = copyBtn.dataset.email || 'mohitbhargav094@gmail.com';
        try {
          if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(email);
          } else {
            const temp = document.createElement('textarea');
            temp.value = email;
            temp.setAttribute('readonly', '');
            temp.style.position = 'fixed';
            temp.style.opacity = '0';
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
          }
          showToast('Email copied to clipboard!');
        } catch {
          showToast(`Email: ${email}`);
        }
      });
    }

    // Mailto contact form
    const form = document.getElementById('contact-form');
    if (form) {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        const name = form.querySelector('#contact-name')?.value.trim() || '';
        const email = form.querySelector('#contact-email')?.value.trim() || '';
        const message = form.querySelector('#contact-message')?.value.trim() || '';

        if (!name || !email || !message) {
          showToast('Please fill in your name, email, and message.');
          return;
        }

        const subject = encodeURIComponent(`Portfolio Inquiry from ${name}`);
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
        window.location.href = `mailto:mohitbhargav094@gmail.com?subject=${subject}&body=${body}`;
        showToast('Opening your email client...');
      });
    }
  }

  /* ========================================================================
     Initialize
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initNavigation();
    initScrollProgress();
    initTypewriter();
    renderProjects();
    initRevealsAndCounts();
    initDesktopEffects();
    initActionsAndContact();
  });
})();

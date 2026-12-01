(() => {
  'use strict';

  const year = document.getElementById('currentYear');
  if (year) year.textContent = new Date().getFullYear();

  // Product category and keyword filtering.
  const filterButtons = [...document.querySelectorAll('.filter-pill')];
  const productItems = [...document.querySelectorAll('.product-item')];
  const searchInput = document.getElementById('productSearch');
  const emptyState = document.getElementById('emptyProducts');
  let activeFilter = 'all';

  function filterProducts() {
    const query = (searchInput?.value || '').trim().toLowerCase();
    let visibleCount = 0;
    productItems.forEach((item) => {
      const categoryMatch = activeFilter === 'all' || item.dataset.category === activeFilter;
      const keywordMatch = !query || `${item.dataset.name || ''} ${item.textContent}`.toLowerCase().includes(query);
      const visible = categoryMatch && keywordMatch;
      item.classList.toggle('d-none', !visible);
      if (visible) visibleCount += 1;
    });
    emptyState?.classList.toggle('d-none', visibleCount > 0);
  }

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      activeFilter = button.dataset.filter || 'all';
      filterButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-pressed', String(selected));
      });
      filterProducts();
    });
  });
  searchInput?.addEventListener('input', filterProducts);

  // Close the mobile navigation after a section link is selected.
  document.querySelectorAll('#mainNav .nav-link, #mainNav .btn-nav').forEach((link) => {
    link.addEventListener('click', () => {
      const nav = document.getElementById('mainNav');
      if (nav?.classList.contains('show') && window.bootstrap?.Collapse) {
        window.bootstrap.Collapse.getOrCreateInstance(nav).hide();
      }
    });
  });

  // Highlight the current section in the navigation and reveal the back-to-top control.
  const navLinks = [...document.querySelectorAll('.site-nav .nav-link')];
  const sections = [...document.querySelectorAll('main section[id]')];
  const backToTop = document.querySelector('.back-to-top');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        const active = link.getAttribute('href') === `#${entry.target.id}`;
        link.classList.toggle('active', active);
      });
    });
  }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });
  sections.forEach((section) => observer.observe(section));
  window.addEventListener('scroll', () => {
    backToTop?.classList.toggle('visible', window.scrollY > 500);
  }, { passive: true });

  // Pre-fill enquiry dropdown when a user clicks Enquire on any product or solution card.
  document.querySelectorAll('.product-card a[href="#contact"], .solution-card a[href="#contact"]').forEach((link) => {
    link.addEventListener('click', () => {
      const card = link.closest('.product-card, .solution-card');
      const title = card?.querySelector('h3')?.textContent?.trim() || '';
      const interestSelect = document.getElementById('interest');
      const messageField = document.getElementById('message');
      if (interestSelect && title) {
        const lower = title.toLowerCase();
        const match = [...interestSelect.options].find((opt) => {
          const ot = opt.textContent.toLowerCase();
          if (lower.includes('servo')) return ot.includes('servo');
          if (lower.includes('drive')) return ot.includes('drives');
          if (lower.includes('plc') || lower.includes('hmi')) return ot.includes('plc');
          if (lower.includes('motion') || lower.includes('cnc')) return ot.includes('motion');
          if (lower.includes('robot')) return ot.includes('robotics');
          if (lower.includes('panel')) return ot.includes('panels');
          return false;
        });
        if (match) interestSelect.value = match.value;
      }
      if (messageField && title && !messageField.value.trim()) {
        messageField.placeholder = `Interested in ${title} — share power rating, application or quantity…`;
      }
    });
  });

  // The static starter has no server. Compose an email so submissions reach the published company address.
  const enquiryForm = document.getElementById('enquiryForm');
  const feedback = document.getElementById('formFeedback');
  enquiryForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!enquiryForm.reportValidity()) return;
    const data = new FormData(enquiryForm);
    const subject = encodeURIComponent(`Website enquiry — ${data.get('interest') || 'Automation requirement'}`);
    const body = encodeURIComponent([
      `Name: ${data.get('name')}`,
      `Company: ${data.get('company') || 'Not provided'}`,
      `Email: ${data.get('email')}`,
      `Phone: ${data.get('phone')}`,
      `Interest: ${data.get('interest')}`,
      '',
      'Project details:',
      data.get('message')
    ].join('\n'));
    if (feedback) feedback.textContent = 'Your email app will open with the enquiry prepared. Please send it to complete your request.';
    window.location.href = `mailto:trivectorsolutions7@gmail.com?subject=${subject}&body=${body}`;
  });
})();

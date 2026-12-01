/**
 * Controls the Request Quotation Bootstrap modal pre-filled with the selected
 * INOVANCE AC Drive model. Supports mailto submission and clipboard fallback.
 */
export function initQuotationModal() {
  const modalEl = document.getElementById('quotationModal');
  const form = document.getElementById('quotationForm');
  const modelSelect = document.getElementById('quoteModel');
  const feedbackEl = document.getElementById('quoteFeedback');
  const copyBtn = document.getElementById('copyQuoteBtn');

  if (!modalEl || !form) {
    return { open: () => {} };
  }

  const bsModal = window.bootstrap?.Modal ? window.bootstrap.Modal.getOrCreateInstance(modalEl) : null;

  function buildBody(data) {
    return [
      `Model Interest: INOVANCE ${data.get('model') || 'AC Drive'}`,
      `Motor Power / Voltage Requirement: ${data.get('power') || 'Not specified'}`,
      `Application: ${data.get('application') || 'Not specified'}`,
      `Quantity: ${data.get('quantity') || '1'}`,
      '',
      `Name: ${data.get('name')}`,
      `Company: ${data.get('company') || 'Not provided'}`,
      `Email: ${data.get('email')}`,
      `Phone: ${data.get('phone')}`,
      '',
      'Additional Notes:',
      data.get('notes') || 'Please share pricing, lead time, and official datasheet.'
    ].join('\n');
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const subject = encodeURIComponent(`Quotation Request — INOVANCE ${data.get('model')}`);
    const body = encodeURIComponent(buildBody(data));
    if (feedbackEl) {
      feedbackEl.classList.remove('d-none');
      feedbackEl.textContent = 'Opening your email client with the pre-filled quotation request. You can also use Copy Enquiry Summary below.';
    }
    window.location.href = `mailto:trivectorsolutions7@gmail.com?subject=${subject}&body=${body}`;
  });

  copyBtn?.addEventListener('click', async () => {
    const data = new FormData(form);
    const text = `To: trivectorsolutions7@gmail.com\nSubject: Quotation Request — INOVANCE ${data.get('model')}\n\n${buildBody(data)}`;
    let copied = false;
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      }
      ta.remove();
    }
    if (feedbackEl) {
      feedbackEl.classList.remove('d-none');
      feedbackEl.textContent = copied
        ? 'Enquiry summary copied to clipboard! Email it to trivectorsolutions7@gmail.com or call +91 90352 50481.'
        : 'Please email trivectorsolutions7@gmail.com or call +91 90352 50481 with your selected drive details.';
    }
  });

  return {
    open(modelNumber, defaultNotes = '') {
      if (modelSelect && modelNumber) {
        modelSelect.value = modelNumber;
      }
      const notesEl = document.getElementById('quoteNotes');
      if (notesEl && defaultNotes) {
        notesEl.value = defaultNotes;
      }
      if (feedbackEl) {
        feedbackEl.classList.add('d-none');
        feedbackEl.textContent = '';
      }
      bsModal?.show();
    }
  };
}

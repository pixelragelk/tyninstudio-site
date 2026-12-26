(() => {
  const track = (event, data) => {
    if (typeof window.gtag === 'function') window.gtag('event', event, data);
  };
  document.querySelectorAll('form[data-lead-form]').forEach(form => {
    form.addEventListener('formdata', e => {
      const fd = e.formData;
      const task = String(fd.get('task') || '').trim();
      if (!task) return;
      const notes = [...form.querySelectorAll('[data-brief]')].filter(el => el.value.trim())
        .map(el => el.dataset.brief + ': ' + el.value.trim());
      if (notes.length) fd.set('task', [task, ...notes].join('\n'));
    });
    form.addEventListener('input', () => track('brief_started', {page_path: location.pathname}), {once:true});
  });
  document.addEventListener('click', e => {
    const link = e.target.closest('a,button');
    if (!link) return;
    if (link.matches('[data-pathway]')) track('choose_service', {service:link.dataset.pathway});
    if (link.closest('.ty-grid')) track('view_project_link', {project_path:link.pathname});
    if (link.matches('a[href="#contact"],a[href^="mailto:"],a[href^="https://t.me/"],[data-copy-email]'))
      track('contact_click', {method:link.hasAttribute('data-copy-email')?'copy':link.protocol==='mailto:'?'email':link.hostname==='t.me'?'telegram':'form'});
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(items => {
      items.filter(item => item.isIntersecting).forEach(item => {
        track('view_service_prices', {page_path:location.pathname});
        observer.unobserve(item.target);
      });
    });
    document.querySelectorAll('#prices,#prices-design,[aria-labelledby="st-terms-h"]').forEach(el => observer.observe(el));
  }
})();
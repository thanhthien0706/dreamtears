/* Dream Tears – static build. Replaces the theme's jQuery scripts (megastore + WPBakery + WooCommerce). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement, body = doc.body;
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  var carousels = [];

  /* ------------------------------------------------------------------
   * WPBakery "stretch row" (data-vc-full-width) – same maths as js_composer
   * ------------------------------------------------------------------ */
  function fullWidthRows() {
    $$('[data-vc-full-width="true"]').forEach(function (el) {
      var full = el.nextElementSibling;
      if (!full || !full.classList.contains('vc_row-full-width')) {
        full = el.parentElement && el.parentElement.nextElementSibling;
        if (!full || !full.classList.contains('vc_row-full-width')) return;
      }
      el.style.left = ''; el.style.width = ''; el.style.paddingLeft = ''; el.style.paddingRight = '';
      var cs = getComputedStyle(el);
      var ml = parseInt(cs.marginLeft, 10) || 0, mr = parseInt(cs.marginRight, 10) || 0;
      var offset = 0 - full.getBoundingClientRect().left - ml;
      var width = root.clientWidth;
      el.style.position = 'relative';
      el.style.left = offset + 'px';
      el.style.boxSizing = 'border-box';
      el.style.width = width + 'px';
      if (!el.hasAttribute('data-vc-stretch-content')) {
        var pad = Math.max(-offset, 0);
        var padR = Math.max(width - pad - full.getBoundingClientRect().width + ml + mr, 0);
        el.style.paddingLeft = pad + 'px';
        el.style.paddingRight = padR + 'px';
      }
      el.setAttribute('data-vc-full-width-init', 'true');
    });
  }
  fullWidthRows();
  var rT;
  window.addEventListener('resize', function () {
    clearTimeout(rT);
    rT = setTimeout(function () { fullWidthRows(); carousels.forEach(function (c) { c.layout(); }); }, 100);
  });

  /* ------------------------------------------------------------------
   * Sticky header (body.header-fixed-enable -> .header-page.fix-menu-header)
   * Scroll-to-top button (fades like jQuery fadeIn/fadeOut 600ms)
   * ------------------------------------------------------------------ */
  var header = $('.header-page'), toTop = $('.scroll_top'), topShown = null;
  function fade(el, show) {
    if (!el || topShown === show) return;
    topShown = show;
    el.style.transition = 'opacity .6s';
    if (show) {
      el.style.display = 'block'; el.style.opacity = 0;
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.opacity = 1; }); });
    } else {
      el.style.opacity = 0;
      setTimeout(function () { if (!topShown) el.style.display = 'none'; }, 600);
    }
  }
  if (toTop) { toTop.style.display = 'none'; toTop.setAttribute('role', 'button'); toTop.setAttribute('href', '#'); }
  function onScroll() {
    var y = window.pageYOffset || root.scrollTop;
    if (header && body.classList.contains('header-fixed-enable')) header.classList.toggle('fix-menu-header', y >= 1);
    fade(toTop, y > 0);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  /* ------------------------------------------------------------------
   * Mobile menu (bootstrap navbar: toggles .collapse on .navbar-collapse)
   * ------------------------------------------------------------------ */
  $$('nav.navbar').forEach(function (nav) {
    var btn = $('.navbar-toggle', nav), brand = $('.navbar-brand', nav), panel = $('.navbar-collapse', nav);
    if (!btn || !panel) return;
    if (brand) { brand.removeAttribute('href'); brand.setAttribute('role', 'button'); brand.setAttribute('tabindex', '0'); }
    btn.setAttribute('aria-label', 'Menu');
    function visible() { return getComputedStyle(btn).display !== 'none'; }
    function isOpen() { return !panel.classList.contains('collapse'); }
    function set(open, returnFocus) {
      panel.classList.toggle('collapse', !open);
      btn.classList.toggle('collapsed', !open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open && returnFocus) btn.focus();
    }
    function toggle(e) { e.preventDefault(); e.stopPropagation(); set(!isOpen()); }
    btn.addEventListener('click', toggle);
    if (brand) {
      brand.addEventListener('click', toggle);
      brand.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') toggle(e); });
    }
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen() && visible()) set(false, true); });
    doc.addEventListener('click', function (e) { if (isOpen() && visible() && !nav.contains(e.target)) set(false, true); });
    // sub-menus on mobile (theme appends .btn-toggle-mobile-menu)
    $$('li.menu-item-has-children', nav).forEach(function (li) {
      var t = doc.createElement('span');
      t.className = 'btn-toggle-mobile-menu'; t.setAttribute('role', 'button'); t.setAttribute('tabindex', '0');
      li.appendChild(t);
      t.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var sub = $('.sub-menu', li); t.classList.toggle('active');
        if (sub) sub.style.display = t.classList.contains('active') ? 'block' : '';
      });
    });
  });

  /* ------------------------------------------------------------------
   * Search box: theme uses value="Tìm kiếm..." cleared on focus
   * ------------------------------------------------------------------ */
  $$('.search-form6 input[name="s"]').forEach(function (inp) {
    var def = inp.defaultValue;
    inp.setAttribute('aria-label', 'Tìm kiếm');
    inp.addEventListener('focus', function () { if (inp.value === def) inp.value = ''; });
    inp.addEventListener('blur', function () { if (inp.value === '') inp.value = def; });
  });

  /* ------------------------------------------------------------------
   * Toast (re-uses the theme's .alert-add-to-card / .show-alert-addtocart)
   * ------------------------------------------------------------------ */
  var alertBox = $('.alert-add-to-card'), alertText = alertBox && $('p', alertBox), alertT;
  var defaultAlert = alertText ? alertText.textContent : '';
  if (alertBox) { alertBox.setAttribute('role', 'status'); alertBox.setAttribute('aria-live', 'polite'); }
  function toast(msg) {
    if (!alertBox) return;
    alertText.textContent = msg || defaultAlert;
    alertBox.classList.add('show-alert-addtocart');
    clearTimeout(alertT);
    alertT = setTimeout(function () { alertBox.classList.remove('show-alert-addtocart'); }, 4000);
  }

  window.DTToast = toast;   // used by cart.js (add to cart, cart page, checkout)

  /* ------------------------------------------------------------------
   * Static forms: block submit, show feedback
   * (cart / checkout forms carry data-cart-form and are handled by cart.js)
   * ------------------------------------------------------------------ */
  $$('form[data-static-form]:not([data-cart-form])').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (f.classList.contains('search-form6')) { toast('Tìm kiếm chưa hỗ trợ trên bản tĩnh'); return; }
      var out = $('.wpcf7-response-output', f);
      var email = $('input[type="email"]', f);
      $$('.wpcf7-not-valid-tip', f).forEach(function (n) { n.remove(); });
      $$('.wpcf7-not-valid', f).forEach(function (n) { n.classList.remove('wpcf7-not-valid'); });
      if (email && email.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) {
        email.classList.add('wpcf7-not-valid');
        var tip = doc.createElement('span');
        tip.className = 'wpcf7-not-valid-tip'; tip.setAttribute('role', 'alert');
        tip.textContent = 'Địa chỉ e-mail không hợp lệ.';
        email.parentNode.appendChild(tip);
        if (out) { out.className = 'wpcf7-response-output wpcf7-validation-errors'; out.textContent = 'Có một hoặc nhiều mục nhập có lỗi. Vui lòng kiểm tra và thử lại.'; }
        return;
      }
      if (out) {
        out.className = 'wpcf7-response-output wpcf7-validation-errors';
        out.setAttribute('role', 'alert');
        out.textContent = 'Đây là bản web tĩnh nên biểu mẫu chưa gửi được. Vui lòng gọi hotline 0337.966.906 để được hỗ trợ.';
      } else {
        toast('Bản tĩnh: biểu mẫu chưa gửi được');
      }
    });
  });

  /* ------------------------------------------------------------------
   * Quantity +/- (.quantity .qty-up / .qty-down)
   * ------------------------------------------------------------------ */
  $$('.quantity').forEach(function (q) {
    var inp = $('input.qty-val', q); if (!inp) return;
    var min = parseFloat(inp.getAttribute('data-min')) || 1, step = parseFloat(inp.getAttribute('data-step')) || 1;
    function val() { var v = parseFloat(inp.value); return isNaN(v) ? min : v; }
    var up = $('.qty-up', q), down = $('.qty-down', q);
    inp.setAttribute('aria-label', 'Số lượng');
    if (up) { up.setAttribute('role', 'button'); up.setAttribute('aria-label', 'Tăng số lượng'); up.setAttribute('href', '#'); }
    if (down) { down.setAttribute('role', 'button'); down.setAttribute('aria-label', 'Giảm số lượng'); down.setAttribute('href', '#'); }
    if (up) up.addEventListener('click', function (e) { e.preventDefault(); inp.value = val() + step; });
    if (down) down.addEventListener('click', function (e) { e.preventDefault(); inp.value = Math.max(min, val() - step); });
    inp.addEventListener('change', function () { inp.value = Math.max(min, Math.round(val())); });
  });

  /* ------------------------------------------------------------------
   * Tabs (a[role=tab] -> li.active / .tab-panel.active)
   * ------------------------------------------------------------------ */
  $$('a[role="tab"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var id = a.getAttribute('href'), panel = id && $(id);
      $$('[role="presentation"]', a.parentNode.parentNode).forEach(function (li) { li.classList.remove('active'); });
      a.parentNode.classList.add('active');
      if (panel) {
        $$('[role="tabpanel"]', panel.parentNode).forEach(function (p) { p.classList.remove('active'); });
        panel.classList.add('active');
      }
    });
  });

  /* Print link */
  $$('a[data-print]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); window.print(); }); });

  /* ------------------------------------------------------------------
   * Owl-like carousel for .kt-owl-carousel (product thumbnails).
   * Builds the same markup as owl.carousel so the theme CSS applies.
   * ------------------------------------------------------------------ */
  $$('.kt-owl-carousel').forEach(function (list) {
    var items = Array.prototype.slice.call(list.children);
    if (items.length < 2) { list.classList.add('owl-notrun'); return; }
    var margin = parseFloat(list.getAttribute('data-margin')) || 0;
    var resp = {};
    try { resp = JSON.parse(list.getAttribute('data-responsive') || '{}'); } catch (e) { resp = {}; }
    list.classList.add('owl-carousel', 'owl-theme', 'owl-loaded');
    var outer = doc.createElement('div'); outer.className = 'owl-stage-outer';
    var stage = doc.createElement('div'); stage.className = 'owl-stage';
    outer.appendChild(stage);
    var wraps = items.map(function (it) {
      var w = doc.createElement('div'); w.className = 'owl-item'; w.appendChild(it); stage.appendChild(w); return w;
    });
    list.appendChild(outer);
    var nav = doc.createElement('div'); nav.className = 'owl-nav';
    var prev = doc.createElement('div'); prev.className = 'owl-prev'; prev.textContent = 'prev';
    var next = doc.createElement('div'); next.className = 'owl-next'; next.textContent = 'next';
    [prev, next].forEach(function (b, i) {
      b.setAttribute('role', 'button'); b.setAttribute('tabindex', '0'); b.setAttribute('aria-label', i ? 'Ảnh sau' : 'Ảnh trước');
      nav.appendChild(b);
    });
    if (list.getAttribute('data-nav') === 'true') list.appendChild(nav);
    var idx = 0, per = 1, step = 0;
    function perView() {
      var w = window.innerWidth, n = 1;
      Object.keys(resp).map(Number).sort(function (a, b) { return a - b; })
        .forEach(function (bp) { if (w >= bp) n = resp[bp].items || n; });
      return n;
    }
    function go(i, anim) {
      var max = Math.max(0, wraps.length - per);
      idx = Math.max(0, Math.min(max, i));
      stage.style.transition = anim === false ? 'none' : 'all .25s ease';
      stage.style.transform = 'translate3d(' + (-idx * step) + 'px,0,0)';
      wraps.forEach(function (w, k) { w.classList.toggle('active', k >= idx && k < idx + per); w.classList.remove('last-item'); });
      if (wraps[idx + per - 1]) wraps[idx + per - 1].classList.add('last-item');
      prev.classList.toggle('disabled', idx === 0);
      next.classList.toggle('disabled', idx >= max);
    }
    function layout() {
      per = perView();
      var W = outer.getBoundingClientRect().width;
      var iw = (W - margin * (per - 1)) / per;
      step = iw + margin;
      wraps.forEach(function (w) { w.style.width = iw + 'px'; w.style.marginRight = margin + 'px'; });
      stage.style.width = Math.ceil(step * wraps.length) + 'px';
      go(idx, false);
    }
    function act(b, d) {
      b.addEventListener('click', function () { go(idx + d); });
      b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(idx + d); } });
    }
    act(prev, -1); act(next, 1);
    var sx = null, dx = 0;   // touch swipe
    outer.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; sx = e.clientX; dx = 0; });
    outer.addEventListener('pointermove', function (e) { if (sx !== null) dx = e.clientX - sx; });
    function end() { if (sx === null) return; if (Math.abs(dx) > 30) go(idx + (dx < 0 ? 1 : -1)); sx = null; }
    outer.addEventListener('pointerup', end); outer.addEventListener('pointercancel', end);
    outer.style.touchAction = 'pan-y';
    layout();
    carousels.push({
      el: list, layout: layout,
      show: function (k) { if (k < idx) go(k); else if (k >= idx + per) go(k - per + 1); }
    });
  });

  /* ------------------------------------------------------------------
   * Lightbox (replaces fancybox + lightbox2)
   * ------------------------------------------------------------------ */
  var lb, lbImg, lbCount, lbList = [], lbIdx = 0, lbOpener = null;
  function buildLightbox() {
    lb = doc.createElement('div'); lb.className = 'st-lightbox';
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Xem ảnh');
    lb.innerHTML = '<button type="button" class="st-lb-close" aria-label="Đóng">&times;</button>' +
      '<button type="button" class="st-lb-prev" aria-label="Ảnh trước"><i class="fa fa-angle-left"></i></button>' +
      '<figure class="st-lb-figure"><img alt=""/><figcaption class="st-lb-count"></figcaption></figure>' +
      '<button type="button" class="st-lb-next" aria-label="Ảnh sau"><i class="fa fa-angle-right"></i></button>';
    body.appendChild(lb);
    lbImg = $('img', lb); lbCount = $('.st-lb-count', lb);
    $('.st-lb-close', lb).addEventListener('click', closeLb);
    $('.st-lb-prev', lb).addEventListener('click', function (e) { e.stopPropagation(); showLb(lbIdx - 1); });
    $('.st-lb-next', lb).addEventListener('click', function (e) { e.stopPropagation(); showLb(lbIdx + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('st-lb-figure')) closeLb(); });
    doc.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowLeft') showLb(lbIdx - 1);
      else if (e.key === 'ArrowRight') showLb(lbIdx + 1);
      else if (e.key === 'Tab') {
        var f = $$('button', lb).filter(function (b) { return b.offsetParent !== null; });
        var i = f.indexOf(doc.activeElement);
        e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    var sx = null;
    lb.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') sx = e.clientX; });
    lb.addEventListener('pointerup', function (e) {
      if (sx !== null && Math.abs(e.clientX - sx) > 40) showLb(lbIdx + (e.clientX < sx ? 1 : -1));
      sx = null;
    });
  }
  function showLb(i) {
    if (!lbList.length) return;
    lbIdx = (i + lbList.length) % lbList.length;
    lbImg.src = lbList[lbIdx];
    lbCount.textContent = lbList.length > 1 ? (lbIdx + 1) + ' / ' + lbList.length : '';
    lb.classList.toggle('is-single', lbList.length < 2);
  }
  function openLb(list, i, opener) {
    if (!lb) buildLightbox();
    lbList = list; lbOpener = opener || null;
    showLb(i);
    lb.classList.add('is-open'); body.classList.add('st-lb-lock');
    $('.st-lb-close', lb).focus();
  }
  function closeLb() {
    lb.classList.remove('is-open'); body.classList.remove('st-lb-lock');
    if (lbOpener) lbOpener.focus();
  }
  // media grid (lightbox2 links)
  var groups = {};
  $$('a[data-lightbox]').forEach(function (a) { var g = a.getAttribute('data-lightbox'); (groups[g] = groups[g] || []).push(a); });
  Object.keys(groups).forEach(function (g) {
    var links = groups[g], srcs = links.map(function (a) { return a.getAttribute('href'); });
    links.forEach(function (a, i) {
      a.setAttribute('aria-label', 'Xem ảnh ' + (i + 1));
      a.addEventListener('click', function (e) { e.preventDefault(); openLb(srcs, i, a); });
    });
  });

  /* ------------------------------------------------------------------
   * Product gallery: thumbnails swap main image; main image opens lightbox
   * ------------------------------------------------------------------ */
  $$('.block-product-image').forEach(function (block) {
    var gal = $('.product-image', block), main = gal && $('a', gal), mainImg = main && $('img', main);
    var thumbs = $$('.thumbnails a', block);
    var list = (gal && gal.getAttribute('data-gallery') || '').split(',').filter(Boolean);
    if (!list.length) list = thumbs.map(function (a) { return a.getAttribute('href'); });
    var car = carousels.filter(function (c) { return block.contains(c.el); })[0];
    thumbs.forEach(function (a, k) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        thumbs.forEach(function (t) { t.classList.remove('selected'); });
        a.classList.add('selected');
        if (main) {
          main.setAttribute('href', a.getAttribute('href'));
          var ti = $('img', a);
          if (mainImg && ti) { mainImg.src = ti.getAttribute('src'); mainImg.title = ti.title || ''; }
        }
        if (car) car.show(k);
      });
    });
    if (main) {
      main.setAttribute('aria-label', 'Phóng to ảnh');
      main.addEventListener('click', function (e) {
        e.preventDefault();
        var i = list.indexOf(main.getAttribute('href'));
        openLb(list, i < 0 ? 0 : i, main);
      });
    }
  });
})();

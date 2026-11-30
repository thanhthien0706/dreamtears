/* Dream Tears – static cart & checkout (replaces WooCommerce).
 * Data: window.DT_PRODUCTS (catalog.js), window.DT_VN (vn-address.js, checkout only).
 * Storage: localStorage "dt_cart_v1" = [{id, qty}], "dt_last_order_v1" = last order;
 *          sessionStorage "dt_cart_notice_v1" = "added to cart" notice for the cart page.
 * No backend: a placed order is shown on screen and the customer sends it to the shop
 * (copy + Zalo / hotline, or e-mail when ORDER_EMAIL is set).
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------ settings */
  var ORDER_EMAIL = '';                       // e.g. 'donhang@example.com' -> shows a "Gửi qua email" button
  var HOTLINE = '0337966906', HOTLINE_TXT = '0337.966.906';
  var ZALO = 'https://zalo.me/0337966906';
  var SHOP_URL = 'san-pham.html', CART_URL = 'gio-hang.html', CHECKOUT_URL = 'thanh-toan.html';

  var doc = document, P = window.DT_PRODUCTS || {};
  var KEY = 'dt_cart_v1', ORDER_KEY = 'dt_last_order_v1', NOTICE_KEY = 'dt_cart_notice_v1';
  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function toast(msg) { if (window.DTToast) window.DTToast(msg); }

  /* ------------------------------------------------------------ storage (never throws) */
  var mem = {};
  function storage(type) {
    try { var s = window[type], t = '__dt'; s.setItem(t, t); s.removeItem(t); return s; } catch (e) { return null; }
  }
  var LS = storage('localStorage'), SS = storage('sessionStorage');
  function read(s, k, def) {
    try { var v = s ? s.getItem(k) : mem[k]; return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function write(s, k, v) {
    var j = JSON.stringify(v);
    try { if (s) s.setItem(k, j); else mem[k] = j; } catch (e) { mem[k] = j; }
  }
  function drop(s, k) { try { if (s) s.removeItem(k); } catch (e) { /* ignore */ } delete mem[k]; }

  /* ------------------------------------------------------------ cart model */
  function load() {
    var c = read(LS, KEY, []);
    if (!Array.isArray(c)) return [];
    return c.filter(function (i) { return i && P[i.id] && i.qty > 0; })
            .map(function (i) { return { id: String(i.id), qty: Math.min(999, Math.floor(i.qty)) }; });
  }
  var cart = load();
  function find(id) { for (var i = 0; i < cart.length; i++) if (cart[i].id === id) return cart[i]; return null; }
  function save() { write(LS, KEY, cart); refresh(); }
  function add(id, qty) {
    id = String(id); qty = Math.max(1, Math.floor(qty) || 1);
    if (!P[id]) return false;
    var it = find(id);
    if (it) it.qty = Math.min(999, it.qty + qty); else cart.push({ id: id, qty: qty });
    save(); return true;
  }
  function setQty(id, qty) {
    var it = find(id); if (!it) return;
    qty = Math.floor(qty);
    if (!(qty > 0)) cart = cart.filter(function (i) { return i.id !== id; }); else it.qty = Math.min(999, qty);
  }
  function remove(id) { cart = cart.filter(function (i) { return i.id !== id; }); save(); }
  function count() { return cart.reduce(function (s, i) { return s + i.qty; }, 0); }
  function total() { return cart.reduce(function (s, i) { return s + P[i.id].price * i.qty; }, 0); }

  /* ------------------------------------------------------------ markup helpers (WooCommerce markup) */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmt(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function money(n) {
    return '<span class="woocommerce-Price-amount amount"><bdi>' + fmt(n) +
           '<span class="woocommerce-Price-currencySymbol">đ</span></bdi></span>';
  }
  function link(p, inner, cls) {
    return p.url ? '<a' + (cls ? ' class="' + cls + '"' : '') + ' href="' + esc(p.url) + '">' + inner + '</a>' : inner;
  }
  var ICON = {
    info: '<path d="M12 3.2c-4.8 0-8.8 3.9-8.8 8.8 0 4.8 3.9 8.8 8.8 8.8 4.8 0 8.8-3.9 8.8-8.8 0-4.8-4-8.8-8.8-8.8zm0 16c-4 0-7.2-3.3-7.2-7.2C4.8 8 8 4.8 12 4.8s7.2 3.3 7.2 7.2c0 4-3.2 7.2-7.2 7.2zM11 17h2v-6h-2v6zm0-8h2V7h-2v2z"></path>',
    success: '<path d="M16.7 7.1l-6.3 8.5-3.3-2.5-.9 1.2 4.5 3.4L17.9 8z"></path>',
    error: '<path d="M12 3.2c-4.8 0-8.8 3.9-8.8 8.8 0 4.8 3.9 8.8 8.8 8.8 4.8 0 8.8-3.9 8.8-8.8 0-4.8-4-8.8-8.8-8.8zm0 16c-4 0-7.2-3.3-7.2-7.2C4.8 8 8 4.8 12 4.8s7.2 3.3 7.2 7.2c0 4-3.2 7.2-7.2 7.2zM11 7h2v6h-2V7zm0 8h2v2h-2v-2z"></path>'
  };
  function banner(type, html) {
    return '<div class="wc-block-components-notice-banner is-' + type + '" role="alert">' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false">' +
      ICON[type] + '</svg><div class="wc-block-components-notice-banner__content">' + html + '</div></div>';
  }
  function showNotice(root, type, html) {
    var w = $('.woocommerce-notices-wrapper', root);
    if (!w) return;
    w.innerHTML = banner(type, html);
    var top = w.getBoundingClientRect().top;
    if (top < 80 || top > window.innerHeight - 60) window.scrollTo({ top: window.pageYOffset + top - 120, behavior: 'smooth' });
  }

  /* ------------------------------------------------------------ header: total, badge, mini cart */
  function miniCart() {
    if (!cart.length) {
      return '<div class="mini-cart-main-content"><h5 class="mini-cart-head">Không có sản phẩm trong giỏ hàng của bạn</h5></div>' +
             '<div class="total-default hidden">' + money(0) + '</div>';
    }
    var items = cart.map(function (i) {
      var p = P[i.id];
      return '<li class="product-info item-info-cart" data-id="' + esc(i.id) + '">' +
        '<div class="p-left">' + link(p, '<img width="100" height="100" src="' + esc(p.img) + '" alt="" loading="lazy">') + '</div>' +
        '<div class="p-right"><a href="#" class="remove_link btn-remove" role="button" aria-label="Xóa ' + esc(p.name) + ' khỏi giỏ hàng">x</a>' +
        '<p class="p-name">' + link(p, esc(p.name)) + '</p>' +
        '<p class="product-price">' + money(p.price) + '</p>' +
        '<p class="qty-product">Số lượng: <span class="qty-num">' + i.qty + '</span></p></div></li>';
    }).join('');
    return '<div class="mini-cart-main-content"><h5 class="mini-cart-head"><span class="cart-item-count set-cart-number">' + count() +
      '</span> Sản phẩm trong giỏ hàng</h5><div class="mini-cart-list"><ul class="list-mini-cart-item clearfix">' + items +
      '</ul></div></div><div class="toal-cart mini-cart-total"><span>Tổng</span><span class="toal-price pull-right total-price get-cart-price">' +
      money(total()) + '</span></div><div class="cart-buttons"><a class="button-radius btn-check-out" href="' + CHECKOUT_URL +
      '"><span class="icon"></span>Thanh toán</a></div>';
  }
  function refresh() {
    $$('.block-mini-cart .mini-cart-content').forEach(function (el) { el.innerHTML = miniCart(); });
    $$('.set-cart-price').forEach(function (el) { el.innerHTML = money(total()); });
    $$('.set-cart-number').forEach(function (el) { el.textContent = count(); });
    if (cartRoot) renderCart();
  }
  doc.addEventListener('click', function (e) {
    var r = e.target.closest('.block-mini-cart .btn-remove');
    if (!r) return;
    e.preventDefault();
    var li = r.closest('[data-id]');
    if (li) remove(li.getAttribute('data-id'));
  });

  /* ------------------------------------------------------------ add to cart buttons */
  // "Thêm vào giỏ hàng" / "Mua hàng" (cards): add, show the theme popup, stay on the page.
  function addFromButton(b, e) {
    e.preventDefault();
    var id = b.getAttribute('data-product_id');
    var form = b.closest('form.cart');
    var qtyInp = form && $('input.qty-val', form);
    if (add(id, qtyInp ? qtyInp.value : 1)) toast();
    else toast('Không tìm thấy sản phẩm');
  }
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('.add_to_cart_button[data-product_id], .ajax_add_to_cart[data-product_id]');
    if (b) addFromButton(b, e);
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var b = e.target.closest('a.add_to_cart_button[data-product_id], a.ajax_add_to_cart[data-product_id]');
    if (b) addFromButton(b, e);
  });
  // "Mua hàng ngay" (product page form submit): add, then go to the cart page (WooCommerce behaviour).
  $$('form.cart[data-cart-form]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('button[name="add-to-cart"]', f), qtyInp = $('input.qty-val', f);
      var id = btn && btn.value;
      if (!add(id, qtyInp ? qtyInp.value : 1)) { toast('Không tìm thấy sản phẩm'); return; }
      write(SS, NOTICE_KEY, P[id].name);
      window.location.href = CART_URL;
    });
  });

  /* ------------------------------------------------------------ cart page */
  var cartRoot = $('[data-cart-page]'), cartTpl = cartRoot ? cartRoot.innerHTML : '', removed = null;

  function cartRow(i) {
    var p = P[i.id];
    return '<tr class="woocommerce-cart-form__cart-item cart_item" data-id="' + esc(i.id) + '">' +
      '<td class="product-remove"><a href="#" class="remove" role="button" aria-label="Xóa ' + esc(p.name) + ' khỏi giỏ hàng">×</a></td>' +
      '<td class="product-thumbnail">' + link(p, '<img width="300" height="300" src="' + esc(p.img) + '" class="attachment-woocommerce_thumbnail size-woocommerce_thumbnail" alt="' + esc(p.name) + '" loading="lazy">') + '</td>' +
      '<td class="product-name" data-title="Sản phẩm">' + link(p, esc(p.name)) + '</td>' +
      '<td class="product-price" data-title="Giá">' + money(p.price) + '</td>' +
      '<td class="product-quantity" data-title="Số lượng"><div class="row-quantity"><label>Số lượng:</label>' +
      '<div class="quantity info-qty box-qty"><a href="#" class="qty-down quantity-minus" role="button" aria-label="Giảm số lượng"><i class="fa fa-minus"></i></a>' +
      '<input type="text" inputmode="numeric" class="input-text text qty-val quantity" data-min="0" data-step="1" value="' + i.qty + '" size="4" title="Quantity" aria-label="Số lượng ' + esc(p.name) + '">' +
      '<a href="#" class="qty-up quantity-plus" role="button" aria-label="Tăng số lượng"><i class="fa fa-plus"></i></a></div></div></td>' +
      '<td class="product-subtotal" data-title="Tạm tính">' + money(p.price * i.qty) + '</td></tr>';
  }
  function renderCart() {
    var notices = $('.woocommerce-notices-wrapper', cartRoot);
    var keep = notices ? notices.innerHTML : '';
    if (!cart.length) {
      cartRoot.innerHTML = '<div class="woocommerce-notices-wrapper">' + keep + '</div>' +
        '<div class="wc-empty-cart-message">' + banner('info', 'Chưa có sản phẩm nào trong giỏ hàng.') + '</div>' +
        '<p class="return-to-shop"><a class="button wc-backward" href="' + SHOP_URL + '">Quay trở lại cửa hàng</a></p>';
      return;
    }
    if (!$('form.woocommerce-cart-form', cartRoot)) {
      cartRoot.innerHTML = cartTpl;
      bindCartForm();
      $('.woocommerce-notices-wrapper', cartRoot).innerHTML = keep;
    }
    var tbody = $('form.woocommerce-cart-form tbody', cartRoot);
    $$('tr.cart_item', tbody).forEach(function (tr) { tr.remove(); });
    tbody.insertAdjacentHTML('afterbegin', cart.map(cartRow).join(''));
    var upd = $('button[name="update_cart"]', cartRoot);
    if (upd) { upd.disabled = true; upd.setAttribute('aria-disabled', 'true'); }
    var totals = $('.cart_totals tbody', cartRoot);
    if (totals) totals.innerHTML =
      '<tr class="cart-subtotal"><th>Tạm tính</th><td data-title="Tạm tính">' + money(total()) + '</td></tr>' +
      '<tr class="order-total"><th>Tổng</th><td data-title="Tổng"><strong>' + money(total()) + '</strong></td></tr>';
    var go = $('.wc-proceed-to-checkout a', cartRoot);
    if (go) go.setAttribute('href', CHECKOUT_URL);
  }
  function enableUpdate() {
    var upd = $('button[name="update_cart"]', cartRoot);
    if (upd) { upd.disabled = false; upd.removeAttribute('aria-disabled'); }
  }
  function bindCartForm() {
    var form = $('form.woocommerce-cart-form', cartRoot);
    if (!form || form._dt) return;
    form._dt = true;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var by = e.submitter || doc.activeElement;
      if (by && by.name === 'apply_coupon') {
        var code = $('#coupon_code', form).value.trim();
        showNotice(cartRoot, 'error', code ? 'Mã ưu đãi "' + esc(code) + '" không tồn tại!' : 'Vui lòng nhập mã ưu đãi.');
        return;
      }
      $$('tr.cart_item', form).forEach(function (tr) {
        setQty(tr.getAttribute('data-id'), parseInt($('input.qty-val', tr).value, 10));
      });
      save();
      showNotice(cartRoot, 'success', 'Giỏ hàng đã được cập nhật.');
    });
  }
  if (cartRoot) {
    cartRoot.addEventListener('click', function (e) {
      var t = e.target.closest('a.remove, .qty-up, .qty-down, .restore-item');
      if (!t || !cartRoot.contains(t)) return;
      e.preventDefault();
      var tr = t.closest('tr.cart_item');
      if (t.classList.contains('restore-item')) {
        if (removed) { add(removed.id, removed.qty); removed = null; }
        showNotice(cartRoot, 'success', 'Đã khôi phục sản phẩm vào giỏ hàng.');
        return;
      }
      if (t.classList.contains('remove')) {
        var id = tr.getAttribute('data-id'), it = find(id);
        removed = it ? { id: id, qty: it.qty } : null;
        remove(id);
        showNotice(cartRoot, 'success', '“' + esc(P[id].name) + '” đã được xóa. <a href="#" class="restore-item">Hoàn tác?</a>');
        return;
      }
      var inp = $('input.qty-val', tr), v = parseInt(inp.value, 10) || 0;
      inp.value = Math.max(0, Math.min(999, v + (t.classList.contains('qty-up') ? 1 : -1)));
      enableUpdate();
    });
    cartRoot.addEventListener('input', function (e) { if (e.target.matches('input.qty-val')) enableUpdate(); });
    cartRoot.addEventListener('change', function (e) {
      if (!e.target.matches('input.qty-val')) return;
      var v = parseInt(e.target.value, 10);
      e.target.value = isNaN(v) ? 0 : Math.max(0, Math.min(999, v));
    });
    bindCartForm();
    renderCart();
    var added = read(SS, NOTICE_KEY, null);
    if (added) {
      drop(SS, NOTICE_KEY);
      showNotice(cartRoot, 'success', '<a href="' + SHOP_URL + '" class="button wc-forward">Tiếp tục xem sản phẩm</a> “' + esc(added) + '” đã được thêm vào giỏ hàng.');
    }
  }

  /* ------------------------------------------------------------ checkout page */
  var coRoot = $('[data-checkout-page]');
  var MONTHS = ['Một', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Mười Hai'];
  var REQUIRED = [
    ['billing_first_name', 'Tên'], ['billing_last_name', 'Họ'], ['billing_state', 'Tỉnh / Thành phố'],
    ['billing_city', 'Quận / Huyện'], ['billing_address_1', 'Địa chỉ'], ['billing_phone', 'Số điện thoại'],
    ['billing_email', 'Địa chỉ email']
  ];
  function val(id) { var el = doc.getElementById(id); return el ? el.value.trim() : ''; }
  function phoneOk(v) { return /^(\+?84|0)\d{9}$/.test(v.replace(/[\s.\-()]/g, '')); }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  function fieldError(id) {
    var v = val(id), label = (REQUIRED.filter(function (r) { return r[0] === id; })[0] || [])[1];
    if (!label) return null;
    if (!v) return '<strong>' + label + '</strong> là mục bắt buộc.';
    if (id === 'billing_email' && !emailOk(v)) return '<strong>' + label + '</strong> không hợp lệ.';
    if (id === 'billing_phone' && !phoneOk(v)) return '<strong>' + label + '</strong> không phải là số điện thoại hợp lệ.';
    return null;
  }
  function markField(id, err) {
    var row = doc.getElementById(id + '_field');
    if (!row) return;
    row.classList.toggle('woocommerce-invalid', !!err);
    row.classList.toggle('woocommerce-invalid-required-field', !!err && !val(id));
    row.classList.toggle('woocommerce-validated', !err);
    var inp = doc.getElementById(id);
    if (inp) { if (err) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); }
  }
  function fillCities() {
    var st = doc.getElementById('billing_state'), city = doc.getElementById('billing_city');
    if (!st || !city || !window.DT_VN) return;
    var list = window.DT_VN.cities[st.value] || [], cur = city.value;
    city.innerHTML = '<option value="">Chọn một tùy chọn…</option>' + list.map(function (c) {
      return '<option value="' + esc(c) + '"' + (c === cur ? ' selected' : '') + '>' + esc(c) + '</option>';
    }).join('');
  }
  function renderReview() {
    var tb = $('#order_review tbody', coRoot), tf = $('#order_review tfoot', coRoot);
    if (tb) tb.innerHTML = cart.map(function (i) {
      var p = P[i.id];
      return '<tr class="cart_item"><td class="product-name">' + esc(p.name) + '&nbsp;<strong class="product-quantity">×&nbsp;' + i.qty +
        '</strong></td><td class="product-total">' + money(p.price * i.qty) + '</td></tr>';
    }).join('');
    if (tf) tf.innerHTML = '<tr class="cart-subtotal"><th>Tạm tính</th><td>' + money(total()) + '</td></tr>' +
      '<tr class="order-total"><th>Tổng</th><td><strong>' + money(total()) + '</strong></td></tr>';
  }
  function orderText(o) {
    var lines = ['ĐƠN HÀNG DREAM TEARS #' + o.number, 'Ngày: ' + o.date, ''];
    o.items.forEach(function (i) { lines.push('- ' + i.name + ' x ' + i.qty + ': ' + fmt(i.price * i.qty) + 'đ'); });
    lines.push('Tổng cộng: ' + fmt(o.total) + 'đ', 'Thanh toán: ' + o.payment, '',
      'Người nhận: ' + o.billing.name, 'Điện thoại: ' + o.billing.phone, 'Email: ' + o.billing.email,
      'Địa chỉ: ' + o.billing.address);
    if (o.note) lines.push('Ghi chú: ' + o.note);
    return lines.join('\n');
  }
  function renderOrder(o) {
    var title = 'Đã nhận được đơn hàng';
    var h = $('#main-content .page-title'); if (h) h.textContent = title;
    var crumbs = $$('.block-breadcrumbs li'); if (crumbs.length) crumbs[crumbs.length - 1].textContent = title;
    doc.title = title + ' - DreamTears';
    var mail = ORDER_EMAIL ? '<a class="button" href="mailto:' + esc(ORDER_EMAIL) + '?subject=' +
      encodeURIComponent('Đơn hàng #' + o.number) + '&body=' + encodeURIComponent(orderText(o)) + '">Gửi qua email</a>' : '';
    var rows = o.items.map(function (i) {
      var p = P[i.id] || {};
      return '<tr class="woocommerce-table__line-item order_item"><td class="woocommerce-table__product-name product-name">' +
        link(p, esc(i.name)) + ' <strong class="product-quantity">×&nbsp;' + i.qty + '</strong></td>' +
        '<td class="woocommerce-table__product-total product-total">' + money(i.price * i.qty) + '</td></tr>';
    }).join('');
    coRoot.innerHTML =
      '<div class="woocommerce-order">' +
      '<p class="woocommerce-notice woocommerce-notice--success woocommerce-thankyou-order-received">Cảm ơn bạn. Đơn hàng của bạn đã được ghi nhận.</p>' +
      '<ul class="woocommerce-order-overview woocommerce-thankyou-order-details order_details">' +
      '<li class="woocommerce-order-overview__order order">Mã đơn hàng: <strong>' + esc(o.number) + '</strong></li>' +
      '<li class="woocommerce-order-overview__date date">Ngày: <strong>' + esc(o.date) + '</strong></li>' +
      '<li class="woocommerce-order-overview__email email">Email: <strong>' + esc(o.billing.email) + '</strong></li>' +
      '<li class="woocommerce-order-overview__total total">Tổng cộng: <strong>' + money(o.total) + '</strong></li>' +
      '<li class="woocommerce-order-overview__payment-method method">Phương thức thanh toán: <strong>' + esc(o.payment) + '</strong></li></ul>' +
      '<div class="dt-order-send"><h3>Gửi đơn hàng cho Dream Tears</h3>' +
      '<p>Website chưa kết nối hệ thống bán hàng nên đơn hàng <strong>chưa được gửi tự động</strong> tới shop. ' +
      'Vui lòng bấm <strong>Sao chép đơn hàng</strong> rồi gửi qua Zalo, hoặc gọi hotline để Dream Tears xác nhận và giao hàng.</p>' +
      (o.paymentId === 'bacs' ? '<p>Thông tin chuyển khoản sẽ được gửi khi shop xác nhận đơn. Vui lòng ghi mã đơn hàng <strong>' +
        esc(o.number) + '</strong> trong nội dung chuyển khoản.</p>' : '') +
      '<div class="dt-order-actions"><button type="button" class="button dt-copy-order">Sao chép đơn hàng</button>' +
      '<a class="button" href="' + ZALO + '" target="_blank" rel="noopener">Nhắn Zalo</a>' +
      '<a class="button" href="tel:' + HOTLINE + '">Gọi ' + HOTLINE_TXT + '</a>' + mail + '</div>' +
      '<p class="dt-copy-status" role="status" aria-live="polite"></p></div>' +
      '<section class="woocommerce-order-details"><h2 class="woocommerce-order-details__title">Chi tiết đơn hàng</h2>' +
      '<table class="woocommerce-table woocommerce-table--order-details shop_table order_details"><thead><tr>' +
      '<th class="woocommerce-table__product-name product-name">Sản phẩm</th><th class="woocommerce-table__product-table product-total">Tổng</th></tr></thead>' +
      '<tbody>' + rows + '</tbody><tfoot>' +
      '<tr><th scope="row">Tổng số phụ:</th><td>' + money(o.total) + '</td></tr>' +
      '<tr><th scope="row">Phương thức thanh toán:</th><td>' + esc(o.payment) + '</td></tr>' +
      '<tr><th scope="row">Tổng cộng:</th><td>' + money(o.total) + '</td></tr>' +
      (o.note ? '<tr><th>Lưu ý:</th><td>' + esc(o.note) + '</td></tr>' : '') + '</tfoot></table></section>' +
      '<section class="woocommerce-customer-details"><h2 class="woocommerce-column__title">Địa chỉ thanh toán</h2><address>' +
      esc(o.billing.name) + '<br>' + esc(o.billing.address) +
      '<p class="woocommerce-customer-details--phone">' + esc(o.billing.phone) + '</p>' +
      '<p class="woocommerce-customer-details--email">' + esc(o.billing.email) + '</p></address></section>' +
      '<p class="return-to-shop"><a class="button wc-backward" href="' + SHOP_URL + '">Tiếp tục mua sắm</a></p></div>';
    $('.dt-copy-order', coRoot).addEventListener('click', function () {
      var text = orderText(o), status = $('.dt-copy-status', coRoot);
      function done(ok) { status.textContent = ok ? 'Đã sao chép đơn hàng. Hãy dán vào tin nhắn Zalo gửi Dream Tears.' : 'Không sao chép được, vui lòng chụp màn hình đơn hàng.'; }
      function fallback() {
        var ta = doc.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0'; doc.body.appendChild(ta); ta.select();
        var ok = false; try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
        ta.remove(); done(ok);
      }
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, fallback);
      else fallback();
    });
  }
  function placeOrder(form) {
    var errors = [], first = null;
    REQUIRED.forEach(function (r) {
      var err = fieldError(r[0]); markField(r[0], err);
      if (err) { errors.push(err); if (!first) first = doc.getElementById(r[0]); }
    });
    $$('.woocommerce-NoticeGroup-checkout', coRoot).forEach(function (n) { n.remove(); });
    if (errors.length) {
      form.insertAdjacentHTML('afterbegin', '<div class="woocommerce-NoticeGroup woocommerce-NoticeGroup-checkout">' +
        '<ul class="woocommerce-error" role="alert">' + errors.map(function (m) { return '<li>' + m + '</li>'; }).join('') + '</ul></div>');
      var g = $('.woocommerce-NoticeGroup-checkout', form);
      window.scrollTo({ top: window.pageYOffset + g.getBoundingClientRect().top - 120, behavior: 'smooth' });
      if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
      return;
    }
    var st = doc.getElementById('billing_state'), pay = $('input[name="payment_method"]:checked', form);
    var d = new Date();
    var o = {
      number: 'DT' + String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) +
              String(Math.floor(Math.random() * 9000) + 1000),
      date: d.getDate() + ' Tháng ' + MONTHS[d.getMonth()] + ', ' + d.getFullYear(),
      items: cart.map(function (i) { return { id: i.id, name: P[i.id].name, price: P[i.id].price, qty: i.qty }; }),
      total: total(),
      paymentId: pay ? pay.value : 'cod',
      payment: pay ? $('label[for="' + pay.id + '"]', form).textContent.trim() : 'Trả tiền mặt khi nhận hàng',
      note: val('order_comments'),
      billing: {
        name: (val('billing_last_name') + ' ' + val('billing_first_name')).trim(),
        address: [val('billing_address_2'), val('billing_address_1'), val('billing_city'),
                  st && st.selectedIndex > 0 ? st.options[st.selectedIndex].text : ''].filter(Boolean).join(', '),
        phone: val('billing_phone'), email: val('billing_email')
      }
    };
    write(LS, ORDER_KEY, o);
    cart = []; save();
    try { history.replaceState(null, '', '#order-received'); } catch (e) { window.location.hash = 'order-received'; }
    renderOrder(o);
    window.scrollTo(0, 0);
  }
  if (coRoot) {
    var last = read(LS, ORDER_KEY, null);
    if (window.location.hash === '#order-received' && last && last.items) {
      renderOrder(last);
    } else if (!cart.length) {
      window.location.replace(CART_URL);   // WooCommerce sends an empty checkout back to the cart
    } else {
      renderReview();
      fillCities();
      var form = $('form.checkout', coRoot);
      var st = doc.getElementById('billing_state');
      if (st) st.addEventListener('change', function () { fillCities(); markField('billing_city', null); });
      form.addEventListener('submit', function (e) { e.preventDefault(); placeOrder(form); });
      form.addEventListener('focusout', function (e) {
        var id = e.target.id;
        if (REQUIRED.some(function (r) { return r[0] === id; }) && (e.target.value || '').trim()) markField(id, fieldError(id));
      });
      form.addEventListener('change', function (e) {
        if (e.target.name === 'payment_method') {
          $$('.payment_box', form).forEach(function (b) {
            b.style.display = b.classList.contains('payment_method_' + e.target.value) ? '' : 'none';
          });
        } else if (e.target.tagName === 'SELECT' && e.target.value) markField(e.target.id, fieldError(e.target.id));
      });
      // coupon (WooCommerce: "Bạn có mã ưu đãi? Ấn vào đây để nhập mã")
      var cform = $('form.checkout_coupon', coRoot), toggle = $('.showcoupon', coRoot);
      if (toggle && cform) {
        toggle.setAttribute('role', 'button'); toggle.setAttribute('aria-expanded', 'false');
        toggle.addEventListener('click', function (e) {
          e.preventDefault();
          var open = cform.style.display === 'none';
          cform.style.display = open ? '' : 'none';
          toggle.setAttribute('aria-expanded', String(open));
          if (open) $('#coupon_code', cform).focus();
        });
        cform.addEventListener('submit', function (e) {
          e.preventDefault();
          var code = $('#coupon_code', cform).value.trim();
          var w = $$('.woocommerce-notices-wrapper', coRoot)[0];
          if (w) w.innerHTML = banner('error', code ? 'Mã ưu đãi "' + esc(code) + '" không tồn tại!' : 'Vui lòng nhập mã ưu đãi.');
        });
      }
    }
  }

  refresh();
})();

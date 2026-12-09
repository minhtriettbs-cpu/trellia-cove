/* Trellia Cove – tương tác trang: header, menu, hiệu ứng cuộn, lightbox, popup & form */
(function () {
  "use strict";
  var CFG = window.SITE || {};
  var PHONE_RE = /^(0|\+?84)(3|5|7|8|9)\d{8}$/;
  var POPUP_KEY = "tc_popup_shown";
  var DUP_KEY = "tc_last_lead";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var store = {
    get: function (k, t) { try { return (t || sessionStorage).getItem(k); } catch (e) { return null; } },
    set: function (k, v, t) { try { (t || sessionStorage).setItem(k, v); } catch (e) {} },
  };

  /* ---------- Giữ focus trong hộp thoại, đóng bằng ESC ---------- */
  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([type="hidden"]):not([tabindex="-1"]),select,textarea,[tabindex]:not([tabindex="-1"])';
  var active = null;
  function openDialog(el, onClose) {
    var prev = document.activeElement;
    el.classList.remove("hidden");
    el.classList.add("flex");
    document.body.style.overflow = "hidden";
    var items = function () { return $$(FOCUSABLE, el).filter(function (x) { return x.offsetParent !== null; }); };
    setTimeout(function () { var f = items()[0]; if (f) f.focus(); }, 40);
    function key(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); }
      else if (e.key === "Tab") {
        var list = items(); if (!list.length) return;
        var first = list[0], last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    function close() {
      el.classList.add("hidden");
      el.classList.remove("flex");
      document.body.style.overflow = "";
      document.removeEventListener("keydown", key);
      active = null;
      if (onClose) onClose();
      if (prev && prev.focus) prev.focus();
    }
    document.addEventListener("keydown", key);
    active = { el: el, close: close };
    return close;
  }

  /* ---------- Header: thu gọn và đổ bóng khi cuộn ---------- */
  var header = $("#header");
  function onScroll() {
    var solid = window.scrollY > 40;
    header.classList.toggle("shadow-[0_10px_30px_-20px_rgba(6,43,25,.45)]", solid);
    header.classList.toggle("is-scrolled", solid);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();


  /* ---------- Parallax nhẹ cho ảnh nền ---------- */
  var plx = $(".parallax");
  if (plx.length && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    var ticking = false;
    var movePlx = function () {
      ticking = false;
      var vh = window.innerHeight;
      plx.forEach(function (im) {
        var r = im.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (r.top + r.height / 2 - vh / 2) / (vh + r.height);
        im.style.transform = "translate3d(0," + (p * -18).toFixed(2) + "%,0)";
      });
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(movePlx); } }, { passive: true });
    movePlx();
  }

  /* ---------- Menu di động ---------- */
  var drawer = $("#drawer"), menuBtn = $("#menu-btn"), closeDrawer = null;
  menuBtn.addEventListener("click", function () {
    menuBtn.setAttribute("aria-expanded", "true");
    closeDrawer = openDialog(drawer, function () { menuBtn.setAttribute("aria-expanded", "false"); });
  });
  $$("[data-close-drawer]", drawer).forEach(function (b) {
    b.addEventListener("click", function () { if (closeDrawer) closeDrawer(); });
  });

  /* ---------- Tô sáng mục menu đang xem ---------- */
  var links = $$(".nav-link");
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle("!text-gold-600", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    links.forEach(function (a) { var s = $(a.getAttribute("href")); if (s) spy.observe(s); });
  }

  /* ---------- Hiện dần khi cuộn ---------- */
  var reveals = $$("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    reveals.forEach(function (r) { io.observe(r); });
  } else {
    reveals.forEach(function (r) { r.classList.add("is-in"); });
  }

  /* ---------- Lightbox ---------- */
  var lb = $("#lightbox"), lbImg = $("#lb-img"), lbCap = $("#lb-caption"), group = [], idx = 0, closeLb = null;
  function show(i) {
    idx = (i + group.length) % group.length;
    var a = group[idx], img = a.querySelector("img");
    lbImg.src = a.getAttribute("href");
    lbImg.alt = img ? img.alt : "";
    lbCap.textContent = img ? img.alt : "";
    var multi = group.length > 1;
    $("[data-lb-prev]", lb).style.display = multi ? "" : "none";
    $("[data-lb-next]", lb).style.display = multi ? "" : "none";
  }
  $$("a[data-lb]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var name = a.getAttribute("data-lb");
      group = $$('a[data-lb="' + name + '"]').filter(function (x) { return x.querySelector("img"); });
      if (!group.length) group = [a];
      var i = group.indexOf(a);
      if (i < 0) { group = [a].concat(group); i = 0; }
      show(i);
      closeLb = openDialog(lb);
    });
  });
  $("[data-lb-close]", lb).addEventListener("click", function () { if (closeLb) closeLb(); });
  $("[data-lb-prev]", lb).addEventListener("click", function () { show(idx - 1); });
  $("[data-lb-next]", lb).addEventListener("click", function () { show(idx + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb && closeLb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.classList.contains("hidden")) return;
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
  var touchX = null;
  lb.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    touchX = null;
  });

  /* ---------- Popup nhận bảng giá ---------- */
  var popup = $("#popup"), closePopup = null;
  function openPopup(need) {
    if (active) return;
    store.set(POPUP_KEY, "1");
    if (need) { var sel = $("#pp-need"); if (sel) sel.value = need; }
    closePopup = openDialog(popup);
  }
  $$("[data-open-popup]").forEach(function (b) {
    b.setAttribute("aria-haspopup", "dialog");
    b.addEventListener("click", function () { openPopup(b.getAttribute("data-need")); });
  });
  $$("[data-close-popup]", popup).forEach(function (b) { b.addEventListener("click", function () { if (closePopup) closePopup(); }); });
  popup.addEventListener("click", function (e) { if (e.target === popup && closePopup) closePopup(); });
  var delay = Number(CFG.popupDelaySeconds || 20) * 1000;
  if (store.get(POPUP_KEY) !== "1" && delay > 0) {
    setTimeout(function () { if (store.get(POPUP_KEY) !== "1") openPopup(); }, delay);
  }

  /* ---------- Gửi form khách hàng ---------- */
  function success(form, msg) {
    form.innerHTML =
      '<div class="border border-gold-500/40 bg-moss-50 p-6 text-center" role="status">' +
      '<p class="font-serif text-[28px] text-moss-900">Cảm ơn quý khách!</p>' +
      '<p class="mt-2 text-[15px] text-ink-soft">' + msg + "</p>" +
      '<div class="mt-5 flex flex-wrap justify-center gap-3">' +
      '<a class="btn-gold" href="tel:' + CFG.phone + '">Gọi ' + CFG.phoneDisplay + "</a>" +
      '<a class="btn bg-zalo text-white" target="_blank" rel="noopener" href="' + CFG.zalo + '">Nhắn Zalo</a></div></div>';
  }
  $$(".lead-form").forEach(function (form) {
    var busy = false;
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var err = $(".form-error", form);
      var fd = new FormData(form);
      if (String(fd.get("website") || "").trim()) { success(form, "Chúng tôi đã nhận thông tin."); return; } // honeypot
      var phone = String(fd.get("phone") || "").replace(/[\s.\-()]/g, "");
      var phoneInput = form.querySelector('[name="phone"]');
      if (!PHONE_RE.test(phone)) {
        err.textContent = "Vui lòng nhập số điện thoại Việt Nam gồm 10 số (ví dụ: " + CFG.phoneDisplay + ").";
        err.classList.remove("hidden");
        phoneInput.setAttribute("aria-invalid", "true");
        phoneInput.focus();
        return;
      }
      err.classList.add("hidden");
      phoneInput.removeAttribute("aria-invalid");
      var data = {
        name: String(fd.get("name") || "").trim(),
        phone: phone,
        need: String(fd.get("need") || ""),
        note: String(fd.get("note") || "").trim(),
        source: form.getAttribute("data-source") || "",
        page: location.href,
        time: new Date().toISOString(),
      };
      var sig = data.phone + "|" + data.need;
      try {
        var last = JSON.parse(store.get(DUP_KEY, localStorage) || "null");
        if (last && last.sig === sig && Date.now() - last.t < 600000) {
          success(form, "Chúng tôi đã nhận thông tin của quý khách trước đó và sẽ liên hệ sớm.");
          return;
        }
      } catch (x) {}
      busy = true;
      var btn = form.querySelector('[type="submit"]');
      btn.disabled = true;
      btn.textContent = "Đang gửi…";
      var done = function (msg) {
        store.set(DUP_KEY, JSON.stringify({ sig: sig, t: Date.now() }), localStorage);
        if (window.gtag) window.gtag("event", "generate_lead", { method: data.source });
        if (window.fbq) window.fbq("track", "Lead");
        success(form, msg);
      };
      if (!CFG.formEndpoint) {
        done("Để được tư vấn ngay, quý khách vui lòng bấm Gọi hoặc Zalo bên dưới.");
        return;
      }
      fetch(CFG.formEndpoint, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams(data).toString(),
      })
        .then(function () { done("Chuyên viên tư vấn sẽ liên hệ quý khách trong thời gian sớm nhất."); })
        .catch(function () {
          busy = false;
          btn.disabled = false;
          btn.textContent = "Gửi lại";
          err.textContent = "Gửi chưa thành công do lỗi kết nối. Vui lòng thử lại hoặc gọi/Zalo trực tiếp.";
          err.classList.remove("hidden");
        });
    });
  });
})();

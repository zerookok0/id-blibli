/* ==========================================================================
   Register page · POST /api/customer/register
   前端真校验：姓名 / 邮箱 / 印尼手机号 / 密码≥6 / 两次一致 / 条款勾选
   ========================================================================== */
(function () {
  'use strict';

  BL.mount();

  var form = BL.$('#reg-form');
  var nameEl = BL.$('#name');
  var emailEl = BL.$('#email');
  var phoneEl = BL.$('#phone');
  var pwdEl = BL.$('#password');
  var pwd2El = BL.$('#password2');
  var agreeEl = BL.$('#agree');
  var btn = BL.$('#btn-register');
  var errBox = BL.$('#reg-err');
  var busy = false;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

  /* ------------------------------------------------------------ 校验规则 */
  function normPhone(v) {
    return String(v == null ? '' : v).replace(/[\s\-().]/g, '');
  }

  var rules = {
    name: function () {
      return nameEl.value.trim() ? '' : 'Nama lengkap wajib diisi.';
    },
    email: function () {
      var v = emailEl.value.trim();
      if (!v) return 'Email wajib diisi.';
      return EMAIL_RE.test(v) ? '' : 'Format email tidak valid, contoh: nama@email.com.';
    },
    phone: function () {
      var v = normPhone(phoneEl.value);
      if (!v) return 'Nomor HP wajib diisi.';
      if (!/^(\+62|62|0)[0-9]{8,13}$/.test(v)) {
        return 'Nomor HP harus 9–15 digit dan diawali 08xx atau +62.';
      }
      return '';
    },
    password: function () {
      var v = pwdEl.value;
      if (!v) return 'Kata sandi wajib diisi.';
      return v.length >= 6 ? '' : 'Kata sandi minimal 6 karakter.';
    },
    password2: function () {
      if (!pwd2El.value) return 'Ulangi kata sandi kamu dulu.';
      return pwd2El.value === pwdEl.value ? '' : 'Konfirmasi kata sandi tidak sama.';
    },
    agree: function () {
      return agreeEl.checked ? '' : 'Kamu harus menyetujui Syarat & Ketentuan Blibli.';
    },
  };

  var inputs = {
    name: nameEl, email: emailEl, phone: phoneEl,
    password: pwdEl, password2: pwd2El, agree: agreeEl,
  };

  function errEl(field) { return BL.$('#err-' + field); }

  function showFieldError(field, msg) {
    var el = errEl(field);
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
    if (inputs[field] && inputs[field].classList) inputs[field].classList.toggle('is-bad', !!msg);
  }

  function validateField(field, silent) {
    var msg = rules[field]();
    if (!silent) showFieldError(field, msg);
    return !msg;
  }

  function validateAll() {
    var firstBad = null;
    Object.keys(rules).forEach(function (f) {
      var msg = rules[f]();
      showFieldError(f, msg);
      if (msg && !firstBad) firstBad = f;
    });
    if (firstBad && inputs[firstBad] && inputs[firstBad].focus) inputs[firstBad].focus();
    return !firstBad;
  }

  /* 失焦校验；已出错的字段边输入边复核 */
  Object.keys(inputs).forEach(function (f) {
    var el = inputs[f];
    if (!el) return;
    if (f === 'agree') {
      el.addEventListener('change', function () { validateField('agree'); });
      return;
    }
    el.addEventListener('blur', function () { validateField(f); });
    el.addEventListener('input', function () {
      var e = errEl(f);
      if (e && !e.hidden) validateField(f);
    });
  });

  /* ------------------------------------------------------------ 密码显隐 */
  var toggle = BL.$('#pwd-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var show = pwdEl.type === 'password';
      pwdEl.type = show ? 'text' : 'password';
      toggle.textContent = show ? 'Sembunyikan' : 'Lihat';
      toggle.setAttribute('aria-pressed', show ? 'true' : 'false');
      toggle.setAttribute('aria-label', show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi');
      pwdEl.focus();
    });
  }

  /* ------------------------------------------------------------ 提示条 */
  function alertError(msg) {
    errBox.hidden = false;
    errBox.innerHTML = '<div class="alert err">' + BL.fmt.esc(msg) + '</div>';
  }
  function clearAlert() {
    errBox.hidden = true;
    errBox.innerHTML = '';
  }
  function setBusy(on) {
    busy = !!on;
    if (on) btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
  }

  /* -------------------------------------------------------------- 提交 */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    clearAlert();

    if (!validateAll()) {
      alertError('Ada data yang belum lengkap. Periksa kolom yang ditandai merah.');
      return;
    }

    var payload = {
      name: nameEl.value.trim().replace(/\s+/g, ' '),
      email: emailEl.value.trim().toLowerCase(),
      phone: normPhone(phoneEl.value),
      password: pwdEl.value,
      password2: pwd2El.value,
      agree: true,
    };

    setBusy(true);

    BL.auth.register(payload).then(function (res) {
      if (res && res.ok) {
        /* 服务端已写 bl_user cookie */
        BL.toast('Pendaftaran berhasil');
        setTimeout(function () { location.href = '/account'; }, 800);
        return;
      }
      setBusy(false);
      var msg = (res && (res.error || res.message)) || 'Pendaftaran gagal. Coba lagi sebentar lagi.';
      alertError(msg);
      if (res && res.field) showFieldError(res.field, msg);
    }).catch(function () {
      setBusy(false);
      alertError('Gagal terhubung ke server. Periksa koneksi lalu coba lagi.');
    });
  });
})();

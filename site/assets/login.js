/* ==========================================================================
   Login page · POST /api/customer/login
   口径：老用户（邮箱已存在）不校验密码，直接登录成功；新邮箱首次登录自动建号。
   ========================================================================== */
(function () {
  'use strict';

  BL.mount();

  var form = BL.$('#login-form');
  var emailEl = BL.$('#email');
  var pwdEl = BL.$('#password');
  var btn = BL.$('#btn-login');
  var noteEl = BL.$('#login-note');
  var errEl = BL.$('#login-err');
  var errEmail = BL.$('#err-email');
  var errPwd = BL.$('#err-password');
  var busy = false;

  /* 跳转目标：只接受站内相对路径，其余回落 /account */
  var next = BL.qs('next', '');
  if (!next || next.charAt(0) !== '/' || next.charAt(1) === '/' || next.charAt(1) === '\\') next = '/account';

  /* ---------------------------------------------- 已登录：欢迎条 + 预填邮箱 */
  var me = BL.auth.me();
  if (me) {
    var nm = String(me.name || me.email || 'Member').split(' ')[0];
    noteEl.innerHTML = '<div class="alert info">Selamat datang kembali, ' + BL.fmt.esc(nm) +
      '! Kamu masih masuk di perangkat ini.</div>';
    noteEl.hidden = false;
    if (me.email) emailEl.value = me.email;
    if (me.name) emailEl.setAttribute('placeholder', me.email || 'nama@email.com');
  }

  /* ------------------------------------------------- 显示 / 隐藏密码 */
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

  /* ------------------------------------------------------------------ 工具 */
  function clearFieldErrors() {
    [errEmail, errPwd].forEach(function (el) {
      if (!el) return;
      el.textContent = '';
      el.hidden = true;
    });
  }
  function fieldError(el, msg) {
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
  }
  function alertError(msg) {
    errEl.hidden = false;
    errEl.innerHTML = '<div class="alert err">' + BL.fmt.esc(msg) + '</div>';
  }
  function clearAlert() {
    errEl.hidden = true;
    errEl.innerHTML = '';
  }
  function setBusy(on) {
    busy = !!on;
    if (on) btn.setAttribute('aria-busy', 'true');
    else btn.removeAttribute('aria-busy');
  }

  /* 输入时清掉该字段的错误 */
  emailEl.addEventListener('input', function () {
    if (errEmail && !errEmail.hidden) { errEmail.hidden = true; errEmail.textContent = ''; }
    clearAlert();
  });
  pwdEl.addEventListener('input', function () {
    if (errPwd && !errPwd.hidden) { errPwd.hidden = true; errPwd.textContent = ''; }
    clearAlert();
  });

  /* --------------------------------------------------------------- 提交 */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;

    clearFieldErrors();
    clearAlert();

    var email = emailEl.value.trim();
    var pwd = pwdEl.value;
    var invalid = false;

    if (!email) { fieldError(errEmail, 'Email atau nomor HP wajib diisi.'); invalid = true; }
    if (!pwd) { fieldError(errPwd, 'Kata sandi wajib diisi.'); invalid = true; }
    if (invalid) {
      (email ? pwdEl : emailEl).focus();
      return;
    }

    setBusy(true);

    BL.auth.login(email, pwd).then(function (res) {
      if (res && res.ok) {
        BL.toast('Berhasil masuk');
        /* 服务端已写 bl_user cookie，稍等 1 秒再跳转 */
        setTimeout(function () { location.href = next; }, 1000);
        return;
      }
      done();
      alertError((res && (res.error || res.message)) || 'Email atau kata sandi tidak cocok. Coba lagi.');
    }).catch(function () {
      done();
      alertError('Gagal terhubung ke server. Periksa koneksi lalu coba lagi.');
    });

    function done() { setBusy(false); }
  });
})();

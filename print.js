/* 포즈팝 — Walgreens 1시간 인화
 *
 * 4×6 사진을 가까운 Walgreens 매장으로 보내 1시간 안팎에 인화하고, 찾을 때 매장에서 결제한다.
 * Walgreens API 키는 앱에 없고, 중계 서버(worker.js의 /print/*)가 대신 부른다.
 * 순서: 수량 → 매장 고르기 → 이름·연락처 + 약관 동의 → 사진 올리기·주문 → 완료
 * 앱 본체(app.js)와는 아래 app 객체로만 주고받는다: { t, toast, base, getFile() }
 */
window.PosePopPrint = (app) => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const { t, toast } = app;
  const S = { product: null, qty: 1, stores: [], store: null, busy: false, file: null };
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('posepop.printInfo') || '{}'); } catch { return {}; } },
    set(v) { try { localStorage.setItem('posepop.printInfo', JSON.stringify(v)); } catch { /* 저장 안 돼도 괜찮음 */ } },
  };
  const NO_PROMISE = '01-01-3000 00:00 AM';

  async function call(what, body, raw) {
    const r = await fetch(app.base() + '/print/' + what, {
      method: 'POST',
      headers: raw ? { 'content-type': 'image/jpeg' } : { 'content-type': 'application/json' },
      body: raw ? body : JSON.stringify(body || {}),
    });
    const d = await r.json().catch(() => ({ err: 'bad-response' }));
    if (!r.ok || d.err) throw Object.assign(new Error(d.err || 'fail'), { detail: d.errDesc || '' });
    return d;
  }
  const money = (n) => '$' + (Math.round(n * 100) / 100).toFixed(2);
  function step(name) { document.querySelectorAll('#printDlg [data-step]').forEach((el) => { el.hidden = el.dataset.step !== name; }); }
  function busy(on, msg) { S.busy = on; $('#printBusy').hidden = !on; $('#printBusyMsg').textContent = msg || ''; }
  function fail(e) {
    busy(false);
    console.warn('print', e);
    toast(e && e.message === 'not-configured' ? t('wgNotReady') : t('wgFail'));
  }

  // ---------- 1. 수량 ----------
  async function open() {
    const f = app.getFile();
    if (!f) { toast(t('combineNeed')); return; }
    S.file = f; S.qty = 1; S.store = null;
    $('#printThumb').src = URL.createObjectURL(f);
    step('qty'); renderQty();
    $('#printDlg').showModal();
    if (!S.product) {
      busy(true, t('wgLoading'));
      try { S.product = await call('product'); busy(false); renderQty(); } catch (e) { fail(e); $('#printDlg').close(); }
    }
  }
  function renderQty() {
    $('#printQty').textContent = S.qty;
    const p = S.product && parseFloat(S.product.price);
    $('#printPrice').textContent = p ? t('wgPrice', money(p), money(p * S.qty)) : '';
  }
  $('#printMinus').onclick = () => { S.qty = Math.max(1, S.qty - 1); renderQty(); };
  $('#printPlus').onclick = () => { S.qty = Math.min(20, S.qty + 1); renderQty(); };

  // ---------- 2. 매장 ----------
  $('#printFind').onclick = () => {
    if (!navigator.geolocation) { toast(t('wgNoLocation')); return; }
    busy(true, t('wgFinding'));
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const d = await call('stores', { lat: pos.coords.latitude, lng: pos.coords.longitude, productId: S.product.productId, qty: S.qty });
        S.stores = d.stores || []; busy(false);
        if (!S.stores.length) { toast(t('wgNoStores')); return; }
        renderStores(); step('stores');
      } catch (e) { fail(e); }
    }, () => { busy(false); toast(t('wgNoLocation')); }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 300000 });
  };
  // Walgreens 시간 "12-01-2026 06:45 PM" → "오늘 오후 6:45" / "12/2 오후 6:45"
  function niceTime(str) {
    const m = String(str).match(/^(\d{2})-(\d{2})-(\d{4}) (\d{1,2}):(\d{2}) ?(AM|PM)$/i);
    if (!m) return str;
    let h = +m[4] % 12; if (/pm/i.test(m[6])) h += 12;
    const d = new Date(+m[3], +m[1] - 1, +m[2], h, +m[5]), now = new Date();
    const same = (a, b) => a.toDateString() === b.toDateString();
    const tom = new Date(now); tom.setDate(now.getDate() + 1);
    const day = same(d, now) ? t('wgToday') : same(d, tom) ? t('wgTomorrow') : `${d.getMonth() + 1}/${d.getDate()}`;
    return `${day} ${d.toLocaleTimeString(document.documentElement.lang === 'ko' ? 'ko-KR' : 'en-US', { hour: 'numeric', minute: '2-digit' })}`;
  }
  function pickupText(s) {
    if (!s.promiseTime || s.promiseTime === NO_PROMISE) return t('wgWithin48');
    return t('wgReadyAt', niceTime(s.promiseTime));
  }
  function renderStores() {
    const box = $('#printStores'); box.innerHTML = '';
    S.stores.forEach((s) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wg-store';
      const dist = s.distance ? `${parseFloat(s.distance).toFixed(1)} ${s.distanceUnit || 'mi'}` : '';
      b.innerHTML = '<b></b><span class="addr"></span><span class="when"></span><span class="dist"></span>';
      b.querySelector('b').textContent = s.type === 'DR' ? 'Duane Reade' : 'Walgreens';
      b.querySelector('.addr').textContent = [s.street, s.city, s.state].filter(Boolean).join(', ');
      b.querySelector('.when').textContent = pickupText(s);
      b.querySelector('.dist').textContent = dist;
      b.onclick = () => { S.store = s; showInfo(); };
      box.append(b);
    });
  }
  $('#printBack1').onclick = () => step('qty');

  // ---------- 3. 이름·연락처 + 약관 동의 (주문할 때마다 체크해야 함) ----------
  function showInfo() {
    const v = store.get();
    $('#wgFirst').value = v.firstName || ''; $('#wgLast').value = v.lastName || '';
    $('#wgPhone').value = v.phone || ''; $('#wgEmail').value = v.email || '';
    $('#wgAgree').checked = false;
    const s = S.store;
    $('#printPicked').textContent = `${[s.street, s.city].filter(Boolean).join(', ')} · ${pickupText(s)}`;
    step('info'); checkInfo();
  }
  function info() {
    return {
      firstName: $('#wgFirst').value.trim(), lastName: $('#wgLast').value.trim(),
      phone: $('#wgPhone').value.replace(/\D/g, '').slice(-10), email: $('#wgEmail').value.trim(),
    };
  }
  function checkInfo() {
    const v = info();
    const ok = v.firstName && v.lastName && v.phone.length === 10 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) && $('#wgAgree').checked;
    $('#printOrder').disabled = !ok || S.busy;
    return ok;
  }
  ['#wgFirst', '#wgLast', '#wgPhone', '#wgEmail', '#wgAgree'].forEach((id) => { $(id).oninput = checkInfo; $(id).onchange = checkInfo; });
  $('#printBack2').onclick = () => step('stores');

  // ---------- 4. 올리기·주문 ----------
  $('#printOrder').onclick = async () => {
    if (!checkInfo() || S.busy) return;
    const v = info(); store.set(v);
    try {
      busy(true, t('wgUploading'));
      const up = await call('upload', S.file, true);
      busy(true, t('wgOrdering'));
      const d = await call('order', { ...v, storeNum: S.store.storeNum, promiseTime: S.store.promiseTime, productId: S.product.productId, qty: S.qty, url: up.url });
      busy(false);
      const s = S.store;
      $('#printDoneOrder').textContent = d.orderId;
      $('#printDoneStore').textContent = [s.street, s.city, s.state].filter(Boolean).join(', ');
      $('#printDoneWhen').textContent = pickupText(s);
      $('#printDonePhone').textContent = s.phone || '';
      step('done');
    } catch (e) { fail(e); }
  };
  $('#printClose').onclick = () => $('#printDlg').close();
  $('#printDlg').addEventListener('close', () => { busy(false); });

  return { open };
};

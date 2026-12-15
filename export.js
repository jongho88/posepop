/* 포즈팝 사진 내보내기 — 결과 캔버스를 "이름 붙은 JPEG 사진"으로 만들고, 공유창이나 내려받기로 저장한다.
 * 네컷 · 4×6 합치기 · 캐릭터가 모두 이 모듈 하나로 저장한다.
 *
 *   const out = PosePopExport({ t, toast, version });
 *   const photo = await out.make(canvas, { date, title, suffix })   // → { file, url, saved, release() }
 *   const ok = await out.save(photo)                                // 공유창(되면) 또는 내려받기. 저장되면 true, 취소하면 false
 *
 * 사진에는 EXIF·XMP 정보(만든 곳 PosePop, 찍은 날짜, 제목)가 들어가서
 * Mac 사진 앱 스마트 앨범에서 "카메라 모델 = PosePop"으로 모을 수 있다.
 */
window.PosePopExport = function (opts) {
  'use strict';
  const { t, toast } = opts, VERSION = opts.version || '';

  // ---------- 사진 정보 (EXIF + XMP) ----------
  // 캔버스로 만든 JPG에는 사진 정보가 비어 있어서, 저장 전에 직접 넣는다.
  // 카메라 제조사·모델 = PosePop, 찍은 날짜·시간대, 설명, 키워드 PosePop
  // → Mac 사진 앱 스마트 앨범(카메라 모델이 PosePop / 키워드 PosePop)으로 자동 모으기
  async function addPhotoInfo(blob, date, title) {
    try {
      const buf = new Uint8Array(await blob.arrayBuffer());
      if (buf[0] !== 0xFF || buf[1] !== 0xD8) return blob;
      const p2 = (n) => String(n).padStart(2, '0');
      const dt = `${date.getFullYear()}:${p2(date.getMonth() + 1)}:${p2(date.getDate())} ${p2(date.getHours())}:${p2(date.getMinutes())}:${p2(date.getSeconds())}`;
      const tz = -date.getTimezoneOffset(), off = `${tz < 0 ? '-' : '+'}${p2(Math.floor(Math.abs(tz) / 60))}:${p2(Math.abs(tz) % 60)}`;
      const ascii = (str) => [...str].map((c) => (c.charCodeAt(0) < 128 ? c.charCodeAt(0) : 63)).concat(0);
      // TIFF (little endian): IFD0 → Exif IFD
      const ifd0 = [[0x010E, ascii('PosePop four-cut photo')], [0x010F, ascii('PosePop')], [0x0110, ascii('PosePop')], [0x0131, ascii('PosePop ' + VERSION)], [0x0132, ascii(dt)], [0x8769, null]];
      const exif = [[0x9003, ascii(dt)], [0x9004, ascii(dt)], [0x9010, ascii(off)], [0x9011, ascii(off)]];
      const ifdSize = (list) => 2 + list.length * 12 + 4;
      const dataSize = (list) => list.reduce((n, [, v]) => n + (v && v.length > 4 ? v.length + (v.length & 1) : 0), 0);
      const ifd0At = 8, ifd0Data = ifd0At + ifdSize(ifd0), exifAt = ifd0Data + dataSize(ifd0), exifData = exifAt + ifdSize(exif);
      const tiff = new Uint8Array(exifData + dataSize(exif)), dv = new DataView(tiff.buffer);
      tiff.set([0x49, 0x49, 0x2A, 0x00]); dv.setUint32(4, ifd0At, true);
      const writeIfd = (at, list, dataAt) => {
        dv.setUint16(at, list.length, true); let e = at + 2, d = dataAt;
        for (const [tag, v] of list) {
          dv.setUint16(e, tag, true);
          if (!v) { dv.setUint16(e + 2, 4, true); dv.setUint32(e + 4, 1, true); dv.setUint32(e + 8, exifAt, true); }   // Exif IFD 위치
          else {
            dv.setUint16(e + 2, 2, true); dv.setUint32(e + 4, v.length, true);
            if (v.length <= 4) tiff.set(v, e + 8); else { dv.setUint32(e + 8, d, true); tiff.set(v, d); d += v.length + (v.length & 1); }
          }
          e += 12;
        }
        dv.setUint32(e, 0, true);
      };
      writeIfd(ifd0At, ifd0, ifd0Data); writeIfd(exifAt, exif, exifData);
      const seg = (marker, header, body) => {
        const len = 2 + header.length + body.length, out = new Uint8Array(2 + len);
        out.set([0xFF, marker, len >> 8, len & 255]); out.set(header, 4); out.set(body, 4 + header.length); return out;
      };
      const enc = new TextEncoder(), esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
      const desc = esc('PosePop' + (title ? ' · ' + title : ''));
      const xmp = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmp:CreatorTool="PosePop ${VERSION}"><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${desc}</rdf:li></rdf:Alt></dc:title><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${desc}</rdf:li></rdf:Alt></dc:description><dc:subject><rdf:Bag><rdf:li>PosePop</rdf:li><rdf:li>포즈팝</rdf:li></rdf:Bag></dc:subject></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
      const app1 = seg(0xE1, enc.encode('Exif\0\0'), tiff);
      const xmpSeg = seg(0xE1, enc.encode('http://ns.adobe.com/xap/1.0/\0'), enc.encode(xmp));
      // 아이폰 사진 앱은 Exif가 SOI 바로 뒤에 있어야 잘 읽는다 → 브라우저가 붙인 APP0(JFIF)는 빼고 맨 앞에 넣는다
      let at = 2;
      if (buf[2] === 0xFF && buf[3] === 0xE0) at = 4 + ((buf[4] << 8) | buf[5]);
      return new Blob([buf.slice(0, 2), app1, xmpSeg, buf.slice(at)], { type: 'image/jpeg' });
    } catch (e) { console.warn('photo info', e); return blob; }
  }


  // 파일 이름: posepop-20261215-1105[-붙임말].jpg
  function fileName(d, suffix) {
    const p2 = (n) => String(n).padStart(2, '0');
    return `posepop-${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${suffix ? '-' + suffix : ''}.jpg`;
  }

  // 캔버스 → 사진 (JPEG + 사진 정보 + 이름 + 화면에 보여 줄 주소)
  async function make(canvas, { date = new Date(), title = '', suffix = '' } = {}) {
    const raw = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
    const blob = await addPhotoInfo(raw, date, title);
    const file = new File([blob], fileName(date, suffix), { type: 'image/jpeg' });
    const url = URL.createObjectURL(blob);
    return { file, url, saved: false, release() { URL.revokeObjectURL(url); } };
  }

  // 저장: 공유창이 되면 공유창(사진 앱에 저장 · 카톡 보내기), 안 되면 내려받기
  async function save(photo) {
    if (!photo) return false;
    const data = { files: [photo.file] };
    if (navigator.canShare && navigator.canShare(data)) {
      try { await navigator.share(data); photo.saved = true; return true; }
      catch (e) { if (e.name === 'AbortError') return false; console.warn(e); }
    }
    const a = document.createElement('a'); a.href = photo.url; a.download = photo.file.name;
    document.body.append(a); a.click(); a.remove();
    toast(t('downloaded'));
    photo.saved = true;
    return true;
  }

  return { make, save };
};

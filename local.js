'use strict';
(() => {
  const D = globalThis.DichNhanh;
  const unsupported = 'Trang hoặc trình duyệt này chưa hỗ trợ dịch trên máy. Bạn có thể bật Google Dịch bên dưới.';
  let detector = null;
  const models = new Map();

  function guess(text, hint) {
    if (/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)) return 'ja';
    if (/\p{Script=Hangul}/u.test(text)) return 'ko';
    if (/\p{Script=Han}/u.test(text)) return ['ja','zh-Hant'].includes(hint) ? hint : 'zh';
    if (/\p{Script=Thai}/u.test(text)) return 'th';
    if (/[ăơưđạ-ỹ]/iu.test(text.normalize('NFC')) || /(?:^|\s)(tôi|xin chào|không|học|và|của|đây|bạn|đang|này|tiếng)(?=$|[\s,.!?])/iu.test(text)) return 'vi';
    if (/[іїєґ]/iu.test(text)) return 'uk';
    if (/\p{Script=Cyrillic}/u.test(text)) return ['bg','uk'].includes(hint) ? hint : 'ru';
    if (/\p{Script=Arabic}/u.test(text)) return 'ar';
    if (/\p{Script=Devanagari}/u.test(text)) return hint === 'mr' ? 'mr' : 'hi';
    if (/\p{Script=Greek}/u.test(text)) return 'el';
    if (/\p{Script=Hebrew}/u.test(text)) return 'he';
    if (/^[a-z'’ -]+$/i.test(text) && (hint === 'vi' || !hint)) return 'en';
    return D.isLang(hint) ? hint : 'en';
  }
  async function detect(text, hint, signal) {
    if ('LanguageDetector' in globalThis) {
      try {
        if (!detector && await LanguageDetector.availability() !== 'unavailable') {
          signal.throwIfAborted();
          detector = await LanguageDetector.create();
        }
        if (detector) {
          signal.throwIfAborted();
          const [first] = await detector.detect(text, {signal});
          const lang = D.normalize(first?.detectedLanguage);
          if (lang && lang !== 'und' && first.confidence >= (text.length < 8 ? 0.83 : 0.5)) return lang;
        }
      } catch { signal.throwIfAborted(); }
    }
    if (text.length > 15) {
      try {
        const result = await chrome.i18n.detectLanguage(text);
        if (result.isReliable && result.languages?.[0]) return D.normalize(result.languages[0].language);
      } catch { signal.throwIfAborted(); }
    }
    return guess(text, hint);
  }

  async function getModel(source, target, signal, status) {
    const key = source + ':' + target;
    if (models.has(key)) return models.get(key);
    const pair = {sourceLanguage:source, targetLanguage:target};
    const available = await Translator.availability(pair);
    signal.throwIfAborted();
    if (available === 'unavailable') throw Error('pair');
    if (available !== 'available') status('Đang chuẩn bị gói ngôn ngữ…');
    const model = await Translator.create({
      ...pair,
      monitor(m) {
        m.addEventListener('downloadprogress', e => {
          if (!signal.aborted && e.loaded < 1) status('Đang tải gói ngôn ngữ · ' + Math.round(e.loaded * 100) + '%');
        });
      }
    });
    if (signal.aborted) { model.destroy(); signal.throwIfAborted(); }
    if (models.size >= 3) {
      const oldest = models.keys().next().value;
      models.get(oldest).destroy();
      models.delete(oldest);
    }
    models.set(key, model);
    return model;
  }
  D.detect = detect;
  D.local = async ({text, source, target, hint}, signal, status) => {
    if (typeof globalThis.Translator?.create !== 'function') return {error:unsupported};
    let detected = source;
    try {
      if (source === 'auto') detected = await detect(text, hint, signal);
      signal.throwIfAborted();
      if (detected === target) return {value:text, detected};
      const model = await getModel(detected, target, signal, status);
      signal.throwIfAborted();
      status('Đang dịch…');
      const value = (await model.translate(text, {signal})).trim();
      if (!value) throw Error('empty');
      return {value, detected};
    } catch (e) {
      signal.throwIfAborted();
      const name = e.name;
      if (name==='InvalidStateError') models.delete(detected + ':' + target);
      const error = e.message === 'pair' || name === 'NotSupportedError' ?
        'Máy chưa hỗ trợ cặp ngôn ngữ này. Hãy chọn lại ngôn ngữ hoặc đổi cách dịch.' :
        name === 'NotAllowedError' || name === 'SecurityError' ?
        'Hãy bấm Thử lại để trình duyệt có thể tải gói ngôn ngữ. Nếu trang chặn tính năng này, hãy đổi cách dịch.' :
        name === 'QuotaExceededError' ? 'Đoạn văn quá dài cho bộ dịch trên máy. Hãy chọn đoạn ngắn hơn.' :
        'Chưa dịch được trên máy. Kiểm tra mạng để tải gói ngôn ngữ lần đầu, rồi bấm Thử lại.';
      return {error, detected};
    }
  };
})();

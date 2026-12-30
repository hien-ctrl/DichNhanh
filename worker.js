'use strict';
importScripts('shared.js');

(() => {
  const D = globalThis.DichNhanh;
  const languageCode = code => ({zh:'zh-CN','zh-Hant':'zh-TW',he:'iw'})[code] || code;
  const jobs = new Map();
  const messages = {
    limit:'Google đang giới hạn lượt dịch. Hãy thử lại sau hoặc dùng chế độ trên máy.',
    network:'Không kết nối được với Google Dịch. Hãy kiểm tra mạng hoặc dùng chế độ trên máy.',
    timeout:'Google Dịch phản hồi quá lâu. Hãy thử lại.',
    unavailable:'Google Dịch chưa trả về bản dịch. Hãy thử đoạn ngắn hơn hoặc đổi cách dịch.',
    cancelled:'Đã dừng dịch.'
  };

  // Split before URL encoding, preferably on a sentence boundary. Never split a surrogate pair.
  function chunks(text) {
    const result = [];
    let rest = text;
    while (rest.length) {
      let n = 0, space = 0, sentence = 0, size = 0;
      for (const char of rest) {
        size += encodeURIComponent(char).length;
        if (size > 5400) break;
        n += char.length;
        if (/\s/u.test(char)) {
          space = n;
          if (/[.!?。！？\n]/u.test(rest[n-2] || '') || char === '\n') sentence = n;
        } else if (/[。！？]/u.test(char)) sentence = n;
      }
      const end = n === rest.length ? n : sentence > n/3 ? sentence : space > n/2 ? space : n;
      result.push(rest.slice(0,end));
      rest = rest.slice(end);
    }
    return result;
  }

  async function request(text, source, target, signal) {
    const url = new URL('https://translate.googleapis.com/translate_a/single');
    url.search = new URLSearchParams({
      client:'gtx', sl:languageCode(source), tl:languageCode(target), dt:'t', q:text
    }).toString();
    const r = await fetch(url, {
      signal, credentials:'omit', cache:'no-store', redirect:'manual', referrerPolicy:'no-referrer'
    });
    if (r.type === 'opaqueredirect' || [302,403,429].includes(r.status)) throw Error('limit');
    if (!r.ok) throw Error('network');
    const data = await r.json().catch(() => null);
    const sentences = Array.isArray(data?.[0]) ? data[0] : [];
    const value = sentences.map(s => (typeof s?.[0] === 'string' ? s[0] : '')).join('').trim();
    if (!value) throw Error('unavailable');
    return {value, detected:D.normalize(data[2])};
  }

  async function translate(m, sender, signal) {
    if (typeof m.text !== 'string' || !m.text.trim() || m.text.length > D.limit ||
        !D.isLang(m.target) || !(m.source === 'auto' || D.isLang(m.source))) throw Error('unavailable');
    const cfg = await chrome.storage.local.get(D.defaults);
    const sites = [sender.url, sender.tab.url, sender.tab.pendingUrl].filter(Boolean).map(s => new URL(s).hostname);
    if (!cfg.enabled || cfg.engine !== 'google' || sites.some(site=>cfg.blocked.includes(site))) {
      throw Error('cancelled');
    }
    let lang = m.source, value = '';
    for (const part of chunks(m.text.trim())) {
      if (!part.trim()) { value += part; continue; }
      const answer = await request(part.trim(), lang, m.target, signal);
      if (lang === 'auto' && D.isLang(answer.detected)) lang = answer.detected;
      value += part.match(/^\s*/u)[0] + answer.value + part.match(/\s*$/u)[0];
    }
    return {value, detected:lang};
  }

  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (sender.id !== chrome.runtime.id || !sender.tab || !/^https?:\/\//.test(sender.url || '')) return;
    const key = sender.tab.id + '/' + (sender.documentId || sender.frameId);
    if (msg?.op === 'cancel') {
      if (jobs.get(key)?.id === msg.id) jobs.get(key).controller.abort();
      reply({ok:true});
      return;
    }
    if (msg?.op !== 'translate') return;
    jobs.get(key)?.controller.abort();
    const controller = new AbortController();
    const item = {controller, id:msg.id};
    jobs.set(key, item);
    const timer = setTimeout(() => controller.abort('timeout'), 18000);
    translate(msg, sender, controller.signal).then(reply, error => {
      const code = controller.signal.aborted
        ? controller.signal.reason === 'timeout' ? 'timeout' : 'cancelled'
        : error.message;
      reply({error:messages[code] || messages.network});
    }).finally(() => {
      clearTimeout(timer);
      if (jobs.get(key) === item) jobs.delete(key);
    });
    return true;
  });
})();

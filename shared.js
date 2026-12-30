'use strict';
globalThis.DichNhanh = (() => {
  // Use BCP 47 codes in the UI, with per-engine adapters at the boundary.
  const names = Object.freeze({
    vi: 'Tiếng Việt', en: 'Tiếng Anh', zh: 'Trung (giản thể)', 'zh-Hant': 'Trung (phồn thể)',
    ja: 'Tiếng Nhật', ko: 'Tiếng Hàn', fr: 'Tiếng Pháp', de: 'Tiếng Đức',
    es: 'Tây Ban Nha', ru: 'Tiếng Nga', th: 'Tiếng Thái', it: 'Tiếng Ý',
    pt: 'Bồ Đào Nha', id: 'Indonesia', ar: 'Ả Rập', pl: 'Ba Lan',
    bn: 'Bengal', bg: 'Bulgaria', hr: 'Croatia', da: 'Đan Mạch',
    nl: 'Hà Lan', he: 'Do Thái', hi: 'Hindi', hu: 'Hungary', el: 'Hy Lạp',
    kn: 'Kannada', lt: 'Litva', mr: 'Marathi', no: 'Na Uy', fi: 'Phần Lan',
    ro: 'Romania', cs: 'Tiếng Séc', sk: 'Slovakia', sl: 'Slovenia',
    ta: 'Tamil', te: 'Telugu', tr: 'Thổ Nhĩ Kỳ', sv: 'Thụy Điển', uk: 'Ukraina'
  });
  const defaults = Object.freeze({enabled:true, source:'auto', target:'vi', engine:'local', blocked:[], reverse:true, trigger:'auto', size:17, speed:0.95, delay:85});
  const limit = 4000;
  const isLang = code => typeof code === 'string' && Object.hasOwn(names, code);
  function normalize(code) {
    if (!code || typeof code !== 'string') return '';
    if (/^zh-(TW|Hant|HK|MO)/i.test(code)) return 'zh-Hant';
    const tag = code.toLowerCase().split(/[-_]/)[0];
    return ({iw:'he', in:'id', nb:'no', nn:'no'})[tag] || tag;
  }
  function fill(select, allowAuto) {
    if (allowAuto) select.add(new Option('Tự nhận diện','auto'));
    for (const [code, name] of Object.entries(names)) select.add(new Option(name,code));
  }
  // Keep the two explicit languages distinct when the user changes one of them.
  function changePair(prev, field, value) {
    let {source,target} = prev;
    if (field === 'source') {
      if (value === target) target = source === 'auto' ? (value === 'vi' ? 'en' : 'vi') : source;
      source = value;
    } else {
      if (value === source) source = target;
      target = value;
    }
    return {source,target};
  }
  return {names, defaults, limit, isLang, normalize, fill, changePair};
})();

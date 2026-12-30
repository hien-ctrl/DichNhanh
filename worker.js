'use strict';
importScripts('shared.js','google.js');

(() => {
  const D = globalThis.DichNhanh;
  const jobs = new Map();
  async function translate(m, sender, signal) {
    if (typeof m.text !== 'string' || !m.text.trim() || m.text.length > D.limit ||
        !D.isLang(m.target) || !(m.source === 'auto' || D.isLang(m.source))) throw Error('unavailable');
    const cfg = await chrome.storage.local.get(D.defaults);
    const sites = [sender.url, sender.tab.url, sender.tab.pendingUrl].filter(Boolean).map(s => new URL(s).hostname);
    if (!cfg.enabled || cfg.engine !== 'google' || sites.some(site=>cfg.blocked.includes(site))) {
      throw Error('cancelled');
    }
    return D.google(m,signal);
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
      reply({error:D.googleMessage(code)});
    }).finally(() => {
      clearTimeout(timer);
      if (jobs.get(key) === item) jobs.delete(key);
    });
    return true;
  });
})();

function badge(enabled) {
  chrome.action.setBadgeBackgroundColor({color:'#566481'});
  chrome.action.setBadgeText({text:enabled?'':'OFF'});
}
chrome.runtime.onInstalled.addListener(async()=>badge((await chrome.storage.local.get({enabled:true})).enabled));
chrome.storage.onChanged.addListener((changes,area)=>{
  if (area==='local' && changes.enabled) badge(changes.enabled.newValue!==false);
});
chrome.commands.onCommand.addListener(async(command,tab)=>{
  if(command==='open-pdf') return chrome.tabs.create({url:chrome.runtime.getURL('reader.html')});
  if(command==='toggle-web') {
    const {enabled}=await chrome.storage.local.get({enabled:true});
    return chrome.storage.local.set({enabled:!enabled});
  }
  if(command==='translate-selection' && tab?.id) {
    chrome.tabs.sendMessage(tab.id,{op:'selected'}).catch(()=>{});
  }
});

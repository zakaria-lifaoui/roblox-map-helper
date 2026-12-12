// RoBuilder AI — Gemini (اختياري) مع رجوع تلقائي لمحرك القوالب
window.RoboAI = (function () {
  var CFG_KEY = "robo_ai_v1";
  var PREFERRED = ["gemini-4-hydrogen", "gemini-4-neon", "gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
  var API = "https://generativelanguage.googleapis.com/v1beta";

  function cfg() {
    try { return JSON.parse(localStorage.getItem(CFG_KEY) || "{}"); } catch (e) { return {}; }
  }
  function saveCfg(c) {
    try { localStorage.setItem(CFG_KEY, JSON.stringify(c)); } catch (e) {}
  }
  function clearKey() { saveCfg({}); }

  // ---------- اختيار الموديل من الAPI (بلا hardcode) ----------
  function pickModel(models) {
    var usable = (models || []).filter(function (m) {
      var methods = m.supportedGenerationMethods || m.supportedActions || [];
      return methods.indexOf("generateContent") >= 0 && m.name && !/embedding|tts|image|live|transcribe|robotics/i.test(m.name);
    }).map(function (m) { return String(m.name).replace(/^models\//, ""); });
    for (var i = 0; i < PREFERRED.length; i++) {
      if (usable.indexOf(PREFERRED[i]) >= 0) return PREFERRED[i];
    }
    return usable[0] || null;
  }

  function classify(status, body) {
    var msg = "";
    try { msg = (JSON.parse(body).error && JSON.parse(body).error.message) || ""; } catch (e) { msg = String(body || "").slice(0, 200); }
    var low = msg.toLowerCase();
    if (status === 400 && low.indexOf("api key not valid") >= 0) return { kind: "badkey", detail: msg };
    if (status === 403) return { kind: "badkey", detail: msg || "403" };
    if (status === 429) return { kind: "quota", detail: msg };
    if (status === 404) return { kind: "model", detail: msg };
    if (status >= 500) return { kind: "server", detail: msg };
    if (status === 400) return { kind: "badrequest", detail: msg };
    return { kind: "other", detail: msg || ("HTTP " + status) };
  }

  // ---------- تحقق من المفتاح ----------
  function verify(key) {
    if (!key) return Promise.resolve({ ok: false, error: { kind: "nokey", detail: "ما كاينش مفتاح" } });
    return fetch(API + "/models?key=" + encodeURIComponent(key), { method: "GET", mode: "cors" })
      .then(function (r) { return r.text().then(function (t) { return { r: r, t: t }; }); })
      .then(function (x) {
        if (!x.r.ok) return { ok: false, error: classify(x.r.status, x.t) };
        var data;
        try { data = JSON.parse(x.t); } catch (e) { return { ok: false, error: { kind: "other", detail: "جواب ماشي JSON" } }; }
        var model = pickModel(data.models);
        if (!model) return { ok: false, error: { kind: "model", detail: "ما لقيتش موديل كيدعم generateContent" } };
        return { ok: true, model: model, models: (data.models || []).map(function (m) { return String(m.name).replace(/^models\//, ""); }) };
      })
      .catch(function (e) { return { ok: false, error: { kind: "network", detail: e.name + ": " + e.message } }; });
  }

  // ---------- توليد ----------
  function prompt(idea, bp) {
    return [
      "You are a Roblox game designer. The user's idea (may be Arabic): " + idea,
      "Genre(s): " + bp.design.genres.join(", ") + ". Visual style: " + bp.style.name + ". Map size: " + bp.map.sizeLabel + ".",
      "Reply ONLY with JSON, no markdown, matching this shape:",
      '{"titles":["...","...","..."],"loop":["step1","step2","step3","step4"],"mechanics":[{"n":"name","h":"how it works"}],"progression":"...","winLose":"...","ideas":["extra feature idea 1","extra feature idea 2"]}',
      "Write in Moroccan Arabic (Darija) for text fields, keep mechanic names short. 4-6 mechanics, 4-6 loop steps, 2-3 ideas."
    ].join("\n");
  }

  function parseJson(text) {
    var t = String(text || "").trim();
    t = t.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
    var s = t.indexOf("{"), e = t.lastIndexOf("}");
    if (s >= 0 && e > s) t = t.slice(s, e + 1);
    return JSON.parse(t);
  }

  function call(idea, bp) {
    var c = cfg();
    if (!c.key) return Promise.resolve({ ok: false, error: { kind: "nokey", detail: "ما كاينش مفتاح محفوظ" } });
    var model = c.model;
    var url = API + "/models/" + encodeURIComponent(model) + ":generateContent?key=" + encodeURIComponent(c.key);
    var body = {
      contents: [{ parts: [{ text: prompt(idea, bp) }] }],
      generationConfig: { temperature: 0.85, responseMimeType: "application/json", maxOutputTokens: 2048 }
    };
    return fetch(url, { method: "POST", mode: "cors", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.text().then(function (t) { return { r: r, t: t }; }); })
      .then(function (x) {
        if (!x.r.ok) return { ok: false, error: classify(x.r.status, x.t) };
        var data;
        try { data = JSON.parse(x.t); } catch (e) { return { ok: false, error: { kind: "other", detail: "جواب ماشي JSON" } }; }
        if (data.promptFeedback && data.promptFeedback.blockReason) {
          return { ok: false, error: { kind: "blocked", detail: data.promptFeedback.blockReason } };
        }
        var cand = (data.candidates || [])[0];
        var text = cand && cand.content && cand.content.parts && cand.content.parts.map(function (p) { return p.text || ""; }).join("");
        if (!text) return { ok: false, error: { kind: "empty", detail: "جواب خاوي" } };
        try {
          return { ok: true, data: parseJson(text), model: model };
        } catch (e) {
          return { ok: false, error: { kind: "parse", detail: "ما قدرتش نقرا الJSON" } };
        }
      })
      .catch(function (e) { return { ok: false, error: { kind: "network", detail: e.name + ": " + e.message } }; });
  }

  // دمج جواب AI فالblueprint
  function merge(bp, d) {
    if (!d) return false;
    if (Array.isArray(d.titles) && d.titles.length) bp.design.titles = d.titles.slice(0, 3);
    if (Array.isArray(d.loop) && d.loop.length) bp.design.loop = d.loop.slice(0, 8);
    if (Array.isArray(d.mechanics) && d.mechanics.length) {
      bp.design.mechanics = d.mechanics.slice(0, 8).map(function (m) {
        return { n: String(m.n || m.name || "ميكانيك"), h: String(m.h || m.how || "") };
      });
    }
    if (d.progression) bp.design.progression = String(d.progression);
    if (d.winLose) bp.design.winLose = String(d.winLose);
    if (Array.isArray(d.ideas)) bp.design.ideas = d.ideas.slice(0, 4).map(String);
    return true;
  }

  function enrich(bp, idea) {
    return call(idea, bp).then(function (res) {
      if (res.ok && merge(bp, res.data)) return { used: true, model: res.model };
      return { used: false, error: res.error || { kind: "other", detail: "" } };
    });
  }

  // رسائل واضحة للفشل
  var MSG = {
    nokey: "بلا AI: ما كاينش مفتاح محفوظ. التطبيق خدم بمحرك القوالب.",
    badkey: "بلا AI: المفتاح ماشي صالح ولا ممنوع (400/403). عاود حطو من الإعدادات.",
    quota: "بلا AI: الحصة ديال المفتاح كملات ولا كاين بزاف ديال الطلبات (429). تسنى شوية.",
    model: "بلا AI: الموديل ما كاينش ولا ما بقاش كيدعم generateContent. بدلو من الإعدادات.",
    network: "بلا AI: الشبكة ما وصلاتش لـGoogle (CORS ولا الإنترنت).",
    server: "بلا AI: سيرفر Google رجع خطأ 5xx. عاود من بعد شوية.",
    blocked: "بلا AI: Google رفض الطلب (safety). بدل صياغة الفكرة.",
    empty: "بلا AI: Google رجع جواب خاوي.",
    parse: "بلا AI: جواب AI ما كانش JSON صالح.",
    badrequest: "بلا AI: الطلب مرفوض من Google (400).",
    other: "بلا AI: وقع خطأ غير متوقع."
  };
  function message(err) {
    var m = MSG[(err && err.kind) || "other"] || MSG.other;
    if (err && err.detail) m += " [" + String(err.detail).slice(0, 120) + "]";
    return m;
  }

  return { cfg: cfg, saveCfg: saveCfg, clearKey: clearKey, verify: verify, enrich: enrich, message: message, pickModel: pickModel };
})();

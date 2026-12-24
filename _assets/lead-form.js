(function(){
  "use strict";
  var UTM_KEYS = ["utm_source","utm_medium","utm_campaign","utm_content","utm_term"];
  var UTM_STORE = "tynin_utm_v1";

  function collectUtm(){
    var found = {};
    try{
      var params = new URLSearchParams(location.search);
      UTM_KEYS.forEach(function(k){
        var v = params.get(k);
        if(v && v.trim()) found[k] = v.trim().slice(0,120);
      });
      if(Object.keys(found).length){
        sessionStorage.setItem(UTM_STORE, JSON.stringify(found));
        return found;
      }
      var saved = sessionStorage.getItem(UTM_STORE);
      if(saved) return JSON.parse(saved);
    }catch(e){}
    return found;
  }

  var activeUtm = collectUtm();

  function makeId(){
    if(window.crypto && typeof window.crypto.randomUUID === "function"){
      return window.crypto.randomUUID();
    }
    return "req-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,10);
  }

  function copyText(text, btn, isEn){
    var orig = btn.dataset.origLabel || btn.textContent;
    btn.dataset.origLabel = orig;
    var doneLabel = isEn ? "Copied" : "Скопировано";
    function finish(){
      btn.textContent = doneLabel;
      setTimeout(function(){ btn.textContent = orig; }, 1800);
    }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(text).then(finish, function(){ fallbackCopy(text); finish(); });
    }else{
      fallbackCopy(text);
      finish();
    }
  }

  function fallbackCopy(text){
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly","");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try{ document.execCommand("copy"); }catch(e){}
    document.body.removeChild(ta);
  }

  document.addEventListener("click", function(e){
    var btn = e.target && e.target.closest ? e.target.closest("[data-copy-email]") : null;
    if(!btn) return;
    e.preventDefault();
    var isEn = document.documentElement.lang === "en";
    copyText(btn.getAttribute("data-copy-email") || "vladtyunin123@gmail.com", btn, isEn);
  });

  var firedIds = new Set();

  // Email copy of each accepted lead, sent straight from the visitor's browser via Web3Forms
  // (the free Web3Forms plan rejects server-side calls). The access key is a public form ID.
  // Fire-and-forget: any Web3Forms problem must never affect the form confirmation.
  var WEB3FORMS_ACCESS_KEY = "9b31ebcd-1ccc-47d8-a6e0-d4928e2182f7";
  var emailedLeads = new Set();

  function sendEmailCopy(leadId, payload){
    try{
      if(!WEB3FORMS_ACCESS_KEY || emailedLeads.has(leadId)) return;
      emailedLeads.add(leadId);
      var isEnLead = payload.lang === "en";
      var utm = Object.keys(payload.source || {}).map(function(k){ return k + "=" + payload.source[k]; }).join(", ");
      var mail = {
        access_key: WEB3FORMS_ACCESS_KEY,
        subject: (isEnLead ? "New request " : "Новая заявка ") + leadId + " (" + String(payload.lang || "ru").toUpperCase() + ")",
        from_name: "TYNIN Studio",
        botcheck: false
      };
      mail[isEnLead ? "Request ID" : "Номер заявки"] = leadId;
      mail[isEnLead ? "Contact" : "Контакт"] = payload.contact;
      mail[isEnLead ? "Task" : "Задача"] = payload.task;
      mail[isEnLead ? "File link" : "Ссылка на файлы"] = payload.file_url || "—";
      mail[isEnLead ? "Page" : "Страница"] = payload.page_url || "—";
      mail[isEnLead ? "Language" : "Язык"] = String(payload.lang || "ru").toUpperCase();
      mail["UTM"] = utm || "—";
      mail[isEnLead ? "Time" : "Время"] = new Date().toISOString();
      var em = String(payload.contact || "").match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      if(em){
        mail.replyto = em[0];
        mail.email = em[0];
      }
      fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(mail),
        keepalive: true
      }).catch(function(){});
    }catch(e){}
  }

  document.querySelectorAll("form[data-lead-form]").forEach(function(form){
    var isEn = document.documentElement.lang === "en";
    var statusEl = form.querySelector("[data-lead-status]");
    var fallbackEl = form.querySelector("[data-lead-fallback]");
    var submitBtn = form.querySelector('button[type="submit"]');
    var requestId = makeId();
    var lastSignature = "";
    var inFlight = false;

    function setStatus(kind, msg, showFallback){
      if(statusEl){
        statusEl.textContent = msg;
        statusEl.className = "f-status" + (kind ? " is-" + kind : "");
      }
      if(fallbackEl){
        fallbackEl.hidden = !showFallback;
      }
    }

    form.addEventListener("submit", function(e){
      e.preventDefault();
      if(inFlight) return;

      var fd = new FormData(form);
      var contact = String(fd.get("contact") || "").trim();
      var task = String(fd.get("task") || "").trim();
      var fileUrl = String(fd.get("file_url") || "").trim();
      var honeypot = String(fd.get("website") || "").trim();

      if(!contact){
        setStatus("err", isEn ? "Please tell us how to reach you." : "Укажите, куда вам ответить.", false);
        var cEl = form.querySelector('[name="contact"]');
        if(cEl) cEl.focus();
        return;
      }
      if(!task){
        setStatus("err", isEn ? "Please describe what you need to show and by when." : "Опишите, что нужно показать и к какой дате.", false);
        var tEl = form.querySelector('[name="task"]');
        if(tEl) tEl.focus();
        return;
      }
      if(fileUrl && !/^https?:\/\/\S+/i.test(fileUrl)){
        setStatus("err", isEn ? "The link should start with https://" : "Ссылка должна начинаться с https://", false);
        var uEl = form.querySelector('[name="file_url"]');
        if(uEl) uEl.focus();
        return;
      }

      var sig = contact + "|" + task + "|" + fileUrl;
      if(lastSignature && sig !== lastSignature){
        requestId = makeId();
      }
      lastSignature = sig;

      var endpoint = (window.TYNIN_LEAD_ENDPOINT || form.getAttribute("data-endpoint") || "").trim();
      if(!endpoint){
        setStatus(
          "err",
          isEn
            ? "We couldn’t submit your request. Please retry or copy our email address."
            : "Заявка не отправлена. Попробуйте ещё раз или скопируйте адрес почты.",
          true
        );
        return;
      }

      inFlight = true;
      if(submitBtn) submitBtn.disabled = true;
      setStatus("", isEn ? "Sending…" : "Отправляем…", false);

      var payload = {
        contact: contact,
        task: task,
        file_url: fileUrl,
        website: honeypot,
        lang: isEn ? "en" : "ru",
        page_url: location.origin + location.pathname,
        source: activeUtm,
        request_id: requestId
      };

      fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      })
      .then(function(res){
        return res.json().catch(function(){ return {}; }).then(function(data){
          return { ok: res.ok, status: res.status, data: data };
        });
      })
      .then(function(r){
        if(r.ok && r.data && r.data.ok && r.data.id){
          var leadId = String(r.data.id);
          setStatus(
            "ok",
            isEn
              ? "Request " + leadId + " received. Keep this reference for your records."
              : "Заявка " + leadId + " получена. Сохраните номер для переписки.",
            false
          );
          if(!firedIds.has(requestId) && typeof window.gtag === "function"){
            firedIds.add(requestId);
            window.gtag("event", "generate_lead", {
              lead_id: leadId,
              page_language: isEn ? "en" : "ru"
            });
          }
          if(!r.data.duplicate){
            sendEmailCopy(leadId, payload);
          }
          form.reset();
          requestId = makeId();
          lastSignature = "";
          return;
        }
        if(r.status === 409){
          requestId = makeId();
        }
        setStatus(
          "err",
          (r.data && r.data.error) || (isEn
            ? "We couldn’t submit your request. Please retry or copy our email address."
            : "Заявка не отправлена. Попробуйте ещё раз или скопируйте адрес почты."),
          true
        );
      })
      .catch(function(){
        setStatus(
          "err",
          isEn
            ? "We couldn’t submit your request. Please retry or copy our email address."
            : "Заявка не отправлена. Попробуйте ещё раз или скопируйте адрес почты.",
          true
        );
      })
      .finally(function(){
        inFlight = false;
        if(submitBtn) submitBtn.disabled = false;
      });
    });
  });
})();

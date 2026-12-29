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

  function track(name, details){
    try{
      if(typeof window.gtag === "function") window.gtag("event",name,details);
    }catch(e){}
    try{
      if(typeof window.ym === "function") window.ym(115875450,"reachGoal",name);
    }catch(e){}
  }

  function copyText(text, button, english){
    function legacy(){
      var field = document.createElement("textarea");
      field.value = text;
      field.readOnly = true;
      field.style.cssText = "position:fixed;opacity:0;top:0;left:0";
      var copied = false;
      try{
        document.body.appendChild(field);
        field.select();
        copied = document.execCommand("copy") === true;
      }catch(e){}finally{
        field.remove();
        button.focus({preventScroll:true});
      }
      return copied;
    }
    function finish(ok){
      var label = button.dataset.origLabel || button.textContent;
      button.dataset.origLabel = label;
      button.textContent = ok ? (english ? "Copied" : "Скопировано") : (english ? "Select and copy manually" : "Выделите и скопируйте вручную");
      clearTimeout(button.tyReset);
      button.tyReset = setTimeout(function(){button.textContent=label;},2600);
      if(ok) track(button.hasAttribute("data-inquiry-copy") ? "brief_copied" : "email_copied", {page_path:location.pathname});
    }
    try{
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){finish(true);},function(){finish(legacy());});
      }else finish(legacy());
    }catch(e){finish(legacy());}
  }

  var english = document.documentElement.lang === "en";
  document.addEventListener("click",function(e){
    var link = e.target && e.target.closest && e.target.closest("a,button");
    if(!link) return;
    if(link.matches("[data-copy-email]")){
      e.preventDefault();
      copyText(link.getAttribute("data-copy-email"),link,english);
    }
    if(link.matches('a[href="#brief"],a[href="#contact"],a[href^="mailto:"],a[href^="https://t.me/"],[data-copy-email]')){
      var method=link.hasAttribute("data-copy-email") ? "copy" : link.protocol==="mailto:" ? "email" :
        link.hostname==="t.me" ? (link.pathname==="/tynin_studio" ? "channel" : "telegram") :
        link.hash==="#brief" ? "form" : "contacts";
      track(method==="channel" ? "channel_visit" : "contact_click",{method:method,page_path:location.pathname,placement:link.dataset.inquiry || "navigation"});
      if(method==="form"){
        var option={"price-interior":2,"price-design":1}[link.dataset.inquiry];
        var select=document.querySelector("form[data-lead-form] select[data-brief]");
        if(select && !select.dataset.edited && (option || link.dataset.inquiry==="price-planning")){
          select.selectedIndex = option || 0;
        }
      }
    }
  });



  var firedIds = new Set();

  // Email copy of each accepted lead, sent straight from the visitor's browser via Web3Forms
  // (the free Web3Forms plan rejects server-side calls). The access key is a public form ID.
  // Keep the intake confirmation independent of the delivery of the secondary email.
  var WEB3FORMS_ACCESS_KEY = "9b31ebcd-1ccc-47d8-a6e0-d4928e2182f7";
  var emailedLeads = new Set();

  async function sendEmailCopy(leadId, payload){
    var cutoff;
    try{
      if(!WEB3FORMS_ACCESS_KEY) return false;
      if(emailedLeads.has(leadId)) return true;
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
      var gate = new AbortController();
      cutoff = setTimeout(function(){gate.abort();},12000);
      var response = await fetch("https://api.web3forms.com/submit", {
        method:"POST",
        headers:{"Content-Type":"application/json","Accept":"application/json"},
        body: JSON.stringify(mail),
        keepalive:true,
        signal:gate.signal
      });
      if(!response.ok) return false;
      var result=await response.json();
      return !!result && result.success===true;
    }catch(e){return false;}
    finally{clearTimeout(cutoff);}
  }

  document.querySelectorAll("form[data-lead-form]").forEach(function(form){
    var status = form.querySelector("[data-lead-status]");
    var fallback = form.querySelector("[data-lead-fallback]");
    var button = form.querySelector('button[type="submit"]');
    var select = form.querySelector("select[data-brief]");
    var requestId = makeId(), previous = "", sending = false, started = false;
    var lastReceipt = "", backupText = "";
    var contact = form.elements.namedItem("contact");
    var task = form.elements.namedItem("task");
    var link = form.elements.namedItem("file_url");
    if(!status || !button || !contact || !task || !link) return;
    status.id = "brief-response";
    status.tabIndex = -1;
    var originalLabel=button.textContent;
    var say=function(ru,en){return english?en:ru;};
    var waiting=say("Отправляем…","Sending…");
    var noConfirmation=say("Не получили подтверждения. Повторите отправку или скопируйте заявку и пришлите её на почту.","We couldn’t confirm delivery. Try again or copy your request and email it to us.");
    function message(type,content,alternatives){
      status.className="f-status"+(type?" is-"+type:"");
      status.textContent=content;
      if(fallback) fallback.hidden=!alternatives;
      if(type && content){
        var box=status.getBoundingClientRect();
        if(box.bottom>innerHeight-12 || box.top<76)status.scrollIntoView({block:"center",behavior:"auto"});
      }
    }
    function clearError(){
      form.querySelectorAll('[aria-invalid="true"]').forEach(function(el){
        el.removeAttribute("aria-invalid");
        el.removeAttribute("aria-describedby");
        el.setCustomValidity("");
      });
    }
    function invalid(field,why){
      field.setAttribute("aria-invalid","true");
      field.setAttribute("aria-describedby",status.id);
      field.setCustomValidity(why);
      status.textContent=why;
      status.className="f-status is-err";
      if(fallback)fallback.hidden=true;
      field.focus();
      if(typeof field.reportValidity==="function")field.reportValidity();
    }
    function details(){
      var data=new FormData(form);
      return {
        contact: String(data.get("contact")||"").trim(),
        task: String(data.get("task")||"").trim(),
        file_url: String(data.get("file_url")||"").trim(),
        website: String(data.get("website")||"").trim(),
        lang: english ? "en" : "ru",
        page_url: location.origin+location.pathname,
        source: activeUtm
      };
    }
    if(fallback){
      var copy=document.createElement("button");
      copy.className="copy-btn";
      copy.type="button";
      copy.setAttribute("data-inquiry-copy","");
      copy.textContent=say("Скопировать заявку","Copy my request");
      copy.addEventListener("click",function(){
        var values=details();
        var body=backupText || [values.task,values.file_url,values.contact,values.page_url].filter(Boolean).join("\n\n");
        copyText(body,copy,english);
      });
      fallback.prepend(copy);
    }
    form.addEventListener("input",function(e){
      lastReceipt="";
      backupText="";
      if(!started){
        started=true;
        track("brief_started",{page_path:location.pathname});
      }
      if(e.target===select) select.dataset.edited="1";
      if(e.target.matches('[aria-invalid="true"]'))clearError();
      if(!sending && status.textContent) message("","",false);
    });
    function setBusy(busy){
      sending=busy;
      button.disabled=busy;
      button.textContent=busy?waiting:originalLabel;
      form.setAttribute("aria-busy",String(busy));
      form.querySelectorAll("textarea,input:not([name=website])").forEach(function(field){field.readOnly=busy;});
      if(select)select.disabled=busy;
    }
    form.addEventListener("submit",async function(event){
      event.preventDefault();
      if(sending)return;
      lastReceipt="";
      backupText="";
      clearError();
      var payload=details();
      if(!payload.contact) return invalid(contact,say("Укажите почту, Telegram или телефон.","Enter an email, Telegram username or phone number."));
      if(payload.contact.length>200)return invalid(contact,say("Оставьте один контакт до 200 символов.","Please use one contact under 200 characters."));
      if(/^[^\s@]+@/.test(payload.contact) && !/\s/.test(payload.contact) && !/^[^@\s]+@[^@\s.]+(?:\.[^@\s.]+)+$/.test(payload.contact)){
        return invalid(contact,say("Проверьте адрес почты, например name@example.com.","Check the email address, e.g. name@example.com."));
      }
      if(!payload.task)return invalid(task,say("Опишите задачу в двух словах.","Briefly describe your project."));
      if(payload.task.length>3000)return invalid(task,say("Сократите описание вместе с данными о проекте до 3 000 символов. Подробности можно дать по ссылке.","Keep the brief and project details within 3,000 characters, or share a link to the full brief."));
      if(payload.file_url){
        var valid=false;
        try{
          var url=new URL(payload.file_url);
          valid=/^https?:\/\/\S+$/i.test(payload.file_url)&&!!url.hostname&&!url.username&&!url.password;
        }catch(e){}
        if(!valid)return invalid(link,say("Вставьте полную ссылку, начиная с https://, или оставьте поле пустым.","Add a full link starting with https:// or leave this field blank."));
        if(payload.file_url.length>1000)return invalid(link,say("Ссылка слишком длинная. Вставьте ссылку до 1 000 символов.","Please use a link of up to 1,000 characters."));
      }
      var signature=JSON.stringify([payload.contact,payload.task,payload.file_url]);
      if(previous && previous!==signature) requestId=makeId();
      previous=signature;
      payload.request_id=requestId;
      var endpoint=(window.TYNIN_LEAD_ENDPOINT || form.getAttribute("data-endpoint")||"").trim();
      if(!endpoint){ message("err",noConfirmation,true);return; }
      setBusy(true);
      message("",waiting,false);
      var timer,controller;
      try{
        controller=new AbortController();
        timer=setTimeout(function(){controller.abort();},15000);
        var res=await fetch(endpoint,{
          method:"POST",headers:{"Content-Type":"application/json","Accept":"application/json"},
          body:JSON.stringify(payload),signal:controller.signal
        });
        var data=await res.json().catch(function(){return null;});
        if(res.ok && data && data.ok===true && typeof data.id==="string" && data.id.trim()){
          var leadId=data.id.trim();
          message("ok",say("Заявка "+leadId+" получена. Ответим по указанному контакту.","Request "+leadId+" received. We’ll reply using the contact details you provided."),false);
          lastReceipt=leadId;
          sendEmailCopy(leadId,payload).then(function(confirmed){
            if(!confirmed)track("lead_copy_failed",{page_path:location.pathname});
            if(confirmed || lastReceipt!==leadId || !fallback)return;
            // The request is already in the studio's inbox. Retain a copy only in
            // memory until the next edit, never in URLs, storage or analytics.
            backupText=[leadId,payload.task,payload.file_url,payload.contact,payload.page_url].filter(Boolean).join("\n\n");
            status.textContent=say("Заявка "+leadId+" сохранена. Отправку копии на почту студии подтвердить не удалось. При желании скопируйте заявку и пришлите её напрямую.","Request "+leadId+" is saved. We couldn’t confirm the email copy to our studio. You can copy your request and contact us directly.");
            fallback.hidden=false;
          });
          if(!firedIds.has(requestId)){
            firedIds.add(requestId);
            track("generate_lead",{lead_id:leadId,page_language:payload.lang});
          }
          form.reset();
          if(select)delete select.dataset.edited;
          requestId=makeId();
          previous="";
          started=false;
          return;
        }
        if(res.status===409)requestId=makeId();
        var feedback=res.status===429?say("Слишком много попыток. Скопируйте заявку и отправьте её по почте или в Telegram.","Too many attempts. Copy your request and email us or send it via Telegram."):noConfirmation;
        if(res.status===422 && data && typeof data.error==="string")feedback=data.error;
        message("err",feedback,true);
        track("brief_error",{reason:"http_"+res.status,page_path:location.pathname});
      }catch(e){
        message("err",noConfirmation,true);
        track("brief_error",{reason:e.name==="AbortError"?"timeout":"connection",page_path:location.pathname});
      }finally{
        clearTimeout(timer);
        setBusy(false);
      }
    });
    button.disabled=false;
  });
})();

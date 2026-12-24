# TYNIN Studio — бесплатный сервер для формы заявок (Cloudflare Worker)

Этот Worker принимает заявки с `https://tyninstudio.com`, сохраняет их в Cloudflare KV вместе с UTM-метками, защищает от дублей (409 при конфликте, повтор того же ID при двойном клике) и спама (honeypot + лимит 10 заявок в час с одного IP), возвращает клиенту номер заявки (`TY-ГГММДД-XXXX`) и отправляет уведомление в Telegram.

## Бесплатные лимиты Cloudflare Workers Free
- 100 000 запросов в день (бесплатно).
- Cloudflare KV Free: 100 000 чтений и 1 000 записей в день (для заявок с сайта хватает с запасом).

## Пошаговый деплой (5–10 минут)

1. Создайте бесплатный аккаунт на https://dash.cloudflare.com (если ещё нет).
2. В папке `cloudflare-worker/` выполните вход:
   ```bash
   npx wrangler login
   ```
3. Создайте KV-хранилище:
   ```bash
   npx wrangler kv namespace create LEADS_KV
   ```
   Скопируйте выданный `id` и вставьте в `wrangler.toml` вместо `REPLACE_WITH_KV_NAMESPACE_ID`.
4. Добавьте секреты для уведомлений в Telegram (бот от @BotFather и ваш chat_id):
   ```bash
   npx wrangler secret put TELEGRAM_BOT_TOKEN
   npx wrangler secret put TELEGRAM_CHAT_ID
   ```
5. Опубликуйте Worker:
   ```bash
   npx wrangler deploy
   ```
   Wrangler выдаст URL вида `https://tynin-lead-intake.<ваш-субдомен>.workers.dev`.
6. Пропишите этот URL на сайте в атрибуте `data-endpoint="..."` формы (или задайте `window.TYNIN_LEAD_ENDPOINT = "https://..."` в шаблоне).

## Проверка после деплоя
- Отправьте тестовую заявку с телефона (RU и EN) по ссылке с UTM — должен вернуться номер `TY-...`, прийти сообщение в Telegram и один раз сработать событие `generate_lead` в GA4.
- Двойной клик по кнопке создаёт ровно одну запись.
- При отключённой сети текст остаётся в полях, показывается резервная почта `vladtyunin123@gmail.com`, а `generate_lead` не отправляется.

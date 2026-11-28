# 🧰 ToolBox UZ Bot

Professional Telegram Bot for ToolBox UZ — useful everyday tools, XP system, referral, multi-language support.

**Site:** https://foydali2.netlify.app/

## Features

- ✅ All tools from the original site (text, image, calculator, security, color, developer)
- ✅ QR Code generator
- ✅ Image compress / resize / convert / base64 (via sharp)
- ✅ Multi-language: O‘zbek, English, Russian (+ structure for more)
- ✅ User profile, XP & Levels
- ✅ Referral system
- ✅ Leaderboard
- ✅ Favorites & History
- ✅ Rate limiting & basic security
- ✅ Admin dashboard (`/admin`)
- ✅ SQLite database
- ✅ Modular architecture

## Requirements

- Node.js 18+
- Telegram Bot Token from @BotFather

## Installation

```bash
# Clone or extract
cd toolbox-uz-bot

# Install dependencies
npm install

# Copy environment
cp .env.example .env

# Edit .env and set BOT_TOKEN and ADMIN_IDS
nano .env   # or notepad .env on Windows
```

## Run

```bash
npm start
```

Development (auto-reload):

```bash
npm run dev
```

## Environment variables

See `.env.example`.

## Bot commands

- `/start` — Main menu
- `/profile` — Your profile
- `/language` — Change language
- `/referral` — Referral link
- `/leaderboard` — TOP users
- `/help` — Help
- `/admin` — Admin panel (admins only)

## Tools included

**Text:** Word counter, Case converter, Remove spaces, Reverse text, Lorem Ipsum, JSON formatter, Base64, URL encode/decode

**Security:** Password generator, Password strength, UUID, Random number

**Calculator:** Calculator, Percentage, Age, BMI, Date difference

**Image:** Compress, Resize, Convert, Base64

**QR:** Text/URL to QR code

## Deploy (free options)

### Railway / Render / Fly.io
- Persistent volume needed for SQLite
- Use polling (default) or webhook

### Important
Free tiers may sleep. For 24/7 consider paid plan or self-host (VPS).

## License

MIT

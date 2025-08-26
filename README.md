# Naukri Profile Automation

This project automates updates to your **Naukri.com** profile using **Node.js** and **Puppeteer**.  
It can log in, update your **resume headline**, **profile summary**, and optionally **upload a fresh resume PDF** at scheduled intervals.

---

## ✨ Features
- Automated login to [Naukri.com](https://www.naukri.com).
- Update **resume headline** dynamically.
- Update **profile summary** dynamically.
- Optionally upload a **modified resume** (with hidden text for freshness).
- Scheduled updates using `node-cron`.
- Runs in **headless mode** by default, but can be run with visible Chrome locally for debugging.

---

## 📂 Project Structure
```
.
├── index.js          # Main automation script
├── resumeUtils.js    # Utility to modify resume PDF
├── package.json      # Node.js dependencies & scripts
├── .env              # Environment variables (not committed)
└── .dockerignore     # Ignores dev/test files in builds (optional)
```

---

## 🔧 Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment variables
Create a `.env` file in the project root:

```env
NAUKRI_EMAIL=your-email@example.com
NAUKRI_PASSWORD=your-password
ORIGINAL_RESUME=/absolute/path/to/resume.pdf
MODIFIED_RESUME=/absolute/path/to/resume-mod.pdf
INTERVAL_MINUTES=30
CHROME_PATH=/Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome
HEADLESS=false
```

> ⚠️ **Important**: Use absolute paths for `ORIGINAL_RESUME` and `MODIFIED_RESUME`.

---

## ▶️ Running the Automation

### Run once (for debugging)
Edit `index.js` and temporarily replace the cron scheduler with a direct call:
```js
naukriAutomation();
```

Then run:
```bash
npm run dev
```
This will open Chrome visibly (non-headless) so you can watch the automation.

---

### Run with cron scheduling
By default, the script runs every **30 minutes** (configurable via `INTERVAL_MINUTES` in `.env`).

```bash
npm start
```

You should see:
```
Naukri automation scheduled to run every 30 minutes.
```

---

## 🛠️ Key Functions

- **naukriLogin(page)** → Logs in with credentials.  
- **updateResumeHeadline(page, headline)** → Updates the Resume Headline section.  
- **updateProfileSummary(page, summary)** → Updates the Profile Summary section.  
- **uploadResume(page, resumePath)** → Uploads a new resume file.  
- **addHiddenTextToPDF(original, modified)** → Adds hidden text to resume PDF (keeps it "fresh").  

---

## ⚡ Development Tips
- Use `npm run dev` to run with **visible Chrome** for debugging selectors.  
- If selectors change on Naukri’s site, use browser dev tools to inspect elements and update in `index.js`.  
- Logs are printed in the console for each step (login success, headline updated, summary updated, etc).  

---

## 📜 License
Internal project – not intended for public distribution.

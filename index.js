require('dotenv').config();
const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const cron = require('node-cron');
const { addHiddenTextToPDF } = require('./resumeUtils');

const NAUKRI_EMAIL = process.env.NAUKRI_EMAIL;
const NAUKRI_PASSWORD = process.env.NAUKRI_PASSWORD;
const ORIGINAL_RESUME = process.env.ORIGINAL_RESUME;
const MODIFIED_RESUME = process.env.MODIFIED_RESUME;
const CHROME_PATH = process.env.CHROME_PATH || '/usr/bin/chromium';

// Use environment variables or defaults
const INTERVAL_MINUTES = parseInt(process.env.INTERVAL_MINUTES, 10) || 60;
const RESUME_HEADLINE =
  process.env.RESUME_HEADLINE ||
  "Results-driven Full Stack Developer with strong expertise in backend development.";
const PROFILE_SUMMARY =
  process.env.PROFILE_SUMMARY ||
  "I'm a backend developer with proven experience in delivering scalable, robust solutions that power millions of users, most notably at Jio. My career has evolved from eager curiosity into a solid foundation rooted in architecting services on Kubernetes, fine-tuning performance with Node.js, and managing complex workflows using RabbitMQ. One of my proudest projects is the Jio Subscription Engine-handling subscriptions at massive scale while ensuring reliability and efficiency behind the scenes. I love the challenge of solving hard problems, streamlining code, and bringing new technology to life for real-world impact.";

function delay(time) {
  return new Promise((resolve) => setTimeout(resolve, time));
}

async function naukriLogin(page) {
  await page.goto('https://www.naukri.com/nlogin/login', { waitUntil: 'networkidle2' });
  await delay(3000);

  // Close cookie banner if present
  try {
    await page.click('button#cookieButton', { timeout: 2000 });
  } catch (e) {}

  // Enter email
  await page.waitForSelector('#usernameField', { timeout: 10000 });
  await page.type('#usernameField', NAUKRI_EMAIL, { delay: 100 });

  // Enter password
  await page.waitForSelector('#passwordField', { timeout: 10000 });
  await page.type('#passwordField', NAUKRI_PASSWORD, { delay: 100 });

  // Submit login form
  await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForNavigation({ waitUntil: 'networkidle2' }),
  ]);

  if (page.url().includes('registration/createAccount')) {
    throw new Error('Login failed: redirected to registration page. Check credentials.');
  }

  console.log('✅ Login successful!');
}

async function naukriLogout(page) {
  try {
    console.log('🔄 Logging out...');

    // Open the user menu (avatar / profile dropdown)
    await page.waitForSelector('div.nI-gNb-drawer__icon', { timeout: 10000 });
    await page.click('div.nI-gNb-drawer__icon');
    await delay(1000);

    // Click the logout option
     await page.waitForSelector('a[data-type="logoutLink"]', { timeout: 10000 });
    await page.click('a[data-type="logoutLink"]');
    await page.waitForNavigation({ waitUntil: 'networkidle2' });

    console.log('✅ Logged out successfully!');
  } catch (e) {
    console.warn('⚠️ Logout failed or selector not found, continuing anyway...');
  }
}


async function updateResumeHeadline(page, newHeadLine) {
  await page.waitForSelector('span.widgetTitle', { timeout: 15000 });

  const found = await page.evaluate(() => {
    const heads = Array.from(document.querySelectorAll('span.widgetTitle'));
    for (const head of heads) {
      if (head.textContent.trim().toLowerCase() === 'resume headline') {
        head.scrollIntoView({ behavior: 'auto', block: 'center' });
        const widgetHead = head.closest('.widgetHead');
        if (widgetHead) {
          const editIcon = widgetHead.querySelector('.edit.icon');
          if (editIcon) {
            editIcon.click();
            return true;
          }
        }
      }
    }
    return false;
  });
  if (!found) throw new Error('Resume Headline section or edit icon not found!');

  await delay(1000);

  await page.waitForSelector('textarea[name="resumeHeadline"], textarea', { timeout: 10000 });
  await page.evaluate(() => {
    const textarea =
      document.querySelector('textarea[name="resumeHeadline"]') ||
      document.querySelector('textarea');
    if (textarea) {
      textarea.value = '';
      textarea.dispatchEvent(new Event('input'));
    }
  });
  await page.type('textarea[name="resumeHeadline"], textarea', newHeadLine, { delay: 20 });

  await page.waitForSelector('button.btn-dark-ot[type="submit"]', { timeout: 10000 });
  await page.click('button.btn-dark-ot[type="submit"]');
  await delay(2000);

  console.log('Profile Resume headline updated!');
}

async function updateProfileSummary(page, newSummary) {
  await page.waitForSelector('#lazyProfileSummary', { timeout: 15000 });

  await page.evaluate(() => {
    const el = document.querySelector('#lazyProfileSummary');
    if (el) el.scrollIntoView({ behavior: 'auto', block: 'center' });
  });

  await page.waitForSelector('#lazyProfileSummary .profileSummary .widgetHead .edit.icon', {
    timeout: 10000,
  });

  await page.evaluate(() => {
    const editIcon = document.querySelector(
      '#lazyProfileSummary .profileSummary .widgetHead .edit.icon'
    );
    if (editIcon) editIcon.click();
  });

  await delay(1000);

  await page.waitForSelector('textarea[name="profileSummary"], textarea', { timeout: 10000 });
  await page.evaluate(() => {
    const textarea =
      document.querySelector('textarea[name="profileSummary"]') ||
      document.querySelector('textarea');
    if (textarea) {
      textarea.value = '';
      textarea.dispatchEvent(new Event('input'));
    }
  });
  await page.type('textarea[name="profileSummary"], textarea', newSummary, { delay: 20 });

  await page.waitForSelector('button.btn-dark-ot[type="submit"]', { timeout: 10000 });
  await page.click('button.btn-dark-ot[type="submit"]');
  await delay(2000);

  console.log('Profile summary updated!');
}

async function uploadResume(page, resumePath) {
  await page.goto('https://www.naukri.com/mnjuser/profile', { waitUntil: 'networkidle2' });

  const [fileChooser] = await Promise.all([
    page.waitForFileChooser(),
    page.click('input[type="file"]'),
  ]);
  await fileChooser.accept([path.resolve(resumePath)]);
  await delay(4000);
  console.log('Resume uploaded!');
}

async function naukriAutomation() {
  const headlessMode = process.env.HEADLESS === 'false' ? false : 'new';
  const browser = await puppeteer.launch({
    headless: headlessMode,
    executablePath: CHROME_PATH,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--start-maximized'],
     defaultViewport: null
  });
  const page = await browser.newPage();

  try {
    await naukriLogin(page);
    await page.goto('https://www.naukri.com/mnjuser/profile', { waitUntil: 'networkidle2' });

    try {
      await page.click('button#cookieButton', { timeout: 2000 });
    } catch (e) {}

    await updateResumeHeadline(page, RESUME_HEADLINE);
    await updateProfileSummary(page, PROFILE_SUMMARY);

    // Optional: Resume upload
    if (fs.existsSync(ORIGINAL_RESUME)) {
      await addHiddenTextToPDF(ORIGINAL_RESUME, MODIFIED_RESUME);
      await uploadResume(page, MODIFIED_RESUME);
    } else {
      console.log('Resume not found. Skipping resume update.');
    }
  } catch (err) {
    console.error('Automation failed:', err);
  } finally {
     try {
      await naukriLogout(page);
    } catch (e) {
      console.warn('Logout skipped due to error:', e.message);
    }
    await browser.close();
  }
}

// Build cron expression for every N minutes
const cronExpr = `*/${INTERVAL_MINUTES} * * * *`;
// cron.schedule(cronExpr, naukriAutomation);

console.log(`Naukri automation scheduled to run every ${INTERVAL_MINUTES} minutes.`);
naukriAutomation();
// CHROME_PATH=/usr/bin/chromium
// HEADLESS=true
// // 
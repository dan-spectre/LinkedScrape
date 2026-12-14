/**
 Linkedin Email to Notion Job Scraper Tool
 Basic introduction - 
 This script helps you to scrape job information sent by Linkedin to your address and helps you to organize it, 
 you can use the scraped data as is or feed it to your AI setup for job analysis
**/

/* User Configuration - this is where you are going to configure your setup details such as Notion API and PII filters */
const CONFIG = {
  // This is where you enter your Notion API token (starts with ntn_ or secret_)
  NOTION_TOKEN: 'YOUR_NOTION_API_TOKEN',
  
  // This is where you'll enter your Notion page URL containing the table needed for storing the scraped information
  // Example URL : https://app.notion.com/p/example-link-for-demonstration-000if-you-are-wondering-about-ID-this-is-the-string-to-copy-if-you-prefer-000?source=copy_link(not an actual link lol)
  // If not sure, just paste the entire URL of your Notion page here, the script will extract the ID automatically
  PAGE_ID: 'YOUR_NOTION_PAGE_URL_OR_ID',

  // This is where you can configure the start date for scraping emails in YYYY/MM/DD format. Emails received before this date will be ignored.
  START_DATE: '2023/01/01',

  // Optional: Add your full name, phone number, or secondary emails to redact locally
  // before any data is sent to Notion (email addresses are already stripped automatically)
  // Simply delete the comment slashes after filling in the details, that's all
  PII_TO_SCRUB: [
    // 'Your Full Name',
    // 'Your First Name',
    // 'Your Last Name',
    // 'Your email address',
    // 'Your linkedin profile name, one that you guys type out as Name (Skill 1 | Skill 2 | Skill 3)',
    // 'Your phone number'
  ]
};

/*Default environment variables, keep this as is */
const PROCESSED_LABEL = 'Synced-to-Notion';
const SENDER_EMAILS = [
  'jobs-noreply@linkedin.com',
  'jobalerts-noreply@linkedin.com'
];

/*For those curious, this snippet converts the url into a valid Notion page ID */
function normalizeNotionPageId(rawInput) {
  if (!rawInput || String(rawInput).startsWith('REPLACE_WITH')) return '';
  const withoutQuery = String(rawInput).trim().split(/[?#]/)[0];

  const hexMatch = withoutQuery.match(/([0-9a-fA-F]{32})(?:[^0-9a-fA-F]|$)/);
  if (hexMatch) return hexMatch[1].toLowerCase();

  const uuidMatch = withoutQuery.match(
    /([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})/
  );
  if (uuidMatch) return uuidMatch[1].replace(/-/g, '').toLowerCase();

  return '';
}


function syncLinkedInAlertsToNotion() {
  if (!CONFIG.NOTION_TOKEN || CONFIG.NOTION_TOKEN.startsWith('REPLACE_WITH')) {
    Logger.log('Setup Error: Please set NOTION_TOKEN before running.');
    return;
  }

  const pageId = normalizeNotionPageId(CONFIG.PAGE_ID);
  if (!pageId) {
    Logger.log('Setup Error: Please set a valid Notion page URL or 32-character ID in PAGE_ID.');
    return;
  }
  
  const tableBlockId = findTableBlockId(pageId);
  if (!tableBlockId) {
    Logger.log('Error: Could not find a Simple Table inside the specified Notion page.');
    return;
  }

  let label = GmailApp.getUserLabelByName(PROCESSED_LABEL);
  if (!label) {
    label = GmailApp.createLabel(PROCESSED_LABEL);
  }

  // Combine multiple sender emails using Gmail's OR syntax: from:{email1 email2}
  const fromFilter = `from:{${SENDER_EMAILS.join(' ')}}`;
  const query = `${fromFilter} after:${CONFIG.START_DATE} -label:${PROCESSED_LABEL}`;
  
  const threads = GmailApp.search(query, 0, 50).reverse();
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

  for (const thread of threads) {
    const messages = thread.getMessages();
    let allMessagesSynced = true;

    for (const message of messages) {
      const rawBody = message.getBody();
      const receivedDate = Utilities.formatDate(
        message.getDate(),
        Session.getScriptTimeZone(),
        'yyyy-MM-dd'
      );

      // Strip LinkedIn PII footer and any email addresses
      let cleanBody = rawBody.split(/This email was intended for/i)[0];
      cleanBody = cleanBody.split(/You are receiving Job Alert emails/i)[0];
      cleanBody = cleanBody.replace(emailRegex, '[EMAIL_REMOVED]');

      for (const pii of CONFIG.PII_TO_SCRUB) {
        if (pii.trim() !== '') {
          const regex = new RegExp(pii.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
          cleanBody = cleanBody.replace(regex, '[REDACTED]');
        }
      }

      const jobs = parseJobsFromEmail(cleanBody);
      if (jobs.length === 0) continue;

      const success = appendRowsToSimpleTable(tableBlockId, jobs, receivedDate);
      if (!success) {
        allMessagesSynced = false;
      }
      Utilities.sleep(350);
    }

    if (allMessagesSynced) {
      thread.addLabel(label);
      thread.moveToArchive(); //after reading the email, the script pushes the said email to archive page
      thread.markRead(); //and then it marks it as read
    }
  }
}

function findTableBlockId(pageId) {
  const endpoint = 'https://api.notion.com/v1/blocks/' + pageId + '/children';
  const options = {
    method: 'get',
    headers: {
      'Authorization': 'Bearer ' + CONFIG.NOTION_TOKEN,
      'Notion-Version': '2022-06-28'
    },
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(endpoint, options);
  if (response.getResponseCode() !== 200) {
    Logger.log('Failed to read Notion page: ' + response.getContentText());
    return null;
  }

  const data = JSON.parse(response.getContentText());
  const tableBlock = data.results.find(block => block.type === 'table');
  return tableBlock ? tableBlock.id : null;
}

function appendRowsToSimpleTable(tableBlockId, jobs, receivedDate) {
  const endpoint = 'https://api.notion.com/v1/blocks/' + tableBlockId + '/children';
  const headers = {
    'Authorization': 'Bearer ' + CONFIG.NOTION_TOKEN,
    'Notion-Version': '2022-06-28'
  };

  // Fetch the first row (header row) ID so new rows insert right below it
  let headerRowId = null;
  const getResponse = UrlFetchApp.fetch(endpoint + '?page_size=1', {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true
  });

  if (getResponse.getResponseCode() === 200) {
    const rowsData = JSON.parse(getResponse.getContentText());
    if (rowsData.results && rowsData.results.length > 0) {
      headerRowId = rowsData.results[0].id;
    }
  }

  // Guard against silently appending to the bottom if headerRowId wasn't returned
  if (!headerRowId) {
    Logger.log('Could not retrieve headerRowId; skipping insert to preserve top ordering.');
    return false;
  }

  // Reverse so the first job in the parsed list ends up directly beneath the header row
  const orderedJobs = [...jobs].reverse();

  const rowBlocks = orderedJobs.map(job => ({
    object: 'block',
    type: 'table_row',
    table_row: {
      cells: [
        [{ type: 'text', text: { content: job.title || '' } }],
        [{ type: 'text', text: { content: job.company || '' } }],
        [{ type: 'text', text: { content: job.location || '' } }],
        [{ type: 'text', text: { content: job.url, link: { url: job.url } } }],
        [{ type: 'text', text: { content: receivedDate } }]
      ]
    }
  }));

  const options = {
    method: 'patch',
    contentType: 'application/json',
    headers: headers,
    payload: JSON.stringify({
      children: rowBlocks,
      after: headerRowId
    }),
    muteHttpExceptions: true
  };

  const response = UrlFetchApp.fetch(endpoint, options);
  if (response.getResponseCode() === 200) {
    return true;
  } else {
    Logger.log('Error adding table rows: ' + response.getContentText());
    return false;
  }
}

function parseJobsFromEmail(cleanHtml) {
  const jobs = [];
  const seenUrls = new Set();

  const decodeEntities = (str) =>
    str
      .replace(/&amp;/gi, '&')
      .replace(/&middot;|&#183;|&bull;|&#8226;/gi, ' · ')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&quot;/gi, '"')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&nbsp;|&#160;/gi, ' ')
      .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, ' ');

  // Matches LinkedIn badge phrases or noise lines
  const noiseRegex = /(view job|apply with|easy apply|actively recruiting|actively hiring|be an early applicant|your profile matches|\b\d+\s+connections?\b|\b\d+\s+school\s+alumn(i|us)\b|\b\d+\s+company\s+alumn(i|us)\b|see all jobs|manage alert|unsubscribe)/i;

  // 1. Find every LinkedIn job link in the HTML: <a href="...jobs/view/12345...">Title</a>
  const linkRegex = /<a[^>]+href=["'](https:\/\/www\.linkedin\.com\/(?:comm\/)?jobs\/view\/(\d+)[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match;

  while ((match = linkRegex.exec(cleanHtml)) !== null) {
    const jobId = match[2];
    const cleanUrl = 'https://www.linkedin.com/jobs/view/' + jobId;

    // Strip HTML tags inside the <a> tag to get the link text
    const linkText = decodeEntities(match[3].replace(/<[^>]+>/g, ' '))
      .replace(/\s+/g, ' ')
      .trim();

    // Skip image-only links (company logos) or "View job" links
    if (!linkText || /^view job/i.test(linkText) || seenUrls.has(cleanUrl)) {
      continue;
    }
    seenUrls.add(cleanUrl);

    // 2. Grab the HTML chunk immediately AFTER this title link (up to the next job link)
    const afterStart = match.index + match[0].length;
    const afterChunk = cleanHtml.substring(afterStart, afterStart + 2500);

    // Convert block tags into newlines and strip remaining HTML tags
    const textAfter = decodeEntities(
      afterChunk
        .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
        .replace(/<img[^>]*>/gi, '\n')
        .replace(/<\/(p|div|tr|td|li|span|a|br\s*\/?)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
    );

    const linesAfter = textAfter
      .split(/\r?\n/)
      .map(l => l.replace(/\s+/g, ' ').trim())
      .filter(l => l.length > 0 && !/^[·•\-*|]+$/.test(l) && !/<|>|https?:\/\//i.test(l) && !noiseRegex.test(l));

    let company = linesAfter[0] || '';
    let location = linesAfter[1] || '';

    // Split combined "Company · Location" (or "•" / "|") into separate Company and Location
    if (/[·•|]/.test(company)) {
      const parts = company.split(/[·•|]/).map(p => p.trim()).filter(Boolean);
      company = parts[0] || '';
      if (!location && parts[1]) {
        location = parts[1];
      }
    } else if (!location && /[·•|]/.test(linesAfter[0] || '')) {
      const parts = linesAfter[0].split(/[·•|]/).map(p => p.trim()).filter(Boolean);
      company = parts[0] || '';
      location = parts[1] || '';
    }

    // If location itself has "·" or "•", take the clean location segment
    if (/[·•]/.test(location)) {
      const locParts = location.split(/[·•]/).map(p => p.trim()).filter(Boolean);
      location = locParts[locParts.length - 1] || location;
    }

    // If company accidentally matches the job title, shift to next candidate line
    if (company.toLowerCase() === linkText.toLowerCase()) {
      company = location;
      location = linesAfter[2] || '';
    }


    jobs.push({
      title: linkText.substring(0, 200),
      company: company.substring(0, 200),
      location: location.substring(0, 200),
      url: cleanUrl
    });
  }

  return jobs;
}


/**
 * Manual maintenance helper: Deletes all data rows in Notion (keeping header row),
 * removes the Synced-to-Notion label from archived emails, and re-runs a fresh sync.
 * Do NOT attach an automatic trigger to this function.
 */

function resetAndResyncAll() {
  const pageId = normalizeNotionPageId(CONFIG.PAGE_ID);
  if (!pageId) {
    Logger.log('Setup Error: Please set a valid Notion page URL or 32-character ID in PAGE_ID.');
    return;
  }

  const tableBlockId = findTableBlockId(pageId);
  if (!tableBlockId) {
    Logger.log('Error: Could not find Simple Table.');
    return;
  }

  const headers = {
    'Authorization': 'Bearer ' + CONFIG.NOTION_TOKEN,
    'Notion-Version': '2022-06-28'
  };

  // 1. Fetch all rows in the Notion Simple Table (handling pagination)
  let allRows = [];
  let cursor = null;

  do {
    let url = 'https://api.notion.com/v1/blocks/' + tableBlockId + '/children?page_size=100';
    if (cursor) url += '&start_cursor=' + cursor;

    const res = UrlFetchApp.fetch(url, {
      method: 'get',
      headers: headers,
      muteHttpExceptions: true
    });

    if (res.getResponseCode() !== 200) {
      Logger.log('Failed to read table rows: ' + res.getContentText());
      return;
    }

    const data = JSON.parse(res.getContentText());
    allRows = allRows.concat(data.results || []);
    cursor = data.has_more ? data.next_cursor : null;
  } while (cursor);

  // 2. Delete all rows AFTER the header row (index 0 is kept intact)
  const dataRows = allRows.slice(1);
  Logger.log('Deleting ' + dataRows.length + ' old rows from Notion...');

  for (const row of dataRows) {
    UrlFetchApp.fetch('https://api.notion.com/v1/blocks/' + row.id, {
      method: 'delete',
      headers: headers,
      muteHttpExceptions: true
    });
    Utilities.sleep(350);
  }

  // 3. Remove the "Synced-to-Notion" label from archived emails (emails remain untouched in Archive)
  const label = GmailApp.getUserLabelByName(PROCESSED_LABEL);
  if (label) {
    let threads;
    do {
      threads = label.getThreads(0, 100);
      if (threads.length > 0) {
        label.removeFromThreads(threads);
      }
    } while (threads.length > 0);
  }

  // 4. Re-run the main sync function with the updated parser and LIFO ordering
  syncLinkedInAlertsToNotion();
  Logger.log('Reset and re-sync complete!');
}
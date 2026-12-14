# LinkedScrape
A simple, lightweight data scraper that parses LinkedIn job alert emails from Gmail and syncs clean rows into a Notion Table for AI job-search workflows. It utilizes Google Apps Script pipeline that parses LinkedIn job alert emails from Gmail, scrubs personal identifiers locally, and syncs clean, structured job rows directly below the header of a **Notion Simple Table** (newest alerts first).

Built for **AI-driven job search workflows** (ChatGPT, Claude, or any assistant with Notion MCP access): instead of burning tokens on raw email HTML or paying for scraping APIs, this script turns LinkedIn's email job alerts into a scannable, low-noise table ready for instant AI resume matching and application prep.


## Why This Exists (USP)

* **Skip messy on-the-fly scraping & wasted tokens:** Direct Gmail-to-AI plugins often lack structured table management on free tiers and waste tokens parsing noisy email layouts. Pre-formatting jobs into a 5-column Notion Simple Table lets you scan roles at a glance while letting AI assistants jump straight into analysis and outreach drafting.

* **Privacy-first scrubbing before Notion:** LinkedIn email footers, email addresses, and any personally identifiable informations are stripped inside Google Apps Script *before* anything is sent to Notion. Even if a Notion page link is accidentally exposed, it only reveals a curated list of job postings. *(Always keep your Notion API integration token strictly private.)*

* **Zero-cost, lightweight text pipeline:** Runs on Google Apps Script and a free Notion account with no paid scraping credits, external servers, or heavy dependencies.
* **Assistant-agnostic hub with future note-app flexibility:** Keeping your job feed in Notion avoids lock-in to a single AI assistant today, while the self-contained Google Apps Script parser leaves room to expand toward other note tools (such as **Obsidian** or **Trilium Notes**) later.


## How It Works

```text
Gmail (LinkedIn Job Alerts)
   │  Filtered by sender + START_DATE + -label:Synced-to-Notion
   ▼
Google Apps Script (Code.gs)
   │  1. Strips footers, email addresses & custom PII_TO_SCRUB entries
   │  2. Extracts Job Title, Company, Location & clean /jobs/view/<id> URL
   │  3. Inserts rows immediately below the Notion Simple Table header
   │  4. Labels, marks read, and archives processed threads
   ▼
Notion Simple Table  ◄────►  AI Assistant (via Notion MCP + Resume/Portfolio)

```


## Quick Start guide

* **Create the Notion Page & Integration**: Create a Notion page containing a 5-column Simple Table (Job title, Company, Location, Job link, Date Job Alert Received), create an Internal Integration, and connect it to that page.

* **Deploy Code.gs**: Open script.google.com, paste Code.gs, fill in CONFIG.NOTION_TOKEN, CONFIG.PAGE_ID (full page URL or 32-character ID), and CONFIG.START_DATE, and run syncLinkedInAlertsToNotion.

* **Schedule Automation**: Add a time-driven trigger on syncLinkedInAlertsToNotion (every 15 minutes or 1 hour).

For Full step-by-step instructions: See [SETUP.md](./Setup.md)

## Roadmap & Contributions

The core Gmail parsing, PII scrubbing, and Notion Simple Table sync engine is stable. Future community contributions are welcome for:

* Parser resilience updates when LinkedIn modifies alert email markup

* Optional export targets alongside Notion (such as Obsidian or Trilium Notes)

* Integration with Local AI agents and workflows

* Additional features and quality of life updates

## License

Licensed under the GNU Affero General Public License v3.0 (AGPLv3) — see [LICENSE](./LICENSE).

You are free to use, study, modify, and share this tool for free. Any modified versions or hosted/networked services built from this code must remain open-source under AGPLv3.

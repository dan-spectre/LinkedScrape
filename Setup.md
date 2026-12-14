# Setup guide for LinkedScrape

This is a first version of LinkedScrape, A simple LinkedIn Email Job Alert Scraper for your AI agent workflow for job application and analysis. Subsequent updates shall follow focusing on features and ease of use based on requests and user feedback. 

## What you'll be needing

* ChatGPT (Any tier)
* Notion (Any tier)
* Gmail
* Google Apps Script (It's free actually)

## Setup instructions

#### Table of Contents

- [Step 1: Duplicate the template into your Notion workspace](#step-1--duplicate-the-template-into-your-notion-workspace)
- [Step 2 : Create your Notion API](#step-2--create-your-notion-api)
- [Step 3 : Configure your Notion template](#step-3--configure-your-notion-template)
- [Step 4 : Configure and Run your Google Apps Scripts](#step-4--configure-and-run-your-google-apps-scripts)
- [Step 5 : Setting triggers](#step-5--setting-triggers)
- [Step 6 : Setting up AI agent](#step-6--setting-up-ai-agent)

### Step 1 : Duplicate the template into your Notion workspace

> If you dont have Notion, Install and create a Notion account. You dont need to sign up for paid tier, just free account should do

Open this [Notion template](https://cute-month-c92.notion.site/LinkedScrape-LinkedIn-Email-Job-Alerts-4351e20a3cc980139ca6d2a42b46c866) and click Duplicate button, It'll get added to your notion workspace

### Step 2 : Create your Notion API

1) Go to your Notion user profile and click settings

2) Go to Developer section and click Developer tools
3) Click on Developer connections and click New connections

<img src="./assets/images/New connection.png" height = "210">

4) In the connection name field, type in ***LinkedScrape - Linkedln Email Job Alerts*** and keep the rest as is and click create

<img src="./assets/images/Configuration.png">

5) Once created, click on the created connection and go to Integration token section, there you'll find your Notion API, copy it. You'll need it for next step

<img src="./assets/images/API.png">

> Important ⚠️ : Do not share your Notion API Key or paste it in a public facing domain or repository

### Step 3 : Configure your Notion template

1) Once you imported the provided Notion Template to your Notion workspace, open the note and click on three dot menu

2) Click More -> Connections -> Add Connections
3) Click ***LinkedScrape - Linkedln Email Job Alerts*** and connect it to your Notion page
4) Next, click copy link, this is your Notion Page's link, to check it works, paste it in your browser, it should open the Notion Page of the template you imported into your workspace

> Keep your Notion API and Notion notes link handy, this is needed for following steps, for the uninitiated, the following should like this
>> Notion API - ntn_(followed by strings of number)
>
>> Notion Page Link - `https://app.notion.com/p/LinkedScrape-LinkedIn-Email-Job-Alerts-000000&source=copy_link`
>
>> Note : You can customize the title of the Notion Template after you imported it to your workspace - Go crazy with title if you want, or you can keep it simple and use the default title as is

Congratulations, You have configured your Notion workspace, Now let's move on to setting up script that runs

### Step 4 : Configure and Run your Google Apps Scripts

>Before we can continue, This script requires you to use the Gmail you signed up for LinkedIn and have email alerts from LinkedIn for Jobs turned on

1) Go to [Google Apps Scripts](https://script.google.com/home) and click on Editor icon

<img src="./assets/images/GAS script setup.png">

2) Click "New +" and [paste](./Code.js) this script

3) Now, modify the specified in the script from placeholder text to your details. These are the things you are going to change

> 1) ``NOTION_TOKEN: 'YOUR_NOTION_API_TOKEN'`` (Replace the filler with your Notion API)
>
>2) ``PAGE_ID: 'YOUR_NOTION_PAGE_URL_OR_ID'`` (Replace the filler with your Notion Page Link)
>
>>If you are wondering about ID, it's the following part that's boldened in this example *app.notion.com/p/LinkedScrape-LinkedIn-Email-Job-Alerts-**000000**?v=00000&source=copy_link*. Dont worry, the script is written so that it can handle full link, so you can simply copy the link
>
>>In the case it doesnt work as intended, simply copy the highlighted section shown in this example from your link and paste it
>
>3) ``START_DATE: '2023/01/01'`` (Follows YYYY/MM/DD format, specify from which date the script should parsing the email)
>
>4) ``PII_TO_SCRUB: [    
    // 'Your Full Name',
    // 'Your First Name',
    // 'Your Last Name',
    // 'Your email address',
    // 'Your linkedin display name,
    // 'Your phone number']
    ``(You can type in details which needs to be removed or scrubbed out from the output, you can also leave this blank, the script does parse out unnecesaary details by default)

4) After filling in details, Save the script as ***LinkedScrape - Linkedln Email Job Alerts***, Save the code, and select the function syncLinkedInAlertsToNotion() as the default for script to run and click run

<img src="./assets/images/Script run.png">

<img src="./assets/images/selecting the function.png">

5) Google will show alert about running the script. Dont worry, simply click allow and provide necessary permissions
6) The script will now parse through your email inbox and looks for Linkedin Job Alert email and parses it into easy to read table inside your Notion Page

Congratulations, You have now successfully configured and ran the script, now let's automate the script so that it'll run in background

### Step 5 : Setting triggers
1) Go to trigger menu in Google Apps Script (One that looks like alarm clock) and click add trigger

2) Follow the provided image for Trigger setup and click save

<img src="./assets/images/Trigger setup.png">

Congratulations, You have now successfully set up lightweight pipeline for scraping LinkedIn email job alert into easy to read output, you can use this as is or you can now connect it to your preferred AI agent for Job search automation and role fit analysis

### Step 6 : Setting up AI agent

>Note : This guide focuses only on cloud hosted Ai assistant platforms like ChatGPT, Gemini, Claude and the likes, support for locally hosted AI will be added soon

1) Connect your Notion to your preferred AI assistant. You can do so by following this [official guide](https://www.notion.com/help/notion-mcp)

2) Once your Notion MCP is setup, create a dedicated workspace within your AI assistant, install necessary plugins and upload your resume and portfolio

3) After setting up your AI workspace, type this prompt

>"I have now added a new note in our document database titled "***LinkedScrape - Linkedln Email Job Alerts***" *(Or the name in which you saved the Notion page as)* which contains list of potential jobs pushed by linkedin push notification service. the note contains data in the following column 
>
>Job title | Company | Location | Job link | Date Job Alert Received
>
>This note should only be used as read only, in addition to provided connectors, utilize this list for role analysis and job search automation"

Your AI agent will automatically parse the data from your Notion Page and will use it as a source. Congratulations, You have successfully built a pipeline which provides a focused dataset for your AI assistant to work with for your next Job hunt.
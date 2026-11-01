# Ednex Academy — Google Forms & Sheets to WACRM Integration

This guide provides the zero-cost, webhook-based connection from your **Google Forms** and **Google Sheets** directly into **Ednex Academy WACRM**.

---

## 1. How It Works

```
[Student Submits Google Form]
           │
           ▼
[Google Sheet Row Added] 
           │
           ▼ (Trigger: onFormSubmit via Google Apps Script)
[Ednex Academy WACRM Webhook: /api/integrations/google-lead]
           │
           ├─► Auto-Creates Student Contact in WACRM
           ├─► Applies Tags: "New Leads" + Course Tag (e.g. "AI/ML Enquiries")
           ├─► Creates Deal in "Student Admissions Pipeline" -> "New Enquiry"
           └─► Triggers WhatsApp Confirmation Workflow
```

---

## 2. Setup Instructions (3 Minutes)

### Step 1: Open Your Google Sheet
1. Open the Google Sheet where your Google Form responses are being collected.
2. In the top menu, click **Extensions** → **Apps Script**.

### Step 2: Paste the Integration Script
Delete any code in the editor and paste the following script:

```javascript
/**
 * EDNEX ACADEMY — GOOGLE FORMS/SHEETS TO WACRM CONNECTOR
 * Tagline: Learn • Innovate • Excel
 */

// Replace with your CRM URL (e.g. https://your-domain.com or ngrok tunnel for local testing)
const WACRM_BASE_URL = "http://localhost:3000"; // Or your public domain

// Set your webhook secret (matches GOOGLE_WEBHOOK_SECRET or SUPABASE_SERVICE_ROLE_KEY in .env.local)
const WEBHOOK_SECRET = "YOUR_WEBHOOK_SECRET";

function onFormSubmit(e) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    const row = e ? e.values : sheet.getRange(sheet.getLastRow(), 1, 1, sheet.getLastColumn()).getValues()[0];

    // Helper to find column index by header name
    const getVal = (colNames) => {
      for (let i = 0; i < headers.length; i++) {
        const header = String(headers[i]).toLowerCase();
        for (const name of colNames) {
          if (header.includes(name.toLowerCase())) {
            return row[i] ? String(row[i]).trim() : "";
          }
        }
      }
      return "";
    };

    const payload = {
      name: getVal(["name", "student name", "full name"]),
      phone: getVal(["phone", "whatsapp", "mobile", "contact"]),
      email: getVal(["email", "mail"]),
      course: getVal(["course", "program", "interested course"]),
      source: "Google Form",
      notes: getVal(["notes", "comments", "queries", "enquiry"]),
    };

    if (!payload.phone) {
      Logger.log("No phone number found in row. Skipping.");
      return;
    }

    const endpoint = `${WACRM_BASE_URL}/api/integrations/google-lead`;
    const options = {
      method: "post",
      contentType: "application/json",
      headers: {
        "x-webhook-secret": WEBHOOK_SECRET,
      },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    };

    const response = UrlFetchApp.fetch(endpoint, options);
    Logger.log("WACRM Response: " + response.getContentText());
  } catch (error) {
    Logger.log("Error sending to WACRM: " + error.toString());
  }
}
```

### Step 3: Add the Trigger
1. On the left side of the Apps Script editor, click the **Triggers** icon (looks like an alarm clock).
2. Click **+ Add Trigger** (bottom right).
3. Set the options:
   * **Choose which function to run:** `onFormSubmit`
   * **Select event source:** `From spreadsheet`
   * **Select event type:** `On form submit`
4. Click **Save** and grant permissions if prompted by Google.

That's it! Every new response in your Google Form will automatically appear in your **Ednex Academy WACRM** dashboard in real time!


# EasyTab | Ticket Logger for Freshchat

**EasyTab** is an Open Source Google Chrome extension designed to optimize Customer Experience (CX) operations and other departments using **Freshchat**. It acts as a smart bridge between Freshchat and Google Sheets, eliminating the need to switch tabs, reducing Average Handling Time (AHT), and bulletproofing the operation against typos.

---

## Key Features

* **Smart Scraping (Stealth Click & Time Tracking):** Automatically captures Agent Name, Channel, Contact Name, Company, Email, and the exact **Start Time** of the interaction (intelligently identifying reopened tickets).
* **Cascading Menus (Decision Tree):** Loads customizable business rules. Selecting a "Group" filters the "Reason", which unlocks the "Category", guiding the agent with zero room for errors.
* **Audit Panel & Native UX:** Injects **✓ Logged** badges directly into the Freshchat queue and a history card with the log date and time in the right panel.
* **State Machine:** Automatically removes logged badges when the customer sends a new message (ticket reopened).
* **Dynamic Setup:** Built-in settings page to input any Webhook URL.

---

## How to Set Up Your Own EasyTab

Follow the steps below to adapt the extension to your company's reality:

### 1. Setting Up the Backend (Google Sheets)
1. Create a new spreadsheet in Google Sheets.
2. In the first row, add the following headers (in this exact order): `Date, Time, Agent, Channel, Name, Email, Company, Group, Reason, Category, Subcategory 1, Subcategory 2, Notes`.
3. Go to **Extensions > Apps Script**.
4. Copy the content of the `backend/code.gs` file from this repository and paste it into the editor.
5. Click on **Deploy > New deployment**.
6. Select the type **Web app**.
7. Under "Who has access", select **Anyone**.
8. Click deploy and copy the generated **Web App URL**.

### 2. Setting Up Business Rules (Frontend)
1. Download the files from this repository.
2. Open the `scripts/data.js` file.
3. Replace the JSON object structure with the categories, reasons, and subcategories tree of your own operation.

### 3. Installing the Extension
1. Open Google Chrome and type `chrome://extensions/` in the address bar.
2. Enable **Developer mode** in the top right corner.
3. Click on **Load unpacked** and select the extension folder.
4. After installing, right-click the EasyTab icon in the browser bar and select **Options**.
5. Paste the **Web App URL** (generated in Step 1) and save.

Done! When you open Freshchat, the floating submit button will appear in the bottom left corner.

---

## Technologies Used

* **Manifest V3:** Modern standard for Google Chrome extensions.
* **Vanilla JS and Pure CSS:** Zero external library dependencies, ensuring maximum performance, invisible injection into the Freshchat DOM, and security.
* **Google Apps Script:** Acting as a serverless backend.

---

## License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.

**Developed by [Luís Mork](https://github.com/luismork)**.
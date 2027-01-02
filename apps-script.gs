// STRAVEN — Join form receiver (Google Apps Script)
// Setup: 1) Create a Google Sheet with a tab named "Members".
//        2) Extensions -> Apps Script, paste this file, Deploy -> Web app
//           (execute as: Me, access: Anyone).
//        3) Copy the web app URL into APPS_SCRIPT_URL in index.html.
//        4) Replace the placeholder links in STATE_LINKS below with the
//           real WhatsApp group links (same links as on the website).
// After changing this file, redeploy a NEW version
// (Deploy -> Manage deployments -> Edit -> Version: New version).

// STATE_LINKS — WhatsApp group link per state (PLACEHOLDERS below:
// replace each one with the real group link for that state).
var STATE_LINKS = {
  "Uttar Pradesh": "https://chat.whatsapp.com/REPLACE_WITH_Uttar_Pradesh_GROUP_LINK",
  "Maharashtra": "https://chat.whatsapp.com/REPLACE_WITH_Maharashtra_GROUP_LINK",
  "Karnataka": "https://chat.whatsapp.com/REPLACE_WITH_Karnataka_GROUP_LINK",
  "Rajasthan": "https://chat.whatsapp.com/REPLACE_WITH_Rajasthan_GROUP_LINK",
  "Tamil Nadu": "https://chat.whatsapp.com/REPLACE_WITH_Tamil_Nadu_GROUP_LINK",
  "Andhra Pradesh": "https://chat.whatsapp.com/REPLACE_WITH_Andhra_Pradesh_GROUP_LINK",
  "Madhya Pradesh": "https://chat.whatsapp.com/REPLACE_WITH_Madhya_Pradesh_GROUP_LINK",
  "Gujarat": "https://chat.whatsapp.com/REPLACE_WITH_Gujarat_GROUP_LINK",
  "Telangana": "https://chat.whatsapp.com/REPLACE_WITH_Telangana_GROUP_LINK",
  "West Bengal": "https://chat.whatsapp.com/REPLACE_WITH_West_Bengal_GROUP_LINK",
  "Kerala": "https://chat.whatsapp.com/REPLACE_WITH_Kerala_GROUP_LINK",
  "Odisha": "https://chat.whatsapp.com/REPLACE_WITH_Odisha_GROUP_LINK",
  "Bihar": "https://chat.whatsapp.com/REPLACE_WITH_Bihar_GROUP_LINK",
  "Haryana": "https://chat.whatsapp.com/REPLACE_WITH_Haryana_GROUP_LINK",
  "Punjab": "https://chat.whatsapp.com/REPLACE_WITH_Punjab_GROUP_LINK",
  "Chhattisgarh": "https://chat.whatsapp.com/REPLACE_WITH_Chhattisgarh_GROUP_LINK",
  "Assam": "https://chat.whatsapp.com/REPLACE_WITH_Assam_GROUP_LINK",
  "Uttarakhand": "https://chat.whatsapp.com/REPLACE_WITH_Uttarakhand_GROUP_LINK",
  "Jharkhand": "https://chat.whatsapp.com/REPLACE_WITH_Jharkhand_GROUP_LINK",
  "Himachal Pradesh": "https://chat.whatsapp.com/REPLACE_WITH_Himachal_Pradesh_GROUP_LINK",
  "Jammu and Kashmir": "https://chat.whatsapp.com/REPLACE_WITH_Jammu_and_Kashmir_GROUP_LINK",
  "Delhi": "https://chat.whatsapp.com/REPLACE_WITH_Delhi_GROUP_LINK",
  "Manipur": "https://chat.whatsapp.com/REPLACE_WITH_Manipur_GROUP_LINK",
  "Puducherry": "https://chat.whatsapp.com/REPLACE_WITH_Puducherry_GROUP_LINK",
  "Meghalaya": "https://chat.whatsapp.com/REPLACE_WITH_Meghalaya_GROUP_LINK",
  "Nagaland": "https://chat.whatsapp.com/REPLACE_WITH_Nagaland_GROUP_LINK",
  "Goa": "https://chat.whatsapp.com/REPLACE_WITH_Goa_GROUP_LINK",
  "Tripura": "https://chat.whatsapp.com/REPLACE_WITH_Tripura_GROUP_LINK",
  "Arunachal Pradesh": "https://chat.whatsapp.com/REPLACE_WITH_Arunachal_Pradesh_GROUP_LINK",
  "Mizoram": "https://chat.whatsapp.com/REPLACE_WITH_Mizoram_GROUP_LINK",
  "Chandigarh": "https://chat.whatsapp.com/REPLACE_WITH_Chandigarh_GROUP_LINK",
  "Sikkim": "https://chat.whatsapp.com/REPLACE_WITH_Sikkim_GROUP_LINK"
};

// Fallback used when the submitted state has no link above.
var DEFAULT_LINK = "https://chat.whatsapp.com/REPLACE_WITH_DEFAULT_GROUP_LINK";

// Trims a value, enforces its length limit, and prefixes values starting
// with = + - @ with an apostrophe so Sheets treats them as text, not
// formulas (formula-injection guard). Returns null when over the limit.
function cleanValue_(value, maxLength) {
  var text = (value == null ? "" : String(value)).trim();
  if (text.length > maxLength) return null;
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return text;
}

function escapeHtml_(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// True if this email already has a row in the Members sheet
// (used to email each student only once).
function emailExists_(sheet, email) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var values = sheet.getRange(2, 3, lastRow - 1, 1).getValues();
  var target = String(email).trim().toLowerCase();
  for (var i = 0; i < values.length; i++) {
    var v = values[i][0];
    if (v && String(v).trim().toLowerCase() === target) return true;
  }
  return false;
}

// Sends the welcome email with the student's state WhatsApp group link.
function sendWelcomeEmail_(name, email, state) {
  var link = STATE_LINKS[state] || DEFAULT_LINK;
  var rawFirstName = String(name == null ? "" : name).trim().split(" ")[0] || "there";
  var firstName = escapeHtml_(rawFirstName);
  var stateText = escapeHtml_(state || "");

  var htmlBody =
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;padding:8px 4px;color:#0E0E0E;">' +
    '<h2 style="margin:0 0 12px;font-size:22px;">Welcome to STRAVEN!</h2>' +
    '<p style="margin:0 0 12px;">Hi ' + firstName + ',</p>' +
    '<p style="margin:0 0 12px;">You\'re in! Tap the button below to join your ' + stateText + ' WhatsApp group — meet tech students from your state, find teammates, and build something real.</p>' +
    '<p style="margin:22px 0;"><a href="' + link + '" target="_blank" style="background:#0E0E0E;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:8px;display:inline-block;">Join WhatsApp Group</a></p>' +
    '<p style="margin:0 0 12px;color:#5C605A;font-size:14px;">Button not working? Open this link: ' + escapeHtml_(link) + '</p>' +
    '<p style="margin:0;">See you inside!<br>— Team STRAVEN</p>' +
    '</div>';

  var bodyText =
    "Hi " + rawFirstName + ",\n\n" +
    "You're in! Join your " + (state || "") + " WhatsApp group here: " + link + "\n\n" +
    "See you inside!\n— Team STRAVEN";

  MailApp.sendEmail({
    to: email,
    subject: "Welcome to STRAVEN! Join your state group",
    body: bodyText,
    htmlBody: htmlBody,
    name: "STRAVEN"
  });
}

function doPost(e) {
  var d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return ContentService.createTextOutput("error: invalid json");
  }

  // Honeypot: silently drop bot submissions.
  if (d.website) return ContentService.createTextOutput("ok");

  // Required fields + per-field length limits (mirror the form limits).
  var limits = {
    name: 80,
    email: 254,
    college: 150,
    course: 50,
    year: 20,
    state: 80,
    source: 50
  };
  var fields = ["name", "email", "college", "course", "year", "state", "source"];
  var cleaned = {};
  for (var i = 0; i < fields.length; i++) {
    var field = fields[i];
    var value = cleanValue_(d[field], limits[field]);
    if (value === null || value === "") {
      return ContentService.createTextOutput("error: invalid " + field);
    }
    cleaned[field] = value;
  }

  // Email format (checked on the raw value, before any "'" prefixing).
  var rawEmail = (d.email == null ? "" : String(d.email)).trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
    return ContentService.createTextOutput("error: invalid email");
  }
  var rawName = (d.name == null ? "" : String(d.name)).trim();
  var rawState = (d.state == null ? "" : String(d.state)).trim();

  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Members");

  // Remember whether this email is already known BEFORE saving this row,
  // so the welcome email goes out only once per email address.
  var emailAlreadyKnown = emailExists_(s, cleaned.email);

  s.appendRow([new Date(), cleaned.name, cleaned.email, cleaned.college,
    cleaned.course, cleaned.year, cleaned.state, cleaned.source]);

  // Email the state's WhatsApp link. A sending failure must never lose
  // the saved row, so errors are only logged.
  if (!emailAlreadyKnown) {
    try {
      sendWelcomeEmail_(rawName, rawEmail, rawState);
    } catch (err) {
      Logger.log("Welcome email failed for " + rawEmail + ": " + err.message);
    }
  }

  return ContentService.createTextOutput("ok");
}

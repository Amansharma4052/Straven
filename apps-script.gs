// STRAVEN — Join form receiver (Google Apps Script)
// Setup: 1) Create a Google Sheet with a tab named "Members".
//        2) Extensions -> Apps Script, paste this file, Deploy -> Web app
//           (execute as: Me, access: Anyone).
//        3) Copy the web app URL into APPS_SCRIPT_URL in index.html.
// After changing this file, redeploy a NEW version
// (Deploy -> Manage deployments -> Edit -> Version: New version).

// Trims a value, enforces its length limit, and prefixes values starting
// with = + - @ with an apostrophe so Sheets treats them as text, not
// formulas (formula-injection guard). Returns null when over the limit.
function cleanValue_(value, maxLength) {
  var text = (value == null ? "" : String(value)).trim();
  if (text.length > maxLength) return null;
  if (/^[=+\-@]/.test(text)) text = "'" + text;
  return text;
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

  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Members");
  s.appendRow([new Date(), cleaned.name, cleaned.email, cleaned.college,
    cleaned.course, cleaned.year, cleaned.state, cleaned.source]);
  return ContentService.createTextOutput("ok");
}

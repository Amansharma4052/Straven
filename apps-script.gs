// STRAVEN — Join form receiver (Google Apps Script)
// Setup: 1) Create a Google Sheet with a tab named "Members".
//        2) Extensions -> Apps Script, paste this file, Deploy -> Web app
//           (execute as: Me, access: Anyone).
//        3) Copy the web app URL into APPS_SCRIPT_URL in index.html.

function doPost(e) {
  var d = JSON.parse(e.postData.contents);
  if (d.website) return ContentService.createTextOutput("ok");
  var s = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Members");
  s.appendRow([new Date(), d.name, d.email, d.college, d.course,
    d.year, d.state, d.source]);
  return ContentService.createTextOutput("ok");
}

// backend/code.gs

function doPost(e) {
  // Error prevention in case of empty requests
  if (!e || !e.postData || !e.postData.contents) {
    return ContentService.createTextOutput("Error: No data received.").setMimeType(ContentService.MimeType.TEXT);
  }

  try {
    // Parses the received text back into a JSON Object
    var data = JSON.parse(e.postData.contents);
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
    
    // Maps the data in the exact order of the spreadsheet columns
    // You can change this order according to your needs
    var rowData = [
      data.date,       // Column A
      data.time,       // Column B
      data.agent,      // Column C
      data.channel,    // Column D
      data.name,       // Column E
      data.email,      // Column F
      data.company,    // Column G
      data.group,      // Column H
      data.reason,     // Column I
      data.category,   // Column J
      data.sub1,       // Column K
      data.sub2,       // Column L
      data.obs         // Column M
    ];
    
    // Inserts the new row
    sheet.appendRow(rowData);
    
    return ContentService.createTextOutput("Success!").setMimeType(ContentService.MimeType.TEXT);
    
  } catch(error) {
    return ContentService.createTextOutput("Server error: " + error.toString()).setMimeType(ContentService.MimeType.TEXT);
  }
}
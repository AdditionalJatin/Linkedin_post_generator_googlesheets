// --- CONFIGURATION ---
// CRITICAL: Replace this with the PUBLIC URL where your FastAPI app is deployed.
// 'http://127.0.0.1:8000' (localhost) WILL NOT WORK.
// You must deploy your Python app to a service like Render, Vercel, or Google Cloud Run.
const FASTAPI_URL = "/generate_post";



// --- COLOR STYLES ---
const COLORS = {
  GENERATING: '#FFF9C4', // Light Yellow
  DRAFT: '#E1F5FE',      // Light Blue
  POSTED: '#E8F5E9',      // Light Green
  ERROR: '#FFEBEE',       // Light Red
  LOG_BG: '#F5F5F5',      // Light Gray
  DEFAULT_BG: '#FFFFFF'   // White
};

/**
 * Runs when the spreadsheet is opened.
 * Adds a custom menu to the Google Sheet UI.
 */
function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('LinkedIn Helper')
    .addItem('1. Generate Draft (Selected Row)', 'generateDraft')
    .addItem('2. Confirm & Log Post (Selected Row)', 'confirmPost')
    .addToUi();
}

/**
 * Generates a new post draft using the FastAPI backend.
 */
function generateDraft() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const activeRow = sheet.getActiveRange().getRow();
  
  if (activeRow === 1) {
    SpreadsheetApp.getUi().alert("Please select a data row, not the header row.");
    return;
  }

  // --- Get cell ranges for styling ---
  const rowRange = sheet.getRange(activeRow, 1, 1, 6); // Get the whole row (A:F)
  const topicCell = sheet.getRange(activeRow, 1);
  const toneCell = sheet.getRange(activeRow, 2);
  const draftCell = sheet.getRange(activeRow, 3);
  const statusCell = sheet.getRange(activeRow, 4);
  const charCountCell = sheet.getRange(activeRow, 5);
  const logCell = sheet.getRange(activeRow, 6);

  const topic = topicCell.getValue();
  if (!topic) {
    SpreadsheetApp.getUi().alert("Please enter a 'Topic' in Column A.");
    return;
  }

  // --- Set "Generating" Style ---
  statusCell.setValue("Generating...").setFontWeight('bold');
  rowRange.setBackground(COLORS.GENERATING); // Color whole row yellow
  draftCell.clearContent();
  charCountCell.clearContent();
  logCell.clearContent();
  SpreadsheetApp.flush();

  try {
    const tone = toneCell.getValue();
    const payload = {
      "topic": topic,
      "tone": tone || "Professional"
    };

    const options = {
      'method': 'post',
      'contentType': 'application/json',
      'payload': JSON.stringify(payload),
      'muteHttpExceptions': true
    };

    const response = UrlFetchApp.fetch(FASTAPI_URL, options);
    const responseCode = response.getResponseCode();
    const responseBody = response.getContentText();

    if (responseCode === 200) {
      const data = JSON.parse(responseBody);
      
      // --- Set "Draft" Style ---
      draftCell.setValue(data.draft).setFontStyle('normal');
      statusCell.setValue("Draft").setBackground(COLORS.DRAFT);
      charCountCell.setValue(data.char_count).setBackground(COLORS.DRAFT);
      
      // Reset other cell colors
      topicCell.setBackground(COLORS.DEFAULT_BG);
      toneCell.setBackground(COLORS.DEFAULT_BG);
      draftCell.setBackground(COLORS.DEFAULT_BG);
      logCell.setBackground(COLORS.DEFAULT_BG);

    } else {
      // --- Set "Error" Style ---
      statusCell.setValue(`Error: ${responseCode}`).setBackground(COLORS.ERROR);
      rowRange.setBackground(COLORS.ERROR); // Color whole row red
      Logger.log(`API Error: ${responseBody}`);
      SpreadsheetApp.getUi().alert(`API call failed with status ${responseCode}: ${responseBody}`);
    }

  } catch (e) {
    // --- Set "Script Error" Style ---
    statusCell.setValue("Script Error").setBackground(COLORS.ERROR);
    rowRange.setBackground(COLORS.ERROR); // Color whole row red
    Logger.log(e);
    SpreadsheetApp.getUi().alert(`A script error occurred: ${e.message}`);
  }
}

/**
 * Confirms the draft and logs it.
 */
function confirmPost() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const activeRow = sheet.getActiveRange().getRow();

  if (activeRow === 1) {
    SpreadsheetApp.getUi().alert("Please select a data row, not the header row.");
    return;
  }
  
  const draftCell = sheet.getRange(activeRow, 3);
  const finalDraft = draftCell.getValue();

  if (!finalDraft) {
    SpreadsheetApp.getUi().alert("There is no draft in Column C to log.");
    return;
  }

  try {
    // --- Set "Posted" Style ---
    const statusCell = sheet.getRange(activeRow, 4);
    const logCell = sheet.getRange(activeRow, 6);
    const timestamp = new Date().toLocaleString();
    
    // Update values
    statusCell.setValue("Posted");
    logCell.setValue(`Posted on: ${timestamp}`);
    
    // Apply formatting
    sheet.getRange(activeRow, 1, 1, 6).setBackground(COLORS.DEFAULT_BG); // Reset row
    draftCell.setBackground(COLORS.POSTED);
    statusCell.setBackground(COLORS.POSTED).setFontWeight('bold');
    logCell.setBackground(COLORS.LOG_BG).setFontStyle('italic');
    
    SpreadsheetApp.getUi().alert("Post logged successfully!");
    
  } catch (e) {
    Logger.log(e);
    SpreadsheetApp.getUi().alert(`An error occurred while logging: ${e.message}`);
  }
}

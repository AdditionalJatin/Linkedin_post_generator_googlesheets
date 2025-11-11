# 🚀 AI LinkedIn Post Generator

This project uses the Google Gemini 2.5-Flash model to generate LinkedIn posts directly from a Google Sheet.

It consists of two parts:
1.  **FastAPI Backend (Python):** A server that receives a `Topic` and `Tone`, and uses the Gemini API to generate a complete LinkedIn post with hashtags.
2.  **Google Apps Script (Frontend):** A script that runs inside a Google Sheet, adding a custom menu. This menu allows you to send the `Topic` and `Tone` to the backend and writes the `Draft`, `Status`, `Character Count`, and `Log` back into the same row.

## How It Works

1.  A user types a `Topic` and (optionally) a `Tone` into a row in Google Sheets.
2.  With the row selected, the user clicks the "LinkedIn Helper" > "Generate Draft" menu item.
3.  The **Apps Script** sends the row's data to your deployed **FastAPI server**.
4.  The FastAPI server constructs a prompt and generates a post using the **Gemini API**.
5.  The server returns a JSON response with the `draft` text and `char_count`.
6.  The **Apps Script** receives this JSON and populates the `Draft`, `Status`, and `Character Count` cells. It color-codes the row to `Draft` status (blue).
7.  The user can (optionally) edit the generated draft directly in the cell.
8.  The user clicks "Confirm & Log Post". The script updates the status to `Posted` (green) and adds a timestamp to the `Log` column.

9.  Your server will be started with a command similar to this:
```bash
uvicorn main:app --host 0.0.0.0 --port $PORT


## SETUP: Part 2 - Configure Google Sheets


### Create the Sheet and Script
Create a new Google Sheet.

In the first row (row 1), add these headers: Topic, Tone, Draft, Status, Character Count, Log

Click on Extensions > Apps Script.


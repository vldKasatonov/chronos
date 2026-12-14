const { escapeHtml } = require('../../utils/string');

// The site's colours (client/src/index.css). Mail clients ignore <style> and CSS variables in many cases,
// so every rule is written inline and the layout is built from tables.
const COLORS = {
    bg: "#C4F6FD",
    surface: "#FFFFFF",
    primaryDark: "#3A6FD8",
    codeBg: "#EEF3FE",
    text: "#2B2B2B",
    muted: "#6B7280",
};
const FONT = "'Poppins', 'Segoe UI', Arial, Helvetica, sans-serif";

const paragraph = (html, style = "") =>
    `<p style="margin:0 0 14px;font-family:${FONT};font-size:15px;line-height:1.6;color:${COLORS.text};${style}">${html}</p>`;

// The code as a line of text, set apart but not looking like boxes to type into.
function codeBlock(code) {
    return `<p style="margin:4px 0 18px;padding:14px 0;font-family:${FONT};font-size:30px;font-weight:700;` +
        `letter-spacing:10px;text-align:center;color:${COLORS.primaryDark};background:${COLORS.codeBg};` +
        `border-radius:12px">${escapeHtml(code)}</p>`;
}

function button({ label, url }) {
    // Centred in the card (align and auto margins: older mail clients read only one of them).
    return `<table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:6px auto 18px">` +
        `<tr><td style="border-radius:999px;background:${COLORS.primaryDark}">` +
        `<a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 28px;font-family:${FONT};` +
        `font-size:15px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:999px">` +
        `${escapeHtml(label)}</a></td></tr></table>`;
}

/**
 * A whole email in the style of the site, written as a letter: the site name on the light blue background,
 * then a white rounded card with a greeting, the message, an optional code or button and a sign-off.
 * `lines` are paragraphs of trusted HTML (escape the values in them).
 */
function renderEmail({ preheader = "", lines = [], code, action, footnote, siteUrl }) {
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
</head>
<body style="margin:0;padding:0;background:${COLORS.bg}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.bg}">
<tr><td align="center" style="padding:32px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
    <tr><td align="center" style="padding:0 0 16px">
      <a href="${escapeHtml(siteUrl)}" style="font-family:${FONT};font-size:22px;font-weight:700;color:${COLORS.primaryDark};text-decoration:none">Chronos</a>
    </td></tr>
    <tr><td style="background:${COLORS.surface};border-radius:20px;padding:28px 28px 22px;text-align:left">
      ${paragraph("Hello,")}
      ${lines.map(line => paragraph(line)).join("")}
      ${code ? codeBlock(code) : ""}
      ${action ? button(action) : ""}
      ${footnote ? paragraph(footnote, `font-size:13px;color:${COLORS.muted}`) : ""}
      ${paragraph("The Chronos team", "margin:0")}
    </td></tr>
    <tr><td align="center" style="padding:16px 8px 0;font-family:${FONT};font-size:12px;line-height:1.5;color:${COLORS.muted}">
      Chronos · your calendar for events, reminders and tasks
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

module.exports = { renderEmail };

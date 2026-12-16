const escapeRegExp = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" };
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => HTML_ESCAPES[char]);

const maskEmail = email => {
    const [local = "", domain = ""] = String(email).split("@");
    return `${local.slice(0, 1)}***@${domain}`;
};

module.exports = { escapeRegExp, escapeHtml, maskEmail };

// Gabarit HTML des emails transactionnels, neutre : à adapter (couleurs, logo, wording) dans
// chaque projet. Mise en page en tables + styles inline : c'est la seule approche fiable sur les
// clients mail (Outlook ignore une bonne partie du CSS moderne).

const COLORS = {
  primary: '#2563eb',
  background: '#f3f4f6',
  border: '#e5e7eb',
  text: '#111827',
  muted: '#6b7280',
};

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export interface EmailLayoutParams {
  appName: string;
  preheader: string;
  bodyHtml: string;
}

export function renderEmailLayout({ appName, preheader, bodyHtml }: EmailLayoutParams): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0;padding:0;background-color:${COLORS.background};font-family:Arial,Helvetica,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:${COLORS.background};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width:480px;" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding-bottom:24px;font-size:20px;font-weight:bold;color:${COLORS.primary};">
              ${escapeHtml(appName)}
            </td>
          </tr>
          <tr>
            <td style="background-color:#ffffff;border:1px solid ${COLORS.border};border-radius:16px;padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Les helpers ci-dessous attendent du TEXTE brut (jamais du HTML) et l'échappent eux-mêmes :
// displayName et les URL viennent de l'utilisateur ou de la configuration.

export function emailTitle(text: string): string {
  return `<h2 style="margin:0 0 12px;color:${COLORS.primary};font-size:19px;">${escapeHtml(text)}</h2>`;
}

export function emailParagraph(text: string): string {
  return `<p style="margin:0 0 16px;color:${COLORS.text};font-size:14px;line-height:1.5;">${escapeHtml(text)}</p>`;
}

export function emailButton(url: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;">
    <tr>
      <td style="border-radius:8px;background-color:${COLORS.primary};">
        <a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 24px;color:#ffffff;font-size:14px;font-weight:bold;text-decoration:none;border-radius:8px;">${escapeHtml(label)}</a>
      </td>
    </tr>
  </table>`;
}

export function emailMutedNote(text: string): string {
  return `<p style="margin:0;color:${COLORS.muted};font-size:12px;line-height:1.4;">${escapeHtml(text)}</p>`;
}

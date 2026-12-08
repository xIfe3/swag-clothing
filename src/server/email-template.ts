import "server-only";

export function escapeEmailHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

export function buildBrandedEmail({
  subject,
  text,
  html,
}: {
  subject: string;
  text: string;
  html: string;
}) {
  const safeSubject = escapeEmailHtml(subject);
  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  let logoUrl: string | null = null;
  if (configuredSiteUrl) {
    try {
      const siteUrl = new URL(configuredSiteUrl);
      if (siteUrl.protocol === "https:" && !siteUrl.username && !siteUrl.password) {
        logoUrl = new URL(
          "/brand/swag-district-email-logo.jpg",
          siteUrl.origin,
        ).toString();
      }
    } catch (issue) {
      console.error("Email logo URL could not be resolved", issue);
    }
  }
  const brandMark = logoUrl
    ? `<img src="${escapeEmailHtml(logoUrl)}" width="102" height="82" alt="SWAG District" style="display:block;width:102px;height:82px;object-fit:contain;">`
    : `<span style="color:#111311; font-family:'Arial Narrow',Impact,Arial,sans-serif; font-size:27px; font-weight:900; letter-spacing:-1.8px; line-height:1;">SWAG</span><span style="margin-left:10px; padding-left:10px; border-left:2px solid #963b32; color:#782f29; font-family:'DM Sans','Helvetica Neue',Arial,sans-serif; font-size:10px; font-weight:700; letter-spacing:2px;">DISTRICT</span>`;
  const brandedText = [
    "SWAG DISTRICT",
    "DROP ARCHIVE",
    "",
    text.trim(),
    "",
    "SWAG District | Independent Nigerian streetwear",
    "A message from SWAG District.",
  ].join("\n");

  const brandedHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <style>
      @media only screen and (max-width: 620px) {
        .swag-email-outer { padding: 20px 10px !important; }
        .swag-email-content { padding: 26px 20px !important; }
        .swag-email-title { font-size: 27px !important; }
      }
      .swag-email-copy p {
        margin: 0 0 16px;
        color: #242723;
        font-family: "DM Sans", "Helvetica Neue", Arial, sans-serif;
        font-size: 15px;
        line-height: 1.65;
      }
      .swag-email-copy ul {
        margin: 0 0 20px;
        padding-left: 22px;
        color: #242723;
        font-family: "DM Sans", "Helvetica Neue", Arial, sans-serif;
        font-size: 15px;
        line-height: 1.65;
      }
      .swag-email-copy li { padding: 0 0 8px; }
      .swag-email-copy strong { color: #111311; }
      .swag-email-copy a { color: #111311; }
    </style>
  </head>
  <body style="margin:0; padding:0; background:#191b19;">
    <div style="display:none; max-height:0; overflow:hidden; opacity:0; color:transparent;">
      A message from the SWAG team.
    </div>
    <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" bgcolor="#191b19" style="width:100%; border-collapse:collapse; background:#191b19;">
      <tr>
        <td align="center" class="swag-email-outer" style="padding:36px 16px;">
          <table role="presentation" width="600" border="0" cellpadding="0" cellspacing="0" style="width:100%; max-width:600px; border-collapse:collapse;">
            <tr>
              <td bgcolor="#f3f2ed" style="padding:22px 28px; border-bottom:1px solid #d5d2ca; background:#f3f2ed;">
                ${brandMark}
              </td>
            </tr>
            <tr>
              <td class="swag-email-content" bgcolor="#f2efe8" style="padding:34px 32px 28px; border-top:3px solid #963b32; background:#f2efe8;">
                <p style="margin:0 0 12px; color:#782f29; font-family:'Courier New',monospace; font-size:11px; font-weight:700; letter-spacing:1.5px; text-transform:uppercase;">DROP ARCHIVE / SWAG DISTRICT</p>
                <h1 class="swag-email-title" style="margin:0 0 24px; color:#111311; font-family:'Arial Narrow',Impact,Arial,sans-serif; font-size:32px; font-weight:800; letter-spacing:-0.5px; line-height:1.1; text-transform:uppercase;">${safeSubject}</h1>
                <div class="swag-email-copy" style="color:#242723; font-family:'DM Sans','Helvetica Neue',Arial,sans-serif; font-size:15px; line-height:1.65;">
                  ${html}
                </div>
              </td>
            </tr>
            <tr>
              <td bgcolor="#f3f2ed" style="padding:18px 28px; border-top:1px solid #d5d2ca; background:#f3f2ed; color:#53574f; font-family:'DM Sans','Helvetica Neue',Arial,sans-serif; font-size:12px; line-height:1.6;">
                Independent Nigerian streetwear. Made for the next drop.
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px 0; color:#eeede6; font-family:'Courier New',monospace; font-size:10px; line-height:1.6; text-align:center;">
                SWAG DISTRICT | CUSTOMER EMAIL
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return { text: brandedText, html: brandedHtml };
}

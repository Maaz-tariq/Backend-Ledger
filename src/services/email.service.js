require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    console.error('Error connecting to email server:', error);
  } else {
    console.log('Email server is ready to send messages');
  }
});

// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Backend Ledger" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
  } catch (error) {
    console.error('Error sending email:', error);
  }
};


const emailWrapper = (title, accentColor, bodyHtml) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1f2937;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f6f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e5e7eb;">
          <tr>
            <td style="background-color:#111827;padding:20px 28px;border-bottom:4px solid ${accentColor};">
              <span style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">Backend Ledger</span>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background-color:#f9fafb;padding:16px 28px;border-top:1px solid #e5e7eb;font-size:12px;color:#6b7280;line-height:1.5;">
              This is an automated message from Backend Ledger. Please do not reply directly to this email.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

async function sendRegistrationEmail(userEmail, name) {
  const subject = 'Welcome to Backend Ledger!';
  const text = `Hello ${name},

Thank you for registering with Backend Ledger. Your account is now active and ready to use.

If you did not create this account, please contact our support team immediately.

Best regards,
The Backend Ledger Team`;

  const html = emailWrapper(
    subject,
    '#2563eb',
    `
      <h2 style="margin:0 0 12px;font-size:20px;color:#111827;">Welcome to Backend Ledger, ${name}</h2>
      <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#374151;">
        Thank you for registering with Backend Ledger. Your account has been created and is ready to use.
      </p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#6b7280;">
        If you did not sign up for this account, please contact our support team right away.
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">
        Best regards,<br />
        <strong>The Backend Ledger Team</strong>
      </p>
    `
  );

  await sendEmail(userEmail, subject, text, html);
}

async function sentTransactionEmail(userEmail, amount, name, toAccount) {
  const subject = `Transaction Successful: $${amount}`;
  const text = `Hello ${name},

Your transaction has been completed successfully.

Transaction Details:
- Amount: $${amount}
- Recipient Account: ${toAccount}
- Status: Successful

If you did not authorize this transaction, please contact our support team immediately.

Best regards,
The Backend Ledger Team`;

  const html = emailWrapper(
    subject,
    '#16a34a',
    `
      <h2 style="margin:0 0 12px;font-size:20px;color:#111827;">Transaction Successful</h2>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#374151;">
        Hello ${name}, your transfer has been processed successfully.
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:20px;">
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Amount</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#111827;border-bottom:1px solid #e5e7eb;">$${amount}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#6b7280;border-bottom:1px solid #e5e7eb;">Recipient Account</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#111827;border-bottom:1px solid #e5e7eb;">${toAccount}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#6b7280;">Status</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#16a34a;">Successful</td>
        </tr>
      </table>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#6b7280;">
        If you did not authorize this transaction, please contact our support team immediately.
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">
        Best regards,<br />
        <strong>The Backend Ledger Team</strong>
      </p>
    `
  );

  await sendEmail(userEmail, subject, text, html);
}

async function sentTransactionFail(userEmail, amount, name, toAccount, reason = 'We could not complete your request at this time.') {
  const subject = `Transaction Failed: $${amount}`;
  const text = `Hello ${name},

We were unable to process your transaction. No funds have been permanently debited from your account.

Transaction Details:
- Amount: $${amount}
- Recipient Account: ${toAccount}
- Status: Failed
- Reason: ${reason}

Please verify your account balance and details, then try again. If the issue persists, contact our support team.

Best regards,
The Backend Ledger Team`;

  const html = emailWrapper(
    subject,
    '#dc2626',
    `
      <h2 style="margin:0 0 12px;font-size:20px;color:#111827;">Transaction Failed</h2>
      <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#374151;">
        Hello ${name}, we were unable to complete your transaction. No funds have been permanently debited from your account.
      </p>
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:8px;margin-bottom:20px;">
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#7f1d1d;border-bottom:1px solid #fecaca;">Amount</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#111827;border-bottom:1px solid #fecaca;">$${amount}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#7f1d1d;border-bottom:1px solid #fecaca;">Recipient Account</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#111827;border-bottom:1px solid #fecaca;">${toAccount}</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#7f1d1d;border-bottom:1px solid #fecaca;">Status</td>
          <td align="right" style="padding:12px 16px;font-size:14px;font-weight:600;color:#dc2626;">Failed</td>
        </tr>
        <tr>
          <td style="padding:12px 16px;font-size:14px;color:#7f1d1d;">Reason</td>
          <td align="right" style="padding:12px 16px;font-size:14px;color:#374151;">${reason}</td>
        </tr>
      </table>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#6b7280;">
        Please verify your account balance and recipient details, then try again. If the issue persists, contact our support team.
      </p>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#374151;">
        Best regards,<br />
        <strong>The Backend Ledger Team</strong>
      </p>
    `
  );

  await sendEmail(userEmail, subject, text, html);
}


module.exports = {sendRegistrationEmail, sentTransactionEmail, sentTransactionFail};
'use strict';

const env = require('../config/env');

function isConfigured() {
  return Boolean(env.email.serviceId && env.email.templateId && env.email.publicKey);
}

/**
 * Send a one-time code through the EmailJS REST API.
 *
 * EmailJS is used from the server exactly like the browser SDK does it: POST
 * service_id / template_id / user_id (the public key) / accessToken (the
 * private key) / template_params. No npm package is needed.
 *
 * This function never throws: a flaky email provider must not roll back a
 * registration that already committed. The caller reports `email_sent: false`
 * and the user can request a new code.
 *
 * Template variables sent (use whichever your template needs):
 *   {{to_email}} {{email}} {{user_email}} {{passcode}} {{otp}} {{code}}
 *   {{app_name}} {{purpose}} {{expiry_minutes}} {{message}}
 */
async function sendOtpEmail({
  to,
  code,
  purpose = 'email_verification',
  expiresInMinutes = env.otp.emailTtlMinutes,
}) {
  const label = purpose.replace(/_/g, ' ');

  if (env.otp.testCode) {
    console.log(`[emailjs] test mode: ${purpose} code for ${to} is ${code}`);
    return { delivered: false, reason: 'test_mode' };
  }

  if (!isConfigured()) {
    if (env.isProduction) {
      console.error('[emailjs] EMAILJS_* is not configured; cannot deliver codes.');
      return { delivered: false, reason: 'not_configured' };
    }
    console.warn(`[emailjs] not configured — ${purpose} code for ${to}: ${code}`);
    return { delivered: false, reason: 'console_fallback' };
  }
  const templateParams = {
    to_email: to,
    email: to,
    user_email: to,
    reply_to: to,
    passcode: code,
    otp: code,
    code,
    app_name: 'HireATech',
    purpose: label,
    expiry_minutes: expiresInMinutes,
    message: `Your HireATech ${label} code is ${code}. It expires in ${expiresInMinutes} minutes.`,
  };

  const payload = {
    service_id: env.email.serviceId,
    template_id: env.email.templateId,
    user_id: env.email.publicKey,
    template_params: templateParams,
    ...(env.email.privateKey ? { accessToken: env.email.privateKey } : {}),
  };

  try {
    const response = await fetch(env.email.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();
    if (!response.ok) {
      console.error(`[emailjs] send failed (${response.status}): ${text}`);
      if (!env.isProduction && env.otp.printToConsole) {
        console.warn(`[emailjs] fallback — ${purpose} code for ${to}: ${code}`);
      }
      return { delivered: false, reason: `http_${response.status}` };
    }
    return { delivered: true, reason: 'sent' };
  } catch (error) {
    console.error('[emailjs] send failed:', error.message);
    if (!env.isProduction && env.otp.printToConsole) {
      console.warn(`[emailjs] fallback — ${purpose} code for ${to}: ${code}`);
    }
    return { delivered: false, reason: 'network_error' };
  }
}

module.exports = { sendOtpEmail, isConfigured };

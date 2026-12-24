const resendEndpoint = "https://api.resend.com/emails";

export const isPasswordResetEmailConfigured = () => Boolean(
  process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.FRONTEND_URL,
);

export const sendPasswordResetEmail = async ({ to, token }) => {
  const configured = isPasswordResetEmailConfigured();
  console.log("[PasswordResetEmail] sendPasswordResetEmail called", {
    hasResendApiKey: Boolean(process.env.RESEND_API_KEY),
    hasEmailFrom: Boolean(process.env.EMAIL_FROM),
    hasFrontendUrl: Boolean(process.env.FRONTEND_URL),
    configured,
  });
  if (!configured) return false;

  const resetLink = `${process.env.FRONTEND_URL.replace(/\/$/, "")}/reset-password/${encodeURIComponent(token)}`;
  try {
    const response = await fetch(resendEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject: "Reset your HireHaat password",
        html: `<p>Use the link below to reset your password. It expires in 15 minutes.</p><p><a href="${resetLink}">Reset password</a></p>`,
      }),
    });

    const rawBody = typeof response.text === "function" ? await response.text() : "";
    let parsedBody = rawBody;
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        // Keep raw text if response is not JSON
      }
    }

    console.log("[PasswordResetEmail] Resend HTTP status:", response.status);
    if (!response.ok) {
      console.error("[PasswordResetEmail] Resend error response:", parsedBody);
    } else {
      console.log("[PasswordResetEmail] Resend success response:", parsedBody);
    }

    return response.ok;
  } catch (error) {
    console.error(
      "[PasswordResetEmail] Network/fetch exception:",
      error?.message || error
    );
    return false;
  }
};

export const sendEmailVerificationEmail = async ({ to, fullName, code }) => {
  const configured = isPasswordResetEmailConfigured();
  console.log("[EmailVerification] sendEmailVerificationEmail called", {
    hasResendApiKey: Boolean(process.env.RESEND_API_KEY),
    hasEmailFrom: Boolean(process.env.EMAIL_FROM),
    hasFrontendUrl: Boolean(process.env.FRONTEND_URL),
    configured,
  });
  if (!configured) return false;

  const safeName = String(fullName || "there").replace(/[<>]/g, "");
  try {
    const response = await fetch(resendEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject: "Your HireHaat Email Verification Code",
        html: `<p>Hi ${safeName},</p><p>Use the 6-digit verification code below to verify your HireHaat email address:</p><p style="font-size:28px;font-weight:800;letter-spacing:6px;padding:12px 18px;background:#fef9c3;border:1px solid #facc15;border-radius:10px;display:inline-block;color:#111111;">${code}</p><p>This code expires in 15 minutes. If you did not request this, you can safely ignore this email.</p>`,
      }),
    });

    const rawBody = typeof response.text === "function" ? await response.text() : "";
    let parsedBody = rawBody;
    if (rawBody) {
      try {
        parsedBody = JSON.parse(rawBody);
      } catch {
        // Keep raw text if response is not JSON
      }
    }

    console.log("[EmailVerification] Resend HTTP status:", response.status);
    if (!response.ok) {
      console.error("[EmailVerification] Resend error response:", parsedBody);
    } else {
      console.log("[EmailVerification] Resend success response:", parsedBody);
    }

    return response.ok;
  } catch (error) {
    console.error(
      "[EmailVerification] Network/fetch exception:",
      error?.message || error
    );
    return false;
  }
};

const resendEndpoint = "https://api.resend.com/emails";

export const isPasswordResetEmailConfigured = () => Boolean(
  process.env.RESEND_API_KEY && process.env.EMAIL_FROM && process.env.FRONTEND_URL,
);

export const sendPasswordResetEmail = async ({ to, token }) => {
  if (!isPasswordResetEmailConfigured()) return false;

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
    return response.ok;
  } catch {
    return false;
  }
};

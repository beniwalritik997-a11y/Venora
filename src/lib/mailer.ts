import nodemailer from "nodemailer";

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

export async function sendEmail(input: SendEmailInput): Promise<{ sent: boolean; mode: "resend" | "smtp" | "console" }> {
  const from = process.env.EMAIL_FROM || "Venora <hello@venora.in>";

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          text: input.text,
        }),
      });
      if (res.ok) return { sent: true, mode: "resend" };
    } catch (err) {
      console.warn("[VENORA Email Resend fallback]", err);
    }
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });
      return { sent: true, mode: "smtp" };
    } catch (err) {
      console.warn("[VENORA Email SMTP fallback]", err);
    }
  }

  console.log(`\n[VENORA DEV EMAIL]\nTo: ${input.to}\nSubject: ${input.subject}\nBody: ${input.text || input.html}\n`);
  return { sent: true, mode: "console" };
}

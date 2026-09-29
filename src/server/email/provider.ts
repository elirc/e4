import { env } from "@/lib/env";

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}) {
  if (!env.EMAIL_PROVIDER_API_KEY) {
    console.info("Email send skipped because EMAIL_PROVIDER_API_KEY is not configured.", input);
    return { id: `dev_${Date.now()}` };
  }

  console.info("Email provider adapter not yet wired to a vendor SDK.", input);
  return { id: `stub_${Date.now()}` };
}

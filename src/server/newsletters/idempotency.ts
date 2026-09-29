export function createNewsletterDeliveryDedupeKey(
  newsletterId: string,
  email: string,
) {
  return `${newsletterId}:${email.trim().toLowerCase()}`;
}

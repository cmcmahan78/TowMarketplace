import Legal from "@/components/Legal";
export const metadata = { title: "Privacy Policy" };
// DRAFT: have an attorney review before launch.
export default function Privacy() {
  return (
    <Legal title="Privacy Policy">
      <h2>What we collect</h2>
      <p>Account details (name, email, phone, company), listing content and photos, messages sent through the site, and basic usage data such as pages viewed. Payment card details are collected and stored by Stripe, not by us.</p>
      <h2>How we use it</h2>
      <p>To run the marketplace, show your listings, connect buyers and sellers, process payments, prevent fraud and spam, and contact you about your account.</p>
      <h2>What buyers see</h2>
      <p>Your listing, city/state and display name are public. Your phone number is shown only to buyers who have unlocked contact on one of your listings.</p>
      <h2>Sharing</h2>
      <p>We don&apos;t sell personal information. We share data with service providers that help us run the site (hosting, payments, email) and when the law requires it.</p>
      <h2>Your choices</h2>
      <p>You can edit or delete your listings at any time. To delete your account, email support@towtruckmarket.com.</p>
    </Legal>
  );
}

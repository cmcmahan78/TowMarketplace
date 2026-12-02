import Legal from "@/components/Legal";
export const metadata = { title: "Terms of Service" };
// DRAFT: have an attorney review before launch.
export default function Terms() {
  return (
    <Legal title="Terms of Service">
      <p>TowTruckMarket (&quot;we&quot;, &quot;us&quot;) runs an online marketplace where people list tow trucks, towing equipment and related items for sale. By using the site you agree to these terms.</p>
      <h2>1. We are a listing venue</h2>
      <p>We are not a party to any sale. We don&apos;t own, inspect or guarantee any vehicle, and we don&apos;t handle payment for vehicles. Buyers and sellers deal directly with each other and are responsible for checking titles, liens, VINs, condition and compliance with DOT and state rules.</p>
      <h2>2. Accounts</h2>
      <p>You must give accurate information and keep your login secure. You are responsible for activity on your account.</p>
      <h2>3. Listings</h2>
      <p>Listings must be accurate, for items you have the right to sell, and include real photos. Stolen vehicles, salvage-title vehicles described as clean, misleading prices, duplicate listings and off-topic items are not allowed. We may edit, hide or remove listings that break these rules without a refund.</p>
      <h2>4. Fees</h2>
      <p>Sellers pay a fee to publish a listing for a set period, and may pay for optional placement upgrades (Hot Listing and Top of Search). Dealers may subscribe monthly. Buyers pay a fee to unlock contact with a seller. All fees are shown before purchase and processed by Stripe. See our Refund Policy.</p>
      <h2>5. Placement</h2>
      <p>Paid upgrades change where a listing appears in search for the period bought. They don&apos;t guarantee views, inquiries or a sale.</p>
      <h2>6. Conduct</h2>
      <p>No spam, harassment, scraping, or using the messaging system to advertise other services.</p>
      <h2>7. Disclaimers and limits</h2>
      <p>The service is provided &quot;as is&quot;. To the fullest extent the law allows, our total liability is limited to the greater of what you paid us in the prior 12 months or US $100.</p>
      <h2>8. Changes</h2>
      <p>We may update these terms. Continued use after an update means you accept it.</p>
      <h2>Contact</h2>
      <p>support@towtruckmarket.com</p>
    </Legal>
  );
}

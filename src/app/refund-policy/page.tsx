import Legal from "@/components/Legal";
export const metadata = { title: "Refund Policy" };
// DRAFT: have an attorney review before launch.
export default function Refunds() {
  return (
    <Legal title="Refund Policy">
      <p>This policy covers fees paid to TowTruckMarket. It does not cover money exchanged between buyers and sellers for a vehicle.</p>
      <h2>Listing fees and boosts</h2>
      <p>The service is delivered as soon as a listing or boost goes live, so these fees are non-refundable once published. Listings removed for breaking our Terms are not refunded.</p>
      <h2>Contact unlock fees</h2>
      <p>Access is granted immediately, so unlock fees are non-refundable.</p>
      <h2>Dealer membership</h2>
      <p>You can cancel anytime. Your membership stays active until the end of the period you paid for. Partial months aren&apos;t refunded.</p>
      <h2>Billing errors</h2>
      <p>If you were charged twice or something didn&apos;t work on our end, email support@towtruckmarket.com and we&apos;ll make it right. Please contact us before filing a chargeback.</p>
    </Legal>
  );
}

import PaymentsClient from "@/components/payments/PaymentsClient";

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ billId?: string }>;
}) {
  const { billId } = await searchParams;
  return <PaymentsClient initialBillId={billId} />;
}

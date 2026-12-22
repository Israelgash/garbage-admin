import MessagesClient from "@/components/messages/MessagesClient";

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ customerId?: string; batchId?: string }>;
}) {
  const { customerId, batchId } = await searchParams;
  return <MessagesClient initialCustomerId={customerId} initialBatchId={batchId} />;
}

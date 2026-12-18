"use client";

import { useDemo } from "@/lib/demo/demo-store";
import { CustomersDemoView } from "@/components/elcolonia/customers-view";
import ContactsPage from "../contacts/page";

export default function CustomersPage() {
  const { isDemo } = useDemo();
  return isDemo ? <CustomersDemoView /> : <ContactsPage />;
}

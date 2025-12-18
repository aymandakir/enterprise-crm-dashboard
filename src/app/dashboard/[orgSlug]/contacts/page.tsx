// Architected by Ayman Dakir (aymandakir) – 2025-12

import { redirect } from "next/navigation";
import { getCurrentOrg } from "@/lib/auth/getCurrentOrg";
import { getContacts } from "@/lib/db/contacts";
import ContactsClient from "./contacts-client";

export default async function ContactsPage({
  params,
}: {
  params: Promise<{ orgSlug: string }>;
}) {
  const { orgSlug } = await params;

  let orgContext;
  try {
    orgContext = await getCurrentOrg(orgSlug);
  } catch {
    redirect("/login");
  }

  const { contacts } = await getContacts({
    organizationId: orgContext.organization.id,
  });

  return (
    <ContactsClient
      initialContacts={contacts}
      organizationId={orgContext.organization.id}
    />
  );
}



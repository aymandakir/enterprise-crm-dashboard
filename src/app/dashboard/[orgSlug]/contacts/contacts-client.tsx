"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState, useEffect } from "react";
import { Plus, Search, Building2, Users } from "lucide-react";
import { createClientSupabaseClient } from "@/lib/supabase/client";
import type { Contact } from "@/lib/validation/v2";
import { EmptyState } from "@/components/ui/empty-state";

interface ContactsClientProps {
  initialContacts: Contact[];
  organizationId: string;
}

export default function ContactsClient({
  initialContacts,
  organizationId,
}: ContactsClientProps) {
  const [contacts, setContacts] = useState(initialContacts);
  const [searchQuery, setSearchQuery] = useState("");

  // Subscribe to realtime updates
  useEffect(() => {
    const supabase = createClientSupabaseClient();
    const channel = supabase
      .channel("contacts-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "contacts",
          filter: `organization_id=eq.${organizationId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setContacts((prev) => [...prev, payload.new as Contact]);
          } else if (payload.eventType === "UPDATE") {
            setContacts((prev) =>
              prev.map((c) => (c.id === payload.new.id ? payload.new as Contact : c))
            );
          } else if (payload.eventType === "DELETE") {
            setContacts((prev) => prev.filter((c) => c.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organizationId]);

  const filteredContacts = contacts.filter((contact) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      contact.first_name.toLowerCase().includes(query) ||
      contact.last_name.toLowerCase().includes(query) ||
      contact.email?.toLowerCase().includes(query) ||
      contact.job_title?.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tighter text-card-foreground">
              Contacts
            </h1>
            <p className="mt-1 text-muted-foreground leading-relaxed">
              Manage your contacts and relationships
            </p>
          </div>
          <button
            onClick={() => {
              // TODO: Open add contact dialog
            }}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            aria-label="Add new contact"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Contact
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-border/50 bg-background/50 pl-10 pr-4 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
            aria-label="Search contacts"
          />
        </div>
      </div>

      {/* Contacts Table */}
      {filteredContacts.length === 0 ? (
        <EmptyState
          icon={Users}
          title={searchQuery ? "No contacts found" : "No contacts yet"}
          description={
            searchQuery
              ? "Try adjusting your search terms to find contacts."
              : "Create your first contact to start building your network and tracking relationships."
          }
          action={
            !searchQuery
              ? {
                  label: "Add Contact",
                  onClick: () => {
                    // TODO: Open add contact dialog
                  },
                }
              : undefined
          }
        />
      ) : (
        <div className="rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm">
          <div className="overflow-x-auto">
            <table className="w-full" role="table" aria-label="Contacts table">
              <thead>
                <tr className="border-b border-border/50 bg-muted/30">
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground" scope="col">
                    Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground" scope="col">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground" scope="col">
                    Job Title
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground" scope="col">
                    Company
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    className="border-b border-border/30 transition-all duration-150 hover:bg-accent-soft/30 focus-within:bg-accent-soft/30 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2"
                    tabIndex={0}
                    role="row"
                    aria-label={`Contact: ${contact.first_name} ${contact.last_name}, ${contact.email || "no email"}, ${contact.job_title || "no title"}`}
                  >
                    <td className="px-6 py-4 text-sm font-medium text-card-foreground" role="gridcell">
                      {contact.first_name} {contact.last_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground" role="gridcell">
                      {contact.email ? (
                        <a href={`mailto:${contact.email}`} className="hover:text-primary hover:underline transition-colors">
                          {contact.email}
                        </a>
                      ) : (
                        "-"
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground" role="gridcell">
                      {contact.job_title || "-"}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground" role="gridcell">
                      {contact.company_id ? (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" aria-hidden="true" />
                          Company
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}



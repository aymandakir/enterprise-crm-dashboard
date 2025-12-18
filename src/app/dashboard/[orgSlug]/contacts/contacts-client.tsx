"use client";

// Architected by Ayman Dakir (aymandakir) – 2025-12

import { useState } from "react";
import { Plus, Search, Building2 } from "lucide-react";
import { createClientSupabaseClient } from "@/lib/supabase/client";
import type { Contact } from "@/lib/validation/v2";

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
  useState(() => {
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
  });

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
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 hover:shadow-md hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            Add Contact
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search contacts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-border/50 bg-background/50 pl-10 pr-4 py-2 text-sm backdrop-blur-sm transition-all duration-150 focus:border-accent/50 focus:outline-none focus:ring-2 focus:ring-accent/20"
          />
        </div>
      </div>

      {/* Contacts Table */}
      <div className="rounded-xl border border-border/50 bg-card/80 shadow-sm backdrop-blur-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/50 bg-muted/30">
                <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                  Job Title
                </th>
                <th className="px-6 py-3 text-left text-sm font-medium tracking-tight text-muted-foreground">
                  Company
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-12 text-center text-sm text-muted-foreground">
                    {searchQuery ? "No contacts found matching your search." : "No contacts yet. Add your first contact to get started."}
                  </td>
                </tr>
              ) : (
                filteredContacts.map((contact) => (
                  <tr
                    key={contact.id}
                    className="border-b border-border/30 transition-all duration-150 hover:bg-accent-soft/30"
                  >
                    <td className="px-6 py-4 text-sm font-medium text-card-foreground">
                      {contact.first_name} {contact.last_name}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {contact.email || "-"}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {contact.job_title || "-"}
                    </td>
                    <td className="px-6 py-4 text-sm text-muted-foreground">
                      {contact.company_id ? (
                        <span className="flex items-center gap-1">
                          <Building2 className="h-3 w-3" />
                          Company
                        </span>
                      ) : (
                        "-"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}



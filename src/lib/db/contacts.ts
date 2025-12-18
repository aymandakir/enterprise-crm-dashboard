// Architected by Ayman Dakir (aymandakir) – 2025-12

import { createServerSupabaseClient } from "../supabase/server";
import type { Contact, CreateContact, UpdateContact } from "../validation/v2";

export interface GetContactsOptions {
  organizationId: string;
  companyId?: string;
  ownerId?: string;
  search?: string;
  limit?: number;
  offset?: number;
}

/**
 * Get contacts for an organization
 */
export async function getContacts(
  options: GetContactsOptions
): Promise<{ contacts: Contact[]; total: number }> {
  const supabase = await createServerSupabaseClient();
  let query = supabase
    .from("contacts")
    .select("*", { count: "exact" })
    .eq("organization_id", options.organizationId)
    .order("updated_at", { ascending: false });

  if (options.companyId) {
    query = query.eq("company_id", options.companyId);
  }

  if (options.ownerId) {
    query = query.eq("owner_id", options.ownerId);
  }

  if (options.search) {
    query = query.or(
      `first_name.ilike.%${options.search}%,last_name.ilike.%${options.search}%,email.ilike.%${options.search}%`
    );
  }

  if (options.limit) {
    query = query.limit(options.limit);
  }

  if (options.offset) {
    query = query.range(
      options.offset,
      options.offset + (options.limit || 100) - 1
    );
  }

  const { data, error, count } = await query;

  if (error) {
    throw new Error(`Failed to fetch contacts: ${error.message}`);
  }

  return {
    contacts: (data || []) as Contact[],
    total: count || 0,
  };
}

/**
 * Get a single contact by ID
 */
export async function getContactById(
  contactId: string,
  organizationId: string
): Promise<Contact | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("*")
    .eq("id", contactId)
    .eq("organization_id", organizationId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch contact: ${error.message}`);
  }

  return data as Contact;
}

/**
 * Create a new contact
 */
export async function createContact(
  data: CreateContact,
  organizationId: string,
  userId: string
): Promise<Contact> {
  const supabase = await createServerSupabaseClient();

  const { data: contact, error } = await supabase
    .from("contacts")
    .insert({
      ...data,
      organization_id: organizationId,
      owner_id: data.owner_id || userId,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to create contact: ${error.message}`);
  }

  // Log activity
  await supabase.from("activities").insert({
    organization_id: organizationId,
    contact_id: contact.id,
    user_id: userId,
    type: "created",
    title: "Contact created",
    description: `Created contact: ${data.first_name} ${data.last_name}`,
  });

  return contact as Contact;
}

/**
 * Update a contact
 */
export async function updateContact(
  id: string,
  data: UpdateContact,
  organizationId: string,
  userId: string
): Promise<Contact> {
  const supabase = await createServerSupabaseClient();

  const { data: contact, error } = await supabase
    .from("contacts")
    .update({
      ...data,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("organization_id", organizationId)
    .select()
    .single();

  if (error) {
    throw new Error(`Failed to update contact: ${error.message}`);
  }

  // Log activity
  await supabase.from("activities").insert({
    organization_id: organizationId,
    contact_id: id,
    user_id: userId,
    type: "updated",
    title: "Contact updated",
    description: "Contact information was updated",
  });

  return contact as Contact;
}

/**
 * Delete a contact
 */
export async function deleteContact(
  contactId: string,
  organizationId: string
): Promise<void> {
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("contacts")
    .delete()
    .eq("id", contactId)
    .eq("organization_id", organizationId);

  if (error) {
    throw new Error(`Failed to delete contact: ${error.message}`);
  }
}



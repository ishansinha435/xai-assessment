'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import type { LeadFormData } from '@/lib/validators/lead-schema';

/**
 * Create a new lead and log the activity
 */
export async function createLead(data: LeadFormData) {
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required');
  }

  // Insert lead
  const { data: newLead, error: insertError } = await supabase
    .from('leads')
    .insert({
      owner_id: user.id,
      full_name: data.full_name,
      email: data.email,
      company: data.company,
      title: data.title || null,
      linkedin_url: data.linkedin_url || null,
      source: data.source || null,
      notes: data.notes || null,
      stage: 'new',
    })
    .select()
    .single();

  if (insertError) throw insertError;
  if (!newLead) throw new Error('Failed to create lead');

  // Log activity
  await supabase.from('activities').insert({
    owner_id: user.id,
    lead_id: newLead.id,
    type: 'lead_created',
    status: 'success',
    payload: {
      source: data.source,
      initial_stage: 'new',
    },
  });

  revalidatePath('/leads');
  return newLead;
}

/**
 * Update lead notes and log the activity
 */
export async function updateLeadNotes(leadId: string, notes: string) {
  const supabase = await createClient();

  // Get current user
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Authentication required');
  }

  // Update notes
  const { error: updateError } = await supabase
    .from('leads')
    .update({ notes })
    .eq('id', leadId);

  if (updateError) throw updateError;

  // Log activity
  await supabase.from('activities').insert({
    owner_id: user.id,
    lead_id: leadId,
    type: 'note_added',
    status: 'success',
    payload: {
      note: notes,
    },
  });

  revalidatePath(`/leads/${leadId}`);
}

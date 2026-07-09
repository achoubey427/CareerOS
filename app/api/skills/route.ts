import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Categories check list
const VALID_CATEGORIES = ['framework', 'language', 'database', 'cloud', 'tool', 'soft_skill', 'leadership'];

// Skill sources check list
const VALID_SOURCES = ['resume_analysis', 'job_match', 'manual', 'tailored_resume'];

/**
 * GET /api/skills
 * Retrieve all skills (active and recommended) for the authenticated user.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { data: skills, error: queryErr } = await supabase
      .from('user_skills')
      .select('*')
      .eq('user_id', user.id)
      .order('name', { ascending: true });

    if (queryErr) {
      console.error('Database Error: Failed to fetch skills', queryErr);
      return NextResponse.json({ success: false, error: queryErr.message }, { status: 500 });
    }

    return NextResponse.json(skills);
  } catch (err: any) {
    console.error('API Error: GET /api/skills', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

/**
 * POST /api/skills
 * Add or upsert a user skill (handles manual adds, claiming recommended gaps, etc.).
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const { name, level, category, skill_source, is_recommended, job_match_id } = body;

    // Validation
    if (!name || typeof name !== 'string' || name.trim() === '') {
      return NextResponse.json({ success: false, error: 'Invalid or missing skill name.' }, { status: 400 });
    }
    const skillName = name.trim();

    if (level === undefined || typeof level !== 'number' || level < 0 || level > 100) {
      return NextResponse.json({ success: false, error: 'Skill level must be an integer between 0 and 100.' }, { status: 400 });
    }

    if (!category || !VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ success: false, error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` }, { status: 400 });
    }

    if (!skill_source || !VALID_SOURCES.includes(skill_source)) {
      return NextResponse.json({ success: false, error: `Invalid skill source. Must be one of: ${VALID_SOURCES.join(', ')}` }, { status: 400 });
    }

    // Upsert skill
    const skillData = {
      user_id: user.id,
      name: skillName,
      level,
      category,
      skill_source,
      is_recommended: !!is_recommended,
      job_match_id: job_match_id || null,
      updated_at: new Date().toISOString()
    };

    const { data: upsertedSkill, error: dbErr } = await supabase
      .from('user_skills')
      .upsert(skillData, { onConflict: 'user_id,name' })
      .select()
      .single();

    if (dbErr) {
      console.error('Database Error: Upsert failed', dbErr);
      return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: upsertedSkill });
  } catch (err: any) {
    console.error('API Error: POST /api/skills', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

/**
 * PUT /api/skills
 * Modify an existing skill record (e.g., updating slider level or shifting category).
 */
export async function PUT(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const { id, level, category, is_recommended, skill_source } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ success: false, error: 'Missing or invalid skill ID.' }, { status: 400 });
    }

    // Prepare updates
    const updates: any = {
      updated_at: new Date().toISOString()
    };

    if (level !== undefined) {
      if (typeof level !== 'number' || level < 0 || level > 100) {
        return NextResponse.json({ success: false, error: 'Level must be between 0 and 100.' }, { status: 400 });
      }
      updates.level = level;
    }

    if (category !== undefined) {
      if (!VALID_CATEGORIES.includes(category)) {
        return NextResponse.json({ success: false, error: 'Invalid category.' }, { status: 400 });
      }
      updates.category = category;
    }

    if (is_recommended !== undefined) {
      updates.is_recommended = !!is_recommended;
    }

    if (skill_source !== undefined) {
      if (!VALID_SOURCES.includes(skill_source)) {
        return NextResponse.json({ success: false, error: 'Invalid skill source.' }, { status: 400 });
      }
      updates.skill_source = skill_source;
    }

    const { data: updatedSkill, error: dbErr } = await supabase
      .from('user_skills')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id) // Security constraint
      .select()
      .single();

    if (dbErr) {
      console.error('Database Error: Update failed', dbErr);
      return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: updatedSkill });
  } catch (err: any) {
    console.error('API Error: PUT /api/skills', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/skills
 * Remove a skill.
 */
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const { id } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ success: false, error: 'Missing or invalid skill ID.' }, { status: 400 });
    }

    const { error: dbErr } = await supabase
      .from('user_skills')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id); // Security constraint

    if (dbErr) {
      console.error('Database Error: Delete failed', dbErr);
      return NextResponse.json({ success: false, error: dbErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('API Error: DELETE /api/skills', err);
    return NextResponse.json({ success: false, error: err.message || 'Server error' }, { status: 500 });
  }
}

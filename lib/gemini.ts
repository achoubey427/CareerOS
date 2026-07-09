
export interface TaskResource {
  title: string;
  provider: string;
  type: 'course' | 'article' | 'documentation' | 'video' | 'book' | 'other';
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  completed_at: string | null;
  priority: 'high' | 'medium' | 'low';
  estimated_time: string;
  related_skills: string[];
  resources: TaskResource[];
  notes: string;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  progress: number;
  type: string;
  estimated_time: string;
  tasks: RoadmapTask[];
}

export interface RoadmapPhase {
  id: string;
  title: string;
  progress: number;
  milestones: RoadmapMilestone[];
}

export interface RoadmapMetadata {
  schema_version: number;
  generated_at: string;
  model: string;
  resume_score: number | null;
  ats_score: number | null;
  career_readiness: number | null;
  resume_analysis_id: string | null;
  job_match_id: string | null;
}

export interface RoadmapJSON {
  schema_version: number;
  metadata: RoadmapMetadata;
  goal: string;
  phases: RoadmapPhase[];
}

// Validation schemas (declarative definitions for run-time check)
export const ROADMAP_SCHEMA = {
  type: 'OBJECT',
  properties: {
    goal: { type: 'STRING', description: 'The overall target job role or career goal' },
    phases: {
      type: 'ARRAY',
      description: 'Exactly 3 to 4 sequential phases to achieve the career goal',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING', description: 'Descriptive title of the phase, e.g. Phase 1: Foundations' },
          milestones: {
            type: 'ARRAY',
            description: '2 to 3 milestones inside this phase',
            items: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING', description: 'Title of the milestone, e.g. Milestone 1.1: Core languages' },
                type: { type: 'STRING', description: 'Milestone type, e.g., learning, experience, certification, application, networking' },
                estimated_time: { type: 'STRING', description: 'E.g., 3 weeks or 1 month' },
                tasks: {
                  type: 'ARRAY',
                  description: '3 to 5 actionable tasks for this milestone',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      title: { type: 'STRING', description: 'Actionable task title' },
                      description: { type: 'STRING', description: 'Brief description of what to do' },
                      priority: { type: 'STRING', description: 'Must be one of: high, medium, low' },
                      estimated_time: { type: 'STRING', description: 'Estimated hours to complete, e.g., 10 hours' },
                      related_skills: { type: 'ARRAY', items: { type: 'STRING' }, description: 'Skills trained by this task' },
                      resources: {
                        type: 'ARRAY',
                        description: '1 to 3 structured educational resources. Avoid direct links/URLs.',
                        items: {
                          type: 'OBJECT',
                          properties: {
                            title: { type: 'STRING', description: 'Resource name or title' },
                            provider: { type: 'STRING', description: 'E.g., Coursera, Udemy, MDN, Official Docs' },
                            type: { type: 'STRING', description: 'One of: course, article, documentation, video, book, other' }
                          },
                          required: ['title', 'provider', 'type']
                        }
                      },
                      notes: { type: 'STRING', description: 'Optional helpful advice or empty string' }
                    },
                    required: ['title', 'description', 'priority', 'estimated_time', 'related_skills', 'resources', 'notes']
                  }
                }
              },
              required: ['title', 'type', 'estimated_time', 'tasks']
            }
          }
        },
        required: ['title', 'milestones']
      }
    }
  },
  required: ['goal', 'phases']
};

export const PHASE_REGEN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    title: { type: 'STRING', description: 'The title of the phase being regenerated' },
    milestones: {
      type: 'ARRAY',
      description: '2 to 3 milestones inside this phase',
      items: {
        type: 'OBJECT',
        properties: {
          title: { type: 'STRING', description: 'Title of the milestone, e.g. Milestone 1.1: Web Design' },
          type: { type: 'STRING', description: 'Milestone type, e.g., learning, experience, certification' },
          estimated_time: { type: 'STRING', description: 'E.g., 3 weeks' },
          tasks: {
            type: 'ARRAY',
            description: '3 to 5 actionable tasks for this milestone',
            items: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING', description: 'Actionable task title' },
                description: { type: 'STRING', description: 'Brief description of what to do' },
                priority: { type: 'STRING', description: 'Must be one of: high, medium, low' },
                estimated_time: { type: 'STRING', description: 'E.g., 10 hours' },
                related_skills: { type: 'ARRAY', items: { type: 'STRING' } },
                resources: {
                  type: 'ARRAY',
                  items: {
                    type: 'OBJECT',
                    properties: {
                      title: { type: 'STRING' },
                      provider: { type: 'STRING' },
                      type: { type: 'STRING' }
                    },
                    required: ['title', 'provider', 'type']
                  }
                },
                notes: { type: 'STRING' }
              },
              required: ['title', 'description', 'priority', 'estimated_time', 'related_skills', 'resources', 'notes']
            }
          }
        },
        required: ['title', 'type', 'estimated_time', 'tasks']
      }
    }
  },
  required: ['title', 'milestones']
};

/**
 * Validate roadmap JSON against schema requirements.
 */
export function validateRoadmapJSON(data: any, isPhaseOnly = false): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Response is not an object'] };
  }

  if (isPhaseOnly) {
    if (typeof data.title !== 'string' || data.title.trim() === '') {
      errors.push('Missing or invalid phase title');
    }
    if (!Array.isArray(data.milestones)) {
      errors.push('milestones must be an array');
    } else {
      validateMilestones(data.milestones, errors);
    }
  } else {
    if (typeof data.goal !== 'string' || data.goal.trim() === '') {
      errors.push('Missing or invalid goal field');
    }
    if (!Array.isArray(data.phases)) {
      errors.push('phases must be an array');
    } else {
      for (let p = 0; p < data.phases.length; p++) {
        const phase = data.phases[p];
        if (!phase || typeof phase !== 'object') {
          errors.push(`Phase at index ${p} is invalid`);
          continue;
        }
        if (typeof phase.title !== 'string' || phase.title.trim() === '') {
          errors.push(`Phase at index ${p} has missing/invalid title`);
        }
        if (!Array.isArray(phase.milestones)) {
          errors.push(`Phase at index ${p} milestones must be an array`);
        } else {
          validateMilestones(phase.milestones, errors, `Phase ${p}`);
        }
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateMilestones(milestones: any[], errors: string[], pathPrefix = '') {
  for (let m = 0; m < milestones.length; m++) {
    const ms = milestones[m];
    if (!ms || typeof ms !== 'object') {
      errors.push(`${pathPrefix} Milestone at index ${m} is invalid`);
      continue;
    }
    if (typeof ms.title !== 'string' || ms.title.trim() === '') {
      errors.push(`${pathPrefix} Milestone at index ${m} has missing/invalid title`);
    }
    if (typeof ms.type !== 'string' || ms.type.trim() === '') {
      errors.push(`${pathPrefix} Milestone at index ${m} has missing/invalid type`);
    }
    if (typeof ms.estimated_time !== 'string' || ms.estimated_time.trim() === '') {
      errors.push(`${pathPrefix} Milestone at index ${m} has missing/invalid estimated_time`);
    }
    if (!Array.isArray(ms.tasks)) {
      errors.push(`${pathPrefix} Milestone at index ${m} tasks must be an array`);
    } else {
      validateTasks(ms.tasks, errors, `${pathPrefix} Milestone ${m}`);
    }
  }
}

function validateTasks(tasks: any[], errors: string[], pathPrefix = '') {
  const validPriorities = ['high', 'medium', 'low'];
  const validResourceTypes = ['course', 'article', 'documentation', 'video', 'book', 'other'];

  for (let t = 0; t < tasks.length; t++) {
    const task = tasks[t];
    if (!task || typeof task !== 'object') {
      errors.push(`${pathPrefix} Task at index ${t} is invalid`);
      continue;
    }
    if (typeof task.title !== 'string' || task.title.trim() === '') {
      errors.push(`${pathPrefix} Task at index ${t} has missing/invalid title`);
    }
    if (typeof task.description !== 'string' || task.description.trim() === '') {
      errors.push(`${pathPrefix} Task at index ${t} has missing/invalid description`);
    }
    if (!validPriorities.includes(task.priority)) {
      errors.push(`${pathPrefix} Task at index ${t} has invalid priority: "${task.priority}". Must be one of: high, medium, low`);
    }
    if (typeof task.estimated_time !== 'string' || task.estimated_time.trim() === '') {
      errors.push(`${pathPrefix} Task at index ${t} has missing/invalid estimated_time`);
    }
    if (!Array.isArray(task.related_skills)) {
      errors.push(`${pathPrefix} Task at index ${t} related_skills must be an array`);
    }
    if (!Array.isArray(task.resources)) {
      errors.push(`${pathPrefix} Task at index ${t} resources must be an array`);
    } else {
      for (let r = 0; r < task.resources.length; r++) {
        const res = task.resources[r];
        if (!res || typeof res !== 'object') {
          errors.push(`${pathPrefix} Task ${t} resource at index ${r} is invalid`);
          continue;
        }
        if (typeof res.title !== 'string' || res.title.trim() === '') {
          errors.push(`${pathPrefix} Task ${t} resource at index ${r} has missing/invalid title`);
        }
        if (typeof res.provider !== 'string' || res.provider.trim() === '') {
          errors.push(`${pathPrefix} Task ${t} resource at index ${r} has missing/invalid provider`);
        }
        if (!validResourceTypes.includes(res.type)) {
          errors.push(`${pathPrefix} Task ${t} resource at index ${r} has invalid type: "${res.type}". Must be one of: ${validResourceTypes.join(', ')}`);
        }
      }
    }
  }
}

/**
 * Call the Gemini developer REST API with strict JSON formatting schemas and retry capability.
 */
export async function callGemini(
  systemInstruction: string,
  userPrompt: string,
  schema: any,
  isPhaseOnly = false
): Promise<any> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined in environment variables.');
  }

  const model = 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  let attempts = 0;
  const maxAttempts = 2; // initial + 1 retry
  let lastErrorMsg = '';
  let activePrompt = userPrompt;

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: activePrompt
              }
            ]
          }
        ],
        systemInstruction: {
          parts: [
            {
              text: systemInstruction
            }
          ]
        },
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: schema
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API returned status ${response.status}: ${errorText}`);
      }

      const responseData = await response.json();
      if (!responseData.candidates || responseData.candidates.length === 0) {
        throw new Error('Gemini API returned no candidates.');
      }

      const textResponse = responseData.candidates[0]?.content?.parts?.[0]?.text;
      if (!textResponse) {
        throw new Error('Gemini API returned empty text response.');
      }

      let parsedData;
      try {
        parsedData = JSON.parse(textResponse);
      } catch (parseErr: any) {
        throw new Error(`JSON parsing failed: ${parseErr.message}`);
      }

      // Check schemas
      const validation = validateRoadmapJSON(parsedData, isPhaseOnly);
      if (!validation.valid) {
        throw new Error(`JSON Schema validation failed: ${validation.errors.join('; ')}`);
      }

      // Success
      return parsedData;

    } catch (err: any) {
      console.warn(`Gemini Generation Attempt ${attempts} failed: ${err.message}`);
      lastErrorMsg = err.message;
      if (attempts < maxAttempts) {
        // Prepare retry prompt appending the error message
        activePrompt = `${userPrompt}\n\n[WARNING] Your previous response failed validation with error: "${err.message}". Please strictly correct all schema errors and return valid JSON matching the exact schema definition.`;
      }
    }
  }

  throw new Error(`Gemini Roadmap Generation failed after ${maxAttempts} attempts. Last error: ${lastErrorMsg}`);
}

/**
 * Recalculate milestone, phase, and overall progress levels in-place on the roadmap JSON.
 */
export function recalculateRoadmapProgress(roadmap: RoadmapJSON): void {
  let totalPhases = roadmap.phases.length;
  let sumPhaseProgress = 0;

  for (let p = 0; p < totalPhases; p++) {
    const phase = roadmap.phases[p];
    let totalMilestones = phase.milestones.length;
    let sumMilestoneProgress = 0;

    for (let m = 0; m < totalMilestones; m++) {
      const milestone = phase.milestones[m];
      let totalTasks = milestone.tasks.length;
      let completedTasks = milestone.tasks.filter((t) => t.completed).length;

      // Rule: If total tasks in milestone is 0, progress defaults to 100%
      milestone.progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 100;
      sumMilestoneProgress += milestone.progress;
    }

    // Rule: If total milestones in phase is 0, progress defaults to 100%
    phase.progress = totalMilestones > 0 ? Math.round(sumMilestoneProgress / totalMilestones) : 100;
    sumPhaseProgress += phase.progress;
  }

  // Rule: If total phases is 0, progress defaults to 0%
  // The overall roadmap progress_percentage is updated in the database from this calculation
}

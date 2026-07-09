import { type SupabaseClient } from '@supabase/supabase-js';
import { buildCareerContext } from './context';

export interface TrendPoint {
  date: string;
  value: number;
}

export interface KPIStats {
  current: number;
  previous: number;
  diff: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'neutral';
  sparkline: number[];
}

export interface AnalyticsData {
  lastUpdated: string;
  isDevelopment: boolean;
  hasEnoughData: boolean;
  kpis: {
    resumeScore: KPIStats;
    atsScore: KPIStats;
    careerReadiness: KPIStats;
    roadmapProgress: KPIStats;
    activeSkills: KPIStats;
    applicationsCount: KPIStats;
    interviewsCompleted: KPIStats;
  };
  trends: {
    resume: TrendPoint[];
    ats: TrendPoint[];
    careerReadiness: TrendPoint[];
    roadmap: TrendPoint[];
    skills: TrendPoint[];
    applications: TrendPoint[];
    interviews: TrendPoint[];
  };
  funnel: {
    wishlist: number;
    applied: number;
    interviewing: number;
    offers: number;
    rejected: number;
  };
  interviews: {
    completed: number;
    averageScore: number;
    passRate: number;
    types: {
      technical: number;
      behavioral: number;
      systemDesign: number;
      general: number;
    };
  };
  productivity: {
    weeklyActivity: { label: string; count: number }[];
    monthlyActivity: { label: string; count: number }[];
    completedMilestones: number;
    applicationVelocity: number; // apps per week
  };
  insights: string[];
}

/**
 * Capture or update today's snapshot of metrics for the user in the database.
 */
export async function captureDailySnapshot(supabase: SupabaseClient, userId: string): Promise<any> {
  const context = await buildCareerContext(supabase, userId);
  
  // Fetch completed interviews count
  const { count: interviewsCount } = await supabase
    .from('interview_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'completed');

  const todayStr = new Date().toISOString().split('T')[0];

  const snapshot = {
    user_id: userId,
    snapshot_date: todayStr,
    resume_score: context.metrics.resumeScore ?? 0,
    ats_score: context.metrics.atsScore ?? 0,
    career_readiness: context.metrics.careerReadiness,
    roadmap_progress: context.metrics.roadmapProgress,
    active_skills: context.metrics.activeSkillsCount,
    applications_count: context.metrics.totalApplications,
    interviews_completed: interviewsCount ?? 0,
    updated_at: new Date().toISOString()
  };

  const { data, error } = await supabase
    .from('analytics_snapshots')
    .upsert(snapshot, {
      onConflict: 'user_id,snapshot_date'
    })
    .select()
    .maybeSingle();

  if (error) {
    console.error('Error capturing daily snapshot:', error);
  }
  return data;
}

/**
 * Seeds a 30-day historical progression of snapshots.
 * ONLY runs in development mode.
 */
export async function checkAndSeedSnapshots(supabase: SupabaseClient, userId: string): Promise<void> {
  const isDev = process.env.NODE_ENV === 'development';
  if (!isDev) {
    return; // Safety block: do not seed in production
  }

  // Check if snapshots exist
  const { data: existing, error } = await supabase
    .from('analytics_snapshots')
    .select('id')
    .eq('user_id', userId)
    .limit(1);

  if (error) {
    console.error('Error checking existing snapshots:', error);
    return;
  }

  if (existing && existing.length > 0) {
    return; // Already has history
  }

  // Get current live target metrics to scale back from
  const context = await buildCareerContext(supabase, userId);
  const { count: interviewsCount } = await supabase
    .from('interview_sessions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('status', 'completed');

  const targetResume = context.metrics.resumeScore ?? 70;
  const targetAts = context.metrics.atsScore ?? 65;
  const targetReadiness = context.metrics.careerReadiness;
  const targetRoadmap = context.metrics.roadmapProgress;
  const targetSkills = context.metrics.activeSkillsCount;
  const targetApps = context.metrics.totalApplications;
  const targetInterviews = interviewsCount ?? 0;

  const snapshots = [];
  const now = new Date();

  // Create progressive snapshots for the last 30 days
  for (let i = 30; i >= 1; i--) {
    const date = new Date(now);
    date.setDate(now.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Progression ratio: slowly climbs from 0 (30 days ago) to 1 (yesterday)
    const ratio = (30 - i) / 30;
    
    snapshots.push({
      user_id: userId,
      snapshot_date: dateStr,
      resume_score: Math.max(0, Math.round(50 + (targetResume - 50) * ratio)),
      ats_score: Math.max(0, Math.round(40 + (targetAts - 40) * ratio)),
      career_readiness: Math.max(0, Math.round(25 + (targetReadiness - 25) * ratio)),
      roadmap_progress: Math.round(targetRoadmap * ratio),
      active_skills: Math.max(1, Math.round(1 + (targetSkills - 1) * ratio)),
      applications_count: Math.round(targetApps * ratio),
      interviews_completed: Math.round(targetInterviews * ratio),
      created_at: date.toISOString(),
      updated_at: date.toISOString()
    });
  }

  const { error: insertErr } = await supabase
    .from('analytics_snapshots')
    .insert(snapshots);

  if (insertErr) {
    console.error('Error seeding snapshots:', insertErr);
  }
}

function calculateKPI(current: number, previous: number, sparkline: number[]): KPIStats {
  const diff = current - previous;
  const percentageChange = previous > 0 ? Math.round((diff / previous) * 100) : 0;
  const trend = diff > 0 ? 'up' as const : diff < 0 ? 'down' as const : 'neutral' as const;

  return {
    current,
    previous,
    diff,
    percentageChange,
    trend,
    sparkline
  };
}

/**
 * Consolidate all historical analytics trends, KPI deltas, and AI Observations.
 */
export async function getOverallAnalytics(supabase: SupabaseClient, userId: string): Promise<AnalyticsData> {
  // Capture current metrics first
  await captureDailySnapshot(supabase, userId);
  
  // Seed demo metrics if in dev mode and empty
  await checkAndSeedSnapshots(supabase, userId);

  // Fetch all snapshots ordered by date
  const { data: snapshotsData, error } = await supabase
    .from('analytics_snapshots')
    .select('*')
    .eq('user_id', userId)
    .order('snapshot_date', { ascending: true });

  if (error) {
    console.error('Error loading overall analytics snapshots:', error);
  }

  const snapshots = snapshotsData || [];
  const isDev = process.env.NODE_ENV === 'development';
  // In production, require at least 5 snapshots to show trends
  const hasEnoughData = isDev || (snapshots.length >= 5);

  // Get current vs previous snapshot (fallback to oldest or baseline if not enough data)
  const currentSnapshot = snapshots[snapshots.length - 1] || {
    resume_score: 0,
    ats_score: 0,
    career_readiness: 0,
    roadmap_progress: 0,
    active_skills: 0,
    applications_count: 0,
    interviews_completed: 0
  };

  // Previous comparison is ideally 7 days ago, or the oldest snapshot
  const prevIdx = Math.max(0, snapshots.length - 8);
  const prevSnapshot = snapshots[prevIdx] || currentSnapshot;

  // Compile trends
  const resumeTrend: TrendPoint[] = [];
  const atsTrend: TrendPoint[] = [];
  const readinessTrend: TrendPoint[] = [];
  const roadmapTrend: TrendPoint[] = [];
  const skillsTrend: TrendPoint[] = [];
  const appsTrend: TrendPoint[] = [];
  const interviewsTrend: TrendPoint[] = [];

  snapshots.forEach((s) => {
    const formattedDate = new Date(s.snapshot_date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC'
    });
    resumeTrend.push({ date: formattedDate, value: s.resume_score || 0 });
    atsTrend.push({ date: formattedDate, value: s.ats_score || 0 });
    readinessTrend.push({ date: formattedDate, value: s.career_readiness || 0 });
    roadmapTrend.push({ date: formattedDate, value: s.roadmap_progress || 0 });
    skillsTrend.push({ date: formattedDate, value: s.active_skills || 0 });
    appsTrend.push({ date: formattedDate, value: s.applications_count || 0 });
    interviewsTrend.push({ date: formattedDate, value: s.interviews_completed || 0 });
  });

  // Extract sparklines
  const last10 = snapshots.slice(-10);
  const sparklines = {
    resume: last10.map((s) => s.resume_score || 0),
    ats: last10.map((s) => s.ats_score || 0),
    readiness: last10.map((s) => s.career_readiness || 0),
    roadmap: last10.map((s) => s.roadmap_progress || 0),
    skills: last10.map((s) => s.active_skills || 0),
    apps: last10.map((s) => s.applications_count || 0),
    interviews: last10.map((s) => s.interviews_completed || 0)
  };

  // Compile KPIs
  const kpis = {
    resumeScore: calculateKPI(currentSnapshot.resume_score || 0, prevSnapshot.resume_score || 0, sparklines.resume),
    atsScore: calculateKPI(currentSnapshot.ats_score || 0, prevSnapshot.ats_score || 0, sparklines.ats),
    careerReadiness: calculateKPI(currentSnapshot.career_readiness || 0, prevSnapshot.career_readiness || 0, sparklines.readiness),
    roadmapProgress: calculateKPI(currentSnapshot.roadmap_progress || 0, prevSnapshot.roadmap_progress || 0, sparklines.roadmap),
    activeSkills: calculateKPI(currentSnapshot.active_skills || 0, prevSnapshot.active_skills || 0, sparklines.skills),
    applicationsCount: calculateKPI(currentSnapshot.applications_count || 0, prevSnapshot.applications_count || 0, sparklines.apps),
    interviewsCompleted: calculateKPI(currentSnapshot.interviews_completed || 0, prevSnapshot.interviews_completed || 0, sparklines.interviews)
  };

  // Fetch applications for funnel mapping
  const { data: applicationsData } = await supabase
    .from('applications')
    .select('status')
    .eq('user_id', userId);

  const applications = applicationsData || [];

  const funnel = {
    wishlist: 0,
    applied: 0,
    interviewing: 0,
    offers: 0,
    rejected: 0
  };

  applications.forEach((app) => {
    const status = (app.status || '').toLowerCase();
    if (status === 'wishlist' || status === 'preparing') {
      funnel.wishlist++;
    } else if (status === 'applied' || status === 'online assessment (oa)') {
      funnel.applied++;
    } else if (status === 'interview') {
      funnel.interviewing++;
    } else if (status === 'offer' || status === 'accepted') {
      funnel.offers++;
    } else if (status === 'rejected' || status === 'withdrawn') {
      funnel.rejected++;
    }
  });

  // Fetch interview sessions
  const { data: interviewsData } = await supabase
    .from('interview_sessions')
    .select('interview_type, overall_score')
    .eq('user_id', userId)
    .eq('status', 'completed');

  const interviews = interviewsData || [];

  let totalScore = 0;
  let passCount = 0;
  const types = { technical: 0, behavioral: 0, systemDesign: 0, general: 0 };

  interviews.forEach((i) => {
    const score = i.overall_score || 0;
    totalScore += score;
    if (score >= 70) {
      passCount++;
    }
    const type = (i.interview_type || '').toLowerCase();
    if (type === 'technical') types.technical++;
    else if (type === 'behavioral') types.behavioral++;
    else if (type === 'system_design') types.systemDesign++;
    else types.general++;
  });

  const averageScore = interviews.length > 0 ? Math.round(totalScore / interviews.length) : 0;
  const passRate = interviews.length > 0 ? Math.round((passCount / interviews.length) * 100) : 0;

  // Compile productivity analytics (Weekly activity metrics)
  // Group historical milestones completed (1 milestone completed = 1 roadmap progress step)
  // Weekly application velocity = total applications / 4 weeks (assuming 1-month period)
  const applicationVelocity = parseFloat((kpis.applicationsCount.current / 4).toFixed(1));

  const weeklyActivity = [
    { label: 'Week 1', count: snapshots[Math.max(0, snapshots.length - 28)]?.applications_count ?? 0 },
    { label: 'Week 2', count: snapshots[Math.max(0, snapshots.length - 21)]?.applications_count ?? 0 },
    { label: 'Week 3', count: snapshots[Math.max(0, snapshots.length - 14)]?.applications_count ?? 0 },
    { label: 'Week 4', count: currentSnapshot.applications_count }
  ];

  const monthlyActivity = [
    { label: 'Month 1', count: currentSnapshot.applications_count }
  ];

  // Generate dynamic AI Insights strictly from actual metrics comparisons
  const insights: string[] = [];
  if (kpis.resumeScore.diff > 0) {
    insights.push(`Your Resume Score improved by ${kpis.resumeScore.diff} points this period. Consistent optimization is maximizing your profile alignment.`);
  } else if (kpis.resumeScore.current > 85) {
    insights.push(`Your Resume Score is outstanding at ${kpis.resumeScore.current}/100. Focus on boosting ATS scores for niche roles.`);
  } else {
    insights.push(`Your Resume Score remains flat. Consider adding newly acquired technical skills or tailoring sections to improve alignment.`);
  }

  if (kpis.atsScore.diff > 0) {
    insights.push(`ATS Alignment is up by ${kpis.atsScore.diff}% this period due to boosted keyword tailoring.`);
  } else if (kpis.atsScore.current < 60) {
    insights.push(`Warning: ATS Alignment score is currently low (${kpis.atsScore.current}%). Identify missing skills via the ATS Gaps panel to optimize match potential.`);
  }

  if (kpis.activeSkills.diff > 0) {
    insights.push(`Skill growth accelerated with ${kpis.activeSkills.diff} new skills added. Closing these gaps increases your market readiness index.`);
  }

  if (kpis.roadmapProgress.diff > 0) {
    insights.push(`Roadmap milestone completion climbed by ${kpis.roadmapProgress.diff}%. Great progress following your Career Roadmap milestones.`);
  } else if (kpis.roadmapProgress.current > 0 && kpis.roadmapProgress.diff === 0) {
    insights.push(`Roadmap progress is currently static. Dedicate time to complete pending milestones to keep your learning trajectory on track.`);
  }

  if (kpis.interviewsCompleted.current > 0) {
    insights.push(`Completed ${kpis.interviewsCompleted.current} practice interview runs with a pass rate of ${passRate}%. Average session score stands at ${averageScore}/100.`);
  } else {
    insights.push(`No simulator sessions logged yet. Launch the AI Interview Simulator to practice technical and behavioral questions.`);
  }

  return {
    lastUpdated: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    isDevelopment: isDev,
    hasEnoughData,
    kpis,
    trends: {
      resume: resumeTrend,
      ats: atsTrend,
      careerReadiness: readinessTrend,
      roadmap: roadmapTrend,
      skills: skillsTrend,
      applications: appsTrend,
      interviews: interviewsTrend
    },
    funnel,
    interviews: {
      completed: interviews.length,
      averageScore,
      passRate,
      types
    },
    productivity: {
      weeklyActivity,
      monthlyActivity,
      completedMilestones: currentSnapshot.roadmap_progress || 0,
      applicationVelocity
    },
    insights
  };
}

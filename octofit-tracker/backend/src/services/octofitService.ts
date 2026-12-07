import { Activity, Team, User, Workout } from '../models/index.js';
import mongoose from 'mongoose';

function clientError(message: string, status = 400) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw clientError('A valid activity is required');
  }

  const activity = input as { userId?: unknown; teamId?: unknown; type?: unknown; minutes?: unknown };
  if (
    typeof activity.userId !== 'string'
    || typeof activity.teamId !== 'string'
    || typeof activity.type !== 'string'
    || activity.type.trim() === ''
  ) {
    throw clientError('userId, teamId, and type are required');
  }
  if (
    !mongoose.isObjectIdOrHexString(activity.userId)
    || !mongoose.isObjectIdOrHexString(activity.teamId)
  ) {
    throw clientError('userId and teamId must be valid IDs');
  }
  if (typeof activity.minutes !== 'number' || !Number.isFinite(activity.minutes) || activity.minutes < 1) {
    throw clientError('minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(activity.userId).lean(),
    Team.findById(activity.teamId).lean(),
  ]);
  if (!user) throw clientError('User not found', 404);
  if (!team) throw clientError('Team not found', 404);

  return Activity.create({
    user: user._id,
    team: team._id,
    type: activity.type.trim(),
    minutes: activity.minutes,
    points: activity.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!input || typeof input !== 'object') {
    throw clientError('A valid team is required');
  }

  const team = input as { name?: unknown; mascot?: unknown; members?: unknown };
  if (typeof team.name !== 'string' || team.name.trim() === '') {
    throw clientError('Team name is required');
  }
  if (typeof team.mascot !== 'string' || team.mascot.trim() === '') {
    throw clientError('Team mascot is required');
  }

  const members = team.members === undefined ? [] : team.members;
  if (!Array.isArray(members)) {
    throw clientError('Team members must be an array');
  }
  if (members.some((member) => typeof member !== 'string' || !mongoose.isObjectIdOrHexString(member))) {
    throw clientError('Team members must contain valid user IDs');
  }

  const memberIds = [...new Set(members as string[])];
  if (memberIds.length > 0) {
    const existingMemberCount = await User.countDocuments({ _id: { $in: memberIds } });
    if (existingMemberCount !== memberIds.length) {
      throw clientError('One or more team members do not exist', 404);
    }
  }

  return Team.create({
    name: team.name.trim(),
    mascot: team.mascot.trim(),
    members: memberIds,
  });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1 } },
  ]);

  const teamIds = totals.map((entry: { _id: unknown }) => entry._id);
  const teams = await Team.find({ _id: { $in: teamIds } }).lean();
  const teamNames = new Map(
    teams.map((team) => [team._id.toString(), team.name]),
  );

  return totals
    .filter((entry: { _id: mongoose.Types.ObjectId }) => teamNames.has(entry._id.toString()))
    .map((entry: { _id: mongoose.Types.ObjectId; totalPoints: number }, index: number) => ({
      teamName: teamNames.get(entry._id.toString())!,
      totalPoints: entry.totalPoints,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: decodeURIComponent(userEmail) }).lean();
  if (!user) {
    throw clientError('User not found', 404);
  }

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const recentFocus = recentActivity?.type === 'run'
    ? 'endurance'
    : typeof recentActivity?.type === 'string'
      ? recentActivity.type
      : undefined;
  const focus = recentFocus ?? user.fitnessGoal;

  const workout = await Workout.findOne({ focus }).lean();
  if (!workout) {
    return [];
  }

  const reason = recentActivity
    ? `Matches your ${focus} goal and recent ${recentActivity.type} activity`
    : `Matches your ${focus} goal`;

  return [{ ...workout, reason }];
}

export { User };

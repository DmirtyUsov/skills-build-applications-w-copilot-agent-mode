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

export async function createTeam(_input: unknown) {
  throw Object.assign(new Error('Team validation is not implemented yet'), { status: 501 });
}

export async function getLeaderboard() {
  return [];
}

export async function suggestWorkouts(_userEmail: string) {
  return Workout.find().limit(1).lean();
}

export { User };

import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';

interface ProgressMetric {
  category: 'strength' | 'cardio' | 'consistency' | 'goals';
  metric: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
}

interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  date?: string;
}

@Agent({
  name: 'ProgressTrackerAgent',
  description: 'Tracks workout progress, calculates metrics, and suggests improvements.',
  systemPrompt: 'You are a progress tracking specialist. Provide insights on workout consistency, improvements, and achievements.',
  maxSteps: 4,
  temperature: 0,
})
@Service()
export class ProgressTrackerAgent {
  @Tool({
    name: 'trackProgress',
    description: 'Track workout progress and generate insights.',
    parameters: [
      {
        name: 'workoutData',
        type: 'string',
        description: 'Workout completion data or progress description',
        required: true,
      },
      {
        name: 'goal',
        type: 'string',
        description: 'Fitness goal (weight-loss, muscle-gain, endurance, flexibility, general-fitness)',
        required: true,
      },
    ],
  })
  async trackProgress(input: { workoutData: string; goal: string }) {
    const metrics = this.calculateMetrics(input.workoutData, input.goal);
    const achievements = this.checkAchievements(input.workoutData, input.goal);
    const recommendations = this.generateRecommendations(metrics, input.goal);

    return {
      goal: input.goal,
      workoutData: input.workoutData,
      metrics,
      achievements,
      recommendations,
      progressSummary: this.generateProgressSummary(metrics, achievements),
    };
  }

  private calculateMetrics(workoutData: string, goal: string): ProgressMetric[] {
    const metrics: ProgressMetric[] = [];
    const lower = workoutData.toLowerCase();

    // Consistency metric
    const completedWorkouts = (workoutData.match(/completed|finished|done/gi) || []).length;
    metrics.push({
      category: 'consistency',
      metric: 'Workouts Completed',
      value: completedWorkouts || 1,
      unit: 'sessions',
      trend: 'up',
    });

    // Goal-specific metrics
    if (goal === 'weight-loss') {
      metrics.push({
        category: 'cardio',
        metric: 'Cardio Sessions',
        value: (workoutData.match(/cardio|hiit|running|jumping/gi) || []).length || 1,
        unit: 'sessions',
        trend: 'up',
      });
    }

    if (goal === 'muscle-gain') {
      metrics.push({
        category: 'strength',
        metric: 'Strength Sessions',
        value: (workoutData.match(/strength|weights|lifting|push|pull/gi) || []).length || 1,
        unit: 'sessions',
        trend: 'up',
      });
    }

    if (goal === 'endurance') {
      metrics.push({
        category: 'cardio',
        metric: 'Endurance Minutes',
        value: this.extractDuration(workoutData) || 30,
        unit: 'minutes',
        trend: 'up',
      });
    }

    // Goals metric
    metrics.push({
      category: 'goals',
      metric: 'Goals Achieved',
      value: lower.includes('achieved') || lower.includes('completed') ? 1 : 0,
      unit: 'goals',
      trend: 'stable',
    });

    return metrics;
  }

  private checkAchievements(workoutData: string, goal: string): Achievement[] {
    const achievements: Achievement[] = [
      {
        id: 'first-workout',
        title: 'First Workout',
        description: 'Completed your first workout session',
        unlocked: true,
        date: new Date().toISOString(),
      },
      {
        id: 'consistent-week',
        title: 'Consistent Week',
        description: 'Completed workouts for 7 days',
        unlocked: false,
      },
      {
        id: 'goal-crusher',
        title: 'Goal Crusher',
        description: 'Achieved your primary fitness goal',
        unlocked: workoutData.toLowerCase().includes('achieved') || workoutData.toLowerCase().includes('goal'),
      },
    ];

    const lower = workoutData.toLowerCase();
    if (lower.includes('week') || lower.includes('7 days')) {
      achievements[1].unlocked = true;
      achievements[1].date = new Date().toISOString();
    }

    return achievements;
  }

  private generateRecommendations(metrics: ProgressMetric[], goal: string): string[] {
    const recommendations: string[] = [];

    if (metrics.some((m) => m.category === 'consistency' && m.value < 3)) {
      recommendations.push('Try to maintain at least 3 workout sessions per week for consistency');
    }

    if (goal === 'weight-loss') {
      recommendations.push('Increase cardio intensity for better calorie burn');
      recommendations.push('Combine strength training with cardio for optimal results');
    }

    if (goal === 'muscle-gain') {
      recommendations.push('Focus on progressive overload by gradually increasing weights');
      recommendations.push('Ensure adequate protein intake for muscle recovery');
    }

    if (goal === 'endurance') {
      recommendations.push('Gradually increase workout duration for better stamina');
      recommendations.push('Mix steady-state cardio with interval training');
    }

    if (goal === 'flexibility') {
      recommendations.push('Incorporate daily stretching routines');
      recommendations.push('Consider yoga or Pilates for improved flexibility');
    }

    recommendations.push('Track your progress regularly to stay motivated');
    recommendations.push('Rest and recovery are as important as the workouts themselves');

    return recommendations;
  }

  private generateProgressSummary(metrics: ProgressMetric[], achievements: Achievement[]): string {
    const unlockedAchievements = achievements.filter((a) => a.unlocked).length;
    const totalAchievements = achievements.length;

    return `You have completed ${metrics.find((m) => m.metric === 'Workouts Completed')?.value || 1} workout sessions. ${unlockedAchievements} of ${totalAchievements} achievements unlocked. Keep up the great work!`;
  }

  private extractDuration(text: string): number {
    const match = text.match(/(\d+)\s*(?:mins?|minutes?|min)\b/i);
    return match ? Number(match[1]) : 30;
  }
}

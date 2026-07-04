import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';
import type { Exercise } from '../data/fitness-fixtures';
import { exercises } from '../data/fitness-fixtures';

interface WorkoutDay {
  day: number;
  focus: string;
  exercises: {
    exercise: Exercise;
    sets: number;
    reps: string;
    rest: number;
  }[];
  estimatedDuration: number;
  estimatedCalories: number;
  notes: string;
}

@Agent({
  name: 'WorkoutPlannerAgent',
  description: 'Creates realistic workout plans with balanced exercises and progression.',
  systemPrompt: 'You are a workout planning specialist. Create balanced plans with variety, proper rest, and logical progression.',
  maxSteps: 5,
  temperature: 0,
})
@Service()
export class WorkoutPlannerAgent {
  @Tool({
    name: 'createWorkoutPlan',
    description: 'Create a day-by-day workout plan from fitness constraints and goals.',
    parameters: [
      {
        name: 'goal',
        type: 'string',
        description: 'Fitness goal (weight-loss, muscle-gain, endurance, flexibility, general-fitness)',
        required: true,
      },
      {
        name: 'days',
        type: 'number',
        description: 'Number of days to plan',
        required: true,
      },
      {
        name: 'duration',
        type: 'number',
        description: 'Workout duration in minutes per session',
        required: true,
      },
      {
        name: 'equipment',
        type: 'array',
        description: 'Available equipment',
        required: true,
      },
      {
        name: 'fitnessLevel',
        type: 'string',
        description: 'Fitness level (beginner, intermediate, advanced)',
        required: true,
      },
    ],
  })
  async createWorkoutPlan(input: {
    goal: string;
    days: number;
    duration: number;
    equipment: string[];
    fitnessLevel: string;
  }) {
    const days = Math.max(1, Math.min(input.days, 14));
    const filteredExercises = this.filterExercises(input.goal, input.equipment, input.fitnessLevel);

    const workoutPlan: WorkoutDay[] = Array.from({ length: days }, (_, index) => {
      const day = index + 1;
      const focus = this.getDayFocus(day, input.goal);
      const dayExercises = this.selectExercisesForDay(filteredExercises, input.duration, day, input.fitnessLevel);

      return {
        day,
        focus,
        exercises: dayExercises.exercises,
        estimatedDuration: dayExercises.estimatedDuration,
        estimatedCalories: dayExercises.estimatedCalories,
        notes: this.generateDayNotes(day, days, input.goal),
      };
    });

    return {
      goal: input.goal,
      days,
      duration: input.duration,
      equipment: input.equipment,
      fitnessLevel: input.fitnessLevel,
      workoutPlan,
      planSummary: this.calculatePlanSummary(workoutPlan),
      fitnessTips: this.generateFitnessTips(input.goal, input.fitnessLevel),
    };
  }

  private filterExercises(goal: string, equipment: string[], fitnessLevel: string): Exercise[] {
    return exercises.filter((exercise) => {
      // Filter by equipment
      if (equipment.includes('none') && !exercise.equipment.includes('none')) return false;
      if (!equipment.includes('none') && exercise.equipment.includes('none') && !equipment.includes('gym')) {
        // Allow bodyweight if gym access is also available
      }

      // Filter by fitness level
      if (fitnessLevel === 'beginner' && exercise.difficulty === 'advanced') return false;
      if (fitnessLevel === 'intermediate' && exercise.difficulty === 'advanced') return false;

      // Filter by goal
      if (goal === 'weight-loss' && exercise.category === 'flexibility') {
        // Allow flexibility but prioritize cardio/strength
      }
      if (goal === 'muscle-gain' && exercise.category === 'cardio') {
        // Allow cardio but prioritize strength
      }

      return true;
    });
  }

  private selectExercisesForDay(
    filteredExercises: Exercise[],
    targetDuration: number,
    dayNumber: number,
    fitnessLevel: string
  ): {
    exercises: { exercise: Exercise; sets: number; reps: string; rest: number }[];
    estimatedDuration: number;
    estimatedCalories: number;
  } {
    const numExercises = Math.max(3, Math.floor(targetDuration / 10));
    const selectedExercises = [];

    for (let i = 0; i < numExercises; i++) {
      const exercise = filteredExercises[(dayNumber + i) % filteredExercises.length];
      if (exercise) {
        const sets = this.calculateSets(fitnessLevel);
        const reps = this.calculateReps(exercise, fitnessLevel);
        const rest = this.calculateRest(exercise.category, fitnessLevel);

        selectedExercises.push({
          exercise,
          sets,
          reps,
          rest,
        });
      }
    }

    const estimatedDuration = selectedExercises.reduce(
      (sum, item) => sum + item.exercise.duration * item.sets + item.rest * (item.sets - 1),
      0
    );

    const estimatedCalories = selectedExercises.reduce(
      (sum, item) => sum + item.exercise.caloriesPerMinute * item.exercise.duration * item.sets,
      0
    );

    return { exercises: selectedExercises, estimatedDuration, estimatedCalories };
  }

  private getDayFocus(day: number, goal: string): string {
    const focuses: Record<string, string[]> = {
      'weight-loss': ['Full Body HIIT', 'Cardio Focus', 'Strength Circuit', 'Active Recovery', 'Full Body HIIT', 'Cardio Focus', 'Active Recovery'],
      'muscle-gain': ['Upper Body', 'Lower Body', 'Full Body', 'Upper Body', 'Lower Body', 'Full Body', 'Rest Day'],
      'endurance': ['Cardio Intervals', 'Steady State', 'HIIT', 'Cardio Intervals', 'Steady State', 'Long Duration', 'Active Recovery'],
      'flexibility': ['Full Body Stretch', 'Yoga Flow', 'Mobility Work', 'Full Body Stretch', 'Yoga Flow', 'Mobility Work', 'Rest Day'],
      'general-fitness': ['Full Body', 'Cardio + Core', 'Strength Focus', 'Active Recovery', 'Full Body', 'Cardio + Core', 'Rest Day'],
    };

    return focuses[goal]?.[(day - 1) % focuses[goal].length] || 'Full Body';
  }

  private calculateSets(fitnessLevel: string): number {
    if (fitnessLevel === 'beginner') return 2;
    if (fitnessLevel === 'intermediate') return 3;
    return 4;
  }

  private calculateReps(exercise: Exercise, fitnessLevel: string): string {
    if (exercise.category === 'cardio') {
      return '30-60 sec';
    }
    if (fitnessLevel === 'beginner') return '8-12';
    if (fitnessLevel === 'intermediate') return '10-15';
    return '12-20';
  }

  private calculateRest(category: string, fitnessLevel: string): number {
    if (category === 'cardio') return 30;
    if (fitnessLevel === 'beginner') return 90;
    if (fitnessLevel === 'intermediate') return 60;
    return 45;
  }

  private generateDayNotes(day: number, totalDays: number, goal: string): string {
    if (day === 1) {
      return 'Start with proper warm-up. Focus on form over intensity.';
    }
    if (day === totalDays) {
      return 'Final workout of the cycle. Cool down properly and track progress.';
    }
    if (day % 3 === 0) {
      return 'Active recovery day. Focus on mobility and flexibility.';
    }
    return 'Maintain consistent pace. Stay hydrated throughout.';
  }

  private calculatePlanSummary(workoutPlan: WorkoutDay[]) {
    const totalDuration = workoutPlan.reduce((sum, day) => sum + day.estimatedDuration, 0);
    const totalCalories = workoutPlan.reduce((sum, day) => sum + day.estimatedCalories, 0);
    const totalExercises = workoutPlan.reduce((sum, day) => sum + day.exercises.length, 0);

    return {
      totalEstimatedDuration: totalDuration,
      totalEstimatedCalories: totalCalories,
      totalExercises,
      avgExercisesPerDay: Math.round(totalExercises / workoutPlan.length),
      avgDurationPerDay: Math.round(totalDuration / workoutPlan.length),
    };
  }

  private generateFitnessTips(goal: string, fitnessLevel: string): string[] {
    const tips: string[] = [
      'Always warm up before workouts and cool down after',
      'Stay hydrated throughout your workout',
      'Listen to your body and rest when needed',
      'Progress gradually to avoid injury',
      'Track your progress to stay motivated',
    ];

    if (goal === 'weight-loss') {
      tips.push('Combine workouts with proper nutrition for best results');
      tips.push('High-intensity intervals maximize calorie burn');
    }

    if (goal === 'muscle-gain') {
      tips.push('Progressive overload is key for muscle growth');
      tips.push('Ensure adequate protein intake for recovery');
    }

    if (fitnessLevel === 'beginner') {
      tips.push('Focus on proper form before increasing intensity');
      tips.push('Start with lighter weights and shorter durations');
    }

    return tips;
  }
}

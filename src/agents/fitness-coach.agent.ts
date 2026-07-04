import { Service } from '@hazeljs/core';
import { Agent, Delegate } from '@hazeljs/agent';

@Agent({
  name: 'FitnessCoachAgent',
  description: 'Coordinates fitness intake, exercise search, workout planning, and progress tracking.',
  systemPrompt: 'You are the fitness coach orchestrator. Extract constraints, retrieve exercises, build workout plans, and track progress.',
  maxSteps: 8,
  temperature: 0,
})
@Service()
export class FitnessCoachAgent {
  @Delegate({
    agent: 'FitnessIntakeAgent',
    description: 'Extract goals, fitness level, equipment, and preferences from a user request.',
    inputField: 'input',
  })
  async analyzeFitnessRequest(input: string): Promise<string> {
    return '';
  }

  @Delegate({
    agent: 'ExerciseSearchAgent',
    description: 'Retrieve exercises based on goals, muscle groups, and equipment.',
    inputField: 'input',
  })
  async getExercises(input: string): Promise<string> {
    return '';
  }

  @Delegate({
    agent: 'WorkoutPlannerAgent',
    description: 'Build a workout plan from the user request.',
    inputField: 'input',
  })
  async buildWorkoutPlan(input: string): Promise<string> {
    return '';
  }

  @Delegate({
    agent: 'ProgressTrackerAgent',
    description: 'Track progress and provide recommendations.',
    inputField: 'input',
  })
  async trackProgress(input: string): Promise<string> {
    return '';
  }
}

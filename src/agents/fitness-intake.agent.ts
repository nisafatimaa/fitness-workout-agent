import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';

@Agent({
  name: 'FitnessIntakeAgent',
  description: 'Extracts fitness goals, fitness level, equipment availability, workout duration, and preferences.',
  systemPrompt: 'You are a fitness intake specialist. Extract the user profile before any workout plan is created.',
  maxSteps: 4,
  temperature: 0,
})
@Service()
export class FitnessIntakeAgent {
  @Tool({
    name: 'extractFitnessProfile',
    description: 'Extract structured fitness planning information from a user request.',
    parameters: [
      {
        name: 'message',
        type: 'string',
        description: 'The raw user request',
        required: true,
      },
      {
        name: 'userId',
        type: 'string',
        description: 'User id when available',
        required: false,
      },
    ],
  })
  async extractFitnessProfile(input: { message: string; userId?: string }) {
    const message = input.message;
    const goal = this.extractGoal(message);
    const fitnessLevel = this.extractFitnessLevel(message);
    const equipment = this.extractEquipment(message);
    const duration = this.extractDuration(message);
    const days = this.extractDays(message);
    const muscleGroups = this.extractMuscleGroups(message);

    return {
      userId: input.userId ?? 'fitness-user-demo',
      goal,
      fitnessLevel,
      equipment,
      duration,
      days,
      muscleGroups,
      preferences: {
        homeWorkout: this.detectPreference(message, 'home', 'no gym', 'bodyweight'),
        gymAccess: this.detectPreference(message, 'gym', 'equipment', 'weights'),
        timeConstrained: this.detectPreference(message, 'quick', 'short', 'busy'),
        highIntensity: this.detectPreference(message, 'intense', 'hiit', 'challenging'),
      },
    };
  }

  private extractGoal(message: string): string {
    const lower = message.toLowerCase();
    if (lower.includes('weight loss') || lower.includes('lose weight')) return 'weight-loss';
    if (lower.includes('muscle gain') || lower.includes('build muscle') || lower.includes('strength')) return 'muscle-gain';
    if (lower.includes('endurance') || lower.includes('cardio') || lower.includes('stamina')) return 'endurance';
    if (lower.includes('flexibility') || lower.includes('stretch') || lower.includes('yoga')) return 'flexibility';
    return 'general-fitness';
  }

  private extractFitnessLevel(message: string): string {
    const lower = message.toLowerCase();
    if (lower.includes('beginner') || lower.includes('new') || lower.includes('starting')) return 'beginner';
    if (lower.includes('intermediate') || lower.includes('some experience')) return 'intermediate';
    if (lower.includes('advanced') || lower.includes('experienced') || lower.includes('athlete')) return 'advanced';
    return 'beginner';
  }

  private extractEquipment(message: string): string[] {
    const equipment: string[] = [];
    const lower = message.toLowerCase();

    if (lower.includes('dumbbell') || lower.includes('weights')) equipment.push('dumbbells');
    if (lower.includes('barbell')) equipment.push('barbell');
    if (lower.includes('no equipment') || lower.includes('bodyweight') || lower.includes('no gym')) equipment.push('none');
    if (lower.includes('gym') || lower.includes('equipment')) equipment.push('gym');

    return equipment.length > 0 ? equipment : ['none'];
  }

  private extractDuration(message: string): number | undefined {
    const match = message.match(/(\d+)\s*(?:mins?|minutes?|min)\b/i);
    return match ? Number(match[1]) : undefined;
  }

  private extractDays(message: string): number | undefined {
    const match = message.match(/(\d+)\s*(?:days?|day|week)\b/i);
    return match ? Number(match[1]) : undefined;
  }

  private extractMuscleGroups(message: string): string[] {
    const groups: string[] = [];
    const lower = message.toLowerCase();

    if (lower.includes('chest') || lower.includes('upper body')) groups.push('chest');
    if (lower.includes('legs') || lower.includes('lower body') || lower.includes('quads')) groups.push('legs');
    if (lower.includes('core') || lower.includes('abs') || lower.includes('stomach')) groups.push('core');
    if (lower.includes('back') || lower.includes('lats')) groups.push('back');
    if (lower.includes('shoulders') || lower.includes('arms')) groups.push('shoulders');
    if (lower.includes('full body') || lower.includes('total body')) groups.push('full-body');

    return groups.length > 0 ? groups : ['full-body'];
  }

  private detectPreference(message: string, ...keywords: string[]): boolean {
    const lower = message.toLowerCase();
    return keywords.some((keyword) => lower.includes(keyword));
  }
}

import type { EmbeddingProvider } from '@hazeljs/rag';

export class LocalFitnessEmbeddingProvider implements EmbeddingProvider {
  private readonly vocabulary = [
    'push-ups',
    'squats',
    'plank',
    'jumping',
    'jacks',
    'lunges',
    'burpees',
    'dumbbell',
    'rows',
    'yoga',
    'downward',
    'dog',
    'mountain',
    'climbers',
    'deadlifts',
    'strength',
    'cardio',
    'flexibility',
    'balance',
    'functional',
    'chest',
    'shoulders',
    'triceps',
    'quads',
    'glutes',
    'hamstrings',
    'core',
    'abs',
    'obliques',
    'lats',
    'rhomboids',
    'biceps',
    'legs',
    'back',
    'upper-body',
    'lower-body',
    'full-body',
    'beginner',
    'intermediate',
    'advanced',
    'weight-loss',
    'muscle-gain',
    'endurance',
    'fitness',
    'workout',
    'exercise',
    'training',
  ];

  async embed(text: string): Promise<number[]> {
    const normalized = text.toLowerCase();
    return this.vocabulary.map((term) => {
      const matches = normalized.match(new RegExp(`\\b${term}\\b`, 'g'));
      return matches?.length ?? 0;
    });
  }

  async embedBatch(texts: string[]): Promise<number[][]> {
    return Promise.all(texts.map((text) => this.embed(text)));
  }

  getDimension(): number {
    return this.vocabulary.length;
  }
}

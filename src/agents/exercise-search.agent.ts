import { Service } from '@hazeljs/core';
import { Agent, Tool } from '@hazeljs/agent';
import { FitnessKnowledgeBaseService } from '../fitness/fitness-kb.service';

@Agent({
  name: 'ExerciseSearchAgent',
  description: 'Retrieves exercises from the knowledge base based on goals, muscle groups, and equipment.',
  systemPrompt: 'You are an exercise search specialist. Use retrieved context only and cite source ids.',
  enableRAG: true,
  ragTopK: 3,
  maxSteps: 4,
  temperature: 0,
})
@Service()
export class ExerciseSearchAgent {
  constructor(private readonly knowledgeBase: FitnessKnowledgeBaseService) {}

  @Tool({
    name: 'searchExercises',
    description: 'Search exercises based on goals, muscle groups, equipment, and difficulty.',
    parameters: [
      {
        name: 'query',
        type: 'string',
        description: 'The exercise search query or fitness context',
        required: true,
      },
      {
        name: 'topK',
        type: 'number',
        description: 'Number of exercises to retrieve',
        required: false,
        default: 3,
      },
    ],
  })
  async searchExercises(input: { query: string; topK?: number }) {
    return this.knowledgeBase.answer(input.query, input.topK ?? 3);
  }
}

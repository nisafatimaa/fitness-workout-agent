import type {
  LLMChatRequest,
  LLMChatResponse,
  LLMProvider,
  LLMToolCall,
} from '@hazeljs/agent';

export class FitnessPlanningLocalLLMProvider implements LLMProvider {
  async chat(request: LLMChatRequest): Promise<LLMChatResponse> {
    const system = request.messages.find((message) => message.role === 'system')?.content ?? '';
    const user = request.messages[request.messages.length - 1]?.content ?? '';
    const transcript = request.messages.map((message) => message.content).join('\n');
    const toolNames = request.tools?.map((tool) => tool.function.name) ?? [];

    if (system.includes('Available workers:')) {
      return this.routeSupervisor(user);
    }

    if (toolNames.includes('extractFitnessProfile')) {
      return this.runIntake(user, transcript);
    }

    if (toolNames.includes('searchExercises')) {
      return this.runExerciseSearch(user, transcript);
    }

    if (toolNames.includes('createWorkoutPlan')) {
      return this.runWorkoutPlanner(user, transcript);
    }

    if (toolNames.includes('trackProgress')) {
      return this.runProgressTracker(user, transcript);
    }

    if (toolNames.includes('analyzeFitnessRequest')) {
      return this.runCoach(user, transcript);
    }

    return this.response('I can help create personalized workout plans with exercise recommendations and progress tracking.');
  }

  async *streamChat(request: LLMChatRequest): AsyncIterable<{ content?: string; done?: boolean }> {
    const response = await this.chat(request);
    for (const token of response.content.split(/(\s+)/).filter(Boolean)) {
      yield { content: token };
    }
    yield { done: true };
  }

  async isAvailable(): Promise<boolean> {
    return true;
  }

  getSupportedModels(): string[] {
    return ['local-fitness-planner'];
  }

  private routeSupervisor(userMessage: string): LLMChatResponse {
    const task = this.extractOriginalTask(userMessage);
    const completed = userMessage.includes('Work completed so far:');

    if (completed) {
      return this.response(
        JSON.stringify({
          action: 'finish',
          thought: 'The specialist returned enough fitness-planning context.',
          response: this.summarizeFromContext(userMessage),
        })
      );
    }

    const route = this.pickRoute(task);
    const workerByRoute: Record<string, string> = {
      intake: 'FitnessIntakeAgent',
      search: 'ExerciseSearchAgent',
      planner: 'WorkoutPlannerAgent',
      tracker: 'ProgressTrackerAgent',
    };

    return this.response(
      JSON.stringify({
        action: 'delegate',
        worker: workerByRoute[route],
        subtask: task,
        thought: `Route to ${workerByRoute[route]} based on the fitness planning request.`,
      })
    );
  }

  private runIntake(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: extractFitnessProfile]')) {
      return this.toolCall('extractFitnessProfile', {
        message: user,
        userId: this.extractUserId(user) ?? 'fitness-user-demo',
      });
    }

    return this.response('Fitness intake complete. The profile includes goals, fitness level, equipment, and preferences.');
  }

  private runExerciseSearch(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: searchExercises]')) {
      return this.toolCall('searchExercises', {
        query: user,
        topK: 3,
      });
    }

    return this.response('Exercise search complete. Use the retrieved exercises and cite source ids.');
  }

  private runWorkoutPlanner(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: createWorkoutPlan]')) {
      return this.toolCall('createWorkoutPlan', {
        goal: this.extractGoal(user) ?? 'general-fitness',
        days: this.extractDays(user) ?? 7,
        duration: this.extractDuration(user) ?? 30,
        equipment: this.extractEquipment(user),
        fitnessLevel: this.extractFitnessLevel(user) ?? 'beginner',
      });
    }

    return this.response('Workout plan complete. Return the plan, daily exercises, and highlights from the tool result.');
  }

  private runProgressTracker(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: trackProgress]')) {
      return this.toolCall('trackProgress', {
        workoutData: user,
        goal: this.extractGoal(user) ?? 'general-fitness',
      });
    }

    return this.response('Progress tracking complete. Return progress metrics, achievements, and recommendations.');
  }

  private runCoach(user: string, transcript: string): LLMChatResponse {
    if (!transcript.includes('[Tool: analyzeFitnessRequest]')) {
      return this.toolCall('analyzeFitnessRequest', { input: user });
    }

    if (!transcript.includes('[Tool: getExercises]')) {
      return this.toolCall('getExercises', { input: user });
    }

    if (!transcript.includes('[Tool: buildWorkoutPlan]')) {
      return this.toolCall('buildWorkoutPlan', { input: user });
    }

    if (!transcript.includes('[Tool: trackProgress]')) {
      return this.toolCall('trackProgress', { input: user });
    }

    return this.response('Personal fitness plan complete. Combine fitness profile, exercises, workout plan, and progress tracking into a comprehensive plan.');
  }

  private pickRoute(text: string): string {
    const lower = text.toLowerCase();
    if (/\bworkout|plan|schedule|routine|exercises\b/.test(lower)) {
      return 'planner';
    }

    if (/\bexercise|find|search|movement\b/.test(lower)) {
      return 'search';
    }

    if ((/\bprogress|track|log|record|completed\b/).test(lower)) {
      return 'tracker';
    }

    return 'intake';
  }

  private summarizeFromContext(context: string): string {
    const result = context
      .split('Result:')
      .pop()
      ?.split('Decide the next action.')[0]
      ?.trim();
    return result || 'The fitness planning request was routed and completed.';
  }

  private extractOriginalTask(prompt: string): string {
    const match = prompt.match(/Original task:\s*([\s\S]*?)(?:\n\n|$)/i);
    return match?.[1]?.trim() || prompt;
  }

  private toolCall(name: string, args: Record<string, unknown>): LLMChatResponse {
    const call: LLMToolCall = {
      id: `call_${name}_${Date.now()}`,
      type: 'function',
      function: {
        name,
        arguments: JSON.stringify(args),
      },
    };

    return {
      content: `Calling ${name}.`,
      tool_calls: [call],
      finishReason: 'tool_calls',
    };
  }

  private response(content: string): LLMChatResponse {
    return {
      content,
      finishReason: 'stop',
      usage: {
        promptTokens: 0,
        completionTokens: content.length,
        totalTokens: content.length,
      },
    };
  }

  private extractUserId(text: string): string | undefined {
    return text.match(/\bfitness-user-\w+\b/i)?.[0].toLowerCase();
  }

  private extractGoal(text: string): string | undefined {
    const lower = text.toLowerCase();
    if (lower.includes('weight loss') || lower.includes('lose weight')) return 'weight-loss';
    if (lower.includes('muscle gain') || lower.includes('build muscle') || lower.includes('strength')) return 'muscle-gain';
    if (lower.includes('endurance') || lower.includes('cardio') || lower.includes('stamina')) return 'endurance';
    if (lower.includes('flexibility') || lower.includes('stretch') || lower.includes('yoga')) return 'flexibility';
    return 'general-fitness';
  }

  private extractDays(text: string): number | undefined {
    const match = text.match(/(\d+)\s*(?:days?|day|week)\b/i);
    return match ? Number(match[1]) : undefined;
  }

  private extractDuration(text: string): number | undefined {
    const match = text.match(/(\d+)\s*(?:mins?|minutes?|min)\b/i);
    return match ? Number(match[1]) : undefined;
  }

  private extractEquipment(text: string): string[] {
    const equipment: string[] = [];
    const lower = text.toLowerCase();

    if (lower.includes('dumbbell') || lower.includes('weights')) equipment.push('dumbbells');
    if (lower.includes('barbell')) equipment.push('barbell');
    if (lower.includes('no equipment') || lower.includes('bodyweight') || lower.includes('no gym')) equipment.push('none');
    if (lower.includes('gym') || lower.includes('equipment')) equipment.push('gym');

    return equipment.length > 0 ? equipment : ['none'];
  }

  private extractFitnessLevel(text: string): string {
    const lower = text.toLowerCase();
    if (lower.includes('beginner') || lower.includes('new') || lower.includes('starting')) return 'beginner';
    if (lower.includes('intermediate') || lower.includes('some experience')) return 'intermediate';
    if (lower.includes('advanced') || lower.includes('experienced') || lower.includes('athlete')) return 'advanced';
    return 'beginner';
  }
}

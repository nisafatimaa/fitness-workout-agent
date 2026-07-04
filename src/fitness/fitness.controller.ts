import { Body, Controller, Get, Post } from '@hazeljs/core';
import { AgentService } from '@hazeljs/agent';
import type { AgentExecutionResult } from '@hazeljs/agent';
import { FitnessCoachAgent } from '../agents/fitness-coach.agent';
import { FitnessIntakeAgent } from '../agents/fitness-intake.agent';
import { ExerciseSearchAgent } from '../agents/exercise-search.agent';
import { WorkoutPlannerAgent } from '../agents/workout-planner.agent';
import { ProgressTrackerAgent } from '../agents/progress-tracker.agent';
import { FitnessPlanningLocalLLMProvider } from '../providers/fitness-planning-llm.provider';
import { FitnessKnowledgeBaseService } from './fitness-kb.service';

interface FitnessRequestBody {
  message: string;
  userId?: string;
  sessionId?: string;
}

@Controller('fitness')
export class FitnessController {
  private runtimeConfigured = false;

  constructor(
    private readonly agentService: AgentService,
    private readonly knowledgeBase: FitnessKnowledgeBaseService
  ) {}

  @Post('intake')
  async intake(@Body() body: FitnessRequestBody) {
    return this.executeAgent('FitnessIntakeAgent', body);
  }

  @Post('exercises')
  async exercises(@Body() body: FitnessRequestBody) {
    return this.executeAgent('ExerciseSearchAgent', body);
  }

  @Post('workout')
  async workout(@Body() body: FitnessRequestBody) {
    return this.executeAgent('WorkoutPlannerAgent', body);
  }

  @Post('progress')
  async progress(@Body() body: FitnessRequestBody) {
    return this.executeAgent('ProgressTrackerAgent', body);
  }

  @Post('coach')
  async coach(@Body() body: FitnessRequestBody) {
    return this.executeAgent('FitnessCoachAgent', body);
  }

  @Post('supervisor')
  async supervisor(@Body() body: FitnessRequestBody) {
    this.ensureRuntimeConfigured();
    const runtime = this.agentService.getRuntime();
    const supervisor = runtime.createSupervisor({
      name: 'fitness-planning-supervisor',
      workers: ['FitnessIntakeAgent', 'ExerciseSearchAgent', 'WorkoutPlannerAgent', 'ProgressTrackerAgent'],
      maxRounds: 4,
      systemPrompt:
        'You supervise a fitness planning assistant. Route fitness analysis to FitnessIntakeAgent, exercise questions to ExerciseSearchAgent, workout creation to WorkoutPlannerAgent, and progress tracking to ProgressTrackerAgent. Finish as soon as the delegated result is sufficient.',
    });

    const result = await supervisor.run(body.message, {
      sessionId: body.sessionId,
      userId: body.userId,
    });

    return {
      response: result.response,
      success: result.success,
      rounds: result.rounds.map((round) => ({
        round: round.round,
        worker: round.decision.worker ?? 'supervisor',
        action: round.decision.action,
        thought: round.decision.thought ?? null,
      })),
      duration: result.totalDuration,
    };
  }

  @Post('rag/search')
  async ragSearch(@Body() body: { query: string; topK?: number }) {
    return this.knowledgeBase.answer(body.query, body.topK ?? 3);
  }

  @Get('runtime')
  async runtime() {
    this.ensureRuntimeConfigured();
    const runtime = this.agentService.getRuntime();
    return {
      agents: runtime.getAgents(),
      tools: Object.fromEntries(
        runtime.getAgents().map((agent) => [
          agent,
          runtime.getAgentTools(agent).map((tool) => tool.name),
        ])
      ),
      metrics: runtime.getMetricsSummary(),
      circuitBreaker: runtime.getCircuitBreakerStatus(),
      rateLimiter: runtime.getRateLimiterStatus(),
      health: await runtime.healthCheck(),
    };
  }

  private async executeAgent(agentName: string, body: FitnessRequestBody) {
    this.ensureRuntimeConfigured();
    const result = await this.agentService.execute(agentName, body.message, {
      sessionId: body.sessionId,
      userId: body.userId,
      enableMemory: true,
      enableRAG: agentName === 'ExerciseSearchAgent',
      metadata: {
        channel: 'api',
        demo: 'fitness-workout-agent',
      },
    });

    return this.formatExecution(result);
  }

  private formatExecution(result: AgentExecutionResult) {
    return {
      executionId: result.executionId,
      agentId: result.agentId,
      state: result.state,
      response: result.response,
      error: result.error?.message,
      duration: result.duration,
      steps: result.steps.map((step) => ({
        step: step.stepNumber,
        state: step.state,
        action: step.action?.type,
        tool: step.action?.toolName ?? null,
        toolInput: step.action?.toolInput ?? null,
        toolOutput: step.result?.output ?? null,
        error: step.error?.message ?? step.result?.error ?? null,
        duration: step.duration ?? null,
      })),
    };
  }

  private ensureRuntimeConfigured() {
    if (this.runtimeConfigured) {
      return;
    }

    const runtime = this.agentService.getRuntime();
    runtime.setLLMProvider(new FitnessPlanningLocalLLMProvider());
    (runtime as unknown as { toolRegistry?: { clear: () => void } }).toolRegistry?.clear();

    const registeredAgents = new Set(runtime.getAgents());
    if (!registeredAgents.has('FitnessIntakeAgent')) {
      runtime.registerAgent(FitnessIntakeAgent);
    }
    if (!registeredAgents.has('ExerciseSearchAgent')) {
      runtime.registerAgent(ExerciseSearchAgent as new (...args: unknown[]) => unknown);
    }
    if (!registeredAgents.has('WorkoutPlannerAgent')) {
      runtime.registerAgent(WorkoutPlannerAgent);
    }
    if (!registeredAgents.has('ProgressTrackerAgent')) {
      runtime.registerAgent(ProgressTrackerAgent);
    }
    if (!registeredAgents.has('FitnessCoachAgent')) {
      runtime.registerAgent(FitnessCoachAgent);
    }

    runtime.registerAgentInstance('FitnessIntakeAgent', new FitnessIntakeAgent());
    runtime.registerAgentInstance('ExerciseSearchAgent', new ExerciseSearchAgent(this.knowledgeBase));
    runtime.registerAgentInstance('WorkoutPlannerAgent', new WorkoutPlannerAgent());
    runtime.registerAgentInstance('ProgressTrackerAgent', new ProgressTrackerAgent());
    runtime.registerAgentInstance('FitnessCoachAgent', new FitnessCoachAgent());
    this.runtimeConfigured = true;
  }
}

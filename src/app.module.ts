import { HazelModule } from '@hazeljs/core';
import { AIModule } from '@hazeljs/ai';
import { AgentModule } from '@hazeljs/agent';
import { CacheModule } from '@hazeljs/cache';
import { ConfigModule } from '@hazeljs/config';
import { GuardrailsModule } from '@hazeljs/guardrails';
import { InspectorModule } from '@hazeljs/inspector';
import { RAGModule } from '@hazeljs/rag';
import { FitnessCoachAgent } from './agents/fitness-coach.agent';
import { FitnessIntakeAgent } from './agents/fitness-intake.agent';
import { ExerciseSearchAgent } from './agents/exercise-search.agent';
import { WorkoutPlannerAgent } from './agents/workout-planner.agent';
import { ProgressTrackerAgent } from './agents/progress-tracker.agent';
import { HealthController } from './health.controller';
import { FitnessPlanningLocalLLMProvider } from './providers/fitness-planning-llm.provider';
import { FitnessController } from './fitness/fitness.controller';
import { FitnessKnowledgeBaseService } from './fitness/fitness-kb.service';

@HazelModule({
  imports: [
    ConfigModule.forRoot({
      envFilePath: ['.env', '.env.local'],
      isGlobal: true,
    }) as any,
    CacheModule.forRoot({
      strategy: 'memory',
      isGlobal: true,
    }) as any,
    InspectorModule.forRoot({
      inspectorBasePath: '/__hazel',
      developmentOnly: true,
    }) as any,
    GuardrailsModule.forRoot({
      redactPIIByDefault: true,
      blockInjectionByDefault: true,
      blockToxicityByDefault: true,
    }) as any,
    AIModule,
    RAGModule,
    AgentModule.forRoot({
      runtime: {
        llmProvider: new FitnessPlanningLocalLLMProvider(),
        defaultMaxSteps: 8,
        defaultTimeout: 15000,
        enableObservability: true,
        enableMetrics: true,
        enableRetry: true,
        enableCircuitBreaker: true,
        rateLimitPerMinute: 120,
      },
    }) as any,
  ],
  controllers: [HealthController, FitnessController],
  providers: [
    FitnessKnowledgeBaseService,
    FitnessIntakeAgent,
    ExerciseSearchAgent,
    WorkoutPlannerAgent,
    ProgressTrackerAgent,
    FitnessCoachAgent,
  ],
})
export class AppModule {}

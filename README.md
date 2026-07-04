# HazelJS Fitness Workout Planner Agent

An easy HazelJS agents blog example that still uses production-minded patterns for fitness planning automation.

It demonstrates:

- `@Agent`, `@Tool`, and `@Delegate` for focused agent responsibilities
- `AgentModule.forRoot()` with observability, metrics, retries, circuit breaker, and rate limiting
- Supervisor routing across fitness intake, exercise search, workout planning, and progress tracking specialists
- RAG over exercise database with `RAGPipeline` and `MemoryVectorStore`
- Guardrails for safer fitness recommendations
- Evals with `@hazeljs/eval`
- Built-in HazelJS Inspector at `/__hazel`

## Run

```bash
npm install
npm run build
npm run eval
npm run dev
```

The app listens on `http://localhost:3000` by default.

## Try It

```bash
curl -s -X POST http://localhost:3000/fitness/supervisor \
  -H 'content-type: application/json' \
  -d '{"message":"I want to lose weight, beginner level, 30 min workouts, no equipment. Plan my week.","userId":"fitness-user-1"}'
```

Open the inspector:

```txt
http://localhost:3000/__hazel
```

The demo uses a deterministic local provider, so no API key is required.

## Architecture

### Agents

- **FitnessIntakeAgent**: Extracts fitness goals, fitness level, equipment, workout duration, and preferences
- **ExerciseSearchAgent**: Retrieves exercises from the knowledge base using RAG
- **WorkoutPlannerAgent**: Creates day-by-day workout plans with balanced exercises
- **ProgressTrackerAgent**: Tracks workout progress, calculates metrics, and suggests improvements
- **FitnessCoachAgent**: Orchestrates the workflow with supervisor routing

### Features

- **Multi-agent delegation**: Each agent handles a specific aspect of fitness planning
- **RAG-powered exercise search**: Semantic search over exercise database
- **Goal optimization**: Considers fitness goals (weight-loss, muscle-gain, endurance, flexibility)
- **Activity balancing**: Creates realistic workout plans with proper rest and progression
- **Progress tracking**: Provides metrics, achievements, and recommendations
- **Guardrails**: PII redaction and content safety for fitness recommendations

## HazelJS Packages Used

- `@hazeljs/agent` ^1.0.3 - Agent runtime with tools, memory, and delegation
- `@hazeljs/ai` ^1.0.3 - AI integration module
- `@hazeljs/cache` ^1.0.3 - Caching layer
- `@hazeljs/config` ^1.0.3 - Configuration management
- `@hazeljs/core` ^1.0.3 - Core framework with DI and routing
- `@hazeljs/eval` ^1.0.3 - Evaluation toolkit
- `@hazeljs/guardrails` ^1.0.3 - Content safety and PII handling
- `@hazeljs/inspector` ^1.0.3 - Runtime inspector and DevTools
- `@hazeljs/observability` ^1.0.3 - OpenTelemetry observability
- `@hazeljs/prompts` ^1.0.3 - Prompt engineering utilities
- `@hazeljs/rag` ^1.0.3 - Retrieval-augmented generation
- `@hazeljs/resilience` ^1.0.3 - Resilience patterns (retry, circuit breaker)

## License

Apache-2.0

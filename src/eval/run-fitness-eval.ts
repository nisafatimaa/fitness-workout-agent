import { FitnessIntakeAgent } from '../agents/fitness-intake.agent';
import { ExerciseSearchAgent } from '../agents/exercise-search.agent';
import { WorkoutPlannerAgent } from '../agents/workout-planner.agent';
import { ProgressTrackerAgent } from '../agents/progress-tracker.agent';
import { FitnessCoachAgent } from '../agents/fitness-coach.agent';
import { FitnessKnowledgeBaseService } from '../fitness/fitness-kb.service';

async function runFitnessEval() {
  const knowledgeBase = new FitnessKnowledgeBaseService();
  await knowledgeBase.onModuleInit();

  console.log('Running Fitness Workout Agent Evaluation...\n');

  console.log('=== Fitness Intake Agent ===');
  
  const fitnessIntakeAgent = new FitnessIntakeAgent();
  
  try {
    const result1 = await fitnessIntakeAgent.extractFitnessProfile({
      message: 'I want to lose weight, beginner level, 30 min workouts, no equipment',
      userId: 'fitness-user-1',
    });
    const passed1 = 
      result1.goal === 'weight-loss' &&
      result1.fitnessLevel === 'beginner' &&
      result1.duration === 30;
    console.log(`${passed1 ? '✓' : '✗'} Extract weight loss goal and beginner level`);
  } catch (error) {
    console.log(`✗ Extract weight loss goal and beginner level - Error: ${error}`);
  }

  try {
    const result2 = await fitnessIntakeAgent.extractFitnessProfile({
      message: 'Build muscle, intermediate, 45 min workouts, have dumbbells',
      userId: 'fitness-user-2',
    });
    const passed2 = 
      result2.goal === 'muscle-gain' &&
      result2.fitnessLevel === 'intermediate' &&
      result2.duration === 45;
    console.log(`${passed2 ? '✓' : '✗'} Extract muscle gain goal and intermediate level`);
  } catch (error) {
    console.log(`✗ Extract muscle gain goal and intermediate level - Error: ${error}`);
  }

  console.log('\n=== Exercise Search Agent ===');
  
  const exerciseSearchAgent = new ExerciseSearchAgent(knowledgeBase);

  try {
    const result1 = await exerciseSearchAgent.searchExercises({ query: 'Find chest exercises without equipment', topK: 3 });
    const parsed1 = JSON.parse(JSON.stringify(result1));
    const hasPushups = parsed1.sources?.some((s: any) => s.category === 'strength' && s.equipment?.includes('none'));
    console.log(`${hasPushups ? '✓' : '✗'} Find push-ups for chest without equipment`);
  } catch (error) {
    console.log(`✗ Find push-ups for chest without equipment - Error: ${error}`);
  }

  try {
    const result2 = await exerciseSearchAgent.searchExercises({ query: 'Cardio exercises for weight loss', topK: 3 });
    const parsed2 = JSON.parse(JSON.stringify(result2));
    const hasCardio = parsed2.sources?.some((s: any) => s.category === 'cardio');
    console.log(`${hasCardio ? '✓' : '✗'} Find cardio exercises for weight loss`);
  } catch (error) {
    console.log(`✗ Find cardio exercises for weight loss - Error: ${error}`);
  }

  console.log('\n=== Workout Planner Agent ===');
  
  const workoutPlannerAgent = new WorkoutPlannerAgent();

  try {
    const result = await workoutPlannerAgent.createWorkoutPlan({
      goal: 'weight-loss',
      days: 7,
      duration: 30,
      equipment: ['none'],
      fitnessLevel: 'beginner',
    });
    const passed = result.days === 7 && result.workoutPlan.length === 7;
    console.log(`${passed ? '✓' : '✗'} Create 7-day workout plan`);
  } catch (error) {
    console.log(`✗ Create 7-day workout plan - Error: ${error}`);
  }

  console.log('\n=== Progress Tracker Agent ===');
  
  const progressTrackerAgent = new ProgressTrackerAgent();

  try {
    const result = await progressTrackerAgent.trackProgress({
      workoutData: 'Completed 3 workout sessions this week',
      goal: 'weight-loss',
    });
    const passed = result.metrics.length > 0 && result.achievements.length > 0;
    console.log(`${passed ? '✓' : '✗'} Track progress and generate metrics`);
  } catch (error) {
    console.log(`✗ Track progress and generate metrics - Error: ${error}`);
  }

  console.log('\nEvaluation complete!');
}

runFitnessEval().catch((error) => {
  console.error('Evaluation failed:', error);
  process.exit(1);
});

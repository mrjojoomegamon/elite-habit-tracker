import { Component, signal, computed, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule, CheckCircle, Circle, Clock, Moon, Sun, Pill, Zap, Play, Pause, Square, TrendingUp, Target, Calendar, Brain, Dumbbell, Heart, Coffee } from 'lucide-angular';
import { BaseChartDirective } from 'ng2-charts';
import { Chart, ChartConfiguration, ChartType } from 'chart.js';

interface Habit {
  key: string;
  label: string;
  desc: string;
  hasTimer: boolean;
  category: 'energy' | 'nutrition' | 'professional' | 'training' | 'mental' | 'recovery';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  weekStart?: number;
  streak?: number;
  completedDates?: string[];
  bestStreak?: number;
  lastCompleted?: string;
  scheduledTime?: string; // Format: "HH:MM" (24-hour format)
  estimatedDuration?: number; // Duration in minutes
  isFlexible?: boolean; // True if time is flexible, false if fixed
  priority?: number; // 1-5, where 1 is highest priority
}

interface DailyHabitData {
  [habitKey: string]: {
    completedDates: string[]; // Array of dates in 'YYYY-MM-DD' format
    currentStreak: number;
    bestStreak: number;
    lastCompleted?: string;
    dailyTimes: { [date: string]: number }; // Time spent on habit per date (in seconds)
  };
}

interface HabitStats {
  totalCompleted: number;
  currentStreak: number;
  bestStreak: number;
  completionRate: number;
  weeklyAverage: number;
}

interface WeeklyGoal {
  category: string;
  goal: string;
  completed: boolean;
  progress: number;
}

interface Timer {
  time: number;
  isRunning: boolean;
  interval?: any;
  startTime?: number; // Timestamp when timer started
}

interface DailyTimeStats {
  totalTime: number;
  averageTime: number;
  longestSession: number;
  sessionsCount: number;
}

interface ScheduledTask {
  habit: Habit;
  scheduledTime: string;
  estimatedDuration: number;
  isCompleted: boolean;
  isOverdue: boolean;
  timeUntil: string;
  priority: number;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, LucideAngularModule, BaseChartDirective],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnDestroy {
  protected readonly title = signal('Elite Habit Tracker');
  
  // Icons
  readonly CheckCircle = CheckCircle;
  readonly Circle = Circle;
  readonly Clock = Clock;
  readonly Moon = Moon;
  readonly Sun = Sun;
  readonly Pill = Pill;
  readonly Zap = Zap;
  readonly Play = Play;
  readonly Pause = Pause;
  readonly Square = Square;
  readonly TrendingUp = TrendingUp;
  readonly Target = Target;
  readonly Calendar = Calendar;
  readonly Brain = Brain;
  readonly Dumbbell = Dumbbell;
  readonly Heart = Heart;
  readonly Coffee = Coffee;

  // Current time (real system time for clock display)
  currentTime = signal(new Date());
  
  // Current view with persistence
  currentView = signal<'dashboard' | 'weekly' | 'analytics' | 'calendar'>('dashboard');
  currentWeek = signal(this.loadCurrentWeekFromStorage());
  
  // Daily habit tracking - stores completion dates for each habit
  dailyHabits = signal<DailyHabitData>(this.loadDailyHabitsFromStorage());
  
  // Today's habits (computed from daily data for easy access)
  habits = signal(this.getTodaysHabitsFromDaily());

  // Timers for habits - sync with all timed habits (reset on page load)
  timers = signal<Record<string, Timer>>({
    // Professional Deep Work
    deepWork90min: { time: 0, isRunning: false },
    
    // Training timers
    strengthTraining: { time: 0, isRunning: false },
    cardioSession: { time: 0, isRunning: false },
    mobilityWork: { time: 0, isRunning: false },
    coordinationDrills: { time: 0, isRunning: false },
    hiitCombat: { time: 0, isRunning: false },
    
    // Mental timers
    morningMeditation: { time: 0, isRunning: false },
    journaling: { time: 0, isRunning: false },
    visualization: { time: 0, isRunning: false },
    continuousLearning: { time: 0, isRunning: false },
    
    // Recovery timers
    naturWalk: { time: 0, isRunning: false }
  });

  // Elite habit definitions with progressive implementation (Complete System)
  habitDefinitions: Habit[] = [
    // GESTIÓN DE ENERGÍA (Semanas 1-2) - Fundamentales
    { key: 'wakeUpTime', label: '⏰ Despertar 5:00-6:00 AM', desc: 'Levántate a la misma hora todos los días', hasTimer: false, category: 'energy', difficulty: 'beginner', weekStart: 1, scheduledTime: '05:30', estimatedDuration: 5, isFlexible: false, priority: 1 },
    { key: 'sleepHours', label: '😴 7-8 horas de sueño no negociables', desc: 'Sueño de calidad, apaga dispositivos 1h antes', hasTimer: false, category: 'energy', difficulty: 'beginner', weekStart: 1, scheduledTime: '22:00', estimatedDuration: 480, isFlexible: false, priority: 1 },
    { key: 'energyProtection', label: '⚡ Protege 3-4h de máxima energía mental', desc: 'Identifica y protege tus horas de mayor rendimiento', hasTimer: false, category: 'energy', difficulty: 'intermediate', weekStart: 1, scheduledTime: '09:00', estimatedDuration: 180, isFlexible: true, priority: 2 },
    { key: 'digitalDetox', label: '📱 Apagar dispositivos 1h antes dormir', desc: 'Detox digital para mejor calidad de sueño', hasTimer: false, category: 'energy', difficulty: 'beginner', weekStart: 1, scheduledTime: '21:00', estimatedDuration: 60, isFlexible: false, priority: 2 },
    
    // NUTRICIÓN DE RENDIMIENTO (Semanas 1-2) - Performance Nutrition  
    { key: 'proteinBreakfast', label: '🥩 Desayuno alto en proteína (30-40g)', desc: 'Dentro de 1 hora de despertar para estabilizar energía', hasTimer: false, category: 'nutrition', difficulty: 'intermediate', weekStart: 1, scheduledTime: '06:30', estimatedDuration: 20, isFlexible: true, priority: 2 },
    { key: 'mealTiming', label: '🍽️ Comidas cada 3-4 horas', desc: 'Mantén energía estable con timing de comidas', hasTimer: false, category: 'nutrition', difficulty: 'intermediate', weekStart: 1, scheduledTime: '12:00', estimatedDuration: 30, isFlexible: true, priority: 3 },
    { key: 'hydration', label: '💧 Hidratación óptima', desc: '35-40ml por kg peso + extra por entrenamiento', hasTimer: false, category: 'nutrition', difficulty: 'beginner', weekStart: 1, scheduledTime: '08:00', estimatedDuration: 5, isFlexible: true, priority: 3 },
    
    // HÁBITOS PROFESIONALES (Semanas 1-2) - Deep Work & Systems
    { key: 'deepWork90min', label: '🎯 Deep Work 90 min (2-3 bloques)', desc: 'Programación sin interrupciones, notificaciones OFF', hasTimer: true, category: 'professional', difficulty: 'intermediate', weekStart: 1, scheduledTime: '09:30', estimatedDuration: 90, isFlexible: true, priority: 1 },
    { key: 'morningImpactTask', label: '🌅 Tarea de máximo impacto matutina', desc: 'Una tarea crítica cuando tu mente está fresca', hasTimer: false, category: 'professional', difficulty: 'beginner', weekStart: 1, scheduledTime: '08:00', estimatedDuration: 60, isFlexible: true, priority: 2 },
    { key: 'weeklyPlanning', label: '📋 Planning semanal domingos', desc: 'Objetivos técnicos y de negocio de la semana', hasTimer: false, category: 'professional', difficulty: 'intermediate', weekStart: 2, scheduledTime: '10:00', estimatedDuration: 45, isFlexible: true, priority: 2 },
    { key: 'dailyStandup', label: '🗣️ Daily standup personal', desc: 'Qué lograste ayer, qué harás hoy, qué te bloquea', hasTimer: false, category: 'professional', difficulty: 'intermediate', weekStart: 2, scheduledTime: '07:30', estimatedDuration: 15, isFlexible: false, priority: 3 },
    { key: 'monthlyReview', label: '📊 Review mensual de métricas', desc: 'Progreso técnico y métricas clave del negocio', hasTimer: false, category: 'professional', difficulty: 'advanced', weekStart: 4, scheduledTime: '15:00', estimatedDuration: 60, isFlexible: true, priority: 3 },
    
    // ENTRENAMIENTO FÍSICO (Semanas 1-2) - Periodización Inteligente 
    { key: 'strengthTraining', label: '🏋️ Entrenamiento de fuerza 3x/semana', desc: 'Periodización: día pesado, moderado, técnico', hasTimer: true, category: 'training', difficulty: 'intermediate', weekStart: 1, scheduledTime: '18:00', estimatedDuration: 60, isFlexible: true, priority: 2 },
    { key: 'cardioSession', label: '🏃 Cardio 2x/semana', desc: 'Alterna intensidades para base cardiovascular', hasTimer: true, category: 'training', difficulty: 'intermediate', weekStart: 1, scheduledTime: '06:00', estimatedDuration: 30, isFlexible: true, priority: 3 },
    { key: 'mobilityWork', label: '🤸 Movilidad y flexibilidad diaria', desc: '15-20 min diarios para MMA preparation', hasTimer: true, category: 'training', difficulty: 'beginner', weekStart: 1, scheduledTime: '07:00', estimatedDuration: 20, isFlexible: true, priority: 3 },
    { key: 'coordinationDrills', label: '⚡ Ejercicios de agilidad 3x/semana', desc: 'Coordinación específica para combate', hasTimer: true, category: 'training', difficulty: 'advanced', weekStart: 2, scheduledTime: '17:30', estimatedDuration: 30, isFlexible: true, priority: 3 },
    { key: 'hiitCombat', label: '🥊 HIIT específico para combate', desc: 'Base cardiovascular para MMA', hasTimer: true, category: 'training', difficulty: 'advanced', weekStart: 2, scheduledTime: '19:00', estimatedDuration: 45, isFlexible: true, priority: 2 },
    
    // HÁBITOS MENTALES DE ÉLITE (Semanas 1-2) - Focus & Learning
    { key: 'morningMeditation', label: '🧘 Meditación/respiración 10 min', desc: 'Al despertar para enfoque y claridad', hasTimer: true, category: 'mental', difficulty: 'beginner', weekStart: 1, scheduledTime: '05:45', estimatedDuration: 10, isFlexible: false, priority: 1 },
    { key: 'journaling', label: '📝 Journaling 5 min', desc: 'Gratitud, objetivos del día, reflexiones', hasTimer: true, category: 'mental', difficulty: 'beginner', weekStart: 1, scheduledTime: '06:00', estimatedDuration: 5, isFlexible: true, priority: 2 },
    { key: 'visualization', label: '🎯 Visualización 5 min', desc: 'Antes de entrenar o sesiones importantes de código', hasTimer: true, category: 'mental', difficulty: 'intermediate', weekStart: 2, scheduledTime: '17:00', estimatedDuration: 5, isFlexible: true, priority: 3 },
    { key: 'continuousLearning', label: '📚 Aprendizaje continuo 30 min', desc: 'Alternar entre tech y deporte', hasTimer: true, category: 'mental', difficulty: 'intermediate', weekStart: 2, scheduledTime: '20:00', estimatedDuration: 30, isFlexible: true, priority: 3 },
    { key: 'lessonDocumentation', label: '📋 Documentar lecciones semanalmente', desc: 'Captura aprendizajes y busca mentores', hasTimer: false, category: 'mental', difficulty: 'intermediate', weekStart: 2, scheduledTime: '16:00', estimatedDuration: 30, isFlexible: true, priority: 4 },
    
    // SISTEMA DE RECUPERACIÓN (Semanas 1-2) - Recovery & Stress Management
    { key: 'saunaColdBath', label: '🔥❄️ Sauna/baño frío 2-3x/semana', desc: 'Recuperación activa y adaptación al estrés', hasTimer: false, category: 'recovery', difficulty: 'advanced', weekStart: 2, scheduledTime: '19:30', estimatedDuration: 45, isFlexible: true, priority: 4 },
    { key: 'sportsMassage', label: '💆 Masaje deportivo semanal', desc: 'Recuperación muscular y prevención lesiones', hasTimer: false, category: 'recovery', difficulty: 'intermediate', weekStart: 2, scheduledTime: '14:00', estimatedDuration: 60, isFlexible: true, priority: 4 },
    { key: 'naturWalk', label: '🚶 Caminata sin dispositivos 20-30 min', desc: 'Para claridad mental y desconexión', hasTimer: true, category: 'recovery', difficulty: 'beginner', weekStart: 1, scheduledTime: '16:30', estimatedDuration: 25, isFlexible: true, priority: 3 },
    { key: 'breathingTechniques', label: '🫁 Técnicas de respiración', desc: 'Entre sesiones intensas para gestión de estrés', hasTimer: false, category: 'recovery', difficulty: 'beginner', weekStart: 1, scheduledTime: '14:30', estimatedDuration: 10, isFlexible: true, priority: 4 },
    { key: 'digitalSabbath', label: '📱🚫 Desconexión digital 1 día/semana', desc: 'Sabbath digital completo para reset mental', hasTimer: false, category: 'recovery', difficulty: 'advanced', weekStart: 2, scheduledTime: '08:00', estimatedDuration: 480, isFlexible: false, priority: 5 },
    { key: 'natureTime', label: '🌲 Tiempo en naturaleza 2h+/semana', desc: 'Mínimo 2 horas semanales para restauración', hasTimer: false, category: 'recovery', difficulty: 'intermediate', weekStart: 1, scheduledTime: '10:00', estimatedDuration: 120, isFlexible: true, priority: 4 }
  ];

  // Time interval for clock
  private timeInterval?: any;

  // Habit streaks and statistics with persistence
  habitStreaks = signal<Record<string, HabitStats>>(this.loadStreaksFromStorage());

  // Weekly goals tracking
  weeklyGoals = signal<WeeklyGoal[]>([
    { category: 'energy', goal: 'Establecer horario de sueño consistente', completed: false, progress: 0 },
    { category: 'professional', goal: 'Implementar bloques de deep work', completed: false, progress: 0 },
    { category: 'nutrition', goal: 'Desayuno alto en proteína diario', completed: false, progress: 0 },
    { category: 'training', goal: 'Rutina de movilidad establecida', completed: false, progress: 0 },
    { category: 'mental', goal: 'Práctica de meditación matutina', completed: false, progress: 0 },
    { category: 'recovery', goal: 'Implementar técnicas de recuperación', completed: false, progress: 0 }
  ]);

  // Chart configuration
  chartType: ChartType = 'doughnut';
  chartData = computed(() => {
    const categories = ['energy', 'nutrition', 'professional', 'training', 'mental', 'recovery'];
    const data = categories.map(cat => {
      const categoryHabits = this.habitDefinitions.filter(h => h.category === cat);
      if (categoryHabits.length === 0) return 0;
      
      // Calculate completion rate based on overall stats, not just today
      const totalCompletionRate = categoryHabits.reduce((sum, habit) => {
        const habitStats = this.habitStreaks()[habit.key];
        return sum + (habitStats?.completionRate || 0);
      }, 0);
      
      return Math.round(totalCompletionRate / categoryHabits.length);
    });
    
    return {
      labels: ['Energía', 'Nutrición', 'Profesional', 'Entrenamiento', 'Mental', 'Recuperación'],
      datasets: [{
        data,
        backgroundColor: [
          '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', 
          '#FFEAA7', '#DDA0DD'
        ],
        borderWidth: 2,
        borderColor: '#fff'
      }]
    };
  });
  
  chartOptions: ChartConfiguration['options'] = {
    responsive: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          padding: 20,
          usePointStyle: true
        }
      }
    }
  };
  
  barChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          callback: function(value: any) { return value + '%'; }
        }
      }
    }
  };

  // Computed values
  progressPercentage = computed(() => {
    const currentWeekHabits = this.getHabitsForCurrentWeek();
    const completed = currentWeekHabits.filter(h => this.getHabitValue(h.key)).length;
    return currentWeekHabits.length > 0 ? Math.round((completed / currentWeekHabits.length) * 100) : 0;
  });

  totalTime = computed(() => {
    // Current session time from active timers
    const activeTime = Object.values(this.timers()).reduce((total, timer) => total + timer.time, 0);
    // Time spent today from saved sessions
    const todayTime = this.getTodayTotalTime();
    return activeTime + todayTime;
  });
  
  weeklyProgress = computed(() => {
    const currentWeekHabits = this.getHabitsForCurrentWeek();
    return {
      total: currentWeekHabits.length,
      completed: currentWeekHabits.filter(h => this.getHabitValue(h.key)).length,
      percentage: currentWeekHabits.length > 0 ? Math.round((currentWeekHabits.filter(h => this.getHabitValue(h.key)).length / currentWeekHabits.length) * 100) : 0
    };
  });

  constructor() {
    this.startClock();
    // Update weekly goals every time habits change
    setInterval(() => {
      this.updateWeeklyGoalProgress();
    }, 5000);
    
    // Initialize with demo data only if no saved data exists
    this.initializeDataIfNeeded();
  }
  
  private initializeDataIfNeeded() {
    const hasExistingData = localStorage.getItem('eliteHabits_dailyData');
    
    // Only initialize if no data exists
    if (!hasExistingData) {
      console.log('🔄 No existing data found. Initializing fresh data from July 20, 2025...');
      
      // Set the base date to July 20, 2025
      const baseDate = new Date('2025-07-20');
      const today = baseDate.toISOString().split('T')[0];
      
      setTimeout(() => {
        // Initialize clean daily data starting from July 20, 2025
        const cleanDailyData: DailyHabitData = this.getDefaultDailyHabits();
        
        this.dailyHabits.set(cleanDailyData);
        this.saveDailyHabitsToStorage(cleanDailyData);
        
        // Update today's habits (all start as false)
        this.habits.set(this.getTodaysHabitsFromDaily(cleanDailyData));
        
        // Initialize stats for all habits
        Object.keys(cleanDailyData).forEach(habitKey => {
          this.updateHabitStatsFromDaily(habitKey);
        });
        
        console.log(`🚀 Elite Habit Tracker initialized from ${today}`);
      }, 1000);
    } else {
      console.log('✅ Existing data found. Loading from localStorage...');
    }
  }

  ngOnDestroy() {
    if (this.timeInterval) {
      clearInterval(this.timeInterval);
    }
    // Clear all timer intervals
    Object.values(this.timers()).forEach(timer => {
      if (timer.interval) {
        clearInterval(timer.interval);
      }
    });
  }

  private startClock() {
    this.timeInterval = setInterval(() => {
      this.currentTime.set(new Date()); // Use real system time for clock
    }, 1000);
  }

  toggleHabit(habitKey: string) {
    const today = this.getTodayString();
    const isCurrentlyCompleted = this.getHabitValue(habitKey);
    
    this.dailyHabits.update(dailyData => {
      const habitData = dailyData[habitKey] || {
        completedDates: [],
        currentStreak: 0,
        bestStreak: 0,
        dailyTimes: {}
      };
      
      let newCompletedDates: string[];
      if (isCurrentlyCompleted) {
        // Remove today from completed dates
        newCompletedDates = habitData.completedDates.filter(date => date !== today);
      } else {
        // Add today to completed dates
        newCompletedDates = [...habitData.completedDates, today].sort();
      }
      
      // Calculate new streaks based on consecutive dates
      const { currentStreak, bestStreak } = this.calculateStreaks(newCompletedDates);
      
      const newDailyData = {
        ...dailyData,
        [habitKey]: {
          completedDates: newCompletedDates,
          currentStreak,
          bestStreak: Math.max(bestStreak, habitData.bestStreak),
          lastCompleted: newCompletedDates.length > 0 ? newCompletedDates[newCompletedDates.length - 1] : undefined,
          dailyTimes: habitData.dailyTimes
        }
      };
      
      // Save to localStorage
      this.saveDailyHabitsToStorage(newDailyData);
      
      // Update today's habits signal
      this.habits.set(this.getTodaysHabitsFromDaily(newDailyData));
      
      return newDailyData;
    });
    
    // Update habit stats for analytics
    this.updateHabitStatsFromDaily(habitKey);
  }
  
  private updateHabitStatsFromDaily(habitKey: string) {
    const dailyData = this.dailyHabits()[habitKey];
    if (!dailyData) return;
    
    this.habitStreaks.update(streaks => {
      const totalCompleted = dailyData.completedDates.length;
      const daysSinceStart = this.getDaysSinceStart();
      const completionRate = Math.round((totalCompleted / Math.max(1, daysSinceStart)) * 100);
      const weeklyAverage = Math.round((totalCompleted / Math.max(1, this.getWeeksSinceStart())) * 10) / 10;
      
      const newStreaks = {
        ...streaks,
        [habitKey]: {
          totalCompleted,
          currentStreak: dailyData.currentStreak,
          bestStreak: dailyData.bestStreak,
          completionRate,
          weeklyAverage
        }
      };
      
      // Save to localStorage
      this.saveStreaksToStorage(newStreaks);
      return newStreaks;
    });
  }
  
  private calculateStreaks(completedDates: string[]): { currentStreak: number; bestStreak: number } {
    if (completedDates.length === 0) {
      return { currentStreak: 0, bestStreak: 0 };
    }
    
    // Sort dates to ensure proper order
    const sortedDates = completedDates.sort();
    const today = this.getTodayString();
    
    // Calculate current streak (must include today or yesterday)
    let currentStreak = 0;
    const todayDate = new Date(today);
    
    // Check if streak is current (includes today or yesterday)
    const lastCompletedDate = new Date(sortedDates[sortedDates.length - 1]);
    const daysDiff = Math.floor((todayDate.getTime() - lastCompletedDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (daysDiff <= 1) { // Today or yesterday
      // Count backwards from the latest date
      let checkDate = new Date(sortedDates[sortedDates.length - 1]);
      let index = sortedDates.length - 1;
      
      while (index >= 0) {
        const currentDateStr = checkDate.toISOString().split('T')[0];
        if (sortedDates[index] === currentDateStr) {
          currentStreak++;
          index--;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          break;
        }
      }
    }
    
    // Calculate best streak
    let bestStreak = 0;
    let tempStreak = 0;
    
    for (let i = 0; i < sortedDates.length; i++) {
      if (i === 0) {
        tempStreak = 1;
      } else {
        const prevDate = new Date(sortedDates[i - 1]);
        const currDate = new Date(sortedDates[i]);
        const diffDays = Math.floor((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
          tempStreak++;
        } else {
          bestStreak = Math.max(bestStreak, tempStreak);
          tempStreak = 1;
        }
      }
    }
    bestStreak = Math.max(bestStreak, tempStreak);
    
    return { currentStreak, bestStreak };
  }
  
  private getDaysSinceStart(): number {
    // Assume app started tracking 30 days ago for calculation purposes
    return 30;
  }
  
  private getWeeksSinceStart(): number {
    return Math.ceil(this.getDaysSinceStart() / 7);
  }

  getHabitValue(habitKey: string): boolean {
    const habitsValue = this.habits();
    return habitsValue[habitKey as keyof typeof habitsValue] || false;
  }

  Object = Object;
  Boolean = Boolean;

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  startTimer(habitKey: string) {
    const currentTimers = this.timers();
    if (currentTimers[habitKey]?.isRunning) return;
    
    const interval = setInterval(() => {
      this.timers.update(timers => ({
        ...timers,
        [habitKey]: {
          ...timers[habitKey],
          time: timers[habitKey].time + 1
        }
      }));
    }, 1000);

    this.timers.update(timers => ({
      ...timers,
      [habitKey]: {
        ...timers[habitKey],
        isRunning: true,
        interval
      }
    }));
  }

  pauseTimer(habitKey: string) {
    const currentTimers = this.timers();
    if (currentTimers[habitKey]?.interval) {
      clearInterval(currentTimers[habitKey].interval);
    }
    
    this.timers.update(timers => ({
      ...timers,
      [habitKey]: {
        ...timers[habitKey],
        isRunning: false,
        interval: undefined
      }
    }));
  }

  resetTimer(habitKey: string) {
    const currentTimers = this.timers();
    if (currentTimers[habitKey]?.interval) {
      clearInterval(currentTimers[habitKey].interval);
    }
    
    this.timers.update(timers => ({
      ...timers,
      [habitKey]: {
        time: 0,
        isRunning: false,
        interval: undefined
      }
    }));
  }

  getTimeUntilBedtime(): string {
    const now = new Date(); // Use real system time
    const bedtime = new Date(); // Use real system time
    bedtime.setHours(0, 0, 0, 0);
    
    if (now.getHours() >= 0) {
      bedtime.setDate(bedtime.getDate() + 1);
    }
    
    const diff = bedtime.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  }

  getCurrentPhase() {
    const hour = new Date().getHours(); // Use real system time for phase detection
    if (hour >= 6 && hour < 8) return { phase: 'Entrenamiento', color: 'bg-orange-500', icon: this.Zap };
    if (hour >= 8 && hour < 14) return { phase: 'Productividad', color: 'bg-green-500', icon: this.Sun };
    if (hour >= 14 && hour < 16) return { phase: 'Siesta Ideal', color: 'bg-blue-500', icon: this.Moon };
    if (hour >= 22 && hour < 24) return { phase: 'Preparación', color: 'bg-purple-500', icon: this.Pill };
    if (hour >= 0 && hour < 6) return { phase: 'Sueño Profundo', color: 'bg-indigo-600', icon: this.Moon };
    return { phase: 'Activo', color: 'bg-yellow-500', icon: this.Sun };
  }

  getTimerLabels() {
    return {
      deepWork90min: '🎯 Deep Work',
      strengthTraining: '🏋️ Fuerza',
      cardioSession: '🏃 Cardio', 
      mobilityWork: '🤸 Movilidad',
      coordinationDrills: '⚡ Coordinación',
      hiitCombat: '🥊 HIIT Combate',
      morningMeditation: '🧘 Meditación',
      journaling: '📝 Journaling',
      visualization: '🎯 Visualización',
      continuousLearning: '📚 Aprendizaje',
      naturWalk: '🚶 Caminata'
    };
  }
  
  // Enhanced week goals with automatic progress calculation
  updateWeeklyGoalProgress() {
    this.weeklyGoals.update(goals => 
      goals.map(goal => {
        const categoryHabits = this.getHabitsByCategory(goal.category);
        const completedHabits = categoryHabits.filter(habit => this.getHabitValue(habit.key));
        const progress = categoryHabits.length > 0 
          ? Math.round((completedHabits.length / categoryHabits.length) * 100)
          : 0;
        
        return {
          ...goal,
          progress,
          completed: progress >= 80 // Consider goal completed at 80%
        };
      })
    );
  }
  
  // New methods for daily habit tracking
  private getTodaysHabitsFromDaily(dailyData?: DailyHabitData): Record<string, boolean> {
    const data = dailyData || this.dailyHabits();
    const today = this.getTodayString();
    
    const todaysHabits: Record<string, boolean> = {};
    
    // Static list of habit keys to avoid dependency on habitDefinitions during initialization
    const habitKeys = [
      // GESTIÓN DE ENERGÍA (4 hábitos)
      'wakeUpTime', 'sleepHours', 'energyProtection', 'digitalDetox',
      // NUTRICIÓN DE RENDIMIENTO (3 hábitos)
      'proteinBreakfast', 'mealTiming', 'hydration',
      // HÁBITOS PROFESIONALES (5 hábitos)
      'deepWork90min', 'morningImpactTask', 'weeklyPlanning', 'dailyStandup', 'monthlyReview',
      // ENTRENAMIENTO FÍSICO (5 hábitos)
      'strengthTraining', 'cardioSession', 'mobilityWork', 'coordinationDrills', 'hiitCombat',
      // HÁBITOS MENTALES (5 hábitos)
      'morningMeditation', 'journaling', 'visualization', 'continuousLearning', 'lessonDocumentation',
      // SISTEMA DE RECUPERACIÓN (6 hábitos)
      'saunaColdBath', 'sportsMassage', 'naturWalk', 'breathingTechniques', 'digitalSabbath', 'natureTime'
    ];
    
    // Initialize all habits based on daily data
    habitKeys.forEach(habitKey => {
      const habitData = data[habitKey];
      todaysHabits[habitKey] = habitData ? habitData.completedDates.includes(today) : false;
    });
    
    return todaysHabits;
  }
  
  private getDefaultDailyHabits(): DailyHabitData {
    const defaultData: DailyHabitData = {};
    
    // Static list of habit keys to avoid dependency on habitDefinitions during initialization
    const habitKeys = [
      // GESTIÓN DE ENERGÍA (4 hábitos)
      'wakeUpTime', 'sleepHours', 'energyProtection', 'digitalDetox',
      // NUTRICIÓN DE RENDIMIENTO (3 hábitos)
      'proteinBreakfast', 'mealTiming', 'hydration',
      // HÁBITOS PROFESIONALES (5 hábitos)
      'deepWork90min', 'morningImpactTask', 'weeklyPlanning', 'dailyStandup', 'monthlyReview',
      // ENTRENAMIENTO FÍSICO (5 hábitos)
      'strengthTraining', 'cardioSession', 'mobilityWork', 'coordinationDrills', 'hiitCombat',
      // HÁBITOS MENTALES (5 hábitos)
      'morningMeditation', 'journaling', 'visualization', 'continuousLearning', 'lessonDocumentation',
      // SISTEMA DE RECUPERACIÓN (6 hábitos)
      'saunaColdBath', 'sportsMassage', 'naturWalk', 'breathingTechniques', 'digitalSabbath', 'natureTime'
    ];
    
    habitKeys.forEach(habitKey => {
      defaultData[habitKey] = {
        completedDates: [],
        currentStreak: 0,
        bestStreak: 0,
        dailyTimes: {}
      };
    });
    
    return defaultData;
  }
  
  private loadDailyHabitsFromStorage(): DailyHabitData {
    try {
      const saved = localStorage.getItem('eliteHabits_dailyData');
      return saved ? JSON.parse(saved) : this.getDefaultDailyHabits();
    } catch {
      return this.getDefaultDailyHabits();
    }
  }
  
  private saveDailyHabitsToStorage(dailyData: DailyHabitData) {
    try {
      localStorage.setItem('eliteHabits_dailyData', JSON.stringify(dailyData));
    } catch (e) {
      console.warn('Could not save daily habits to localStorage:', e);
    }
  }
  
  // Legacy methods kept for compatibility
  private getDefaultHabits() {
    return this.getTodaysHabitsFromDaily();
  }
  
  private getDefaultStreaks(): Record<string, HabitStats> {
    const habitKeys = Object.keys(this.getDefaultHabits());
    const defaultStats = { totalCompleted: 0, currentStreak: 0, bestStreak: 0, completionRate: 0, weeklyAverage: 0 };
    return habitKeys.reduce((acc, key) => ({ ...acc, [key]: defaultStats }), {});
  }
  
  private loadHabitsFromStorage() {
    // This now loads from daily data instead
    return this.getTodaysHabitsFromDaily();
  }
  
  private saveHabitsToStorage(habits: any) {
    // Legacy method - data is now saved through saveDailyHabitsToStorage
    // Kept for compatibility but not used
  }
  
  private loadStreaksFromStorage(): Record<string, HabitStats> {
    try {
      const saved = localStorage.getItem('eliteHabits_streaks');
      return saved ? JSON.parse(saved) : this.getDefaultStreaks();
    } catch {
      return this.getDefaultStreaks();
    }
  }
  
  private saveStreaksToStorage(streaks: Record<string, HabitStats>) {
    try {
      localStorage.setItem('eliteHabits_streaks', JSON.stringify(streaks));
    } catch (e) {
      console.warn('Could not save streaks to localStorage:', e);
    }
  }
  
  private loadCurrentWeekFromStorage(): number {
    try {
      const saved = localStorage.getItem('eliteHabits_currentWeek');
      return saved ? parseInt(saved, 10) : 1;
    } catch {
      return 1;
    }
  }
  
  private saveCurrentWeekToStorage(week: number) {
    try {
      localStorage.setItem('eliteHabits_currentWeek', week.toString());
    } catch (e) {
      console.warn('Could not save current week to localStorage:', e);
    }
  }
  
  // Method to get current date (set to July 20, 2025 as base for habit tracking)
  getCurrentDate(): Date {
    return new Date('2025-07-20');
  }
  
  // Method to get real system time for clock display
  getRealCurrentTime(): Date {
    return new Date();
  }
  
  getTodayString(): string {
    return this.getCurrentDate().toISOString().split('T')[0];
  }
  
  // Method to get display date for dashboard (shows base date for habit context)
  getDisplayDate(): Date {
    return this.getCurrentDate();
  }

  // Method to clear all data (for testing purposes)
  clearAllData() {
    console.log('🗑️ Clearing all data...');
    localStorage.removeItem('eliteHabits_habits');
    localStorage.removeItem('eliteHabits_dailyData');
    localStorage.removeItem('eliteHabits_streaks');
    localStorage.removeItem('eliteHabits_currentWeek');
    
    // Reset to defaults
    this.dailyHabits.set(this.getDefaultDailyHabits());
    this.habits.set(this.getTodaysHabitsFromDaily());
    this.habitStreaks.set(this.getDefaultStreaks());
    this.currentWeek.set(1);
  }
  
  // Method to reset to fresh start from July 20, 2025 (for user to call manually)
  resetToFreshStart() {
    if (confirm('¿Estás seguro de que quieres reiniciar todos los datos? Esta acción no se puede deshacer.')) {
      this.clearAllData();
      this.initializeDataIfNeeded();
      alert('Datos reiniciados exitosamente desde el 20 de julio de 2025');
    }
  }
  
  // Method to get habit completion for a specific date
  isHabitCompletedOnDate(habitKey: string, date: string): boolean {
    const habitData = this.dailyHabits()[habitKey];
    return habitData ? habitData.completedDates.includes(date) : false;
  }
  
  // Method to get completion calendar for a habit (last 30 days)
  getHabitCalendar(habitKey: string): { date: string; completed: boolean }[] {
    const calendar: { date: string; completed: boolean }[] = [];
    const today = this.getCurrentDate();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      calendar.push({
        date: dateStr,
        completed: this.isHabitCompletedOnDate(habitKey, dateStr)
      });
    }
    
    return calendar;
  }
  
  // Timer session tracking methods
  private saveTimerSessionToDaily(habitKey: string, timeSpent: number) {
    if (timeSpent <= 0) return;
    
    const today = this.getTodayString();
    
    this.dailyHabits.update(dailyData => {
      const habitData = dailyData[habitKey] || {
        completedDates: [],
        currentStreak: 0,
        bestStreak: 0,
        dailyTimes: {}
      };
      
      // Add time to today's total
      const currentTime = habitData.dailyTimes[today] || 0;
      const newTime = currentTime + timeSpent;
      
      const newDailyData = {
        ...dailyData,
        [habitKey]: {
          ...habitData,
          dailyTimes: {
            ...habitData.dailyTimes,
            [today]: newTime
          }
        }
      };
      
      this.saveDailyHabitsToStorage(newDailyData);
      return newDailyData;
    });
  }
  
  // Get time spent on habit for a specific date
  getHabitTimeOnDate(habitKey: string, date: string): number {
    const habitData = this.dailyHabits()[habitKey];
    return habitData?.dailyTimes[date] || 0;
  }
  
  // Get total time spent on habit (all time)
  getTotalHabitTime(habitKey: string): number {
    const habitData = this.dailyHabits()[habitKey];
    if (!habitData?.dailyTimes) return 0;
    
    return Object.values(habitData.dailyTimes).reduce((total: number, time: number) => total + time, 0);
  }
  
  // Get time analytics for a habit
  getHabitTimeStats(habitKey: string): DailyTimeStats {
    const habitData = this.dailyHabits()[habitKey];
    if (!habitData?.dailyTimes) {
      return { totalTime: 0, averageTime: 0, longestSession: 0, sessionsCount: 0 };
    }
    
    const times = Object.values(habitData.dailyTimes).filter(time => typeof time === 'number' && time > 0) as number[];
    if (times.length === 0) {
      return { totalTime: 0, averageTime: 0, longestSession: 0, sessionsCount: 0 };
    }
    
    const totalTime = times.reduce((sum: number, time: number) => sum + time, 0);
    const sessionsCount = times.length;
    const averageTime = sessionsCount > 0 ? Math.round(totalTime / sessionsCount) : 0;
    const longestSession = sessionsCount > 0 ? Math.max(...times) : 0;
    
    return { totalTime, averageTime, longestSession, sessionsCount };
  }
  
  // Get time spent today across all habits
  getTodayTotalTime(): number {
    const today = this.getTodayString();
    const dailyData = this.dailyHabits();
    
    return Object.values(dailyData).reduce((total: number, habitData) => {
      return total + (habitData.dailyTimes[today] || 0);
    }, 0);
  }
  
  // Get time calendar for habit (last 30 days with time data)
  getHabitTimeCalendar(habitKey: string): { date: string; time: number; completed: boolean }[] {
    const calendar: { date: string; time: number; completed: boolean }[] = [];
    const today = this.getCurrentDate();
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      calendar.push({
        date: dateStr,
        time: this.getHabitTimeOnDate(habitKey, dateStr),
        completed: this.isHabitCompletedOnDate(habitKey, dateStr)
      });
    }
    
    return calendar;
  }
  
  // Advanced analytics methods
  getTimeAnalyticsByCategory(): { [category: string]: { totalTime: number; averageTime: number; sessions: number } } {
    const categories = ['energy', 'nutrition', 'professional', 'training', 'mental', 'recovery'];
    const result: { [category: string]: { totalTime: number; averageTime: number; sessions: number } } = {};
    
    categories.forEach(category => {
      const categoryHabits = this.habitDefinitions.filter(h => h.category === category && h.hasTimer);
      let totalTime = 0;
      let totalSessions = 0;
      
      categoryHabits.forEach(habit => {
        const stats = this.getHabitTimeStats(habit.key);
        totalTime += stats.totalTime;
        totalSessions += stats.sessionsCount;
      });
      
      result[category] = {
        totalTime,
        averageTime: totalSessions > 0 ? Math.round(totalTime / totalSessions) : 0,
        sessions: totalSessions
      };
    });
    
    return result;
  }
  
  getWeeklyProgressData(): { labels: string[]; data: number[] } {
    // Since we're starting fresh from July 20, 2025, we'll simulate weekly data
    const labels = ['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4'];
    const data = [0, 0, 0, 0]; // Will be populated as user progresses
    
    return { labels, data };
  }
  
  getHabitCompletionHistory(habitKey: string, days: number = 7): { date: string; completed: boolean; time: number }[] {
    const history: { date: string; completed: boolean; time: number }[] = [];
    const baseDate = this.getCurrentDate();
    
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      
      history.push({
        date: dateStr,
        completed: this.isHabitCompletedOnDate(habitKey, dateStr),
        time: this.getHabitTimeOnDate(habitKey, dateStr)
      });
    }
    
    return history;
  }

  getTimerLabel(key: string): string {
    const labels = this.getTimerLabels();
    return labels[key as keyof typeof labels] || key;
  }
  
  getStreakEmoji(streak: number): string {
    if (streak >= 30) return '🔥🔥🔥'; // Triple fire for 30+
    if (streak >= 14) return '🔥🔥'; // Double fire for 2+ weeks  
    if (streak >= 7) return '🔥'; // Fire for 1+ week
    if (streak >= 3) return '⭐'; // Star for 3+ days
    if (streak >= 1) return '✨'; // Sparkle for 1+ day
    return ''; // No emoji for no streak
  }
  
  getDifficultyColor(difficulty: string): string {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  }
  
  // New methods for elite system  
  getHabitsForCurrentWeek(): Habit[] {
    const week = this.currentWeek();
    // For weeks 1-4, show habits from weeks 1-3 to give some context
    // For weeks 5+, show all previous habits
    if (week <= 4) {
      return this.habitDefinitions.filter(habit => 
        !habit.weekStart || habit.weekStart <= Math.min(week + 2, 4)
      );
    }
    return this.habitDefinitions.filter(habit => 
      !habit.weekStart || habit.weekStart <= week
    );
  }
  
  getHabitsByCategory(category: string): Habit[] {
    return this.getHabitsForCurrentWeek().filter(habit => habit.category === category);
  }
  
  getCategoryIcon(category: string): any {
    const icons = {
      energy: this.Zap,
      nutrition: this.Coffee,
      professional: this.Target,
      training: this.Dumbbell,
      mental: this.Brain,
      recovery: this.Heart
    };
    return icons[category as keyof typeof icons] || this.Circle;
  }
  
  getCategoryColor(category: string): string {
    const colors = {
      energy: 'from-red-400 to-pink-500',
      nutrition: 'from-green-400 to-emerald-500', 
      professional: 'from-blue-400 to-indigo-500',
      training: 'from-orange-400 to-red-500',
      mental: 'from-purple-400 to-violet-500',
      recovery: 'from-teal-400 to-cyan-500'
    };
    return colors[category as keyof typeof colors] || 'from-gray-400 to-gray-500';
  }
  
  setCurrentWeek(week: number): void {
    this.currentWeek.set(week);
    this.saveCurrentWeekToStorage(week);
  }
  
  setCurrentView(view: string): void {
    this.currentView.set(view as 'dashboard' | 'weekly' | 'analytics' | 'calendar');
  }
  
  getWeekTitle(week: number): string {
    const titles = {
      1: 'Fundamentos: Sueño y Deep Work',
      2: 'Consolidación: Energía y Planificación', 
      3: 'Nutrición y Entrenamiento Base',
      4: 'Intensificación: MMA y Métricas',
      5: 'Mindfulness y Recuperación',
      6: 'Optimización: Sistemas Avanzados',
      7: 'Refinamiento y Ajustes',
      8: 'Maestría: Sistema Completo'
    };
    return titles[week as keyof typeof titles] || `Semana ${week}`;
  }
  
  getImplementationPhase(): string {
    const week = this.currentWeek();
    if (week <= 2) return '🚀 Fase de Fundamentos';
    if (week <= 4) return '💪 Fase de Construcción';
    if (week <= 6) return '🧠 Fase de Optimización';
    return '🏆 Fase de Maestría';
  }
  
  getHabitStreak(habitKey: string): number {
    const dailyData = this.dailyHabits()[habitKey];
    return dailyData?.currentStreak || 0;
  }
  
  getBestStreak(habitKey: string): number {
    const dailyData = this.dailyHabits()[habitKey];
    return dailyData?.bestStreak || 0;
  }
  
  // Helper method to get timed habits for template
  getTimedHabits(): Habit[] {
    return this.habitDefinitions.filter(h => h.hasTimer);
  }
  
  // Helper methods for analytics template
  getCategoryCompletedToday(category: string): number {
    return this.getHabitsByCategory(category).filter(h => this.getHabitValue(h.key)).length;
  }
  
  getCategoryProgressPercentage(category: string): number {
    const categoryHabits = this.getHabitsByCategory(category);
    if (categoryHabits.length === 0) return 0;
    const completed = this.getCategoryCompletedToday(category);
    return Math.round((completed / categoryHabits.length) * 100);
  }
  
  getCategoryTotalTime(category: string): number {
    return this.getTimeAnalyticsByCategory()[category]?.totalTime || 0;
  }
  
  // Task scheduling methods
  getTodaysScheduledTasks(): ScheduledTask[] {
    const currentWeekHabits = this.getHabitsForCurrentWeek();
    const now = new Date();
    
    return currentWeekHabits
      .filter(habit => habit.scheduledTime) // Only habits with scheduled times
      .map(habit => {
        const isCompleted = this.getHabitValue(habit.key);
        const scheduledTime = habit.scheduledTime!;
        const [hours, minutes] = scheduledTime.split(':').map(Number);
        
        const scheduledDateTime = new Date();
        scheduledDateTime.setHours(hours, minutes, 0, 0);
        
        const timeDiff = scheduledDateTime.getTime() - now.getTime();
        const isOverdue = timeDiff < 0 && !isCompleted;
        
        const timeUntil = this.formatTimeUntil(timeDiff);
        
        return {
          habit,
          scheduledTime,
          estimatedDuration: habit.estimatedDuration || 30,
          isCompleted,
          isOverdue,
          timeUntil,
          priority: habit.priority || 5
        } as ScheduledTask;
      })
      .sort((a, b) => {
        // Sort by: 1) Not completed, 2) Priority, 3) Time
        if (a.isCompleted !== b.isCompleted) {
          return a.isCompleted ? 1 : -1;
        }
        if (a.priority !== b.priority) {
          return a.priority - b.priority;
        }
        return a.scheduledTime.localeCompare(b.scheduledTime);
      });
  }
  
  getNextTask(): ScheduledTask | null {
    const tasks = this.getTodaysScheduledTasks();
    const incompleteTasks = tasks.filter(task => !task.isCompleted);
    
    if (incompleteTasks.length === 0) return null;
    
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    // Find the next upcoming task
    const upcomingTasks = incompleteTasks.filter(task => {
      const [hours, minutes] = task.scheduledTime.split(':').map(Number);
      const taskTime = hours * 60 + minutes;
      return taskTime >= currentTime;
    });
    
    if (upcomingTasks.length > 0) {
      return upcomingTasks[0];
    }
    
    // If no upcoming tasks, return the highest priority overdue task
    const overdueTasks = incompleteTasks.filter(task => task.isOverdue);
    return overdueTasks.length > 0 ? overdueTasks[0] : null;
  }
  
  getCurrentTask(): ScheduledTask | null {
    const tasks = this.getTodaysScheduledTasks();
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    
    // Find tasks that should be happening now (within 15 minutes window)
    return tasks.find(task => {
      if (task.isCompleted) return false;
      
      const [hours, minutes] = task.scheduledTime.split(':').map(Number);
      const taskTime = hours * 60 + minutes;
      const timeDiff = Math.abs(currentTime - taskTime);
      
      return timeDiff <= 15; // Within 15 minutes
    }) || null;
  }
  
  private formatTimeUntil(timeDiff: number): string {
    const absTimeDiff = Math.abs(timeDiff);
    const hours = Math.floor(absTimeDiff / (1000 * 60 * 60));
    const minutes = Math.floor((absTimeDiff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (timeDiff < 0) {
      if (hours > 0) return `${hours}h ${minutes}m atrasado`;
      return `${minutes}m atrasado`;
    }
    
    if (hours > 0) return `en ${hours}h ${minutes}m`;
    if (minutes > 0) return `en ${minutes}m`;
    return 'ahora';
  }
  
  getTasksByTimeOfDay(): { morning: ScheduledTask[], afternoon: ScheduledTask[], evening: ScheduledTask[] } {
    const tasks = this.getTodaysScheduledTasks();
    
    return {
      morning: tasks.filter(task => {
        const hour = parseInt(task.scheduledTime.split(':')[0]);
        return hour >= 5 && hour < 12;
      }),
      afternoon: tasks.filter(task => {
        const hour = parseInt(task.scheduledTime.split(':')[0]);
        return hour >= 12 && hour < 18;
      }),
      evening: tasks.filter(task => {
        const hour = parseInt(task.scheduledTime.split(':')[0]);
        return hour >= 18 || hour < 5;
      })
    };
  }
  
  getCompletionRate(habitKey: string): number {
    return this.habitStreaks()[habitKey]?.completionRate || 0;
  }
  
  getOverallStats() {
    const allStats = Object.values(this.habitStreaks());
    const totalHabits = allStats.length;
    
    if (totalHabits === 0) {
      return {
        avgCompletionRate: 0,
        totalCurrentStreaks: 0,
        longestCurrentStreak: 0,
        habitsWithStreaks: 0
      };
    }
    
    const validStats = allStats.filter(stat => stat !== undefined && stat !== null);
    const avgCompletionRate = validStats.length > 0 
      ? validStats.reduce((sum, stat) => sum + (stat.completionRate || 0), 0) / validStats.length 
      : 0;
    const totalCurrentStreaks = validStats.reduce((sum, stat) => sum + (stat.currentStreak || 0), 0);
    const longestCurrentStreak = validStats.length > 0 
      ? Math.max(...validStats.map(stat => stat.currentStreak || 0)) 
      : 0;
    
    return {
      avgCompletionRate: Math.round(avgCompletionRate),
      totalCurrentStreaks,
      longestCurrentStreak,
      habitsWithStreaks: validStats.filter(stat => (stat.currentStreak || 0) > 0).length
    };
  }

  getTimerStatus(timer: Timer): string {
    if (timer.isRunning) return '🟢 En progreso';
    if (timer.time > 0) return '⏸️ Pausado';
    return '⚪ No iniciado';
  }
}
